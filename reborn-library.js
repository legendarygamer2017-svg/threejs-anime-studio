// REBORN (SSS-Rank Regression) cast presets, props and zones.
// Cast = CC0 authored VRoid models direct (no overlay body/cloth). Costume = hair/outfit
// recolour + attached props only. Props are detailed PBR builds (canvas textures, emissive
// runes, physical glass/gold) — reusable for Ep1 pilot later. No shooting/recording here.
export const REBORN_CAST={
 kael:{label:'Kael Arden — F-rank porter → SSS',char:'hair-male',hair:0x2a2a33,outfit:'black',
  weapon:'sword',pose:'fight',prop:'blackKey',cloth:[0x23252d,0x1b1d23],note:'Black hair, black coat, black key + sword'},
 lilith:{label:'Lilith Vale — future Demon Queen',char:'darkness',hair:0x3a2a5c,outfit:'violet',
  weapon:'fan',pose:'cast',prop:'phoenix',cloth:[0x6a4a8a,0x3a2a5c],note:'Raven-violet hair, violet battle dress, phoenix'},
 serena:{label:'Serena Cross — saintess (betrayer)',char:'shino',hair:0xe8c87a,outfit:'gold',
  weapon:'wand',pose:'wave',prop:'crystal',cloth:[0xf0e0b8,0xe8d8a8],note:'Blonde saintess, white/gold, ranking crystal'},
 dorian:{label:'Dorian Cross — silver knight',char:'fumiriya',hair:0xe8e8f0,outfit:'teal',
  weapon:'sword',pose:'fight',prop:'sword',cloth:[0xb8c4d0,0x8a97a5],note:'Silver hair, pale armour tones, sword'},
};
export const REBORN_ZONES=[
 {id:'dungeon',label:'🕳 Dungeon boss gate',x:-95,z:128},
 {id:'bedroom',label:'🛏 Kael bedroom / city',x:95,z:-70},
 {id:'academy',label:'🏫 Academy gates',x:-60,z:-95},
 {id:'harbour',label:'⚓ Harbour gate portal',x:60,z:196},
 {id:'ranking',label:'💎 Ranking hall crystal',x:24,z:-24},
 {id:'subway',label:'🚇 Subway platform',x:-40,z:-176},
 {id:'lighthouse',label:'🗼 Lighthouse hidden gate',x:210,z:196},
];
function canvasTex(THREE,draw,w=512,h=512,repeat=1){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 draw(cv.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;
 t.repeat.set(repeat,repeat);t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t;}
export function createReborn(THREE,scene,onStatus=()=>{}){
 const group=new THREE.Group();group.name='reborn-props';group.visible=false;scene.add(group);
 const gold=new THREE.MeshPhysicalMaterial({color:0xd8a83a,metalness:1,roughness:0.28,envMapIntensity:1.4});
 const blackMetal=new THREE.MeshPhysicalMaterial({color:0x14161c,metalness:0.9,roughness:0.34,envMapIntensity:1.1});
 const steel=new THREE.MeshPhysicalMaterial({color:0xb8c2cc,metalness:1,roughness:0.22,envMapIntensity:1.3});
 const glowGold=new THREE.MeshStandardMaterial({color:0xffc95e,emissive:0xff9a1e,emissiveIntensity:2.2,roughness:0.4});
 const glowViolet=new THREE.MeshStandardMaterial({color:0xb78aff,emissive:0x7a3aff,emissiveIntensity:2.0,roughness:0.4});
 const stoneTex=canvasTex(THREE,(g,w,h)=>{g.fillStyle='#6d7278';g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(${40+Math.random()*70},${45+Math.random()*70},${50+Math.random()*70},.35)`;
   g.fillRect(Math.random()*w,Math.random()*h,2,2);}
  g.strokeStyle='rgba(30,32,36,.8)';g.lineWidth=5;
  for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*w/4,0);g.lineTo(i*w/4,h);g.stroke();
   g.beginPath();g.moveTo(0,i*h/4);g.lineTo(w,i*h/4);g.stroke();}},512,512,3);
 const stone=new THREE.MeshStandardMaterial({map:stoneTex,bumpMap:stoneTex,bumpScale:0.6,roughness:0.92});
 const eggTex=canvasTex(THREE,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,'#ffe9a8');gr.addColorStop(0.55,'#e8a83a');gr.addColorStop(1,'#9a5a14');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){g.fillStyle=i%3?'rgba(255,240,190,.75)':'rgba(150,80,20,.55)';
   g.beginPath();g.arc(Math.random()*w,Math.random()*h,2+Math.random()*7,0,6.29);g.fill();}
  g.strokeStyle='rgba(120,60,10,.65)';g.lineWidth=3;
  for(let i=0;i<7;i++){g.beginPath();g.moveTo(0,h*i/6);
   g.bezierCurveTo(w*0.3,h*i/6+26,w*0.7,h*i/6-26,w,h*i/6);g.stroke();}});
 const mesh=(geo,mat,x=0,y=0,z=0,parent=group)=>{const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const props={};
 // black key with gold runes + pendant ring
 props.blackKey=(()=>{const g=new THREE.Group();
  const bow=mesh(new THREE.TorusGeometry(0.16,0.035,14,36),blackMetal,0,0.52,0,g);
  mesh(new THREE.TorusGeometry(0.10,0.016,10,28),glowGold,0,0.52,0,g);
  mesh(new THREE.CylinderGeometry(0.032,0.032,0.62,14),blackMetal,0,0.08,0,g);
  mesh(new THREE.BoxGeometry(0.16,0.05,0.045),blackMetal,0.09,-0.14,0,g);
  mesh(new THREE.BoxGeometry(0.12,0.05,0.045),blackMetal,0.07,-0.26,0,g);
  for(let i=0;i<4;i++)mesh(new THREE.TorusGeometry(0.042,0.009,8,20),glowGold,0,0.28-i*0.15,0,g)
   .rotation.x=Math.PI/2;
  const gem=mesh(new THREE.OctahedronGeometry(0.055),glowViolet,0,0.52,0.02,g);gem.scale.z=0.5;
  g.position.set(1.15,1.05,0.65);g.rotation.z=0.35;group.add(g);return g;})();
 // system window: dark glass, gold frame, canvas text (blank-gold variant = same, text in edit)
 props.systemWindow=(()=>{const g=new THREE.Group();
  const tex=canvasTex(THREE,(c,w,h)=>{c.fillStyle='rgba(8,18,38,0.96)';c.fillRect(0,0,w,h);
   const gr=c.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(80,140,255,.28)');
   gr.addColorStop(1,'rgba(255,190,70,.16)');c.fillStyle=gr;c.fillRect(0,0,w,h);
   c.strokeStyle='#e8b84a';c.lineWidth=10;c.strokeRect(14,14,w-28,h-28);
   c.fillStyle='#ffd97a';c.textAlign='center';c.font='bold 64px system-ui';
   c.fillText('SYSTEM',w/2,110);c.font='bold 44px system-ui';c.fillStyle='#ffffff';
   c.fillText('SSS-RANK REGRESSION',w/2,190);c.font='40px system-ui';c.fillStyle='#bcd6ff';
   c.fillText('Black Key awakened',w/2,262);c.fillText('7 days to prepare',w/2,322);
   c.fillStyle='#ffd97a';c.font='bold 38px system-ui';c.fillText('[ ACCEPT ]',w/2,402);},768,448);
  const panel=mesh(new THREE.BoxGeometry(1.55,0.92,0.035),
   new THREE.MeshPhysicalMaterial({map:tex,roughness:0.16,metalness:0.1,envMapIntensity:1.2,
    emissive:0x224488,emissiveIntensity:0.35,emissiveMap:tex}),0,0,0,g);
  const fr=0.045;
  mesh(new THREE.BoxGeometry(1.62,fr,0.05),gold,0,0.48,0,g);
  mesh(new THREE.BoxGeometry(1.62,fr,0.05),gold,0,-0.48,0,g);
  mesh(new THREE.BoxGeometry(fr,0.99,0.05),gold,-0.80,0,0,g);
  mesh(new THREE.BoxGeometry(fr,0.99,0.05),gold,0.80,0,0,g);
  const light=new THREE.PointLight(0xffc95e,2.0,5,1.8);light.position.set(0,0,0.5);g.add(light);
  g.position.set(-1.25,1.65,0.55);g.rotation.y=0.28;group.add(g);return g;})();
 // awakened sword: shaped blade, fuller, gold lines, wrapped grip, gem pommel
 props.sword=(()=>{const g=new THREE.Group();
  const shape=new THREE.Shape();shape.moveTo(-0.055,0);shape.lineTo(0.055,0);
  shape.lineTo(0.038,1.05);shape.lineTo(0,1.28);shape.lineTo(-0.038,1.05);shape.closePath();
  const blade=mesh(new THREE.ExtrudeGeometry(shape,{depth:0.016,bevelEnabled:true,bevelSize:0.006,bevelThickness:0.006}),
   blackMetal,0,0.18,-0.008,g);
  mesh(new THREE.BoxGeometry(0.012,1.0,0.004),glowGold,0,0.68,0.016,g);
  mesh(new THREE.BoxGeometry(0.34,0.045,0.07),gold,0,0.16,0,g);
  mesh(new THREE.CylinderGeometry(0.032,0.036,0.30,14),
   new THREE.MeshStandardMaterial({color:0x2a1c12,roughness:0.85}),0,0,0,g);
  for(let i=0;i<6;i++)mesh(new THREE.TorusGeometry(0.037,0.007,8,18),gold,0,-0.12+i*0.05,0,g)
   .rotation.x=Math.PI/2;
  mesh(new THREE.OctahedronGeometry(0.05),glowViolet,0,-0.21,0,g);
  g.position.set(1.55,0.25,0.35);g.rotation.z=-0.5;group.add(g);return g;})();
 // ranking crystal on pedestal, crack lines, inner core
 props.crystal=(()=>{const g=new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.34,0.46,0.85,8),stone,0,0.42,0,g);
  mesh(new THREE.TorusGeometry(0.36,0.035,10,28),gold,0,0.88,0,g).rotation.x=Math.PI/2;
  const cry=mesh(new THREE.OctahedronGeometry(0.42,0),
   new THREE.MeshPhysicalMaterial({color:0x9fd8ff,metalness:0,roughness:0.05,transparent:true,
    opacity:0.72,envMapIntensity:2.0,emissive:0x2266cc,emissiveIntensity:0.55}),0,1.55,0,g);
  cry.scale.set(0.72,1.55,0.72);
  mesh(new THREE.OctahedronGeometry(0.16,0),glowGold,0,1.55,0,g).scale.set(0.7,1.6,0.7);
  const crackMat=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.85});
  const pts=[];for(let i=0;i<7;i++){const a=i/7*6.28;
   pts.push(new THREE.Vector3(0,1.55,0),new THREE.Vector3(Math.sin(a)*0.26,1.55+(i%3-1)*0.34,Math.cos(a)*0.26));}
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),crackMat));
  const light=new THREE.PointLight(0x66bbff,2.0,6,1.8);light.position.y=1.6;g.add(light);
  g.position.set(-1.7,0,-0.5);group.add(g);return g;})();
 // golden egg + baby phoenix (layered feather cones, emissive tips, tail ribbons)
 props.egg=(()=>{const g=new THREE.Group();
  const egg=mesh(new THREE.SphereGeometry(0.34,36,28),
   new THREE.MeshPhysicalMaterial({map:eggTex,bumpMap:eggTex,bumpScale:0.25,roughness:0.32,
    metalness:0.55,envMapIntensity:1.3,emissive:0xcc7711,emissiveIntensity:0.18}),0,0.46,0,g);
  egg.scale.set(0.86,1.18,0.86);
  mesh(new THREE.TorusGeometry(0.34,0.05,10,30),stone,0,0.10,0,g).rotation.x=Math.PI/2;
  const light=new THREE.PointLight(0xffaa33,2.0,4.5,1.8);light.position.y=0.7;g.add(light);
  g.position.set(0.85,0,-1.15);group.add(g);return g;})();
 props.phoenix=(()=>{const g=new THREE.Group();
  const feather=(color,em)=>new THREE.MeshStandardMaterial({color,emissive:em,emissiveIntensity:0.55,
   roughness:0.6,side:THREE.DoubleSide});
  const body=mesh(new THREE.SphereGeometry(0.20,24,18),feather(0xe86a1e,0xaa3300),0,0.62,0,g);
  body.scale.set(0.85,1.15,1.35);
  mesh(new THREE.SphereGeometry(0.13,22,16),feather(0xf28a2a,0xbb4400),0,0.92,0.20,g);
  const beak=mesh(new THREE.ConeGeometry(0.045,0.18,12),gold,0,0.90,0.38,g);beak.rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){const crest=mesh(new THREE.ConeGeometry(0.028,0.30,8),
    feather(0xffc93a,0xcc7700),0,1.10,0.16-i*0.035,g);crest.rotation.x=-0.5-i*0.16;}
  for(const sd of[-1,1])for(let i=0;i<7;i++){
   const f=mesh(new THREE.ConeGeometry(0.055,0.62-i*0.045,8),
    feather(i%2?0xf28a2a:0xffc93a,0xaa4400),sd*(0.20+i*0.075),0.78+i*0.035,-0.05-i*0.02,g);
   f.rotation.z=sd*(1.15-i*0.09);f.scale.z=0.35;}
  for(let i=0;i<6;i++){const t=mesh(new THREE.ConeGeometry(0.04,0.95,8),
    feather(i%2?0xe84a1e:0xffaa22,0x992200),(i-2.5)*0.055,0.42,-0.52,g);
   t.rotation.x=2.25;t.rotation.z=(i-2.5)*0.10;t.scale.z=0.3;}
  const light=new THREE.PointLight(0xff8822,2.0,5,1.8);light.position.y=0.8;g.add(light);
  g.position.set(-0.95,0.15,-1.25);g.rotation.y=0.5;group.add(g);return g;})();
 // boss core + sealing stone door (zone set pieces, scaled up when placed in world)
 props.bossCore=(()=>{const g=new THREE.Group();
  const core=mesh(new THREE.IcosahedronGeometry(0.5,1),
   new THREE.MeshPhysicalMaterial({color:0x331133,roughness:0.25,metalness:0.4,
    emissive:0x8811aa,emissiveIntensity:0.8,envMapIntensity:1.4}),0,0.85,0,g);
  for(let i=0;i<9;i++){const a=i/9*6.28;
   const spike=mesh(new THREE.ConeGeometry(0.09,0.62,8),blackMetal,
    Math.sin(a)*0.52,0.85+Math.cos(a*2)*0.22,Math.cos(a)*0.52,g);
   spike.rotation.set(Math.cos(a)*1.2,0,-Math.sin(a)*1.2);}
  mesh(new THREE.OctahedronGeometry(0.17,0),glowViolet,0,0.85,0.42,g);
  const light=new THREE.PointLight(0xaa33ff,2.0,7,1.8);light.position.y=1;g.add(light);
  g.position.set(2.1,0,-1.1);group.add(g);return g;})();
 function stoneDoor(x,z,rotY=0,scale=1){const g=new THREE.Group();
  mesh(new THREE.BoxGeometry(7,9,0.8),stone,0,4.5,0,g);
  mesh(new THREE.BoxGeometry(7.8,0.9,1.1),stone,0,9.3,0,g);
  mesh(new THREE.BoxGeometry(0.9,9.6,1.1),stone,-3.8,4.8,0,g);
  mesh(new THREE.BoxGeometry(0.9,9.6,1.1),stone,3.8,4.8,0,g);
  const seal=mesh(new THREE.TorusGeometry(1.5,0.09,12,44),glowGold,0,5.2,0.5,g);
  mesh(new THREE.OctahedronGeometry(0.34,0),glowViolet,0,5.2,0.55,g);
  for(let i=0;i<8;i++){const a=i/8*6.28;
   mesh(new THREE.BoxGeometry(0.16,0.5,0.06),glowGold,Math.sin(a)*1.5,5.2+Math.cos(a)*1.5,0.52,g)
    .rotation.z=-a;}
  g.position.set(x,0,z);g.rotation.y=rotY;g.scale.setScalar(scale);group.add(g);return g;}
 function portal(x,z,rotY=0,scale=1,color=0x7a3aff){const g=new THREE.Group();
  const ring=mesh(new THREE.TorusGeometry(3.2,0.16,14,56),
   new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.8,roughness:0.35}),0,3.4,0,g);
  const disc=mesh(new THREE.CircleGeometry(3.05,44),
   new THREE.MeshPhysicalMaterial({color:0x221144,transparent:true,opacity:0.55,roughness:0.08,
    metalness:0.2,envMapIntensity:1.8,emissive:color,emissiveIntensity:0.35,side:THREE.DoubleSide}),0,3.4,0,g);
  for(let i=0;i<12;i++){const a=i/12*6.28;
   mesh(new THREE.OctahedronGeometry(0.16,0),glowGold,Math.sin(a)*3.2,3.4+Math.cos(a)*3.2,0.12,g);}
  const light=new THREE.PointLight(color,26,22,1.7);light.position.y=3.4;g.add(light);
  g.position.set(x,0,z);g.rotation.y=rotY;g.scale.setScalar(scale);group.add(g);return g;}
 function lighthouse(x,z){const g=new THREE.Group();
  const stripeTex=canvasTex(THREE,(c,w,h)=>{for(let i=0;i<6;i++){
   c.fillStyle=i%2?'#e8e2d4':'#c23a2e';c.fillRect(0,i*h/6,w,h/6);}
   for(let i=0;i<5000;i++){c.fillStyle='rgba(60,50,40,.18)';
    c.fillRect(Math.random()*w,Math.random()*h,2,2);}},256,512,2);
  mesh(new THREE.CylinderGeometry(2.0,2.9,17,22),
   new THREE.MeshStandardMaterial({map:stripeTex,bumpMap:stripeTex,bumpScale:0.3,roughness:0.8}),0,8.5,0,g);
  mesh(new THREE.CylinderGeometry(2.5,2.5,0.7,22),stone,0,17.3,0,g);
  mesh(new THREE.CylinderGeometry(1.45,1.45,2.0,18),
   new THREE.MeshPhysicalMaterial({color:0xfff2bb,emissive:0xffcc55,emissiveIntensity:1.6,
    roughness:0.15,envMapIntensity:1.6}),0,18.6,0,g);
  mesh(new THREE.ConeGeometry(2.1,2.2,22),blackMetal,0,20.7,0,g);
  const beam=mesh(new THREE.ConeGeometry(4.5,34,22,1,true),
   new THREE.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:0.13,
    blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),-17,18.6,0,g);
  beam.rotation.z=Math.PI/2-0.06;beam.castShadow=false;
  const light=new THREE.PointLight(0xffd977,2.0,55,1.6);light.position.y=18.6;g.add(light);
  g.position.set(x,0,z);group.add(g);return g;}
 function subwayArch(x,z){const g=new THREE.Group();
  mesh(new THREE.BoxGeometry(26,1.2,9),stone,0,7.2,0,g);
  mesh(new THREE.BoxGeometry(1.4,7.2,9),stone,-12.5,3.6,0,g);
  mesh(new THREE.BoxGeometry(1.4,7.2,9),stone,12.5,3.6,0,g);
  mesh(new THREE.BoxGeometry(26,0.5,3.2),
   new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:0.85}),0,0.55,4.6,g);
  for(let i=-5;i<=5;i++)mesh(new THREE.BoxGeometry(0.18,0.5,0.18),glowGold,i*2.3,6.4,4.2,g);
  const signTex=canvasTex(THREE,(c,w,h)=>{c.fillStyle='#10243e';c.fillRect(0,0,w,h);
   c.fillStyle='#ffffff';c.textAlign='center';c.font='bold 74px system-ui';
   c.fillText('SUBWAY  ·  GATE LINE',w/2,104);},1024,144);
  mesh(new THREE.BoxGeometry(11,1.55,0.18),
   new THREE.MeshStandardMaterial({map:signTex,emissive:0xffffff,emissiveMap:signTex,
    emissiveIntensity:0.55,roughness:0.4}),0,5.6,4.65,g);
  g.position.set(x,0,z);group.add(g);return g;}
 let zonesBuilt=false;
 function buildZones(){group.visible=true;if(zonesBuilt)return;zonesBuilt=true;
  stoneDoor(-95,140,Math.PI,1.6);                 // dungeon boss gate
  portal(60,196,0,1.7,0x7a3aff);                  // harbour gate portal
  portal(210,182,0.4,1.2,0xff9a1e);               // lighthouse hidden gate
  lighthouse(222,202);
  subwayArch(-40,-186);
  const rank=props.crystal.clone();rank.position.set(24,0,-24);rank.scale.setScalar(3.2);group.add(rank);
  const core=props.bossCore.clone();core.position.set(-95,2.5,128);core.scale.setScalar(3.4);group.add(core);
  onStatus('🎬 REBORN zones ready: dungeon, bedroom/city, academy, harbour, ranking, subway, lighthouse.');}
 function showProp(name){group.visible=true;for(const k in props)props[k].visible=(k===name||name==='all');
  if(name!=='all'&&props[name])onStatus('🎬 Prop: '+name);}
 return{group,props,stoneDoor,portal,lighthouse,subwayArch,buildZones,showProp,
  tick:t=>{props.blackKey.rotation.y=Math.sin(t*1.4)*0.35;
   props.systemWindow.position.y=1.65+Math.sin(t*1.1)*0.045;
   props.crystal.rotation.y=t*0.35;props.egg.rotation.y=t*0.5;
   props.phoenix.position.y=0.15+Math.sin(t*2.0)*0.07;
   props.bossCore.rotation.y=t*0.45;props.sword.rotation.y=Math.sin(t*0.9)*0.2;}};
}
