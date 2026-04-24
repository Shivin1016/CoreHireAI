"""
Interview WebSocket service — Gemini Live relay with Observer Agent integration.

Architecture:
  Browser ←→ FastAPI WS ←→ Gemini Live (audio/video/text)
                 │
            Transcript → Redis (buffered per-turn)
                 │
           Observer Agent (LangGraph) → injects cross-questions → Gemini Live
                 │
           Final Analysis Agent → OLQ Assessment → MongoDB + Frontend

Reconnect Strategy:
  At the 7-minute mark, if the candidate is actively speaking (rms > threshold)
  and Gemini is listening (is_user_turn), we silently swap Gemini sessions.
  Audio during the swap is buffered and replayed into the new session so
  Gemini hears the full answer. The candidate notices nothing.
"""

import asyncio
import json
import logging
import traceback
import base64
import uuid
import time
import audioop
from datetime import datetime

from fastapi import WebSocket, WebSocketDisconnect

from interview.interviewer.config.config import get_gemini_client, get_live_config, MODEL
from interview.redis_client import (
    append_transcript_entry,
    get_transcript,
    get_transcript_snapshot,
    get_transcript_length,
    set_session_meta,
)
# from interview.observer.agent import run_observer_cycle
from interview.analyzer.service.agent import run_final_analysis
from interview.utils.mongodb_client import MongoDBClient


logger = logging.getLogger(__name__)

# Observer runs after every N turn-completes from Gemini
OBSERVER_TURN_INTERVAL = 2
# Minimum seconds between observer cycles (rate limit)
OBSERVER_MIN_INTERVAL_SECONDS = 25

# ── Reconnect-while-speaking constants ──
# Trigger reconnect after this many seconds in a single Gemini session
SESSION_SEGMENT_LIMIT = 7* 60          # 7 minutes
# RMS level above which we consider the candidate to be actively speaking
SILENCE_THRESHOLD = 500                 # tune up/down as needed (16-bit PCM)


class _GracefulReconnect(Exception):
    """Raised by relay_browser_to_gemini to request a silent session swap."""
    pass


