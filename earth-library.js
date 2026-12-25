// earth-library.js — full-Earth scale globe for Three.js Anime Studio.
// True scale: 1 unit = 1 km, Earth radius 6371. Planet -> continent -> region
// -> city -> district zoom with LOD chunk streaming; street level hands over
// to the existing detailed local open world (520 m map) via onStreet callback.
// Imagery: NASA Blue Marble / night lights / topology / water mask (public
// domain), stored locally in assets/earth-*. No shooting — approval build.
export const EARTH_R = 6371;
export const EARTH_CITIES = [
 ['Kuala Lumpur',3.14,101.69,1],['Singapore',1.35,103.82,1],['Jakarta',-6.21,106.85,1],
 ['Bangkok',13.76,100.50,1],['Ho Chi Minh City',10.82,106.63,0],['Manila',14.60,120.98,1],
 ['Hong Kong',22.32,114.17,1],['Shanghai',31.23,121.47,1],['Beijing',39.90,116.40,1],
 ['Seoul',37.57,126.98,1],['Tokyo',35.68,139.69,1],['Taipei',25.03,121.57,0],
 ['Delhi',28.61,77.21,1],['Mumbai',19.08,72.88,1],['Karachi',24.86,67.00,0],
 ['Dubai',25.20,55.27,1],['Riyadh',24.71,46.68,0],['Istanbul',41.01,28.98,1],
 ['Moscow',55.76,37.62,1],['London',51.51,-0.13,1],['Paris',48.85,2.35,1],
 ['Berlin',52.52,13.41,0],['Madrid',40.42,-3.70,0],['Rome',41.90,12.50,0],
 ['Stockholm',59.33,18.07,0],['Cairo',30.04,31.24,1],['Lagos',6.52,3.38,1],
 ['Nairobi',-1.29,36.82,0],['Johannesburg',-26.20,28.05,1],['Casablanca',33.57,-7.59,0],
 ['New York',40.71,-74.01,1],['Los Angeles',34.05,-118.24,1],['Chicago',41.88,-87.63,0],
 ['Toronto',43.65,-79.38,0],['Mexico City',19.43,-99.13,1],['Sao Paulo',-23.55,-46.63,1],
 ['Buenos Aires',-34.60,-58.38,1],['Santiago',-33.45,-70.67,0],['Lima',-12.05,-77.04,0],
 ['Bogota',4.71,-74.07,0],['Sydney',-33.87,151.21,1],['Melbourne',-37.81,144.96,0],
 ['Perth',-31.95,115.86,0],['Auckland',-36.85,174.76,0],['Honolulu',21.31,-157.86,0],
 ['Reykjavik',64.15,-21.94,0],['Anchorage',61.22,-149.90,0],['Ulaanbaatar',47.92,106.92,0],
].map(([name,lat,lon,major])=>({name,lat,lon,major:!!major}));
export const EARTH_LEVELS = {
 planet:{alt:16000,label:'🪐 Planet'}, continent:{alt:3800,label:'🌏 Continent'},
 region:{alt:900,label:'🗺 Region'}, city:{alt:110,label:'🏙 City'},
 district:{alt:14,label:'🏘 District'}, street:{alt:0,label:'🚶 Street (local world)'},
};
const D2R=Math.PI/180;
export function latLonToVec3(THREE,lat,lon,r){
 const la=lat*D2R,lo=lon*D2R;
 return new THREE.Vector3(r*Math.cos(la)*Math.cos(lo),r*Math.sin(la),-r*Math.cos(la)*Math.sin(lo));
}
function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}

