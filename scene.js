import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {POSES,EXPRESSIONS,blendExpression,autoBlink} from './rig-library.js';
import {buildVillage,buildCastle,buildPropRow,PROPS} from './scene-library.js';
import {WindField,RainSystem,RippleSystem,ExplosionSystem,HeatGlow} from './effects-library.js';
const W=1280,H=720;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xbfd9e8);
scene.fog=new THREE.Fog(0xbfd9e8,18,55);
const camera=new THREE.PerspectiveCamera(40,W/H,0.1,200);
const hemi=new THREE.HemisphereLight(0xdff2ff,0x4a6b3a,0.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2d8,2.6);
sun.castShadow=true;sun.shadow.mapSize.set(512,512);
sun.shadow.camera.left=-9;sun.shadow.camera.right=9;sun.shadow.camera.top=9;sun.shadow.camera.bottom=-9;sun.shadow.camera.far=60;
sun.shadow.bias=-0.0005;scene.add(sun);scene.add(sun.target);
const rim=new THREE.DirectionalLight(0x9fd8ff,0.7);rim.position.set(-6,4,-8);scene.add(rim);
const magicLight=new THREE.PointLight(0x7df9ff,0,9,1.6);scene.add(magicLight);
function canvasTex(size,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=2;return t;}
let _ts=13;const trnd=()=>{_ts=(_ts*16807)%2147483647;return _ts/2147483647;};
const grassTex=canvasTex(512,(g,n)=>{g.fillStyle='#4e7d3a';g.fillRect(0,0,n,n);
for(let i=0;i<26000;i++){const x=trnd()*n,y=trnd()*n,l=4+trnd()*9;g.strokeStyle=`hsl(${95+trnd()*35},${38+trnd()*30}%,${22+trnd()*24}%)`;g.beginPath();g.moveTo(x,y);g.lineTo(x+(trnd()-0.5)*3,y-l);g.stroke();}},60,20);
const pathTex=canvasTex(512,(g,n)=>{g.fillStyle='#a98f66';g.fillRect(0,0,n,n);
for(let i=0;i<9000;i++){g.fillStyle=`hsl(${32+trnd()*14},${24+trnd()*22}%,${34+trnd()*30}%)`;g.beginPath();g.ellipse(trnd()*n,trnd()*n,1+trnd()*5,1+trnd()*3,trnd()*3,0,7);g.fill();}},80,2);
const barkTex=canvasTex(256,(g,n)=>{g.fillStyle='#5b4230';g.fillRect(0,0,n,n);
for(let i=0;i<260;i++){const x=trnd()*n;g.strokeStyle=`hsl(24,${26+trnd()*22}%,${14+trnd()*20}%)`;g.lineWidth=1+trnd()*4;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+9*(trnd()-0.5),n*0.33,x+9*(trnd()-0.5),n*0.66,x+6*(trnd()-0.5),n);g.stroke();}},2,3);
const leafTex=canvasTex(256,(g,n)=>{g.fillStyle='#2c5c33';g.fillRect(0,0,n,n);
for(let i=0;i<5200;i++){const x=trnd()*n,y=trnd()*n;g.fillStyle=`hsl(${105+trnd()*40},${34+trnd()*34}%,${18+trnd()*26}%)`;g.beginPath();g.ellipse(x,y,2+trnd()*5,1+trnd()*2.4,trnd()*3,0,7);g.fill();}},3,3);
const clothTex=canvasTex(256,(g,n)=>{g.fillStyle='#ffffff';g.fillRect(0,0,n,n);
for(let y=0;y<n;y+=3){g.fillStyle=y%6?'rgba(0,0,0,0.05)':'rgba(255,255,255,0.06)';g.fillRect(0,y,n,1);}
for(let x=0;x<n;x+=3){g.fillStyle='rgba(0,0,0,0.035)';g.fillRect(x,0,1,n);}},4,4);
const M=(c,r=0.75,m=0,map=null)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:map||null});
const skin=M(0xf6cfae,0.6),hairM=M(0xe8d9a8,0.55),teal=M(0x2a7d76,0.85,0,clothTex),tealD=M(0x1d6a6e,0.85),
white=M(0xf4efe2,0.85,0,clothTex),brown=M(0x6b4a2f,0.85),gold=M(0xd9a441,0.35,0.65);
const groundMat=M(0xffffff,1,0,grassTex);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(240,80),groundMat);
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const path=new THREE.Mesh(new THREE.PlaneGeometry(240,2.4),M(0xffffff,1,0,pathTex));
path.rotation.x=-Math.PI/2;path.position.y=0.012;path.receiveShadow=true;scene.add(path);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const trunkM=M(0xffffff,1,0,barkTex),leafM=M(0xffffff,0.95,0,leafTex),leaf2M=M(0xd8ffd0,0.95,0,leafTex),rockM=M(0x8a8d90,1);
for(let i=0;i<52;i++){
  const x=-55+rnd()*115, side=rnd()<0.72?-1:1, z=side<0?-(3.8+rnd()*11):(9.5+rnd()*7), s=0.85+rnd()*1.15;
  const tree=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.13*s,0.26*s,2.4*s,14),trunkM);
  trunk.position.y=1.2*s;trunk.castShadow=false;trunk.receiveShadow=true;tree.add(trunk);
  for(let b=0;b<5;b++){
    const br=new THREE.Mesh(new THREE.CylinderGeometry(0.03*s,0.07*s,1.25*s,8),trunkM);
    const a=b/5*6.28+rnd();br.position.set(Math.cos(a)*0.42*s,(2.0+rnd()*0.8)*s,Math.sin(a)*0.42*s);
    br.rotation.set(Math.sin(a)*0.85,0,-Math.cos(a)*0.85);br.castShadow=false;tree.add(br);
  }
  for(let j=0;j<7;j++){
    const r=(0.85+rnd()*0.75)*s;
    const blob=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),j%2?leaf2M:leafM);
    const a=rnd()*6.28,rad=rnd()*0.95*s;
    blob.position.set(Math.cos(a)*rad,(2.9+rnd()*1.7)*s,Math.sin(a)*rad);
    blob.scale.y=0.82;blob.castShadow=false;blob.receiveShadow=true;tree.add(blob);
  }
  tree.position.set(x,0,z);tree.rotation.y=rnd()*6.28;scene.add(tree);
}
// modular library: village + castle backdrop, prop row along path
const libMats={bark:trunkM,leaf:leafM,leaf2:leaf2M,rock:rockM,cloth:clothTex};
const village=buildVillage(THREE,libMats,rnd,{houses:7,spread:17});
village.position.set(20,0,-19);scene.add(village);
const castle=buildCastle(THREE,libMats,rnd,{scale:0.9});
castle.position.set(-26,0,-27);scene.add(castle);
const propRow=buildPropRow(THREE,libMats,rnd,{xRange:[-28,32],z:-2.3,spacing:8});
scene.add(propRow);
const fence=PROPS.fence(THREE,libMats,rnd,14);fence.position.set(6,0,-2.5);scene.add(fence);
// instanced grass blades + path stones
{
  const blade=new THREE.ConeGeometry(0.016,0.30,5);blade.translate(0,0.15,0);
  const gm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
  const inst=new THREE.InstancedMesh(blade,gm,2600);
  const d=new THREE.Object3D(),col=new THREE.Color();
  for(let i=0;i<2600;i++){
    const side=rnd()<0.5?-1:1;
    d.position.set(-45+rnd()*95,0,side*(1.35+rnd()*7.5));
    d.rotation.set((rnd()-0.5)*0.35,rnd()*3,(rnd()-0.5)*0.35);
    const sc=0.7+rnd()*1.3;d.scale.set(sc,sc,sc);d.updateMatrix();
    inst.setMatrixAt(i,d.matrix);
    inst.setColorAt(i,col.setHSL(0.29+rnd()*0.06,0.5,0.24+rnd()*0.18));
  }
  inst.receiveShadow=true;scene.add(inst);
  const stone=new THREE.DodecahedronGeometry(0.09,1);
  const sinst=new THREE.InstancedMesh(stone,rockM,260);
  for(let i=0;i<260;i++){
    d.position.set(-45+rnd()*95,0.025,(rnd()-0.5)*2.1);
    d.rotation.set(rnd()*3,rnd()*3,rnd()*3);
    d.scale.set(1+rnd()*1.6,0.35,1+rnd());d.updateMatrix();sinst.setMatrixAt(i,d.matrix);
  }
  sinst.castShadow=true;sinst.receiveShadow=true;scene.add(sinst);
}
for(let i=0;i<60;i++){
  const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(0.14+rnd()*0.4,0),rockM);
  const side=rnd()<0.5?-1:1;
  rock.position.set(-50+rnd()*105,0.1,side*(1.8+rnd()*7));
  rock.rotation.set(rnd()*3,rnd()*3,rnd()*3);rock.castShadow=true;rock.receiveShadow=true;scene.add(rock);
}
const mountM=M(0x6f87a0,1);
for(let i=0;i<9;i++){
  const m=new THREE.Mesh(new THREE.ConeGeometry(9+rnd()*8,7+rnd()*7,5),mountM);
  m.position.set(-60+i*15+rnd()*6,2.6,-34-rnd()*10);scene.add(m);
}
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(2.6,32),
  new THREE.MeshBasicMaterial({color:0xfff3c4,fog:false,transparent:true,opacity:0.95}));
