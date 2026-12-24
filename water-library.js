// Water world for the huge open world: terrain ring + mountains, river,
// lake, pond (true planar reflection), fountain, waterfall, sea, beach,
// harbour pier. Animated flow, ripples, foam, mist, koi. No external assets:
// procedural canvas textures + HDRI environment reflections.
import {Reflector} from 'three/addons/objects/Reflector.js';

export const WATER_ZONES=[
 {id:'water-lake',label:'💧 Lake + waterfall',x:158,z:116,dx:-46,dz:42,h:24},
 {id:'water-fountain',label:'⛲ Plaza fountain + pond',x:20,z:-8,dx:26,dz:36,h:20},
 {id:'water-harbour',label:'⚓ Harbour + sea + beach',x:0,z:216,dx:-40,dz:-48,h:26},
 {id:'water-river',label:'🏞 River',x:30,z:162,dx:-36,dz:-44,h:24}];

export function createWaterWorld(THREE){
 const group=new THREE.Group();group.name='water-world';
 const ripples=[],scrolls=[],koi=[],mists=[],foams=[];
 let built=false,statsData={},mirrorRef=null,pondBlueRef=null;

 function canvasTex(draw,size=512,rx=1,ry=1){
  const cv=document.createElement('canvas');cv.width=cv.height=size;
  draw(cv.getContext('2d'),size);
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.repeat.set(rx,ry);t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t;}
 // rippled-water bump/colour texture: overlapping soft wave strokes
 const waterTex=canvasTex((g,s)=>{
  g.fillStyle='#2b6ea6';g.fillRect(0,0,s,s);
  for(let i=0;i<900;i++){const x=Math.random()*s,y=Math.random()*s,l=18+Math.random()*70;
   g.strokeStyle=`rgba(${150+Math.random()*90},${205+Math.random()*45},255,${0.05+Math.random()*0.22})`;
   g.lineWidth=1+Math.random()*2.4;g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+l/2,y+(Math.random()-0.5)*7,x+l,y);g.stroke();}
  for(let i=0;i<500;i++){const x=Math.random()*s,y=Math.random()*s;
   g.fillStyle=`rgba(10,50,90,${0.05+Math.random()*0.16})`;
   g.beginPath();g.ellipse(x,y,8+Math.random()*26,2+Math.random()*5,0,0,6.29);g.fill();}
 },512,6,6);
 const streakTex=canvasTex((g,s)=>{
  g.clearRect(0,0,s,s);
  for(let i=0;i<260;i++){const x=Math.random()*s,y=Math.random()*s,l=40+Math.random()*130;
   const gr=g.createLinearGradient(x,y,x,y+l);
   gr.addColorStop(0,'rgba(255,255,255,0)');
   gr.addColorStop(0.5,`rgba(225,245,255,${0.25+Math.random()*0.55})`);
   gr.addColorStop(1,'rgba(255,255,255,0)');
   g.fillStyle=gr;g.fillRect(x,y,1+Math.random()*3.2,l);}
 },512,2,3);
 const sandTex=canvasTex((g,s)=>{
  g.fillStyle='#e7d29c';g.fillRect(0,0,s,s);
  for(let i=0;i<26000;i++){g.fillStyle=`rgba(${150+Math.random()*105},${120+Math.random()*80},60,${Math.random()*0.35})`;
   g.fillRect(Math.random()*s,Math.random()*s,2,2);}
 },512,10,3);
 const rockTex=canvasTex((g,s)=>{
  g.fillStyle='#7c858e';g.fillRect(0,0,s,s);
  for(let i=0;i<240;i++){const x=Math.random()*s,y=Math.random()*s,r=14+Math.random()*70;
   const v=78+Math.random()*62;g.fillStyle=`rgba(${v},${v+6},${v+14},.38)`;
   g.beginPath();g.moveTo(x,y);
   for(let k=0;k<6;k++)g.lineTo(x+Math.cos(k)*r*(0.5+Math.random()*0.7),y+Math.sin(k)*r*(0.5+Math.random()*0.7));
   g.closePath();g.fill();}
  g.strokeStyle='rgba(40,46,54,.5)';
  for(let i=0;i<90;i++){let x=Math.random()*s,y=Math.random()*s;g.beginPath();g.moveTo(x,y);
   for(let k=0;k<5;k++){x+=(Math.random()-0.5)*60;y+=Math.random()*46;g.lineTo(x,y);}g.stroke();}
 },512,4,4);

 const waterMat=(color,opacity=0.9,rough=0.06)=>new THREE.MeshPhysicalMaterial({
  map:waterTex,bumpMap:waterTex,bumpScale:0.55,color,roughness:rough,metalness:0.02,
  transparent:true,opacity,envMapIntensity:2.3,clearcoat:0.65,clearcoatRoughness:0.12,side:THREE.DoubleSide});
 const stoneMat=new THREE.MeshStandardMaterial({map:rockTex,bumpMap:rockTex,bumpScale:0.7,
  roughness:0.92,envMapIntensity:0.45});
 const sandMat=new THREE.MeshStandardMaterial({map:sandTex,bumpMap:sandTex,bumpScale:0.35,
  roughness:0.96,envMapIntensity:0.35,side:THREE.DoubleSide});
 const woodMat=new THREE.MeshStandardMaterial({color:0x8a6844,roughness:0.85,envMapIntensity:0.4});

 function add(mesh,x=0,y=0,z=0){mesh.position.set(x,y,z);group.add(mesh);return mesh;}
 function ripple(x,y,z,maxR,period=3.2,phase=0){
  const m=new THREE.Mesh(new THREE.RingGeometry(0.86,1,40),
   new THREE.MeshBasicMaterial({color:0xeaf7ff,transparent:true,opacity:0.5,
    depthWrite:false,side:THREE.DoubleSide}));
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);group.add(m);
  ripples.push({m,maxR,period,phase});return m;}
 function disc(rx,rz,mat,x,y,z,seg=48){
  const m=new THREE.Mesh(new THREE.CircleGeometry(1,seg),mat);
  m.rotation.x=-Math.PI/2;m.scale.set(rx,rz,1);return add(m,x,y,z);}

 // ---- terrain ring: flat city bowl, ridged mountains + snow beyond ----
 function buildTerrain(){
  const SIZE=1150,SEG=120;
  const geo=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);
  geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,colors=[];
  const cGrass=new THREE.Color(0x5f9a52),cDry=new THREE.Color(0x9aa05e),
   cRock=new THREE.Color(0x7d8791),cSnow=new THREE.Color(0xf2f7fc),
   cSand=new THREE.Color(0xe7d29c),tmp=new THREE.Color();
  const noise=(x,z)=>Math.sin(x*0.011+2.1)*Math.cos(z*0.013-1.2)*0.55
   +Math.sin(x*0.031-0.7)*Math.sin(z*0.027+1.9)*0.30
   +Math.sin((x+z)*0.055)*0.15;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),d=Math.hypot(x,z);
   const edge=THREE.MathUtils.smoothstep(d,268,540);
   let h=edge*edge*(46+noise(x,z)*38);
   // south opens to the sea: lower the rim toward +z
   const south=THREE.MathUtils.smoothstep(z,240,520)*THREE.MathUtils.smoothstep(Math.abs(x),420,120);
   h*=1-south*0.92;
   pos.setY(i,h-0.18);
   if(z>196&&h<3)tmp.copy(cSand);
   else if(h>34)tmp.copy(cSnow).lerp(cRock,THREE.MathUtils.clamp((44-h)/16,0,1)*0.55);
   else if(h>13)tmp.copy(cRock).lerp(cDry,THREE.MathUtils.clamp((20-h)/10,0,1)*0.5);
   else tmp.copy(cGrass).lerp(cDry,0.5+noise(x*2,z*2)*0.5);
   colors.push(tmp.r,tmp.g,tmp.b);}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,
   map:rockTex,bumpMap:rockTex,bumpScale:0.9,roughness:0.97,envMapIntensity:0.35}));
  m.receiveShadow=true;group.add(m);
  // hero peaks (detailed cones, snow caps) framing the waterfall + harbour
  const peaks=[[218,158,52,34],[-238,120,64,42],[-210,-225,72,46],[232,-205,66,44],[40,-272,58,40]];
  for(const [x,z,h,r] of peaks){
   const peak=new THREE.Mesh(new THREE.ConeGeometry(r,h,9,4),stoneMat);
   const pp=peak.geometry.attributes.position;
   for(let i=0;i<pp.count;i++){const y=pp.getY(i);
    pp.setX(i,pp.getX(i)*(1+Math.sin(y*0.35+x)*0.10));
    pp.setZ(i,pp.getZ(i)*(1+Math.cos(y*0.3+z)*0.10));}
   peak.geometry.computeVertexNormals();
   peak.castShadow=true;add(peak,x,h/2-2,z);
   const cap=new THREE.Mesh(new THREE.ConeGeometry(r*0.34,h*0.34,9),
    new THREE.MeshStandardMaterial({color:0xf6fafd,roughness:0.55,envMapIntensity:0.8}));
   add(cap,x,h-h*0.17-2,z);}
  return peaks.length;}

 // ---- river ribbon (flowing UVs) + sandy banks ----
 function ribbon(points,width,y,mat,uvScale=0.08){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],y,p[1])));
  const N=90,verts=[],uvs=[],idx=[];
  for(let i=0;i<=N;i++){const t=i/N,p=curve.getPoint(t),tan=curve.getTangent(t);
   const nx=-tan.z,nz=tan.x,w=width*(0.82+Math.sin(t*9.4)*0.18)/2;
   verts.push(p.x+nx*w,y,p.z+nz*w,p.x-nx*w,y,p.z-nz*w);
   uvs.push(0,t/uvScale,1,t/uvScale);
   if(i<N){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;group.add(m);return m;}
 const RIVER=[[150,124],[112,146],[64,158],[8,167],[-52,179],[-112,191],[-168,200]];
 function buildRiver(){
  ribbon(RIVER,14.5,0.045,sandMat,0.05);
  const tex=waterTex.clone();tex.needsUpdate=true;tex.repeat.set(1.4,1);
  const mat=waterMat(0xaedcf4,0.96,0.14);mat.envMapIntensity=1.35;mat.map=tex;mat.bumpMap=tex;
  ribbon(RIVER,10,0.10,mat,0.055);
  scrolls.push({tex,speed:-0.55,axis:'y'});
  for(const [x,z] of [[112,146],[8,167],[-112,191]])ripple(x,0.14,z,4.4,3.8,x*0.01);
  // stepping stones + reeds along banks
  const reedMat=new THREE.MeshStandardMaterial({color:0x4d8a3f,roughness:0.9});
  let seed=987;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
  for(let i=0;i<70;i++){const t=rnd(),seg=Math.min(RIVER.length-2,Math.floor(t*(RIVER.length-1)));
   const f=t*(RIVER.length-1)-seg;
   const x=RIVER[seg][0]+(RIVER[seg+1][0]-RIVER[seg][0])*f+(rnd()-0.5)*13;
   const z=RIVER[seg][1]+(RIVER[seg+1][1]-RIVER[seg][1])*f+(rnd()-0.5)*13;
   const reed=new THREE.Mesh(new THREE.ConeGeometry(0.16,1.5+rnd()*1.1,5),reedMat);
   add(reed,x,0.7,z);}
  for(let i=0;i<16;i++){const t=i/15,seg=Math.min(RIVER.length-2,Math.floor(t*(RIVER.length-1)));
   const f=t*(RIVER.length-1)-seg;
   const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(0.7+rnd()*0.9,0),stoneMat);
   rock.castShadow=true;
   add(rock,RIVER[seg][0]+(RIVER[seg+1][0]-RIVER[seg][0])*f+(rnd()-0.5)*9,0.25,
    RIVER[seg][1]+(RIVER[seg+1][1]-RIVER[seg][1])*f+(rnd()-0.5)*9);}}

 // ---- lake + waterfall ----
 function buildLakeAndFall(){
  disc(31,22,sandMat,150,0.05,120);                       // sandy shore
  const tex=waterTex.clone();tex.needsUpdate=true;tex.repeat.set(5,4);
  const mat=waterMat(0xa8d8f0,0.96,0.14);mat.envMapIntensity=1.35;mat.map=tex;mat.bumpMap=tex;
  disc(27,18.5,mat,150,0.11,120);                          // lake surface
  scrolls.push({tex,speed:0.012,axis:'x'},{tex,speed:0.007,axis:'y'});
  ripple(140,0.15,114,7,4.4,0.2);ripple(160,0.15,126,6,5.1,1.4);ripple(150,0.15,120,9,6,2.6);
  // cliff face the fall pours over
  for(let i=0;i<7;i++){const rock=new THREE.Mesh(
    new THREE.DodecahedronGeometry(4.5+((i*37)%5),0),stoneMat);
   rock.castShadow=true;rock.scale.y=1.7;
   add(rock,192+((i*53)%13)-6,5+i*4.6,103+((i*29)%11)-5);}
  // curved falling sheet, fast scrolling streaks, two layers
  for(const [w,op,sp] of [[10.5,0.72,-1.9],[7,0.92,-2.6]]){
   const geo=new THREE.PlaneGeometry(w,36,1,24);
   const pp=geo.attributes.position;
   for(let i=0;i<pp.count;i++){const y=pp.getY(i),t=(y+18)/36;
    pp.setZ(i,Math.pow(1-t,2)*10);}                        // bends out at the base
   geo.computeVertexNormals();
   const tex=streakTex.clone();tex.needsUpdate=true;
   const fall=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,transparent:true,
    opacity:op,depthWrite:false,side:THREE.DoubleSide,color:0xdff4ff}));
   fall.position.set(174,18.5,111);fall.rotation.y=0.85;fall.rotation.x=0.10;
   group.add(fall);scrolls.push({tex,speed:sp,axis:'y'});}
  // foam + mist at the plunge pool
  const foam=disc(9,6.5,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,
   opacity:0.55,depthWrite:false}),170,0.16,113);
  foams.push({m:foam,base:0.55});
  ripple(170,0.18,113,8,2.6,0);ripple(170,0.18,113,11,3.4,1.2);
  const mistTex=canvasTex((g,s)=>{const gr=g.createRadialGradient(s/2,s/2,4,s/2,s/2,s/2);
   gr.addColorStop(0,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');
   g.fillStyle=gr;g.fillRect(0,0,s,s);},256);
  for(let i=0;i<9;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:mistTex,
    transparent:true,opacity:0.34,depthWrite:false}));
   sp.position.set(170+(i%3-1)*4,1.6+i*0.85,113+((i*7)%5-2)*2.4);
   sp.scale.set(9+i,4.5+i*0.5,1);group.add(sp);
   mists.push({sp,phase:i*0.9,baseY:sp.position.y});}
  // stream from plunge pool into the lake
  ribbon([[170,113],[162,117],[154,120]],5.5,0.12,waterMat(0xaedcf4,0.96,0.14),0.06);}

 // ---- plaza pond with true reflection + koi + lilies ----
 function buildPond(){
  const rim=new THREE.Mesh(new THREE.TorusGeometry(7.2,0.55,10,44),stoneMat);
  rim.rotation.x=Math.PI/2;rim.castShadow=true;add(rim,27,0.32,19);
  disc(7.6,7.6,sandMat,27,0.04,19);
  const mirror=new Reflector(new THREE.CircleGeometry(6.9,44),
   {clipBias:0.003,textureWidth:512,textureHeight:512,color:0x5f7d8c});
  mirror.rotation.x=-Math.PI/2;mirror.position.set(27,0.14,19);group.add(mirror);mirrorRef=mirror;
  const tex=waterTex.clone();tex.needsUpdate=true;tex.repeat.set(2.4,2.4);
  const skin=waterMat(0x9fd8f2,0.22,0.03);skin.map=tex;skin.bumpMap=tex;
  pondBlueRef=disc(6.9,6.9,waterMat(0xa8d8f0,0.96,0.14),27,0.12,19);
  disc(6.9,6.9,skin,27,0.17,19);
  scrolls.push({tex,speed:0.02,axis:'x'});
  ripple(24.5,0.2,16.5,3.4,3.4,0.4);ripple(29.5,0.2,21.5,2.8,4.1,1.8);
  const lilyMat=new THREE.MeshStandardMaterial({color:0x3f8a4d,roughness:0.7,envMapIntensity:0.6});
  const flowerMat=new THREE.MeshStandardMaterial({color:0xf2a7c3,roughness:0.5,emissive:0x5c2438});
  for(let i=0;i<9;i++){const a=i*2.4,r=2.2+(i%4)*1.15;
   const pad=new THREE.Mesh(new THREE.CircleGeometry(0.55+(i%3)*0.22,14,0.5,5.4),lilyMat);
   pad.rotation.x=-Math.PI/2;add(pad,27+Math.cos(a)*r,0.2,19+Math.sin(a)*r);
   if(i%3===0){const fl=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.42,8),flowerMat);
    add(fl,27+Math.cos(a)*r,0.42,19+Math.sin(a)*r);}}
  const koiCols=[0xf27d26,0xffffff,0xf2b126,0xe84a3c,0xf7e8d8];
  for(let i=0;i<5;i++){const fish=new THREE.Group();
   const body=new THREE.Mesh(new THREE.CapsuleGeometry(0.13,0.5,4,10),
    new THREE.MeshStandardMaterial({color:koiCols[i],roughness:0.35,envMapIntensity:0.9}));
   body.rotation.z=Math.PI/2;fish.add(body);
   const tail=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.4,8),body.material);
   tail.rotation.z=Math.PI/2;tail.position.x=-0.5;tail.scale.z=0.35;fish.add(tail);
   group.add(fish);
   koi.push({fish,r:2.4+i*0.75,speed:0.24+i*0.045,phase:i*1.7});}}

 // ---- fountain: basin, tiers, arcing jets, falling sheet, ripples ----
 function buildFountain(){
  const cx=17,cz=-23;
  const basin=new THREE.Mesh(new THREE.CylinderGeometry(5.4,5.9,1.15,36,1,true),stoneMat);
  basin.castShadow=true;add(basin,cx,0.58,cz);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(5.4,0.34,10,40),stoneMat);
  rim.rotation.x=Math.PI/2;add(rim,cx,1.16,cz);
  disc(5.9,5.9,sandMat,cx,0.04,cz);
  const tex=waterTex.clone();tex.needsUpdate=true;tex.repeat.set(2,2);
  const mat=waterMat(0x8fd4f2,0.88);mat.map=tex;mat.bumpMap=tex;
  disc(5.15,5.15,mat,cx,0.98,cz);
  scrolls.push({tex,speed:0.05,axis:'x'});
  const pillar=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.72,3.1,14),stoneMat);
  pillar.castShadow=true;add(pillar,cx,2.4,cz);
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(2.15,0.8,0.65,26,1,true),stoneMat);
  add(bowl,cx,4.05,cz);
  disc(2.0,2.0,mat,cx,4.32,cz);
  const finial=new THREE.Mesh(new THREE.SphereGeometry(0.42,16,12),
   new THREE.MeshStandardMaterial({color:0xd8b25e,metalness:0.85,roughness:0.3,envMapIntensity:1.6}));
  add(finial,cx,4.95,cz);
  // arcing jets: tube along a parabola from finial to basin
  const jetMat=new THREE.MeshPhysicalMaterial({color:0xcfeeff,transparent:true,opacity:0.55,
   roughness:0.05,envMapIntensity:2.2,depthWrite:false});
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;
   const pts=[];for(let k=0;k<=12;k++){const t=k/12;
    pts.push(new THREE.Vector3(cx+Math.cos(a)*(0.3+t*4.3),
     5.05+Math.sin(t*Math.PI)*1.55-t*t*4.0,cz+Math.sin(a)*(0.3+t*4.3)));}
   const jet=new THREE.Mesh(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts),24,0.055,6),jetMat);
   group.add(jet);
   ripple(cx+Math.cos(a)*4.55,1.03,cz+Math.sin(a)*4.55,1.15,2.2,i*0.55);}
  // falling sheet off the upper bowl
  const sheetTex=streakTex.clone();sheetTex.needsUpdate=true;sheetTex.repeat.set(6,1.4);
  const sheet=new THREE.Mesh(new THREE.CylinderGeometry(2.12,2.3,3.25,30,1,true),
   new THREE.MeshBasicMaterial({map:sheetTex,transparent:true,opacity:0.5,
    depthWrite:false,side:THREE.DoubleSide,color:0xe2f5ff}));
  add(sheet,cx,2.62,cz);scrolls.push({tex:sheetTex,speed:-1.5,axis:'y'});
  const foam=new THREE.Mesh(new THREE.RingGeometry(1.7,2.75,36),
   new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.5,depthWrite:false}));
  foam.rotation.x=-Math.PI/2;add(foam,cx,1.02,cz);foams.push({m:foam,base:0.5});}

 // ---- sea, beach, harbour pier ----
 let seaGeo=null,seaBase=null;
 function buildSea(){
  // sloping wet-sand beach
  const beach=new THREE.Mesh(new THREE.PlaneGeometry(1150,34,1,6),sandMat);
  beach.rotation.x=-Math.PI/2+0.055;beach.receiveShadow=true;add(beach,0,0.28,196);
  const tex=waterTex.clone();tex.needsUpdate=true;tex.repeat.set(26,10);
  const mat=waterMat(0x9fd0ee,0.96,0.12);mat.envMapIntensity=1.5;mat.map=tex;mat.bumpMap=tex;
  seaGeo=new THREE.PlaneGeometry(1150,380,72,26);seaGeo.rotateX(-Math.PI/2);
  seaBase=seaGeo.attributes.position.array.slice();
  const sea=new THREE.Mesh(seaGeo,mat);sea.position.set(0,0.10,392);
  sea.receiveShadow=true;group.add(sea);
  scrolls.push({tex,speed:0.016,axis:'x'},{tex,speed:-0.010,axis:'y'});
  // animated foam lines at the shoreline
  for(let i=0;i<3;i++){const foam=new THREE.Mesh(new THREE.PlaneGeometry(1150,1.6+i*1.1),
    new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.4-i*0.1,depthWrite:false}));
   foam.rotation.x=-Math.PI/2;add(foam,0,0.14+i*0.012,208+i*3.4);
   foams.push({m:foam,base:0.4-i*0.1,shore:i});}
  ripple(-40,0.16,222,9,5,0.3);ripple(55,0.16,232,11,6,1.9);ripple(0,0.16,246,13,7,3.1);
  // harbour pier: planks, posts, bollards, lamps
  const pier=new THREE.Group();
  for(let x=-66;x<=66;x+=3.1){const plank=new THREE.Mesh(new THREE.BoxGeometry(2.9,0.28,17),woodMat);
   plank.position.set(x,1.05,211);plank.castShadow=true;plank.receiveShadow=true;pier.add(plank);}
  for(let x=-66;x<=66;x+=11)for(const z of[204,211,218]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.4,2.6,10),woodMat);
   post.position.set(x,0.1,z);pier.add(post);}
  const ironMat=new THREE.MeshStandardMaterial({color:0x2e343c,metalness:0.7,roughness:0.45,envMapIntensity:1});
  for(let x=-60;x<=60;x+=15){const bol=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.42,0.85,12),ironMat);
   bol.position.set(x,1.6,218.6);pier.add(bol);}
  for(let x=-55;x<=55;x+=22){const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,4.6,8),ironMat);
   pole.position.set(x,3.4,203.6);pier.add(pole);
   const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.34,14,10),
    new THREE.MeshStandardMaterial({color:0xfff2cf,emissive:0xffca66,emissiveIntensity:1.4}));
   lamp.position.set(x,5.85,203.6);pier.add(lamp);}
  group.add(pier);}

 function build(){
  if(built)return statsData;built=true;
  const peaks=buildTerrain();
  buildRiver();buildLakeAndFall();buildPond();buildFountain();buildSea();
  group.traverse(o=>{o.userData.always=true;});
  statsData={bodies:['terrain ring + '+peaks+' snow peaks','river (flowing)',
   'lake','waterfall + plunge pool + mist','pond (planar reflection + koi)',
   'fountain (8 jets + falling sheet)','sea (animated waves)','beach + foam shoreline',
   'harbour pier + lamps'],ripples:ripples.length,koi:koi.length};
  return statsData;}

 function tick(t,dt,camPos){
  if(!built||!group.visible)return;
  if(mirrorRef&&camPos){const near=Math.hypot(camPos.x-27,camPos.z-19)<80;
   mirrorRef.visible=near;if(pondBlueRef)pondBlueRef.visible=!near;}
  for(const s of scrolls){if(s.axis==='x')s.tex.offset.x=(t*s.speed)%1;
   else s.tex.offset.y=(t*s.speed)%1;}
  for(const r of ripples){const f=((t/r.period)+r.phase)%1;
   const sc=0.25+f*r.maxR;r.m.scale.set(sc,sc,1);
   r.m.material.opacity=0.52*(1-f);}
  for(const k of koi){const a=t*k.speed+k.phase;
   k.fish.position.set(27+Math.cos(a)*k.r,0.10,19+Math.sin(a)*k.r);
   k.fish.rotation.y=-a-Math.PI/2+Math.sin(t*5+k.phase)*0.14;}
  for(const m of mists){m.sp.position.y=m.baseY+Math.sin(t*0.7+m.phase)*0.55;
   m.sp.material.opacity=0.26+Math.sin(t*0.9+m.phase)*0.10;}
  for(const f of foams){f.m.material.opacity=f.base*(0.78+Math.sin(t*1.6+(f.shore||0)*1.3)*0.22);
   if(f.shore!==undefined)f.m.position.z=208+f.shore*3.4+Math.sin(t*0.55+f.shore)*1.15;}
  if(seaGeo){const pos=seaGeo.attributes.position;
   for(let i=0;i<pos.count;i++){const x=seaBase[i*3],z=seaBase[i*3+2];
    pos.setY(i,Math.sin(x*0.045+t*1.15)*0.16+Math.cos(z*0.06+t*0.85)*0.13
     +Math.sin((x+z)*0.021+t*0.5)*0.10);}
   pos.needsUpdate=true;seaGeo.computeVertexNormals();}}

 return{group,build,tick,stats:()=>statsData,zones:WATER_ZONES};
}
