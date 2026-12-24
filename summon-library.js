// summon-library.js — original shadow-summon creatures + portal (reusable).
// Inspired by donghua summoning presentation quality only; all designs original.
import * as THREE from 'three';
const shadowMat=(c=0x14101f,e=0x3a2a66)=>new THREE.MeshPhysicalMaterial({color:c,roughness:0.45,
 sheen:0.9,sheenColor:new THREE.Color(0x8a6aff),clearcoat:0.35,emissive:e,emissiveIntensity:0.35});
const boneMat=new THREE.MeshStandardMaterial({color:0xe8e2d2,roughness:0.7,
 emissive:0x2a2438,emissiveIntensity:0.4});
const glowMat=(c=0xa882ff)=>new THREE.MeshBasicMaterial({color:c});
function tube(parent,pts,r0,r1,mat){const curve=new THREE.CatmullRomCurve3(pts);
 const m=new THREE.Mesh(new THREE.TubeGeometry(curve,12,r0,8),mat);m.castShadow=true;parent.add(m);return m;}
function ball(parent,x,y,z,r,mat,sx=1,sy=1,sz=1){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,16),mat);
 m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
function cone(parent,x,y,z,r,h,mat,rx=0,rz=0){const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,14),mat);
 m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.castShadow=true;parent.add(m);return m;}
function eyes(parent,y,z,spread,r=0.022,c=0xc9a0ff){for(const sd of[-1,1])
 ball(parent,sd*spread,y,z,r,glowMat(c),1,1.35,0.6);}
export function buildSkeleton(){const g=new THREE.Group();
 ball(g,0,1.52,0,0.145,boneMat,0.92,1.08,0.98); // skull
 ball(g,0,1.40,0.045,0.085,boneMat,0.9,0.62,0.9); // jaw
 eyes(g,1.54,0.125,0.052,0.026,0x9fe8ff);
 for(let i=0;i<5;i++){const rib=new THREE.Mesh(new THREE.TorusGeometry(0.20-i*0.014,0.016,8,28),boneMat);
  rib.rotation.x=Math.PI/2;rib.position.y=1.26-i*0.085;rib.scale.set(1,0.78,1);rib.castShadow=true;g.add(rib);}
 tube(g,[new THREE.Vector3(0,1.40,0),new THREE.Vector3(0,0.95,0),new THREE.Vector3(0,0.82,0)],0.032,0.032,boneMat);
 for(const sd of[-1,1]){
  tube(g,[new THREE.Vector3(sd*0.20,1.30,0),new THREE.Vector3(sd*0.34,1.02,0.05),new THREE.Vector3(sd*0.40,0.72,0.12)],0.030,0.024,boneMat);
  for(let f=0;f<4;f++)tube(g,[new THREE.Vector3(sd*0.40,0.72,0.12),
   new THREE.Vector3(sd*(0.40+f*0.018),0.58,0.16+f*0.012)],0.009,0.006,boneMat);
  tube(g,[new THREE.Vector3(sd*0.11,0.84,0),new THREE.Vector3(sd*0.15,0.45,0.02),new THREE.Vector3(sd*0.16,0.06,0.05)],0.036,0.028,boneMat);
  cone(g,sd*0.16,0.045,0.12,0.045,0.16,boneMat,Math.PI/2.3);}
 const cloak=new THREE.Mesh(new THREE.ConeGeometry(0.34,1.15,24,1,true),
  new THREE.MeshPhysicalMaterial({color:0x171226,roughness:0.6,sheen:0.9,
   sheenColor:new THREE.Color(0x8a6aff),side:THREE.DoubleSide,transparent:true,opacity:0.92}));
 cloak.position.set(0,0.92,-0.10);cloak.castShadow=true;g.add(cloak);
 const sword=new THREE.Group();sword.position.set(0.42,0.74,0.14);sword.rotation.z=-0.7;g.add(sword);
 const blade=new THREE.Mesh(new THREE.CylinderGeometry(0.001,0.04,0.95,4),
  new THREE.MeshPhysicalMaterial({color:0xcfd8ff,metalness:0.9,roughness:0.2,flatShading:true,
   emissive:0x4a3a8a,emissiveIntensity:0.6}));
 blade.position.y=0.55;blade.scale.z=0.28;sword.add(blade);
 g.userData={kind:'skeleton',hover:0.06,radius:0.55};return g;}
