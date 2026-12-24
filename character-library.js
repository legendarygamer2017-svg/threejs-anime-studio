// Parametric character-parts library: hairstyles, eyes, muscle, skin, clothing,
// weapons, shoes, accessories. Every builder: (THREE, params) -> THREE.Group/mesh.
// Attach points: hair/eyes/hat -> head joint; clothing -> chest/pelvis; weapon -> wrist;
// shoes -> ankle; accessory -> named joint. Colours are hex numbers.
const std=(THREE,c,r=0.75,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function mesh(THREE,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;return o;}

export const SKIN_TONES=[0xffe0bd,0xf6cfae,0xe8b48c,0xc98a5e,0x9c6642,0x6f452a];
export const HAIR_COLORS=[0xe8d9a8,0xf2e6c8,0xc9a86a,0x8a5a34,0x3a2a1e,0x1c1c22,0xb8bcc4,0xd96a8a,0x7a4fd0,0x3f7fbf,0x3fae7a,0xc93b3b];
export const EYE_COLORS=[0xb06a00,0x5a3a1a,0x2e6b4f,0x2e5a8a,0x6a4fd0,0xc93b5a,0x8a8d90,0xd9a441];

export const HAIRSTYLES={
  braidLong(THREE,{color=0xe8d9a8,length=0.62}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.55);
    g.add(mesh(THREE,new THREE.SphereGeometry(0.116,32,24),m,-0.028,0.045,0));
    const n=Math.round(length/0.085);
    for(let i=0;i<n;i++) g.add(mesh(THREE,new THREE.SphereGeometry(0.052-i*0.003,18,14),m,-0.10-i*0.018,-0.02-i*0.085,(i%2?1:-1)*0.012));
    return g;
  },
  twinTails(THREE,{color=0xd96a8a,length=0.5}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.55);
    g.add(mesh(THREE,new THREE.SphereGeometry(0.116,32,24),m,-0.02,0.05,0));
    for(const s of[-1,1])for(let i=0;i<6;i++)
      g.add(mesh(THREE,new THREE.SphereGeometry(0.05-i*0.004,18,14),m,-0.03-i*0.012,0.02-i*(length/6),s*(0.11+i*0.012)));
    return g;
  },
  bob(THREE,{color=0x3a2a1e}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.55);
    const cap=mesh(THREE,new THREE.SphereGeometry(0.122,32,24),m,-0.015,0.035,0);cap.scale.set(1,1.12,1);g.add(cap);
    return g;
  },
  ponytail(THREE,{color=0x1c1c22,length=0.55}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.55);
    g.add(mesh(THREE,new THREE.SphereGeometry(0.114,32,24),m,-0.025,0.05,0));
    for(let i=0;i<7;i++) g.add(mesh(THREE,new THREE.SphereGeometry(0.048-i*0.004,18,14),m,-0.11-i*0.02,0.09-i*(length/7),0));
    return g;
  },
  spiky(THREE,{color=0x3f7fbf}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.6);
    g.add(mesh(THREE,new THREE.SphereGeometry(0.108,28,20),m,-0.02,0.055,0));
    for(let i=0;i<11;i++){
      const a=i/11*6.28,spike=mesh(THREE,new THREE.ConeGeometry(0.032,0.17,10),m,
        Math.cos(a)*0.055,0.15,Math.sin(a)*0.075);
      spike.rotation.set(Math.sin(a)*0.7,0,-Math.cos(a)*0.7);g.add(spike);
    }
    return g;
  },
  longStraight(THREE,{color=0xb8bcc4,length=0.7}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.5);
    g.add(mesh(THREE,new THREE.SphereGeometry(0.116,32,24),m,-0.025,0.045,0));
    const fall=mesh(THREE,new THREE.CylinderGeometry(0.105,0.085,length,24),m,-0.075,-length/2+0.06,0);
    fall.scale.z=1.15;g.add(fall);
    for(const s of[-1,1]) g.add(mesh(THREE,new THREE.CylinderGeometry(0.026,0.014,length*0.62,12),m,0.015,-length*0.3,s*0.105));
    return g;
  },
};
export function buildEyes(THREE,{color=0xb06a00,size=1,lash=true}={}){
  const g=new THREE.Group();
  for(const s of[-1,1]){
    const white=mesh(THREE,new THREE.SphereGeometry(0.021*size,24,18),std(THREE,0xffffff,0.25),0.082,0.012,s*0.042);
    white.scale.set(0.55,1.3,0.95);g.add(white);
    const iris=mesh(THREE,new THREE.SphereGeometry(0.0135*size,20,14),std(THREE,color,0.2),0.094,0.012,s*0.042);
    iris.scale.set(0.5,1.25,0.85);g.add(iris);
    const pupil=mesh(THREE,new THREE.SphereGeometry(0.006*size,14,10),std(THREE,0x1a1208,0.2),0.100,0.012,s*0.042);
    pupil.scale.set(0.5,1.2,0.8);g.add(pupil);
    if(lash){
      const l=mesh(THREE,new THREE.TorusGeometry(0.020*size,0.0035,8,20,Math.PI),std(THREE,0x2a1c12,0.6),0.092,0.020,s*0.042);
      l.rotation.set(0,Math.PI/2,0);g.add(l);
    }
  }
  return g;
}
// muscle: 0 slim .. 1 athletic .. 2 bulky. Returns radii multipliers per limb.
export function muscleProfile(level=0.6){
  const k=0.78+level*0.42;
  return {thigh:0.075*k,shank:0.05*k,upperArm:0.052*k,forearm:0.038*k,
          chest:0.135*(0.9+level*0.22),shoulder:0.062*k,neck:0.045*(0.9+level*0.25)};
}
export const CLOTHING={
  mageDress(THREE,{main=0x2a7d76,trim=0xd9a441,cloth=null}={}){
    const g=new THREE.Group();
    const m=new THREE.MeshStandardMaterial({color:main,roughness:0.85,map:cloth||null,side:THREE.DoubleSide});
    const skirt=mesh(THREE,new THREE.CylinderGeometry(0.15,0.27,0.33,36,4,true),m,0,-0.14,0);
    skirt.scale.z=1.15;g.add(skirt);
    const hem=mesh(THREE,new THREE.TorusGeometry(0.272,0.014,10,44),std(THREE,trim,0.35,0.65),0,-0.305,0);
    hem.rotation.x=Math.PI/2;hem.scale.set(1,1.15,1);g.add(hem);
    return g; // attach to pelvis
  },
  cloak(THREE,{color=0x1d6a6e,length=0.95,width=0.52}={}){
    const geo=new THREE.PlaneGeometry(width,length,6,8);
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:0.9,side:THREE.DoubleSide}));
    m.castShadow=true;m.frustumCulled=false;
    m.userData={clothSim:true,length,width};
    return m; // verlet cloth, top row pinned to shoulders (see scene.js)
  },
  armorVest(THREE,{color=0x8a8d90,trim=0xd9a441}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.35,0.8);
    const chest=mesh(THREE,new THREE.CylinderGeometry(0.155,0.125,0.30,28),m,0,-0.15,0);
    chest.scale.z=1.35;g.add(chest);
    for(const s of[-1,1]) g.add(mesh(THREE,new THREE.SphereGeometry(0.085,22,16),m,0,0.0,s*0.155));
    const emblem=mesh(THREE,new THREE.OctahedronGeometry(0.04),std(THREE,trim,0.3,0.7),0.145,-0.14,0);
    g.add(emblem);return g; // attach to chest
  },
  robe(THREE,{color=0x4a3a6b,trim=0xd9a441}={}){
    const g=new THREE.Group();
    const m=new THREE.MeshStandardMaterial({color,roughness:0.9,side:THREE.DoubleSide});
    const skirt=mesh(THREE,new THREE.CylinderGeometry(0.16,0.34,0.78,36,4,true),m,0,-0.36,0);
    skirt.scale.z=1.12;g.add(skirt);
    const sash=mesh(THREE,new THREE.TorusGeometry(0.145,0.026,10,36),std(THREE,trim,0.5,0.4),0,0.02,0);
    sash.rotation.x=Math.PI/2;sash.scale.set(1,1.25,1);g.add(sash);
    return g;
  },
};
export const WEAPONS={
  crystalStaff(THREE,{shaft=0x6b4a2f,crystal=0x9ff3ff,length=1.55}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.022,length,16),std(THREE,shaft,0.85),0,0.18,0));
    const ring=mesh(THREE,new THREE.TorusGeometry(0.075,0.014,10,32),std(THREE,0xd9a441,0.35,0.65),0,length*0.66,0);
    g.add(ring);
    const gem=new THREE.Mesh(new THREE.OctahedronGeometry(0.085),
      new THREE.MeshStandardMaterial({color:crystal,emissive:0x1fb6c9,emissiveIntensity:1.4,roughness:0.2}));
    gem.position.y=length*0.66;g.add(gem);g.userData.crystal=gem;
    for(let i=0;i<5;i++){
      const a=i/5*6.28;
      g.add(mesh(THREE,new THREE.OctahedronGeometry(0.022),
        new THREE.MeshStandardMaterial({color:crystal,emissive:0x1fb6c9,emissiveIntensity:0.9,roughness:0.2}),
        Math.cos(a)*0.075,length*0.66+Math.sin(a)*0.075,Math.sin(a)*0.02));
    }
    return g; // attach to wrist, grip at origin
  },
  sword(THREE,{blade=0xc8ccd4,guard=0xd9a441,length=0.95}={}){
    const g=new THREE.Group();
    const b=mesh(THREE,new THREE.BoxGeometry(0.012,length,0.055),std(THREE,blade,0.25,0.9),0,length/2+0.10,0);
    g.add(b);
    const tip=mesh(THREE,new THREE.ConeGeometry(0.028,0.13,4),std(THREE,blade,0.25,0.9),0,length+0.16,0);
    tip.scale.z=0.45;g.add(tip);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.035,0.035,0.20),std(THREE,guard,0.35,0.65),0,0.09,0));
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.02,0.17,14),std(THREE,0x4a3220,0.85),0,0,0));
    g.add(mesh(THREE,new THREE.SphereGeometry(0.03,16,12),std(THREE,guard,0.35,0.65),0,-0.10,0));
    return g;
  },
  bow(THREE,{wood=0x6b4a2f,length=1.25}={}){
    const g=new THREE.Group();
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,-length/2,0),new THREE.Vector3(0.16,-length/4,0),
      new THREE.Vector3(0.20,0,0),new THREE.Vector3(0.16,length/4,0),
      new THREE.Vector3(0,length/2,0)]);
    g.add(mesh(THREE,new THREE.TubeGeometry(curve,24,0.016,10),std(THREE,wood,0.8)));
    const string=mesh(THREE,new THREE.CylinderGeometry(0.003,0.003,length,6),std(THREE,0xe8e0cc,0.9),0,0,0);
    g.add(string);
    return g;
  },
  dagger(THREE,opts={}){const s=WEAPONS.sword(THREE,{...opts,length:0.34});return s;},
};
export const SHOES={
  boot(THREE,{color=0x6b4a2f,cuff=0x2a7d76,ankleH=0.064}={}){
    const g=new THREE.Group();
    const foot=mesh(THREE,new THREE.BoxGeometry(0.21,0.055,0.085),std(THREE,color,0.8),0.055,-ankleH+0.028,0);
    g.add(foot);
    const toe=mesh(THREE,new THREE.SphereGeometry(0.045,18,12),std(THREE,color,0.8),0.155,-ankleH+0.028,0);
    toe.scale.set(1.1,0.62,0.95);g.add(toe);
    return g; // attach to ankle; cuff added on shank separately
  },
  shoe(THREE,{color=0x3a3a42,ankleH=0.064}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(0.20,0.045,0.08),std(THREE,color,0.7),0.05,-ankleH+0.023,0));
    const toe=mesh(THREE,new THREE.SphereGeometry(0.042,18,12),std(THREE,color,0.7),0.145,-ankleH+0.023,0);
    toe.scale.set(1.1,0.55,0.95);g.add(toe);
    return g;
  },
  sandal(THREE,{color=0x8a6a44,ankleH=0.064}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(0.21,0.025,0.085),std(THREE,color,0.9),0.055,-ankleH+0.013,0));
    for(const x of[0.0,0.09]){
      const strap=mesh(THREE,new THREE.TorusGeometry(0.045,0.009,8,20,Math.PI),std(THREE,color,0.9),x,-ankleH+0.03,0);
      strap.rotation.y=Math.PI/2;g.add(strap);
    }
    return g;
  },
};
export const ACCESSORIES={
  elfEars(THREE,{skin=0xf6cfae,length=0.20}={}){
    const g=new THREE.Group();
    for(const s of[-1,1]){
      const ear=mesh(THREE,new THREE.ConeGeometry(0.035,length,14),std(THREE,skin,0.6),-0.01,0.035,s*0.13);
      ear.rotation.x=s*1.85;g.add(ear);
    }
    return g;
  },
  circlet(THREE,{color=0xd9a441,gem=0x9ff3ff}={}){
    const g=new THREE.Group();
    const band=mesh(THREE,new THREE.TorusGeometry(0.108,0.010,10,40),std(THREE,color,0.3,0.75),-0.01,0.075,0);
    band.rotation.x=Math.PI/2-0.18;g.add(band);
    g.add(mesh(THREE,new THREE.OctahedronGeometry(0.024),
      new THREE.MeshStandardMaterial({color:gem,emissive:0x1fb6c9,emissiveIntensity:1.0,roughness:0.2}),0.095,0.055,0));
    return g;
  },
  witchHat(THREE,{color=0x2e2a4a,band=0xd9a441}={}){
    const g=new THREE.Group();
    const brim=mesh(THREE,new THREE.CylinderGeometry(0.24,0.26,0.02,36),std(THREE,color,0.9),0,0.10,0);
    g.add(brim);
    const cone=mesh(THREE,new THREE.ConeGeometry(0.14,0.46,28),std(THREE,color,0.9),-0.03,0.33,0);
    cone.rotation.z=0.16;g.add(cone);
    const b=mesh(THREE,new THREE.CylinderGeometry(0.145,0.15,0.06,28),std(THREE,band,0.5,0.4),0,0.145,0);
    g.add(b);return g;
  },
  earrings(THREE,{color=0xd9a441}={}){
    const g=new THREE.Group();
    for(const s of[-1,1])
      g.add(mesh(THREE,new THREE.OctahedronGeometry(0.016),
        new THREE.MeshStandardMaterial({color,emissive:0x8a5a00,emissiveIntensity:0.5,roughness:0.3,metalness:0.7}),
        -0.01,-0.045,s*0.105));
    return g;
  },
  backpack(THREE,{color=0x6b4a2f}={}){
    const g=new THREE.Group();
    const pack=mesh(THREE,new THREE.BoxGeometry(0.20,0.42,0.34),std(THREE,color,0.9),-0.20,-0.18,0);
    g.add(pack);
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.07,0.07,0.36,16),std(THREE,0x2a7d76,0.9),-0.20,0.10,0))
      .children;
    const roll=g.children[g.children.length-1];roll.rotation.x=Math.PI/2;
    return g; // attach to chest
  },
};
// One-call character spec for future episodes (data only; scene builds from it)
export const CHARACTER_PRESETS={
  liora:{height:1.65,skin:0xf6cfae,muscle:0.55,hair:'braidLong',hairColor:0xe8d9a8,
    eyes:0xb06a00,clothing:'mageDress',cloak:0x1d6a6e,weapon:'crystalStaff',
    shoes:'boot',accessories:['elfEars','circlet','earrings']},
  knight:{height:1.82,skin:0xe8b48c,muscle:1.35,hair:'spiky',hairColor:0x3a2a1e,
    eyes:0x2e5a8a,clothing:'armorVest',weapon:'sword',shoes:'boot',accessories:[]},
  witch:{height:1.58,skin:0xffe0bd,muscle:0.4,hair:'longStraight',hairColor:0x7a4fd0,
    eyes:0x6a4fd0,clothing:'robe',cloak:0x2e2a4a,weapon:'crystalStaff',
    shoes:'shoe',accessories:['witchHat','earrings']},
};
