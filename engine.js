// Bite rating engine. Load map.js first (it holds the coastline). Runs unchanged in the browser (index.html) and in Node (alerts.mjs).
// Everything you may want to tune is in the four tables below: WEIGHTS, SPOTS, SPECIES, SEASON.
{
const H=3600e3, D=24*H, TZ=2*H, rad=Math.PI/180; // all spots use UTC+2 all year
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

// Share of the feeding score. Season is separate: it multiplies the total.
const WEIGHTS={temp:26,tide:18,light:18,swell:14,wind:12,pressure:5,moon:5,solunar:2};

// lat/lon is just off the beach. sst=[yearly mean, half the summer-winter range], used only without live data.
// lag = hours from moon overhead to high tide, used only without live data.
// These are the reference beaches. Any other place blends its two neighbours along the coast.
const SPOTS=[
{id:'henties',name:'Henties Bay',area:'Namibia',reg:'NAM',lat:-22.15,lon:14.22,sst:[15.5,2.3],lag:2.4},
{id:'luderitz',name:'Lüderitz',area:'Namibia',reg:'NAM',lat:-26.65,lon:15.1,sst:[13.6,1.2],lag:2.4},
{id:'yzer',name:'Yzerfontein',area:'West Coast',reg:'WC',lat:-33.36,lon:18.12,sst:[14.2,1.2],lag:2.6},
{id:'kom',name:'Kommetjie',area:'Cape Peninsula, Atlantic side',reg:'WC',lat:-34.14,lon:18.32,sst:[13.9,1],lag:2.6},
{id:'strand',name:'Strandfontein',area:'False Bay, Cape Town',reg:'SC',lat:-34.12,lon:18.56,sst:[17.3,2.7],lag:2.6},
{id:'struis',name:'Struisbaai',area:'Agulhas',reg:'SC',lat:-34.82,lon:20.08,sst:[18,3],lag:2.7},
{id:'witsand',name:'Witsand',area:'Breede River mouth',reg:'SC',lat:-34.42,lon:20.88,sst:[18.4,3],lag:2.8},
{id:'mossel',name:'Mossel Bay',area:'Garden Route',reg:'SC',lat:-34.16,lon:22.2,sst:[18.5,3],lag:2.9},
{id:'sundays',name:'Sundays River mouth',area:'Algoa Bay',reg:'EC',lat:-33.76,lon:25.88,sst:[18.8,2.8],lag:3.1},
{id:'kenton',name:'Kenton-on-Sea',area:'Kariega and Bushmans mouths',reg:'EC',lat:-33.71,lon:26.69,sst:[18.6,2.2],lag:3.1},
{id:'el',name:'East London',area:'Eastern Cape',reg:'EC',lat:-33.04,lon:27.92,sst:[18.9,1.8],lag:3.2},
{id:'psj',name:'Port St Johns',area:'Wild Coast',reg:'KZN',lat:-31.65,lon:29.58,sst:[21.6,2.5],lag:3.3},
{id:'durban',name:'Durban',area:'KwaZulu-Natal',reg:'KZN',lat:-29.86,lon:31.08,sst:[23.1,2.5],lag:3.4},
{id:'lucia',name:'St Lucia',area:'KwaZulu-Natal',reg:'KZN',lat:-28.39,lon:32.46,sst:[24.1,2.6],lag:3.5},
{id:'sodwana',name:'Sodwana Bay',area:'KwaZulu-Natal',reg:'KZN',lat:-27.54,lon:32.71,sst:[24.6,2.6],lag:3.5},
{id:'ponta',name:'Ponta do Ouro',area:'Mozambique',reg:'MOZ',lat:-26.84,lon:32.92,sst:[24.7,2.6],lag:3.6},
{id:'tofo',name:'Tofo',area:'Mozambique',reg:'MOZ',lat:-23.85,lon:35.58,sst:[25.3,2.7],lag:3.8},
{id:'vil',name:'Vilankulo',area:'Mozambique',reg:'MOZ',lat:-22,lon:35.33,sst:[25.8,2.8],lag:4}];

// t=[too cold, ideal from, ideal to, too warm] in °C. li=[night, dawn and dusk, day]. sea: rough or calm water fish.
// limit=[South African minimum size, bag], closed=[from MMDD, to MMDD]
const SPECIES=[
{id:'elf',name:'Elf (shad)',sci:'Pomatomus saltatrix',from:'Shore',t:[12,16,22,26],tide:'push',li:[.6,1,.45],sea:'rough',moon:'any',limit:['30 cm',4],closed:[1001,1130]},
{id:'galjoen',name:'Galjoen',sci:'Dichistius capensis',from:'Shore',t:[10,12,18,22],tide:'push',li:[.5,.9,.85],sea:'rough',moon:'any',limit:['35 cm',2],closed:[1015,229]},
{id:'dkob',name:'Dusky kob',sci:'Argyrosomus japonicus',from:'Shore and estuary',t:[13,17,24,28],tide:'high',li:[1,.95,.35],sea:'rough',moon:'spring',limit:['60 cm',1]},
{id:'skob',name:'Silver kob',sci:'Argyrosomus inodorus',from:'Shore and boat',t:[11,14,20,24],tide:'push',li:[.9,1,.5],sea:'rough',moon:'spring',limit:['50 cm',5]},
{id:'leervis',name:'Leervis (garrick)',sci:'Lichia amia',from:'Shore and estuary',t:[14,18,24,28],tide:'push',li:[.25,1,.75],sea:'calm',moon:'any',limit:['70 cm',2]},
{id:'grunter',name:'Spotted grunter',sci:'Pomadasys commersonnii',from:'Estuary and surf',t:[14,18,25,29],tide:'push',li:[.75,.95,.7],sea:'calm',moon:'spring',limit:['40 cm',5]},
{id:'wsteen',name:'White steenbras',sci:'Lithognathus lithognathus',from:'Shore',t:[11,14,20,25],tide:'push',li:[.7,.9,.75],sea:'calm',moon:'spring',limit:['60 cm',1]},
{id:'wcsteen',name:'West coast steenbras',sci:'Lithognathus aureti',from:'Shore',t:[11,14,19,23],tide:'push',li:[.5,.9,.8],sea:'calm',moon:'any',limit:['60 cm',1]},
{id:'stump',name:'White stumpnose',sci:'Rhabdosargus globiceps',from:'Shore and boat',t:[10,13,19,23],tide:'push',li:[.5,.9,.8],sea:'calm',moon:'any',limit:null},
{id:'blacktail',name:'Blacktail (dassie)',sci:'Diplodus capensis',from:'Shore',t:[11,15,23,27],tide:'push',li:[.35,.85,.9],sea:'rough',moon:'any',limit:['20 cm',5]},
{id:'bream',name:'Bronze bream',sci:'Pachymetopon grande',from:'Shore',t:[14,17,23,26],tide:'high',li:[.3,.9,.9],sea:'rough',moon:'any',limit:['30 cm',2]},
{id:'yellowtail',name:'Yellowtail',sci:'Seriola lalandi',from:'Boat and rocks',t:[13,16,21,25],tide:'move',li:[.2,1,.8],sea:'calm',moon:'any',limit:['none',10]},
{id:'snoek',name:'Snoek',sci:'Thyrsites atun',from:'Boat',t:[10,12,17,20],tide:'move',li:[.6,1,.75],sea:'calm',moon:'any',limit:['60 cm',10]},
{id:'bronzie',name:'Bronze whaler',sci:'Carcharhinus brachyurus',from:'Shore',t:[13,16,22,26],tide:'high',li:[.8,1,.7],sea:'rough',moon:'any',limit:null},
{id:'couta',name:'King mackerel (couta)',sci:'Scomberomorus commerson',from:'Boat and ledges',t:[20,23,28,31],tide:'move',li:[.35,1,.7],sea:'calm',moon:'any',limit:['none',10]},
{id:'gt',name:'Kingfish',sci:'Caranx species',from:'Shore and boat',t:[20,23,29,32],tide:'move',li:[.5,1,.7],sea:'rough',moon:'spring',limit:['none',5]},
{id:'queenfish',name:'Queenfish',sci:'Scomberoides species',from:'Shore and boat',t:[20,23,29,32],tide:'move',li:[.2,1,.85],sea:'calm',moon:'any',limit:null},
{id:'yft',name:'Yellowfin tuna',sci:'Thunnus albacares',from:'Boat',t:[17,21,28,31],tide:'move',li:[.4,1,.75],sea:'calm',moon:'any',limit:['3.2 kg',10]}];

// How likely the fish is to be there, 0 to 9, January to December. Starting judgements: tune these first.
const SEASON={
NAM:{skob:'998764346889',wcsteen:'887776556788',blacktail:'777777777777',galjoen:'344567776543',bronzie:'999864334689'},
WC:{galjoen:'455678888765',stump:'766555667888',elf:'776532123456',snoek:'234689987543',yellowtail:'777532123467',wsteen:'554433345665',blacktail:'555555555555'},
SC:{elf:'888754334688',skob:'888765445678',dkob:'777665456777',leervis:'999864334789',grunter:'888754345788',wsteen:'666667889987',galjoen:'556678998765',blacktail:'777777777777',yellowtail:'999754333579',bronzie:'998753334689',stump:'665555667777'},
EC:{dkob:'887666678999',grunter:'678865688997',leervis:'888765445789',elf:'665567887665',wsteen:'555667888765',blacktail:'777777777777',bream:'555667888765',galjoen:'333456776543',bronzie:'887765556788'},
KZN:{elf:'323457899975',leervis:'211247999742',dkob:'544457889875',grunter:'766667889987',blacktail:'555678888765',bream:'555678888765',couta:'899985432346',gt:'999975444678',queenfish:'888875444567',yft:'777765444567'},
MOZ:{gt:'999976556789',couta:'899986544456',queenfish:'999876556789',yft:'666777655566',grunter:'555566666655'}};

const FACTORS={season:'Season',temp:'Water temp',tide:'Tide',light:'Light',swell:'Swell',wind:'Wind',pressure:'Pressure',moon:'Moon',solunar:'Solunar'};

// ---- sun and moon (standard low-precision formulas, as used by SunCalc) ----
const e=rad*23.4397;
const eq=(l,b)=>({ra:Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l)),dec:Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l))});
const dys=t=>t/864e5-10957.5;
const sunLon=d=>{const M=rad*(357.5291+.98560028*d);return M+rad*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M))+rad*102.9372+Math.PI};
const moonPos=d=>{const L=rad*(218.316+13.176396*d),M=rad*(134.963+13.064993*d),F=rad*(93.272+13.22935*d),E=rad*(297.85+12.190749*d),S=rad*(357.5291+.98560028*d);return[L+rad*(6.289*Math.sin(M)+1.274*Math.sin(2*E-M)+.658*Math.sin(2*E)-.186*Math.sin(S)),rad*5.128*Math.sin(F)]};
function sky(t,s){
 const d=dys(t),lst=rad*(280.16+360.9856235*d)+rad*s.lon,ph=rad*s.lat;
 const alt=c=>{const h=lst-c.ra;return[Math.asin(Math.sin(ph)*Math.sin(c.dec)+Math.cos(ph)*Math.cos(c.dec)*Math.cos(h))/rad,h]};
 const sl=sunLon(d),[ml,mb]=moonPos(d),[sun]=alt(eq(sl,0)),[moon,ha]=alt(eq(ml,mb));
 const phase=(((ml-sl)/(2*Math.PI))%1+1)%1; // 0 new, 0.5 full
 return{sun,moon,ha,phase,lit:(1-Math.cos(2*Math.PI*phase))/2};
}
const phaseName=p=>['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][Math.round(p*8)%8];

// ---- time ----
const midnight=t=>Math.floor((t+TZ)/D)*D-TZ;
const local=t=>new Date(t+TZ); // read with getUTC*
const mmdd=t=>{const d=local(t);return(d.getUTCMonth()+1)*100+d.getUTCDate()};

// ---- live feed (Open-Meteo, no key) ----
const q=(host,path,vars,days,spots)=>`https://${host}/v1/${path}?latitude=${spots.map(s=>+s.lat.toFixed(3))}&longitude=${spots.map(s=>+s.lon.toFixed(3))}&hourly=${vars}&timezone=Africa/Johannesburg&past_days=1&forecast_days=${days}`;
const MV={sst:'sea_surface_temperature',tide:'sea_level_height_msl',swell:'wave_height'},WV={wind:'wind_speed_10m',gust:'wind_gusts_10m',pres:'pressure_msl'};
function urls(spots,days=10){return[q('marine-api.open-meteo.com','marine',Object.values(MV),days,spots)+'&cell_selection=sea',q('api.open-meteo.com','forecast',Object.values(WV),days,spots)]}
async function fetchLive(spots,days=10){
 const get=async u=>{const r=await fetch(u);if(!r.ok)throw Error('Forecast feed answered '+r.status);const j=await r.json();return Array.isArray(j)?j:[j]};
 const[m,w]=await Promise.all(urls(spots,days).map(get)),out={};
 spots.forEach((s,i)=>{const o=out[s.id]={};
  for(const[src,map]of[[m[i],MV],[w[i],WV]])for(const k in map){const h=src.hourly;o[k]=new Map(h.time.map((x,j)=>[Date.parse(x+':00+02:00'),h[map[k]][j]]))}});
 return out;
}

// ---- hourly conditions for one spot ----
function conditions(s,live,t0,days){
 const L=live&&live[s.id],n=days*24,pad=14,raw=[];
 const at=(k,t)=>{const v=L&&L[k]&&L[k].get(t);return v==null?null:v};
 for(let i=-pad;i<n+pad;i++){
  const t=t0+i*H,a=sky(t,s);
  a.t=t;a.sst=at('sst',t);a.swell=at('swell',t);a.wind=at('wind',t);a.gust=at('gust',t);a.pres=at('pres',t);
  const p0=at('pres',t-12*H);a.dp=a.pres!=null&&p0!=null?a.pres-p0:null;
  a.tideLive=at('tide',t);
  a.tideEst=(.62+.3*Math.cos(4*Math.PI*a.phase))*Math.cos(2*(a.ha-s.lag*.9661*15*rad));
  if(a.sst==null){a.sst=s.sst[0]+s.sst[1]*Math.cos(2*Math.PI*((t-Date.UTC(local(t).getUTCFullYear(),0,1))/D-45)/365);a.sstEst=true}
  raw.push(a)}
 const out=[];
 for(let i=0;i<n;i++){const j=i+pad,c=raw[j],win=raw.slice(j-7,j+8);
  // never mix the two tide sources inside one window: their zero levels differ
  const k=win.every(x=>x.tideLive!=null)?'tideLive':'tideEst',v=win.map(x=>x[k]),lo=Math.min(...v),hi=Math.max(...v);
  c.tide=c[k];c.tideIsEst=k=='tideEst';c.level=(c.tide-lo)/(hi-lo||1);
  c.rate=clamp((raw[j+1][k]-raw[j-1][k])/((hi-lo||1)*.48),-1,1);
  // solunar: hours from moon overhead or underfoot (major), or rise and set (minor)
  const ha=((c.ha/rad)%180+180)%180,maj=Math.min(ha,180-ha)/14.5;
  c.sol=maj<=1?1:(raw[j-1].moon*raw[j+1].moon<0?.75:.4);out.push(c)}
 return out;
}

// ---- factor scores, each 0 to 1, null when there is no data ----
const trap=(v,[a,b,c,d])=>v<b?clamp((v-a)/(b-a||1)):v>c?clamp((d-v)/(d-c||1)):1;
function factors(sp,s,c){
 const m=local(c.t),mon=m.getUTCMonth(),day=m.getUTCDate(),T=s.cal[sp.id];
 const o=day<15?(mon+11)%12:(mon+1)%12,w=Math.abs(day-15)/30; // slide between months
 const season=(+T[mon]*(1-w)+ +T[o]*w)/9;
 const r=c.rate,tide={push:.25+.45*Math.max(0,r)+.3*c.level,high:.25+.75*c.level**1.3,move:.3+.7*Math.abs(r)}[sp.tide];
 const k=clamp((c.sun+10)/8),d=clamp((c.sun-6)/12),[N,G,Y]=sp.li;
 const light=c.sun<6?N+(G-N)*k:G+(Y-G)*d;
 const spring=Math.cos(2*Math.PI*c.phase)**2,calm=sp.sea=='calm';
 return{season,temp:trap(c.sst,sp.t),tide,light,
  swell:c.swell==null?null:.1+.9*trap(c.swell,calm?[-1,0,1.5,3.2]:[.2,1,2.4,4]),
  wind:c.wind==null?null:.1+.9*trap(c.wind,calm?[-1,0,18,42]:[-8,8,28,52]),
  pressure:c.dp==null?null:clamp(.7+c.dp*.04,.25,.95),
  moon:sp.moon=='spring'?.4+.6*spring:.6,solunar:c.sol};
}
function score(sp,s,c){
 const f=factors(sp,s,c);let a=0;
 for(const k in WEIGHTS)a+=WEIGHTS[k]*(f[k]??.75); // no data counts as middling, so an estimate can't score top marks
 // most hours land between .55 and .95, so stretch that band over the scale: only a day with nearly everything right scores high
 return 100*f.season**.6*Math.min(1,.35+f.temp)*clamp((a/100-.52)/.46)**1.35;
}
const rsa=s=>s.country=='ZA';
function closed(sp,s,t){if(!sp.closed||!rsa(s))return false;const x=mmdd(t),[a,b]=sp.closed;return a<=b?x>=a&&x<=b:x>=a||x<=b}
// the 60 cm, one-fish dusky kob rule is for east of Cape Agulhas
const limit=(sp,s)=>!rsa(s)||(sp.id=='dkob'&&s.lon<20)?null:sp.limit;
const speciesAt=s=>SPECIES.filter(x=>s.cal[x.id]);

// ---- any place: snap to the coast, then blend the two nearest reference beaches ----
const C=globalThis.COAST,KM=[0];
const dist=(a,b)=>Math.hypot((a[0]-b[0])*111.2*Math.cos((a[1]+b[1])/2*rad),(a[1]-b[1])*111.2);
for(let i=1;i<C.length;i++)KM.push(KM[i-1]+dist(C[i-1],C[i]));
const COASTKM=KM.at(-1);
function snap(lat,lon){let best={d:1e9};const f=Math.cos(lat*rad);
 for(let i=1;i<C.length;i++){const[a,b]=[C[i-1],C[i]],dx=(b[0]-a[0])*f,dy=b[1]-a[1],u=clamp(((lon-a[0])*f*dx+(lat-a[1])*dy)/(dx*dx+dy*dy||1)),q=[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])],d=dist(q,[lon,lat]);
  if(d<best.d)best={d,k:KM[i-1]+u*(KM[i]-KM[i-1]),lon:q[0],lat:q[1]}}
 return best}
