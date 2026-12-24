// buildings-library.js — parametric reusable buildings + themed interiors.
// buildBuilding(THREE,type,{width,floors,color,style}) -> {group,setMode('exterior'|'interior'),info}
// No external assets: signs/windows are canvas textures, geometry is shared helpers.
export const BUILDINGS={
 office:{label:'Office tower',sign:'OFFICE',wall:0x8fb4c9,accent:0x2a5a8a,roof:'flat',floors:5,interior:'office'},
 guild:{label:'Adventurer guild',sign:'GUILD',wall:0xc9a878,accent:0x7a3a2e,roof:'gable',floors:2,interior:'guild'},
 church:{label:'Church',sign:'CHURCH',wall:0xe8e0d0,accent:0x8a6a3a,roof:'spire',floors:2,interior:'church'},
 police:{label:'Police station',sign:'POLICE',wall:0xd8dee8,accent:0x1a3a8a,roof:'flat',floors:2,interior:'police'},
 condo:{label:'Condominium',sign:'CONDO',wall:0xd8c8b0,accent:0x4a7a8a,roof:'flat',floors:6,interior:'condo'},
 landed:{label:'Landed house',sign:'HOME',wall:0xf0e2c8,accent:0x9a4a3a,roof:'gable',floors:2,interior:'landed'},
 fire:{label:'Fire station',sign:'FIRE STATION',wall:0xe8d8c8,accent:0xc02a2a,roof:'flat',floors:2,interior:'fire'},
 hospital:{label:'Hospital',sign:'HOSPITAL',wall:0xf2f4f6,accent:0x2a9a8a,roof:'flat',floors:4,interior:'hospital'},
 school:{label:'School',sign:'SCHOOL',wall:0xe8c898,accent:0x3a6aa8,roof:'gable',floors:3,interior:'school'},
 ship:{label:'Ship',sign:'SS AURORA',wall:0x2a4a6a,accent:0xc03a3a,roof:'ship',floors:3,interior:'ship'},
 aerospace:{label:'Aerospace centre',sign:'AEROSPACE',wall:0xc8d2dc,accent:0xe86a2a,roof:'hangar',floors:2,interior:'aerospace'},
 plane:{label:'Airplane',sign:'SKY AIR',wall:0xf0f4f8,accent:0x2a6ac0,roof:'plane',floors:1,interior:'plane'},
 mall:{label:'Shopping mall',sign:'MALL',wall:0xd8c8e0,accent:0xa83a7a,roof:'flat',floors:3,interior:'mall'},
 station:{label:'Train station',sign:'STATION',wall:0xc8b898,accent:0x3a7a4a,roof:'arch',floors:2,interior:'station'},
};
export const BUILDING_TYPES=Object.keys(BUILDINGS);
function signTex(THREE,text,bg,fg){const c=document.createElement('canvas');c.width=512;c.height=96;
 const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,96);x.fillStyle=fg;
 x.font='bold 52px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
 x.fillText(text,256,50);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
