// Detail district A+B+C: procedural facades/vehicles/NPCs + CC0 imports (Kenney, CC0)
// + own weather/broadcast/5G-internet simulation + selective live data, NO token/account:
// OSM tags (© OpenStreetMap contributors, ODbL), GDELT headlines (citation), MET Norway
// weather (CC BY 4.0, credit), USGS quakes (public domain). Every live fetch has
// timeout + simulated fallback. Memory: shared canvas atlases (<=512px), instancing,
// LOD tiers by camera distance, capped particles/packets, dispose on clear.
export function createDetail(THREE,{scene,cc0=null,cc0Library=[],onStatus=()=>{}}={}){
 const group=new THREE.Group();group.name='detail-district';group.position.set(0,0,86);
 group.visible=false;scene.add(group);
 const hi=new THREE.Group(),mid=new THREE.Group(),low=new THREE.Group();
 group.add(hi,mid,low);
 let built=false,disposed=0,cc0Placed=0,cc0Failed=0,lodTier='high',lodTimer=0;
 const movers=[],npcs=[],packets=[],waves=[],flags=[],screens=[],leds=[];
 let weather={kind:'clear',temp:31,wind:8,source:'simulated'},rain=null,splash=null,puddles=[],clouds=[];
 let bolt=null,flash=0,outage=false,speedMbps=842,congestion=.32;
 let headlines=['KL CITY LIFE — fictional channel','Festival lanterns lit tonight','MRT running on time'];
 let live={osm:'not fetched',gdelt:'not fetched',met:'not fetched',usgs:'not fetched'};
 const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 function box(parent,w,h,d,c,x,y,z,r=.8){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,r));
  o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function cyl(parent,rt,rb,h,c,x,y,z,seg=10){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat(c));
  o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;}
 function label(text,x,y,z,scale=1,color='#fff',parent=group){
  const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');
  g.fillStyle='rgba(8,20,32,.75)';g.beginPath();g.roundRect(6,14,500,68,18);g.fill();
  g.fillStyle=color;g.font='bold 32px sans-serif';g.textAlign='center';g.fillText(text,256,60);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
  sp.position.set(x,y,z);sp.scale.set(13*scale,2.4*scale,1);parent.add(sp);return sp;}
 // shared facade atlas variants (512px cap)
 const facadeTex=[];
 function makeFacade(base,glass,sign,signCol){
  const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,256,512);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.06})`;g.fillRect(rnd(256),rnd(512),2,2);}
  for(let f=0;f<9;f++)for(let w=0;w<4;w++){const x=18+w*60,y=26+f*44,lit=Math.random()<.38;
   g.fillStyle='#2a3138';g.fillRect(x-3,y-3,42,32);
   g.fillStyle=lit?'#ffe6a8':glass;g.fillRect(x,y,36,26);
   g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x+3,y+3,12,20);
   g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+17,y,2,26);}
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,438,256,74); // shopfront
  g.fillStyle='#9fd8e8';for(let w=0;w<4;w++)g.fillRect(12+w*62,452,52,52);
  g.fillStyle='rgba(255,255,255,.4)';for(let w=0;w<4;w++)g.fillRect(16+w*62,456,16,44);
  g.fillStyle=signCol;g.fillRect(0,420,256,20);
  g.fillStyle='#fff';g.font='bold 15px sans-serif';g.textAlign='center';g.fillText(sign,128,435);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  facadeTex.push(t);return t;}
 function screenMesh(w,h,draw,x,y,z,ry=0,parent=group){
  const c=document.createElement('canvas');c.width=512;c.height=288;
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
   new THREE.MeshBasicMaterial({map:t}));
  m.position.set(x,y,z);m.rotation.y=ry;parent.add(m);
  const s={c,t,draw,update(){draw(c.getContext('2d'),c.width,c.height);t.needsUpdate=true;}};
  s.update();screens.push(s);return s;}
 // ---------- A: procedural detailed district ----------
 function buildDistrict(){
  // ground, road, sidewalks, markings
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(96,64),mat(0x8fae7a,1));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.06;ground.receiveShadow=true;group.add(ground);
  const roadMat=mat(0x30363e,.95);roadMat.userData.dry=0x30363e;
  const road=new THREE.Mesh(new THREE.PlaneGeometry(92,11),roadMat);
  road.rotation.x=-Math.PI/2;road.position.y=.01;road.receiveShadow=true;group.add(road);
  group.userData.roadMat=roadMat;
  for(const s of[-1,1]){const sw=box(group,92,.18,4.6,0xb8b2a4,0,.09,s*7.8,1);sw.castShadow=false;
   for(let x=-44;x<=44;x+=4)box(low,.08,.02,4.4,0x8f897c,x,.19,s*7.8,1);}
  for(let x=-44;x<=44;x+=4)box(group,2.2,.025,.28,0xf5d76a,x,.035,0,.6);
  for(const s of[-1,1])for(let i=0;i<6;i++)box(group,.5,.025,1.15,0xffffff,s*20,.035,-4.4+i*1.75,.6);
  // buildings both sides, facade atlas + awnings/AC/balconies/roofs (hi tier)
  const signs=[['KOPI HOUSE','#7a4a21'],['NOODLE BAR','#c0392b'],['BOOKS & CO','#2456a6'],
   ['HOTEL SERI','#6c3483'],['KL MART','#1e8449'],['CAFE BULAN','#b9770e'],
   ['GALERI SENI','#117a65'],['PHARMACY +','#148f77'],['BAKERY MANIS','#ca6f1e'],['STUDIO 9','#4d5656']];
  const bases=['#d8cfc0','#c9d4de','#e6d7c3','#b7c9d6','#dcc7b8','#c4d2c8'];
  const acGeo=new THREE.BoxGeometry(.55,.42,.3),acMat=mat(0xd5d8dc,.6,.3);
  const acs=new THREE.InstancedMesh(acGeo,acMat,90);let acN=0;const dummy=new THREE.Object3D();
  let bx=-42,bi=0;
  while(bx<42){for(const side of[-1,1]){
    const w=rnd(7,11),h=rnd(7,15),d=7,z=side*15.5;
    const tex=makeFacade(pick(bases),'#7fb6cc',signs[bi%signs.length][0],signs[bi%signs.length][1]);
    const sideM=new THREE.MeshStandardMaterial({map:tex,roughness:.75});
    const roofM=mat(pick([0x6e4a3a,0x4d5656,0x7a3b2e,0x35586c]),.9);
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
     [sideM,sideM,roofM,roofM,sideM,sideM]);
    b.position.set(bx+w/2,h/2,z);b.castShadow=b.receiveShadow=true;group.add(b);
    // roof parapet + water tank + antenna (hi)
    box(hi,w+.3,.4,d+.3,0x5d6d7e,bx+w/2,h+.2,z,.9);
    cyl(hi,.7,.7,1.1,0x2e86c1,bx+w/2-1.6,h+.95,z,12);
    cyl(hi,.03,.05,2.6,0x333333,bx+w/2+1.8,h+1.6,z,6);
    // awning + balcony rails + AC units on street face
    const faceZ=z-side*(d/2),awn=box(hi,w*.92,.12,1.7,pick([0xc0392b,0x1e8449,0x2456a6,0xb9770e]),
     bx+w/2,2.55,faceZ-side*.85,.85);awn.rotation.x=side*.32;
    for(let f=0;f<Math.min(4,Math.floor(h/3.4));f++){
     box(hi,w*.55,.09,.7,0x95a5a6,bx+w/2,4.4+f*3.4,faceZ-side*.35,.7);
     box(hi,w*.55,.5,.06,0x5d6d7e,bx+w/2,4.72+f*3.4,faceZ-side*.68,.6);
     for(let a=0;a<3&&acN<90;a++){dummy.position.set(bx+1.2+a*(w-2.4)/2,3.6+f*3.4,faceZ-side*.22);
      dummy.rotation.set(0,0,0);dummy.updateMatrix();acs.setMatrixAt(acN++,dummy.matrix);}}
    bi++;}
   bx+=rnd(8.5,12);}
  acs.count=acN;acs.instanceMatrix.needsUpdate=true;hi.add(acs);
  // lamps + traffic lights + planters + benches + bins (instanced/simple)
  const lampPole=new THREE.CylinderGeometry(.06,.09,4.6,7);
  const lamps=new THREE.InstancedMesh(lampPole,mat(0x2c3e50,.6,.4),22);
  const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,10,8),
   new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffd76a,emissiveIntensity:1.6}),22);
  let li=0;for(let x=-42;x<=42;x+=8.4)for(const s of[-1,1]){if(li>=22)break;
   dummy.position.set(x,2.3,s*6.1);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);
   dummy.updateMatrix();lamps.setMatrixAt(li,dummy.matrix);
   dummy.position.set(x,4.7,s*6.1);dummy.updateMatrix();bulbs.setMatrixAt(li,dummy.matrix);li++;}
  lamps.count=bulbs.count=li;group.add(lamps,bulbs);
  for(const sx of[-20,20])for(const s of[-1,1]){
   cyl(group,.07,.09,3.6,0x222222,sx+s*1.2,1.8,s*6.2,7);
   box(group,.42,1.05,.3,0x1b1b1b,sx+s*1.2,3.9,s*6.2,.6);
   [0xff4444,0xffcc33,0x33dd66].forEach((c,i)=>{
    const dot=new THREE.Mesh(new THREE.CircleGeometry(.11,12),
     new THREE.MeshBasicMaterial({color:c}));
    dot.position.set(sx+s*1.2,4.22-i*.32,s*6.2+(s>0?-.17:.17));
    if(s>0)dot.rotation.y=Math.PI;group.add(dot);leds.push(dot.material);});}
  for(let x=-36;x<=36;x+=9)for(const s of[-1,1]){
   box(hi,1.7,.55,.7,0x7a5a3a,x,.45,s*8.6,.9);
   const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.62,1),
    mat(0x2e7d43,.95));bush.position.set(x,1.05,s*8.6);bush.castShadow=true;hi.add(bush);
   box(hi,1.9,.1,.55,0x8a6a45,x+2.6,.62,s*8.6,.9);
   cyl(hi,.26,.22,.65,0x1e8449,x+4.4,.5,s*8.6,10);}
  label('DETAIL DISTRICT — A procedural + B CC0',0,17,-20,1.25,'#ffe9a8');
 }
 // detailed procedural vehicles: wheels, glass, interior, plate, lights
 function makeVehicle(color,kind='car'){
  const v=new THREE.Group();const L=kind==='bus'?7.5:4.3,W=kind==='bus'?2.3:1.9,H=kind==='bus'?2.5:1.45;
  const body=box(v,L,H*.52,W,color,0,H*.48,0,.35);body.material.metalness=.45;
  const cabin=box(v,L*.52,H*.42,W*.88,0x1c2b36,-L*.04,H*.92,0,.15);
  cabin.material=new THREE.MeshStandardMaterial({color:0x9fd4e8,roughness:.12,metalness:.3,
   transparent:true,opacity:.72});
  // interior seats + steering + dash (visible through glass)
  for(const sx of[-L*.16,L*.1])for(const sz of[-W*.22,W*.22])
   box(v,.5,.62,.5,0x4a3b32,sx,H*.72,sz,.95);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.21,.035,8,18),mat(0x222222,.7));
  wheel.position.set(L*.2,H*.88,-W*.22);wheel.rotation.y=Math.PI/2;wheel.rotation.x=.4;v.add(wheel);
  box(v,.35,.22,W*.8,0x2c2c2c,L*.28,H*.82,0,.8);
  const wheels=[];
  for(const sx of[-L*.33,L*.33])for(const sz of[-W/2,W/2]){
   const wg=new THREE.Group();wg.position.set(sx,.36,sz);
   const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.24,18),mat(0x16181a,.95));
   tyre.rotation.x=Math.PI/2;tyre.castShadow=true;wg.add(tyre);
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.26,10),mat(0xc0c6cc,.35,.7));
   hub.rotation.x=Math.PI/2;wg.add(hub);v.add(wg);wheels.push(wg);}
  for(const s of[-1,1]){const hl=box(v,.08,.18,.42,0xfff6c8,L/2+.02,H*.52,s*W*.3,.3);
   hl.material=new THREE.MeshStandardMaterial({color:0xfff6c8,emissive:0xffedb0,emissiveIntensity:1.4});
   const tl=box(v,.08,.18,.42,0xff5544,-L/2-.02,H*.52,s*W*.3,.3);
   tl.material=new THREE.MeshStandardMaterial({color:0xff5544,emissive:0xcc2211,emissiveIntensity:.9});}
  const plate=screenMesh(.72,.2,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);
   g.fillStyle='#111';g.font='bold 92px monospace';g.textAlign='center';
   g.fillText('KL '+Math.floor(rnd(1000,9999)),w/2,h*.78);},-L/2-.07,H*.34,0,-Math.PI/2,v);
  if(kind==='taxi'){box(v,1,.34,.5,0xf2c134,0,H*1.22,0,.5);
   label('TAXI',0,H*1.65,0,.32,'#ffe9a8',v);}
  if(kind==='bus')for(let i=0;i<6;i++)box(v,.8,.7,.04,0xbfe8ff,-L*.38+i*1.05,H*.95,W/2+.02,.2);
  v.userData.wheels=wheels;return v;}
 function buildTraffic(){
  const cols=[0xd9536a,0x2e7fd9,0xf2b134,0x37b06a,0xe8e8e8,0x7d5ba6,0xe4572e,0x2ec4b6];
  for(let i=0;i<9;i++){const kind=i===4?'bus':i===7?'taxi':'car';
   const v=makeVehicle(cols[i%cols.length],kind);const lane=i%2?2.7:-2.7;
   v.position.set(rnd(-44,44),0,lane);if(lane<0)v.rotation.y=Math.PI;
   group.add(v);movers.push({m:v,lane,speed:rnd(5,9)*(lane>0?1:-1),wheels:v.userData.wheels});}
 }
 // detailed procedural NPCs: face, hair, clothes, phone, bag, walk swing
 function makeNPC(){
  const p=new THREE.Group();const skin=pick([0xf3d8c6,0xe8bfa0,0xc98d64,0x8a5a3b]);
  const shirt=pick([0xd9536a,0x2e7fd9,0xf2c134,0x37b06a,0xffffff,0x7d5ba6,0xe4572e]);
  const pants=pick([0x2c3e50,0x5d4037,0x37474f,0x6a1b4d]);
  const hairC=pick([0x1a1210,0x2e1a12,0x4a2c17,0x111111,0x6e4a2f]);
  for(const s of[-1,1]){const leg=box(p,.17,.78,.19,pants,s*.12,.42,0,.9);
   leg.geometry.translate(0,-.3,0);leg.position.y=.78;leg.name='leg'+s;
   box(p,.18,.1,.3,0x222222,s*.12,.05,.05,.8);}
  box(p,.52,.68,.3,shirt,0,1.14,0,.85);
  const arms=[];
  for(const s of[-1,1]){const arm=new THREE.Group();arm.position.set(s*.33,1.42,0);
   const a=box(arm,.14,.62,.15,shirt,0,-.28,0,.85);
   const hand=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),mat(skin,.7));
   hand.position.y=-.62;arm.add(hand);p.add(arm);arms.push(arm);}
  const head=new THREE.Mesh(new THREE.SphereGeometry(.235,18,14),mat(skin,.65));
  head.position.y=1.72;head.scale.set(.92,1.05,.95);head.castShadow=true;p.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.25,18,12,0,Math.PI*2,0,Math.PI*.55),mat(hairC,.9));
  hair.position.set(0,1.76,-.02);p.add(hair);
  if(Math.random()<.55){const back=box(p,.34,.62,.1,hairC,0,1.38,-.2,.95);}
  for(const s of[-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.028,8,8),
    new THREE.MeshBasicMaterial({color:0x181818}));
   eye.position.set(s*.085,1.74,.215);p.add(eye);
   box(p,.09,.018,.01,hairC,s*.085,1.82,.225,.9);}
  box(p,.05,.09,.04,skin,0,1.68,.23,.7);
  const mouth=box(p,.09,.02,.01,0xb56576,0,1.59,.225,.7);
  if(Math.random()<.7){const phone=box(p,.16,.3,.03,0x111418,.34,1.02,.22,.35);
   phone.material=new THREE.MeshStandardMaterial({color:0x111418,emissive:0x9fd8ff,emissiveIntensity:.85});
   arms[1].rotation.x=-.9;}
  if(Math.random()<.5)box(p,.34,.42,.14,pick([0xc0392b,0x2456a6,0xb9770e]),-.42,.95,0,.85);
  p.userData.arms=arms;return p;}
 function buildCrowd(){
  for(let i=0;i<24;i++){const p=makeNPC();const side=i%2?1:-1;
   p.position.set(rnd(-42,42),.18,side*rnd(6.6,9.4));
   p.rotation.y=side>0?Math.PI/2:-Math.PI/2;group.add(p);
   npcs.push({m:p,side,speed:rnd(.7,1.5)*(side>0?1:-1),ph:rnd(9),arms:p.userData.arms});}
 }
 // ---------- B: CC0 imports crowd/props/vehicles ----------
 async function buildCC0(){
  if(!cc0||!cc0Library.length)return;
  const want=[['Character female a',-30,8.8],['Character male b',-24,-8.8],
   ['Character female c',12,8.8],['Character male d',26,-8.8],
   ['Character female e',34,8.8],['Character male a',-8,-8.8],
   ['Sedan',-16,-4.6],['Taxi',18,4.6],['Suv',30,-4.6],['Hatchback sports',-34,4.6],
   ['Bench',-12,9.6],['Bench',16,-9.6],['Table',4,9.6],['Chair',5.2,9.6],
   ['Pottedplant',-4,-9.6],['Cabinettelevision',8,-9.8],['Lamproundfloor',-18,9.6],
   ['Tree detailed',-38,-10],['Tree palm',38,10],['Flower reda',22,9.8]];
  for(const [name,x,z] of want){
   const e=cc0Library.find(v=>v.label===name);if(!e){cc0Failed++;continue;}
   try{const o=await cc0.place(e,group,x,z,rnd(Math.PI*2),
     e.cat==='Vehicles'?.9:e.cat==='Characters'?1:.8,true);
    o.position.y=.18;cc0Placed++;}
   catch(err){cc0Failed++;}}
 }
 // ---------- weather own sim ----------
 function buildWeather(){
  const N=3500,pos=new Float32Array(N*3);
  for(let i=0;i<N;i++)pos.set([rnd(-46,46),rnd(0,26),rnd(-22,22)],i*3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  rain=new THREE.Points(g,new THREE.PointsMaterial({color:0xbfe0f5,size:.14,
   transparent:true,opacity:.75,depthWrite:false}));
  rain.visible=false;group.add(rain);
  const SN=260,spos=new Float32Array(SN*3);
  for(let i=0;i<SN;i++)spos.set([rnd(-44,44),.06,rnd(-5,5)],i*3);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(spos,3));
  splash=new THREE.Points(sg,new THREE.PointsMaterial({color:0xdff2ff,size:.22,
   transparent:true,opacity:.8,depthWrite:false}));
  splash.visible=false;group.add(splash);
  for(let i=0;i<16;i++){const p=new THREE.Mesh(new THREE.CircleGeometry(rnd(.8,2.2),22),
    new THREE.MeshStandardMaterial({color:0x7fb6d9,roughness:.05,metalness:.55,
     transparent:true,opacity:0}));
   p.rotation.x=-Math.PI/2;p.position.set(rnd(-42,42),.045,rnd(-4.6,4.6));
   group.add(p);puddles.push(p);}
  for(let i=0;i<14;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(rnd(3,6),14,10),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.78}));
   c.scale.y=.32;c.position.set(rnd(-52,52),rnd(24,32),rnd(-26,10));
   group.add(c);clouds.push(c);}
  // forecast screen on pole
  cyl(group,.07,.09,3.4,0x2c3e50,-14,1.7,9.8,7);
  screenMesh(3.4,1.9,(g,w,h)=>drawForecast(g,w,h),-14,3.9,9.8,0);
  // flags for wind
  for(let i=0;i<8;i++){const x=-35+i*10;cyl(group,.04,.05,4.8,0x888888,x,2.4,-9.8,6);
   const f=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.85,8,1),
    new THREE.MeshBasicMaterial({color:pick([0xd9536a,0x2e7fd9,0xf2c134,0x37b06a]),side:THREE.DoubleSide}));
   f.position.set(x+.78,4.35,-9.8);group.add(f);flags.push(f);}
 }
 function drawForecast(g,w,h){g.fillStyle='#0d2b45';g.fillRect(0,0,w,h);
  g.fillStyle='#ffe9a8';g.font='bold 44px sans-serif';g.textAlign='left';
  g.fillText('KL WEATHER',28,58);
  g.fillStyle='#fff';g.font='bold 92px sans-serif';
  g.fillText(weather.temp+'°C',28,168);
  g.font='40px sans-serif';g.fillText(weather.kind.toUpperCase()+' · wind '+weather.wind+' km/h',28,228);
  g.font='28px sans-serif';g.fillStyle='#9fd8ff';
  g.fillText(weather.source==='MET Norway'?'Data from MET Norway (CC BY 4.0)':'Simulated forecast',28,268);}
 function setWeather(kind,src='simulated'){
  weather.kind=kind;weather.source=src;
  weather.temp=kind==='storm'?25:kind==='rain'?26:kind==='cloudy'?29:31;
  weather.wind=kind==='storm'?42:kind==='rain'?20:kind==='cloudy'?12:8;
  const wet=kind==='rain'||kind==='storm';
  if(rain)rain.visible=wet;if(splash)splash.visible=wet;
  puddles.forEach(p=>p.material.opacity=wet?.78:0);
  const rm=group.userData.roadMat;
  if(rm){rm.color.setHex(wet?0x1d232b:rm.userData.dry);rm.roughness=wet?.28:.95;rm.metalness=wet?.35:0;}
  clouds.forEach(c=>{c.material.color.setHex(wet?0xaab6c2:0xffffff);
   c.material.opacity=kind==='clear'?.55:.88;});
  screens.forEach(s=>s.update());return weather;}
 function lightning(){
  flash=1;const pts=[];let x=rnd(-30,30),y=30;
  for(let i=0;i<9;i++){pts.push(new THREE.Vector3(x,y,-14));x+=rnd(-2.4,2.4);y-=3.6;}
  const g=new THREE.BufferGeometry().setFromPoints(pts);
  if(bolt){group.remove(bolt);bolt.geometry.dispose();disposed++;}
  bolt=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xfff6b0}));
  group.add(bolt);return 'lightning';}
 // ---------- broadcast TV/radio own sim ----------
 function drawNews(g,w,h){g.fillStyle='#101c4d';g.fillRect(0,0,w,h);
  g.fillStyle='#d9536a';g.fillRect(0,0,w,64);
  g.fillStyle='#fff';g.font='bold 42px sans-serif';g.textAlign='left';
  g.fillText('📺 KL CITY TV — LIVE',24,46);
  g.font='bold 40px sans-serif';
  const lines=headlines.slice(0,3);
  lines.forEach((t,i)=>{const s=t.length>42?t.slice(0,42)+'…':t;g.fillText(s,24,132+i*52);});
  g.fillStyle='#ffe9a8';g.font='28px sans-serif';
  g.fillText('Headlines: GDELT (citation) · fictional channel',24,h-22);}
 function buildBroadcast(){
  // TV studio glass box + desk + anchor + cameras + lights
  const studio=new THREE.Group();studio.position.set(-54,0,0);studio.rotation.y=Math.PI/2;group.add(studio);
  box(studio,13,.3,8,0x34495e,0,.15,0,.8);
  const glass=new THREE.Mesh(new THREE.BoxGeometry(13,5.4,8),
   new THREE.MeshStandardMaterial({color:0x9fd4e8,transparent:true,opacity:.28,roughness:.1,metalness:.3}));
  glass.position.y=3;studio.add(glass);
  box(studio,13.4,.35,8.4,0xd9536a,0,5.9,0,.6);
  label('KL CITY TV STUDIO',0,7.2,0,.85,'#ffd7ec',studio);
  box(studio,4.6,1.05,1.2,0x1c2b4a,0,.85,-1.6,.5);
  const anchor=makeNPC();anchor.position.set(0,.3,-2.6);studio.add(anchor);
  screenMesh(7.5,3.4,(g,w,h)=>drawNews(g,w,h),0,3.4,-3.85,0,studio);
  for(const cx of[-3.4,3.4]){cyl(studio,.05,.07,1.5,0x222222,cx,.75,2.2,6);
   box(studio,.85,.55,.6,0x16181a,cx,1.75,2.2,.5);
   cyl(studio,.16,.2,.5,0x333333,cx,1.75,1.75,10).rotation.x=Math.PI/2;
   const tally=box(studio,.14,.08,.05,0xff2222,cx,2.1,1.95,.4);
   tally.material=new THREE.MeshBasicMaterial({color:0xff2222});leds.push(tally.material);}
  for(const lx of[-4.5,0,4.5]){const pl=new THREE.PointLight(0xfff2d0,9,12,1.8);
   pl.position.set(lx,5,1);studio.add(pl);}
  // LED billboard
  cyl(group,.14,.18,7,0x2c3e50,50,3.5,-9,8);
  box(group,10.4,4.9,.35,0x16181a,50,8.6,-9,.6);
  screenMesh(10,4.5,(g,w,h)=>drawNews(g,w,h),50,8.6,-8.78,0);
  // radio tower + waves + radio studio sign
  const tx=56,tz=14;
  for(let i=0;i<4;i++){const leg=cyl(group,.07,.1,17,0x8a3b2e,
    tx+(i%2?1.1:-1.1),8.5,tz+(i<2?1.1:-1.1),6);
   leg.rotation.z=(i%2?-1:1)*.065;leg.rotation.x=(i<2?1:-1)*.065;}
  for(let y=2;y<17;y+=2.4)box(group,2.3,.14,2.3,0x8a3b2e,tx,y,tz,.7);
  cyl(group,.05,.05,4.5,0xcccccc,tx,19,tz,6);
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),
   new THREE.MeshBasicMaterial({color:0xff3333}));
  beacon.position.set(tx,21.3,tz);group.add(beacon);leds.push(beacon.material);
  label('📻 RADIO KOTA FM (fictional)',tx,14.5,tz,.8,'#ffd7ec');
  for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.05,8,42),
    new THREE.MeshBasicMaterial({color:0xff88bb,transparent:true,opacity:.7}));
   ring.position.set(tx,19.5,tz);ring.rotation.x=Math.PI/2;group.add(ring);
   waves.push({m:ring,ph:i/3,kind:'radio'});}
  // shop TV screens
  for(const x of[-6,8])screenMesh(2.6,1.5,(g,w,h)=>drawNews(g,w,h),x,2.6,10.85,Math.PI);
 }
 // ---------- 5G / internet own sim ----------
 const towers=[];
 function build5G(){
  // macro tower
  const mx=-56,mz=-14;cyl(group,.22,.4,19,0x5d6d7e,mx,9.5,mz,10);
  for(let i=0;i<3;i++){const a=i/3*Math.PI*2;
   box(group,.5,2.1,.28,0xe8ecef,mx+Math.cos(a)*.75,17.6,mz+Math.sin(a)*.75,.5)
    .rotation.y=-a;}
  label('5G MACRO TOWER (sim)',mx,21,mz,.8,'#b8f0ff');
  towers.push({x:mx,z:mz,r:34});
  // small cells on lamp posts + coverage discs
  for(let i=0;i<6;i++){const x=-32+i*13,z=i%2?6.1:-6.1;
   box(group,.42,.8,.3,0xe8ecef,x,4.15,z,.5);
   const disc=new THREE.Mesh(new THREE.CircleGeometry(9,36),
    new THREE.MeshBasicMaterial({color:0x33ccff,transparent:true,opacity:.10,depthWrite:false}));
   disc.rotation.x=-Math.PI/2;disc.position.set(x,.07,z);group.add(disc);
   towers.push({x,z,r:11,disc});}
  const dome=new THREE.Mesh(new THREE.SphereGeometry(30,28,14,0,Math.PI*2,0,Math.PI/2),
   new THREE.MeshBasicMaterial({color:0x33ccff,transparent:true,opacity:.05,
    side:THREE.DoubleSide,depthWrite:false}));
  dome.position.set(mx,0,mz);group.add(dome);group.userData.dome=dome;
  // data centre racks + LEDs
  const dc=new THREE.Group();dc.position.set(54,0,0);dc.rotation.y=-Math.PI/2;group.add(dc);
  box(dc,12,4.6,7,0x22303e,0,2.3,0,.7);
  label('DATA CENTRE',0,5.8,0,.8,'#b8f0ff',dc);
  for(let r=0;r<6;r++){box(dc,1.3,3.4,.8,0x11181f,-4.6+r*1.85,1.9,-3.7,.5);
   for(let l=0;l<8;l++){const led=new THREE.Mesh(new THREE.PlaneGeometry(.12,.07),
     new THREE.MeshBasicMaterial({color:pick([0x33ff88,0x33ccff,0xffcc33])}));
    led.position.set(-4.9+r*1.85+(l%3)*.3,.7+Math.floor(l/3)*.9,-4.12);
    led.rotation.y=Math.PI;dc.add(led);leds.push(led.material);}}
  // fibre lines tower -> data centre (glowing, under road edge)
  const fibrePts=[new THREE.Vector3(mx,.25,mz),new THREE.Vector3(-20,.25,10),
   new THREE.Vector3(0,.25,9.6),new THREE.Vector3(20,.25,10),new THREE.Vector3(54,.25,0)];
  const fibre=new THREE.Line(new THREE.BufferGeometry().setFromPoints(fibrePts),
   new THREE.LineBasicMaterial({color:0x33ffcc}));
  group.add(fibre);
  // packet flow points along phone->tower->fibre->DC path
  const path=new THREE.CatmullRomCurve3([new THREE.Vector3(-8,1.4,8.6),
   new THREE.Vector3(-24,7,12),new THREE.Vector3(mx,17.6,mz),
   new THREE.Vector3(-20,.6,10),new THREE.Vector3(0,.6,9.6),
   new THREE.Vector3(20,.6,10),new THREE.Vector3(54,2.4,0)]);
  group.userData.path=path;
  for(let i=0;i<42;i++){const p=new THREE.Mesh(new THREE.SphereGeometry(.14,8,8),
    new THREE.MeshBasicMaterial({color:i%3?0x33ffcc:0xffcc33}));
   group.add(p);packets.push({m:p,t:i/42});}
  // speed-test screen
  cyl(group,.07,.09,3.4,0x2c3e50,14,1.7,-9.8,7);
  screenMesh(3.6,2,(g,w,h)=>{g.fillStyle='#081c2c';g.fillRect(0,0,w,h);
   g.fillStyle='#33ffcc';g.font='bold 40px sans-serif';g.textAlign='left';
   g.fillText('5G SPEED TEST (sim)',24,54);
   g.fillStyle='#fff';g.font='bold 96px sans-serif';
   g.fillText(Math.round(speedMbps)+' Mbps',24,162);
   g.font='36px sans-serif';g.fillStyle=outage?'#ff7766':'#9fd8ff';
   g.fillText(outage?'OUTAGE — rerouting…':'ping 9ms · congestion '+Math.round(congestion*100)+'%',24,226);
   g.font='26px sans-serif';g.fillText('Own simulation, no live carrier data',24,264);},
   14,4,-9.8,0);
 }
 function setOutage(on){outage=!!on;speedMbps=outage?42:rnd(700,980);
  congestion=outage?.92:rnd(.2,.45);
  if(group.userData.dome)group.userData.dome.material.color.setHex(outage?0xff5544:0x33ccff);
  screens.forEach(s=>s.update());
  return outage?'5G outage simulated — packets reroute, speed drops':'5G restored';}
 // ---------- C: selective live data, no token ----------
 async function fetchJSON(url,ms=6500){
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),ms);
  try{const r=await fetch(url,{signal:ctl.signal});
   if(!r.ok)throw new Error('HTTP '+r.status);return await r.json();}
  finally{clearTimeout(to);}}
 async function fetchLive(){
  const jobs=[];
  jobs.push((async()=>{ // MET Norway, CC BY 4.0, no key/token
   const j=await fetchJSON('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=3.139&lon=101.687');
   const now=j.properties.timeseries[0],d=now.data.instant.details;
   const sym=(now.data.next_1_hours||now.data.next_6_hours||{}).summary?.symbol_code||'';
   const kind=/thunder/.test(sym)?'storm':/rain|drizzle/.test(sym)?'rain':/cloud/.test(sym)?'cloudy':'clear';
   setWeather(kind,'MET Norway');weather.temp=Math.round(d.air_temperature);
   weather.wind=Math.round((d.wind_speed||2)*3.6);screens.forEach(s=>s.update());
   live.met='live '+weather.temp+'°C '+kind+' (Data from MET Norway, CC BY 4.0)';})()
   .catch(e=>{live.met='fallback simulated ('+e.message+')';}));
  jobs.push((async()=>{ // GDELT headlines, free commercial with citation, no key
   const q=encodeURIComponent('Malaysia Kuala Lumpur');
   const j=await fetchJSON('https://api.gdeltproject.org/api/v2/doc/doc?query='+q+
    '&mode=artlist&maxrecords=6&format=json&sort=datedesc');
   const arts=(j.articles||[]).map(a=>a.title).filter(Boolean);
   if(arts.length){headlines=arts.slice(0,5);screens.forEach(s=>s.update());}
   live.gdelt=arts.length?'live '+arts.length+' headlines (GDELT citation)':'fallback fictional headlines';})()
   .catch(e=>{live.gdelt='fallback fictional headlines ('+e.message+')';}));
  jobs.push((async()=>{ // USGS public domain, no key
   const j=await fetchJSON('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson');
   const f=j.features[0];live.usgs=f?('live M'+f.properties.mag.toFixed(1)+' '+f.properties.place+' (USGS public domain)'):'live, none M4.5+ today';})()
   .catch(e=>{live.usgs='fallback ('+e.message+')';}));
  jobs.push((async()=>{ // OSM building tags via Overpass, ODbL, no token
   const q='[out:json][timeout:8];(way["building"](3.147,101.708,3.160,101.720););out tags 250;';
   const j=await fetchJSON('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(q),9000);
   const els=j.elements||[];let levels=0,colour=0,roof=0;
   for(const e of els){const t=e.tags||{};
    if(t['building:levels'])levels++;if(t['building:colour'])colour++;
    if(t['roof:shape']||t['roof:colour'])roof++;}
   live.osm='live '+els.length+' KL buildings, levels '+levels+', colour '+colour+
    ', roof '+roof+' (© OpenStreetMap contributors, ODbL)';})()
   .catch(e=>{live.osm='fallback local OSM extract ('+e.message+')';}));
  await Promise.allSettled(jobs);
  onStatus('🌐 Live data (no token): '+live.met+' · '+live.gdelt+' · '+live.osm+' · '+live.usgs);
  return {...live,headlines:[...headlines],weather:{...weather}};}
 // ---------- build / tick / stats ----------
 async function build(){
  if(built){group.visible=true;return stats();}
  built=true;group.visible=true;
  scene.fog=new THREE.Fog(0xcfe8f5,170,520);scene.background=new THREE.Color(0x9fd3ee);
  buildDistrict();buildTraffic();buildCrowd();buildWeather();buildBroadcast();build5G();
  setWeather('clear');
  await buildCC0();
  onStatus('🏙 Detail district ready: procedural facades/vehicles/NPCs + '+cc0Placed+
   ' CC0 imports, weather/broadcast/5G sim. Live data button = no token.');
  return stats();}
 function tick(elapsed,dt,cameraPos){
  if(!group.visible)return;
  for(const v of movers){v.m.position.x+=v.speed*dt;
   if(v.m.position.x>48)v.m.position.x=-48;if(v.m.position.x<-48)v.m.position.x=48;
   v.wheels.forEach(w=>w.rotation.z-=v.speed*dt/.36);}
  for(const n of npcs){n.m.position.x+=n.speed*dt;
   if(n.m.position.x>45)n.m.position.x=-45;if(n.m.position.x<-45)n.m.position.x=45;
   const sw=Math.sin(elapsed*6+n.ph)*.5;
   n.arms[0].rotation.x=sw;if(n.arms[1].rotation.x>-.5)n.arms[1].rotation.x=-sw;
   n.m.position.y=.18+Math.abs(Math.sin(elapsed*6+n.ph))*.045;
   const legs=n.m.children.filter(c=>c.name.startsWith('leg'));
   if(legs[0])legs[0].rotation.x=sw*.7;if(legs[1])legs[1].rotation.x=-sw*.7;}
  if(rain&&rain.visible){const p=rain.geometry.attributes.position;
   const fall=(weather.kind==='storm'?34:24)*dt,drift=weather.wind*.06*dt;
   for(let i=0;i<p.count;i++){let y=p.getY(i)-fall,x=p.getX(i)+drift;
    if(y<0){y=26;x=rnd(-46,46);}p.setY(i,y);p.setX(i,x>48?-46:x);}
   p.needsUpdate=true;
   if(splash){const sp=splash.geometry.attributes.position;
    for(let i=0;i<sp.count;i+=7)sp.setXYZ(i,rnd(-44,44),.06,rnd(-5,5));
    sp.needsUpdate=true;}}
  clouds.forEach((c,i)=>{c.position.x+=dt*(0.4+weather.wind*.05);
   if(c.position.x>58)c.position.x=-58;});
  flags.forEach((f,i)=>{f.rotation.y=Math.sin(elapsed*3+i)*(.12+weather.wind*.012);
   f.scale.x=1+Math.sin(elapsed*7+i*2)*weather.wind*.004;});
  if(flash>0){flash=Math.max(0,flash-dt*2.4);
   if(bolt)bolt.material.color.setScalar(.4+flash);
   scene.background.setRGB(.62+flash*.38,.83+flash*.17,.93+flash*.07);}
  waves.forEach(w=>{const t=(elapsed*.28+w.ph)%1;
   w.m.scale.setScalar(1+t*13);w.m.material.opacity=.75*(1-t);});
  const path=group.userData.path;
  if(path)packets.forEach(p=>{p.t=(p.t+dt*(outage?.035:.09))%1;
   p.m.position.copy(path.getPointAt(p.t));
   p.m.material.color.setHex(outage?0xff7766:(p.t>.5?0x33ffcc:0xffcc33));});
  if((elapsed*2|0)!==((elapsed-dt)*2|0))leds.forEach((m,i)=>{
   if(m.color)m.color.offsetHSL(0,0,Math.sin(elapsed*6+i)*.001);});
  // LOD tiers by camera distance (memory/perf)
  lodTimer-=dt;
  if(cameraPos&&lodTimer<=0){lodTimer=.5;
   const d=Math.hypot(cameraPos.x,cameraPos.z-86);
   const tier=d<70?'high':d<150?'medium':'low';
   if(tier!==lodTier){lodTier=tier;
    hi.visible=tier==='high';mid.visible=tier!=='low';low.visible=true;}}
 }
 function stats(){return {built,cc0Placed,cc0Failed,npcs:npcs.length,vehicles:movers.length,
  towers:towers.length,packets:packets.length,weather:{...weather},outage,
  speedMbps:Math.round(speedMbps),lodTier,facadeAtlases:facadeTex.length,
  screens:screens.length,live:{...live},headlines:[...headlines],disposed,
  credits:'OSM © OpenStreetMap contributors ODbL · GDELT citation · MET Norway CC BY 4.0 · USGS public domain · Kenney CC0'};}
 function clear(){group.visible=false;}
 function dispose(){group.traverse(o=>{if(o.geometry)o.geometry.dispose();
   const ms=Array.isArray(o.material)?o.material:[o.material];
   ms.forEach(m=>{if(m){if(m.map)m.map.dispose();m.dispose();}});disposed++;});
  scene.remove(group);built=false;}
 return {group,build,tick,stats,clear,dispose,setWeather,lightning,setOutage,fetchLive,
  get built(){return built;}};
}
export const DETAIL_ZONES={district:{pos:[-62,11,88],look:[24,3,84],label:'Detail district A+B+C'},
 broadcast:{pos:[-42,8,114],look:[-54,4,86],label:'TV studio + billboard'},
 fiveg:{pos:[34,11,120],look:[52,5,88],label:'5G towers + data centre'}};