function along(k){k=clamp(k,0,COASTKM);let i=KM.findIndex(x=>x>=k);if(i<1)i=1;const u=(k-KM[i-1])/(KM[i]-KM[i-1]||1);return{lon:C[i-1][0]+u*(C[i][0]-C[i-1][0]),lat:C[i-1][1]+u*(C[i][1]-C[i-1][1])}}
for(const x of SPOTS)x.k=snap(x.lat,x.lon).k;
const REF=[...SPOTS].sort((a,b)=>a.k-b.k),ORANGE=snap(-28.63,16.45).k,KOSI=snap(-26.86,32.89).k;
function place(lat,lon,name){
 const n=snap(lat,lon),i=REF.findIndex(x=>x.k>=n.k),B1=REF[i<0?REF.length-1:i],A=REF[i<0?REF.length-1:Math.max(0,i-1)],w=B1.k==A.k?0:(n.k-A.k)/(B1.k-A.k),mix=(a,b)=>a*(1-w)+b*w;
 const cal={},ca=SEASON[A.reg],cb=SEASON[B1.reg];
 for(const f of SPECIES){const a=ca[f.id],b=cb[f.id];if(!a&&!b)continue;const v=[...Array(12)].map((_,m)=>mix(+(a?.[m]??0),+(b?.[m]??0)));if(Math.max(...v)>=2)cal[f.id]=v}
 return{id:n.lat.toFixed(3)+','+n.lon.toFixed(3),name,lat:n.lat,lon:n.lon,asked:[lat,lon],km:n.d,k:n.k,country:n.k<ORANGE?'NAM':n.k>KOSI?'MOZ':'ZA',
  sst:[mix(A.sst[0],B1.sst[0]),mix(A.sst[1],B1.sst[1])],lag:mix(A.lag,B1.lag),cal};
}
// ---- forecast at 20 coast points, blended to any place between them ----
const NP=20,coastPoints=()=>[...Array(NP)].map((_,i)=>({id:'c'+i,...along(COASTKM*i/(NP-1))}));
// turn point records (each {sst,swell,wind,gust,pres}, all with get(t)) into one record for a place. Tide is left out: it can't be blended.
function blend(recs,s){
 const x=s.k/COASTKM*(NP-1),i=Math.min(NP-2,Math.floor(x)),u=x-i,out={};
 for(const k of['sst','swell','wind','gust','pres'])out[k]={get(t){const a=recs[i][k].get(t),b=recs[i+1][k].get(t);return a==null?b:b==null?a:a+(b-a)*u}};
 return out;
}
function unpack(saved){
 const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',t0=Date.parse(saved.from),F=[['swell',0,.1],['wind',0,2],['gust',0,2],['pres',985,1],['sst',10,.35]];
 return saved.rows.map(row=>Object.fromEntries(F.map(([k,b,st],f)=>{const v=[...Array(row.length/5)].map((_,j)=>{const c=row[j*5+f];return c=='_'?null:b+A.indexOf(c)*st});
  return[k,{get(t){const x=(t-t0)/(6*H),i=Math.floor(x);if(x<0||i>=v.length)return null;const a=v[i],q=x-i;if(!q)return a;const n=v[i+1];return a==null||n==null?null:a+(n-a)*q}}]})));
}