sunDisc.position.set(28,13,-48);scene.add(sunDisc);
const skyUni={top:{value:new THREE.Color(0x7fb6dd)},mid:{value:new THREE.Color(0xbfd9e8)},bot:{value:new THREE.Color(0xeef3e4)}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(90,32,18),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUni,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 bot;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=h>0.18?mix(mid,top,smoothstep(0.18,0.75,h)):mix(bot,mid,smoothstep(-0.08,0.18,h));gl_FragColor=vec4(c,1.0);}'}));
scene.add(sky);
const cloudTex=canvasTex(256,(g,n)=>{g.clearRect(0,0,n,n);
for(let i=0;i<46;i++){const x=40+trnd()*(n-80),y=90+trnd()*70,r=18+trnd()*42;
const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,0.55)');gr.addColorStop(1,'rgba(255,255,255,0)');
g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}});
cloudTex.wrapS=cloudTex.wrapT=THREE.ClampToEdgeWrapping;
const clouds=[];
for(let i=0;i<14;i++){
  const cl=new THREE.Mesh(new THREE.PlaneGeometry(16+rnd()*16,4.5+rnd()*3),
    new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:0.75,depthWrite:false,fog:false}));
  cl.position.set(-60+rnd()*120,15+rnd()*10,-42-rnd()*14);scene.add(cl);clouds.push(cl);
}
{
  const n=500,pos=new Float32Array(n*3),col=new Float32Array(n*3);
  const cols=[[1,0.75,0.85],[1,0.95,0.6],[0.85,0.8,1],[1,1,1]];
  for(let i=0;i<n;i++){const side=rnd()<0.5?-1:1;
    pos.set([-50+rnd()*105,0.09,side*(1.5+rnd()*6)],i*3);
    col.set(cols[i%4],i*3);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  scene.add(new THREE.Points(g,new THREE.PointsMaterial({size:0.09,vertexColors:true})));
}
const PET=260,petPos=new Float32Array(PET*3),petSeed=[];
for(let i=0;i<PET;i++)petSeed.push([rnd()*40-20,rnd()*3.2+0.2,rnd()*10-5,rnd()*6.28]);
const petGeo=new THREE.BufferGeometry();
petGeo.setAttribute('position',new THREE.BufferAttribute(petPos,3));
const petals=new THREE.Points(petGeo,new THREE.PointsMaterial({color:0xffd9e8,size:0.07,transparent:true,opacity:0.9}));
scene.add(petals);

// SKELETON anthropometric ratios H=1.65
const Ht=1.65;
const BONE={hipH:0.530*Ht,thigh:0.245*Ht,shank:0.246*Ht,ankleH:0.039*Ht,
  shoulderH:0.818*Ht,upperArm:0.188*Ht,forearm:0.146*Ht,hand:0.108*Ht,
  hipHalf:0.058*Ht,shoulderHalf:0.083*Ht,neck:0.055*Ht,head:0.130*Ht};
function joint(parent,x,y,z){const o=new THREE.Object3D();o.position.set(x,y,z);parent.add(o);return o;}
function limbMesh(parent,len,r1,r2,mat){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,len,20),mat);
  m.position.y=-len/2;m.castShadow=true;parent.add(m);return m;
}
function ball(parent,r,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,36,26),mat);
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;
}
const root=new THREE.Group();scene.add(root);
const pelvis=joint(root,0,BONE.hipH,0);
ball(pelvis,0.145,white,0,0.02,0,0.95,0.72,1.25);
const waist=joint(pelvis,0,0.10,0);
const chest=joint(waist,0,BONE.shoulderH-BONE.hipH-0.10,0);
{
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.135,0.105,BONE.shoulderH-BONE.hipH,28),white);
  torso.position.y=-(BONE.shoulderH-BONE.hipH)/2+0.02;torso.scale.z=1.35;torso.castShadow=true;chest.add(torso);
  const vest=new THREE.Mesh(new THREE.CylinderGeometry(0.145,0.115,0.26,28),teal);
  vest.position.y=-0.13;vest.scale.z=1.35;vest.castShadow=true;chest.add(vest);
  const belt=new THREE.Mesh(new THREE.TorusGeometry(0.125,0.022,8,20),brown);
  belt.rotation.x=Math.PI/2;belt.position.y=-(BONE.shoulderH-BONE.hipH)+0.06;belt.scale.set(1,1.3,1);chest.add(belt);
  ball(chest,0.05,gold,0.10,-0.10,0);
}
{
  const skirtMat=teal.clone();skirtMat.side=THREE.DoubleSide;
  const skirt=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.27,0.33,36,4,true),skirtMat);
  skirt.position.y=-0.14;skirt.scale.z=1.15;skirt.castShadow=true;pelvis.add(skirt);
}
{const trim=new THREE.Mesh(new THREE.TorusGeometry(0.272,0.014,10,40),gold);
trim.rotation.x=Math.PI/2;trim.position.y=-0.305;trim.scale.set(1,1.15,1);pelvis.add(trim);
const collar=new THREE.Mesh(new THREE.TorusGeometry(0.085,0.018,10,28),gold);
collar.rotation.x=Math.PI/2;collar.position.y=0.035;chest.add(collar);}
const neck=joint(chest,0,0.045,0);
{const n=limbMesh(neck,BONE.neck,0.045,0.04,skin);n.position.y=BONE.neck/2;}
const head=joint(neck,0,BONE.neck+BONE.head*0.42,0);
ball(head,BONE.head*0.5,skin,0,0,0,0.92,1.05,0.88);
for(const s of[-1,1]){
  const ear=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.20,8),skin);
  ear.position.set(-0.01,0.035,s*0.13);ear.rotation.x=s*1.85;ear.castShadow=true;head.add(ear);
  ball(head,0.021,M(0xffffff,0.25),0.082,0.012,s*0.042,0.55,1.3,0.95);
  ball(head,0.0135,M(0xb06a00,0.2),0.094,0.012,s*0.042,0.5,1.25,0.85);
  ball(head,0.006,M(0x1a1208,0.2),0.100,0.012,s*0.042,0.5,1.2,0.8);
  const lock=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.016,0.34,8),hairM);
  lock.position.set(0.01,-0.13,s*0.105);lock.rotation.x=s*0.10;lock.castShadow=true;head.add(lock);
}
ball(head,BONE.head*0.54,hairM,-0.028,0.045,0,0.98,1.02,0.95);
ball(head,0.085,hairM,0.045,0.085,0,0.9,0.62,1.15);
// facial morph rig: eyelids, brows, mouth, cheeks (driven by EXPRESSIONS)
const face={lids:[],brows:[],cheeks:[]};
for(const sd of[-1,1]){
  const lid=ball(head,0.023,skin,0.084,0.030,sd*0.042,0.55,0.35,1.0);face.lids.push(lid);
  const brow=new THREE.Mesh(new THREE.CylinderGeometry(0.0045,0.0045,0.052,8),M(0x8a6f3c,0.7));
  brow.position.set(0.092,0.052,sd*0.044);brow.rotation.x=Math.PI/2;brow.castShadow=true;head.add(brow);face.brows.push(brow);
  const cheek=ball(head,0.026,M(0xf2a58e,0.65),0.068,-0.028,sd*0.058,0.45,0.7,1.0);face.cheeks.push(cheek);
}
ball(head,0.012,skin,0.098,-0.012,0,0.8,1.1,0.7); // nose
const mouth=new THREE.Mesh(new THREE.TorusGeometry(0.020,0.0045,8,20,Math.PI),M(0xb85a52,0.55));
mouth.position.set(0.090,-0.045,0);mouth.rotation.set(0,Math.PI/2,Math.PI);head.add(mouth);face.mouth=mouth;
// hair strands (tubes) over cap
for(let i=0;i<9;i++){
  const a=(i/8-0.5)*1.9;
  const curve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.055,0.105,Math.sin(a)*0.075),
    new THREE.Vector3(0.085,0.045,Math.sin(a)*0.098),
    new THREE.Vector3(0.045,-0.06-Math.abs(Math.sin(a))*0.05,Math.sin(a)*0.105)]);
  const strand=new THREE.Mesh(new THREE.TubeGeometry(curve,12,0.011,7),hairM);
  strand.castShadow=true;head.add(strand);
}
const braid=[];
for(let i=0;i<7;i++){const b=ball(scene,0.052-i*0.004,hairM);braid.push({m:b,p:new THREE.Vector3(),pp:new THREE.Vector3(),init:false});}
const CLOAK_X=7,CLOAK_Y=9,cloakGeo=new THREE.PlaneGeometry(0.52,0.95,CLOAK_X-1,CLOAK_Y-1);
const cloakMat=tealD.clone();cloakMat.side=THREE.DoubleSide;
const cloak=new THREE.Mesh(cloakGeo,cloakMat);cloak.castShadow=true;cloak.frustumCulled=false;scene.add(cloak);
const cloakP=[],cloakPP=[];
for(let i=0;i<CLOAK_X*CLOAK_Y;i++){cloakP.push(new THREE.Vector3());cloakPP.push(new THREE.Vector3());}
let cloakInit=false;
function buildArm(side){
  const sh=joint(chest,0,-0.02,side*BONE.shoulderHalf);
  ball(sh,0.062,teal);
  limbMesh(sh,BONE.upperArm,0.052,0.042,teal);
  const el=joint(sh,0,-BONE.upperArm,0);
  ball(el,0.04,skin);
  limbMesh(el,BONE.forearm,0.038,0.03,skin);
  const wr=joint(el,0,-BONE.forearm,0);
  ball(wr,0.042,skin,0,-BONE.hand*0.35,0,0.8,1.25,0.9);
  for(let f=0;f<4;f++){const fg=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.007,0.075,7),skin);
    fg.position.set(0.012,-BONE.hand*0.72,(f-1.5)*0.018);fg.rotation.z=0.18;fg.castShadow=true;wr.add(fg);}
  return {sh,el,wr,side};
}
const armL=buildArm(1),armR=buildArm(-1);
const staff=new THREE.Group();armR.wr.add(staff);
{
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.022,1.55,10),brown);
  shaft.position.y=0.18;shaft.castShadow=true;staff.add(shaft);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.014,8,24),gold);
  ring.position.y=1.02;ring.castShadow=true;staff.add(ring);
}
const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(0.085),
  new THREE.MeshStandardMaterial({color:0x9ff3ff,emissive:0x1fb6c9,emissiveIntensity:1.4,roughness:0.2,flatShading:true}));