export function createEarth(THREE,opts={}){
 const group=new THREE.Group();
 group.position.set(0,0,-30000); // far from local 520m world; modes never overlap
 group.visible=false;
 let built=false,active=false,alt=EARTH_LEVELS.planet.alt,targetAlt=alt;
 let focus={lat:18,lon:105,name:'Asia'},targetFocus={...focus};
 let hourUTC=4,autoRotate=false,labelsOn=true,onStreet=null;
 let sunDir=latLonToVec3(THREE,0,120,1).normalize();
 const stats={chunksStreamed:0,chunksEvicted:0,chunksLive:0,level:'planet',altKm:alt,city:focus.name,terminatorLon:120,pooled:0,disposed:0,textureMB:0,textureCap:4096};

 // ---- globe shader: day/night terminator, ocean specular, fresnel rim ----
 const uniforms={
  dayMap:{value:null},nightMap:{value:null},waterMap:{value:null},
  sunDir:{value:sunDir},time:{value:0}};
 const globe=new THREE.Mesh(new THREE.SphereGeometry(EARTH_R,96,64),
  new THREE.ShaderMaterial({uniforms,
   vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vLocal;
    void main(){vUv=uv;vN=normalize(normal);vLocal=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
   fragmentShader:`uniform sampler2D dayMap,nightMap,waterMap;uniform vec3 sunDir;uniform float time;
    varying vec2 vUv;varying vec3 vN;varying vec3 vLocal;
    void main(){
     vec3 n=normalize(vN);float d=dot(n,normalize(sunDir));
     float day=smoothstep(-0.14,0.28,d);
     vec3 dayCol=texture2D(dayMap,vUv).rgb;
     vec3 nightCol=texture2D(nightMap,vUv).rgb;
     float ocean=texture2D(waterMap,vUv).r;
     float diff=clamp(d,0.0,1.0);
     vec3 col=dayCol*(0.16+1.05*diff)*day;
     col+=nightCol*vec3(1.25,1.05,0.72)*(1.0-day)*1.6;
     col+=dayCol*vec3(0.10,0.16,0.30)*(1.0-day)*0.35;
     float term=exp(-abs(d)*7.0);
     col+=vec3(0.95,0.42,0.16)*term*0.20;
     vec3 v=normalize(cameraPosition-(vec4(vLocal,1.0)).xyz);
     vec3 hv=normalize(normalize(sunDir)+vec3(0.0,0.0,1.0));
     col+=vec3(0.65,0.78,0.95)*pow(max(dot(n,hv),0.0),42.0)*ocean*day*0.55;
     float fres=pow(1.0-abs(n.z),2.6);
     col+=vec3(0.25,0.50,0.95)*fres*0.38*(0.35+0.65*day);
     gl_FragColor=vec4(col,1.0);}`}));
 group.add(globe);
 // clouds shell (procedural fbm in shader, drifts with time)
 const cloudUni={sunDir:{value:sunDir},time:{value:0}};
 const clouds=new THREE.Mesh(new THREE.SphereGeometry(EARTH_R*1.008,72,48),
  new THREE.ShaderMaterial({uniforms:cloudUni,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=normalize(normal);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
   fragmentShader:`uniform vec3 sunDir;uniform float time;varying vec2 vUv;varying vec3 vN;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vUv*vec2(64.0,32.0)+vec2(time*0.010,0.0);
     float c=noise(p)*0.55+noise(p*2.3)*0.30+noise(p*5.1)*0.15;
     float a=smoothstep(0.62,0.84,c)*0.40;
     float day=smoothstep(-0.18,0.30,dot(normalize(vN),normalize(sunDir)));
     gl_FragColor=vec4(vec3(1.0),a*(0.10+0.90*day));}`}));
 group.add(clouds);
 // atmosphere halo
 const atmo=new THREE.Mesh(new THREE.SphereGeometry(EARTH_R*1.16,64,40),
  new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,
   blending:THREE.AdditiveBlending,
   vertexShader:`varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
   fragmentShader:`varying vec3 vN;void main(){
    float i=pow(max(0.72-dot(vN,vec3(0.0,0.0,1.0)),0.0),2.4);
    gl_FragColor=vec4(vec3(0.30,0.55,1.0)*i*1.5,i);}`}));
 group.add(atmo);
 // stars
 {const n=2600,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(42000);
   pos.set([v.x,v.y,v.z],i*3);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  group.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xcfe4ff,size:1.6,
   sizeAttenuation:false,transparent:true,opacity:0.85,fog:false})));}
 // city markers + labels
 const markerGeo=new THREE.BufferGeometry();
 markerGeo.setAttribute('position',new THREE.Float32BufferAttribute(
  EARTH_CITIES.flatMap(c=>{const v=latLonToVec3(THREE,c.lat,c.lon,EARTH_R*1.004);
   return [v.x,v.y,v.z];}),3));
 const markers=new THREE.Points(markerGeo,new THREE.PointsMaterial({color:0xffd76a,
  size:4,sizeAttenuation:false,transparent:true,opacity:0.95,fog:false,depthTest:true}));
 group.add(markers);
 const labelGroup=new THREE.Group();group.add(labelGroup);
 function makeLabel(text){
  const c=document.createElement('canvas');c.width=256;c.height=56;
  const x=c.getContext('2d');x.font='600 30px system-ui,sans-serif';
  x.textAlign='center';x.shadowColor='rgba(0,0,0,.9)';x.shadowBlur=6;
  x.fillStyle='#ffe9a8';x.fillText(text,128,37);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,
   depthTest:false,fog:false}));s.renderOrder=5;return s;}
 for(const c of EARTH_CITIES){if(!c.major)continue;
  const s=makeLabel(c.name);
  s.position.copy(latLonToVec3(THREE,c.lat,c.lon,EARTH_R*1.02));
  s.userData.city=c;labelGroup.add(s);}
 // flight arcs between major hubs
 {const hubs=EARTH_CITIES.filter(c=>c.major);
  const mat=new THREE.LineBasicMaterial({color:0x7fd4ff,transparent:true,opacity:0.28,fog:false});
  for(let i=0;i<hubs.length;i+=3){const a=hubs[i],b=hubs[(i+7)%hubs.length];
   const va=latLonToVec3(THREE,a.lat,a.lon,EARTH_R),vb=latLonToVec3(THREE,b.lat,b.lon,EARTH_R);
   const pts=[];for(let t=0;t<=24;t++){const v=va.clone().lerp(vb,t/24).normalize()
     .multiplyScalar(EARTH_R*(1+0.10*Math.sin(Math.PI*t/24)));pts.push(v);}
   group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),mat));}}

 // ---- land sampling for chunk streaming (water mask canvas) ----
 let waterCanvas=null;
 function sampleOcean(lat,lon){
  if(!waterCanvas)return false;
  const x=Math.floor(((lon+180)%360+360)%360/360*waterCanvas.width);
  const y=Math.max(0,Math.min(waterCanvas.height-1,
   Math.floor((90-lat)/180*waterCanvas.height)));
  return waterCanvas.data[(y*waterCanvas.width+x)*4]>128;}
 function loadTextures(){
  // texture limit: cap at 2048 on low-memory/mobile, 4096 desktop (no OOM)
  const lowMem=(navigator.deviceMemory&&navigator.deviceMemory<=4)||
   /Android|iPhone|iPad/i.test(navigator.userAgent);
  const cap=lowMem?1024:2048;stats.textureCap=cap;
  const set=(key,url,srgb)=>{const img=new Image();
   img.onload=()=>{let src=img;
    if(img.width>cap){const c=document.createElement('canvas');
     c.width=cap;c.height=Math.round(cap*img.height/img.width);
     c.getContext('2d').drawImage(img,0,0,c.width,c.height);src=c;}
    const t=new THREE.Texture(src);t.needsUpdate=true;
    if(srgb)t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=Math.min(4,cap/1024);
    if(uniforms[key].value)uniforms[key].value.dispose();
    uniforms[key].value=t;
    stats.textureMB=Math.round((stats.textureMB+
     (src.width*src.height*4*1.34)/1048576)*10)/10;};
   img.onerror=()=>{if(opts.onStatus)opts.onStatus('⚠ Earth texture failed: '+url);};
   img.src=url;};
  set('dayMap','assets/earth-day.jpg',true);
  set('nightMap','assets/earth-night.jpg',true);
  set('waterMap','assets/earth-water.png',false);
  const img=new Image();
  img.onload=()=>{const c=document.createElement('canvas');
   c.width=512;c.height=256;const x=c.getContext('2d');
   x.drawImage(img,0,0,512,256);
   waterCanvas={width:512,height:256,
    data:x.getImageData(0,0,512,256).data};chunkKey='';};
  img.src='assets/earth-water.png';}

 // ---- LOD chunk streaming around focus ----
 const chunkGroup=new THREE.Group();group.add(chunkGroup);
 let chunkKey='',chunkQueue=[];
 const boxGeo=new THREE.BoxGeometry(1,1,1);
 const coneGeo=new THREE.ConeGeometry(0.5,1,6);
 const matGroundOcean=new THREE.MeshStandardMaterial({color:0x14507e,roughness:0.35,metalness:0.1});
 const matGroundLand=new THREE.MeshStandardMaterial({color:0x4a7a44,roughness:0.95});
 const matGroundDry=new THREE.MeshStandardMaterial({color:0xb59a63,roughness:0.95});
 const matLandVariants=[0x4a7a44,0x557f47,0x3f7040,0x62854c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.95}));
 const matRoad=new THREE.MeshStandardMaterial({color:0x33383e,roughness:0.9});
 const matBuilding=new THREE.MeshStandardMaterial({color:0xd8dee6,roughness:0.6,metalness:0.15});
 const matTree=new THREE.MeshStandardMaterial({color:0x2e6b34,roughness:0.95});
 // instancing pool: reuse InstancedMesh buffers, never allocate per chunk forever
 const pool={building:[],tree:[]};
 function getInstanced(kind,geo,mat,count){
  const arr=pool[kind];
  for(let i=arr.length-1;i>=0;i--)if(arr[i].instanceMatrix.count>=count){
   const m=arr.splice(i,1)[0];m.count=count;m.visible=true;return m;}
  return new THREE.InstancedMesh(geo,mat,count);}
 function clearChunks(){
  for(const g of [...chunkGroup.children]){
   g.traverse(o=>{
    if(o.isInstancedMesh){const kind=o.geometry===coneGeo?'tree':'building';
     if(pool[kind].length<90){o.visible=false;pool[kind].push(o);}
     else{o.dispose();stats.disposed++;}}
    else if(o.geometry&&o.geometry!==boxGeo&&o.geometry!==coneGeo){
     o.geometry.dispose();stats.disposed++;}});
   chunkGroup.remove(g);}
  stats.pooled=pool.building.length+pool.tree.length;
  stats.chunksLive=0;}
 function levelForAlt(a){
  if(a>2500)return null;
  if(a>700)return{name:'region',chunkKm:220,grid:5,bH:9,per:26};
  if(a>120)return{name:'city-region',chunkKm:55,grid:9,bH:3.2,per:60};
  if(a>25)return{name:'city',chunkKm:11,grid:9,bH:1.1,per:110};
  return{name:'district',chunkKm:2.6,grid:9,bH:0.22,per:90};}
 function buildChunk(cx,cy,L,focusLat,focusLon){
  const g=new THREE.Group();
  const dx=cx*L.chunkKm,dy=cy*L.chunkKm;
  const lat=focusLat+dy/111.32;
  const lon=focusLon+dx/(111.32*Math.max(0.2,Math.cos(focusLat*D2R)));
  const ocean=sampleOcean(lat,lon);
  const dry=lat>12&&lat<36&&hash(cx*3.1+cy)>0.35;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(L.chunkKm*1.02,L.chunkKm*1.02),
   ocean?matGroundOcean:(dry?matGroundDry:matLandVariants[Math.floor(hash(cx*13+cy*7)*4)]));
  ground.rotation.x=-Math.PI/2;ground.position.set(dx,0.4,dy);g.add(ground);
  if(!ocean){
   const roadW=L.chunkKm*0.028;
   for(const rot of[0,Math.PI/2]){const r=new THREE.Mesh(boxGeo,matRoad);
    r.scale.set(L.chunkKm,0.5,roadW);r.rotation.y=rot;
    r.position.set(dx,0.7,dy);g.add(r);}
   const distKm=Math.hypot(dx,dy);
   const density=Math.exp(-distKm/(L.chunkKm*L.grid*0.42));
   const nb=Math.floor(L.per*density*(0.35+hash(cx*7+cy*13)));
   if(nb>0){const inst=getInstanced('building',boxGeo,matBuilding,nb);
    const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
    for(let i=0;i<nb;i++){const h=L.bH*(0.25+Math.pow(hash(i*3.7+cx*91+cy*57),2)*1.6);
     const w=L.chunkKm*(0.03+hash(i+cx)*0.055);
     e.set(0,hash(i*5+cy)*0.6-0.3,0);q.setFromEuler(e);
     m.compose(new THREE.Vector3(dx+(hash(i*11+cx)-0.5)*L.chunkKm*0.92,h/2+0.6,
       dy+(hash(i*17+cy)-0.5)*L.chunkKm*0.92),q,new THREE.Vector3(w,h,w));
     inst.setMatrixAt(i,m);}
    inst.instanceMatrix.needsUpdate=true;
    if(inst.instanceColor&&inst.instanceColor.count<nb)inst.instanceColor=null;
    const col=new THREE.Color();
    for(let i=0;i<nb;i++){col.setHSL(0.05+hash(i*3+cx)*0.6,0.32,0.34+hash(i*7+cy)*0.34);
     inst.setColorAt(i,col);}
    if(inst.instanceColor)inst.instanceColor.needsUpdate=true;
    g.add(inst);}
   const nt=Math.floor(40*(1-density));
   if(nt>0){const inst=getInstanced('tree',coneGeo,matTree,nt);
    const m=new THREE.Matrix4();
    for(let i=0;i<nt;i++){const h=L.bH*0.55*(0.6+hash(i*7+cx));
     m.makeScale(L.chunkKm*0.06,h,L.chunkKm*0.06);
     m.setPosition(dx+(hash(i*23+cx)-0.5)*L.chunkKm*0.95,h/2+0.6,
       dy+(hash(i*29+cy)-0.5)*L.chunkKm*0.95);inst.setMatrixAt(i,m);}
    inst.instanceMatrix.needsUpdate=true;g.add(inst);}}
  return g;}
 function updateChunks(){
  const L=levelForAlt(alt);
  if(!L){if(chunkKey!=='none'){stats.chunksEvicted+=chunkGroup.children.length;
    clearChunks();chunkQueue=[];chunkKey='none';}return;}
  const qLat=Math.round(focus.lat/(L.chunkKm/111.32));
  const qLon=Math.round(focus.lon/(L.chunkKm/111.32));
  const key=L.name+':'+qLat+':'+qLon;
  if(key===chunkKey)return;
  stats.chunksEvicted+=chunkGroup.children.length;
  clearChunks();chunkQueue=[];chunkKey=key;
  // tangent frame at focus
  const n=latLonToVec3(THREE,focus.lat,focus.lon,1).normalize();
  const east=new THREE.Vector3(0,1,0).cross(n).normalize();
  if(east.lengthSq()<0.01)east.set(1,0,0);
  const north=n.clone().cross(east).normalize();
  const basis=new THREE.Matrix4().makeBasis(east,n,north.clone().negate());
  chunkGroup.quaternion.setFromRotationMatrix(basis);
  chunkGroup.position.copy(n.clone().multiplyScalar(EARTH_R+1.5));
  const half=Math.floor(L.grid/2);
  for(let cy=-half;cy<=half;cy++)for(let cx=-half;cx<=half;cx++)
   chunkQueue.push({cx,cy,L,lat:focus.lat,lon:focus.lon});
  chunkQueue.sort((a,b)=>(a.cx*a.cx+a.cy*a.cy)-(b.cx*b.cx+b.cy*b.cy));}
 function streamTick(){
  let budget=24; // stream a few chunks per frame, nearest first
  if(chunkGroup.children.length>64)clearChunks(); // hard cap, no OOM
  while(budget-->0&&chunkQueue.length){
   const c=chunkQueue.shift();
   chunkGroup.add(buildChunk(c.cx,c.cy,c.L,c.lat,c.lon));
   stats.chunksStreamed++;}
  stats.chunksLive=chunkGroup.children.length;}

 function setTime(h){hourUTC=((h%24)+24)%24;
  const noonLon=(12-hourUTC)*15;
  sunDir=latLonToVec3(THREE,8,noonLon,1).normalize();
  uniforms.sunDir.value=sunDir;cloudUni.sunDir.value=sunDir;
  stats.terminatorLon=Math.round(noonLon);}
 setTime(hourUTC);

 const api={
  group,cities:EARTH_CITIES,levels:EARTH_LEVELS,
  set onStreet(fn){onStreet=fn;},
  build(){if(!built){built=true;loadTextures();}return api.stats();},
  show(level='planet'){api.build();active=true;group.visible=true;
   if(level&&EARTH_LEVELS[level])api.setLevel(level);return api.stats();},
  hide(){active=false;group.visible=false;clearChunks();chunkQueue=[];chunkKey='';},
  get active(){return active;},
  setCity(name){const c=EARTH_CITIES.find(v=>v.name===name);
   if(!c)return false;targetFocus={lat:c.lat,lon:c.lon,name:c.name};
   stats.city=name;chunkKey='';return true;},
  setFocus(lat,lon,name){targetFocus={lat:Math.max(-82,Math.min(82,lat)),
   lon:((lon+540)%360)-180,name:name||'Custom'};stats.city=targetFocus.name;chunkKey='';},
  setAlt(km){targetAlt=Math.max(6,Math.min(22000,km));},
  setLevel(name){if(name==='street'){if(onStreet)onStreet({...targetFocus});return;}
   const L=EARTH_LEVELS[name];if(!L)return;targetAlt=L.alt;stats.level=name;},
  setTime,setAutoRotate(v){autoRotate=!!v;},
  setLabels(v){labelsOn=!!v;labelGroup.visible=labelsOn;},
  drag(dx,dy){const s=alt/EARTH_R*38;
   api.setFocus(targetFocus.lat+dy*0.02*s,targetFocus.lon-dx*0.02*s,targetFocus.name);},
  wheel(deltaY){api.setAlt(targetAlt*(deltaY>0?1.16:0.86));},
  tick(dt,elapsed){
   if(!active)return null;
   if(autoRotate&&alt>2500)targetFocus.lon=((targetFocus.lon+dt*2.2+540)%360)-180;
   const k=1-Math.pow(0.0006,Math.min(dt,0.25));
   focus.name=targetFocus.name;
   alt+=(targetAlt-alt)*k;
   focus.lat+=(targetFocus.lat-focus.lat)*k;
   let dLon=targetFocus.lon-focus.lon;
   if(dLon>180)dLon-=360;if(dLon<-180)dLon+=360;
   focus.lon=((focus.lon+dLon*k+540)%360)-180;
   uniforms.time.value=elapsed;cloudUni.time.value=elapsed;
   updateChunks();streamTick();
   // labels scale/visibility by altitude; hide far side
   const showLabels=labelsOn&&alt<6500;
   labelGroup.visible=showLabels;
   if(showLabels){const s=Math.max(60,alt*0.075);
    const camDir=latLonToVec3(THREE,focus.lat,focus.lon,1).normalize();
    for(const sp of labelGroup.children){
     const c=sp.userData.city;
     const d=latLonToVec3(THREE,c.lat,c.lon,1).normalize().dot(camDir);
     sp.visible=d>0.25&&(alt<1800||c.major);
     sp.scale.set(s*2.4,s*0.52,1);}}
   markers.visible=alt>60;
   stats.altKm=Math.round(alt);
   stats.level=alt>7000?'planet':alt>1600?'continent':alt>380?'region':
     alt>45?'city':'district';
   const n=latLonToVec3(THREE,focus.lat,focus.lon,1).normalize();
   const east=new THREE.Vector3(0,1,0).cross(n).normalize();
   const north=n.clone().cross(east).normalize();
   const tilt=alt<2500?0.34:0.10;
   const pos=group.position.clone()
     .add(n.clone().multiplyScalar(EARTH_R+alt))
     .add(north.clone().multiplyScalar(-alt*tilt));
   const look=group.position.clone()
     .add(latLonToVec3(THREE,focus.lat,focus.lon,EARTH_R));
   return{pos,look,up:north,altKm:alt,level:stats.level};},
  memory(renderer){const info=renderer?renderer.info:null;
   return{...stats,pooled:pool.building.length+pool.tree.length,
    jsHeapMB:(performance&&performance.memory)?
     Math.round(performance.memory.usedJSHeapSize/1048576):null,
    geometries:info?info.memory.geometries:null,
    textures:info?info.memory.textures:null,
    drawCalls:info?info.render.calls:null,
    triangles:info?info.render.triangles:null};},
  disposeChunks(){clearChunks();chunkQueue=[];chunkKey='';},
  stats(){return{...stats,built,active,focus:{...focus},
   cities:EARTH_CITIES.length,radiusKm:EARTH_R,
   circumferenceKm:Math.round(2*Math.PI*EARTH_R)};},
 };
 return api;
}
