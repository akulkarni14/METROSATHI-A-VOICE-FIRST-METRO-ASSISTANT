import asyncio
import os
import secrets
import subprocess
import time
from pathlib import Path
from typing import Literal
import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel, Field
from .conversation import Session
from .network import NETWORK, TIMETABLES, DATA_DIR
from .voice import transcribe, available_models
from .tts import synthesize

app=FastAPI(title='MetroSathi',version='1.0.0')
# Single-process demo sessions expire after 60 minutes. Never store raw recordings.
sessions={}
limits={}
TTL=3600

class CreateSession(BaseModel):
    language: Literal['en','hi','mr']='en'

class Turn(BaseModel):
    language: Literal['en','hi','mr'] | None=None
    action: Literal['utterance','select','choose','confirm','book','confirm_booking','cancel','language']='utterance'
    text: str=Field(default='',max_length=2000)
    origin: str | None=None
    destination: str | None=None
    station: str | None=None

class SpeechOutput(BaseModel):
    language: Literal['en','hi','mr']
    text: str=Field(min_length=1,max_length=2000)

def get_session(sid):
    item=sessions.get(sid)
    if not item or time.monotonic()-item['time']>TTL:
        sessions.pop(sid,None)
        raise HTTPException(404,'session_expired')
    item['time']=time.monotonic()
    return item

@app.middleware('http')
async def restrict(request: Request, call_next):
    # Same-origin web proxy in production. Reject cross-site paid/session writes.
    if request.method=='POST':
        origin=request.headers.get('origin')
        allowed=os.getenv('ALLOWED_ORIGINS','http://localhost:5173,http://localhost:8080,http://127.0.0.1:5173,http://127.0.0.1:8080').split(',')
        if origin and origin not in allowed:
            from fastapi.responses import JSONResponse
            return JSONResponse({'detail':'origin_not_allowed'},status_code=403)
    response=await call_next(request)
    response.headers['X-Content-Type-Options']='nosniff'
    response.headers['Cache-Control']='no-store'
    return response

@app.get('/api/health')
def health(): return {'status':'ok','stations':len(NETWORK['stations'])}

@app.get('/api/network')
def network(): return NETWORK

@app.get('/api/timetables')
def timetables(): return TIMETABLES

@app.get('/api/timetables/{line}/pdf')
def timetable_pdf(line: Literal['orange','aqua']):
    root=Path(os.getenv('REFERENCE_DIR',DATA_DIR.parent))
    name='Metro_orange_line.pdf' if line=='orange' else 'Metro_Aqua_Line.pdf'
    return FileResponse(root/name,media_type='application/pdf',filename=name)

@app.get('/api/voice/capabilities')
def capabilities():
    models=available_models()
    default=os.getenv('DEFAULT_WHISPER_MODEL','small')
    return {'server_transcription':True,'server_speech':True,'speech_outputs':['browser','piper'],
            'recognition_models':models,'default_model':default if default in models else (models[0] if models else None),
            'default':'server','requires_api_key':False,'raw_audio_retained':False}

@app.post('/api/tts')
async def speech_output(payload: SpeechOutput):
    try:
        audio = await asyncio.to_thread(synthesize, payload.text, payload.language)
    except (RuntimeError, subprocess.TimeoutExpired):
        raise HTTPException(503,'speech_unavailable') from None
    return Response(audio,media_type='audio/wav',headers={'Cache-Control':'no-store'})

@app.post('/api/sessions')
def create(payload: CreateSession):
    now=time.monotonic()
    for key in list(sessions):
        if now-sessions[key]['time']>TTL: del sessions[key]
    if len(sessions)>=500: raise HTTPException(503,'session_capacity')
    sid=secrets.token_urlsafe(24); session=Session(language=payload.language); session.say('welcome')
    sessions[sid]={'value':session,'time':now,'lock':asyncio.Lock()}
    return {'id':sid,**session.snapshot()}

@app.post('/api/sessions/{sid}/turn')
async def turn(sid: str,payload: Turn):
    item=get_session(sid)
    async with item['lock']:
        try: return item['value'].update(payload)
        except ValueError as e: raise HTTPException(422,str(e)) from None

@app.post('/api/sessions/{sid}/transcribe')
async def transcription(sid: str,request: Request):
    item = get_session(sid)
    mime=request.headers.get('content-type','').split(';')[0]
    if mime not in ('audio/webm','audio/mp4','audio/ogg','audio/wav'): raise HTTPException(415,'unsupported_audio')
    now=time.monotonic()
    for key in list(limits):
        if not limits[key] or now-limits[key][-1]>60: del limits[key]
    # IP-level cap cannot be reset by creating another session.
    identity=request.client.host if request.client else 'unknown'
    recent=[t for t in limits.get(identity,[]) if now-t<60]
    if len(recent)>=12: raise HTTPException(429,'rate_limited')
    limits[identity]=recent+[now]
    audio=bytearray()
    async for chunk in request.stream():
        audio.extend(chunk)
        if len(audio)>5_000_000: raise HTTPException(413,'audio_too_large')
    if len(audio)<100: raise HTTPException(422,'empty_audio')
    model=request.headers.get('x-whisper-model',os.getenv('DEFAULT_WHISPER_MODEL','small'))
    try: return {'text':await transcribe(bytes(audio),mime,item['value'].language,model)}
    except ValueError as e: raise HTTPException(422,'model_unavailable' if str(e)=='model_unavailable' else 'invalid_audio') from None
    except RuntimeError as e:
        raise HTTPException(503,'voice_busy' if str(e)=='voice_busy' else 'voice_unavailable') from None
    except Exception:
        raise HTTPException(503,'voice_unavailable') from None
