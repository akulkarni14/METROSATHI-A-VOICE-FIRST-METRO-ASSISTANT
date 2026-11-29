"""Self-hosted multilingual speech recognition. No remote inference or API key."""
import asyncio
import io
import os
import threading

_model = None
_guard = threading.Lock()

def _transcribe(audio: bytes, language: str):
    global _model
    # Fail fast instead of accumulating unbounded inference jobs on public demos.
    if not _guard.acquire(blocking=False):
        raise RuntimeError('voice_busy')
    try:
        from faster_whisper import WhisperModel
        from faster_whisper.audio import decode_audio
        from .network import STATIONS
        samples = decode_audio(io.BytesIO(audio), sampling_rate=16000)
        if len(samples) > 30 * 16000:
            raise ValueError('audio_too_long')
        if _model is None:
            _model = WhisperModel(os.getenv('WHISPER_MODEL', '/app/models/small'),
                                  device='cpu', compute_type='int8', cpu_threads=4)
        # Short commands are unreliable inputs for language detection. Use the
        # selected Hindi/Marathi language; English mode retains auto detection
        # so mixed speech still works without changing the interface language.
        # Avoid repeating the entire network in three scripts in the prompt.
        station_names = list(dict.fromkeys(s['names']['en'] for s in STATIONS.values()))
        prompt = 'Nagpur Metro: ' + ', '.join(station_names)
        segments, _ = _model.transcribe(samples,
            language=language if language in ('hi', 'mr') else None, beam_size=3,
            temperature=0.0, without_timestamps=True,
            vad_filter=True, condition_on_previous_text=False,
            initial_prompt=prompt)
        return ' '.join(segment.text.strip() for segment in segments).strip()
    finally:
        _guard.release()

async def transcribe(audio: bytes, mime: str, language: str = 'en'):
    return await asyncio.to_thread(_transcribe, audio, language)
