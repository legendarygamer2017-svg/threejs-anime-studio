// World navigation: minimap, teleport zones, WASD fly/walk, bookmarks.
// Own code, no assets. Camera override consumed by index frame loop.
export const NAV_ZONES={
 hero:{label:'⭐ Hero',pos:[2.5,2.2,6],look:[0,1.2,0]},
 world:{label:'🌍 Open world aerial',pos:[86,74,118],look:[0,0,0]},
 detail:{label:'🏙 Detail district',pos:[-62,11,88],look:[24,3,84]},
 broadcast:{label:'📺 TV studio',pos:[-42,8,114],look:[-54,4,86]},
 fiveg:{label:'📶 5G + data centre',pos:[34,11,120],look:[52,5,88]},
 lively:{label:'🌏 Real KL aerial',pos:[0,34,58],look:[0,4,0]},
 klcc:{label:'🏢 KLCC',pos:[22,16,26],look:[2,6,-4]},
 harbour:{label:'⚓ Harbour / port',pos:[-70,26,70],look:[-95,3,35]},
 topo:{label:'⛰ Mountains / valley',pos:[70,34,86],look:[95,8,40]},
 dungeon:{label:'🏰 Dungeon gate',pos:[0,9,52],look:[0,3,34]},
 forest:{label:'🌲 Rainforest',pos:[-78,17,252],look:[-78,4,202]},
 desert:{label:'🏜 Desert',pos:[-2,15,252],look:[-2,3,202]},
 snow:{label:'❄ Snow',pos:[36,16,252],look:[36,3,202]},
 beach:{label:'🏖 Beach + lighthouse',pos:[94,13,258],look:[110,2,224]},
 sea:{label:'🌊 Sea + tides',pos:[108,5,268],look:[108,-2,232]},
 realcity:{label:'🏙 Real city (OSM)',pos:[0,42,-92],look:[0,4,-165]}};
