// Modular reusable scene/object library. All builders take (THREE, materials, rng, opts)
// and return a THREE.Group that can be positioned/scaled/reused across episodes.
export function seededRng(seed=7){let s=seed;return()=>{s=(s*16807)%2147483647;return s/2147483647;};}
const std=(THREE,c,r=0.9,map=null)=>new THREE.MeshStandardMaterial({color:c,roughness:r,map:map||null});
function box(THREE,mat,w,h,d,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}
function cyl(THREE,mat,r1,r2,h,x=0,y=0,z=0,seg=14){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}

export function buildTree(THREE,mats,rnd,s=1){
  const g=new THREE.Group();
  g.add(cyl(THREE,mats.bark,0.13*s,0.26*s,2.4*s,0,1.2*s,0));
  for(let b=0;b<5;b++){
    const a=b/5*6.28+rnd();
    const br=cyl(THREE,mats.bark,0.03*s,0.07*s,1.25*s,Math.cos(a)*0.42*s,(2.0+rnd()*0.8)*s,Math.sin(a)*0.42*s,8);
    br.rotation.set(Math.sin(a)*0.85,0,-Math.cos(a)*0.85);g.add(br);
  }
  for(let j=0;j<9;j++){
    const r=(0.85+rnd()*0.75)*s;
    const blob=new THREE.Mesh(new THREE.SphereGeometry(r,20,15),j%2?mats.leaf2:mats.leaf);
    const a=rnd()*6.28,rad=rnd()*0.95*s;
    blob.position.set(Math.cos(a)*rad,(2.9+rnd()*1.7)*s,Math.sin(a)*rad);
    blob.scale.y=0.82;blob.castShadow=true;blob.receiveShadow=true;g.add(blob);
  }
  return g;
}
export function buildForest(THREE,mats,rnd,{count=60,xRange=[-55,60],zNear=-3.8,zFar=-15}={}){
  const g=new THREE.Group();
  for(let i=0;i<count;i++){
    const t=buildTree(THREE,mats,rnd,0.85+rnd()*1.15);
    t.position.set(xRange[0]+rnd()*(xRange[1]-xRange[0]),0,zNear-rnd()*(zNear-zFar));
    t.rotation.y=rnd()*6.28;g.add(t);
  }
  return g;
}
export function buildHouse(THREE,mats,rnd,{w=3.2,h=2.4,d=2.8,roof=0x8a4a3a,wall=0xe8dcc4}={}){
  const g=new THREE.Group();
  const wallM=std(THREE,wall,0.95,mats.cloth||null),roofM=std(THREE,roof,0.9),woodM=mats.bark;
  g.add(box(THREE,wallM,w,h,d,0,h/2,0));
  const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w,d)*0.62,h*0.62,4),roofM);
  roofMesh.position.y=h+h*0.31;roofMesh.rotation.y=Math.PI/4;roofMesh.scale.set(1,1,d/w);
  roofMesh.castShadow=true;g.add(roofMesh);
  g.add(box(THREE,woodM,0.62,1.25,0.08,0,0.63,d/2+0.03));                 // door
  const winM=new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xff9a3c,emissiveIntensity:0.85,roughness:0.4});
  for(const sx of[-1,1]) g.add(box(THREE,winM,0.55,0.65,0.06,sx*w*0.30,h*0.58,d/2+0.03));
  g.add(cyl(THREE,mats.rock,0.16,0.20,1.0,w*0.32,h+0.55,-d*0.2,10));      // chimney
  for(const sx of[-1,1])for(const sz of[-1,1])                            // corner beams
    g.add(box(THREE,woodM,0.14,h,0.14,sx*(w/2-0.05),h/2,sz*(d/2-0.05)));
  return g;
}
export function buildVillage(THREE,mats,rnd,{houses=7,spread=16}={}){
  const g=new THREE.Group();
  for(let i=0;i<houses;i++){
    const h=buildHouse(THREE,mats,rnd,{w:2.6+rnd()*1.6,h:2.1+rnd()*1.1,d:2.4+rnd(),
      roof:[0x8a4a3a,0x6b4a5a,0x4a5a6b,0x7a5a34][i%4]});
    h.position.set((i/(houses-1)-0.5)*spread+(rnd()-0.5)*2,0,(rnd()-0.5)*5);
    h.rotation.y=(rnd()-0.5)*0.7;g.add(h);
  }
  const well=new THREE.Group();
  well.add(cyl(THREE,mats.rock,0.55,0.62,0.8,0,0.4,0,16));
  well.add(cyl(THREE,mats.bark,0.05,0.05,1.7,-0.6,0.85,0,8));
  well.add(cyl(THREE,mats.bark,0.05,0.05,1.7,0.6,0.85,0,8));
  const wr=new THREE.Mesh(new THREE.ConeGeometry(1.0,0.6,4),std(THREE,0x8a4a3a,0.9));
  wr.position.y=1.95;wr.rotation.y=Math.PI/4;wr.castShadow=true;well.add(wr);
  g.add(well);
  return g;
}
export function buildCastle(THREE,mats,rnd,{scale=1}={}){
  const g=new THREE.Group(),stone=mats.rock,roofM=std(THREE,0x3f5a7a,0.85);
  const keep=box(THREE,stone,7,9,6,0,4.5,0);g.add(keep);
  for(const sx of[-1,1])for(const sz of[-1,1]){
    g.add(cyl(THREE,stone,1.35,1.55,11,sx*4.1,5.5,sz*3.4,18));
    const cone=new THREE.Mesh(new THREE.ConeGeometry(1.85,3.2,18),roofM);
    cone.position.set(sx*4.1,12.6,sz*3.4);cone.castShadow=true;g.add(cone);
  }
  const keepRoof=new THREE.Mesh(new THREE.ConeGeometry(5.6,3.6,4),roofM);
  keepRoof.position.y=10.8;keepRoof.rotation.y=Math.PI/4;keepRoof.castShadow=true;g.add(keepRoof);
  const winM=new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xff9a3c,emissiveIntensity:1.0,roughness:0.4});
  for(let i=0;i<14;i++) g.add(box(THREE,winM,0.42,0.8,0.08,-2.8+(i%5)*1.4,2.2+Math.floor(i/5)*2.6,3.03));
  g.add(box(THREE,mats.bark,1.7,2.9,0.14,0,1.45,3.05));                    // gate
  for(let i=0;i<9;i++) g.add(box(THREE,stone,0.55,0.7,0.4,-3.2+i*0.8,9.35,2.85)); // battlements
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(1.7,0.95,8,3),
    new THREE.MeshStandardMaterial({color:0x1f6f6b,side:THREE.DoubleSide,roughness:0.9}));
  flag.position.set(0.88,13.6,0);g.add(flag);g.userData.flag=flag;
  g.add(cyl(THREE,mats.bark,0.035,0.035,2.4,0,12.9,0,8));
  g.scale.setScalar(scale);
  return g;
}
export const PROPS = {
  lantern(THREE,mats){
    const g=new THREE.Group();
    g.add(cyl(THREE,mats.bark,0.045,0.06,2.3,0,1.15,0,10));
    const lamp=new THREE.Mesh(new THREE.OctahedronGeometry(0.17),
      new THREE.MeshStandardMaterial({color:0xffe2a8,emissive:0xffa63c,emissiveIntensity:1.6,roughness:0.3}));
    lamp.position.y=2.42;g.add(lamp);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(0.30,0.22,8),mats.bark);
    cap.position.y=2.66;cap.castShadow=true;g.add(cap);
    const light=new THREE.PointLight(0xffb45e,0,7,1.8);light.position.y=2.42;g.add(light);
    g.userData.light=light;return g;
  },
  barrel(THREE,mats){
    const g=new THREE.Group();
    const body=cyl(THREE,mats.bark,0.30,0.30,0.82,0,0.41,0,18);body.scale.set(1,1,1);g.add(body);
    for(const y of[0.14,0.68]){
      const hoop=new THREE.Mesh(new THREE.TorusGeometry(0.305,0.018,8,28),std(THREE,0x3a3a42,0.5));
      hoop.rotation.x=Math.PI/2;hoop.position.y=y;g.add(hoop);
    }
    return g;
  },
  crate(THREE,mats,s=0.62){
    const g=new THREE.Group();g.add(box(THREE,mats.bark,s,s,s,0,s/2,0));
    for(const a of[0,Math.PI/2]){
      const brace=box(THREE,mats.bark,s*1.32,0.09,0.03,0,s/2,s/2+0.015);
      brace.rotation.z=a?0.72:-0.72;g.add(brace);
    }
    return g;
  },
  fence(THREE,mats,rnd,length=6){
    const g=new THREE.Group(),n=Math.floor(length/0.85);
    for(let i=0;i<=n;i++){
      const post=box(THREE,mats.bark,0.09,0.95+rnd()*0.12,0.09,i*0.85-length/2,0.48,0);
      post.rotation.z=(rnd()-0.5)*0.07;g.add(post);
    }
    for(const y of[0.38,0.78]) g.add(box(THREE,mats.bark,length,0.07,0.045,0,y,0.055));
    return g;
  },
  signpost(THREE,mats){
    const g=new THREE.Group();
    g.add(cyl(THREE,mats.bark,0.05,0.07,2.0,0,1.0,0,10));
    const board=box(THREE,mats.bark,1.05,0.24,0.05,0.42,1.72,0);board.rotation.z=0.06;g.add(board);
    const board2=box(THREE,mats.bark,0.85,0.22,0.05,-0.34,1.42,0);board2.rotation.z=-0.05;g.add(board2);
    return g;
  },
  bridge(THREE,mats,length=7,width=2.2){
    const g=new THREE.Group();
    for(let i=0;i<14;i++){
      const u=i/13,x=(u-0.5)*length,y=Math.sin(u*Math.PI)*0.55;
      const plank=box(THREE,mats.bark,length/13.5,0.09,width,x,y,0);
      plank.rotation.z=Math.cos(u*Math.PI)*0.32;g.add(plank);
    }
    for(const sz of[-1,1])for(let i=0;i<=6;i++){
      const u=i/6,x=(u-0.5)*length,y=Math.sin(u*Math.PI)*0.55;
      g.add(cyl(THREE,mats.bark,0.04,0.04,0.85,x,y+0.42,sz*(width/2-0.06),8));
    }
    return g;
  },
};
export function buildPropRow(THREE,mats,rnd,{xRange=[-30,30],z=2.1,spacing=7}={}){
  const g=new THREE.Group(),lanterns=[];
  for(let x=xRange[0];x<xRange[1];x+=spacing){
    const l=PROPS.lantern(THREE,mats);l.position.set(x+(rnd()-0.5)*2,0,z+(rnd()-0.5)*0.5);
    g.add(l);lanterns.push(l);
    if(rnd()<0.6){const b=PROPS.barrel(THREE,mats);b.position.set(x+1.6,0,z+0.7);g.add(b);}
    if(rnd()<0.5){const c=PROPS.crate(THREE,mats);c.position.set(x-1.8,0,z+0.6);c.rotation.y=rnd();g.add(c);}
  }
  const sign=PROPS.signpost(THREE,mats);sign.position.set(14,0,-2.0);g.add(sign);
  g.userData.lanterns=lanterns;
  return g;
}
