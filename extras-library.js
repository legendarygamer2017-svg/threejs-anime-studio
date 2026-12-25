// Extras library — more free stuff for the open world (2026-12-25).
// Own procedural code (no licence risk) + CC0 Kenney models via cc0.place().
// Sky/day-night/seasons, magic particles, topography + infrastructure,
// port/shipyard/cruise terminal, vegetation/animals, showroom (interiors,
// clothing, weapons, vehicles), synth audio/music/SFX, mini physics/destruction.
// Approval build only — no episode shooting/recording.
export const EXTRAS_ZONES=[
 {id:'topo',label:'⛰ Topography: mountains/valley/canyon',x:-185,z:-175,dx:-95,dz:105,h:62},
 {id:'castle-mtn',label:'🏰 Mountain castle + village',x:-215,z:-205,dx:70,dz:80,h:48},
 {id:'cablecar',label:'🚠 Cable car + lookout',x:-160,z:-150,dx:-60,dz:70,h:44},
 {id:'port',label:'⚓ Port: cranes/containers/ships',x:150,z:228,dx:-70,dz:-75,h:52},
 {id:'cruise',label:'🛳 Cruise ship + terminal',x:205,z:238,dx:-55,dz:-70,h:40},
 {id:'shipyard',label:'🏗 Shipyard dry dock',x:95,z:232,dx:-45,dz:-60,h:38},
 {id:'showroom',label:'🛋 Interiors/clothing/weapons/vehicles',x:70,z:-150,dx:-34,dz:44,h:30}];

