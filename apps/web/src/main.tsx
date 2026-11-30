import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowRight,ArrowUpRight,AudioLines,Check,CheckCircle2,ChevronRight,Clock3,Globe2,Headphones,Info,MapPin,Mic,Navigation,Route,Send,Settings2,ShieldCheck,TrainFront,Volume2,VolumeX,X} from 'lucide-react';
import {api,type Network,type Snapshot,type Language,type Turn} from './types';
import {copy,languageNames} from './i18n';
import {useSpeech} from './useSpeech';
import {MetroMap} from './MetroMap';
import {ScheduleCard} from './ScheduleCard';
import './styles.css';
import './desktop.css';
import './fare.css';

function App(){
 const [lang,setLang]=useState<Language>('en'),[network,setNetwork]=useState<Network|null>(null),[session,setSession]=useState<Snapshot|null>(null),[sid,setSid]=useState<string|null>(null);
 const [started,setStarted]=useState(false),[tab,setTab]=useState('journey'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [text,setText]=useState(''),[heard,setHeard]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[capabilities,setCapabilities]=useState<{server_transcription:boolean;recognition_models:string[];default_model:string}|null>(null);
 const lock=useRef(false);const t=copy[lang];
 const speech=useSpeech(lang,sid,(value)=>{setHeard(value);void send({text:value})});
 useEffect(()=>{api<Network>('/network').then(setNetwork).catch(()=>setError(copy.en.networkError));api<{server_transcription:boolean;recognition_models:string[];default_model:string}>('/voice/capabilities').then(c=>{setCapabilities(c);if(c.default_model)speech.setModel(c.default_model)}).catch(()=>{})},[]);
 useEffect(()=>{document.documentElement.lang=lang},[lang]);
 useEffect(()=>{if(sid&&session)speech.speak(session.message)},[sid]);
 async function start(){
  speech.unlock();setBusy(true);setError('');speech.stop();
  try{const s=await api<Snapshot>('/sessions',{language:lang});setSid(s.id!);setSession(s);setStarted(true);setFrom('');setTo('');setHeard('')}
  catch{setError(t.networkError)}finally{setBusy(false)}
 }
 async function send(payload:Turn){
  if(!sid||lock.current)return;
  speech.unlock();lock.current=true;setBusy(true);setError('');speech.stop();
  try{const next=await api<Snapshot>(`/sessions/${sid}/turn`,{...payload,language:lang});setSession(next);setFrom(next.origin||'');setTo(next.destination||'');speech.speak(next.message)}
  catch(e){setError(e instanceof Error&&e.message==='session_expired'?t.sessionExpired:t.networkError)}
  finally{lock.current=false;setBusy(false)}
 }
 async function changeLanguage(value:Language){
  speech.stop();setLang(value);setError('');
  if(!sid)return;
  setBusy(true);lock.current=true;
  try{setSession(await api<Snapshot>(`/sessions/${sid}/turn`,{action:'language',language:value}))}catch{setError(copy[value].networkError)}
  finally{setBusy(false);lock.current=false}
 }
 const name=(id:string|null)=>network?.stations.find(s=>s.id===id)?.names[lang]||'';
 const route=session?.route||null;
 const selectedChanged=from!==(session?.origin||'')||to!==(session?.destination||'');
 function selectStation(role:'from'|'to',value:string){
   speech.stop();
   const nextFrom=role==='from'?value:from,nextTo=role==='to'?value:to;
   setFrom(nextFrom);setTo(nextTo);
   void send({action:'select',origin:nextFrom,destination:nextTo});
 }
 const status=busy?'processing':speech.status;
 return <div className="shell">
 <header><a className="brand" href="#" onClick={e=>{e.preventDefault();setTab('journey')}}><span className="brand-icon"><TrainFront size={23}/></span><span>Metro<span className="brand-light">Sathi</span><small>{t.tagline}</small></span></a>
 <nav aria-label="Main"><button className={tab==='journey'?'active':''} onClick={()=>setTab('journey')}><Route size={16}/>{t.journey}</button><button className={tab==='timetables'?'active':''} onClick={()=>setTab('timetables')}><Clock3 size={16}/>{t.timetables}</button></nav>
 <label className="language"><Globe2 size={17}/><span className="sr-only">{t.language}</span><select aria-label={t.language} value={lang} disabled={busy} onChange={e=>void changeLanguage(e.target.value as Language)}>{Object.entries(languageNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></header>
 <main>
 {!started&&tab==='journey'?<section className="welcome"><div className="welcome-art"><TrainFront size={62}/><div className="welcome-lines"><i/><i/></div></div><span className="eyebrow">METROSATHI · NAGPUR</span><h1>{t.welcome}</h1><p>{t.selectLanguage}</p><div className="language-choices">{Object.entries(languageNames).map(([id,label])=><button key={id} className={lang===id?'chosen':''} onClick={()=>setLang(id as Language)}>{label}{lang===id&&<Check size={17}/>}</button>)}</div><button className="primary" onClick={()=>void start()} disabled={busy||!network}>{busy?t.loading:t.start}<ArrowRight size={18}/></button></section>:
 tab==='timetables'?<section className="schedule"><span className="eyebrow">{t.city}</span><h1>{t.scheduleTitle}</h1><p className="lead">{t.scheduleSub}</p><div className="notice"><Info size={20}/><span>{t.scheduleWarning}</span></div><div className="schedule-grid">{(['orange','aqua'] as const).map(line=><article className="schedule-card" key={line}><span className={'line-tag '+line}><TrainFront size={15}/>{t[line]}</span><h2>{t[line==='orange'?'orangeDirection':'aquaDirection']}</h2><p className="archive-label">{t.historic}</p><dl><dt>{t.effective}</dt><dd>{t[line==='orange'?'orangeDate':'aquaDate']}</dd></dl><a href={`/api/timetables/${line}/pdf`} target="_blank" rel="noreferrer">{t.pdf}<ArrowUpRight size={17}/></a></article>)}</div><article className="source-card"><h2>{t.timetables}</h2><p>{t.detail}</p><p>{t.naming}</p><a href="https://www.metrorailnagpur.com/nagpur-metro-passenger-services/time-table" target="_blank" rel="noreferrer">{t.official}<ArrowUpRight size={17}/></a></article></section>:
 <><div className="intro"><div><span className="eyebrow"><span className="tiny-dot"/>{t.eyebrow}</span><h1>{t.title.split('\n').map((line,i)=><React.Fragment key={line}>{i>0&&<br/>}{line}</React.Fragment>)}</h1><p>{t.subtitle}</p></div><div className="steps"><span className="done">01 {t.step1}</span><ChevronRight size={13}/><span className={session?.state==='confirm_stations'?'done':''}>02 {t.step2}</span><ChevronRight size={13}/><span className={route?'done':''}>03 {t.step3}</span></div></div>
 <div className="main-grid"><section className="left-column">
 <div className="voice-card"><div className="voice-top"><span className="assistant-mark"><AudioLines size={18}/></span><div><h2>MetroSathi</h2><p>{t.assistant}</p></div><span className="voice-actions"><button aria-label={speech.muted?t.unmute:t.mute} onClick={speech.toggleMute}>{speech.muted?<VolumeX size={18}/>:<Volume2 size={18}/>}</button><button aria-label={t.replay} disabled={busy} onClick={()=>speech.speak(session?.message||'')}><Headphones size={18}/></button></span></div>
<div className="voice-center"><div className={'mic-orbit '+(status==='listening'?'is-listening':'')}><button type="button" className="mic" aria-label={status==='listening'?t.stop:t.tap} title={status==='listening'?t.stop:t.tap} onClick={()=>void speech.toggle()} disabled={busy||status==='processing'}>{status==='listening'?<AudioLines size={35}/>:<Mic size={35}/>}</button></div><div className={'wave '+(status==='listening'||status==='speaking'?'moving':'')}>{Array.from({length:23},(_,i)=><i key={i} style={{height:8+(Math.sin(i*2.3)+1)*10,animationDelay:i*.07+'s'}}/>)}</div><span className="voice-status">{t[status as 'ready'|'listening'|'processing'|'speaking'|'error']||t.ready}</span><p className="voice-hint">{status==='listening'?t.stop:t.tap}</p><p className="assistant-message" aria-live="polite">{session?.message}</p></div>
 {heard&&<div className="transcript"><small>{t.heard}</small><p>{heard}</p></div>}
 {speech.notice&&<p role="status" className="inline-notice">{speech.notice}</p>}
 {!!session?.candidates.length&&<div className="choices">{session.candidates.map(id=><button key={id} disabled={busy} onClick={()=>void send({action:'choose',station:id})}>{name(id)}<ArrowRight size={16}/></button>)}</div>}
 {session?.state==='confirm_stations'&&!selectedChanged&&<div className="confirmation"><div><MapPin size={17}/>{name(session.origin)}<ArrowRight size={15}/>{name(session.destination)}</div><button className="primary" disabled={busy} onClick={()=>void send({action:'confirm'})}>{t.confirm}<Check size={17}/></button><button className="text-button" disabled={busy} onClick={()=>void send({action:'cancel'})}>{t.cancel}</button></div>}
 <div className="voice-bottom"><small>{t.try}</small><button disabled={busy} onClick={()=>{setHeard(t.example);void send({text:lang==='en'?'Sitabuldi se Airport South jaana hai':lang==='hi'?'सीताबर्डी से एयरपोर्ट साउथ जाना है':'सीताबर्डी वरून विमानतळ साऊथ ला जायचे आहे'})}}>{t.example}<ArrowUpRight size={14}/></button></div>
 </div>
 <form className="typed-input" onSubmit={e=>{e.preventDefault();if(text.trim()){setHeard(text);void send({text});setText('')}}}><input aria-label={t.type} placeholder={t.type} value={text} onChange={e=>setText(e.target.value)} maxLength={2000}/><button type="submit" aria-label={t.send} disabled={busy||!text.trim()}><Send size={18}/></button></form>
 <div className="station-form"><div className="station-fields">{(['from','to'] as const).map(role=><label key={role}><span><span className={'station-dot '+role}/>{t[role]}</span><select aria-label={t[role]} value={role==='from'?from:to} disabled={busy} onChange={e=>selectStation(role,e.target.value)}><option value="">{t.choose}</option>{network?.stations.map(s=><option key={s.id} value={s.id}>{s.names[lang]}</option>)}</select></label>)}</div><button className="review-button" disabled={busy||!from||!to} onClick={()=>void send({action:'select',origin:from,destination:to})}>{t.review}<ArrowRight size={17}/></button></div>
 <div className="voice-settings" aria-label={t.voiceSettings}>
  <div className="voice-settings-head"><span><Settings2 size={17}/>{t.voiceSettings}</span><small>{t.noKeyBadge}</small></div>
  <label className="voice-setting"><span><strong>{t.recognitionEngine}</strong><small>{t.inputHelp}</small></span><select aria-label={t.recognitionEngine} value={speech.provider} disabled={busy} onChange={e=>speech.setProvider(e.target.value)}><option value="server">{t.cloud}</option><option value="browser">{t.browserInput}</option></select></label>
  {speech.provider==='server'&&<label className="voice-setting"><span><strong>{t.recognitionModel}</strong><small>{t.qualityHelp}</small></span><select aria-label={t.recognitionModel} value={speech.model} disabled={busy} onChange={e=>speech.setModel(e.target.value)}>{(['small','medium','large'] as const).map(id=><option key={id} value={id} disabled={!capabilities?.recognition_models?.includes(id)}>{t[`${id}Model` as 'smallModel'|'mediumModel'|'largeModel']}{!capabilities?.recognition_models?.includes(id)?` · ${t.modelUnavailable}`:''}</option>)}</select></label>}
  <label className="voice-setting"><span><strong>{t.speakingVoice}</strong><small>{t.outputHelp}</small></span><select aria-label={t.speakingVoice} value={speech.outputProvider} disabled={busy} onChange={e=>speech.setOutputProvider(e.target.value)}><option value="browser">{t.browser}</option><option value="piper">{t.piper}</option></select></label>
  <p className="voice-settings-note"><Info size={14}/><span>{speech.provider==='server'?t.cloudNote:t.voiceNote}</span></p>
 </div>
 </section><section className="right-column">
 {route&&!selectedChanged?<article className="route-card"><div className="section-heading"><div><span className="eyebrow">{t.route}</span><h2>{name(route.origin)} <ArrowRight size={18}/> {name(route.destination)}</h2></div><CheckCircle2 size={22}/></div><div className="route-stats"><span><strong>{route.stops}</strong> {t.stops}</span><span>{route.interchanges.length?`1 ${t.transfer}`:t.direct}</span></div><div className="route-legs">{route.legs.map((leg,i)=><div key={leg.line}>{i>0&&<div className="interchange"><Navigation size={15}/>{name(leg.stations[0])} · {t.transfer}</div>}<div className="leg-heading"><span className={'line-tag '+leg.line}>{t[leg.line as 'orange'|'aqua']}</span><small>{t.towards} {name(leg.towards)}</small></div><ol style={{'--line-color':network?.lines[leg.line].color} as React.CSSProperties}>{leg.stations.map((id,j)=><li key={id} className={j===0||j===leg.stations.length-1?'endpoint':''}>{name(id)}</li>)}</ol></div>)}</div><ScheduleCard route={route} lang={lang} name={name}/>
 <div className="actual-fare"><span>{t.fare}</span><strong>₹{route.fare.value}</strong><small>{t.fareNote}</small></div>
 {session?.booking?<div className="booking" aria-live="polite"><span><CheckCircle2 size={18}/>{session.booking.status==='cancelled'?t.cancelled:t.demo}</span><strong>{session.booking.id}</strong><p>{name(route.origin)} → {name(route.destination)}</p><strong>{t.fare}: ₹{route.fare.value}</strong><p>{t.demoNote}</p></div>:<button className="primary booking-button" disabled={busy} onClick={()=>void send({action:session?.state==='confirm_booking'?'confirm_booking':'book'})}>{session?.state==='confirm_booking'?t.bookConfirm:t.book}<ArrowRight size={17}/></button>}
 <button className="text-button" disabled={busy} onClick={()=>void send({action:'cancel'})}>{t.cancel}</button></article>:<article className="route-placeholder"><span><Route size={26}/></span><div><h2>{t.routeWaiting}</h2><p>{selectedChanged?t.correction:t.routeWaitingSub}</p></div></article>}
 {session?.booking?.status==='cancelled'&&<div className="notice"><Check size={18}/>{t.cancelled}</div>}
 {network&&<MetroMap network={network} journey={selectedChanged?null:route} lang={lang}/>}
 <div className="trust-note"><ShieldCheck size={19}/><p><strong>{t.data}</strong><br/>{t.checked} · {network?.source.network_checked_on} <a href={network?.source.network_source} target="_blank" rel="noreferrer" aria-label={t.source}><ArrowUpRight size={13}/></a></p><span className="trust-lines"><i/><i/></span></div>
 </section></div></>}
 {error&&<div className="error-banner" role="alert"><Info size={18}/>{error}<button onClick={()=>void start()}>{t.reset}</button><button aria-label={t.cancel} onClick={()=>setError('')}><X size={17}/></button></div>}
 </main><footer><span className="footer-brand"><TrainFront size={16}/> MetroSathi</span><span>{t.city}</span>{started&&<button onClick={()=>void start()} disabled={busy}>{t.reset}<ArrowRight size={14}/></button>}</footer></div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
