"""Self-hosted speech output for English, Hindi and Marathi."""
import os
import subprocess

VOICES = {'en': 'en-us', 'hi': 'hi', 'mr': 'mr'}


def synthesize(text: str, language: str) -> bytes:
    """Return a WAV stream. Input is passed through stdin, never a shell."""
    if language not in VOICES:
        raise ValueError('unsupported_language')
    result = subprocess.run(
        ['espeak-ng', '--stdout', '--stdin', '-v', VOICES[language], '-s', '155'],
        input=text.encode('utf-8'), stdout=subprocess.PIPE,
        stderr=subprocess.PIPE, timeout=15, check=False,
        env={**os.environ, 'LANG': 'C.UTF-8', 'LC_ALL': 'C.UTF-8'},
    )
    if result.returncode or len(result.stdout) < 44:
        raise RuntimeError('speech_unavailable')
    return result.stdout