export function buildUndead(){const g=new THREE.Group();const robe=shadowMat(0x1c2b22,0x1e4a34);
 const body=new THREE.Mesh(new THREE.CylinderGeometry(0.20,0.42,1.25,22),robe);
 body.position.y=0.72;body.castShadow=true;g.add(body);
 ball(g,0,1.52,0,0.15,new THREE.MeshStandardMaterial({color:0x9ab89a,roughness:0.65}),0.92,1.08,0.98);
 eyes(g,1.55,0.13,0.055,0.024,0x7dff9a);
 const hood=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.5,22,1,true),
  new THREE.MeshPhysicalMaterial({color:0x14241a,roughness:0.65,sheen:0.7,
   sheenColor:new THREE.Color(0x4aff8a),side:THREE.DoubleSide}));
 hood.position.set(0,1.62,-0.04);hood.castShadow=true;g.add(hood);
 for(const sd of[-1,1])tube(g,[new THREE.Vector3(sd*0.20,1.28,0),
  new THREE.Vector3(sd*0.38,1.05,0.22),new THREE.Vector3(sd*0.44,0.88,0.42)],0.045,0.035,robe);
 const staff=new THREE.Group();staff.position.set(0.46,0,0.44);g.add(staff);
 tube(staff,[new THREE.Vector3(0,0,0),new THREE.Vector3(0,0.9,0),new THREE.Vector3(0,1.7,0)],0.022,0.018,
  new THREE.MeshStandardMaterial({color:0x2c1e33,roughness:0.6}));
 ball(staff,0,1.82,0,0.085,new THREE.MeshPhysicalMaterial({color:0x7dff9a,emissive:0x1eaa4a,
  emissiveIntensity:1.8,flatShading:true}),0.75,1.4,0.75);
 g.userData={kind:'undead',hover:0.10,radius:0.6};return g;}
export function buildPet(){const g=new THREE.Group();const fur=shadowMat(0x241a33,0x4a2a7a);
 ball(g,0,0.34,0,0.24,fur,1.25,0.85,0.9);
 ball(g,0.30,0.48,0,0.17,fur);
 for(const sd of[-1,1]){cone(g,0.30,0.66,sd*0.10,0.07,0.18,fur,sd*0.25);
  tube(g,[new THREE.Vector3(0.16,0.22,sd*0.13),new THREE.Vector3(0.18,0.05,sd*0.14)],0.045,0.04,fur);
  tube(g,[new THREE.Vector3(-0.18,0.22,sd*0.13),new THREE.Vector3(-0.20,0.05,sd*0.14)],0.05,0.04,fur);}
 eyes(g,0.52,0,0,0.001); // placeholder removed below
 g.children.pop();g.children.pop();
 for(const sd of[-1,1])ball(g,0.44,0.52,sd*0.07,0.028,glowMat(0xffd98a),0.6,1.3,1);
 ball(g,0.465,0.45,0,0.02,glowMat(0xff8fab),0.7,0.7,1);
 tube(g,[new THREE.Vector3(-0.28,0.42,0),new THREE.Vector3(-0.52,0.62,0.08),
  new THREE.Vector3(-0.58,0.92,0.02)],0.045,0.028,fur);
 const collar=new THREE.Mesh(new THREE.TorusGeometry(0.155,0.022,8,28),
  new THREE.MeshPhysicalMaterial({color:0xe0aa4e,metalness:0.9,roughness:0.3}));
 collar.position.set(0.24,0.46,0);collar.rotation.y=Math.PI/2.3;g.add(collar);
 ball(g,0.36,0.34,0.10,0.035,new THREE.MeshPhysicalMaterial({color:0xaef4ff,emissive:0x22c4dc,
  emissiveIntensity:1.4,flatShading:true}),0.75,1.3,0.75);
 g.userData={kind:'pet',hover:0.02,radius:0.5};return g;}
export function buildWolf(){const g=new THREE.Group();const fur=shadowMat(0x1a1626,0x3a2a66);
 ball(g,0,0.62,0,0.34,fur,1.45,0.88,0.82);
 ball(g,0.52,0.82,0,0.21,fur,1.05,0.92,0.88);
 cone(g,0.78,0.74,0,0.11,0.34,fur,0,-Math.PI/2.15);
 for(const sd of[-1,1]){cone(g,0.44,1.04,sd*0.11,0.075,0.24,fur,sd*0.2);
  ball(g,0.68,0.88,sd*0.09,0.03,glowMat(0xc9a0ff),0.65,1.25,1);
  tube(g,[new THREE.Vector3(0.34,0.48,sd*0.16),new THREE.Vector3(0.38,0.06,sd*0.17)],0.06,0.05,fur);
  tube(g,[new THREE.Vector3(-0.36,0.48,sd*0.16),new THREE.Vector3(-0.42,0.06,sd*0.17)],0.07,0.05,fur);
  cone(g,0.42,0.05,sd*0.17,0.05,0.18,fur,0,-Math.PI/2.2);}
 tube(g,[new THREE.Vector3(-0.48,0.72,0),new THREE.Vector3(-0.78,0.58,0.06),
  new THREE.Vector3(-0.95,0.78,0)],0.07,0.04,fur);
 for(let i=0;i<5;i++)cone(g,0.28-i*0.16,0.94-Math.abs(i-2)*0.03,0,0.07,0.26,
  shadowMat(0x2c2145,0x5a3aff),0,-0.35);
 g.userData={kind:'wolf',hover:0.03,radius:0.75};return g;}