async def handle_live_interview(ws: WebSocket, candidate_id: str = None):
    """
    Handles the WebSocket lifecycle, Gemini Live session relay,
    and observer agent integration.

    Session reconnection:
      Every SESSION_SEGMENT_LIMIT seconds we silently swap the Gemini session
      while the candidate is mid-speech.  Audio captured during the swap is
      buffered and replayed into the new session so context is never lost.
    """
    # Fetch PIQ data from MongoDB directly
    piq_data = {}
    if candidate_id:
        try:
            mongo = MongoDBClient()
            piq_obj = await mongo.fetch_piq(candidate_id)
            if piq_obj:
                if hasattr(piq_obj, "dict"):
                    piq_data = piq_obj.dict(exclude={'id', 'user_id', 'user_email'})
                else:
                    piq_data = piq_obj
                    if isinstance(piq_data, dict):
                        for k in ['id', 'user_id', 'user_email', '_id', 'userId', 'userEmail', '_class']:
                            piq_data.pop(k, None)
                print(f"[Interview] ✅ Loaded PIQ data for candidate: {candidate_id}")
        except Exception as e:
            print(f"[Interview] ⚠️ Failed to fetch PIQ from MongoDB: {e}")
    piq_json = json.dumps(piq_data) if piq_data else None
    
    gemini = get_gemini_client()
    config = get_live_config(piq_json)

    # Generate a unique session ID for Redis transcript storage
    session_id = str(uuid.uuid4())
    await set_session_meta(session_id, {
        "started_at": datetime.utcnow().isoformat(),
        "status": "active",
        "candidate_id": candidate_id,
        "piq_data": piq_data,
    })

    # Shared state for observer coordination
    turn_complete_count = 0
    last_observer_time = 0.0
    is_user_turn = False          # True only after Gemini finishes speaking
    session_start_time = time.time()  # overall interview clock
    io_buffer = []                # Buffer IO output_transcription fragments

    # ── Reconnect-while-speaking state ──
    audio_buffer: list[bytes] = []    # PCM chunks captured during swap
    is_reconnecting = False            # True while new session is connecting
    segment_start = time.time()        # clock for the CURRENT Gemini segment
    reconnect_count = 0                # how many swaps have happened
    _resume_prompt_pending: list[str] = []  # resume prompt queued for next session

    # ── Session loop — runs once per Gemini segment ──
    # On _GracefulReconnect we break the inner tasks, open a new session,
    # inject a resume prompt, replay buffered audio, and continue.
    try:
        while True:   # outer reconnect loop
            reconnect_triggered = False  # reset flag for this segment

            async with gemini.aio.live.connect(model=MODEL, config=config) as session:

                # First segment — notify browser once
                if reconnect_count == 0:
                    await ws.send_json({
                        "type": "status",
                        "message": "connected",
                        "session_id": session_id,
                    })
                    print(f"[Interview] ✅ Gemini Live session connected (session={session_id})")
                else:
                    print(f"[Interview] ✅ Gemini Live reconnected (segment #{reconnect_count + 1})")

                # ── Inject resume prompt into new session (before audio replay) ──
                if _resume_prompt_pending:
                    resume_text = _resume_prompt_pending.pop(0)
                    print("[Interview] 💬 Injecting resume prompt into new Gemini session")
                    try:
                        await session.send_realtime_input(text=resume_text)
                    except Exception as rp_err:
                        print(f"[Interview] ⚠️ Resume prompt injection failed: {rp_err}")

                # ── Replay buffered audio into new session ──
                if audio_buffer:
                    print(f"[Interview] 🔁 Replaying {len(audio_buffer)} buffered audio chunks into new session")
                    for chunk in audio_buffer:
                        b64 = base64.b64encode(chunk).decode("utf-8")
                        raw = json.dumps({
                            "realtime_input": {
                                "audio": {"data": b64, "mimeType": "audio/pcm;rate=16000"}
                            }
                        })
                        await session._ws.send(raw)
                    audio_buffer.clear()

                # Always drop reconnect mode once the fresh session is ready.
                # Otherwise a trigger with no replayable chunks can leave the
                # next browser relay buffering forever.
                is_reconnecting = False

                segment_start = time.time()  # reset 7-min clock for new segment

                # ── Relay: browser → Gemini ──
                async def relay_browser_to_gemini():
                    nonlocal is_user_turn, reconnect_triggered, is_reconnecting
                    chunk_count = 0
                    try:
                        while True:
                            try:
                                msg = await asyncio.wait_for(ws.receive(), timeout=60.0)
                            except asyncio.TimeoutError:
                                print("[Interview] ⏳ WebSocket receive timeout (60s). Disconnecting.")
                                return

                            if msg["type"] == "websocket.disconnect":
                                print("[Interview] Browser disconnected")
                                return

                            # Binary = raw PCM audio from browser mic (16kHz, 16-bit, mono)
                            if "bytes" in msg and msg["bytes"]:
                                audio_bytes = msg["bytes"]
                                chunk_count += 1

                                # ── Reconnect-while-speaking trigger ──
                                rms = audioop.rms(audio_bytes, 2)
                                time_elapsed = time.time() - segment_start

                                if (
                                    not reconnect_triggered          # only once
                                    and not is_reconnecting          # not already swapping
                                    and time_elapsed > SESSION_SEGMENT_LIMIT  # past 7 min
                                    and rms > SILENCE_THRESHOLD      # candidate IS speaking
                                    and is_user_turn                 # Gemini is listening
                                ):
                                    reconnect_triggered = True
                                    is_reconnecting = True
                                    audio_buffer.clear()
                                    audio_buffer.append(audio_bytes)
                                    print(
                                        f"[Interview] 🔄 Reconnect triggered at "
                                        f"{time_elapsed/60:.1f} min — candidate is speaking (rms={rms})"
                                    )
                                    raise _GracefulReconnect()

                                # Buffer audio while the new session is connecting
                                if is_reconnecting:
                                    audio_buffer.append(audio_bytes)
                                    continue  # don't send to dying session

                                if chunk_count <= 5 or chunk_count % 100 == 0:
                                    print(f"[Interview] 🎙️ Audio chunk #{chunk_count} → Gemini ({len(audio_bytes)} bytes)")

                                try:
                                    audio_b64 = base64.b64encode(audio_bytes).decode("utf-8")
                                    raw_msg = json.dumps({
                                        "realtime_input": {
                                            "audio": {
                                                "data": audio_b64,
                                                "mimeType": "audio/pcm;rate=16000"
                                            }
                                        }
                                    })
                                    if chunk_count == 1:
                                        print(f"[Interview] 📤 First raw msg preview: ...{raw_msg[:200]}...")
                                    await session._ws.send(raw_msg)
                                except Exception as send_err:
                                    err_str = str(send_err)
                                    if "1006" in err_str or "1011" in err_str or "abnormal closure" in err_str:
                                        print(f"[Interview] 🛑 Connection closed while sending audio.")
                                    else:
                                        print(f"[Interview] ❌ send audio error: {send_err}")
                                        traceback.print_exc()
                                    return

                            # Text = JSON command
                            elif "text" in msg and msg["text"]:
                                payload = json.loads(msg["text"])
                                msg_type = payload.get("type")

                                if msg_type == "text":
                                    text_content = payload.get("content", ".")
                                    try:
                                        await session.send_realtime_input(
                                            text=text_content
                                        )
                                    except Exception as send_err:
                                        print(f"[Interview] ❌ send_realtime_input(text) error: {send_err}")
                                elif msg_type == "video":
                                    b64_str = payload.get("data", "")
                                    if "," in b64_str:
                                        b64_str = b64_str.split(",", 1)[1]
                                    try:
                                        from google.genai import types as genai_types
                                        raw_bytes = base64.b64decode(b64_str)
                                        await session.send_realtime_input(
                                            video=genai_types.Blob(
                                                data=raw_bytes,
                                                mime_type="image/jpeg"
                                            )
                                        )
                                        chunk_count_vid = getattr(ws, "_video_chunk_count", 0) + 1
                                        setattr(ws, "_video_chunk_count", chunk_count_vid)
                                        if chunk_count_vid % 5 == 0:
                                            print(f"[Interview] 📷 Video frame #{chunk_count_vid} → Gemini ({len(raw_bytes)} bytes)")
                                    except Exception as send_err:
                                        print(f"[Interview] ❌ send video error: {send_err}")
                                elif msg_type == "end":
                                    print("[Interview] End signal from browser")
                                    return

                    except WebSocketDisconnect:
                        print("[Interview] Browser WS disconnected")
                        return

                # ── Relay: Gemini → browser (+ transcript capture) ──
                async def relay_gemini_to_browser():
                    nonlocal turn_complete_count, is_user_turn, reconnect_triggered, is_reconnecting
                    response_count = 0
                    try:
                        while True:
                            turn = session.receive()
                            async for response in turn:
                                response_count += 1

                                if hasattr(response, 'server_content') and response.server_content:
                                    sc = response.server_content

                                    # ── Capture user speech → Redis ──
                                    if hasattr(sc, 'input_transcription') and sc.input_transcription:
                                        text_val = getattr(sc.input_transcription, 'text', str(sc.input_transcription))
                                        asyncio.create_task(append_transcript_entry(session_id, "CANDIDATE", text_val))

                                    # ── Buffer IO speech fragments ──
                                    if hasattr(sc, 'output_transcription') and sc.output_transcription:
                                        text_val = getattr(sc.output_transcription, 'text', str(sc.output_transcription))
                                        io_buffer.append(text_val)

                                    if getattr(sc, 'interrupted', False):
                                        print("[Interview] 🛑 Gemini interrupted by user!")
                                        if io_buffer:
                                            full_io_text = "".join(io_buffer).strip()
                                            if full_io_text:
                                                asyncio.create_task(append_transcript_entry(session_id, "IO", full_io_text))
                                            io_buffer.clear()
                                        await ws.send_json({"type": "clear"})

                                    if getattr(sc, 'turn_complete', False):
                                        turn_complete_count += 1
                                        is_user_turn = True
                                        if io_buffer:
                                            full_io_text = "".join(io_buffer).strip()
                                            if full_io_text:
                                                asyncio.create_task(append_transcript_entry(session_id, "IO", full_io_text))
                                            io_buffer.clear()
                                        print(f"[Interview] ✅ Gemini finished speaking (turn #{turn_complete_count}) — User Turn")

                                if response.data:
                                    is_user_turn = False
                                    data = response.data
                                    if isinstance(data, str):
                                        data = base64.b64decode(data)
                                    if response_count <= 5 or response_count % 100 == 0:
                                        print(f"[Interview] 🔊 Gemini audio #{response_count} → browser ({len(data)} bytes)")
                                    await ws.send_bytes(data)
                                if response.text:
                                    await ws.send_json({"type": "text", "content": response.text})
                    except Exception as e:
                        err_str = str(e)
                        if "1006" in err_str or "1011" in err_str or "abnormal closure" in err_str:
                            if reconnect_triggered or is_reconnecting:
                                print("[Interview] 🔄 Gemini session closed for graceful reconnect.")
                                return
                            print("[Interview] 🛑 Gemini session closed (safety filter or reconnect).")
                            try:
                                await ws.send_json({
                                    "type": "error",
                                    "message": "Interview terminated due to safety policy violation or connection closure."
                                })
                            except Exception:
                                pass
                            return
                        print(f"[Interview] ⚠️ Gemini relay stopped: {type(e).__name__}: {e}")
                        traceback.print_exc()

                # ── Observer Agent loop (disabled) ──
                async def run_observer_loop():
                    nonlocal turn_complete_count, last_observer_time
                    last_checked_turn = 0
                    while True:
                        await asyncio.sleep(5)
                        if not is_user_turn:
                            continue
                        if turn_complete_count - last_checked_turn < OBSERVER_TURN_INTERVAL:
                            continue
                        now = time.time()
                        if now - last_observer_time < OBSERVER_MIN_INTERVAL_SECONDS:
                            continue
                        last_checked_turn = turn_complete_count
                        last_observer_time = now
                        try:
                            exchange_count = await get_transcript_length(session_id)
                            if exchange_count < 4:
                                continue
                            snapshot = await get_transcript_snapshot(session_id, last_n=30)
                            if not snapshot.strip():
                                continue
                            print(f"[Observer] 🔍 Running observer cycle (turn #{turn_complete_count})")
                            piq_json_str = json.dumps(piq_data) if piq_data else "No PIQ Data provided"
                            injection = await run_observer_cycle(snapshot, exchange_count, piq_json_str)
                            if injection:
                                await session.send_realtime_input(text=injection)
                                print("[Observer] ✅ Injected cross-question suggestion")
                            else:
                                print("[Observer] ⏸️ No suggestions this cycle")
                        except Exception as e:
                            print(f"[Observer] ❌ Observer cycle error: {e}")
                            traceback.print_exc()

                # ── Run relay tasks for this segment ──
                print(f"[Interview] ▶️ Starting segment #{reconnect_count + 1} relay tasks...")
                SESSION_TIMEOUT = 30 * 60
                tasks = [
                    asyncio.create_task(relay_browser_to_gemini()),
                    asyncio.create_task(relay_gemini_to_browser()),
                    # asyncio.create_task(run_observer_loop()),
                ]
                _done, pending = await asyncio.wait(
                    tasks,
                    timeout=SESSION_TIMEOUT,
                    return_when=asyncio.FIRST_COMPLETED,
                )

                for t in pending:
                    t.cancel()

                # ── Check if reconnect was triggered ──
                graceful = False
                for t in _done:
                    exc = t.exception() if not t.cancelled() else None
                    if isinstance(exc, _GracefulReconnect):
                        graceful = True
                    elif exc:
                        print(f"[Interview] ❌ Task exception: {exc}")

                if graceful:
                    # Build resume prompt from transcript snapshot
                    reconnect_count += 1
                    print(f"[Interview] 🔄 Segment #{reconnect_count} complete — opening new session")
                    try:
                        snapshot = await get_transcript_snapshot(session_id, last_n=40)
                        resume_prompt = (
                            "[SYSTEM — TECHNICAL RECONNECTION]\n"
                            "Brief technical reconnection occurred. Continue the interview "
                            "seamlessly from where you left off.\n"
                            "Do NOT re-introduce yourself. Do NOT repeat answered questions.\n"
                            "The conversation so far:\n"
                            f"{snapshot}\n"
                            "Resume naturally with your next question."
                        )
                        _resume_prompt_pending.append(resume_prompt)
                    except Exception as rp_err:
                        print(f"[Interview] ⚠️ Could not build resume prompt: {rp_err}")
                    # Continue outer while loop → opens new session
                    continue

                # Normal / timeout exit — break reconnect loop
                if not _done:
                    print(f"[Interview] ⏳ Session reached 30-min limit (session={session_id}).")
                    try:
                        await ws.send_json({
                            "type": "error",
                            "message": "Interview session limit reached (30 minutes). Proceeding to final analysis."
                        })
                    except Exception:
                        pass
                break  # exit outer while True

    except Exception as e:
        print(f"[Interview] ❌ Session error: {type(e).__name__}: {e}")
        traceback.print_exc()
        try:
            await ws.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
    finally:
        # ── Flush any remaining IO buffer ──
        if io_buffer:
            full_io_text = "".join(io_buffer).strip()
            if full_io_text:
                try:
                    await append_transcript_entry(session_id, "IO", full_io_text)
                except Exception:
                    pass
            io_buffer.clear()

        # ── Run Final Analysis Agent ──
        print(f"[Interview] 📊 Running final OLQ analysis for session {session_id}...")
        analysis_result = None
        try:
            # Send "analyzing" status to frontend
            await ws.send_json({
                "type": "status",
                "message": "analyzing",
                "session_id": session_id,
            })
            print(f"[Interview] 📡 Sent 'analyzing' status to frontend")
        except Exception as send_err:
            print(f"[Interview] ⚠️ Could not send 'analyzing' status: {send_err}")

        try:
            analysis_result = await run_final_analysis(
                session_id=session_id,
                candidate_id=candidate_id,
            )
            print(f"[Interview] ✅ Final analysis complete: {analysis_result.get('success')}")
        except Exception as analysis_err:
            print(f"[Interview] ❌ Final analysis failed: {analysis_err}")
            traceback.print_exc()
            analysis_result = {"success": False, "error": str(analysis_err)}

        # ── Fetch full consolidated transcript from Redis ──
        full_transcript = []
        try:
            entries = await get_transcript(session_id)
            for entry in entries:
                full_transcript.append({
                    "speaker": entry["speaker"],
                    "text": entry["text"],
                    "timestamp": entry.get("timestamp", ""),
                })
        except Exception as tx_err:
            print(f"[Interview] ⚠️ Could not fetch transcript: {tx_err}")

        try:
            await ws.send_json({
                "type": "transcript",
                "entries": full_transcript,
            })
            print(f"[Interview] 📜 Sent {len(full_transcript)} transcript entries to frontend")
        except Exception as send_err:
            print(f"[Interview] ⚠️ Could not send transcript to frontend: {send_err}")

        # ── Calculate interview duration ──
        duration_seconds = int(time.time() - session_start_time)
        duration_minutes = duration_seconds // 60
        duration_remaining = duration_seconds % 60
        duration_str = f"{duration_minutes}m {duration_remaining}s"
        print(f"[Interview] ⏱️ Interview duration: {duration_str}")

        try:
            if analysis_result:
                await ws.send_json({
                    "type": "analysis",
                    "data": analysis_result,
                    "duration_seconds": duration_seconds,
                })
                print("[Interview] 📊 Sent analysis result to frontend")
        except Exception as send_err:
            print(f"[Interview] ⚠️ Could not send analysis to frontend: {send_err}")

        try:
            mongo = MongoDBClient()
            await mongo.save_interview_result(
                session_id=session_id,
                candidate_id=candidate_id,
                transcript=full_transcript,
                analysis=analysis_result,
                turns=turn_complete_count,
                piq_data=piq_data,
                duration_seconds=duration_seconds,
            )
            print(f"[Interview] 💾 Saved interview result to MongoDB")
        except Exception as db_err:
            print(f"[Interview] ⚠️ Failed to save to MongoDB: {db_err}")
            traceback.print_exc()

        # ── Update session status ──
        try:
            await set_session_meta(session_id, {
                "started_at": datetime.utcnow().isoformat(),
                "status": "completed",
                "total_turns": turn_complete_count,
            })
        except Exception:
            pass
        try:
            await ws.close()
        except Exception:
            pass
        print(f"[Interview] Session ended (session={session_id}, turns={turn_complete_count}, duration={duration_str})")