export function createExtras(THREE,deps){
 const {scene,sun,hemi,cc0,onStatus=()=>{}}=deps;
 const group=new THREE.Group();group.name='extras-world';group.visible=false;scene.add(group);
 let built=false,statsData={};
 let seed=424242;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
 function canvasTex(draw,w=512,h=512,rx=1,ry=1){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t;}
 const noiseTex=(base,specks,rx=8)=>canvasTex((g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){g.fillStyle=specks[i%specks.length];
   g.globalAlpha=0.12+rnd()*0.3;g.fillRect(rnd()*w,rnd()*h,2+rnd()*3,2+rnd()*3);}g.globalAlpha=1;},512,512,rx,rx);
 const rockTex=noiseTex('#6d6a63',['#57544d','#8a857a','#45423c','#9a9486'],10);
 const grassTex=noiseTex('#5d8a45',['#4a7336','#74a657','#8fbf6d','#3d612c'],14);
 const concreteTex=noiseTex('#9aa0a4',['#82888c','#b4babe','#6f757a'],6);
 const asphaltTex=noiseTex('#3c4045',['#2e3237','#4c5157','#5c6167'],6);
 const containerTex=col=>canvasTex((g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=32){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,0,7,h);
   g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x+9,0,5,h);}
  g.fillStyle='rgba(255,255,255,.85)';g.font='bold 44px system-ui';
  g.fillText('REBORN CARGO',36,70);g.font='bold 30px system-ui';g.fillText('MAX 30480 KG',36,120);});
 const windowTex=canvasTex((g,w,h)=>{g.fillStyle='#dfe8ee';g.fillRect(0,0,w,h);
  for(let y=18;y<h-30;y+=52)for(let x=18;x<w-30;x+=52){
   g.fillStyle=rnd()>0.25?'#274b63':'#ffd98a';g.fillRect(x,y,36,34);
   g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y,36,8);}},512,512,3,1);
 const M={
  rock:new THREE.MeshStandardMaterial({map:rockTex,bumpMap:rockTex,bumpScale:0.8,roughness:0.95}),
  grass:new THREE.MeshStandardMaterial({map:grassTex,roughness:0.95}),
  concrete:new THREE.MeshStandardMaterial({map:concreteTex,roughness:0.9}),
  asphalt:new THREE.MeshStandardMaterial({map:asphaltTex,roughness:0.94}),
  steel:new THREE.MeshStandardMaterial({color:0x8fa3b0,metalness:0.85,roughness:0.35}),
  darkSteel:new THREE.MeshStandardMaterial({color:0x39424c,metalness:0.8,roughness:0.45}),
  rust:new THREE.MeshStandardMaterial({color:0x9a5a38,metalness:0.4,roughness:0.8}),
  white:new THREE.MeshStandardMaterial({color:0xf2f4f6,roughness:0.55}),
  hullRed:new THREE.MeshStandardMaterial({color:0x8e2f2a,roughness:0.6,metalness:0.3}),
  hullBlue:new THREE.MeshStandardMaterial({color:0x1e4a6e,roughness:0.55,metalness:0.3}),
  wood:new THREE.MeshStandardMaterial({color:0x8a6742,roughness:0.85}),
  roof:new THREE.MeshStandardMaterial({color:0x7a3a30,roughness:0.85}),
  wall:new THREE.MeshStandardMaterial({color:0xe8dcc4,roughness:0.9}),
  glass:new THREE.MeshPhysicalMaterial({color:0x9fd4e8,roughness:0.08,metalness:0.1,transparent:true,opacity:0.55,envMapIntensity:1.6}),
  win:new THREE.MeshStandardMaterial({map:windowTex,roughness:0.5,emissive:0x223344,emissiveIntensity:0.25}),
  gold:new THREE.MeshStandardMaterial({color:0xd8a83a,metalness:1,roughness:0.3,emissive:0x664400,emissiveIntensity:0.4}),
  water:new THREE.MeshPhysicalMaterial({color:0x2b7ea6,roughness:0.12,transparent:true,opacity:0.88,envMapIntensity:1.5}),
 };
 const mesh=(geo,mat,x=0,y=0,z=0,parent=group)=>{const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const box=(w,h,d,mat,x,y,z,parent)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
 const cyl=(rt,rb,h,mat,x,y,z,parent,seg=14)=>mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat,x,y,z,parent);
 function label(text,x,y,z,scale=1,color='#fff'){
  const cv=document.createElement('canvas');cv.width=512;cv.height=96;const g=cv.getContext('2d');
  g.font='700 52px Cinzel,serif';g.textAlign='center';g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=8;
  g.fillStyle=color;g.fillText(text,256,62);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
  sp.scale.set(11*scale,2.05*scale,1);sp.position.set(x,y,z);group.add(sp);return sp;}

 // ---------- sky / day-night / seasons / weather ----------
 const skyUni={top:{value:new THREE.Color(0x3a7bd5)},horizon:{value:new THREE.Color(0xcfe8f2)},
  sunDir:{value:V3(0.5,0.7,0.3)},sunCol:{value:new THREE.Color(0xffe9c4)}};
 const sky=new THREE.Mesh(new THREE.SphereGeometry(780,32,18),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUni,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform vec3 top,horizon,sunCol;uniform vec3 sunDir;varying vec3 vP;
   void main(){vec3 d=normalize(vP);float h=clamp(d.y,-0.08,1.0);
   vec3 c=mix(horizon,top,pow(max(h,0.0),0.62));
   float s=max(dot(d,normalize(sunDir)),0.0);
   c+=sunCol*(pow(s,900.0)*3.2+pow(s,24.0)*0.34+pow(s,4.0)*0.12);
   gl_FragColor=vec4(c,1.0);}`}));
 sky.visible=false;scene.add(sky);
 const starGeo=new THREE.BufferGeometry();{const p=[];
  for(let i=0;i<1600;i++){const a=rnd()*6.283,e=Math.asin(rnd()*0.98),r=740;
   p.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r+8,Math.sin(a)*Math.cos(e)*r);}
  starGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));}
 const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:1.9,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));
 stars.visible=false;scene.add(stars);
 const puffTex=canvasTex((g,w,h)=>{for(let i=0;i<46;i++){const x=90+rnd()*330,y=170+rnd()*150,r=42+rnd()*78;
   const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.55)');
   gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,6.29);g.fill();}},512,384);
 const clouds=[];
 for(let i=0;i<64;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,opacity:0.5+rnd()*0.35,depthWrite:false,fog:false}));
  const s=70+rnd()*130;sp.scale.set(s,s*0.42,1);
  sp.position.set((rnd()-0.5)*900,105+rnd()*70,(rnd()-0.5)*900);sp.visible=false;scene.add(sp);clouds.push(sp);}
 const rainbow=new THREE.Group();
 [0xff5a5a,0xffa53a,0xffe93a,0x5ad65a,0x3a9ad6,0x7a5ad6].forEach((c,i)=>{
  const t=new THREE.Mesh(new THREE.TorusGeometry(120-i*3.2,1.5,8,64,Math.PI),
   new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.34,fog:false,depthWrite:false}));
  rainbow.add(t);});
 rainbow.position.set(-40,0,190);rainbow.visible=false;scene.add(rainbow);
 const aurora=new THREE.Group();
 for(let i=0;i<3;i++){const geo=new THREE.PlaneGeometry(560,42,72,1);const pos=geo.attributes.position;
  for(let j=0;j<pos.count;j++){const x=pos.getX(j);pos.setY(j,pos.getY(j)+Math.sin(x*0.02+i*2)*13);}
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:i?0x7a5aff:0x3affa8,transparent:true,
   opacity:0.16,side:THREE.DoubleSide,fog:false,depthWrite:false,blending:THREE.AdditiveBlending}));
  m.position.set(0,150+i*22,-330-i*36);aurora.add(m);}
 aurora.visible=false;scene.add(aurora);
 const skyState={enabled:false,hour:10.5,auto:false,season:'summer',fog:0,storm:false};
 const SEASONS={spring:{leaf:0xffc9dc,fog:0xd8ecd8,sun:0xfff0d8},summer:{leaf:0x74a657,fog:0xc4dcea,sun:0xffe9c4},
  autumn:{leaf:0xe08a3a,fog:0xe8d4b4,sun:0xffd9a0},winter:{leaf:0xeef4f8,fog:0xdce8f0,sun:0xe8f0ff}};
 const foliageMats=[];
 function applySky(){
  const h=skyState.hour,ang=(h-6)/12*Math.PI; // 6h sunrise, 18h sunset
  const elev=Math.sin(ang),azim=Math.cos(ang);
  const day=THREE.MathUtils.clamp(elev*2.2,0,1),dusk=THREE.MathUtils.clamp(1-Math.abs(elev)*3.2,0,1);
  const S=SEASONS[skyState.season]||SEASONS.summer;
  skyUni.top.value.setHex(0x3a7bd5).lerp(new THREE.Color(0x0a1428),1-day).lerp(new THREE.Color(0x5a4a8a),dusk*0.45);
  skyUni.horizon.value.setHex(S.fog).lerp(new THREE.Color(0x14203a),1-day).lerp(new THREE.Color(0xff9a5a),dusk*0.75);
  skyUni.sunDir.value.set(azim,Math.max(elev,-0.25),0.42).normalize();
  skyUni.sunCol.value.setHex(S.sun).lerp(new THREE.Color(0xff7a3a),dusk*0.8);
  if(skyState.enabled){
   sun.position.set(azim*160,Math.max(elev,0.03)*170+8,70);
   sun.intensity=0.12+day*2.6;sun.color.copy(skyUni.sunCol.value);
   hemi.intensity=0.22+day*0.75;
   scene.fog.color.copy(skyUni.horizon.value);
   scene.fog.density=0.0011+skyState.fog*0.012+(skyState.season==='winter'?0.0012:0);
   scene.background.copy(skyUni.horizon.value);}
  stars.material.opacity=THREE.MathUtils.clamp(0.9-day*1.6,0,0.95);
  aurora.visible=skyState.enabled&&day<0.25;
  clouds.forEach(c=>{c.material.color.setHex(0xffffff).lerp(new THREE.Color(0x2a3448),1-day)
    .lerp(new THREE.Color(0xffb088),dusk*0.5);});
  foliageMats.forEach(m=>m.color.setHex(S.leaf));
  return{hour:h,day:+day.toFixed(2),season:skyState.season};}

 // ---------- magic particles / effects ----------
 const PN=3200,pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*3),parts=[];
 for(let i=0;i<PN;i++){parts.push({life:0,vx:0,vy:0,vz:0,g:0});pPos[i*3+1]=-50;}
 const pGeo=new THREE.BufferGeometry();
 pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
 pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
 const glowTex=canvasTex((g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.4,'rgba(255,255,255,.55)');
  gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},128,128);
 const points=new THREE.Points(pGeo,new THREE.PointsMaterial({size:0.34,map:glowTex,vertexColors:true,
  transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending}));
 points.frustumCulled=false;group.add(points);
 let pCursor=0;const rings=[];
 const FX={fire:{c:[0xffd23a,0xff7a2a,0xff3a2a],v:7,up:6,g:-2,life:1.4},
  ice:{c:[0xd8f4ff,0x7ac8ff,0x3a7aff],v:8,up:4,g:-5,life:1.6},
  lightning:{c:[0xffffff,0xffe93a,0x9a7aff],v:13,up:5,g:-1,life:0.7},
  heal:{c:[0xc8ffd8,0x5aff9a,0xffffff],v:2.5,up:5,g:1.5,life:2.2},
  shadow:{c:[0x7a3aff,0x3a1a6e,0xb78aff],v:6,up:6,g:-1,life:1.8},
  gold:{c:[0xffe9a8,0xffc95e,0xff9a1e],v:5,up:7,g:-3,life:2.0},
  petals:{c:[0xffd9e8,0xffa8c8,0xffffff],v:4,up:4,g:-1.2,life:2.6},
  explosion:{c:[0xffffff,0xffb03a,0xff5a2a,0x555555],v:15,up:10,g:-9,life:1.5}};
 function burst(kind,x=0,y=1.6,z=0,n=260){
  const f=FX[kind]||FX.gold;const col=new THREE.Color();
  for(let k=0;k<n;k++){const i=pCursor;pCursor=(pCursor+1)%PN;const p=parts[i];
   const a=rnd()*6.283,e=(rnd()-0.25)*1.5,sp=f.v*(0.3+rnd()*0.9);
   p.life=f.life*(0.5+rnd()*0.8);p.g=f.g;
   p.vx=Math.cos(a)*Math.cos(e)*sp;p.vz=Math.sin(a)*Math.cos(e)*sp;
   p.vy=Math.sin(e)*sp+f.up*rnd();
   pPos.set([x,y,z],i*3);col.setHex(f.c[k%f.c.length]);
   pCol.set([col.r,col.g,col.b],i*3);}
  pGeo.attributes.color.needsUpdate=true;
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.4,0.62,48),
   new THREE.MeshBasicMaterial({color:f.c[0],transparent:true,opacity:0.9,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  ring.rotation.x=-Math.PI/2;ring.position.set(x,Math.max(y-1.2,0.15),z);group.add(ring);
  rings.push({ring,t:0});return{kind,n};}
 const boltMat=new THREE.LineBasicMaterial({color:0xe8e0ff,transparent:true,opacity:0});
 let bolt=null,flash=0;
 function lightning(x=-60,z=60){
  if(bolt){group.remove(bolt);bolt.geometry.dispose();}
  const pts=[];let px=x,pz=z;
  for(let y=90;y>0;y-=7){pts.push(V3(px,y,pz));px+=(rnd()-0.5)*7;pz+=(rnd()-0.5)*7;}
  bolt=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),boltMat);group.add(bolt);
  boltMat.opacity=1;flash=1;burst('lightning',x,2,z,160);audio.sfx('thunder');return{bolt:true};}

 // ---------- topography + infrastructure (NW district) ----------
 const TX=-185,TZ=-175,TS=176; // centre + size
 function hash(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);}
 function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi;
  const u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  return hash(xi,zi)*(1-u)*(1-v)+hash(xi+1,zi)*u*(1-v)+hash(xi,zi+1)*(1-u)*v+hash(xi+1,zi+1)*u*v;}
 function fbm(x,z,oct=5){let a=0.5,f=1,s=0;for(let i=0;i<oct;i++){s+=a*vnoise(x*f,z*f);a*=0.5;f*=2.03;}return s;}
 function heightAt(lx,lz){ // local -88..88
  const d=Math.hypot(lx,lz)/88;
  let h=Math.pow(Math.max(0,fbm(lx*0.016+9,lz*0.016+3)-0.26),1.35)*130;      // mountains
  h+=Math.pow(1-Math.abs(fbm(lx*0.011+31,lz*0.011+7)*2-1),3)*34;          // ridges
  const valley=Math.exp(-Math.pow((lz-Math.sin(lx*0.02)*26)/17,2));       // valley river line
  h=h*(1-valley*0.82)+valley*1.2;
  const canyon=Math.exp(-Math.pow((lx-38)/7,2))*THREE.MathUtils.smoothstep(lz,-70,-10)
   *(1-THREE.MathUtils.smoothstep(lz,34,72));                              // canyon cut
  h-=canyon*Math.min(h*0.75,20);
  const plateau=THREE.MathUtils.smoothstep(Math.hypot(lx+52,lz+48),52,20); // plateau (castle)
  h=h*(1-plateau)+plateau*30;
  h*=THREE.MathUtils.smoothstep(d,1.08,0.62);                              // fade to plain
  return Math.max(h,0);}
 const H=(x,z)=>heightAt(x-TX,z-TZ);
 function buildTopography(){
  const N=140,geo=new THREE.PlaneGeometry(TS,TS,N,N);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,cols=[];
  const grid=[];
  for(let i=0;i<pos.count;i++){grid.push(heightAt(pos.getX(i),pos.getZ(i)));}
  for(let pass=0;pass<2;pass++){const src=[...grid]; // erosion-ish thermal smoothing
   for(let j=1;j<N;j++)for(let i=1;i<N;i++){const k=j*(N+1)+i;
    grid[k]=src[k]*0.72+(src[k-1]+src[k+1]+src[k-N-1]+src[k+N+1])*0.07;}}
  const cGrass=new THREE.Color(0x5d8a45),cDry=new THREE.Color(0xa8945e),cRock=new THREE.Color(0x6d6a63),
   cSnow=new THREE.Color(0xf4f8fc),cSand=new THREE.Color(0xd8c49a),tmp=new THREE.Color();
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=grid[i];pos.setY(i,h);
   const slope=Math.abs(heightAt(x+2,z)-h)+Math.abs(heightAt(x,z+2)-h);
   tmp.copy(cGrass).lerp(cDry,THREE.MathUtils.clamp(h/26,0,1)*0.6)
    .lerp(cRock,THREE.MathUtils.clamp(slope/3.4,0,1))
    .lerp(cSnow,THREE.MathUtils.smoothstep(h,30,42));
   if(h<1.6)tmp.lerp(cSand,0.55);
   cols.push(tmp.r,tmp.g,tmp.b);}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  const terr=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,map:grassTex,roughness:0.96}));
  terr.position.set(TX,0.02,TZ);terr.receiveShadow=true;group.add(terr);
  // valley river ribbon + reservoir behind dam
  const riverPts=[];for(let lx=-84;lx<=84;lx+=6)riverPts.push(V3(TX+lx,1.05,TZ+Math.sin(lx*0.02)*26));
  ribbon(riverPts,7,M.water,0.06);
  // switchback mountain road (path following height) to castle plateau
  const roadPts=[];
  for(let i=0;i<=40;i++){const t=i/40,lx=THREE.MathUtils.lerp(66,-52,t)+Math.sin(t*19)*13*(1-t),
    lz=THREE.MathUtils.lerp(58,-48,t);roadPts.push(V3(TX+lx,H(TX+lx,TZ+lz)+0.22,TZ+lz));}
  ribbon(roadPts,4.6,M.asphalt,0.12);ribbon(roadPts,0.28,new THREE.MeshBasicMaterial({color:0xffffff}),0.2);
  // canyon bridge
  const bx=TX+38,bz=TZ+2,bh=Math.max(H(bx-16,bz),H(bx+16,bz))+3;
  box(40,1.1,5.4,M.concrete,bx,bh,bz);box(40,0.9,0.35,M.steel,bx,bh+0.9,bz-2.5);box(40,0.9,0.35,M.steel,bx,bh+0.9,bz+2.5);
  for(const dx of[-14,-5,5,14])cyl(0.8,1.1,bh,M.concrete,bx+dx,bh/2,bz);
  for(let i=0;i<9;i++){const x=bx-18+i*4.5;
   const c=cyl(0.09,0.09,9,M.darkSteel,x,bh+4.6,bz);c.rotation.z=(i-4)*0.16;}
  box(1.2,10,1.2,M.steel,bx,bh+5,bz);
  label('CANYON BRIDGE',bx,bh+13,bz,0.8);
  // tunnel through ridge (portals + dark tube + road)
  const tun=new THREE.Group();tun.position.set(TX-8,H(TX-8,TZ-62),TZ-62);tun.rotation.y=0.5;group.add(tun);
  for(const s of[-1,1]){const arch=mesh(new THREE.TorusGeometry(4.6,0.9,10,22,Math.PI),M.concrete,0,0,s*13,tun);
   box(11,7,1.4,M.rock,0,2.2,s*13.8,tun);}
  const tube=cyl(4.4,4.4,26,new THREE.MeshStandardMaterial({color:0x14181e,roughness:1,side:THREE.BackSide}),0,0,0,tun,20);
  tube.rotation.x=Math.PI/2;box(7,0.3,34,M.asphalt,0,0.15,0,tun);
  label('TUNNEL',TX-8,H(TX-8,TZ-62)+11,TZ-62,0.8);
  // terraces + retaining walls + drainage
  for(let i=0;i<5;i++){const r=16-i*2.6,y=2+i*1.7,cx=TX+52,cz=TZ+52;
   cyl(r,r+0.8,1.7,i%2?M.grass:M.concrete,cx,y-0.85,cz,group,36);
   const wall=mesh(new THREE.TorusGeometry(r+0.4,0.42,8,40),M.rock,cx,y,cz);wall.rotation.x=Math.PI/2;}
  const drainPts=[];for(let i=0;i<=20;i++){const lx=70-i*3.4,lz=66-Math.sin(i*0.5)*4;
   drainPts.push(V3(TX+lx,H(TX+lx,TZ+lz)+0.3,TZ+lz));}
  ribbon(drainPts,1.5,M.concrete,0.1);ribbon(drainPts,0.8,M.water,0.22);
  for(let i=0;i<8;i++){const p=drainPts[i*2+2];box(1.7,0.18,1.7,M.darkSteel,p.x,p.y+0.16,p.z);}
  // dam + reservoir + aqueduct
  const damX=TX-30,damZ=TZ+18;
  const dam=box(4.5,13,44,M.concrete,damX,6.5,damZ);dam.rotation.y=0.24;
  box(6,1.2,45,M.asphalt,damX,13.4,damZ).rotation.y=0.24;
  const res=mesh(new THREE.CircleGeometry(24,36),M.water,damX-17,10.8,damZ+4);res.rotation.x=-Math.PI/2;
  for(let i=0;i<3;i++)box(2.4,5,1.2,M.darkSteel,damX+2.6,3.4,damZ-12+i*12);
  label('DAM + RESERVOIR',damX,19,damZ,0.85);
  for(let i=0;i<7;i++){const x=TX+6+i*11,z=TZ-30+Math.sin(i)*3,y=H(x,z);
   box(1.6,9,1.6,M.rock,x,y+4.5,z);const arch=mesh(new THREE.TorusGeometry(4.6,0.55,8,18,Math.PI),M.rock,x+5.5,y+5,z);
   arch.rotation.y=Math.PI/2;}
  const aq=box(78,1.1,2.6,M.concrete,TX+39,H(TX+39,TZ-30)+10.4,TZ-30);aq.rotation.y=-0.03;
  label('AQUEDUCT',TX+39,H(TX+39,TZ-30)+15,TZ-30,0.8);
  // stairs to lookout + lookout tower
  const lx0=TX+64,lz0=TZ-58;let ly=H(lx0,lz0);
  for(let i=0;i<26;i++){const x=lx0-i*0.85,z=lz0-i*0.4;ly=H(x,z)+0.4+i*0.12;
   box(2.6,0.32,1.1,M.concrete,x,ly,z);}
  const lookX=lx0-24,lookZ=lz0-11,lookY=H(lookX,lookZ);
  cyl(1.1,1.7,13,M.wood,lookX,lookY+6.5,lookZ);cyl(3.4,3.4,0.5,M.wood,lookX,lookY+13.2,lookZ,group,18);
  mesh(new THREE.ConeGeometry(4.2,3,18),M.roof,lookX,lookY+15.4,lookZ);
  label('LOOKOUT',lookX,lookY+19,lookZ,0.8);
  buildCastleVillage();buildCableCar();scatterNature();
  return{terrainVerts:pos.count};}
 function ribbon(pts,width,mat,lift=0.1){
  const verts=[],idx=[],uvs=[];
  pts.forEach((p,i)=>{const q=pts[Math.min(i+1,pts.length-1)],o=pts[Math.max(i-1,0)];
   const dx=q.x-o.x,dz=q.z-o.z,l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;
   verts.push(p.x+nx*width/2,p.y+lift,p.z+nz*width/2,p.x-nx*width/2,p.y+lift,p.z-nz*width/2);
   uvs.push(0,i*0.4,1,i*0.4);
   if(i>0){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}});
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;group.add(m);return m;}
 function house(x,z,y,rot,s=1,wallMat=M.wall,roofMat=M.roof){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;g.scale.setScalar(s);group.add(g);
  box(6,3.6,5,wallMat,0,1.8,0,g);
  const roof=mesh(new THREE.ConeGeometry(4.6,2.6,4),roofMat,0,4.9,0,g);roof.rotation.y=Math.PI/4;roof.scale.set(1,1,0.82);
  box(1.1,2.2,0.18,M.wood,0,1.1,2.55,g);
  for(const dx of[-1.9,1.9])box(1.1,1.1,0.16,M.win,dx,2.1,2.55,g);
  box(0.7,1.8,0.7,M.rock,1.9,4.6,-1.2,g);return g;}
 function buildCastleVillage(){
  const cx=TX-52,cz=TZ-48,cy=30; // plateau
  for(const[dx,dz,h]of[[-13,-10,17],[13,-10,15],[-13,10,14],[13,10,18]]){
   cyl(3.2,3.8,h,M.rock,cx+dx,cy+h/2,cz+dz,group,16);
   mesh(new THREE.ConeGeometry(4.3,5.5,16),new THREE.MeshStandardMaterial({color:0x3a4a6e,roughness:0.8}),cx+dx,cy+h+2.7,cz+dz);
   box(0.18,3.4,0.18,M.wood,cx+dx,cy+h+6.4,cz+dz);
   const flag=box(2.2,1.1,0.08,new THREE.MeshStandardMaterial({color:0xc83a4a,side:THREE.DoubleSide}),cx+dx+1.15,cy+h+7.3,cz+dz);
   flags.push(flag);}
  box(29,8,2,M.rock,cx,cy+4,cz-10);box(29,8,2,M.rock,cx,cy+4,cz+10);
  box(2,8,22,M.rock,cx-13,cy+4,cz);box(2,8,22,M.rock,cx+13,cy+4,cz);
  box(13,13,11,M.wall,cx,cy+6.5,cz);mesh(new THREE.ConeGeometry(9.5,6,4),M.roof,cx,cy+16,cz).rotation.y=Math.PI/4;
  box(4.4,6,1,M.darkSteel,cx,cy+3,cz+10.6);
  for(let i=0;i<10;i++)box(1.6,1.8,0.4,M.rock,cx-13+i*2.9,cy+8.8,cz+10);
  label('MOUNTAIN CASTLE',cx,cy+25,cz,1);
  // village on valley terraces
  for(let i=0;i<14;i++){const lx=-58+i*7.5+(rnd()-0.5)*3,lz=30+Math.sin(i*1.7)*9+(rnd()-0.5)*4;
   const x=TX+lx,z=TZ+lz;house(x,z,H(x,z),rnd()*0.8-0.4,0.85+rnd()*0.5);}
  label('VALLEY VILLAGE',TX-8,H(TX-8,TZ+34)+11,TZ+34,0.85);}
 const flags=[],cabins=[];
 function buildCableCar(){
  const a=V3(TX+58,H(TX+58,TZ+44)+2,TZ+44),b=V3(TX-46,36,TZ-42);
  const towers=[];
  for(let i=0;i<=4;i++){const t=i/4,p=a.clone().lerp(b,t);p.y=Math.max(H(p.x,p.z),p.y)+11;
   towers.push(p);cyl(0.5,0.9,12,M.steel,p.x,p.y-5,p.z);box(5.4,0.5,0.5,M.steel,p.x,p.y+0.6,p.z);}
  const lineMat=new THREE.LineBasicMaterial({color:0x222831});
  for(const off of[-2.4,2.4]){const pts=towers.map(p=>V3(p.x+off,p.y+0.6,p.z));
   group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(
    new THREE.CatmullRomCurve3(pts).getPoints(60)),lineMat));}
  for(let i=0;i<4;i++){const g=new THREE.Group();group.add(g);
   box(0.22,2.4,0.22,M.darkSteel,0,1.6,0,g);
   box(2.6,2.5,2.4,new THREE.MeshStandardMaterial({color:[0xc83a4a,0x2a7ac8,0xe8a83a,0x3aa86e][i],roughness:0.45,metalness:0.3}),0,-0.4,0,g);
   box(2.7,1,2.5,M.glass,0,0.25,0,g);
   cabins.push({g,a,b,off:i%2?2.4:-2.4,phase:i*0.27,dir:i%2?1:-1});}
  label('CABLE CAR',TX+6,52,TZ+2,0.85);}

 // ---------- vegetation / animals ----------
 const birds=[],butterflies=[];
 function scatterNature(){
  const trunkGeo=new THREE.CylinderGeometry(0.22,0.34,2.2,7);
  const pineGeo=new THREE.ConeGeometry(1.7,5.4,9);
  const leafMat=new THREE.MeshStandardMaterial({color:0x3f7038,roughness:0.92});foliageMats.push(leafMat);
  const pineMat=new THREE.MeshStandardMaterial({color:0x2e5c3e,roughness:0.92});
  const N=420,trunks=new THREE.InstancedMesh(trunkGeo,M.wood,N),
   pines=new THREE.InstancedMesh(pineGeo,pineMat,N),
   blobs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2,1),leafMat,N);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  let placed=0,guard=0;
  while(placed<N&&guard++<6000){const lx=(rnd()-0.5)*164,lz=(rnd()-0.5)*164;
   const h=heightAt(lx,lz);if(h<1.4||h>34)continue;
   if(Math.abs(lz-Math.sin(lx*0.02)*26)<6)continue;
   const x=TX+lx,z=TZ+lz,s=0.8+rnd()*1.1;
   e.set(0,rnd()*6.28,0);q.setFromEuler(e);
   m4.compose(V3(x,h+1.1*s,z),q,V3(s,s,s));trunks.setMatrixAt(placed,m4);
   m4.compose(V3(x,h+(2.2+2.7)*s,z),q,V3(s,s,s));pines.setMatrixAt(placed,m4);
   m4.compose(V3(x+3.2,h+3.4*s,z+1.5),q,V3(s,s*0.85,s));blobs.setMatrixAt(placed,m4);
   placed++;}
  trunks.count=pines.count=blobs.count=placed;
  trunks.castShadow=pines.castShadow=blobs.castShadow=true;
  group.add(trunks,pines,blobs);
  // flowers + grass tufts (instanced crosses read as colour dots at range)
  const fl=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22,0),
   new THREE.MeshStandardMaterial({roughness:0.8}),600);
  const col=new THREE.Color();
  for(let i=0;i<600;i++){const lx=(rnd()-0.5)*150,lz=18+rnd()*58,h=heightAt(lx,lz);
   m4.compose(V3(TX+lx,h+0.35,TZ+lz),q,V3(1,1,1));fl.setMatrixAt(i,m4);
   fl.setColorAt(i,col.setHex([0xff7ab0,0xffd23a,0xffffff,0xb78aff,0xff8a5a][i%5]));}
  group.add(fl);
  // rocks / cliffs boulders
  const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4,0),M.rock,140);
  for(let i=0;i<140;i++){const lx=(rnd()-0.5)*168,lz=(rnd()-0.5)*168,h=heightAt(lx,lz),s=0.5+rnd()*2.2;
   e.set(rnd()*3,rnd()*3,rnd()*3);q.setFromEuler(e);
   m4.compose(V3(TX+lx,h+0.4,TZ+lz),q,V3(s,s*0.75,s));rocks.setMatrixAt(i,m4);}
  rocks.castShadow=true;group.add(rocks);
  // birds flock + butterflies
  const birdMat=new THREE.MeshBasicMaterial({color:0x2a3440,side:THREE.DoubleSide});
  for(let i=0;i<26;i++){const g=new THREE.Group();
   const w1=mesh(new THREE.PlaneGeometry(1.5,0.42),birdMat,-0.72,0,0,g);
   const w2=mesh(new THREE.PlaneGeometry(1.5,0.42),birdMat,0.72,0,0,g);
   w1.castShadow=w2.castShadow=false;group.add(g);
   birds.push({g,w1,w2,phase:rnd()*6.28,r:34+rnd()*46,h:38+rnd()*26,speed:0.14+rnd()*0.1,cx:TX+20,cz:TZ+30});}
  for(let i=0;i<22;i++){const g=new THREE.Group();
   const mat=new THREE.MeshBasicMaterial({color:[0xffa8d8,0xffd23a,0x9ad6ff][i%3],side:THREE.DoubleSide});
   const w1=mesh(new THREE.PlaneGeometry(0.34,0.26),mat,-0.17,0,0,g);
   const w2=mesh(new THREE.PlaneGeometry(0.34,0.26),mat,0.17,0,0,g);
   w1.castShadow=w2.castShadow=false;group.add(g);
   butterflies.push({g,w1,w2,phase:rnd()*6.28,cx:TX+(rnd()-0.5)*90,cz:TZ+34+rnd()*30});}
  return{trees:placed};}

 // ---------- port / shipyard / cruise terminal (SE harbour) ----------
 const cranes=[],buoys=[],movers=[];
 function container(x,y,z,rot,col,parent=group){
  const m=box(6.1,2.6,2.44,new THREE.MeshStandardMaterial({map:containerTex(col),roughness:0.62,metalness:0.35}),x,y,z,parent);
  m.rotation.y=rot;return m;}
 function gantryCrane(x,z,rot=0){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;group.add(g);
  for(const[dx,dz]of[[-9,-7],[9,-7],[-9,7],[9,7]])box(1.3,26,1.3,M.steel,dx,13,dz,g);
  box(21,1.6,1.6,M.steel,0,26.5,-7,g);box(21,1.6,1.6,M.steel,0,26.5,7,g);
  box(1.6,1.4,44,M.rust,0,27.6,4,g); // boom over water
  box(4,3,4,M.win,0,24.6,-7,g);
  const trolley=new THREE.Group();trolley.position.set(0,26.6,10);g.add(trolley);
  box(3,1.2,3,M.darkSteel,0,0,0,trolley);
  const cable=cyl(0.07,0.07,13,M.darkSteel,0,-6.5,0,trolley);
  const load=container(0,-14.6,0,Math.PI/2,'#2a7ac8',trolley);
  cranes.push({trolley,load,cable,phase:rnd()*6.28});return g;}
 function ship(x,z,rot,len,beam,hullMat,cruise=false){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;group.add(g);
  const hull=box(len,5,beam,hullMat,0,1.2,0,g);
  const bow=mesh(new THREE.CylinderGeometry(beam/2,beam/2*0.55,5,3,1),hullMat,len/2+beam*0.32,1.2,0,g);
  bow.rotation.y=Math.PI;bow.scale.set(1.5,1,1);
  box(len*0.96,0.7,beam*0.94,M.darkSteel,0,4,0,g);
  if(cruise){
   for(let d=0;d<5;d++)box(len*(0.86-d*0.07),3.1,beam*(0.82-d*0.05),d%2?M.win:M.white,-len*0.02,6+d*3.15,0,g);
   box(len*0.3,3.4,beam*0.6,M.glass,len*0.22,22.4,0,g);
   for(const dx of[-len*0.22,len*0.05]){cyl(2.2,2.6,7,M.hullRed,dx,24,0,g,16);
    cyl(2.3,2.3,1.4,M.darkSteel,dx,27.6,0,g,16);}
   for(let i=0;i<8;i++)for(const s of[-1,1]){
    const boat=capsuleBoat(4.6,1.5,0xe87a2a);boat.position.set(-len*0.34+i*len*0.095,10.6,s*(beam/2+0.4));g.add(boat);}
   const pool=mesh(new THREE.CircleGeometry(5,24),M.water,-len*0.3,21.9,0,g);pool.rotation.x=-Math.PI/2;
   label('REBORN OF THE SEAS',0,33,0,1.15,'#bfe8ff').position.set(x,33,z);
  }else{
   const cols=['#c84a3a','#2a7ac8','#3aa86e','#e8a83a','#7a5ac8','#c86a9a'];
   for(let i=0;i<7;i++)for(let j=0;j<3;j++)for(let k=0;k<2;k++)
    container(-len*0.36+i*6.5,5.7+k*2.7,-beam/3+j*beam/3,0,cols[(i+j+k)%6],g);
   box(9,13,beam*0.8,M.win,-len*0.44,10.5,0,g);
   cyl(1.8,2.2,6,M.darkSteel,-len*0.44,19.5,0,g,14);}
  movers.push({g,y0:0,phase:rnd()*6.28,bob:0.14});return g;}
 function capsuleBoat(len,r,col){
  const g=new THREE.Group();
  const m=mesh(new THREE.CapsuleGeometry(r,len,4,10),
   new THREE.MeshStandardMaterial({color:col,roughness:0.55}),0,0,0,g);
  m.rotation.z=Math.PI/2;box(len*0.8,0.5,r*1.5,M.white,0,r*0.75,0,g);return g;}
 function buildPort(){
  // quay + piers + breakwater
  box(190,2.4,34,M.concrete,150,1,214);
  box(190,0.25,3,M.asphalt,150,2.35,200);
  for(let i=0;i<5;i++)box(7,2,42,M.concrete,82+i*34,0.9,238);
  for(let i=0;i<26;i++){const a=-0.25+i*0.055,x=150+Math.sin(a)*118,z=214+Math.cos(a)*62;
   const r=mesh(new THREE.DodecahedronGeometry(3.4+rnd()*2,0),M.rock,x,0.6,z);
   r.rotation.set(rnd()*3,rnd()*3,0);}
  cyl(1.6,2.2,11,M.white,262,5.5,252,group,14);
  cyl(1.7,1.7,2.4,new THREE.MeshStandardMaterial({color:0xc83a3a,emissive:0x881111,emissiveIntensity:0.7}),262,12,252,group,14);
  label('BREAKWATER',238,13,262,0.8);
  gantryCrane(112,224,0);gantryCrane(150,224,0);gantryCrane(188,224,0);
  const cols=['#c84a3a','#2a7ac8','#3aa86e','#e8a83a','#7a5ac8','#c86a9a','#3a9aa8'];
  for(let i=0;i<46;i++){const x=76+(i%12)*12.5,z=204+Math.floor(i/12)*6.4;
   container(x,3.5+(i%3)*2.65,z,(rnd()-0.5)*0.05,cols[i%7]);}
  // warehouses
  for(let i=0;i<3;i++){const x=96+i*46,z=192;
   box(38,11,20,M.win,x,5.5,z);
   const roof=mesh(new THREE.CylinderGeometry(10.4,10.4,38,3,1),M.roof,x,13.4,z);
   roof.rotation.z=Math.PI/2;roof.rotation.y=Math.PI;roof.scale.set(1,1,0.55);
   label(['WAREHOUSE A','WAREHOUSE B','COLD STORE'][i],x,19,z,0.75);}
  ship(128,252,0.04,86,17,M.hullBlue,false);
  ship(214,258,-0.03,104,21,M.white,true);
  // cruise terminal + gangway
  box(64,13,24,M.glass,214,6.5,206);box(68,1.6,28,M.white,214,13.8,206);
  for(let i=0;i<9;i++)cyl(0.7,0.7,13,M.steel,186+i*7,6.5,219);
  const gang=box(3,2.4,26,M.white,196,9,232);gang.rotation.x=0.16;
  label('CRUISE TERMINAL',214,19,206,1);
  // shipyard: dry dock, hull on blocks, gantry, scaffolding
  box(58,1.4,30,M.concrete,92,0.7,246);
  box(58,7,2.4,M.concrete,92,3.5,232);box(58,7,2.4,M.concrete,92,3.5,260);
  box(2.4,7,30,M.concrete,64,3.5,246);
  const hullG=new THREE.Group();hullG.position.set(94,3.4,246);group.add(hullG);
  box(46,6.5,13,M.hullRed,0,3.2,0,hullG);
  const bow2=mesh(new THREE.CylinderGeometry(6.5,3.4,6.5,3,1),M.hullRed,26.5,3.2,0,hullG);
  bow2.rotation.y=Math.PI;bow2.scale.set(1.4,1,1);
  for(let i=0;i<9;i++)box(2.2,3.4,2.2,M.wood,72+i*5.2,1.7,246);
  for(const dx of[-24,24])box(1.6,30,1.6,M.rust,92+dx,15,246);
  box(52,2,2.4,M.rust,92,30.6,246);
  const hook=cyl(0.08,0.08,15,M.darkSteel,104,22.6,246);box(7,2.6,2.4,M.steel,104,14.4,246);
  for(let i=0;i<12;i++){const x=70+i*4.2;box(0.22,10,0.22,M.steel,x,5,237.6);box(0.22,10,0.22,M.steel,x,5,254.4);}
  box(48,0.3,1.6,M.wood,92,10.2,237.6);box(48,0.3,1.6,M.wood,92,10.2,254.4);
  label('SHIPYARD',92,36,246,1);
  label('PORT OF REBORN',150,42,222,1.2);
  for(let i=0;i<10;i++){const b=capsuleBoat(3.4,0.9,i%2?0xc83a3a:0xe8a83a);
   b.position.set(66+i*21,0.4,272+(i%3)*7);group.add(b);
   buoys.push({g:b,phase:rnd()*6.28});}
  // harbour lamps
  for(let i=0;i<12;i++){const x=66+i*15;cyl(0.16,0.22,7,M.darkSteel,x,5.6,199);
   mesh(new THREE.SphereGeometry(0.42,10,8),
    new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xffaa33,emissiveIntensity:1.6}),x,9.3,199);}
  return{cranes:cranes.length};}

 // ---------- showroom: interiors / clothing / weapons / vehicles (CC0 place) ----------
 async function buildShowroom(){
  const cx=70,cz=-150;
  box(74,0.7,44,M.concrete,cx,0.35,cz);
  box(74,0.25,44,new THREE.MeshStandardMaterial({color:0x8a6a4a,roughness:0.8}),cx,0.8,cz);
  for(const dx of[-36,36])box(1,13,44,M.glass,cx+dx,7,cz);
  box(74,13,1,M.glass,cx,7,cz-22);
  box(76,1.2,46,M.white,cx,13.8,cz);
  label('INTERIORS · CLOTHING · WEAPONS · VEHICLES',cx,18,cz,0.95);
  const picks=[
   ['furniture-kit/beddouble',-28,-14,0.4,2.2],['furniture-kit/bookcaseopen',-20,-17,0,2.4],
   ['furniture-kit/chair',-14,-12,2.6,1.2],['furniture-kit/cabinettelevision',-8,-17,0,1.6],
   ['mini-shop/clothing-rack',2,-15,0,2.2],['mini-shop/clothing-table',8,-13,0.4,1.8],
   ['mini-shop/shelf-boxes',14,-17,0,2.4],['mini-arcade/arcade-machine',20,-16,0,2.2],
   ['mini-arcade/air-hockey',27,-12,0.5,1.6],
   ['blaster-kit/blaster-a',-24,2,1.2,1.3],['blaster-kit/blaster-e',-19,2,1.2,1.3],
   ['blaster-kit/blaster-j',-14,2,1.2,1.3],['fantasy-town-kit/blade',-9,2,1.2,1.6],
   ['racing-kit/racecarred',2,6,0.5,3.6],['racing-kit/racecarwhite',11,6,0.5,3.6],
   ['toy-car-kit/vehicle-monster-truck',21,6,-0.4,4.2],['toy-car-kit/vehicle-truck',30,4,-0.4,4.2],
   ['prototype-kit/animal-horse',-30,10,1.1,2.0],['prototype-kit/animal-dog',-24,13,1.1,1.1],
   ['mini-forest/tree-high',32,-16,0,6],['nature-kit/bridge-stone',-32,-2,1.57,4]];
  let placed=0;
  if(cc0&&cc0.place){await Promise.all(picks.map(async([id,dx,dz,rot,target])=>{
   const entry={cat:'Extras',label:id,pack:id.split('/')[0],file:'packs/'+id+'.glb',target};
   try{const o=await cc0.place(entry,group,cx+dx,cz+dz,rot,1,true);
    o.position.y=0.95;o.visible=true;placed++;}catch(e){console.warn('showroom',id,e);}}));}
  return{showroomPlaced:placed};}

 // ---------- synth audio / music / SFX (own code, no files) ----------
 const audio={ctx:null,master:null,ambNodes:[],musicTimer:null,
  ensure(){if(this.ctx)return true;
   try{this.ctx=new (window.AudioContext||window.webkitAudioContext)();
    this.master=this.ctx.createGain();this.master.gain.value=0.5;
    this.master.connect(this.ctx.destination);return true;}catch(e){return false;}},
  tone(f,dur=0.4,type='sine',vol=0.2,slide=0){if(!this.ensure())return;
   const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
   o.type=type;o.frequency.setValueAtTime(f,t);
   if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+dur);
   g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
   o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+0.05);},
  noise(dur=0.6,vol=0.25,fc=800){if(!this.ensure())return;
   const t=this.ctx.currentTime,len=this.ctx.sampleRate*dur,
    buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate),d=buf.getChannelData(0);
   for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
   const src=this.ctx.createBufferSource();src.buffer=buf;
   const f=this.ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=fc;
   const g=this.ctx.createGain();g.gain.value=vol;
   src.connect(f);f.connect(g);g.connect(this.master);src.start(t);},
  sfx(kind){if(!this.ensure())return;
   if(this.ctx.state==='suspended')this.ctx.resume();
   if(kind==='magic'){[880,1174,1568,2093].forEach((f,i)=>setTimeout(()=>this.tone(f,0.7,'sine',0.14),i*90));}
   else if(kind==='thunder'){this.noise(1.6,0.5,220);setTimeout(()=>this.noise(2.2,0.35,140),180);}
   else if(kind==='splash'){this.noise(0.7,0.3,1400);}
   else if(kind==='horn'){this.tone(146,1.4,'sawtooth',0.16);this.tone(220,1.4,'sawtooth',0.1);}
   else if(kind==='click'){this.tone(1200,0.08,'square',0.08);}
   else if(kind==='whoosh'){this.noise(0.45,0.22,2400);}
   else if(kind==='boom'){this.noise(1.1,0.55,160);this.tone(55,1,'sine',0.4,-25);}
   else if(kind==='levelup'){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>this.tone(f,0.5,'triangle',0.18),i*110));}
   return kind;},
  ambience(kind){this.stopAmbience();if(kind==='off'||!this.ensure())return kind;
   if(this.ctx.state==='suspended')this.ctx.resume();
   const t=this.ctx.currentTime,len=this.ctx.sampleRate*3,
    buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate),d=buf.getChannelData(0);
   let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+0.03*w)/1.03;d[i]=last*3.2;}
   const src=this.ctx.createBufferSource();src.buffer=buf;src.loop=true;
   const f=this.ctx.createBiquadFilter();f.type='lowpass';
   f.frequency.value=kind==='sea'?520:kind==='rain'?2600:kind==='forest'?900:420;
   const g=this.ctx.createGain();g.gain.value=kind==='rain'?0.16:0.22;
   const lfo=this.ctx.createOscillator(),lg=this.ctx.createGain();
   lfo.frequency.value=kind==='sea'?0.09:0.05;lg.gain.value=0.09;
   lfo.connect(lg);lg.connect(g.gain);
   src.connect(f);f.connect(g);g.connect(this.master);src.start(t);lfo.start(t);
   this.ambNodes=[src,lfo];
   if(kind==='forest'||kind==='sea'){const chirp=()=>{if(!this.ambNodes.length)return;
     this.tone(2400+Math.random()*1400,0.16,'sine',0.045,700);
     this.musicTimer=setTimeout(chirp,900+Math.random()*2600);};chirp();}
   return kind;},
  stopAmbience(){this.ambNodes.forEach(n=>{try{n.stop();}catch(e){}});this.ambNodes=[];
   if(this.musicTimer)clearTimeout(this.musicTimer);},
  music(on){this.stopAmbience();if(!on||!this.ensure())return on;
   if(this.ctx.state==='suspended')this.ctx.resume();
   const chords=[[261,329,392],[220,261,329],[174,220,261],[196,246,293]];let i=0;
   const play=()=>{if(!this.ambNodes.length&&i>0)return;
    chords[i%4].forEach(f=>this.tone(f,3.4,'triangle',0.07));
    this.tone(chords[i%4][0]*2,1.6,'sine',0.05);i++;
    this.musicTimer=setTimeout(play,3200);};
   this.ambNodes=[{stop:()=>{}}];play();return on;}};

 // ---------- mini physics / destruction ----------
 const bodies=[];
 function physicsStack(cx=34,cz=-118){
  clearBodies();
  const cols=[0xc84a3a,0x2a7ac8,0xe8a83a,0x3aa86e];
  for(let lvl=0;lvl<5;lvl++)for(let i=0;i<5-lvl;i++){
   const m=box(2,2,2,new THREE.MeshStandardMaterial({color:cols[(lvl+i)%4],roughness:0.7}),
    cx+(i-(4-lvl)/2)*2.06,1.05+lvl*2.05,cz);
   bodies.push({m,vx:0,vy:0,vz:0,avx:0,avz:0,rest:true,r:1.15});}
  label('PHYSICS / DESTRUCTION',cx,15,cz,0.85);
  return{bodies:bodies.length};}
 function clearBodies(){bodies.forEach(b=>group.remove(b.m));bodies.length=0;}
 function physicsDrop(){const m=mesh(new THREE.SphereGeometry(1.5,20,16),
   new THREE.MeshStandardMaterial({color:0x39424c,metalness:0.85,roughness:0.3}),34,17,-118);
  bodies.push({m,vx:3.5,vy:0,vz:0.6,avx:0,avz:-2,rest:false,r:1.5});audio.sfx('whoosh');
  return{bodies:bodies.length};}
 function physicsExplode(x=34,y=3,z=-118){burst('explosion',x,y,z,340);audio.sfx('boom');flash=0.7;
  bodies.forEach(b=>{const dx=b.m.position.x-x,dy=b.m.position.y-y,dz=b.m.position.z-z;
   const d=Math.max(2,Math.hypot(dx,dy,dz)),f=95/(d*d);
   b.vx+=dx/d*f*3;b.vy+=Math.abs(dy/d)*f*2.4+3;b.vz+=dz/d*f*3;
   b.avx=(rnd()-0.5)*7;b.avz=(rnd()-0.5)*7;b.rest=false;});
  return{bodies:bodies.length};}
 function tickPhysics(dt){
  for(const b of bodies){if(b.rest)continue;const p=b.m.position;
   b.vy-=22*dt;p.x+=b.vx*dt;p.y+=b.vy*dt;p.z+=b.vz*dt;
   b.m.rotation.x+=b.avx*dt;b.m.rotation.z+=b.avz*dt;
   const inTopo=Math.abs(p.x-TX)<92&&Math.abs(p.z-TZ)<92;
   const inWater=(p.z>232&&p.x>40)||((p.x-150)**2/961+(p.z-120)**2/484<1);
   const floor=inWater?0.55+b.r*0.35:Math.max(b.r,(inTopo?H(p.x,p.z):0)+b.r);
   if(p.y<floor){p.y=floor;b.vy=inWater?b.vy*0.86:-b.vy*0.42;b.vx*=0.72;b.vz*=0.72;b.avx*=0.6;b.avz*=0.6;
    if(Math.abs(b.vy)<0.7&&Math.hypot(b.vx,b.vz)<0.5)b.rest=true;}}
  for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
   const a=bodies[i],b=bodies[j],pa=a.m.position,pb=b.m.position;
   const dx=pb.x-pa.x,dy=pb.y-pa.y,dz=pb.z-pa.z,d=Math.hypot(dx,dy,dz),min=a.r+b.r;
   if(d>0.01&&d<min){const push=(min-d)/2,nx=dx/d,ny=dy/d,nz=dz/d;
    if(!a.rest){pa.x-=nx*push;pa.y-=ny*push;pa.z-=nz*push;}
    if(!b.rest){pb.x+=nx*push;pb.y+=ny*push;pb.z+=nz*push;}
    const rvx=b.vx-a.vx,rvy=b.vy-a.vy,rvz=b.vz-a.vz,dot=rvx*nx+rvy*ny+rvz*nz;
    if(dot<0){a.vx+=dot*nx*0.8;a.vy+=dot*ny*0.8;a.vz+=dot*nz*0.8;
     b.vx-=dot*nx*0.8;b.vy-=dot*ny*0.8;b.vz-=dot*nz*0.8;a.rest=b.rest=false;}}}}

 async function build(){
  if(built){group.visible=true;return statsData;}
  const topo=buildTopography();const port=buildPort();
  const show=await buildShowroom();physicsStack();
  built=true;group.visible=true;
  statsData={...topo,...port,...show,craneCount:cranes.length,cabins:cabins.length,
   birds:birds.length,flags:flags.length};
  onStatus('✨ Extras ready — sky/seasons, magic, topography+infrastructure, port/shipyard/cruise, showroom, audio, physics.');
  return statsData;}
 function setSky(on){skyState.enabled=!!on;
  sky.visible=stars.visible=!!on;clouds.forEach(c=>c.visible=!!on);
  rainbow.visible=!!on&&skyState.hour>8&&skyState.hour<17;
  if(on)applySky();return skyState;}
 function tick(t,dt){
  if(skyState.auto&&skyState.enabled){skyState.hour=(skyState.hour+dt*0.12)%24;applySky();}
  clouds.forEach((c,i)=>{c.position.x+=dt*(1.6+i%5*0.35);if(c.position.x>520)c.position.x=-520;});
  // particles
  let alive=0;
  for(let i=0;i<PN;i++){const p=parts[i];if(p.life<=0)continue;alive++;
   p.life-=dt;p.vy+=p.g*dt;
   pPos[i*3]+=p.vx*dt;pPos[i*3+1]+=p.vy*dt;pPos[i*3+2]+=p.vz*dt;
   if(p.life<=0)pPos[i*3+1]=-50;}
  if(alive)pGeo.attributes.position.needsUpdate=true;
  for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;
   const s=1+r.t*16;r.ring.scale.set(s,s,1);r.ring.material.opacity=Math.max(0,0.9-r.t*1.1);
   if(r.t>0.9){group.remove(r.ring);rings.splice(i,1);}}
  if(flash>0){flash=Math.max(0,flash-dt*3.2);boltMat.opacity=flash;
   if(skyState.enabled)sun.intensity+=flash*2.4;}
  flags.forEach((f,i)=>{f.rotation.y=Math.sin(t*3.1+i)*0.34;f.scale.x=1+Math.sin(t*5+i)*0.08;});
  cabins.forEach(c=>{const u=((t*0.016+c.phase)%1),uu=c.dir>0?u:1-u;
   const p=c.a.clone().lerp(c.b,uu);p.y=Math.max(H(p.x,p.z),p.y)+10.4-Math.sin(uu*Math.PI)*2.2;
   c.g.position.set(p.x+c.off,p.y-3.4,p.z);});
  cranes.forEach((c,i)=>{const u=Math.sin(t*0.22+c.phase);
   c.trolley.position.z=8+u*15;c.load.position.y=-14.6+Math.sin(t*0.22+c.phase+1.2)*3.4;
   c.cable.scale.y=1-Math.sin(t*0.22+c.phase+1.2)*0.26;});
  buoys.forEach(b=>{b.g.position.y=0.4+Math.sin(t*1.5+b.phase)*0.32;
   b.g.rotation.z=Math.sin(t*1.2+b.phase)*0.14;});
  movers.forEach(m=>{m.g.position.y=m.y0+Math.sin(t*0.55+m.phase)*m.bob;
   m.g.rotation.z=Math.sin(t*0.42+m.phase)*0.006;});
  birds.forEach(b=>{const a=t*b.speed+b.phase;
   b.g.position.set(b.cx+Math.cos(a)*b.r,b.h+Math.sin(t*0.9+b.phase)*2.4,b.cz+Math.sin(a)*b.r);
   b.g.rotation.y=-a;const flap=Math.sin(t*9+b.phase)*0.65;
   b.w1.rotation.z=flap;b.w2.rotation.z=-flap;});
  butterflies.forEach(b=>{b.g.position.set(
    b.cx+Math.sin(t*0.5+b.phase)*7,2.2+Math.sin(t*1.7+b.phase)*0.8,
    b.cz+Math.cos(t*0.37+b.phase)*6);
   const flap=Math.sin(t*16+b.phase)*0.9;b.w1.rotation.y=flap;b.w2.rotation.y=-flap;});
  tickPhysics(Math.min(dt,0.033));
  return{alive};}
 return{group,build,tick,burst,lightning,setSky,applySky,skyState,audio,
  physicsStack,physicsDrop,physicsExplode,heightAt:H,
  setTime:(h,auto)=>{skyState.hour=h;if(auto!==undefined)skyState.auto=auto;return applySky();},
  setSeason:s=>{skyState.season=s;return applySky();},
  setFog:v=>{skyState.fog=v;return applySky();},
  stats:()=>({...statsData,built,sky:{...skyState}})};}