export function buildDragon(){const g=new THREE.Group();const scale=shadowMat(0x1d1430,0x4a2a8a);
 ball(g,0,0.95,0,0.42,scale,1.5,0.9,0.85);
 tube(g,[new THREE.Vector3(0.45,1.05,0),new THREE.Vector3(0.85,1.35,0),new THREE.Vector3(1.08,1.62,0)],0.20,0.15,scale);
 ball(g,1.22,1.68,0,0.24,scale,1.25,0.9,0.9);
 cone(g,1.52,1.60,0,0.13,0.42,scale,0,-Math.PI/2.1);
 for(const sd of[-1,1]){cone(g,1.08,1.92,sd*0.13,0.06,0.42,
   new THREE.MeshPhysicalMaterial({color:0xe0aa4e,metalness:0.85,roughness:0.3}),sd*0.35,0.5);
  ball(g,1.38,1.76,sd*0.13,0.034,glowMat(0xffb63d),0.65,1.3,1);
  tube(g,[new THREE.Vector3(0.30,0.72,sd*0.24),new THREE.Vector3(0.36,0.30,sd*0.28),
   new THREE.Vector3(0.44,0.06,sd*0.30)],0.085,0.065,scale);
  tube(g,[new THREE.Vector3(-0.38,0.72,sd*0.24),new THREE.Vector3(-0.46,0.30,sd*0.28),
   new THREE.Vector3(-0.38,0.06,sd*0.30)],0.095,0.07,scale);}
 tube(g,[new THREE.Vector3(-0.58,0.98,0),new THREE.Vector3(-1.15,0.82,0.12),
  new THREE.Vector3(-1.65,1.05,0)],0.15,0.05,scale);
 cone(g,-1.78,1.08,0,0.14,0.36,shadowMat(0x3a2666,0x7a4aff),0,Math.PI/2.2);
 const wings=[];
 for(const sd of[-1,1]){const wing=new THREE.Group();wing.position.set(-0.05,1.28,sd*0.22);g.add(wing);
  const membrane=new THREE.Mesh(new THREE.CircleGeometry(0.95,24,0,Math.PI*0.85),
   new THREE.MeshPhysicalMaterial({color:0x2c1a4d,roughness:0.5,sheen:1,
    sheenColor:new THREE.Color(0xa882ff),side:THREE.DoubleSide,transparent:true,opacity:0.94,
    emissive:0x2a1455,emissiveIntensity:0.55}));
  membrane.scale.set(1.35,0.82,1);membrane.rotation.set(0.25,sd*0.5,sd*0.9);
  membrane.castShadow=true;wing.add(membrane);
  tube(wing,[new THREE.Vector3(0,0,0),new THREE.Vector3(-0.55,0.55,sd*0.75),
   new THREE.Vector3(-1.15,0.72,sd*1.25)],0.045,0.028,scale);
  wings.push({wing,sd});}
 for(let i=0;i<6;i++)cone(g,0.55-i*0.22,1.34-Math.abs(i-2)*0.05,0,0.075,0.30,
  shadowMat(0x3a2666,0x7a4aff),0,-0.3);
 g.userData={kind:'dragon',hover:0.55,radius:1.15,wings};return g;}
export const SUMMONS={skeleton:buildSkeleton,undead:buildUndead,pet:buildPet,
 wolf:buildWolf,dragon:buildDragon};
// Portal circle: rotating rune rings + light pillar + rising particles.
export function buildPortal(glowTex){const g=new THREE.Group();
 const rings=[];
 for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(0.95-i*0.22,0.022,8,72),
  new THREE.MeshBasicMaterial({color:i%2?0xe8c476:0xa882ff,transparent:true,opacity:0.9}));
  r.rotation.x=Math.PI/2;r.position.y=0.04+i*0.03;g.add(r);rings.push(r);}
 const disc=new THREE.Mesh(new THREE.CircleGeometry(0.95,48),
  new THREE.MeshBasicMaterial({map:glowTex,color:0x7a4aff,transparent:true,opacity:0.5,
   depthWrite:false,blending:THREE.AdditiveBlending}));
 disc.rotation.x=-Math.PI/2;disc.position.y=0.035;g.add(disc);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
  const glyph=new THREE.Mesh(new THREE.OctahedronGeometry(0.055),
   new THREE.MeshBasicMaterial({color:i%2?0xe8c476:0xc9a0ff}));
  glyph.position.set(Math.cos(a)*0.84,0.10,Math.sin(a)*0.84);
  glyph.scale.set(0.7,1.5,0.7);g.add(glyph);rings.push(glyph);}
 const pillar=new THREE.Mesh(new THREE.CylinderGeometry(0.72,0.95,2.6,32,1,true),
  new THREE.MeshBasicMaterial({color:0x8a6aff,transparent:true,opacity:0.16,
   depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
 pillar.position.y=1.3;g.add(pillar);
 const light=new THREE.PointLight(0xa882ff,18,8,1.8);light.position.y=1.1;g.add(light);
 g.userData={rings,pillar,light,disc};g.visible=false;return g;}