crystal.position.y=1.02;staff.add(crystal);
for(let i=0;i<5;i++){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(0.022),
  new THREE.MeshStandardMaterial({color:0x9ff3ff,emissive:0x1fb6c9,emissiveIntensity:0.9,roughness:0.2}));
  const a=i/5*6.28;gem.position.set(Math.cos(a)*0.075,1.02+Math.sin(a)*0.075,Math.sin(a)*0.02);staff.add(gem);}
function buildLeg(side){
  const hip=joint(pelvis,0,0,side*BONE.hipHalf);
  limbMesh(hip,BONE.thigh,0.075,0.052,skin);
  const knee=joint(hip,0,-BONE.thigh,0);
  ball(knee,0.052,skin);
  limbMesh(knee,BONE.shank,0.05,0.034,brown);
  {const cuff=new THREE.Mesh(new THREE.CylinderGeometry(0.062,0.052,0.09,18),teal);
  cuff.position.y=-0.05;cuff.castShadow=true;knee.add(cuff);}
  const ank=joint(knee,0,-BONE.shank,0);
  const foot=new THREE.Mesh(new THREE.BoxGeometry(0.21,0.055,0.085),brown);
  foot.position.set(0.055,-BONE.ankleH+0.028,0);foot.castShadow=true;ank.add(foot);
  return {hip,knee,ank,side};
}
const legL=buildLeg(1),legR=buildLeg(-1);
const rings=[];
for(let i=0;i<3;i++){
  const r=new THREE.Mesh(new THREE.TorusGeometry(0.55+i*0.28,0.016,8,64),
    new THREE.MeshBasicMaterial({color:0x8df6ff,transparent:true,opacity:0}));
  r.rotation.x=Math.PI/2;scene.add(r);rings.push(r);
}
const MAG=420,magPos=new Float32Array(MAG*3),magSeed=[];
for(let i=0;i<MAG;i++)magSeed.push([rnd()*6.28,rnd(),rnd()]);
const magGeo=new THREE.BufferGeometry();magGeo.setAttribute('position',new THREE.BufferAttribute(magPos,3));
const magicPts=new THREE.Points(magGeo,new THREE.PointsMaterial({color:0xaef7ff,size:0.055,transparent:true,opacity:0}));
magicPts.frustumCulled=false;scene.add(magicPts);

