"""Self-hosted multilingual speech recognition. No remote inference or API key."""
import asyncio
import io
import os
import threading

_models = {}
_guard = threading.Lock()
MODEL_NAMES = {'small':'small', 'medium':'medium', 'large':'large-v3-turbo'}

def available_models():
    root = os.getenv('WHISPER_MODEL_DIR', '/app/models')
    return [name for name,path in MODEL_NAMES.items() if os.path.isdir(os.path.join(root,path))]

def _transcribe(audio: bytes, language: str, model_name: str = 'small'):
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
        if model_name not in MODEL_NAMES or model_name not in available_models():
            raise ValueError('model_unavailable')
        if model_name not in _models:
            model_root=os.getenv('WHISPER_MODEL_DIR','/app/models')
            _models[model_name] = WhisperModel(os.path.join(model_root,MODEL_NAMES[model_name]),
                                               device='cpu', compute_type='int8', cpu_threads=4)
        model=_models[model_name]
        # Short commands are unreliable inputs for language detection. Use the
        # selected Hindi/Marathi language; English mode retains auto detection
        # so mixed speech still works without changing the interface language.
        # Avoid repeating the entire network in three scripts in the prompt.
        station_names = list(dict.fromkeys(s['names']['en'] for s in STATIONS.values()))
        prompt = ('Nagpur Metro. Book ticket. Confirm. Cancel. Yes. Ho. Hoy. '
                  'Barobar ahe. Sahi hai. Marg dikhaye. मार्ग दाखवा. '
                  'टिकट बुक करें। हाँ। तिकीट बुक करा. हो. ' + ', '.join(station_names))
        options = dict(
            language=language if language in ('hi', 'mr') else None, beam_size=3,
            temperature=0.0, without_timestamps=True,
            condition_on_previous_text=False,
            initial_prompt=prompt)
        segments, _ = model.transcribe(samples, vad_filter=True, **options)
        text = ' '.join(segment.text.strip() for segment in segments).strip()
        # VAD can discard brief confirmations and quiet booking commands. Retry
        # short, audible recordings once; never retry digital silence.
        audible = len(samples) and float((samples * samples).mean()) > 0.000004
        if not text and audible and len(samples) <= 8 * 16000:
            segments, _ = model.transcribe(samples, vad_filter=False, **options)
            text = ' '.join(segment.text.strip() for segment in segments).strip()
        return text
    finally:
        _guard.release()

async def transcribe(audio: bytes, mime: str, language: str = 'en', model_name: str = 'small'):
    return await asyncio.to_thread(_transcribe, audio, language, model_name)
