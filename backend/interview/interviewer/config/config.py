import os
from google import genai
from google.genai import types
from interview.interviewer.prompt.prompt import get_system_instruction

MODEL = "models/gemini-3.1-flash-live-preview"

def get_gemini_client() -> genai.Client:
    return genai.Client(
        http_options={"api_version": "v1beta"},
        api_key=os.environ.get("GEMINI_API_KEY"),
    )

def get_live_config(piq_data: str = None) -> types.LiveConnectConfig:
    sys_inst = get_system_instruction(piq_data)
    return types.LiveConnectConfig(
        tools=[{"google_search": {}}],
        response_modalities=["AUDIO"],
        media_resolution="MEDIA_RESOLUTION_MEDIUM",
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Charon")
            )
        ),
        context_window_compression=types.ContextWindowCompressionConfig(
            trigger_tokens=50000,
            sliding_window=types.SlidingWindow(target_tokens=20000),
        ),
        input_audio_transcription=types.AudioTranscriptionConfig(),
        output_audio_transcription=types.AudioTranscriptionConfig(),
        system_instruction=types.Content(
            parts=[types.Part.from_text(text=sys_inst)],
            role="user",
        ),
    )
