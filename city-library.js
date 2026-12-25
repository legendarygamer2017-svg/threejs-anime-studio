// Real cities streamed from OpenStreetMap (© OpenStreetMap contributors, ODbL),
// no token/account. One city at a time, previous disposed (memory LOD).
// Buildings/roads/rail/water/POI/heights/roofs/facade colours/signs/lamps/traffic.
// Fallback: labelled procedural skyline when Overpass is unreachable.
export const CITY_LIST={
 kl:{label:'🇲🇾 Kuala Lumpur',lat:3.153,lon:101.714},
 singapore:{label:'🇸🇬 Singapore',lat:1.290,lon:103.852},
 tokyo:{label:'🇯🇵 Tokyo',lat:35.681,lon:139.767},
 seoul:{label:'🇰🇷 Seoul',lat:37.566,lon:126.978},
 bangkok:{label:'🇹🇭 Bangkok',lat:13.756,lon:100.502},
 jakarta:{label:'🇮🇩 Jakarta',lat:-6.200,lon:106.817},
 london:{label:'🇬🇧 London',lat:51.507,lon:-0.128},
 paris:{label:'🇫🇷 Paris',lat:48.857,lon:2.352},
 newyork:{label:'🇺🇸 New York',lat:40.758,lon:-73.986},
 sydney:{label:'🇦🇺 Sydney',lat:-33.869,lon:151.209},
 dubai:{label:'🇦🇪 Dubai',lat:25.197,lon:55.274},
 shanghai:{label:'🇨🇳 Shanghai',lat:31.230,lon:121.474}};
