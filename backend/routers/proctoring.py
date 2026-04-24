from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, List
import json

router = APIRouter(prefix="/proctoring", tags=["proctoring"])

# Store active sessions: sessionId -> [List of WebSockets]
# Typically 2 participants: candidate browser and mobile device
active_sessions: Dict[str, List[WebSocket]] = {}

@router.websocket("/ws/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    await websocket.accept()
    
    if session_id not in active_sessions:
        active_sessions[session_id] = []
    
    active_sessions[session_id].append(websocket)
    print(f"Client connected to session {session_id}. Total: {len(active_sessions[session_id])}")

    try:
        while True:
            # Receive message from one client and broadcast to others in the same session
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Broadcast to all other clients in the session
            for client in active_sessions[session_id]:
                if client != websocket:
                    await client.send_text(json.dumps(message))
                    
    except WebSocketDisconnect:
        active_sessions[session_id].remove(websocket)
        if not active_sessions[session_id]:
            del active_sessions[session_id]
        print(f"Client disconnected from session {session_id}")
    except Exception as e:
        print(f"WebSocket error: {e}")
        if websocket in active_sessions.get(session_id, []):
            active_sessions[session_id].remove(websocket)
