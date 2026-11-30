"""Self-hosted speech output for English, Hindi and Marathi."""
import os
import subprocess
import tempfile

VOICES = {'en':'en_US-kristin-medium','hi':'hi_IN-priyamvada-medium','mr':'mr_IN-google-medium'}


def synthesize(text: str, language: str) -> bytes:
    """Return a WAV stream. Input is passed through stdin, never a shell."""
    if language not in VOICES:
        raise ValueError('unsupported_language')
    voice_dir=os.getenv('PIPER_VOICE_DIR','/app/piper-voices')
    model=os.path.join(voice_dir,VOICES[language]+'.onnx')
    if not os.path.isfile(model): raise RuntimeError('speech_unavailable')
    with tempfile.NamedTemporaryFile(suffix='.wav') as output:
        result=subprocess.run(
            ['python','-m','piper','-m',model,'-f',output.name,'--',text],
            stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=30,check=False,
            env={**os.environ,'LANG':'C.UTF-8','LC_ALL':'C.UTF-8'},
        )
        output.seek(0);audio=output.read()
    if result.returncode or len(audio)<44: raise RuntimeError('speech_unavailable')
    return audio