export function createCity(THREE,{scene,onStatus=()=>{}}={}){
 const group=new THREE.Group();group.name='real-city';group.position.set(0,0,-165);
 group.visible=false;scene.add(group);
 let current=null,statsData=null,disposed=0;const traffic=[];
 const S=0.055; // 1m -> .055 units
 const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
 const mat=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
 function label(parent,text,x,y,z,scale=.7,color='#fff'){
  const c=document.createElement('canvas');c.width=512;c.height=80;const g=c.getContext('2d');
  g.fillStyle='rgba(8,20,32,.78)';g.beginPath();g.roundRect(6,10,500,60,16);g.fill();
  g.fillStyle=color;g.font='bold 30px sans-serif';g.textAlign='center';
  g.fillText(text.slice(0,34),256,50);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
  sp.position.set(x,y,z);sp.scale.set(11*scale,1.7*scale,1);parent.add(sp);return sp;}
 function facadeTexture(){ // shared window atlas, tinted by vertex colour
  const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');
  g.fillStyle='#ffffff';g.fillRect(0,0,128,256);
  for(let f=0;f<12;f++)for(let w=0;w<4;w++){
   g.fillStyle=Math.random()<.35?'#ffe6a8':'#5a7a94';
   g.fillRect(10+w*30,12+f*20,20,13);
   g.fillStyle='rgba(255,255,255,.45)';g.fillRect(12+w*30,14+f*20,7,9);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
 function disposeGroup(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose();
   const ms=Array.isArray(o.material)?o.material:[o.material];
   ms.forEach(m=>{if(m){if(m.map)m.map.dispose();m.dispose();}});disposed++;});
  group.remove(g);}
 async function fetchCity(city){
  const d=0.0075,box=[city.lat-d,city.lon-d*1.4,city.lat+d,city.lon+d*1.4].join(',');
  const q='[out:json][timeout:20];('+
   'way["building"]('+box+');way["highway"]('+box+');'+
   'way["railway"~"rail|subway|light_rail|tram"]('+box+');'+
   'way["natural"="water"]('+box+');way["waterway"]('+box+');'+
   'node["amenity"]('+box+');node["shop"]('+box+');node["tourism"]('+box+');'+
   'node["railway"="station"]('+box+'););out geom 900;';
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),22000);
  try{const r=await fetch('https://overpass-api.de/api/interpreter?data='+
    encodeURIComponent(q),{signal:ctl.signal});
   if(!r.ok)throw new Error('HTTP '+r.status);
   return await r.json();}
  finally{clearTimeout(to);}}
 function project(lat,lon,city){
  const x=(lon-city.lon)*111320*Math.cos(city.lat*Math.PI/180)*S;
  const z=-(lat-city.lat)*110540*S;return [x,z];}
 function buildFromOSM(city,data){
  const g=new THREE.Group();group.add(g);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(150,150),
   mat(0x7d8f74,1));ground.rotation.x=-Math.PI/2;ground.position.y=-.08;
  ground.receiveShadow=true;g.add(ground);
  const els=data.elements||[];
  const buildings=els.filter(e=>e.tags&&e.tags.building&&e.geometry);
  const roads=els.filter(e=>e.tags&&e.tags.highway&&e.geometry);
  const rails=els.filter(e=>e.tags&&e.tags.railway&&e.geometry&&e.type==='way');
  const waters=els.filter(e=>e.tags&&(e.tags.natural==='water'||e.tags.waterway)&&e.geometry);
  const pois=els.filter(e=>e.type==='node'&&e.tags&&(e.tags.name)&&
   (e.tags.amenity||e.tags.shop||e.tags.tourism||e.tags.railway==='station'));
  // buildings merged prisms, real height/levels/roof/colour where tagged
  const pos=[],col=[],nor=[],uv=[];
  const palette=[0xd8dee6,0xb9c6d4,0xe8dcc8,0x9fb4c8,0xcbb59a,0xa8c0b8,0xe2e8f0,0x8fa8c0];
  let tagged={height:0,levels:0,colour:0,roof:0};
  for(const e of buildings.slice(0,1400)){
   const t=e.tags;let h=parseFloat(t.height)||0;
   if(h)tagged.height++;
   if(!h&&t['building:levels']){h=parseFloat(t['building:levels'])*3.2;tagged.levels++;}
   if(!h)h=t.building==='house'||t.building==='residential'?7:rnd(10,34);
   const H=Math.max(.8,h*S*1.55);
   let c;
   if(t['building:colour']){try{c=new THREE.Color(t['building:colour']);tagged.colour++;}
    catch(err){c=new THREE.Color(palette[Math.floor(rnd(palette.length))]);}}
   else c=new THREE.Color(palette[Math.floor(rnd(palette.length))]);
   let roof=c.clone().multiplyScalar(.68);
   if(t['roof:colour']){try{roof=new THREE.Color(t['roof:colour']);tagged.roof++;}
    catch(err){}}
   else if(t['roof:shape'])tagged.roof++;
   const P=e.geometry.map(p=>project(p.lat,p.lon,city));
   if(P.length<3)continue;
   for(let i=1;i<P.length-1;i++)for(const q of[P[0],P[i],P[i+1]]){
    pos.push(q[0],H,q[1]);col.push(roof.r,roof.g,roof.b);nor.push(0,1,0);uv.push(0,0);}
   for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=dz/L,nz=-dx/L;
    const shade=.72+.28*Math.abs(nx),cc=c.clone().multiplyScalar(shade);
    const quad=[[a,0,0],[b,0,1],[b,H,1],[a,0,0],[b,H,1],[a,H,0]];
    for(const [q,y,u] of quad){pos.push(q[0],y,q[1]);col.push(cc.r,cc.g,cc.b);
     nor.push(nx,0,nz);uv.push(u*L*.55,y*.55);}}}
  const bg=new THREE.BufferGeometry();
  bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  bg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  bg.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  bg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const bm=new THREE.Mesh(bg,new THREE.MeshStandardMaterial({vertexColors:true,
   map:facadeTexture(),roughness:.55,metalness:.12}));
  bm.receiveShadow=true;g.add(bm);
  // roads + rail + water ribbons merged
  function ribbons(list,widthFn,colorFn,y){
   const rp=[],rc=[];
   for(const e of list){const w=widthFn(e.tags)/2,c=new THREE.Color(colorFn(e.tags));
    const P=e.geometry.map(p=>project(p.lat,p.lon,city));
    for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];
     let dx=b[0]-a[0],dz=b[1]-a[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
     const nx=-dz*w,nz=dx*w;
     const quad=[[a[0]+nx,a[1]+nz],[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],
      [a[0]+nx,a[1]+nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz]];
     for(const q of quad){rp.push(q[0],y,q[1]);rc.push(c.r,c.g,c.b);}}}
   if(!rp.length)return;
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));
   geo.setAttribute('color',new THREE.Float32BufferAttribute(rc,3));
   geo.computeVertexNormals();
   const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));
   mesh.receiveShadow=true;g.add(mesh);}
  const roadW={motorway:1.15,trunk:1.05,primary:.9,secondary:.7,tertiary:.55,
   residential:.42,service:.3,footway:.17,path:.15,pedestrian:.3,cycleway:.2};
  ribbons(roads,t=>roadW[t.highway]||.35,
   t=>(t.highway==='footway'||t.highway==='path')?0x9aa48e:0x2e343c,.03);
  ribbons(rails,()=>.34,()=>0x4a3a2e,.07);
  ribbons(rails,()=>.12,()=>0xb8c0c8,.09);
  ribbons(waters,t=>t.waterway?1.6:5,()=>0x1e7fb8,.045);
  // POI signs (capped) + lamps along roads (instanced, capped) + traffic
  pois.slice(0,26).forEach((e,i)=>{const [x,z]=project(e.lat,e.lon,city);
   label(g,(e.tags.railway==='station'?'🚉 ':'📍 ')+e.tags.name,x,4.6+(i%3),z,.62,
    e.tags.railway==='station'?'#b8f0ff':'#ffe9a8');});
  const lampPts=[];
  for(const e of roads){if(!['primary','secondary','tertiary','residential'].includes(e.tags.highway))continue;
   e.geometry.forEach((p,i)=>{if(i%3===0&&lampPts.length<320)lampPts.push(project(p.lat,p.lon,city));});}
  if(lampPts.length){const dummy=new THREE.Object3D();
   const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.045,.07,2.6,6),
    mat(0x2c3e50,.6),lampPts.length);
   const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,8,8),
    new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffd76a,emissiveIntensity:1.5}),
    lampPts.length);
   lampPts.forEach((p,i)=>{dummy.position.set(p[0],1.3,p[1]);dummy.rotation.set(0,0,0);
    dummy.scale.set(1,1,1);dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);
    dummy.position.y=2.68;dummy.updateMatrix();bulbs.setMatrixAt(i,dummy.matrix);});
   poles.instanceMatrix.needsUpdate=bulbs.instanceMatrix.needsUpdate=true;
   g.add(poles,bulbs);}
  const longRoads=roads.filter(e=>['primary','secondary','trunk'].includes(e.tags.highway)&&
   e.geometry.length>7).sort((a,b)=>b.geometry.length-a.geometry.length).slice(0,12);
  traffic.length=0;
  longRoads.forEach((e,i)=>{
   const isTrain=i<3&&rails.length>0;
   const src=isTrain?rails[i%rails.length]:e;
   const m=new THREE.Group();
   const body=new THREE.Mesh(new THREE.BoxGeometry(isTrain?5.2:2,.62,.85),
    mat(isTrain?0x2e7fd9:[0xf2b134,0xd9536a,0x37b06a,0xe8e8e8][i%4],.4));
   body.position.y=.48;body.castShadow=true;m.add(body);
   const win=new THREE.Mesh(new THREE.BoxGeometry(isTrain?4.8:1.7,.3,.87),
    new THREE.MeshStandardMaterial({color:0xbfe8ff,emissive:0x6fb7d9,emissiveIntensity:.65}));
   win.position.y=.66;m.add(win);
   for(const sx of[-.7,.7])for(const sz of[-.44,.44]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.12,10),mat(0x16181a,.95));
    wheel.rotation.x=Math.PI/2;wheel.position.set(sx,.19,sz);m.add(wheel);}
   g.add(m);
   traffic.push({m,pts:src.geometry.map(p=>project(p.lat,p.lon,city)),
    t:rnd(1),speed:rnd(.008,.016)*(isTrain?1.8:1),kind:isTrain?'train':'car'});});
  label(g,city.label+' — real OSM © OpenStreetMap',0,30,-58,1.5,'#ffe9a8');
  return {group:g,stats:{city:city.label,source:'live OSM (Overpass, no token)',
   buildings:Math.min(buildings.length,1400),roads:roads.length,rails:rails.length,
   waters:waters.length,pois:pois.length,lamps:lampPts.length,traffic:traffic.length,
   tagged,credit:'© OpenStreetMap contributors (ODbL)'}};}
 function buildFallback(city){
  const g=new THREE.Group();group.add(g);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(140,140),mat(0x7d8f74,1));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.08;g.add(ground);
  for(let x=-52;x<=52;x+=13)for(let z=-52;z<=52;z+=13){
   if(Math.abs(x)<5||Math.abs(z)<5)continue;
   const h=rnd(5,30)*(1-Math.hypot(x,z)/95);
   const fm=new THREE.MeshStandardMaterial({map:facadeTexture(),
     color:new THREE.Color().setHSL(rnd(.5,.65),.22,rnd(.62,.85)),roughness:.6});
   const rm=mat(0x5d6d7e,.9);
   const b=new THREE.Mesh(new THREE.BoxGeometry(rnd(5,9),h,rnd(5,9)),
    [fm,fm,rm,rm,fm,fm]);
   b.position.set(x+rnd(-2,2),h/2,z+rnd(-2,2));b.castShadow=true;g.add(b);}
  for(const s of[-1,1]){const road=new THREE.Mesh(new THREE.PlaneGeometry(130,7),mat(0x2e343c,1));
   road.rotation.x=-Math.PI/2;road.position.set(0,.02,s*0);if(s<0)road.rotation.z=Math.PI/2;g.add(road);}
  label(g,city.label+' — FALLBACK skyline (OSM unreachable)',0,32,-56,1.4,'#ffb8a8');
  traffic.length=0;
  return {group:g,stats:{city:city.label,source:'fallback procedural (Overpass unreachable)',
   buildings:64,roads:2,rails:0,waters:0,pois:0,lamps:0,traffic:0,
   tagged:{height:0,levels:0,colour:0,roof:0},credit:'© OpenStreetMap contributors (ODbL) when live'}};}
 async function build(key='kl'){
  const city=CITY_LIST[key]||CITY_LIST.kl;group.visible=true;
  scene.fog=new THREE.Fog(0xcfe8f5,170,560);scene.background=new THREE.Color(0x9fd3ee);
  onStatus('🏙 Streaming real '+city.label+' from OpenStreetMap (no token)…');
  let result;
  try{const data=await fetchCity(city);result=buildFromOSM(city,data);}
  catch(e){result=buildFallback(city);}
  if(current)disposeGroup(current);
  current=result.group;statsData=result.stats;
  onStatus('🏙 '+statsData.city+': '+statsData.buildings+' buildings · '+
   statsData.roads+' roads · '+statsData.rails+' rail · '+statsData.pois+
   ' POI · '+statsData.source+'. '+statsData.credit);
  return statsData;}
 function tick(elapsed,dt){
  if(!group.visible)return;
  for(const tr of traffic){tr.t=(tr.t+dt*tr.speed)%1;
   const pts=tr.pts,total=pts.length-1,f=tr.t*total,i=Math.floor(f),u=f-i;
   const a=pts[i],b=pts[Math.min(i+1,total)];
   tr.m.position.set(a[0]+(b[0]-a[0])*u,.1,a[1]+(b[1]-a[1])*u);
   tr.m.rotation.y=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);}}
 function stats(){return {...(statsData||{built:false}),disposed,
  cities:Object.keys(CITY_LIST).length};}
 function clear(){group.visible=false;}
 return {group,build,tick,stats,clear};
}
export const CITY_ZONE={pos:[0,42,-92],look:[0,4,-165],label:'🏙 Real city (OSM)'};