export function createNav(THREE,{camera,onStatus=()=>{}}={}){
 const cam={active:false,mode:'fly',pos:new THREE.Vector3(0,15,124),
  look:new THREE.Vector3(0,4,84),yaw:0,pitch:-.25,speed:14};
 const keys=new Set();let bookmarks=[];
 try{bookmarks=JSON.parse(localStorage.getItem('studio-bookmarks')||'[]');}catch(e){}
 function syncAngles(){const d=cam.look.clone().sub(cam.pos);
  cam.yaw=Math.atan2(-d.x,-d.z);cam.pitch=Math.asin(d.y/(d.length()||1));}
 function teleport(key){const z=NAV_ZONES[key];if(!z)return null;
  cam.pos.fromArray(z.pos);cam.look.fromArray(z.look);cam.active=true;syncAngles();
  onStatus('🧭 Teleport: '+z.label);return z;}
 function setView(pos,look){cam.pos.fromArray(pos);cam.look.fromArray(look);
  cam.active=true;syncAngles();}
 function forward(){return new THREE.Vector3(-Math.sin(cam.yaw)*Math.cos(cam.pitch),
  Math.sin(cam.pitch),-Math.cos(cam.yaw)*Math.cos(cam.pitch));}
 function tick(dt){
  if(!cam.active||!keys.size)return;
  const f=forward(),r=new THREE.Vector3(Math.cos(cam.yaw),0,-Math.sin(cam.yaw));
  const move=new THREE.Vector3();
  if(keys.has('w'))move.add(f);if(keys.has('s'))move.sub(f);
  if(keys.has('d'))move.add(r);if(keys.has('a'))move.sub(r);
  if(keys.has('e')||keys.has(' '))move.y+=1;
  if(keys.has('q'))move.y-=1;
  if(cam.mode==='walk'){move.y=0;
   if(move.lengthSq())move.normalize();
   cam.pos.addScaledVector(move,cam.speed*.45*dt);cam.pos.y=1.7;}
  else if(move.lengthSq())cam.pos.addScaledVector(move.normalize(),cam.speed*dt);
  cam.pos.x=Math.max(-280,Math.min(280,cam.pos.x));
  cam.pos.z=Math.max(-280,Math.min(360,cam.pos.z));
  cam.pos.y=Math.max(.6,Math.min(220,cam.pos.y));
  cam.look.copy(cam.pos).add(forward());}
 function turn(dx,dy){if(!cam.active)return;
  cam.yaw-=dx*.004;cam.pitch=Math.max(-1.35,Math.min(1.35,cam.pitch-dy*.004));
  cam.look.copy(cam.pos).add(forward());}
 function zoom(factor){if(!cam.active)return;
  cam.pos.addScaledVector(forward(),factor*6);
  cam.look.copy(cam.pos).add(forward());}
 function addBookmark(name){const b={name:name||('Bookmark '+(bookmarks.length+1)),
   pos:cam.pos.toArray(),look:cam.look.toArray()};
  bookmarks.push(b);bookmarks=bookmarks.slice(-24);
  try{localStorage.setItem('studio-bookmarks',JSON.stringify(bookmarks));}catch(e){}
  return b;}
 function goBookmark(i){const b=bookmarks[i];if(!b)return null;
  setView(b.pos,b.look);onStatus('🔖 '+b.name);return b;}
 function drawMinimap(canvas){
  const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  g.clearRect(0,0,W,H);g.fillStyle='rgba(10,26,38,.88)';
  g.beginPath();g.roundRect(0,0,W,H,14);g.fill();
  const mx=x=>(x+150)/300*W,mz=z=>(z+200)/480*H;
  g.fillStyle='#2e7fb8';g.fillRect(0,mz(215),W,H-mz(215)); // sea south
  g.fillStyle='#3f7d4a';g.fillRect(mx(-130),mz(-70),mx(130)-mx(-130),mz(150)-mz(-70));
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;
  g.beginPath();g.moveTo(mx(-130),mz(0));g.lineTo(mx(130),mz(0));
  g.moveTo(mx(0),mz(-70));g.lineTo(mx(0),mz(150));g.stroke();
  g.fillStyle='#f2c134';g.fillRect(mx(-46),mz(64),mx(46)-mx(-46),mz(108)-mz(64)); // detail
  g.fillStyle='#c9d4de';g.fillRect(mx(-55),mz(-55),mx(55)-mx(-55),mz(55)-mz(-55)); // KL
  g.font='bold 11px sans-serif';g.fillStyle='#10202e';
  g.fillText('KL',mx(-8),mz(0));g.fillText('DETAIL',mx(-20),mz(88));
  g.fillStyle='#fff';g.fillText('SEA',mx(-12),mz(240));
  for(const [k,z] of Object.entries(NAV_ZONES)){
   g.fillStyle='#ff88bb';g.beginPath();
   g.arc(mx(z.look[0]),mz(z.look[2]),3.2,0,7);g.fill();}
  // camera arrow
  const cx=mx(cam.pos.x),cy=mz(cam.pos.z);
  g.save();g.translate(cx,cy);g.rotate(Math.atan2(Math.cos(cam.yaw),-Math.sin(cam.yaw))+Math.PI/2);
  g.fillStyle='#33ffcc';g.beginPath();g.moveTo(0,-8);g.lineTo(5,6);g.lineTo(-5,6);
  g.closePath();g.fill();g.restore();
  g.fillStyle='#fff';g.font='bold 12px sans-serif';g.fillText('N ↑',8,16);}
 return {cam,keys,teleport,setView,tick,turn,zoom,addBookmark,goBookmark,drawMinimap,
  get bookmarks(){return bookmarks;},
  stats:()=>({active:cam.active,mode:cam.mode,pos:cam.pos.toArray().map(v=>+v.toFixed(1)),
   bookmarks:bookmarks.length,zones:Object.keys(NAV_ZONES).length})};}
