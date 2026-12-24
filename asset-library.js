// Parametric asset library: nature, architecture, animals, creatures, weapons.
// Builders: (THREE, params) -> THREE.Group. Facing +X, ground y=0 unless noted.
const std=(THREE,c,r=0.85,m=0,map=null)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:map||null});
function mesh(THREE,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function rng(seed){let s=seed||7;return()=>{s=(s*16807)%2147483647;return s/2147483647;};}

export const NATURE={
  tree(THREE,{height=4.6,leaf=0x2f6b3c,bark=0x5b4230,leafMap=null,barkMap=null,seed=7}={}){
    const r=rng(seed),g=new THREE.Group(),s=height/4.6;
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.13*s,0.27*s,2.4*s,16),std(THREE,bark,1,0,barkMap),0,1.2*s,0));
    for(let b=0;b<6;b++){const a=b/6*6.28+r();
      const br=mesh(THREE,new THREE.CylinderGeometry(0.028*s,0.07*s,1.3*s,10),std(THREE,bark,1,0,barkMap),
        Math.cos(a)*0.44*s,(2.0+r()*0.9)*s,Math.sin(a)*0.44*s);
      br.rotation.set(Math.sin(a)*0.85,0,-Math.cos(a)*0.85);g.add(br);}
    for(let j=0;j<9;j++){const rad=(0.85+r()*0.75)*s,a=r()*6.28,d=r()*0.95*s;
      const blob=mesh(THREE,new THREE.SphereGeometry(rad,20,15),std(THREE,leaf,0.95,0,leafMap),
        Math.cos(a)*d,(2.9+r()*1.7)*s,Math.sin(a)*d);
      blob.scale.y=0.82;g.add(blob);}
    return g;
  },
  pineTree(THREE,{height=6,leaf=0x24543a,bark=0x4a3424}={}){
    const g=new THREE.Group(),s=height/6;
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.11*s,0.22*s,1.8*s,14),std(THREE,bark,1),0,0.9*s,0));
    for(let j=0;j<4;j++)
      g.add(mesh(THREE,new THREE.ConeGeometry((1.5-j*0.3)*s,2.2*s,20),std(THREE,leaf,0.95),0,(2.2+j*1.05)*s,0));
    return g;
  },
  branch(THREE,{length=1.4,bark=0x5b4230,leaf=0x3a7a44,leaves=true,seed=3}={}){
    const r=rng(seed),g=new THREE.Group();
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),
      new THREE.Vector3(length*0.4,length*0.12,0.05),new THREE.Vector3(length,length*0.3,-0.04)]);
    g.add(mesh(THREE,new THREE.TubeGeometry(curve,14,0.045,10),std(THREE,bark,1)));
    if(leaves)for(let i=0;i<14;i++){const u=0.35+r()*0.65,p=curve.getPoint(u);
      const l=mesh(THREE,new THREE.SphereGeometry(0.09+r()*0.07,14,10),std(THREE,leaf,0.95),
        p.x+(r()-0.5)*0.24,p.y+(r()-0.5)*0.2,p.z+(r()-0.5)*0.24);
      l.scale.y=0.65;g.add(l);}
    return g;
  },
  flower(THREE,{petal=0xf2a8c8,center=0xf7d154,stem=0x3a7a44,height=0.42,petals=7}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.012,0.016,height,8),std(THREE,stem,0.9),0,height/2,0));
    const leaf=mesh(THREE,new THREE.SphereGeometry(0.07,14,10),std(THREE,stem,0.9),0.06,height*0.42,0);
    leaf.scale.set(1.5,0.35,0.7);leaf.rotation.z=0.5;g.add(leaf);
    for(let i=0;i<petals;i++){const a=i/petals*6.28;
      const p=mesh(THREE,new THREE.SphereGeometry(0.055,16,12),std(THREE,petal,0.65),
        Math.cos(a)*0.075,height,Math.sin(a)*0.075);
      p.scale.set(1.25,0.38,0.8);p.rotation.y=-a;g.add(p);}
    g.add(mesh(THREE,new THREE.SphereGeometry(0.038,16,12),std(THREE,center,0.7),0,height+0.012,0));
    return g;
  },
  rock(THREE,{size=0.5,color=0x8a8d90,seed=5}={}){
    const r=rng(seed),geo=new THREE.DodecahedronGeometry(size,1);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const k=0.82+r()*0.4;
      pos.setXYZ(i,pos.getX(i)*k,pos.getY(i)*k*0.78,pos.getZ(i)*k);
    }
    geo.computeVertexNormals();
    const m=mesh(THREE,geo,std(THREE,color,1),0,size*0.42,0);
    m.rotation.set(r(),r()*3,r());const g=new THREE.Group();g.add(m);return g;
  },
  soilPatch(THREE,{radius=1.6,color=0x5a4630}={}){
    const g=new THREE.Group();
    const disc=mesh(THREE,new THREE.CylinderGeometry(radius,radius*1.05,0.07,36),std(THREE,color,1),0,0.035,0);
    g.add(disc);
    const r=rng(11);
    for(let i=0;i<26;i++){const a=r()*6.28,d=r()*radius*0.9;
      g.add(mesh(THREE,new THREE.SphereGeometry(0.05+r()*0.09,12,9),std(THREE,0x6b543a,1),
        Math.cos(a)*d,0.07,Math.sin(a)*d));}
    return g;
  },
  sandDune(THREE,{width=6,height=1.1,color=0xe3c98f}={}){
    const geo=new THREE.SphereGeometry(width/2,36,20);
    const m=mesh(THREE,geo,std(THREE,color,1),0,-width/2+height,0);
    m.scale.set(1,1,0.62);const g=new THREE.Group();g.add(m);return g;
  },
  glassPane(THREE,{w=1.1,h=1.5,tint=0xbfe3f2,opacity=0.32}={}){
    const g=new THREE.Group();
    const glass=new THREE.Mesh(new THREE.BoxGeometry(w,h,0.025),
      new THREE.MeshPhysicalMaterial({color:tint,transparent:true,opacity,roughness:0.06,metalness:0,
        transmission:0.65,thickness:0.05,ior:1.5}));
    glass.position.y=h/2;g.add(glass);
    const frame=std(THREE,0x5b4230,0.85);
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.09,0.07,0.06),frame,0,h+0.02,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.09,0.07,0.06),frame,0,-0.01,0));
    for(const s of[-1,1])g.add(mesh(THREE,new THREE.BoxGeometry(0.07,h,0.06),frame,s*(w/2+0.02),h/2,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(0.045,h,0.045),frame,0,h/2,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.045,0.045),frame,0,h/2,0));
    return g;
  },
};
export const ARCHITECTURE={
  brickWall(THREE,{w=4,h=2.6,brick=0x9a5a44,mortar=0xcbb9a0,brickMap=null}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(w,h,0.24),std(THREE,mortar,1),0,h/2,0));
    const rows=Math.floor(h/0.21),cols=Math.floor(w/0.44);
    const inst=new THREE.InstancedMesh(new THREE.BoxGeometry(0.40,0.17,0.06),
      std(THREE,brick,0.95,0,brickMap),rows*cols);
    const d=new THREE.Object3D();let idx=0;const col=new THREE.Color();
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      d.position.set(-w/2+0.24+x*0.44+(y%2?0.22:0),0.13+y*0.21,0.135);
      d.rotation.set(0,0,0);d.updateMatrix();inst.setMatrixAt(idx,d.matrix);
      inst.setColorAt(idx,col.setHSL(0.045+((x*7+y*13)%10)*0.004,0.42,0.34+((x+y)%5)*0.025));idx++;
    }
    inst.castShadow=true;inst.receiveShadow=true;g.add(inst);
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.15,0.14,0.36),std(THREE,0x8a8d90,1),0,h+0.07,0));
    return g;
  },
  stoneWall(THREE,{w=5,h=1.5,color=0x8a8d90,seed=9}={}){
    const r=rng(seed),g=new THREE.Group();
    for(let y=0;y<4;y++)for(let x=0;x<Math.floor(w/0.62);x++){
      const st=mesh(THREE,new THREE.DodecahedronGeometry(0.30+r()*0.08,1),std(THREE,color,1),
        -w/2+0.35+x*0.62+(y%2?0.3:0),0.22+y*(h/4), (r()-0.5)*0.08);
      st.scale.y=0.72;st.rotation.y=r()*3;g.add(st);
    }
    return g;
  },
  house(THREE,opts={}){ // delegates shape language of scene-library buildHouse, standalone
    const {w=3.2,h=2.4,d=2.8,roof=0x8a4a3a,wall=0xe8dcc4}=opts,g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(w,h,d),std(THREE,wall,0.95),0,h/2,0));
    const rm=mesh(THREE,new THREE.ConeGeometry(Math.hypot(w,d)*0.62,h*0.62,4),std(THREE,roof,0.9),0,h+h*0.31,0);
    rm.rotation.y=Math.PI/4;rm.scale.set(1,1,d/w);g.add(rm);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.62,1.25,0.08),std(THREE,0x5b4230,0.9),0,0.63,d/2+0.03));
    const win=new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xff9a3c,emissiveIntensity:0.85});
    for(const s of[-1,1])g.add(mesh(THREE,new THREE.BoxGeometry(0.55,0.65,0.06),win,s*w*0.3,h*0.58,d/2+0.03));
    return g;
  },
  castle(THREE,{scale=1,stone=0x9aa0a8,roof=0x3f5a7a}={}){
    const g=new THREE.Group(),sm=std(THREE,stone,1),rm=std(THREE,roof,0.85);
    g.add(mesh(THREE,new THREE.BoxGeometry(7,9,6),sm,0,4.5,0));
    for(const sx of[-1,1])for(const sz of[-1,1]){
      g.add(mesh(THREE,new THREE.CylinderGeometry(1.35,1.55,11,20),sm,sx*4.1,5.5,sz*3.4));
      g.add(mesh(THREE,new THREE.ConeGeometry(1.85,3.2,20),rm,sx*4.1,12.6,sz*3.4));
    }
    const kr=mesh(THREE,new THREE.ConeGeometry(5.6,3.6,4),rm,0,10.8,0);kr.rotation.y=Math.PI/4;g.add(kr);
    const win=new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xff9a3c,emissiveIntensity:1});
    for(let i=0;i<14;i++)g.add(mesh(THREE,new THREE.BoxGeometry(0.42,0.8,0.08),win,-2.8+(i%5)*1.4,2.2+Math.floor(i/5)*2.6,3.03));
    g.add(mesh(THREE,new THREE.BoxGeometry(1.7,2.9,0.14),std(THREE,0x4a3220,0.9),0,1.45,3.05));
    g.scale.setScalar(scale);return g;
  },
};
// --- animals / creatures: quadruped base with parametric proportions ---
function quadruped(THREE,{bodyLen=1.0,bodyR=0.34,legLen=0.62,neckLen=0.34,headR=0.24,
  color=0x8a6a4a,belly=0xe8dcc4,ear='round',tail=0.5,snout=0.22}={}){
  const g=new THREE.Group(),m=std(THREE,color,0.9),bm=std(THREE,belly,0.9);
  const bodyY=legLen+bodyR*0.82;
  const body=mesh(THREE,new THREE.SphereGeometry(bodyR,28,20),m,0,bodyY,0);
  body.scale.set(bodyLen/(bodyR*2),1,0.88);g.add(body);
  const chest=mesh(THREE,new THREE.SphereGeometry(bodyR*0.92,24,18),bm,bodyLen*0.30,bodyY-bodyR*0.28,0);
  chest.scale.set(1.15,0.9,0.82);g.add(chest);
  const legs=[];
  for(const sx of[-1,1])for(const sz of[-1,1]){
    const hip=new THREE.Group();hip.position.set(sx*bodyLen*0.36,legLen+bodyR*0.35,sz*bodyR*0.62);
    const upper=mesh(THREE,new THREE.CylinderGeometry(bodyR*0.30,bodyR*0.20,legLen*0.55,14),m,0,-legLen*0.27,0);
    hip.add(upper);
    const knee=new THREE.Group();knee.position.y=-legLen*0.55;hip.add(knee);
    knee.add(mesh(THREE,new THREE.CylinderGeometry(bodyR*0.18,bodyR*0.13,legLen*0.45,12),m,0,-legLen*0.22,0));
    knee.add(mesh(THREE,new THREE.BoxGeometry(bodyR*0.55,0.07,bodyR*0.42),std(THREE,0x3a2c20,0.9),bodyR*0.14,-legLen*0.45,0));
    g.add(hip);legs.push({hip,knee,front:sx>0,side:sz});
  }
  const neck=new THREE.Group();neck.position.set(bodyLen*0.48,bodyY+bodyR*0.35,0);neck.rotation.z=-0.55;g.add(neck);
  neck.add(mesh(THREE,new THREE.CylinderGeometry(headR*0.62,bodyR*0.55,neckLen,16),m,0,neckLen/2,0));
  const head=new THREE.Group();head.position.y=neckLen;neck.add(head);
  const skull=mesh(THREE,new THREE.SphereGeometry(headR,28,20),m,headR*0.25,headR*0.35,0);
  skull.scale.set(1.12,0.95,0.88);head.add(skull);
  const muzzle=mesh(THREE,new THREE.SphereGeometry(headR*0.55,20,14),bm,headR*0.25+snout,headR*0.12,0);
  muzzle.scale.set(1.25,0.78,0.82);head.add(muzzle);
  head.add(mesh(THREE,new THREE.SphereGeometry(headR*0.16,14,10),std(THREE,0x2a1c14,0.6),headR*0.25+snout*1.75,headR*0.22,0));
  for(const s of[-1,1]){
    head.add(mesh(THREE,new THREE.SphereGeometry(headR*0.13,14,10),std(THREE,0x1a1208,0.3),
      headR*0.78,headR*0.55,s*headR*0.62));
    if(ear==='point'){
      const e=mesh(THREE,new THREE.ConeGeometry(headR*0.30,headR*0.85,12),m,headR*0.05,headR*1.18,s*headR*0.55);
      e.rotation.x=s*0.25;head.add(e);
    }else if(ear==='flop'){
      const e=mesh(THREE,new THREE.SphereGeometry(headR*0.42,16,12),m,headR*0.02,headR*0.62,s*headR*0.88);
      e.scale.set(0.65,1.35,0.4);head.add(e);
    }else{
      head.add(mesh(THREE,new THREE.SphereGeometry(headR*0.34,16,12),m,headR*0.02,headR*1.08,s*headR*0.58));
    }
  }
  const tailG=new THREE.Group();tailG.position.set(-bodyLen*0.5,bodyY+bodyR*0.3,0);g.add(tailG);
  const tc=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),
    new THREE.Vector3(-tail*0.55,tail*0.25,0),new THREE.Vector3(-tail*0.8,-tail*0.35,0)]);
  tailG.add(mesh(THREE,new THREE.TubeGeometry(tc,14,bodyR*0.13,10),m));
  g.userData={legs,head,neck,tail:tailG,bodyY};
  return g;
}
export const ANIMALS={
  dog(THREE,{color=0xb08a5a,size=1}={}){
    return quadruped(THREE,{bodyLen:0.78*size,bodyR:0.26*size,legLen:0.46*size,neckLen:0.22*size,
      headR:0.20*size,color,ear:'flop',tail:0.42*size,snout:0.20*size});
  },
  cat(THREE,{color=0x8a8d96,size=1}={}){
    const g=quadruped(THREE,{bodyLen:0.58*size,bodyR:0.19*size,legLen:0.34*size,neckLen:0.14*size,
      headR:0.165*size,color,ear:'point',tail:0.55*size,snout:0.10*size});
    return g;
  },
  cow(THREE,{color=0xf0eadc,patch=0x5a4632,size=1}={}){
    const g=quadruped(THREE,{bodyLen:1.55*size,bodyR:0.52*size,legLen:0.78*size,neckLen:0.34*size,
      headR:0.30*size,color,belly:color,ear:'flop',tail:0.85*size,snout:0.26*size});
    const r=rng(4);
    for(let i=0;i<7;i++){
      const p=mesh(THREE,new THREE.SphereGeometry((0.16+r()*0.2)*size,16,12),std(THREE,patch,0.95),
        (r()-0.5)*1.2*size,(0.95+r()*0.35)*size,(r()<0.5?-1:1)*0.44*size);
      p.scale.set(1.3,0.9,0.35);g.add(p);
    }
    for(const s of[-1,1]){
      const horn=mesh(THREE,new THREE.ConeGeometry(0.045*size,0.34*size,12),std(THREE,0xe8dcc4,0.7),
        0.78*size,1.78*size,s*0.30*size);
      horn.rotation.x=s*1.15;g.add(horn);
    }
    return g;
  },
  bear(THREE,{color=0x5a4030,size=1}={}){
    return quadruped(THREE,{bodyLen:1.35*size,bodyR:0.55*size,legLen:0.62*size,neckLen:0.24*size,
      headR:0.34*size,color,belly:0x7a5c42,ear:'round',tail:0.18*size,snout:0.24*size});
  },
  bird(THREE,{color=0x4a7fbf,belly=0xf0f4f8,size=1}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.8),s=size;
    const body=mesh(THREE,new THREE.SphereGeometry(0.16*s,24,18),m,0,0.30*s,0);
    body.scale.set(1.35,1,0.9);body.rotation.z=0.35;g.add(body);
    const chest=mesh(THREE,new THREE.SphereGeometry(0.125*s,20,14),std(THREE,belly,0.85),0.09*s,0.26*s,0);
    chest.scale.set(1.1,1,0.85);g.add(chest);
    g.add(mesh(THREE,new THREE.SphereGeometry(0.105*s,22,16),m,0.20*s,0.47*s,0));
    const beak=mesh(THREE,new THREE.ConeGeometry(0.035*s,0.15*s,12),std(THREE,0xe8a33c,0.6),0.33*s,0.45*s,0);
    beak.rotation.z=-Math.PI/2;g.add(beak);
    for(const sd of[-1,1]){
      g.add(mesh(THREE,new THREE.SphereGeometry(0.018*s,12,9),std(THREE,0x1a1208,0.3),0.26*s,0.51*s,sd*0.075*s));
      const wing=mesh(THREE,new THREE.SphereGeometry(0.16*s,20,14),m,-0.03*s,0.34*s,sd*0.13*s);
      wing.scale.set(1.5,0.55,0.28);wing.rotation.x=sd*0.25;g.add(wing);
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.011*s,0.011*s,0.20*s,8),std(THREE,0xe8a33c,0.7),0.03*s,0.10*s,sd*0.055*s));
    }
    const tail=mesh(THREE,new THREE.BoxGeometry(0.30*s,0.025*s,0.13*s),m,-0.30*s,0.34*s,0);
    tail.rotation.z=0.45;g.add(tail);
    g.userData={wings:g.children.filter(c=>c.geometry&&c.geometry.type==='SphereGeometry')};
    return g;
  },
  dragon(THREE,{color=0x3f7a5a,belly=0xe8d9a8,size=1}={}){
    const g=quadruped(THREE,{bodyLen:2.3*size,bodyR:0.62*size,legLen:0.85*size,neckLen:0.95*size,
      headR:0.40*size,color,belly,ear:'point',tail:1.9*size,snout:0.42*size});
    const wingM=new THREE.MeshStandardMaterial({color,roughness:0.85,side:THREE.DoubleSide});
    g.userData.wings=[];
    for(const s of[-1,1]){
      const wing=new THREE.Group();wing.position.set(0.25*size,1.55*size,s*0.42*size);
      const shape=new THREE.Shape();
      shape.moveTo(0,0);shape.lineTo(-1.15*size,1.25*size);shape.lineTo(-2.15*size,1.05*size);
      shape.lineTo(-1.65*size,0.42*size);shape.lineTo(-2.25*size,0.18*size);shape.lineTo(-0.9*size,-0.12*size);
      shape.closePath();
      const membrane=new THREE.Mesh(new THREE.ShapeGeometry(shape,6),wingM);
      membrane.castShadow=true;wing.add(membrane);
      wing.rotation.x=s>0?0.15:Math.PI-0.15;
      g.add(wing);g.userData.wings.push(wing);
      for(let i=0;i<6;i++){ // back spikes
        const spike=mesh(THREE,new THREE.ConeGeometry(0.09*size,0.34*size,10),std(THREE,0xe8dcc4,0.7),
          (0.85-i*0.36)*size,(1.62-Math.abs(i-2.5)*0.07)*size,0);
        spike.rotation.z=0.35;g.add(spike);
      }
    }
    for(const s of[-1,1]){
      const horn=mesh(THREE,new THREE.ConeGeometry(0.07*size,0.55*size,12),std(THREE,0xe8dcc4,0.7),
        1.55*size,2.35*size,s*0.24*size);
      horn.rotation.z=1.15;g.add(horn);
    }
    return g;
  },
  goblin(THREE,{skin=0x6fae5a,size=1}={}){
    // biped: big head, long ears/arms, hunched
    const g=new THREE.Group(),m=std(THREE,skin,0.85),s=size;
    const pelvisY=0.52*s;
    const torso=mesh(THREE,new THREE.SphereGeometry(0.24*s,24,18),std(THREE,0x6b4a2f,0.95),0,pelvisY+0.26*s,0);
    torso.scale.set(0.95,1.2,1.1);torso.rotation.z=0.22;g.add(torso);
    const head=mesh(THREE,new THREE.SphereGeometry(0.24*s,28,20),m,0.14*s,pelvisY+0.72*s,0);
    head.scale.set(1.05,0.95,0.92);g.add(head);
    for(const sd of[-1,1]){
      const ear=mesh(THREE,new THREE.ConeGeometry(0.055*s,0.42*s,12),m,0.08*s,pelvisY+0.80*s,sd*0.30*s);
      ear.rotation.x=sd*1.95;g.add(ear);
      g.add(mesh(THREE,new THREE.SphereGeometry(0.032*s,14,10),std(THREE,0xd9a441,0.3),0.335*s,pelvisY+0.76*s,sd*0.095*s));
      const arm=new THREE.Group();arm.position.set(0.05*s,pelvisY+0.44*s,sd*0.26*s);arm.rotation.z=0.25;g.add(arm);
      arm.add(mesh(THREE,new THREE.CylinderGeometry(0.055*s,0.04*s,0.52*s,14),m,0,-0.26*s,0));
      arm.add(mesh(THREE,new THREE.SphereGeometry(0.075*s,16,12),m,0.02*s,-0.56*s,0));
      const leg=new THREE.Group();leg.position.set(0,pelvisY,sd*0.13*s);g.add(leg);
      leg.add(mesh(THREE,new THREE.CylinderGeometry(0.085*s,0.055*s,pelvisY,14),m,0,-pelvisY/2,0));
      leg.add(mesh(THREE,new THREE.BoxGeometry(0.24*s,0.06*s,0.11*s),m,0.06*s,-pelvisY+0.03*s,0));
    }
    const nose=mesh(THREE,new THREE.ConeGeometry(0.045*s,0.20*s,12),m,0.40*s,pelvisY+0.68*s,0);
    nose.rotation.z=-Math.PI/2-0.25;g.add(nose);
    return g;
  },
  monster(THREE,{color=0x5a4a7a,size=1,eyes=3}={}){
    const g=quadruped(THREE,{bodyLen:1.5*size,bodyR:0.58*size,legLen:0.55*size,neckLen:0.3*size,
      headR:0.42*size,color,belly:0x8a7aa8,ear:'point',tail:0.9*size,snout:0.3*size});
    for(let i=0;i<eyes;i++){
      const a=(i-(eyes-1)/2)*0.5;
      g.add(mesh(THREE,new THREE.SphereGeometry(0.055*size,16,12),
        new THREE.MeshStandardMaterial({color:0xffd94a,emissive:0xcc8800,emissiveIntensity:0.9}),
        1.18*size,(1.32+Math.cos(a)*0.16)*size,Math.sin(a)*0.34*size));
    }
    for(let i=0;i<8;i++){ // teeth
      const tooth=mesh(THREE,new THREE.ConeGeometry(0.028*size,0.13*size,8),std(THREE,0xf4efe2,0.5),
        1.32*size,0.98*size,(i-3.5)*0.07*size);
      tooth.rotation.x=Math.PI;g.add(tooth);
    }
    for(let i=0;i<7;i++){
      const spike=mesh(THREE,new THREE.ConeGeometry(0.09*size,0.38*size,10),std(THREE,0x2e2440,0.8),
        (0.6-i*0.24)*size,1.52*size,0);
      spike.rotation.z=0.3;g.add(spike);
    }
    return g;
  },
};
export const WEAPON_ASSETS={
  sword(THREE,{blade=0xc8ccd4,length=0.95}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(0.012,length,0.055),std(THREE,blade,0.25,0.9),0,length/2+0.10,0));
    const tip=mesh(THREE,new THREE.ConeGeometry(0.028,0.13,4),std(THREE,blade,0.25,0.9),0,length+0.16,0);
    tip.scale.z=0.45;g.add(tip);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.035,0.035,0.20),std(THREE,0xd9a441,0.35,0.65),0,0.09,0));
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.02,0.17,14),std(THREE,0x4a3220,0.85),0,0,0));
    return g;
  },
  axe(THREE,{length=0.85}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.022,0.026,length,14),std(THREE,0x6b4a2f,0.9),0,length/2-0.12,0));
    const head=mesh(THREE,new THREE.CylinderGeometry(0.30,0.30,0.035,24,1,false,0,Math.PI),
      std(THREE,0xb8bcc4,0.3,0.85),0.10,length-0.22,0);
    head.rotation.set(Math.PI/2,0,-Math.PI/2);g.add(head);
    return g;
  },
  spear(THREE,{length=2.1}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.022,length,14),std(THREE,0x6b4a2f,0.9),0,length/2-0.3,0));
    const tip=mesh(THREE,new THREE.ConeGeometry(0.045,0.34,14),std(THREE,0xc8ccd4,0.25,0.9),0,length-0.13,0);
    tip.scale.z=0.45;g.add(tip);
    return g;
  },
  shield(THREE,{color=0x2a7d76,radius=0.42}={}){
    const g=new THREE.Group();
    const disc=mesh(THREE,new THREE.CylinderGeometry(radius,radius*0.92,0.045,36),std(THREE,color,0.5,0.35),0,0,0);
    disc.rotation.z=Math.PI/2;g.add(disc);
    const boss=mesh(THREE,new THREE.SphereGeometry(0.10,20,14),std(THREE,0xd9a441,0.3,0.7),0.045,0,0);
    boss.scale.x=0.55;g.add(boss);
    const rim=mesh(THREE,new THREE.TorusGeometry(radius,0.022,10,44),std(THREE,0xd9a441,0.35,0.65),0,0,0);
    rim.rotation.y=Math.PI/2;g.add(rim);
    return g;
  },
};
