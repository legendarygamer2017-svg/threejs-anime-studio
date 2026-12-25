// Lively Earth: real KL OSM layout, terrain, soundscape, vegetation, Rapier physics,
// NPC dialogue/quests, transit+weather (simulated where licence blocks live), festivals,
// animals, USGS earthquake ticker. Memory: merged geometry, instancing, caps, dispose.
// Data: buildings/roads © OpenStreetMap contributors (ODbL). USGS public domain.
export function createLively(THREE,{scene,onStatus=()=>{}}={}){
 const group=new THREE.Group();group.name='lively';group.visible=false;scene.add(group);
 const S=0.06; // 1m -> .06 units, KL extract ~1.7km -> ~100 units
 let built=false,klStats=null,disposed=0;
 const movers=[],animals=[],fireworks=[];
 let grassMat=null,rapier=null,physBodies=[],physMeshes=[],audio=null,quest={step:0,done:[]};
 let weather={kind:'clear',temp:31,wind:8,simulated:true},transit=[],ticker='USGS ticker loading…';
 const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
 const mat=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
 function label(text,x,y,z,scale=1,color='#fff'){
  const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');
  g.fillStyle='rgba(8,20,32,.72)';g.beginPath();g.roundRect(6,14,500,68,18);g.fill();
  g.fillStyle=color;g.font='bold 34px sans-serif';g.textAlign='center';g.fillText(text,256,60);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
  sp.position.set(x,y,z);sp.scale.set(14*scale,2.6*scale,1);group.add(sp);return sp;}
 // ---------- real KL OSM buildings + roads, merged ----------
 async function buildKL(){
  const data=await (await fetch('./assets/kl-osm.json')).json();
  // terrain heightfield (gentle KL hills, higher at edges)
  const tg=new THREE.PlaneGeometry(130,130,64,64);tg.rotateX(-Math.PI/2);
  const tp=tg.attributes.position,cols=[];
  for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i),d=Math.hypot(x,z);
   const h=Math.max(0,(d-38)*0.06)+Math.sin(x*.08)*Math.cos(z*.07)*.5;
   tp.setY(i,h-.25);const c=new THREE.Color().setHSL(.29,.32,.22+h*.012);cols.push(c.r,c.g,c.b);}
  tg.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));tg.computeVertexNormals();
  const terrain=new THREE.Mesh(tg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
  terrain.receiveShadow=true;group.add(terrain);
  // buildings: merged prisms with vertex colours + emissive windows via shader-less trick (colour bands)
  const pos=[],col=[],nor=[];
  const palette=[0xd8dee6,0xb9c6d4,0xe8dcc8,0x9fb4c8,0xcbb59a,0xa8c0b8,0xe2e8f0,0x8fa8c0];
  let tris=0;
  for(const [pts,h] of data.buildings){
   if(pts.length<3)continue;const H=Math.max(1.2,h*S*1.6);
   const c=new THREE.Color(palette[Math.floor(Math.random()*palette.length)]);
   const roof=c.clone().multiplyScalar(.72);
   const P=pts.map(p=>[p[0]*S,p[1]*S]);
   // roof fan
   for(let i=1;i<P.length-1;i++){for(const q of[P[0],P[i],P[i+1]]){pos.push(q[0],H,q[1]);col.push(roof.r,roof.g,roof.b);nor.push(0,1,0);}tris++;}
   for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=dz/L,nz=-dx/L;
    const shade=.75+.25*Math.abs(nx);
    const quad=[[a,0],[b,0],[b,H],[a,0],[b,H],[a,H]];
    for(const [q,y] of quad){pos.push(q[0],y,q[1]);const cc=c.clone().multiplyScalar(shade*(y?1:.82));col.push(cc.r,cc.g,cc.b);nor.push(nx,0,nz);}tris+=2;}
  }
  const bg=new THREE.BufferGeometry();
  bg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  bg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  bg.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  const buildings=new THREE.Mesh(bg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.15,emissive:0x222a33,emissiveIntensity:.35}));
  buildings.castShadow=false;buildings.receiveShadow=true;group.add(buildings);
  // roads: merged ribbons by class
  const rp=[],rc=[];
  const roadW={motorway:1.1,trunk:1,primary:.85,secondary:.65,tertiary:.5,residential:.38,service:.28,footway:.16,path:.14};
  for(const [pts,cls] of data.roads){const w=(roadW[cls]||.3)/2;
   const c=new THREE.Color(cls==='footway'||cls==='path'?0x9aa48e:0x2e343c);
   for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];
    let dx=(b[0]-a[0])*S,dz=(b[1]-a[1])*S;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
    const nx=-dz*w,nz=dx*w,ax=a[0]*S,az=a[1]*S,bx=b[0]*S,bz=b[1]*S;
    const quad=[[ax+nx,az+nz],[ax-nx,az-nz],[bx-nx,bz-nz],[ax+nx,az+nz],[bx-nx,bz-nz],[bx+nx,bz+nz]];
    for(const q of quad){rp.push(q[0],.03,q[1]);rc.push(c.r,c.g,c.b);}}}
  const rg=new THREE.BufferGeometry();
  rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));
  rg.setAttribute('color',new THREE.Float32BufferAttribute(rc,3));rg.computeVertexNormals();
  group.add(new THREE.Mesh(rg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95})));
  label('KUALA LUMPUR — real layout © OpenStreetMap',0,26,-52,1.5,'#ffe9a8');
  label('KLCC',4,20,-6,.8);label('Bukit Bintang',-16,14,20,.8);label('KL Tower area',-24,16,-24,.8);
  klStats={buildings:data.buildings.length,roads:data.roads.length,tris,credit:data.credit};
  // transit: simulated MRT/LRT/bus moving along longest roads (live GTFS licence per-feed; simulated here)
  const longRoads=data.roads.filter(r=>['primary','secondary','trunk'].includes(r[1])&&r[0].length>6)
    .sort((a,b)=>b[0].length-a[0].length).slice(0,14);
  longRoads.forEach((r,i)=>{
   const isTrain=i<4;
   const m=new THREE.Group();
   const body=new THREE.Mesh(new THREE.BoxGeometry(isTrain?5:2.2,.85,.95),
     mat(isTrain?0x2e7fd9:[0xf2b134,0x37b06a,0xe4572e][i%3],.4));body.position.y=.55;m.add(body);
   const win=new THREE.Mesh(new THREE.BoxGeometry(isTrain?4.7:1.9,.34,.97),
     new THREE.MeshStandardMaterial({color:0xbfe8ff,emissive:0x6fb7d9,emissiveIntensity:.7}));
   win.position.y=.72;m.add(win);group.add(m);
   transit.push({mesh:m,pts:r[0].map(p=>[p[0]*S,p[1]*S]),t:Math.random(),speed:rnd(.008,.016)*(isTrain?1.7:1),
     kind:isTrain?(i%2?'LRT':'MRT'):'Bus'});});
  return klStats;}
 // ---------- vegetation: instanced grass sway+bend, trees ----------
 function buildVegetation(){
  const N=6000,blade=new THREE.PlaneGeometry(.07,.55,1,3);blade.translate(0,.27,0);
  grassMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,
   uniforms:{uTime:{value:0},uHero:{value:new THREE.Vector3(0,0,0)}},
   vertexShader:`uniform float uTime;uniform vec3 uHero;varying float vY;
    void main(){vY=uv.y;vec4 wp=instanceMatrix*vec4(position,1.0);
    float sway=sin(uTime*1.7+wp.x*.6+wp.z*.5)*.09*uv.y*uv.y;
    float d=distance(wp.xz,uHero.xz);float bend=smoothstep(1.6,.2,d)*.45*uv.y*uv.y;
    vec2 away=normalize(wp.xz-uHero.xz+vec2(.001));wp.x+=sway+away.x*bend;wp.z+=away.y*bend;
    gl_Position=projectionMatrix*viewMatrix*modelMatrix*wp;}`,
   fragmentShader:`varying float vY;void main(){gl_FragColor=vec4(mix(vec3(.08,.28,.1),vec3(.35,.72,.3),vY),1.);}`});
  const grass=new THREE.InstancedMesh(blade,grassMat,N);const d=new THREE.Object3D();
  for(let i=0;i<N;i++){const a=rnd(Math.PI*2),r=8+Math.pow(Math.random(),.6)*52;
   d.position.set(Math.cos(a)*r,0,Math.sin(a)*r);d.rotation.y=rnd(Math.PI);const s=rnd(.7,1.6);d.scale.set(s,s,s);
   d.updateMatrix();grass.setMatrixAt(i,d.matrix);}
  grass.instanceMatrix.needsUpdate=true;group.add(grass);
  const trunkG=new THREE.CylinderGeometry(.09,.16,1.6,6),canG=new THREE.IcosahedronGeometry(.95,1);
  const trunks=new THREE.InstancedMesh(trunkG,mat(0x5a4230),260);
  const cans=new THREE.InstancedMesh(canG,new THREE.MeshStandardMaterial({color:0x2e7d43,roughness:.9,flatShading:true}),260);
  for(let i=0;i<260;i++){const a=rnd(Math.PI*2),r=10+rnd(48),x=Math.cos(a)*r,z=Math.sin(a)*r,s=rnd(.8,1.9);
   d.position.set(x,.8*s,z);d.scale.set(s,s,s);d.rotation.set(0,rnd(3),0);d.updateMatrix();trunks.setMatrixAt(i,d.matrix);
   d.position.y=(1.6+.7)*s;d.updateMatrix();cans.setMatrixAt(i,d.matrix);}
  trunks.instanceMatrix.needsUpdate=cans.instanceMatrix.needsUpdate=true;
  cans.castShadow=true;group.add(trunks,cans);}
 // ---------- animals ----------
 function buildAnimals(){
  const birdM=mat(0x33404f,.7);
  for(let i=0;i<28;i++){const b=new THREE.Group();
   for(const s of[-1,1]){const w=new THREE.Mesh(new THREE.PlaneGeometry(.7,.22),
     new THREE.MeshBasicMaterial({color:0x33404f,side:THREE.DoubleSide}));
    w.position.x=s*.35;w.rotation.z=s*.25;b.add(w);}
   b.userData={r:rnd(18,48),h:rnd(12,24),sp:rnd(.05,.12),ph:rnd(9)};group.add(b);animals.push({m:b,kind:'bird'});}
  for(let i=0;i<36;i++){const f=new THREE.Mesh(new THREE.PlaneGeometry(.28,.2),
    new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(rnd(1),.85,.6),side:THREE.DoubleSide}));
   f.userData={cx:rnd(-30,30),cz:rnd(-30,30),ph:rnd(9)};group.add(f);animals.push({m:f,kind:'butterfly'});}
  const pets=[[0xf0e0c8,'cat'],[0x8a6a4a,'dog'],[0x666,'monkey'],[0x222,'cat'],[0xc8a878,'dog']];
  pets.forEach(([c,kind],i)=>{const p=new THREE.Group();
   const body=new THREE.Mesh(new THREE.SphereGeometry(.32,10,8),mat(c));body.scale.set(1.35,.85,.8);body.position.y=.38;p.add(body);
   const head=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),mat(c));head.position.set(.42,.58,0);p.add(head);
   for(const s of[-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.07,.16,6),mat(c));
    ear.position.set(.42,.78,s*.1);p.add(ear);}
   const tail=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.55,6),mat(c));
   tail.position.set(-.48,.55,0);tail.rotation.z=1;p.add(tail);
   p.userData={cx:rnd(-24,24),cz:rnd(-24,24),r:rnd(3,9),sp:rnd(.08,.2),ph:rnd(9)};
   group.add(p);animals.push({m:p,kind});});}
 // ---------- festival ----------
 function festivalToday(){const d=new Date(),md=(d.getMonth()+1)+'-'+d.getDate();
  const map={'1-1':'New Year','2-14':'Valentine','5-1':'Labour Day','8-31':'Merdeka Day','9-16':'Malaysia Day','12-25':'Christmas'};
  return map[md]||'City festival';}
 function buildFestival(){
  const cols=[0xff5577,0xffcc33,0x33ddff,0x88ff66,0xcc88ff];
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;
   const pole=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,4.4,6),mat(0x776655));
   pole.position.set(Math.cos(a)*16,2.2,Math.sin(a)*16);group.add(pole);
   for(let j=0;j<7;j++){const f=new THREE.Mesh(new THREE.PlaneGeometry(.55,.4),
     new THREE.MeshBasicMaterial({color:cols[(i+j)%5],side:THREE.DoubleSide}));
    const t=j/7;f.position.set(Math.cos(a)*(16-13*t),4.3-Math.sin(t*Math.PI)*.8,Math.sin(a)*(16-13*t));
    f.rotation.y=-a;group.add(f);}}
  label('🎆 '+festivalToday(),0,9,0,1.1,'#ffd7ec');}
 function launchFirework(){
  const n=180,pos=new Float32Array(n*3),vel=[];
  const ox=rnd(-25,25),oy=rnd(20,30),oz=rnd(-25,25);
  for(let i=0;i<n;i++){pos.set([ox,oy,oz],i*3);const th=rnd(Math.PI*2),ph=Math.acos(rnd(-1,1)),sp=rnd(2,6);
   vel.push([Math.sin(ph)*Math.cos(th)*sp,Math.cos(ph)*sp,Math.sin(ph)*Math.sin(th)*sp]);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:new THREE.Color().setHSL(rnd(1),1,.65),
   size:.28,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));
  group.add(p);fireworks.push({p,vel,life:0});
  if(fireworks.length>6){const old=fireworks.shift();group.remove(old.p);old.p.geometry.dispose();old.p.material.dispose();disposed++;}}
 // ---------- soundscape (synth, no files, licence-clean) ----------
 function soundscape(on=true){
  if(!on){if(audio){audio.ctx.close();audio=null;}return 'off';}
  if(audio)return 'already on';
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const master=ctx.createGain();master.gain.value=.16;master.connect(ctx.destination);
  const noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const ch=noiseBuf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
  function layer(type,freq,gain,q=1){const src=ctx.createBufferSource();src.buffer=noiseBuf;src.loop=true;
   const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
   const g=ctx.createGain();g.gain.value=gain;src.connect(f).connect(g).connect(master);src.start();return g;}
  const city=layer('lowpass',420,.5),rain=layer('highpass',1800,0),sea=layer('bandpass',600,.12,.6);
  const lfo=ctx.createOscillator();lfo.frequency.value=.09;const lg=ctx.createGain();lg.gain.value=.07;
  lfo.connect(lg).connect(sea.gain);lfo.start();
  let birdTimer=setInterval(()=>{if(weather.kind==='rain')return;
   const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';
   const t=ctx.currentTime;o.frequency.setValueAtTime(rnd(2400,3600),t);
   o.frequency.exponentialRampToValueAtTime(rnd(1800,2600),t+.14);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+.03);
   g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g).connect(master);o.start(t);o.stop(t+.22);},1400);
  audio={ctx,master,city,rain,sea,birdTimer};
  return 'city + birds + sea (rain follows weather)';}
 // ---------- Rapier physics (CDN, Apache-2.0) with fallback ----------
 async function initPhysics(){
  try{const R=await import('https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js');
   await R.init();rapier=new R.World({x:0,y:-9.81,z:0});
   const ground=rapier.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0,-.5,0));
   rapier.createCollider(R.ColliderDesc.cuboid(30,.5,30),ground);
   window.__rapier=R;return 'Rapier ready';}
  catch(e){return 'Rapier CDN unavailable, mini physics fallback';}}
 function dropCrates(n=14){
  const cols=[0xd98a3d,0x3d8ad9,0x53b06a,0xd9536a,0xf2c134];
  for(let i=0;i<n;i++){const s=rnd(.5,1);
   const m=new THREE.Mesh(new THREE.BoxGeometry(s,s,s),mat(cols[i%5],.6));
   m.position.set(rnd(-3,3),8+i*1.1,rnd(-3,3));m.castShadow=true;group.add(m);physMeshes.push(m);
   if(rapier){const R=window.__rapier;
    const rb=rapier.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(m.position.x,m.position.y,m.position.z));
    rapier.createCollider(R.ColliderDesc.cuboid(s/2,s/2,s/2).setRestitution(.35),rb);
    physBodies.push(rb);}
   else physBodies.push({vy:0,rest:false});}
  if(physMeshes.length>80){for(let i=0;i<20;i++){const m=physMeshes.shift();group.remove(m);
   m.geometry.dispose();m.material.dispose();physBodies.shift();disposed++;}}
  return physMeshes.length+' crates';}
 // ---------- dialogue / quests ----------
 const QUESTS=[
  {npc:'Aina (market)',line:'Selamat datang! The festival lanterns are missing. Can you check KLCC park?',
   choices:[['I will help','Quest accepted: find lanterns at KLCC park.'],['Tell me about KL','Real streets here — Bukit Bintang is south, KL Tower west.']]},
  {npc:'Ravi (MRT staff)',line:'Trains are running on time today. The lanterns? A monkey took one toward the park trees.',
   choices:[['Follow the monkey','You found a lantern under the trees!'],['Ask about trains','MRT and LRT move through the city all day.']]},
  {npc:'Mei (festival crew)',line:'You found it! Tonight we light the festival. Stay for fireworks?',
   choices:[['Light the lanterns','🎆 Festival lit! Fireworks launched.'],['Maybe later','The city keeps living — come back anytime.']]}];
 function talk(choiceIdx=null){
  if(quest.step>=QUESTS.length)return {npc:'City',line:'Quest complete. The living city continues.',choices:[],done:quest.done};
  const q=QUESTS[quest.step];
  if(choiceIdx===null)return {npc:q.npc,line:q.line,choices:q.choices.map(c=>c[0]),step:quest.step};
  const reply=q.choices[choiceIdx][1];quest.done.push(q.npc+': '+q.choices[choiceIdx][0]);
  if(choiceIdx===0)quest.step++;
  if(reply.includes('Fireworks'))launchFirework();
  return {npc:q.npc,line:reply,choices:quest.step<QUESTS.length?['Continue']:[],
   step:quest.step,complete:quest.step>=QUESTS.length};}
 // ---------- weather + ticker ----------
 function setWeather(kind){weather.kind=kind;
  weather.temp=kind==='rain'?26:kind==='storm'?25:kind==='cloudy'?29:31;
  weather.wind=kind==='storm'?38:kind==='rain'?18:8;
  if(audio)audio.rain.gain.value=(kind==='rain'||kind==='storm')?.35:0;
  return weather;}
 async function loadTicker(){
  try{const r=await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson');
   const j=await r.json();const f=j.features.slice(0,5);
   ticker='🌍 USGS: '+f.map(x=>'M'+x.properties.mag.toFixed(1)+' '+x.properties.place).join(' · ');
  }catch(e){ticker='🌍 USGS ticker unavailable offline (simulated city continues)';}
  return ticker;}
 // ---------- build / tick ----------
 async function build(){
  if(built){group.visible=true;return stats();}
  built=true;group.visible=true;scene.fog=new THREE.Fog(0xcfe8f5,150,460);scene.background=new THREE.Color(0x9fd3ee);
  await buildKL();buildVegetation();buildAnimals();buildFestival();
  const phys=await initPhysics();loadTicker();
  onStatus('🏙 Lively KL ready: real OSM buildings/roads, vegetation, animals, festival. '+phys);
  return stats();}
 function tick(elapsed,dt,heroPos){
  if(!group.visible)return;
  if(grassMat){grassMat.uniforms.uTime.value=elapsed;
   if(heroPos)grassMat.uniforms.uHero.value.copy(heroPos);}
  for(const tr of transit){tr.t=(tr.t+dt*tr.speed)%1;
   const pts=tr.pts,total=pts.length-1,f=tr.t*total,i=Math.floor(f),u=f-i;
   const a=pts[i],b=pts[Math.min(i+1,total)];
   tr.mesh.position.set(a[0]+(b[0]-a[0])*u,.12,a[1]+(b[1]-a[1])*u);
   tr.mesh.rotation.y=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);}
  for(const a of animals){const u=a.m.userData;
   if(a.kind==='bird'){const t=elapsed*u.sp+u.ph;
    a.m.position.set(Math.cos(t)*u.r,u.h+Math.sin(elapsed+u.ph)*.8,Math.sin(t)*u.r);
    a.m.rotation.y=-t;a.m.children.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.25+Math.sin(elapsed*9+u.ph)*.5));}
   else if(a.kind==='butterfly'){a.m.position.set(u.cx+Math.sin(elapsed*.7+u.ph)*4,
     1+Math.sin(elapsed*2.2+u.ph)*.5,u.cz+Math.cos(elapsed*.55+u.ph)*4);
    a.m.rotation.y=elapsed+u.ph;}
   else{const t=elapsed*u.sp+u.ph;
    a.m.position.set(u.cx+Math.cos(t)*u.r,0,u.cz+Math.sin(t)*u.r);
    a.m.rotation.y=-t+Math.PI/2;a.m.position.y=Math.abs(Math.sin(elapsed*6+u.ph))*.05;}}
  for(let i=fireworks.length-1;i>=0;i--){const f=fireworks[i];f.life+=dt;
   const p=f.p.geometry.attributes.position;
   for(let j=0;j<f.vel.length;j++){const v=f.vel[j];v[1]-=dt*1.6;
    p.setXYZ(j,p.getX(j)+v[0]*dt,p.getY(j)+v[1]*dt,p.getZ(j)+v[2]*dt);}
   p.needsUpdate=true;f.p.material.opacity=Math.max(0,1-f.life/2.2);
   if(f.life>2.2){group.remove(f.p);f.p.geometry.dispose();f.p.material.dispose();fireworks.splice(i,1);disposed++;}}
  if(rapier&&physBodies.length){rapier.step();
   physBodies.forEach((rb,i)=>{const t=rb.translation(),r=rb.rotation();
    if(physMeshes[i]){physMeshes[i].position.set(t.x,t.y,t.z);
     physMeshes[i].quaternion.set(r.x,r.y,r.z,r.w);}});}
  else physBodies.forEach((b,i)=>{const m=physMeshes[i];if(!m||b.rest)return;
   b.vy-=9.81*dt;m.position.y+=b.vy*dt;
   if(m.position.y<.4){m.position.y=.4;b.vy*=-.35;if(Math.abs(b.vy)<.6)b.rest=true;}});}
 function stats(){return {built,kl:klStats,transit:transit.length,animals:animals.length,
  grass:6000,trees:260,weather,ticker,festival:festivalToday(),questStep:quest.step,
  physics:rapier?'Rapier':'fallback',crates:physMeshes.length,disposed,
  sound:audio?'on':'off'};}
 function clear(){group.visible=false;if(audio)soundscape(false);}
 return {group,build,tick,stats,clear,talk,setWeather,soundscape,dropCrates,launchFirework,loadTicker,
  get built(){return built;}};
}
export const LIVELY_ZONES={kl:{pos:[0,34,58],look:[0,4,0],label:'Real KL (OSM)'},
 klcc:{pos:[22,16,26],look:[2,6,-4],label:'KLCC'},bukit:{pos:[-6,12,44],look:[-14,3,18],label:'Bukit Bintang'}};
