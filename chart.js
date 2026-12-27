// The two maps. Both offer: coast(colours), place(p,label,colour), fly(lat,lon,span), night(0..1)
{
const B=Bite,MY=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI,IY=y=>(2*Math.atan(Math.exp(-y*Math.PI/180))-Math.PI/2)*180/Math.PI;
// split the coast into about 120 coloured pieces
const PIECES=[];{const n=120;for(let i=0;i<n;i++){const a=B.COASTKM*i/n,b=B.COASTKM*(i+1)/n,p=[B.along(a)];
 for(let k=a+4;k<b;k+=4)p.push(B.along(k));p.push(B.along(b));PIECES.push({k:(a+b)/2,pts:p})}}
globalThis.PIECES=PIECES;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;

globalThis.makeChart=(el,onTap)=>{
 const pt=p=>p[0].toFixed(3)+' '+MY(p[1]).toFixed(3),path=(l,z)=>l.map(r=>'M'+r.map(pt).join('L')+(z?'Z':'')).join('');
 const land=path(LAND,1),grat=[];for(let o=5;o<=45;o+=5)grat.push(`M${o} 8V45`);for(let a=-40;a<=10;a+=5)grat.push(`M0 ${MY(a)}H50`);
 el.innerHTML=`<svg class="chart" role="application" aria-label="Map of the Southern African coast. Tap the coast to choose a place."><rect x="-60" y="-60" width="180" height="180" fill="#04171f"/>
 <g fill="none" stroke-linejoin="round">${[[5,'#051d27'],[3.4,'#072631'],[2.1,'#0a313d'],[1.1,'#0e404b'],[.45,'#14535c']].map(([w,c])=>`<path d="${land}" stroke="${c}" stroke-width="${w}"/>`).join('')}</g>
 <path d="${grat.join('')}" stroke="#7fd6cf" stroke-opacity=".12" fill="none" vector-effect="non-scaling-stroke"/>
 <path d="${land}" fill="#17251f"/><path d="${path(BORDERS)}" fill="none" stroke="#4a6356" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
 <rect id="nt" x="-60" y="-60" width="180" height="180" fill="#00060c" opacity="0"/>
 <g id="glow" fill="none" stroke-linecap="round" stroke-opacity=".28">${PIECES.map(()=>'<path stroke-width="17" vector-effect="non-scaling-stroke"/>').join('')}</g>
 <g id="line" fill="none" stroke-linecap="round">${PIECES.map(()=>'<path stroke-width="4.5" vector-effect="non-scaling-stroke"/>').join('')}</g>
 <g id="names"></g><g id="mk"></g></svg>`;
 const svg=el.firstChild,$=s=>svg.querySelector(s),gl=[...$('#glow').children],ln=[...$('#line').children];
 PIECES.forEach((p,i)=>{const d='M'+p.pts.map(q=>pt([q.lon,q.lat])).join('L');gl[i].setAttribute('d',d);ln[i].setAttribute('d',d)});
 let V={x:25,y:29,s:30},W=1,Hh=1,raf,mk=null; // centre and width in degrees
 const show=()=>{const h=V.s*Hh/W,u=V.s/W;svg.setAttribute('viewBox',`${V.x-V.s/2} ${V.y-h/2} ${V.s} ${h}`);
  const lvl=u<.012?3:u<.034?2:1,used=[];
  $('#names').innerHTML=PLACES.filter(p=>p[4]&&p[4]<=lvl).sort((a,b)=>a[4]-b[4]).map(([n,,la,lo])=>{const x=lo,y=MY(la);if(Math.abs(x-V.x)>V.s*.6||Math.abs(y-V.y)>h*.6)return'';
   n=n.replace(/ \(.*/,'');const w=n.length*7.2*u,left=la>-33.6&&lo<19,south=lo<28.2&&!left,ax=left?x-12*u-w:south?x-w/2:x+12*u,ay=south?y+26*u:y+5*u;
   if(used.some(b=>ax<b[0]+b[2]&&ax+w>b[0]&&Math.abs(ay-b[1])<17*u))return'';used.push([ax,ay,w]);
   return`<circle cx="${x}" cy="${y}" r="${2.6*u}" fill="#fff"/><text x="${ax}" y="${ay}" font-size="${14*u}" fill="#e9f7f3" stroke="#04171f" stroke-width="${3.4*u}" paint-order="stroke">${n}</text>`}).join('');
  if(mk){const x=mk.lon,y=MY(mk.lat);$('#mk').innerHTML=`<circle cx="${x}" cy="${y}" r="${7*u}" fill="${mk.c}" stroke="#04100f" stroke-width="${2.5*u}"/><circle cx="${x}" cy="${y}" r="${13*u}" fill="none" stroke="${mk.c}" stroke-width="${2*u}"/><path d="M${x} ${y-14*u}v${-14*u}" stroke="${mk.c}" stroke-width="${2*u}"/><circle cx="${x}" cy="${y-48*u}" r="${21*u}" fill="${mk.c}" stroke="#04100f" stroke-width="${2*u}"/><text x="${x}" y="${y-41*u}" text-anchor="middle" font-size="${20*u}" font-weight="800" fill="#04100f">${mk.t}</text>`}};
 const lim=()=>{V.s=B.clamp(V.s,.5,46);V.x=B.clamp(V.x,8,42);V.y=B.clamp(V.y,14,42)};
 const go=(x,y,s,ms=1100)=>{cancelAnimationFrame(raf);const a={...V},t0=performance.now();if(still)ms=1;
  const hop=Math.max(0,Math.min(22,Math.hypot(x-a.x,y-a.y)*1.5)-Math.max(a.s,s))*.8;
  const f=t=>{const u=Math.min(1,(t-t0)/ms),k=u<.5?4*u**3:1-(-2*u+2)**3/2;V={x:a.x+(x-a.x)*k,y:a.y+(y-a.y)*k,s:Math.exp(Math.log(a.s)*(1-k)+Math.log(s)*k)+hop*Math.sin(Math.PI*k)};show();if(u<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
 const at=(cx,cy)=>{const r=svg.getBoundingClientRect(),u=V.s/W;return[V.x+(cx-r.left-W/2)*u,V.y+(cy-r.top-Hh/2)*u]};
 const zoomAt=(cx,cy,f)=>{cancelAnimationFrame(raf);const a=at(cx,cy);V.s*=f;lim();const b=at(cx,cy);V.x+=a[0]-b[0];V.y+=a[1]-b[1];lim();show()};
 const P=new Map();let moved=0;
 svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size==1)moved=0;cancelAnimationFrame(raf)};
 svg.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);
  if(P.size==2){const q=[...P].find(([i])=>i!=e.pointerId)[1],d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(n[0]-q[0],n[1]-q[1]);if(d1>5)zoomAt((n[0]+q[0])/2,(n[1]+q[1])/2,d0/d1);moved=99}
  else if(P.size==1&&moved>5){const u=V.s/W;V.x-=(n[0]-o[0])*u;V.y-=(n[1]-o[1])*u;lim();show()}P.set(e.pointerId,n)};
 svg.onpointerup=e=>{if(P.size==1&&moved<=5){const[x,y]=at(e.clientX,e.clientY);onTap(IY(y),x)}P.delete(e.pointerId)};svg.onpointercancel=e=>P.delete(e.pointerId);
 svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(e.deltaY*.0016))},{passive:false});
 const z=document.createElement('div');z.className='zoom';z.innerHTML='<button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button>';el.append(z);
 z.children[0].onclick=()=>go(V.x,V.y,Math.max(.5,V.s/2),300);z.children[1].onclick=()=>go(V.x,V.y,Math.min(46,V.s*2),300);
 const roMap=new ResizeObserver(()=>{W=svg.clientWidth||1;Hh=svg.clientHeight||1;show()});roMap.observe(svg);
 return{coast:c=>c.forEach((k,i)=>{ln[i].setAttribute('stroke',k);gl[i].setAttribute('stroke',k)}),
  place:(p,t,c)=>{mk={lat:p.lat,lon:p.lon,t,c};show()},fly:(la,lo,s)=>go(lo,MY(la),s),night:o=>$('#nt').setAttribute('opacity',o*.5),
  whole:()=>W/Hh>1.1?go(25,30.2,32,900):go(25.6,27,37,900)};
};

