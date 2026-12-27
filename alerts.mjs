// Sends one phone notification a day (through ntfy.sh) if a chosen spot reaches your level in the next few days.
// Test without sending:  node alerts.mjs --dry
import './map.js';
import './engine.js';
import {readFileSync} from 'node:fs';
const cfg={daysAhead:4,...JSON.parse(readFileSync(new URL('alerts.json',import.meta.url)))};
const dry=process.argv.includes('--dry'),topic=process.env.NTFY_TOPIC,B=globalThis.Bite;
if(!dry&&!topic){console.error('Set NTFY_TOPIC first.');process.exit(1)}
const places=cfg.places.map(p=>B.place(p.lat,p.lon,p.name)),live=await B.fetchLive(places,cfg.daysAhead+2);
// skip today: the run is in the late afternoon. Skip days with gaps in the live feed.
const hits=B.alerts(cfg,places.map(place=>({place,days:B.forecast(place,live,Date.now(),cfg.daysAhead+1).slice(1).filter(d=>d.live)})));
if(!hits.length){console.log('Nothing reaches',cfg.threshold,'yet.');process.exit(0)}
const day=t=>new Intl.DateTimeFormat('en-ZA',{weekday:'short',day:'numeric',month:'short',timeZone:'Africa/Johannesburg'}).format(t);
const line=x=>`${day(x.day.t)}, ${x.spot.name}: ${x.all?'all fish on. ':''}${x.hit.slice(0,3).map(h=>h.fish.name+' '+h.rating).join(', ')}. Best ${B.hh(x.hit[0].hour)} to ${B.hh(x.hit[0].hour+3)}${x.day.rough?'. ROUGH SEA':''}`;
const top=hits.reduce((a,b)=>b.hit[0].rating>a.hit[0].rating?b:a);
const msg={topic,title:`${top.spot.name} ${day(top.day.t)}: ${top.hit[0].fish.name} ${top.hit[0].rating}`,message:hits.slice(0,8).map(line).join('\n'),tags:['fishing_pole_and_fish'],...(process.env.APP_URL&&{click:process.env.APP_URL})};
if(dry)console.log(msg.title+'\n'+msg.message);
else{const r=await fetch('https://ntfy.sh',{method:'POST',body:JSON.stringify(msg)});if(!r.ok)throw Error('ntfy answered '+r.status);console.log('Sent',hits.length,'alerts.')}
