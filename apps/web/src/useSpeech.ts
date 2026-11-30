import { useEffect, useRef, useState } from 'react';
import type { Language } from './types';
import { copy } from './i18n';

type Recognition={lang:string;interimResults:boolean;continuous:boolean;onstart:(()=>void)|null;onresult:((e:any)=>void)|null;onerror:((e:any)=>void)|null;onend:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void};
declare global { interface Window { SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition } }
export function useSpeech(lang:Language,sid:string|null,onTranscript:(text:string)=>void){
 const [status,setStatus]=useState('ready');
 const [notice,setNotice]=useState('');
 const [muted,setMuted]=useState(false);
 const [provider,setProvider]=useState('server');
 const [outputProvider,setOutputProvider]=useState('piper');
 const [model,setModel]=useState('small');
 const rec=useRef<Recognition|null>(null), recorder=useRef<MediaRecorder|null>(null), stream=useRef<MediaStream|null>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const silenceTimer=useRef<ReturnType<typeof setInterval>|null>(null);
 const audioContext=useRef<AudioContext|null>(null);
 const request=useRef<AbortController|null>(null);
 const playbackContext=useRef<AudioContext|null>(null);
 const playbackSource=useRef<AudioBufferSourceNode|null>(null);
 const speechRequest=useRef<AbortController|null>(null);
 const utterance=useRef<SpeechSynthesisUtterance|null>(null);
 const speechVersion=useRef(0);
 const epoch=useRef(0);
 const listening=useRef(false);
 const transcriptHandler=useRef(onTranscript);transcriptHandler.current=onTranscript;
 const t=copy[lang];
 function clearMeter(){
   if(silenceTimer.current)clearInterval(silenceTimer.current);
   silenceTimer.current=null;
   void audioContext.current?.close().catch(()=>{});audioContext.current=null;
 }
 function stopPlayback(){
   speechVersion.current++;
   speechRequest.current?.abort();speechRequest.current=null;
   if(utterance.current){utterance.current.onend=null;utterance.current.onerror=null;utterance.current=null}
   const source=playbackSource.current;
   if(source){source.onended=null;source.stop();source.disconnect();playbackSource.current=null}
   window.speechSynthesis?.cancel();
 }
 function unlockPlayback(){
   try{
     const context=playbackContext.current||new AudioContext();
     playbackContext.current=context;
     if(context.state==='suspended')void context.resume();
   }catch{/* Text guidance remains available when Web Audio is unavailable. */}
 }
 function stop(){
   clearMeter();stopPlayback();request.current?.abort();request.current=null;
   epoch.current++; listening.current=false;rec.current?.abort();rec.current=null;
   if(recorder.current?.state==='recording'){recorder.current.onstop=null;recorder.current.stop()}
   stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;
   if(timer.current)clearTimeout(timer.current);
   setStatus('ready');
 }
 useEffect(()=>{stop();setNotice('');return stop},[lang,sid]);
 async function speak(text:string){
   if(muted||!text.trim())return;
   // Resume Web Audio while this may still be a direct user gesture. Audio that
   // arrives after the TTS request can then play without the browser blocking it.
   unlockPlayback();
   const current=epoch.current;
   stopPlayback();setNotice('');setStatus('speaking');
   const version=speechVersion.current;
   const active=()=>current===epoch.current&&version===speechVersion.current;
   const controller=new AbortController();speechRequest.current=controller;
   try{
     const synth=window.speechSynthesis;
     const tryBrowser=async()=>{
      if(!synth||typeof SpeechSynthesisUtterance==='undefined')return false;
       // Browsers may populate their voice list asynchronously on first use.
       if(!synth.getVoices().length)await new Promise<void>(resolve=>{
         const done=()=>{clearTimeout(timeout);synth.removeEventListener('voiceschanged',done);resolve()};
         const timeout=setTimeout(done,600);synth.addEventListener('voiceschanged',done);
       });
       if(!active())return;
       const voices=synth.getVoices().filter(v=>v.lang.toLowerCase().replace('_','-').split('-')[0]===lang);
       const voice=voices.find(v=>v.lang.toLowerCase()===`${lang}-in`)||voices.find(v=>v.localService)||voices[0];
       if(voice){
         const spoken=await new Promise<boolean>(resolve=>{
           const speech=new SpeechSynthesisUtterance(text);utterance.current=speech;
           speech.voice=voice;speech.lang=voice.lang;speech.rate=1;
           speech.onend=()=>resolve(true);speech.onerror=()=>resolve(false);
           try{synth.speak(speech)}catch{resolve(false)}
         });
         if(!active())return;
         utterance.current=null;
         if(spoken)return true;
       }
       return false;
     };
     const tryPiper=async()=>{
       try{
         const response=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:lang,text}),signal:controller.signal});
         if(!response.ok)return false;
         const bytes=await response.arrayBuffer();
         if(!active())return false;
         const context=playbackContext.current||new AudioContext();
         playbackContext.current=context;
         if(context.state==='suspended')await context.resume();
         const buffer=await context.decodeAudioData(bytes);
         if(!active())return false;
         const source=context.createBufferSource();source.buffer=buffer;source.connect(context.destination);playbackSource.current=source;
         source.onended=()=>{if(playbackSource.current===source)playbackSource.current=null;if(active())setStatus('ready')};
         source.start();return true;
       }catch(e){if(e instanceof DOMException&&e.name==='AbortError')throw e;return false}
     };
     const spoken=outputProvider==='piper'
       ?await tryPiper()||await tryBrowser()
       :await tryBrowser()||await tryPiper();
     if(spoken){if(outputProvider==='browser')setStatus('ready');return}
     throw new Error('speech_unavailable');
   }catch{if(active()){setNotice('Voice playback could not start. Tap Listen again.');setStatus('ready')}}
 }
 async function toggle(){
   setNotice('');
   unlockPlayback();
   if(listening.current){
     if(recorder.current?.state==='recording')recorder.current.stop();else if(rec.current)rec.current.stop();else stop();
     return;
   }
   stop();const current=epoch.current;
   if(!window.isSecureContext){setNotice('Microphone access requires localhost or HTTPS. Open http://localhost:8080 on this computer.');setStatus('error');return}
   if(provider==='browser'){
     const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
     if(!SR){setNotice(t.unsupported);setStatus('error');return}
     const recognition=new SR();rec.current=recognition;recognition.lang=lang+'-IN';recognition.continuous=true;recognition.interimResults=false;
     let received=false;
     recognition.onstart=()=>{if(current===epoch.current){listening.current=true;setStatus('listening')}};
     recognition.onresult=e=>{if(current!==epoch.current)return;const result=e.results[e.resultIndex??e.results.length-1];if(result?.isFinal===false)return;const transcript=result?.[0]?.transcript;if(!transcript)return;received=true;listening.current=false;recognition.stop();setStatus('ready');transcriptHandler.current(transcript)};
     recognition.onerror=e=>{if(current!==epoch.current)return;listening.current=false;const errors:Record<string,string>={'not-allowed':t.micDenied,'service-not-allowed':'The browser speech service is blocked. Allow microphone access or choose Cloud transcription if configured.','network':'The browser speech service could not connect. Check your connection or choose Cloud transcription if configured.','audio-capture':'No working microphone was found. Select an input device in your operating system and browser settings.','language-not-supported':'This browser speech service does not support the selected language. Try another language or Cloud transcription.'};setNotice(errors[e.error]||t.noSpeech);setStatus('error')};
     recognition.onend=()=>{if(current!==epoch.current)return;listening.current=false;rec.current=null;if(timer.current)clearTimeout(timer.current);setStatus(s=>s==='error'?s:'ready');if(!received)setNotice(n=>n||t.noSpeech)};
     try{listening.current=true;recognition.start();setStatus('listening');timer.current=setTimeout(()=>{if(current===epoch.current&&rec.current===recognition)recognition.stop()},20000)}catch{listening.current=false;setNotice(t.noSpeech);setStatus('error')}
   }else{
     try{
       listening.current=true;setStatus('listening');
       const media=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
       if(current!==epoch.current){media.getTracks().forEach(track=>track.stop());return}
       stream.current=media;
       const mime=['audio/webm','audio/mp4','audio/ogg'].find(m=>MediaRecorder.isTypeSupported(m));
       if(!mime)throw new Error('unsupported');
       const capture=new MediaRecorder(media,{mimeType:mime});recorder.current=capture;const chunks:BlobPart[]=[];
       capture.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
       capture.onstop=async()=>{
         listening.current=false;
         clearMeter();
         media.getTracks().forEach(track=>track.stop());if(timer.current)clearTimeout(timer.current);
         if(current!==epoch.current)return;
         setStatus('processing');
         try{
           const controller=new AbortController();request.current=controller;
           const result=await fetch(`/api/sessions/${sid}/transcribe`,{method:'POST',headers:{'Content-Type':mime,'X-Whisper-Model':model},body:new Blob(chunks,{type:mime}),signal:controller.signal});
           if(!result.ok){const error=await result.json();throw new Error(error.detail||'voice_unavailable')}
           const data=await result.json();if(current!==epoch.current)return;
           listening.current=false;setStatus('ready');if(data.text?.trim())transcriptHandler.current(data.text);else setNotice(t.noSpeech);
         }catch(e){if(current===epoch.current){setNotice(e instanceof Error&&e.message==='voice_busy'?'Speech recognition is busy. Please try again in a moment.':t.networkError);setStatus('error')}}
       };
       capture.start();setStatus('listening');timer.current=setTimeout(()=>{if(capture.state==='recording')capture.stop()},20000);
       // Submit after speech followed by a pause; tap-to-stop remains available.
       // If Web Audio is unavailable, recording still works with the button.
       try{
         const context=new AudioContext();audioContext.current=context;
         await context.resume();
         if(current!==epoch.current||capture.state!=='recording'){clearMeter();return}
         const source=context.createMediaStreamSource(media),analyser=context.createAnalyser();
         analyser.fftSize=2048;source.connect(analyser);
         const samples=new Float32Array(analyser.fftSize);
         let voicedFrames=0,lastVoice=performance.now();
         silenceTimer.current=setInterval(()=>{
           if(current!==epoch.current||capture.state!=='recording'){clearMeter();return}
           analyser.getFloatTimeDomainData(samples);
           const rms=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length);
           if(rms>0.015){voicedFrames++;lastVoice=performance.now()}
           if(voicedFrames>=3&&performance.now()-lastVoice>=1800)capture.stop();
         },100);
       }catch{clearMeter()}
     }catch(e){if(current!==epoch.current)return;listening.current=false;setNotice(e instanceof DOMException&&e.name==='NotAllowedError'?t.micDenied:t.unsupported);setStatus('error');stream.current?.getTracks().forEach(track=>track.stop())}
   }
 }
 return {status,notice,muted,provider,setProvider:(p:string)=>{stop();setProvider(p)},outputProvider,setOutputProvider:(p:string)=>{stopPlayback();setOutputProvider(p)},model,setModel:(p:string)=>{stop();setModel(p)},toggle,stop,speak,unlock:unlockPlayback,toggleMute:()=>{stopPlayback();setMuted(!muted);setStatus('ready')}};
}
