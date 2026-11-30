import {useEffect,useState} from 'react';
import type {Journey, Language} from './types';
import {copy} from './i18n';
import './schedule.css';

const labels={
 en:{title:'Published train times',note:'PDF timetable · IST · not live tracking',first:'First departure',last:'Last departure',depart:'Departs',arrive:'Arrives',all:'View all scheduled trips',empty:'No complete trip is listed for this section in the supplied timetable.',transfer:'Each line is shown separately. Check the arrival and onward departure when changing at Sitabuldi.',source:'Source PDF'},
 hi:{title:'प्रकाशित ट्रेन समय',note:'PDF समय-सारणी · IST · लाइव ट्रैकिंग नहीं',first:'पहला प्रस्थान',last:'अंतिम प्रस्थान',depart:'प्रस्थान',arrive:'आगमन',all:'सभी निर्धारित यात्राएँ देखें',empty:'दी गई समय-सारणी में इस खंड की पूरी यात्रा दर्ज नहीं है।',transfer:'हर लाइन की समय-सारणी अलग है। सीताबर्डी पर बदलते समय आगमन और अगला प्रस्थान देखें।',source:'मूल PDF'},
 mr:{title:'प्रकाशित ट्रेनच्या वेळा',note:'PDF वेळापत्रक · IST · थेट ट्रॅकिंग नाही',first:'पहिले प्रस्थान',last:'शेवटचे प्रस्थान',depart:'प्रस्थान',arrive:'आगमन',all:'सर्व नियोजित फेऱ्या पहा',empty:'दिलेल्या वेळापत्रकात या भागासाठी संपूर्ण फेरी नोंदलेली नाही.',transfer:'प्रत्येक लाइनचे वेळापत्रक स्वतंत्र आहे. सीताबर्डी येथे बदलताना आगमन आणि पुढील प्रस्थान तपासा.',source:'मूळ PDF'},
};

export function ScheduleCard({route,lang,name}:{route:Journey;lang:Language;name:(id:string)=>string}){
 const t=labels[lang];
 const [now,setNow]=useState(()=>new Date());
 const [expanded,setExpanded]=useState<Record<number,boolean>>({});
 useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(timer)},[]);
 useEffect(()=>setExpanded({}),[route]);
 const local=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(now);
 const seconds=(time:string)=>time.split(':').reduce((total,value,index)=>total+Number(value)*[3600,60,1][index],0);
 const upcoming={en:'Next departures today',hi:'आज की अगली ट्रेनें',mr:'आजच्या पुढील गाड्या'}[lang];
 const ended={en:'No more scheduled departures today. View the full schedule below.',hi:'आज कोई और निर्धारित ट्रेन नहीं है। पूरी समय-सारणी नीचे देखें।',mr:'आज आणखी नियोजित गाड्या नाहीत. संपूर्ण वेळापत्रक खाली पहा.'}[lang];
 const hide={en:'Hide full schedule',hi:'पूरी समय-सारणी छिपाएँ',mr:'संपूर्ण वेळापत्रक लपवा'}[lang];
 return <section className="journey-schedule" aria-label={t.title}>
  <h3>{t.title}</h3><p className="schedule-note">{t.note}</p>
  {route.legs.map((leg,i)=>{
   const next=(leg.schedule?.trips||[]).filter(trip=>seconds(trip.departure)>=seconds(local)).sort((a,b)=>seconds(a.departure)-seconds(b.departure)).slice(0,3);
   return <div className="scheduled-leg" key={i}>
   <span className={'line-tag '+leg.line}>{copy[lang][leg.line as 'orange'|'aqua']}</span>
   <p>{name(leg.stations[0])} → {name(leg.stations[leg.stations.length-1])}</p>
   {leg.schedule?.trips.length?<>
    <h4>{upcoming}</h4>
    {next.length?<div className="schedule-table-scroll"><table><thead><tr><th>{t.depart}</th><th>{t.arrive}</th></tr></thead><tbody>{next.map(trip=><tr key={trip.id}><td>{trip.departure}</td><td>{trip.arrival}</td></tr>)}</tbody></table></div>:<p>{ended}</p>}
    <button className="text-button" aria-expanded={!!expanded[i]} aria-controls={`full-schedule-${i}`} onClick={()=>setExpanded(value=>({...value,[i]:!value[i]}))}>{expanded[i]?hide:t.all} ({leg.schedule.trips.length})</button>
    {expanded[i]&&<div id={`full-schedule-${i}`}>
     <div className="schedule-range"><div><small>{t.first}</small><strong>{leg.schedule.first_departure}</strong></div><div><small>{t.last}</small><strong>{leg.schedule.last_departure}</strong></div></div>
     <div className="schedule-table-scroll"><table><thead><tr><th>{t.depart}</th><th>{t.arrive}</th></tr></thead><tbody>{leg.schedule.trips.map(trip=><tr key={trip.id}><td>{trip.departure}</td><td>{trip.arrival}</td></tr>)}</tbody></table></div>
    </div>}
   </>:<p>{t.empty}</p>}
   <a href={`/api/timetables/${leg.line}/pdf`} target="_blank" rel="noreferrer">{t.source}</a>
  </div>})}
  {route.legs.length>1&&<p className="schedule-note">{t.transfer}</p>}
 </section>;
}