// hourly rating for one day: one fish, or the average of the top three open fish
function dayHours(s,cond,fish){
 const t=cond[0].t,fs=speciesAt(s).filter(f=>!closed(f,s,t)&&(fish=='all'||f.id==fish));
 if(!fs.length)return null;
 return cond.map(c=>{const v=fs.map(f=>score(f,s,c)).sort((a,b)=>b-a).slice(0,3);return v.reduce((a,b)=>a+b,0)/v.length});
}

// ---- forecast: for every day and fish, the best three hours ----
function forecast(s,live,now=Date.now(),days=10){
 const t0=midnight(now),cond=conditions(s,live,t0,days),fish=speciesAt(s),hours={};
 for(const f of fish)hours[f.id]=cond.map(c=>score(f,s,c));
 const out=[];
 for(let d=0;d<days;d++){
  const t=t0+d*D,i0=d*24,open=fish.filter(f=>!closed(f,s,t));
  const from=d?0:Math.min(21,Math.floor((now-t0)/H));
  const all=[];for(let h=0;h<24;h++){const v=open.map(f=>hours[f.id][i0+h]).sort((a,b)=>b-a).slice(0,3);all.push(v.reduce((a,b)=>a+b,0)/(v.length||1))}
  const best=v=>{let b={rating:-1};for(let h=from;h<=21;h++){const r=(v[h]+v[h+1]+v[h+2])/3;if(r>b.rating)b={rating:r,hour:h}}b.rating=Math.round(b.rating);return b};
  const list=fish.map(f=>{const v=hours[f.id].slice(i0,i0+24);return{fish:f,closed:closed(f,s,t),hours:v,...best(v)}}).sort((a,b)=>a.closed-b.closed||b.rating-a.rating);
  const c=cond.slice(i0,i0+24);
  out.push({t,cond:c,all:{hours:all,...best(all)},list,
   rough:c.some(x=>x.swell>=3||x.gust>=55),
   live:c.every(x=>x.swell!=null&&x.wind!=null&&!x.sstEst)});
 }
 return out;
}

// cfg={species:'all'|[ids],threshold}; list=[{place,days:forecast()}]. One entry per place and day, in date order.
function alerts(cfg,list){
 const out=[];
 for(const{place,days}of list)for(const d of days){
  const hit=d.list.filter(x=>!x.closed&&x.rating>=cfg.threshold&&(cfg.species=='all'||cfg.species.includes(x.fish.id)));
  if(hit.length)out.push({spot:place,day:d,hit,all:cfg.species=='all'&&d.all.rating>=cfg.threshold});
 }
 return out.sort((a,b)=>a.day.t-b.day.t||b.hit[0].rating-a.hit[0].rating);
}
const hh=h=>String(h).padStart(2,'0')+':00';
const word=r=>r>=80?'On the bite':r>=70?'Good':r>=55?'Fair':r>=40?'Slow':'Poor';
globalThis.Bite={coastPoints,blend,unpack,COASTKM,snap,along,place,dayHours,clamp,WEIGHTS,SPOTS,SPECIES,SEASON,FACTORS,sky,phaseName,midnight,local,urls,fetchLive,conditions,factors,score,forecast,alerts,closed,limit,rsa,speciesAt,hh,word,H,D};
}
