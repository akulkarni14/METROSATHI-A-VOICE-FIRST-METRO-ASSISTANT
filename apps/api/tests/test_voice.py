"""Exercise real audio decoding and limits, without downloading models in tests."""
import io
import wave
from types import SimpleNamespace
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

@pytest.mark.parametrize('language',['en','hi','mr'])
def test_short_audible_command_retried_without_vad(monkeypatch,language):
    import numpy as np
    calls=[]
    class Model:
        def transcribe(self,samples,**options):
            calls.append(options)
            return iter([] if options['vad_filter'] else [SimpleNamespace(text='book ticket')]),None
    monkeypatch.setattr(voice,'_models',{'small':Model()})
    monkeypatch.setattr(voice,'available_models',lambda:['small'])
    monkeypatch.setattr('faster_whisper.audio.decode_audio',lambda *a,**k:np.full(16000,0.02,dtype=np.float32))
    assert voice._transcribe(wav(1),language)=='book ticket'
    assert [call['vad_filter'] for call in calls]==[True,False]
    assert all(call['language']==(language if language!='en' else None) for call in calls)
    assert all('Barobar ahe' in call['initial_prompt'] and 'Sahi hai' in call['initial_prompt'] for call in calls)

def test_silence_is_not_retried(monkeypatch):
    calls=[]
    class Model:
        def transcribe(self,samples,**options):
            calls.append(options)
            return iter([]),None
    monkeypatch.setattr(voice,'_models',{'small':Model()})
    monkeypatch.setattr(voice,'available_models',lambda:['small'])
    assert voice._transcribe(wav(1),'hi')==''
    assert len(calls)==1

def test_uninstalled_model_is_rejected():
    with pytest.raises(ValueError,match='model_unavailable'):
        voice._transcribe(wav(1),'en','large')
