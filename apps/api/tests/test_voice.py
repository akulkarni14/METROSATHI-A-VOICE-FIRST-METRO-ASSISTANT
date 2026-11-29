"""Exercise real audio decoding and limits, without downloading models in tests."""
import io
import wave
import pytest
from faster_whisper.audio import decode_audio
from app import voice

def wav(seconds):
    output = io.BytesIO()
    with wave.open(output, 'wb') as stream:
        stream.setnchannels(1)
        stream.setsampwidth(2)
        stream.setframerate(16000)
        stream.writeframes(b'\0\0' * (16000 * seconds))
    return output.getvalue()

def test_audio_decoder_compatibility():
    samples = decode_audio(io.BytesIO(wav(1)), sampling_rate=16000)
    assert len(samples) == 16000

def test_long_recordings_rejected_before_model_load():
    with pytest.raises(ValueError, match='audio_too_long'):
        voice._transcribe(wav(31), 'en')

def test_busy_worker_rejects_extra_jobs():
    with voice._guard:
        with pytest.raises(RuntimeError, match='voice_busy'):
            voice._transcribe(wav(1), 'en')