export function buildBuilding(THREE,type='office',opts={}){
 const B=BUILDINGS[type]||BUILDINGS.office;
 const W=opts.width??11, floors=Math.max(1,Math.round(opts.floors??B.floors));
 const wallC=opts.color??B.wall, style=opts.style||'modern';
 const group=new THREE.Group(),ext=new THREE.Group(),inn=new THREE.Group();
 group.add(ext,inn);inn.visible=false;
 const M=(c,r=0.8,m=0,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,
  ...(e?{emissive:c,emissiveIntensity:e}:{})});
 const wall=M(wallC,0.85),accent=M(B.accent,0.6,0.15),dark=M(0x2c3038,0.6,0.3),
  wood=M(0x7a5636,0.85),white=M(0xf4f6f8,0.7),glass=new THREE.MeshPhysicalMaterial(
  {color:0x9fd4f2,roughness:0.1,metalness:0.2,emissive:0x2a4a66,emissiveIntensity:0.35}),
  warm=M(0xffd98a,0.5,0,0.25),red=M(0xc02a2a,0.55),green=M(0x3a9a5a,0.7),gold=M(0xc8a03a,0.35,0.7);
 const box=(p,w,h,d,x,y,z,mat=wall,ry=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;p.add(m);return m;};
 const cyl=(p,r0,r1,h,x,y,z,mat=wall,seg=18)=>{const m=new THREE.Mesh(
  new THREE.CylinderGeometry(r0,r1,h,seg),mat);m.position.set(x,y,z);
  m.castShadow=m.receiveShadow=true;p.add(m);return m;};
 const cone=(p,r,h,x,y,z,mat=accent,seg=4)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg),mat);
  m.position.set(x,y,z);m.rotation.y=Math.PI/4;m.castShadow=true;p.add(m);return m;};
 const sign=(p,text,x,y,z,w=4.2)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,Math.min(0.62,w*0.19)),
  new THREE.MeshBasicMaterial({map:signTex(THREE,text,'#18202c','#ffd98a')}));
  m.position.set(x,y,z);p.add(m);return m;};
 const windows=(p,cols,rows,z,y0=1.6,dy=1.55,dx=null)=>{dx=dx||(W-1.6)/Math.max(1,cols-1||1);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const x=cols===1?0:-((cols-1)*dx)/2+c*dx;
   box(p,0.78,0.95,0.07,x,y0+r*dy,z,(r+c)%3?glass:warm);}};
 const door=(p,x,z,mat=dark,w=1.1,h=2.1)=>{box(p,w,h,0.1,x,h/2,z,mat);
  const k=new THREE.Mesh(new THREE.SphereGeometry(0.055,10,8),gold);
  k.position.set(x+w/2-0.16,1.02,z+0.09);p.add(k);};
 const H=floors*1.55+0.7, D=5.2;
 // ---------- exterior ----------
 if(B.roof==='plane'){
  const fus=cyl(ext,1.05,1.05,W,0,1.75,0,white,26);fus.rotation.z=Math.PI/2;
  const nose=new THREE.Mesh(new THREE.SphereGeometry(1.05,24,16),white);
  nose.position.set(W/2,1.75,0);nose.scale.set(1.5,1,1);nose.castShadow=true;ext.add(nose);
  box(ext,W*0.72,0.34,0.06,0,2.05,1.04,accent); // stripe
  for(let i=0;i<9;i++)box(ext,0.34,0.3,0.05,-W/2+1.4+i*(W-2.6)/8,2.25,1.05,glass);
  const wing=box(ext,2.6,0.14,6.4,-0.4,1.35,0,white);wing.rotation.x=0.06;
  box(ext,1.7,2.3,0.14,-W/2+0.5,3.15,0,accent);box(ext,1.5,0.12,3.2,-W/2+0.5,2.25,0,white);
  for(const s of[-1,1]){const e=cyl(ext,0.42,0.48,1.5,-0.2,0.95,s*2.2,dark,20);e.rotation.z=Math.PI/2;
   cyl(ext,0.34,0.34,0.08,0.58,0.95,s*2.2,M(0x101418,0.4),20).rotation.z=Math.PI/2;}
  for(const [x,z] of[[W/2-1.2,0],[-0.6,1.1],[-0.6,-1.1]]){cyl(ext,0.07,0.07,0.8,x,0.45,z,dark);
   const wh=cyl(ext,0.3,0.3,0.18,x,0.3,z,dark,16);wh.rotation.x=Math.PI/2;}
  sign(ext,B.sign,1.2,2.75,1.02,3.4);
 }else if(B.roof==='ship'){
  const hull=box(ext,W,1.5,3.4,0,0.95,0,accent);hull.scale.z=1;
  const bow=cone(ext,1.75,3.2,W/2+1.2,0.95,0,accent,4);bow.rotation.z=-Math.PI/2;bow.scale.set(1,1,0.48);
  box(ext,W,0.32,3.5,0,1.78,0,red);box(ext,W*0.82,0.18,3.0,0,1.98,0,wood);
  box(ext,3.4,1.7,2.7,-W/2+2.1,2.85,0,white);windows(ext,3,1,1.38,3.15,1,1.0);
  box(ext,3.7,0.18,3.0,-W/2+2.1,3.8,0,dark);
  cyl(ext,0.32,0.38,1.7,-W/2+1.2,4.4,0,red);cyl(ext,0.34,0.34,0.3,-W/2+1.2,5.25,0,dark);
  cyl(ext,0.06,0.08,4.6,1.8,4.2,0,wood);box(ext,0.08,1.7,2.4,1.8,4.9,0,white);
  for(let i=0;i<4;i++)box(ext,1.35,1.05,1.25,W/2-3.6+(i%2)*1.5,2.6,-0.75+Math.floor(i/2)*1.5,
   M([0xc05a2a,0x2a7a9a,0x3a9a5a,0xc8a03a][i],0.7));
  for(let i=0;i<7;i++)box(ext,0.42,0.42,0.06,-W/2+1+i*(W-2)/6,1.15,1.73,warm);
  sign(ext,B.sign,0,1.15,1.76,3.6);
 }else{
  box(ext,W,H,D,0,H/2,0,wall);
  box(ext,W+0.5,0.35,D+0.5,0,0.17,0,accent); // plinth
  if(style==='classic')for(let i=0;i<5;i++)cyl(ext,0.17,0.2,H-0.4,-W/2+0.8+i*(W-1.6)/4,(H)/2,D/2+0.55,white);
  if(B.roof==='gable'){const r=cone(ext,W*0.62,1.9,0,H+0.95,0,accent,4);r.scale.set(1,1,D/W*1.15);}
  else if(B.roof==='spire'){const r=cone(ext,W*0.6,1.7,0,H+0.85,0,dark,4);r.scale.set(1,1,D/W*1.1);
   box(ext,1.5,3.6,1.5,0,H+1.6,0,wall);cone(ext,1.25,2.4,0,H+4.5,0,accent,4);
   box(ext,0.14,1.1,0.14,0,H+6.1,0,gold);box(ext,0.7,0.14,0.14,0,H+6.25,0,gold);}
  else if(B.roof==='hangar'){const r=cyl(ext,D/2+0.4,D/2+0.4,W,0,H,0,accent,24);
   r.rotation.z=Math.PI/2;r.scale.y=1;}
  else if(B.roof==='arch'){const r=cyl(ext,D/2+0.3,D/2+0.3,W+0.4,0,H,0,glass,24);r.rotation.z=Math.PI/2;}
  else box(ext,W+0.35,0.32,D+0.35,0,H+0.16,0,accent);
  const cols=Math.max(3,Math.round(W/1.7));
  if(type==='office'||type==='condo')windows(ext,cols,floors,D/2+0.04,1.55);
  else windows(ext,cols,Math.max(1,floors-1),D/2+0.04,3.55);
  door(ext,0,D/2+0.06,type==='guild'?wood:dark,type==='hospital'||type==='mall'?2.2:1.15);
  sign(ext,B.sign,0,2.32,D/2+0.10,Math.min(4.4,W*0.5));
  // type dressing
  if(type==='condo')for(let f=0;f<floors;f++)for(let c=0;c<3;c++){
   box(ext,1.7,0.14,0.85,-W/3+c*W/3,0.95+f*1.55,D/2+0.45,white);
   box(ext,1.7,0.5,0.06,-W/3+c*W/3,1.3+f*1.55,D/2+0.86,glass);}
  if(type==='landed'){box(ext,3.2,2.0,3.4,W/2-1.2,1.0,1.2,wall);
   cone(ext,2.5,1.1,W/2-1.2,2.55,1.2,accent,4);
   box(ext,2.3,1.8,0.1,W/2-1.2,0.9,2.95,dark); // garage
   box(ext,2.6,0.16,1.4,-1.6,2.35,D/2+0.7,wood);
   for(const x of[-2.7,-0.5])cyl(ext,0.08,0.08,2.3,x,1.15,D/2+1.3,wood);}
  if(type==='fire'){for(let i=0;i<3;i++){box(ext,2.2,2.5,0.12,-W/3+i*W/3,1.25,D/2+0.07,red);
    for(let s=0;s<4;s++)box(ext,2.2,0.07,0.05,-W/3+i*W/3,0.45+s*0.55,D/2+0.15,white);}
   box(ext,1.4,4.6,1.4,W/2-0.9,2.3,0,wall);cone(ext,1.15,1.4,W/2-0.9,5.3,0,red,4);}
  if(type==='hospital'){box(ext,0.5,1.6,0.12,W/2-1.1,H-1.1,D/2+0.1,red);
   box(ext,1.6,0.5,0.12,W/2-1.1,H-1.1,D/2+0.1,red);
   box(ext,4.6,0.2,2.2,0,2.75,D/2+1.1,accent);}
  if(type==='church')for(const x of[-W/4,W/4]){box(ext,0.95,2.2,0.08,x,2.6,D/2+0.05,
   M(x<0?0x7a3ac0:0x2a7ac0,0.3,0,0.7));}
  if(type==='guild'){box(ext,1.5,2.0,0.08,-W/2+1.1,2.2,D/2+0.08,red);
   const sh=cyl(ext,0.55,0.55,0.1,W/2-1.2,2.6,D/2+0.1,gold,24);sh.rotation.x=Math.PI/2;
   for(const x of[-2.2,2.2])cyl(ext,0.34,0.4,0.85,x,0.43,D/2+0.9,wood);}
  if(type==='police'){box(ext,W,0.55,0.08,0,1.05,D/2+0.06,accent);
   const bd=cyl(ext,0.5,0.5,0.1,W/2-1.1,2.7,D/2+0.1,gold,6);bd.rotation.x=Math.PI/2;}
  if(type==='school'){cyl(ext,0.05,0.05,4.4,-W/2+0.7,2.2,D/2+1.4,dark);
   box(ext,1.15,0.7,0.05,-W/2+1.32,4.0,D/2+1.4,accent);
   const ck=cyl(ext,0.55,0.55,0.1,0,H-1.0,D/2+0.1,white,26);ck.rotation.x=Math.PI/2;}
  if(type==='aerospace'){const rx=W/2+2.6;
   cyl(ext,0.75,0.9,5.6,rx,3.4,-0.5,white,24);cone(ext,0.75,1.8,rx,7.1,-0.5,accent,24);
   for(let i=0;i<3;i++){const f=box(ext,0.14,1.5,0.9,rx,0.95,-0.5,red);f.rotation.y=i*2.09;
    f.position.x=rx+Math.sin(i*2.09)*0.75;f.position.z=-0.5+Math.cos(i*2.09)*0.75;}
   box(ext,3.2,0.35,3.2,rx,0.18,-0.5,dark);box(ext,0.25,6.4,0.25,rx-1.5,3.2,-0.5,dark);}
  if(type==='mall')for(let i=0;i<4;i++)box(ext,2.0,1.9,0.08,-W/2+1.6+i*(W-3.2)/3,1.15,D/2+0.06,glass);
  if(type==='station'){for(let i=0;i<5;i++)cyl(ext,0.11,0.11,2.7,-W/2+1+i*(W-2)/4,1.35,D/2+1.5,dark);
   box(ext,W,0.18,2.0,0,2.85,D/2+1.0,accent);
   box(ext,W,0.14,0.5,0,0.07,D/2+2.6,dark);}
 }
 // ground apron + lamps (exterior)
 const apron=new THREE.Mesh(new THREE.CircleGeometry(Math.max(W,D)*0.78,40),
  M(type==='ship'?0x2a6a9a:type==='plane'?0x4a5058:0x8a9a7a,0.95));
 apron.rotation.x=-Math.PI/2;apron.position.y=0.015;apron.receiveShadow=true;ext.add(apron);
 for(const x of[-W/2-0.6,W/2+0.6]){cyl(ext,0.05,0.06,2.7,x,1.35,D/2+1.6,dark);
  const b=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10),warm);b.position.set(x,2.85,D/2+1.6);ext.add(b);}
 // ---------- interior ----------
 const IW=Math.min(W,13),ID=8.6,IH=3.7;
 const floorM=M(type==='church'||type==='guild'?0x8a6a4a:0xb8c0c8,0.8);
 box(inn,IW,0.12,ID,0,-0.02,0,floorM);
 box(inn,IW,IH,0.2,0,IH/2,-ID/2,M(0xe8e2d4,0.92));
 box(inn,0.2,IH,ID,-IW/2,IH/2,0,M(0xded4c2,0.92));
 box(inn,0.2,IH,ID,IW/2,IH/2,0,M(0xded4c2,0.92));
 box(inn,IW,0.18,ID,0,IH+0.09,0,wood);
 for(let i=0;i<4;i++)box(inn,1.25,1.5,0.07,-IW/2+1.8+i*(IW-3.6)/3,2.25,-ID/2+0.13,glass);
 sign(inn,B.sign,0,3.25,-ID/2+0.16,3.6);
 for(const [x,z] of[[-IW/4,0],[IW/4,0]]){const pl=new THREE.PointLight(0xffe2b8,15,11,1.7);
  pl.position.set(x,3.3,z);inn.add(pl);
  const sh=new THREE.Mesh(new THREE.ConeGeometry(0.36,0.3,18,1,true),
   M(0xf4e2c0,0.8,0,0.6));sh.material.side=THREE.DoubleSide;sh.position.set(x,3.42,z);inn.add(sh);}
 const desk=(x,z,ry=0,mat=wood)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;inn.add(g);
  box(g,1.5,0.08,0.75,0,0.76,0,mat);for(const [lx,lz] of[[-0.65,-0.3],[0.65,-0.3],[-0.65,0.3],[0.65,0.3]])
   box(g,0.08,0.74,0.08,lx,0.37,lz,dark);return g;};
 const chair=(x,z,ry=0,mat=accent)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;inn.add(g);
  box(g,0.52,0.08,0.5,0,0.48,0,mat);box(g,0.52,0.62,0.08,0,0.85,-0.24,mat);
  for(const [lx,lz] of[[-0.22,-0.2],[0.22,-0.2],[-0.22,0.2],[0.22,0.2]])box(g,0.06,0.48,0.06,lx,0.24,lz,dark);return g;};
 const screen=(p,x,y,z,ry=0,c=0x2a6ac0)=>{const m=box(p,0.72,0.46,0.05,x,y,z,
  new THREE.MeshStandardMaterial({color:0x101418,emissive:c,emissiveIntensity:0.9,roughness:0.3}),ry);return m;};
 const bed=(x,z,mat=white)=>{box(inn,1.05,0.35,2.2,x,0.42,z,mat);box(inn,1.05,0.7,0.1,x,0.7,z-1.12,wood);
  box(inn,0.7,0.14,0.45,x,0.66,z-0.78,white);box(inn,1.0,0.12,1.25,x,0.62,z+0.42,accent);};
 const shelf=(x,z,ry=0)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;inn.add(g);
  box(g,1.5,2.1,0.36,0,1.05,0,wood);
  for(let b=0;b<12;b++)box(g,0.13,0.44,0.26,-0.6+(b%6)*0.24,0.55+Math.floor(b/6)*0.85,0.08,
   M([0xa83a3a,0x3a6aa8,0x3aa86a,0xc8a03a][b%4],0.8));return g;};
 const sofa=(x,z,ry=0)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;inn.add(g);
  box(g,2.4,0.55,1.0,0,0.42,0,accent);box(g,2.4,0.85,0.28,0,0.85,-0.4,accent);
  box(g,0.3,0.7,1.0,-1.15,0.6,0,accent);box(g,0.3,0.7,1.0,1.15,0.6,0,accent);return g;};
 const tableSet=(x,z)=>{cyl(inn,0.75,0.75,0.08,x,0.76,z,wood,22);cyl(inn,0.09,0.12,0.74,x,0.37,z,dark);
  chair(x-1.05,z,Math.PI/2);chair(x+1.05,z,-Math.PI/2);chair(x,z-1.05,0);chair(x,z+1.05,Math.PI);};
 const I=B.interior;
 if(I==='office'){for(let r=0;r<2;r++)for(let c=0;c<3;c++){const x=-3.6+c*3.6,z=-1.6+r*3.0;
   desk(x,z,0,white);screen(inn,x,1.12,z-0.18);chair(x,z+0.85,Math.PI);}
  shelf(-IW/2+0.5,2.6,Math.PI/2);sofa(3.8,3.2,Math.PI);}
 else if(I==='guild'){tableSet(-3.2,0.6);tableSet(2.8,1.4);tableSet(0,-2.4);
  box(inn,4.6,1.9,0.12,-2.6,1.9,-ID/2+0.35,wood); // quest board
  for(let i=0;i<8;i++)box(inn,0.55,0.7,0.04,-4.4+(i%4)*1.15,1.55+Math.floor(i/4)*0.85,-ID/2+0.44,
   M(i%3?0xf0e2c0:0xffd98a,0.9));
  desk(4.2,-3.2,0,wood);for(const x of[-5,5])cyl(inn,0.36,0.42,0.9,x,0.45,3.4,wood);
  const sh=cyl(inn,0.6,0.6,0.1,4.6,2.4,-ID/2+0.3,gold,24);sh.rotation.x=Math.PI/2;}
 else if(I==='church'){for(let r=0;r<3;r++)for(const x of[-2.5,2.5]){
   box(inn,3.6,0.12,0.55,x,0.52,-0.4+r*1.55,wood);box(inn,3.6,0.7,0.12,x,0.9,0.05+r*1.55,wood);}
  box(inn,3.2,1.05,1.1,0,0.53,-3.5,white);box(inn,0.16,1.25,0.16,0,1.9,-3.9,gold);
  box(inn,0.8,0.16,0.16,0,2.05,-3.9,gold);
  for(const x of[-4.6,4.6]){cyl(inn,0.09,0.11,1.3,x,0.65,-3.4,gold);
   const f=new THREE.Mesh(new THREE.SphereGeometry(0.13,12,10),warm);f.position.set(x,1.45,-3.4);inn.add(f);}}
 else if(I==='police'){for(let c=0;c<3;c++){desk(-3.4+c*3.4,-1.4,0,white);
   screen(inn,-3.4+c*3.4,1.12,-1.58);chair(-3.4+c*3.4,-0.55,Math.PI);}
  for(let i=0;i<6;i++)cyl(inn,0.035,0.035,2.6,IW/2-2.4+i*0.42,1.3,2.8,dark); // cell bars
  box(inn,2.6,0.12,0.12,IW/2-1.35,2.65,2.8,dark);bed(-4.2,2.8);
  box(inn,2.6,1.6,0.08,-2.8,2.0,-ID/2+0.32,white);}
 else if(I==='condo'||I==='landed'){sofa(-2.8,0.4,0);desk(-2.8,2.2,Math.PI,wood);
  screen(inn,-2.8,1.25,2.55,Math.PI,0x3a8ac0);tableSet(3.2,1.6);
  box(inn,3.4,0.95,0.75,3.6,0.48,-3.8,white);box(inn,0.85,1.95,0.75,5.6,0.98,-3.7,M(0xc8ccd4,0.35,0.5));
  bed(-4.4,-2.9);shelf(IW/2-0.5,-1.2,-Math.PI/2);}
 else if(I==='fire'){box(inn,4.8,1.7,2.0,0,1.15,1.2,red);box(inn,1.5,1.5,2.0,3.1,1.05,1.2,red);
  box(inn,1.2,0.8,1.9,3.15,1.55,1.2,glass);
  for(const x of[-1.7,1.7])for(const z of[0.25,2.15]){const w=cyl(inn,0.48,0.48,0.3,x,0.48,z,dark,20);
   w.rotation.x=Math.PI/2;}
  cyl(inn,0.07,0.07,3.6,-4.6,1.8,-2.6,gold); // pole
  for(let i=0;i<4;i++)box(inn,0.75,1.9,0.5,3.4+i*0.85,0.95,-3.8,accent);
  desk(-3.8,2.6,0,white);screen(inn,-3.8,1.12,2.42);}
 else if(I==='hospital'){bed(-3.8,-1.8);bed(0,-1.8);bed(3.8,-1.8);
  for(const x of[-3.8,0,3.8]){screen(inn,x+0.85,1.45,-2.9,0,0x2ac08a);
   cyl(inn,0.04,0.04,1.7,x-0.85,0.85,-2.7,dark);
   box(inn,0.22,0.34,0.12,x-0.85,1.62,-2.7,glass);}
  desk(0,2.6,Math.PI,white);chair(-1.2,2.6,Math.PI/2);chair(1.2,2.6,-Math.PI/2);
  box(inn,0.45,1.35,0.1,-IW/2+0.4,2.2,-ID/2+0.35,red);
  box(inn,1.35,0.45,0.1,-IW/2+0.4,2.2,-ID/2+0.35,red);}
 else if(I==='school'){box(inn,5.6,1.9,0.1,0,2.0,-ID/2+0.32,M(0x2a4a3a,0.85));
  for(let r=0;r<2;r++)for(let c=0;c<4;c++){const x=-4.2+c*2.8,z=-0.6+r*2.6;
   desk(x,z,0,wood);chair(x,z+0.85,Math.PI);}
  desk(4.6,-3.3,0,wood);shelf(-IW/2+0.5,2.8,Math.PI/2);}
 else if(I==='ship'){bed(-4.2,-2.2);bed(-4.2,0.6);tableSet(0.4,0.8);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.07,10,28),wood);
  wheel.position.set(3.8,1.45,-3.2);wheel.castShadow=true;inn.add(wheel);
  cyl(inn,0.09,0.12,1.15,3.8,0.58,-3.2,wood);
  for(let i=0;i<5;i++){const p=cyl(inn,0.34,0.34,0.08,-3.6+i*1.8,2.5,-ID/2+0.16,gold,22);
   p.rotation.x=Math.PI/2;const g2=cyl(inn,0.26,0.26,0.09,-3.6+i*1.8,2.5,-ID/2+0.17,glass,22);
   g2.rotation.x=Math.PI/2;}
  shelf(IW/2-0.5,1.8,-Math.PI/2);}
 else if(I==='aerospace'){for(let c=0;c<3;c++){desk(-3.6+c*3.6,-2.2,0,dark);
   screen(inn,-3.6+c*3.6-0.42,1.15,-2.45,0.25,0x2ac0e8);
   screen(inn,-3.6+c*3.6+0.42,1.15,-2.45,-0.25,0xe86a2a);chair(-3.6+c*3.6,-1.3,Math.PI);}
  screen(inn,0,2.45,-ID/2+0.35,0,0x1a6ac0);inn.children.at(-1).scale.set(5.2,2.6,1);
  cyl(inn,0.55,0.7,2.6,4.7,1.3,2.4,white,20);cone(inn,0.55,1.1,4.7,3.15,2.4,accent,20);
  tableSet(-3.6,2.4);}
 else if(I==='plane'){for(let r=0;r<4;r++)for(const x of[-2.6,-1.7,1.7,2.6])
   chair(x,-2.4+r*1.45,Math.PI,M(0x2a5a9a,0.8));
  box(inn,1.1,0.06,6.4,0,0.04,0.1,red); // aisle
  for(let i=0;i<6;i++)for(const s of[-1,1])box(inn,0.55,0.42,0.06,s*(IW/2-0.14),2.35,-3+i*1.25,glass);
  desk(0,-3.85,0,dark);screen(inn,-0.55,1.15,-4.0,0.3,0x2ac0e8);
  screen(inn,0.55,1.15,-4.0,-0.3,0x2ac0e8);chair(-0.7,-3.1,Math.PI);chair(0.7,-3.1,Math.PI);}
 else if(I==='mall'){for(let i=0;i<4;i++){const x=-4.8+i*3.2;
   box(inn,2.7,2.6,0.9,x,1.3,-3.7,M([0xc05a7a,0x2a8ac0,0x3aa86a,0xc8a03a][i],0.7));
   box(inn,2.3,1.7,0.08,x,1.05,-3.2,glass);sign(inn,['CAFE','TOYS','BOOKS','FASHION'][i],x,2.85,-3.2,1.9);}
  tableSet(-2.8,1.4);tableSet(2.4,1.8);sofa(0,3.4,Math.PI);}
 else if(I==='station'){for(let r=0;r<2;r++)for(let c=0;c<3;c++){
   box(inn,2.6,0.12,0.6,-3.8+c*3.8,0.52,-0.8+r*2.4,wood);
   box(inn,2.6,0.65,0.12,-3.8+c*3.8,0.9,-0.45+r*2.4,wood);}
  desk(4.4,-3.4,0,white);screen(inn,4.4,1.5,-3.75,0,0x2ac08a);
  box(inn,4.4,1.1,0.08,-2.6,2.6,-ID/2+0.34,dark);}
 // stairs (multi-floor feel) in most interiors
 if(floors>1&&I!=='plane')for(let i=0;i<8;i++)
  box(inn,1.15,0.16,0.36,-IW/2+0.85,0.2+i*0.34,3.6-i*0.4,wood);
 return{group,exterior:ext,interior:inn,type,label:B.label,
  info:`${B.label} · ${floors} floor(s) · width ${W}m · ${style}`,
  setMode(m){ext.visible=m!=='interior';inn.visible=m==='interior';}};
}
export function disposeBuilding(b){b?.group.traverse(o=>{o.geometry?.dispose?.();
 if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.map?.dispose?.();m.dispose?.();});}});}