// post-processing: MSAA composer + bloom + vignette/grade
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(W,H,{samples:0,type:THREE.HalfFloatType}));
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(640,360),0.32,0.65,0.82);composer.addPass(bloom);
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},warm:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float warm;varying vec2 vUv;
  void main(){vec4 c=texture2D(tDiffuse,vUv);
  float d=distance(vUv,vec2(0.5,0.46));c.rgb*=smoothstep(0.95,0.45,d)*0.32+0.68;
  c.rgb=mix(c.rgb,c.rgb*vec3(1.07,0.99,0.90),warm);
  c.rgb=mix(c.rgb,pow(c.rgb,vec3(0.96)),0.5);
  gl_FragColor=c;}`});
composer.addPass(grade);composer.addPass(new OutputPass());
const windField=new WindField({base:0.35,gust:0.9});
const rain=new RainSystem(THREE,{count:1500});scene.add(rain.group);
const ripples=new RippleSystem(THREE,{count:26});scene.add(ripples.group);
const explosion=new ExplosionSystem(THREE,{debris:90});scene.add(explosion.group);
let exploded=false;
const crystalHeat=new HeatGlow(THREE,crystal,{});
// gait physics
const V=1.02,T_CYCLE=1.08,STANCE=0.62,STEP=V*STANCE*T_CYCLE,CYCLE_DIST=V*T_CYCLE;
const smooth=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u);};
function speed(t){
  if(t<11.6)return V;
  if(t<12.4)return V*(1-smooth(11.6,12.4,t));
  if(t<18.6)return 0;
  if(t<19.4)return V*smooth(18.6,19.4,t);
  return V;
}
const castBlend=t=>smooth(11.8,12.8,t)*(1-smooth(18.2,19.2,t));
const DT=1/240,distCache=[0],phaseCache=[0];
for(let i=1;i<=30/DT;i++){
  const v=speed((i-0.5)*DT);
  distCache.push(distCache[i-1]+v*DT);
  phaseCache.push(phaseCache[i-1]+v*DT/CYCLE_DIST);
}
const at=(c,t)=>c[Math.min(c.length-1,Math.max(0,Math.round(t/DT)))];
const X0=-7.5;
function footTarget(phase,side){
  const p=((phase+(side>0?0:0.5))%1+1)%1;let x,y;
  if(p<STANCE){x=STEP/2-(p/STANCE)*STEP;y=0;}
  else{const u=(p-STANCE)/(1-STANCE);x=-STEP/2+STEP*(u*u*(3-2*u));y=0.13*4*u*(1-u);}
  return {x,y,z:side*BONE.hipHalf};
}
function solveLeg(leg,foot,pelvisY){
  const dx=foot.x,dy=(foot.y+BONE.ankleH)-pelvisY;
  let D=Math.min(Math.hypot(dx,dy),(BONE.thigh+BONE.shank)*0.999);
  const alpha=Math.atan2(dx,-dy);
  const beta=Math.acos(THREE.MathUtils.clamp((BONE.thigh**2+D**2-BONE.shank**2)/(2*BONE.thigh*D),-1,1));
  const interior=Math.acos(THREE.MathUtils.clamp((BONE.thigh**2+BONE.shank**2-D**2)/(2*BONE.thigh*BONE.shank),-1,1));
  leg.hip.rotation.z=alpha+beta;
  leg.knee.rotation.z=-(Math.PI-interior);
  leg.ank.rotation.z=-(leg.hip.rotation.z+leg.knee.rotation.z);
}
const cF={sky:new THREE.Color(0xbfd9e8),sun:new THREE.Color(0xfff2d8),ground:new THREE.Color(0xffffff),hemi:0.95,sunI:2.6};
const cS={sky:new THREE.Color(0xf2a56b),sun:new THREE.Color(0xff9a4d),ground:new THREE.Color(0xffc9a0),hemi:0.78,sunI:2.3};
const tmpC=new THREE.Color();
let prevT=null;
function setTime(t){
  const dt=prevT===null?1/24:Math.min(0.05,Math.max(0.0001,t-prevT));prevT=t;
  const dist=at(distCache,t),phase=at(phaseCache,t),v=speed(t),cast=castBlend(t);
  const rootX=X0+dist;
  root.position.set(rootX,0,0);
  const bob=(1-cast)*(-0.028*Math.abs(Math.sin(phase*Math.PI*2)))+cast*(-0.012);
  const pelvisY=BONE.hipH+bob;
  pelvis.position.y=pelvisY;
  const swing=Math.sin(phase*Math.PI*2);
  pelvis.rotation.x=(1-cast)*0.055*swing;
  pelvis.rotation.y=(1-cast)*0.09*swing;
  chest.rotation.y=(1-cast)*-0.11*swing;
  chest.rotation.z=(1-cast)*0.045+cast*-0.06;
  head.rotation.y=(1-cast)*0.06*Math.sin(phase*Math.PI*2+0.6)+cast*0.15;
  head.rotation.z=cast*-0.12;
  for(const leg of[legL,legR]){
    const f=footTarget(phase,leg.side);
    const nx=leg.side>0?0.10:-0.12;
    f.x=f.x*(1-cast)+nx*cast;f.y=f.y*(1-cast);
    solveLeg(leg,f,pelvisY);
  }
  const armSwing=0.55*swing*(1-cast);
  armL.sh.rotation.z=-armSwing+cast*0.55;
  armL.sh.rotation.x=0.14+cast*0.85;
  armL.el.rotation.z=-0.35-Math.max(0,-armSwing)*0.5-cast*0.25;
  armR.sh.rotation.z=armSwing*0.55+cast*2.55;
  armR.sh.rotation.x=-0.10-cast*0.25;
  armR.el.rotation.z=-0.30-cast*0.15;
  staff.rotation.z=-armR.sh.rotation.z*(1-cast)*0.85+cast*-2.05;
  staff.rotation.x=cast*0.2;
  crystal.rotation.y=t*2.2;
  crystal.material.emissiveIntensity=1.2+cast*3.2+Math.sin(t*6)*0.3*cast;
  root.updateMatrixWorld(true);
  const anchor=new THREE.Vector3(-0.09,0.06,0);head.localToWorld(anchor);
  braid.forEach((b,i)=>{
    if(!b.init){b.p.copy(anchor).add(new THREE.Vector3(-0.02*i,-0.085*i,0));b.pp.copy(b.p);b.init=true;}
    const vel=b.p.clone().sub(b.pp).multiplyScalar(0.86);
    b.pp.copy(b.p);b.p.add(vel);
    b.p.y-=9.8*dt*dt*2.0;b.p.x-=v*dt*0.18+Math.sin(t*2.1+i)*0.0009;
    const prev=i===0?anchor:braid[i-1].p;
    const d=b.p.clone().sub(prev);
    if(d.length()>0)b.p.copy(prev).add(d.normalize().multiplyScalar(0.085));
    b.m.position.copy(b.p);
  });
  const shoulderC=new THREE.Vector3();chest.localToWorld(shoulderC);
  for(let iy=0;iy<CLOAK_Y;iy++)for(let ix=0;ix<CLOAK_X;ix++){
    const i=iy*CLOAK_X+ix,u=ix/(CLOAK_X-1)-0.5,w=iy/(CLOAK_Y-1);
    if(iy===0){cloakP[i].set(rootX-0.13,shoulderC.y+0.06,u*0.46);cloakPP[i].copy(cloakP[i]);cloakInit=true;continue;}
    if(!cloakInit||cloakP[i].lengthSq()===0){
      cloakP[i].set(rootX-0.16-w*0.12,shoulderC.y+0.06-w*0.92,u*0.46);cloakPP[i].copy(cloakP[i]);continue;
    }
    const vel=cloakP[i].clone().sub(cloakPP[i]).multiplyScalar(0.88);
    cloakPP[i].copy(cloakP[i]);cloakP[i].add(vel);
    cloakP[i].y-=9.8*dt*dt*1.0;
    cloakP[i].x-=(v*0.85+0.25+cast*1.1)*dt*dt*2.2;
    cloakP[i].y+=cast*dt*dt*3.5*w;
    cloakP[i].z+=Math.sin(t*2.6+w*5+u*3)*0.0016*w;
    const above=cloakP[i-CLOAK_X],d=cloakP[i].clone().sub(above),L=0.92/(CLOAK_Y-1);
    if(d.length()>L)cloakP[i].copy(above).add(d.normalize().multiplyScalar(L));
  }
  const cp=cloakGeo.attributes.position;
  for(let i=0;i<cloakP.length;i++)cp.setXYZ(i,cloakP[i].x,cloakP[i].y,cloakP[i].z);
  cp.needsUpdate=true;cloakGeo.computeVertexNormals();
  const cw=new THREE.Vector3();crystal.getWorldPosition(cw);
  magicLight.position.copy(cw);magicLight.intensity=cast*26;
  rings.forEach((r,i)=>{
    r.position.set(rootX,pelvisY-0.55+i*0.34,0);
    r.rotation.z=t*(0.7+i*0.35)*(i%2?1:-1);
    const s=0.7+cast*0.55+Math.sin(t*3+i)*0.05*cast;r.scale.set(s,s,s);
    r.material.opacity=cast*0.85;
  });
  magicPts.material.opacity=cast*0.95;
  for(let i=0;i<MAG;i++){
    const a=magSeed[i][0],rr=magSeed[i][1],sp=magSeed[i][2];
    const ang=a+t*(1.4+sp*1.6),rad=0.25+rr*1.15,rise=((t*0.35+sp)%1)*1.9;
    magPos.set([rootX+Math.cos(ang)*rad,0.15+rise,Math.sin(ang)*rad],i*3);
  }
  magGeo.attributes.position.needsUpdate=true;
  for(let i=0;i<PET;i++){
    const s=petSeed[i];
    petPos.set([rootX+s[0]+Math.sin(t*0.7+s[3])*0.8,s[1]+Math.sin(t*1.1+s[3]*2)*0.35,s[2]],i*3);
  }
  petGeo.attributes.position.needsUpdate=true;
  const se=smooth(18.5,22.5,t);
  scene.background.copy(tmpC.copy(cF.sky).lerp(cS.sky,se));
  scene.fog.color.copy(scene.background);
  sun.color.copy(tmpC.copy(cF.sun).lerp(cS.sun,se));
  groundMat.color.copy(tmpC.copy(cF.ground).lerp(cS.ground,se));
  hemi.intensity=THREE.MathUtils.lerp(cF.hemi,cS.hemi,se);
  sun.intensity=THREE.MathUtils.lerp(cF.sunI,cS.sunI,se);
  sunDisc.position.set(rootX+26,THREE.MathUtils.lerp(14,5.2,se),-48);
  sun.position.set(rootX+9,THREE.MathUtils.lerp(13,5.5,se),7);
  sun.target.position.set(rootX,0.8,0);
  petals.material.color.setHex(se>0.5?0xffc98a:0xffd9e8);
  propRow.userData.lanterns.forEach(l=>{if(l.userData.light)l.userData.light.intensity=se*7;});
  if(castle.userData.flag){const fp=castle.userData.flag.geometry.attributes.position;
    for(let i=0;i<fp.count;i++){const fx=fp.getX(i);fp.setZ(i,Math.sin(t*3.2+fx*3.5)*0.09*(fx+0.85));}
    fp.needsUpdate=true;}
  skyUni.top.value.copy(tmpC.copy(new THREE.Color(0x7fb6dd)).lerp(new THREE.Color(0x7a5a9e),se));
  skyUni.mid.value.copy(scene.background);
  skyUni.bot.value.copy(tmpC.copy(new THREE.Color(0xeef3e4)).lerp(new THREE.Color(0xffd9a8),se));
  sky.position.x=rootX;clouds.forEach((c,i)=>{c.position.x+=Math.sin(t*0.05+i)*0.0015;c.material.opacity=0.75-se*0.25;});
  grade.uniforms.warm.value=se;bloom.strength=0.30+cast*0.55;
  // facial expression timeline: neutral -> determined (cast) -> smile (sunset), auto blink
  let expr=blendExpression(EXPRESSIONS.neutral,EXPRESSIONS.determined,cast);
  expr=blendExpression(expr,EXPRESSIONS.smile,se*0.85);
  const blink=Math.max(expr.blink,autoBlink(t));
  face.lids.forEach(l=>{l.scale.y=0.35+blink*2.4;l.position.y=0.030-blink*0.016;});
  face.brows.forEach((b,i)=>{b.position.y=0.052+expr.browRaise*0.014;b.rotation.y=(i?1:-1)*expr.browAngle*0.7;});
  face.mouth.scale.set(1,0.35+Math.abs(expr.smile)*0.9+expr.mouthOpen*0.8,1);
  face.mouth.rotation.z=expr.smile>=0?Math.PI:0;
  face.cheeks.forEach(c=>{const sc=0.6+expr.cheek*0.7;c.scale.set(0.45,0.7*sc,sc);});
  // weather demo: light rain 7.5-11s forest; explosion burst at cast peak 17.4s
  const rainI=smooth(7.5,8.5,t)*(1-smooth(10.5,11.5,t));
  const wind=windField.at(t);
  rain.update(t,dt,{centerX:rootX,intensity:rainI,wind});
  ripples.update(t,dt,{centerX:rootX,intensity:rainI});
  if(!exploded&&t>=17.4){explosion.trigger(t,new THREE.Vector3(rootX,0.25,0));exploded=true;}
  explosion.update(t,dt);
  crystalHeat.update(cast*0.55);
  const camZ=THREE.MathUtils.lerp(4.9,3.9,cast);
  camera.position.set(rootX+THREE.MathUtils.lerp(1.5,2.2,cast)+Math.sin(t*0.16)*0.35,
    THREE.MathUtils.lerp(1.72,1.45,cast)+Math.sin(t*0.23)*0.07,camZ);
  camera.lookAt(rootX+0.15,1.02+cast*0.22,0);
  composer.render();
}
window.renderFrame=setTime;
window.ready=true;
setTime(0);
