// Environments + realistic forest + sea physics/creatures/tides/lighthouse.
// Own procedural code + CC0 hero trees via cc0.place (Kenney CC0). Memory:
// instancing everywhere, capped particles, LOD tiers, shared materials, dispose.
export function createEnv(THREE,{scene,cc0=null,cc0Library=[],onStatus=()=>{}}={}){
 const group=new THREE.Group();group.name='environments';group.position.set(0,0,205);
 group.visible=false;scene.add(group);
 const hi=new THREE.Group(),lo=new THREE.Group();group.add(hi,lo);
 let built=false,disposed=0,cc0Placed=0,lodTier='high',lodTimer=0,audio=null;
 const movers=[],creatures=[],fireflies=[];
 let seaMesh=null,seaBase=null,foam=null,boat=null,buoyBox=null,ice=null,mist=null,
  lighthouseBeam=null,moonMesh=null,sunMesh=null,stars=null,skyDome=null,snowPts=null;
 const sea={pressure:1013,temp:28,wind:14,depth:40,tideHour:6,moonPhase:.5,
  waveHeight:.6,current:.4,density:1024,buoyancy:.62,ice:0,evap:.5,tide:0,storm:false};
 let biome='forest',timeHour=10.5;
 const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const mat=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
 function box(parent,w,h,d,c,x,y,z,r=.9){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,r));
  o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function cyl(parent,rt,rb,h,c,x,y,z,seg=10){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat(c));
  o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;}
 function label(text,x,y,z,scale=1,color='#fff'){
  const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');
  g.fillStyle='rgba(8,20,32,.72)';g.beginPath();g.roundRect(6,14,500,68,18);g.fill();
  g.fillStyle=color;g.font='bold 34px sans-serif';g.textAlign='center';g.fillText(text,256,60);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
  sp.position.set(x,y,z);sp.scale.set(14*scale,2.6*scale,1);group.add(sp);return sp;}
 function groundTex(base,speck,n=9000){const c=document.createElement('canvas');
  c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);
  for(let i=0;i<n;i++){g.fillStyle=speck[Math.floor(rnd(speck.length))];
   g.globalAlpha=rnd(.08,.4);g.fillRect(rnd(256),rnd(256),rnd(1,4),rnd(1,4));}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.repeat.set(6,6);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
 function plot(x,base,speck,w=38,d=52){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),
   new THREE.MeshStandardMaterial({map:groundTex(base,speck),roughness:1}));
  m.rotation.x=-Math.PI/2;m.position.set(x,-.05,0);m.receiveShadow=true;group.add(m);return m;}
 const dummy=new THREE.Object3D();
 function instanced(geo,material,list,parent=group,shadow=false){
  const im=new THREE.InstancedMesh(geo,material,list.length);
  list.forEach((t,i)=>{dummy.position.set(t[0],t[1],t[2]);
   dummy.rotation.set(t[6]||0,t[5]||0,t[7]||0);
   dummy.scale.set(t[3],t[4]??t[3],t[3]);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
   if(t[8]!==undefined)im.setColorAt(i,new THREE.Color(t[8]));});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;
  im.castShadow=shadow;im.receiveShadow=true;parent.add(im);return im;}
 // ---------- sky / sun / moon / stars ----------
 function buildSky(){
  skyDome=new THREE.Mesh(new THREE.SphereGeometry(420,24,14),new THREE.ShaderMaterial({
   side:THREE.BackSide,depthWrite:false,
   uniforms:{top:{value:new THREE.Color(0x3a7bd5)},bot:{value:new THREE.Color(0xcfe8f5)}},
   vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 vP;'+
    'void main(){float h=clamp(normalize(vP).y*1.6+.25,0.,1.);gl_FragColor=vec4(mix(bot,top,h),1.);}'}));
  skyDome.position.set(0,0,0);group.add(skyDome);
  sunMesh=new THREE.Mesh(new THREE.SphereGeometry(9,18,14),
   new THREE.MeshBasicMaterial({color:0xffe9a8}));group.add(sunMesh);
  moonMesh=new THREE.Mesh(new THREE.SphereGeometry(6,18,14),
   new THREE.MeshStandardMaterial({color:0xe8ecf2,roughness:1,emissive:0x8899bb,emissiveIntensity:.35}));
  group.add(moonMesh);
  const N=900,pos=new Float32Array(N*3);
  for(let i=0;i<N;i++){const a=rnd(Math.PI*2),e=rnd(.08,1.4),r=400;
   pos.set([Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  stars=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1.6,
   transparent:true,opacity:0,depthWrite:false}));group.add(stars);
  for(let i=0;i<16;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(rnd(5,10),14,10),
    new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.8,roughness:1}));
   c.scale.y=.3;c.position.set(rnd(-130,130),rnd(38,58),rnd(-45,35));group.add(c);
   movers.push({m:c,kind:'cloud',speed:rnd(.4,1)});}}
 function setTime(h){timeHour=h;const a=(h-6)/12*Math.PI;
  const day=Math.max(0,Math.sin(a));
  if(sunMesh)sunMesh.position.set(Math.cos(a)*300,Math.sin(a)*240+6,-120);
  if(moonMesh){const ma=a+Math.PI;
   moonMesh.position.set(Math.cos(ma)*290,Math.max(24,Math.sin(ma)*220+40),-110);
   moonMesh.material.emissiveIntensity=.15+sea.moonPhase*.6;}
  if(stars)stars.material.opacity=Math.max(0,.9-day*1.4);
  if(skyDome){skyDome.material.uniforms.top.value.setHSL(.58,.72,.10+day*.42);
   const sunset=Math.max(0,1-Math.abs(h-18)/2.2)+Math.max(0,1-Math.abs(h-6.2)/1.8);
   skyDome.material.uniforms.bot.value.setHSL(.56-sunset*.40,.58,.34+day*.40);}
  scene.background=new THREE.Color().setHSL(.58,.55,.12+day*.58);
  scene.fog=new THREE.Fog(scene.background.clone(),150,620);
  return {hour:h,day:+day.toFixed(2)};}
 // ---------- forest / jungle ----------
 function buildForest(cx,jungle=false){
  plot(cx,jungle?'#1e4d2a':'#2c5a34',['#17401f','#3d7a45','#6a8f4a','#4a3520']);
  const N=jungle?260:210,trunks=[],canopies=[],ferns=[],grass=[],litter=[];
  for(let i=0;i<N;i++){const x=cx+rnd(-17,17),z=rnd(-24,24);
   if(Math.abs(z)<2.2&&x<cx+4)continue; // stream/path gap
   const tall=rnd(.8,jungle?1.9:1.5),species=rnd(1);
   trunks.push([x,2.6*tall,z,tall,tall,rnd(3),0,(rnd(-1,1))*.04,
    pick([0x5a4230,0x4a3524,0x6e5138])]);
   const cc=species<.55?pick([0x1e6b34,0x2e7d43,0x3f9142,0x27632f]):
     species<.8?pick([0x4a7d2e,0x5c8f3a]):pick([0x14705c,0x1b7a4a]);
   canopies.push([x,(5.4+rnd(2.4))*tall,z,rnd(1.6,3.1),rnd(1.3,2.4),rnd(3),0,0,cc]);
   if(jungle&&rnd(1)<.5)canopies.push([x+rnd(-1.6,1.6),(3.6+rnd(1.4))*tall,z+rnd(-1.6,1.6),
    rnd(1,1.9),rnd(.9,1.5),rnd(3),0,0,cc]);}
  instanced(new THREE.CylinderGeometry(.16,.34,5.4,7),
   new THREE.MeshStandardMaterial({roughness:1}),trunks,group,true);
  instanced(new THREE.IcosahedronGeometry(1.55,1),
   new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),canopies,group,true);
  for(let i=0;i<420;i++)ferns.push([cx+rnd(-18,18),.32,rnd(-25,25),rnd(.5,1.3),rnd(.4,.8),rnd(3),0,0,
   pick([0x2e8b57,0x3cb371,0x228b22])]);
  instanced(new THREE.ConeGeometry(.55,.75,7),
   new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),ferns,hi);
  for(let i=0;i<2600;i++)grass.push([cx+rnd(-18,18),.26,rnd(-25,25),rnd(.6,1.4),rnd(.7,1.6),rnd(3),0,rnd(-.2,.2),
   pick([0x3d9142,0x57a64a,0x2e7d43])]);
  instanced(new THREE.PlaneGeometry(.09,.55),
   new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),grass,hi);
  for(let i=0;i<300;i++)litter.push([cx+rnd(-18,18),.03,rnd(-25,25),rnd(.4,1),.06,rnd(3),0,0,
   pick([0x8a6a3a,0xa67c44,0x6e5138,0xc19a5b])]);
  instanced(new THREE.CircleGeometry(.32,7),
   new THREE.MeshStandardMaterial({roughness:1}),litter,hi)
   .rotation.x=0; // circles instanced upright read as leaves; ground tex carries floor
  // logs, rocks, mushrooms, stumps
  for(let i=0;i<14;i++){const log=new THREE.Mesh(new THREE.CylinderGeometry(.3,.36,rnd(2.4,4.6),9),
    mat(0x5a4230,1));log.rotation.z=Math.PI/2;log.rotation.y=rnd(3);
   log.position.set(cx+rnd(-15,15),.32,rnd(-22,22));log.castShadow=true;hi.add(log);}
  const rocks=[];for(let i=0;i<60;i++)rocks.push([cx+rnd(-18,18),.25,rnd(-25,25),
   rnd(.3,1.2),rnd(.3,.8),rnd(3),0,0,pick([0x7a8288,0x8f979e,0x66707a])]);
  instanced(new THREE.IcosahedronGeometry(.7,0),
   new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),rocks,hi,true);
  for(let i=0;i<26;i++){const x=cx+rnd(-16,16),z=rnd(-23,23);
   const stem=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,.34,7),mat(0xf0e6d2));
   stem.position.set(x,.17,z);hi.add(stem);
   const cap=new THREE.Mesh(new THREE.ConeGeometry(.3,.24,10),
    mat(pick([0xc0392b,0xe67e22,0xf2c134]),.8));
   cap.position.set(x,.45,z);hi.add(cap);}
  // palms + bamboo (tropical species)
  for(let i=0;i<16;i++){const x=cx+rnd(-17,17),z=rnd(-24,24),h=rnd(5,8);
   const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.22,h,7),mat(0x7a6248,1));
   trunk.position.set(x,h/2,z);trunk.rotation.z=rnd(-.14,.14);trunk.castShadow=true;group.add(trunk);
   for(let f=0;f<7;f++){const frond=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.5),
     new THREE.MeshBasicMaterial({color:0x2e8b57,side:THREE.DoubleSide}));
    const a=f/7*Math.PI*2;frond.position.set(x+Math.cos(a)*1.15,h+.25,z+Math.sin(a)*1.15);
    frond.rotation.set(.5,-a,0);group.add(frond);}}
  const bamboo=[];for(let c=0;c<10;c++){const bx=cx+rnd(-16,16),bz=rnd(-23,23);
   for(let i=0;i<9;i++)bamboo.push([bx+rnd(-.7,.7),3.4,bz+rnd(-.7,.7),1,rnd(.8,1.25),0,0,rnd(-.05,.05),
    pick([0x7ab648,0x8fc45a,0x6aa843])]);}
  instanced(new THREE.CylinderGeometry(.07,.09,6.8,6),
   new THREE.MeshStandardMaterial({roughness:.8}),bamboo,hi);
  // stream with flow + foam + log crossing
  const streamTex=groundTex('#2e7fb8',['#bfe8ff','#5aa8d8','#ffffff'],2600);
  const stream=new THREE.Mesh(new THREE.PlaneGeometry(36,3.4),
   new THREE.MeshStandardMaterial({map:streamTex,roughness:.12,metalness:.35,
    transparent:true,opacity:.92}));
  stream.rotation.x=-Math.PI/2;stream.position.set(cx,.06,0);group.add(stream);
  movers.push({m:stream,kind:'stream',tex:streamTex});
  for(let i=0;i<22;i++){const foamDot=new THREE.Mesh(new THREE.CircleGeometry(rnd(.18,.5),10),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}));
   foamDot.rotation.x=-Math.PI/2;foamDot.position.set(cx+rnd(-17,17),.1,rnd(-1.4,1.4));hi.add(foamDot);}
  // light shafts + fog planes + fireflies
  for(let i=0;i<9;i++){const shaft=new THREE.Mesh(new THREE.ConeGeometry(rnd(1.4,2.6),17,12,1,true),
    new THREE.MeshBasicMaterial({color:0xfff2b8,transparent:true,opacity:.10,
     blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
   shaft.position.set(cx+rnd(-15,15),8.5,rnd(-20,20));shaft.rotation.z=.28;hi.add(shaft);}
  for(let i=0;i<7;i++){const fog=new THREE.Mesh(new THREE.PlaneGeometry(30,4.5),
    new THREE.MeshBasicMaterial({color:0xe8f4ee,transparent:true,opacity:.13,depthWrite:false}));
   fog.position.set(cx+rnd(-8,8),1.6+i*.5,rnd(-22,22));hi.add(fog);
   movers.push({m:fog,kind:'fog',speed:rnd(.2,.6)});}
  const FN=140,fpos=new Float32Array(FN*3);
  for(let i=0;i<FN;i++)fpos.set([cx+rnd(-17,17),rnd(.4,3.4),rnd(-24,24)],i*3);
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fpos,3));
  const ff=new THREE.Points(fg,new THREE.PointsMaterial({color:0xd8ff9a,size:.16,
   transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));
  group.add(ff);fireflies.push(ff);
  // birds + butterflies + monkey (jungle)
  for(let i=0;i<12;i++){const b=new THREE.Group();
   for(const s of[-1,1]){const w=new THREE.Mesh(new THREE.PlaneGeometry(.8,.26),
     new THREE.MeshBasicMaterial({color:jungle?0xf2b134:0x33404f,side:THREE.DoubleSide}));
    w.position.x=s*.4;b.add(w);}
   group.add(b);creatures.push({m:b,kind:'bird',cx,ph:rnd(9),r:rnd(9,18),h:rnd(11,19),sp:rnd(.14,.3)});}
  if(jungle)for(let i=0;i<4;i++){const mk=new THREE.Group();
   const body=new THREE.Mesh(new THREE.SphereGeometry(.34,10,8),mat(0x6e5138));
   body.scale.set(1,.9,.8);mk.add(body);
   const head=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),mat(0xc9a87a));
   head.position.set(0,.42,.12);mk.add(head);
   const tail=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,1.1,6),mat(0x6e5138));
   tail.position.set(0,.2,-.5);tail.rotation.x=1.1;mk.add(tail);
   group.add(mk);creatures.push({m:mk,kind:'monkey',cx,ph:rnd(9),r:rnd(6,14),h:rnd(6,10),sp:rnd(.1,.2)});}
  label(jungle?'🌴 JUNGLE':'🌲 RAINFOREST',cx,15,-24,1.1,'#c8ffd8');
  return {trees:N,ferns:420,grass:2600};}
 // ---------- desert / snow / mountain ----------
 function buildDesert(cx){
  const dune=new THREE.PlaneGeometry(38,52,36,36);dune.rotateX(-Math.PI/2);
  const p=dune.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);
   p.setY(i,Math.max(0,Math.sin(x*.16+z*.1)*1.7+Math.cos(z*.14)*1.2));}
  dune.computeVertexNormals();
  const m=new THREE.Mesh(dune,new THREE.MeshStandardMaterial({
   map:groundTex('#e3c98f',['#c9a86a','#f2e2b8','#b8935a']),roughness:1}));
  m.position.set(cx,0,0);m.receiveShadow=true;group.add(m);
  for(let i=0;i<20;i++){const x=cx+rnd(-16,16),z=rnd(-23,23),h=rnd(1.4,3);
   const c=new THREE.Mesh(new THREE.CylinderGeometry(.3,.38,h,9),mat(0x2e7d4f,.85));
   c.position.set(x,h/2+.6,z);c.castShadow=true;group.add(c);
   for(const s of[-1,1]){const arm=new THREE.Mesh(new THREE.CylinderGeometry(.17,.2,h*.45,8),mat(0x2e7d4f,.85));
    arm.position.set(x+s*.55,h*.72+.6,z);group.add(arm);}}
  const oasis=new THREE.Mesh(new THREE.CircleGeometry(4.6,26),
   new THREE.MeshStandardMaterial({color:0x2e9fd8,roughness:.08,metalness:.4}));
  oasis.rotation.x=-Math.PI/2;oasis.position.set(cx+6,.32,10);group.add(oasis);
  const rocks=[];for(let i=0;i<40;i++)rocks.push([cx+rnd(-17,17),.4,rnd(-24,24),
   rnd(.3,1.4),rnd(.3,.9),rnd(3),0,0,pick([0xa67c52,0x8a6242,0xc19a6b])]);
  instanced(new THREE.IcosahedronGeometry(.8,0),
   new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),rocks,hi,true);
  label('🏜 DESERT',cx,12,-24,1.1,'#ffe9b8');}
 function buildSnow(cx){
  plot(cx,'#eef4fa',['#ffffff','#d8e6f2','#bcd2e8']);
  const pines=[],caps=[],trunks=[];
  for(let i=0;i<150;i++){const x=cx+rnd(-17,17),z=rnd(-24,24),s=rnd(.8,1.7);
   trunks.push([x,1.1*s,z,s,s,0,0,0,0x4a3524]);
   pines.push([x,(2.2+1.6)*s,z,s,s*1.15,rnd(3),0,0,pick([0x1e4d3a,0x27634a,0x17402e])]);
   caps.push([x,(2.2+3.1)*s,z,s*.55,s*.5,0,0,0,0xffffff]);}
  instanced(new THREE.CylinderGeometry(.14,.24,2.2,7),
   new THREE.MeshStandardMaterial({roughness:1}),trunks,group,true);
  instanced(new THREE.ConeGeometry(1.5,3.6,9),
   new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),pines,group,true);
  instanced(new THREE.ConeGeometry(1.1,1.6,9),
   new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),caps,hi);
  const lake=new THREE.Mesh(new THREE.CircleGeometry(6,28),
   new THREE.MeshStandardMaterial({color:0xbfe0f2,roughness:.15,metalness:.3}));
  lake.rotation.x=-Math.PI/2;lake.position.set(cx-5,.05,12);group.add(lake);
  box(group,5,3,4.4,0x7a5230,cx+9,1.5,-12,.95);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(4,2,4),mat(0xffffff,.9));
  roof.position.set(cx+9,4,-12);roof.rotation.y=Math.PI/4;group.add(roof);
  const N=2200,pos=new Float32Array(N*3);
  for(let i=0;i<N;i++)pos.set([cx+rnd(-19,19),rnd(0,24),rnd(-26,26)],i*3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  snowPts=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.17,
   transparent:true,opacity:.9,depthWrite:false}));group.add(snowPts);
  label('❄ SNOW',cx,13,-24,1.1,'#dff2ff');}
 function buildMountain(cx){
  plot(cx,'#5a6e52',['#42543e','#77876a','#8a8f7a']);
  for(let i=0;i<7;i++){const x=cx-15+i*5.2,h=rnd(13,24),z=-16+rnd(-4,4);
   const peak=new THREE.Mesh(new THREE.ConeGeometry(rnd(5.5,8),h,7),
    new THREE.MeshStandardMaterial({color:0x6e7a82,roughness:1,flatShading:true}));
   peak.position.set(x,h/2,z);peak.castShadow=true;group.add(peak);
   const cap=new THREE.Mesh(new THREE.ConeGeometry(2.1,h*.3,7),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true}));
   cap.position.set(x,h*.86,z);group.add(cap);}
  const riverTex=groundTex('#2e8fd8',['#bfe8ff','#ffffff'],2200);
  const river=new THREE.Mesh(new THREE.PlaneGeometry(4.2,44),
   new THREE.MeshStandardMaterial({map:riverTex,roughness:.1,metalness:.35,transparent:true,opacity:.94}));
  river.rotation.x=-Math.PI/2;river.position.set(cx-4,.07,2);group.add(river);
  movers.push({m:river,kind:'stream',tex:riverTex});
  const lake=new THREE.Mesh(new THREE.CircleGeometry(7,30),
   new THREE.MeshStandardMaterial({color:0x1e7fb8,roughness:.06,metalness:.5}));
  lake.rotation.x=-Math.PI/2;lake.position.set(cx+8,.06,14);group.add(lake);
  const pines=[];for(let i=0;i<110;i++)pines.push([cx+rnd(-17,17),2.6,rnd(-8,24),
   rnd(.7,1.4),rnd(.8,1.5),rnd(3),0,0,pick([0x1e4d3a,0x2e6b43])]);
  instanced(new THREE.ConeGeometry(1.4,3.8,8),
   new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),pines,group,true);
  label('⛰ MOUNTAIN · RIVER · LAKE',cx,19,-24,1.05,'#e8f4ff');}
 // ---------- beach / sea / lighthouse / creatures ----------
 function creatureBody(color,len,finColor){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.SphereGeometry(.5,14,10),mat(color,.55));
  body.scale.set(len,.72,.62);body.castShadow=true;g.add(body);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.42,.8,4),mat(finColor??color,.7));
  tail.position.x=-len*.62;tail.rotation.z=Math.PI/2;tail.scale.z=.22;g.add(tail);
  const dorsal=new THREE.Mesh(new THREE.ConeGeometry(.3,.62,4),mat(finColor??color,.7));
  dorsal.position.set(-.1,.48,0);dorsal.scale.z=.2;g.add(dorsal);
  for(const s of[-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),
    new THREE.MeshBasicMaterial({color:0x101418}));
   eye.position.set(len*.38,.12,s*.3);g.add(eye);
   const fin=new THREE.Mesh(new THREE.ConeGeometry(.24,.62,4),mat(finColor??color,.7));
   fin.position.set(.15,-.32,s*.42);fin.rotation.x=s*1.1;fin.scale.z=.2;g.add(fin);}
  return g;}
 function buildBeachSea(cx){
  plot(cx,'#eed9a8',['#dcc088','#fff2cc','#c9b078'],40,26);
  // sea surface with vertex waves (south half)
  const sg=new THREE.PlaneGeometry(40,30,44,30);sg.rotateX(-Math.PI/2);
  seaBase=sg.attributes.position.array.slice();
  seaMesh=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:0x1478b8,
   roughness:.12,metalness:.42,transparent:true,opacity:.94}));
  seaMesh.position.set(cx,.22,26);seaMesh.receiveShadow=true;group.add(seaMesh);
  foam=new THREE.Mesh(new THREE.PlaneGeometry(40,1.5),
   new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}));
  foam.rotation.x=-Math.PI/2;foam.position.set(cx,.3,11.6);group.add(foam);
  // underwater cutaway tank so creatures are visible
  const tank=new THREE.Mesh(new THREE.BoxGeometry(34,7,10),
   new THREE.MeshStandardMaterial({color:0x1e8fd8,transparent:true,opacity:.20,roughness:.1}));
  tank.position.set(cx,-3.4,30);group.add(tank);
  const sandBed=new THREE.Mesh(new THREE.PlaneGeometry(34,10),mat(0xdcc088,1));
  sandBed.rotation.x=-Math.PI/2;sandBed.position.set(cx,-6.85,30);group.add(sandBed);
  // coral + seaweed + shells/starfish
  for(let i=0;i<34;i++){const x=cx+rnd(-15,15),z=30+rnd(-4,4);
   const coral=new THREE.Group();
   for(let b=0;b<5;b++){const br=new THREE.Mesh(new THREE.ConeGeometry(.14,rnd(.7,1.6),6),
     mat(pick([0xff7a9a,0xff9a5c,0xc77dff,0xffd166]),.8));
    br.position.set(rnd(-.4,.4),.5,rnd(-.4,.4));br.rotation.set(rnd(-.5,.5),0,rnd(-.5,.5));
    coral.add(br);}
   coral.position.set(x,-6.8,z);group.add(coral);}
  const weed=[];for(let i=0;i<160;i++)weed.push([cx+rnd(-16,16),-5.6,30+rnd(-4.4,4.4),
   rnd(.7,1.4),rnd(.8,1.7),rnd(3),0,rnd(-.18,.18),pick([0x1e8b57,0x2ea86a,0x14705c])]);
  instanced(new THREE.PlaneGeometry(.22,2.4),
   new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),weed,hi);
  for(let i=0;i<26;i++){const star=new THREE.Mesh(new THREE.ConeGeometry(.3,.16,5),
    mat(pick([0xff9a5c,0xff7a9a,0xf2c134]),.85));
   star.position.set(cx+rnd(-17,17),.12,rnd(-10,9));group.add(star);}
  // creatures: fish school (instanced), shark, whale, dolphin, turtle, jellyfish
  const fishN=90,fish=new THREE.InstancedMesh(new THREE.ConeGeometry(.16,.62,6),
   new THREE.MeshStandardMaterial({roughness:.5}),fishN);
  fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(fish);
  creatures.push({m:fish,kind:'school',cx,n:fishN,ph:rnd(9)});
  const shark=creatureBody(0x7a8a96,2.5,0x5d6d7e);shark.scale.setScalar(1.25);group.add(shark);
  creatures.push({m:shark,kind:'shark',cx,ph:0,r:11,h:-3.2,sp:.16});
  const whale=creatureBody(0x3a5a7a,4.6,0x2c4763);whale.scale.setScalar(1.35);group.add(whale);
  creatures.push({m:whale,kind:'whale',cx,ph:2.4,r:12.5,h:-4.6,sp:.07});
  const dolphin=creatureBody(0x8fc3dd,1.9,0x6aa8c8);group.add(dolphin);
  creatures.push({m:dolphin,kind:'dolphin',cx,ph:1.2,r:9,h:0,sp:.34});
  const turtle=new THREE.Group();
  const shell=new THREE.Mesh(new THREE.SphereGeometry(.85,14,10),mat(0x4a7d4a,.8));
  shell.scale.set(1.15,.45,.95);turtle.add(shell);
  const thead=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),mat(0x7ab648,.8));
  thead.position.set(1.05,.05,0);turtle.add(thead);
  for(const sx of[-.65,.65])for(const sz of[-.75,.75]){
   const flip=new THREE.Mesh(new THREE.SphereGeometry(.34,8,6),mat(0x7ab648,.8));
   flip.scale.set(1,.22,.55);flip.position.set(sx,-.08,sz);turtle.add(flip);}
  group.add(turtle);creatures.push({m:turtle,kind:'turtle',cx,ph:4,r:8,h:-2.2,sp:.11});
  for(let i=0;i<10;i++){const j=new THREE.Group();
   const bell=new THREE.Mesh(new THREE.SphereGeometry(.42,14,10,0,Math.PI*2,0,Math.PI/2),
    new THREE.MeshStandardMaterial({color:pick([0xffb8dd,0xb8e0ff,0xd8b8ff]),
     transparent:true,opacity:.62,roughness:.25,emissive:0x8866aa,emissiveIntensity:.35}));
   j.add(bell);
   for(let t=0;t<6;t++){const tent=new THREE.Mesh(new THREE.CylinderGeometry(.025,.015,1.15,5),
     new THREE.MeshBasicMaterial({color:0xffd8ee,transparent:true,opacity:.7}));
    tent.position.set(Math.cos(t)*.26,-.58,Math.sin(t)*.26);j.add(tent);}
   group.add(j);creatures.push({m:j,kind:'jelly',cx,ph:rnd(9),x:cx+rnd(-14,14),
    z:30+rnd(-3.6,3.6),h:rnd(-5.4,-1.6)});}
  // boat + buoyancy box + ice + evaporation mist
  boat=new THREE.Group();
  const hull=box(boat,4.6,.9,1.9,0xc0392b,0,.45,0,.6);hull.scale.z=.82;
  box(boat,1.7,1.1,1.4,0xffffff,-.5,1.4,0,.6);
  cyl(boat,.06,.08,3.6,0x7a6248,1.1,2.4,0,7);
  const sail=new THREE.Mesh(new THREE.PlaneGeometry(1.9,2.7),
   new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
  sail.position.set(.25,2.7,0);boat.add(sail);
  boat.position.set(cx-9,.3,22);group.add(boat);
  buoyBox=box(group,1.3,1.3,1.3,0xf2c134,cx+11,0,20,.6);
  const iceList=[];for(let i=0;i<46;i++)iceList.push([cx+rnd(-18,18),.34,26+rnd(-12,12),
   rnd(.8,2.4),.16,rnd(3),0,0,0xeaf6ff]);
  ice=instanced(new THREE.CylinderGeometry(1,1.15,.22,8),
   new THREE.MeshStandardMaterial({roughness:.35,transparent:true,opacity:0}),iceList,hi);
  const MN=500,mpos=new Float32Array(MN*3);
  for(let i=0;i<MN;i++)mpos.set([cx+rnd(-19,19),rnd(.4,5),26+rnd(-13,13)],i*3);
  const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mpos,3));
  mist=new THREE.Points(mg,new THREE.PointsMaterial({color:0xffffff,size:.3,
   transparent:true,opacity:.28,depthWrite:false}));group.add(mist);
  // lighthouse on rocks, rotating beams
  const lx=cx+17,lz=13;
  const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(3.2,0),
   new THREE.MeshStandardMaterial({color:0x66707a,roughness:1,flatShading:true}));
  rock.position.set(lx,.8,lz);rock.scale.y=.62;group.add(rock);
  for(let i=0;i<5;i++){const seg=new THREE.Mesh(
    new THREE.CylinderGeometry(1.05-i*.1,1.18-i*.1,2.1,14),
    mat(i%2?0xd93a3a:0xffffff,.65));
   seg.position.set(lx,2.6+i*2.05,lz);seg.castShadow=true;group.add(seg);}
  cyl(group,1.05,1.05,.5,0x2c3e50,lx,13.1,lz,14);
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.62,14,10),
   new THREE.MeshBasicMaterial({color:0xfff2b8}));
  lamp.position.set(lx,13.85,lz);group.add(lamp);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(1.25,1.2,14),mat(0x2c3e50,.7));
  cap.position.set(lx,14.95,lz);group.add(cap);
  lighthouseBeam=new THREE.Group();lighthouseBeam.position.set(lx,13.85,lz);
  for(const s of[-1,1]){const beam=new THREE.Mesh(new THREE.ConeGeometry(3.4,34,16,1,true),
    new THREE.MeshBasicMaterial({color:0xfff2b8,transparent:true,opacity:.20,
     blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
   beam.rotation.z=s*Math.PI/2;beam.position.x=s*17;lighthouseBeam.add(beam);}
  group.add(lighthouseBeam);
  const beamLight=new THREE.PointLight(0xfff2b8,26,60,1.7);
  beamLight.position.set(lx,13.85,lz);group.add(beamLight);
  label('🏖 BEACH · SEA · LIGHTHOUSE',cx,17,-12,1.05,'#ffe9c8');
  updateSea();}
 function updateSea(patch={}){
  Object.assign(sea,patch);
  const pressureDrop=Math.max(0,1013-sea.pressure);
  sea.storm=sea.pressure<992||sea.wind>62;
  sea.waveHeight=+(0.18+sea.wind*.035+pressureDrop*.045).toFixed(2);
  sea.current=+(0.12+sea.wind*.012+pressureDrop*.01).toFixed(2);
  sea.density=Math.round(1028-0.24*(sea.temp-4)-Math.max(0,sea.depth-200)*.002);
  sea.buoyancy=+(sea.density/1650).toFixed(3); // fraction submerged for boat hull
  sea.ice=sea.temp<1?Math.min(1,(1-sea.temp)/9):0;
  sea.evap=+Math.max(0,(sea.temp-8)*.045*(1+sea.wind/90)).toFixed(2);
  // tide: semidiurnal 12.42h, spring tide when moon new/full (phase 0/1 or .5)
  const spring=1-Math.abs(Math.sin(sea.moonPhase*Math.PI*2))*.55;
  sea.tide=+(Math.sin(sea.tideHour/12.42*Math.PI*2)*1.15*spring).toFixed(2);
  if(seaMesh){const depthCol=new THREE.Color().setHSL(.56,.78,
     Math.max(.14,.42-sea.depth*.0016)+(sea.temp>26?.04:0));
   seaMesh.material.color.copy(depthCol);
   seaMesh.position.y=.22+sea.tide*.42;}
  if(foam)foam.position.z=11.6-sea.tide*1.7;
  if(ice)ice.material.opacity=sea.ice*.94;
  if(mist)mist.material.opacity=Math.min(.6,sea.evap*.24+(sea.storm?.2:0));
  return {...sea};}
 // ---------- sound (synth) ----------
 function soundscape(on=true,kind='forest'){
  if(!on){if(audio){audio.ctx.close();audio=null;}return 'off';}
  if(audio)return 'already on';
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  const master=ctx.createGain();master.gain.value=.13;master.connect(ctx.destination);
  const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const ch=buf.getChannelData(0);let last=0;
  for(let i=0;i<ch.length;i++){const w=Math.random()*2-1;last=(last+.03*w)/1.03;ch[i]=last*3.2;}
  function layer(freq,gain,type='lowpass'){const src=ctx.createBufferSource();
   src.buffer=buf;src.loop=true;const f=ctx.createBiquadFilter();
   f.type=type;f.frequency.value=freq;const g=ctx.createGain();g.gain.value=gain;
   src.connect(f).connect(g).connect(master);src.start();return g;}
  const wind=layer(520,.5),water=layer(kind==='sea'?900:1500,kind==='sea'?.55:.3,'bandpass');
  const lfo=ctx.createOscillator();lfo.frequency.value=kind==='sea'?.11:.23;
  const lg=ctx.createGain();lg.gain.value=.22;lfo.connect(lg).connect(water.gain);lfo.start();
  const birdTimer=setInterval(()=>{if(kind==='sea')return;
   const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
   o.frequency.setValueAtTime(rnd(2600,3800),t);
   o.frequency.exponentialRampToValueAtTime(rnd(1900,2600),t+.13);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.03);
   g.gain.exponentialRampToValueAtTime(.0001,t+.2);
   o.connect(g).connect(master);o.start(t);o.stop(t+.22);},1250);
  audio={ctx,master,birdTimer};return kind+' synth soundscape';}
 async function buildCC0Hero(){
  if(!cc0||!cc0Library.length)return;
  const want=[['Tree detailed',-82,8],['Tree oak',-68,-14],['Tree palm',72,-8],
   ['Rock largea',-58,14],['Flower reda',-76,16],['Tree pine tallb',18,-16]];
  for(const [name,x,z] of want){
   const e=cc0Library.find(v=>v.label.toLowerCase()===name.toLowerCase())||
    cc0Library.find(v=>v.label.toLowerCase().includes(name.split(' ')[1]||name));
   if(!e)continue;
   try{const o=await cc0.place(e,group,x,z,rnd(3),1.15,true);o.position.y=0;cc0Placed++;}
   catch(err){}}}
 async function build(){
  if(built){group.visible=true;return stats();}
  built=true;group.visible=true;
  buildSky();const forest=buildForest(-78,false);buildForest(-40,true);
  buildDesert(-2);buildSnow(36);buildMountain(72);buildBeachSea(108);
  setTime(timeHour);updateSea();await buildCC0Hero();
  onStatus('🌲 Environments ready: rainforest/jungle/desert/snow/mountain/beach/sea, '+
   'lighthouse, creatures, tides. CC0 hero trees '+cc0Placed+'.');
  return stats();}
 function setBiome(name){biome=name;
  const presets={forest:{fog:[120,520],hour:10.5},jungle:{fog:[70,380],hour:9},
   desert:{fog:[160,700],hour:13},snow:{fog:[80,420],hour:11},
   mountain:{fog:[130,600],hour:10},beach:{fog:[150,650],hour:16.5},
   sea:{fog:[140,620],hour:17.5}};
  const p=presets[name]||presets.forest;setTime(p.hour);
  if(scene.fog){scene.fog.near=p.fog[0];scene.fog.far=p.fog[1];}
  return {biome:name,...p};}
 function tick(elapsed,dt,cameraPos){
  if(!group.visible)return;
  for(const m of movers){
   if(m.kind==='cloud'){m.m.position.x+=m.speed*dt;if(m.m.position.x>145)m.m.position.x=-145;}
   else if(m.kind==='stream'&&m.tex)m.tex.offset.y-=dt*(0.25+sea.current*.4);
   else if(m.kind==='fog'){m.m.position.x+=m.speed*dt;
    if(m.m.position.x>30)m.m.position.x-=60;}}
  if(seaMesh&&seaBase){const p=seaMesh.geometry.attributes.position;
   const amp=sea.waveHeight*.32*(1-sea.ice*.85),t=elapsed*(0.9+sea.current);
   for(let i=0;i<p.count;i++){const x=seaBase[i*3],z=seaBase[i*3+2];
    p.setY(i,Math.sin(x*.32+t*2.1)*amp+Math.cos(z*.42+t*1.6)*amp*.7+
     Math.sin((x+z)*.16+t*3.2)*amp*.4);}
   p.needsUpdate=true;seaMesh.geometry.computeVertexNormals();}
  const seaY=.22+sea.tide*.42;
  if(boat){boat.position.y=seaY+.28-sea.buoyancy*.55+
    Math.sin(elapsed*1.4)*sea.waveHeight*.16;
   boat.rotation.z=Math.sin(elapsed*1.1)*.05*(1+sea.waveHeight);
   boat.rotation.x=Math.cos(elapsed*.9)*.04*(1+sea.waveHeight);
   boat.position.x+=sea.current*dt*.55;if(boat.position.x>122)boat.position.x=94;}
  if(buoyBox){buoyBox.position.y=seaY+.65-sea.buoyancy*1.3+
    Math.sin(elapsed*1.7+2)*sea.waveHeight*.14;
   buoyBox.rotation.set(Math.sin(elapsed)*.16,elapsed*.12,Math.cos(elapsed*.8)*.16);}
  if(foam)foam.material.opacity=.45+Math.sin(elapsed*1.3)*.25;
  if(lighthouseBeam)lighthouseBeam.rotation.y=elapsed*.55;
  if(mist&&sea.evap>0){const p=mist.geometry.attributes.position;
   for(let i=0;i<p.count;i+=5){let y=p.getY(i)+dt*sea.evap*.8;
    if(y>6)y=.4;p.setY(i,y);}p.needsUpdate=true;}
  if(snowPts){const p=snowPts.geometry.attributes.position;
   for(let i=0;i<p.count;i++){let y=p.getY(i)-dt*1.7;
    if(y<0)y=24;p.setY(i,y);p.setX(i,p.getX(i)+Math.sin(elapsed+i)*dt*.35);}
   p.needsUpdate=true;}
  fireflies.forEach((ff,fi)=>{ff.material.opacity=.45+Math.sin(elapsed*2.4+fi)*.4;});
  for(const c of creatures){
   if(c.kind==='school'){const t=elapsed*.32+c.ph;
    for(let i=0;i<c.n;i++){const a=t+i*.055,r=6.5+Math.sin(i*1.7)*2.2;
     dummy.position.set(c.cx+Math.cos(a)*r,-3.4+Math.sin(elapsed*1.3+i)*.8,30+Math.sin(a)*r*.32);
     dummy.rotation.set(0,-a,Math.PI/2);const s=.8+((i*37)%10)/22;
     dummy.scale.set(s,s,s);dummy.updateMatrix();c.m.setMatrixAt(i,dummy.matrix);
     c.m.setColorAt(i,new THREE.Color().setHSL(.52+((i*13)%10)/60,.85,.6));}
    c.m.instanceMatrix.needsUpdate=true;
    if(c.m.instanceColor)c.m.instanceColor.needsUpdate=true;}
   else if(c.kind==='jelly'){c.m.position.set(c.x+Math.sin(elapsed*.4+c.ph)*1.4,
     c.h+Math.sin(elapsed*.8+c.ph)*.7,c.z);
    const pulse=1+Math.sin(elapsed*2.6+c.ph)*.16;c.m.scale.set(pulse,2-pulse,pulse);}
   else if(c.kind==='bird'||c.kind==='monkey'){const t=elapsed*c.sp+c.ph;
    c.m.position.set(c.cx+Math.cos(t)*c.r,c.h+Math.sin(elapsed*1.4+c.ph)*.8,Math.sin(t)*c.r*.8);
    c.m.rotation.y=-t;
    if(c.kind==='bird')c.m.children.forEach((w,i)=>
     w.rotation.z=(i?1:-1)*Math.sin(elapsed*8+c.ph)*.55);}
   else{const t=elapsed*c.sp+c.ph;
    const jump=c.kind==='dolphin'?Math.max(0,Math.sin(elapsed*1.15+c.ph))*2.6:0;
    c.m.position.set(c.cx+Math.cos(t)*c.r,c.h+jump+Math.sin(elapsed*.9+c.ph)*.35,
     30+Math.sin(t)*3.4);
    c.m.rotation.y=-t-Math.PI/2;
    c.m.rotation.z=c.kind==='dolphin'?Math.cos(elapsed*1.15+c.ph)*.55:
     Math.sin(elapsed*1.6+c.ph)*.08;}}
  lodTimer-=dt;
  if(cameraPos&&lodTimer<=0){lodTimer=.5;
   const d=Math.hypot(cameraPos.x,cameraPos.z-205);
   const tier=d<120?'high':'low';
   if(tier!==lodTier){lodTier=tier;hi.visible=tier==='high';}}}
 function stats(){return {built,biome,cc0Placed,creatures:creatures.length,
  sea:{...sea},timeHour,lodTier,disposed,sound:audio?'on':'off',
  lighthouse:'rotating twin beams',
  credits:'Own procedural + Kenney CC0 hero trees; no live data'};}
 function clear(){group.visible=false;if(audio)soundscape(false);}
 function dispose(){group.traverse(o=>{if(o.geometry)o.geometry.dispose();
   const ms=Array.isArray(o.material)?o.material:[o.material];
   ms.forEach(m=>{if(m){if(m.map)m.map.dispose();m.dispose();}});disposed++;});
  scene.remove(group);built=false;}
 return {group,build,tick,stats,clear,dispose,setBiome,setTime,updateSea,soundscape,
  get built(){return built;}};
}
export const ENV_ZONES={
 forest:{pos:[-78,17,252],look:[-78,4,202],label:'🌲 Rainforest'},
 jungle:{pos:[-40,15,250],look:[-40,4,202],label:'🌴 Jungle'},
 desert:{pos:[-2,15,252],look:[-2,3,202],label:'🏜 Desert'},
 snow:{pos:[36,16,252],look:[36,3,202],label:'❄ Snow'},
 mountain:{pos:[72,22,256],look:[72,7,196],label:'⛰ Mountain river lake'},
 beach:{pos:[94,13,258],look:[110,2,224],label:'🏖 Beach + lighthouse'},
 sea:{pos:[108,5,268],look:[108,-2,232],label:'🌊 Sea creatures + tides'}};
