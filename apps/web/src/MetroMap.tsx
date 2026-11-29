import type { Language, Network, Journey } from './types';
import { copy } from './i18n';
export function MetroMap({network,journey,lang}:{network:Network;journey:Journey|null;lang:Language}){
 const t=copy[lang];
 const positions:Record<string,[number,number]>={};
 network.lines.orange.stations.forEach((id,i)=>positions[id]=[242,32+i*18]);
 network.lines.aqua.stations.forEach((id,i)=>{if(id!=='sitabuldi')positions[id]=[449-i*23,158]});
 // Both line sequences meet at the exact interchange coordinate.
 positions.sitabuldi=[242,158];
 const selected=new Set(journey?.path||[]);
 const labels=['automotive-square','khapri','prajapati-nagar','lokmanya-nagar','sitabuldi','airport','nagpur-railway-station'];
 return <div className="map-card"><div className="section-heading"><div><h2>{t.map}</h2><p>{t.mapSub}</p></div><span className="map-symbol">N</span></div>
 <svg viewBox="0 0 510 385" role="img" aria-label={t.map} className="metro-map">
 <defs><pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".7" fill="#cfdae6"/></pattern></defs>
 <rect width="510" height="385" fill="url(#dots)"/>
 {Object.values(network.lines).map(line=><polyline key={line.id} points={line.stations.map(id=>positions[id].join(',')).join(' ')} stroke={line.color} strokeWidth="5" strokeLinejoin="round" fill="none" opacity={journey?.legs.some(l=>l.line===line.id)||!journey?1:.25}/>) }
 {network.stations.map(s=>{const [x,y]=positions[s.id];const active=selected.has(s.id);return <g key={s.id}><circle cx={x} cy={y} r={s.id==='sitabuldi'?7:active?4:2.8} fill={active?'#183b75':'white'} stroke={s.lines.length===2?'#183b75':network.lines[s.lines[0]].color} strokeWidth="2"><title>{s.names[lang]}</title></circle>
 {labels.includes(s.id)&&<text x={x+(s.lines.includes('orange')?13:0)} y={y+(s.id==='sitabuldi'?-14:s.lines.includes('orange')?4:s.id==='nagpur-railway-station'?28:-16)} textAnchor={s.lines.includes('orange')?'start':s.id==='prajapati-nagar'?'end':s.id==='lokmanya-nagar'?'start':'middle'}>{s.names[lang]}</text>}</g>})}
 </svg><div className="legend"><span><i className="orange-dot"/>{t.orange}</span><span><i className="aqua-dot"/>{t.aqua}</span><small>{t.schematic}</small></div></div>
}