globalThis.makeGoogle=async(el,onTap,key)=>{
 await new Promise((ok,no)=>{globalThis.gmReady=ok;globalThis.gm_authFailure=()=>{no(Error('Google refused the key'));globalThis.gmFailed?.()};
  const s=document.createElement('script');s.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(key)+'&v=weekly&loading=async&callback=gmReady';s.onerror=()=>no(Error('Google Maps could not load'));document.head.append(s);setTimeout(()=>no(Error('Google Maps took too long')),12000)});
 const[{Map:GMap,Polyline},{AdvancedMarkerElement},{AutocompleteSuggestion,AutocompleteSessionToken}]=await Promise.all(['maps','marker','places'].map(l=>google.maps.importLibrary(l)));
 el.innerHTML='<div class="gm"></div>';
 const map=new GMap(el.firstChild,{center:{lat:-29,lng:25},zoom:5,mapId:'DEMO_MAP_ID',mapTypeId:'hybrid',gestureHandling:'greedy',disableDefaultUI:true,zoomControl:true,mapTypeControl:false,clickableIcons:false,backgroundColor:'#04171f'});
 const lines=PIECES.map(p=>{const path=p.pts.map(q=>({lat:q.lat,lng:q.lon}));return[new Polyline({map,path,strokeWeight:15,strokeOpacity:.28,clickable:false}),new Polyline({map,path,strokeWeight:5,clickable:false})]});
 const pin=document.createElement('div');pin.className='pin';const mk=new AdvancedMarkerElement({map,content:pin});
 map.addListener('click',e=>onTap(e.latLng.lat(),e.latLng.lng()));
 let tok=null,m3=null;
 return{coast:c=>c.forEach((k,i)=>lines[i].forEach(l=>l.setOptions({strokeColor:k}))),
  place:(p,t,c)=>{mk.position={lat:p.lat,lng:p.lon};pin.innerHTML='<b>'+t+'</b>';pin.style.setProperty('--c',c)},
  fly:(la,lo,s)=>{map.panTo({lat:la,lng:lo});map.setZoom(Math.round(Math.log2(el.clientWidth*360/256/s)))},night(){},
  whole:()=>map.fitBounds({south:-36,north:-18,west:11,east:38}),
  async search(q){tok??=new AutocompleteSessionToken();const{suggestions}=await AutocompleteSuggestion.fetchAutocompleteSuggestions({input:q,sessionToken:tok,includedRegionCodes:['za','na','mz','ls','sz','bw','zw']});
   return suggestions.filter(x=>x.placePrediction).map(x=>({name:x.placePrediction.mainText?.text||x.placePrediction.text.text,area:x.placePrediction.secondaryText?.text||'',
    async locate(){const p=x.placePrediction.toPlace();await p.fetchFields({fields:['location']});tok=null;return[p.location.lat(),p.location.lng()]}}))},
  async orbit(p){ // photorealistic 3D fly-around
   if(m3){m3.remove();m3=null;return false}
   const{Map3DElement}=await google.maps.importLibrary('maps3d'),cam={center:{lat:p.lat,lng:p.lon,altitude:0},range:3800,tilt:68,heading:20};
   m3=new Map3DElement(cam);m3.mode='HYBRID';m3.className='m3';el.append(m3);if(!still)m3.flyCameraAround({camera:cam,durationMillis:60000,repeatCount:3});return true}};
};
}
