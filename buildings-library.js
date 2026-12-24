// Buildings ancient -> skyscraper + interiors/furniture across centuries.
// Builders (THREE, params) -> Group, ground y=0, front facing +Z unless noted.
const std=(THREE,c,r=0.88,m=0,map=null)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:map||null});
function mesh(THREE,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function rng(seed){let s=seed||7;return()=>{s=(s*16807)%2147483647;return s/2147483647;};}
const winLit=(THREE,warm=0xffd98a)=>new THREE.MeshStandardMaterial({color:warm,emissive:0xff9a3c,emissiveIntensity:0.8,roughness:0.4});
const winGlass=(THREE)=>new THREE.MeshPhysicalMaterial({color:0x9fc4d8,transparent:true,opacity:0.6,roughness:0.08,metalness:0.15,transmission:0.4});

export const BUILDINGS={
  hut(THREE,{radius=2.2,height=2.2,thatch=0xb59a5e,wall=0xcbb490}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(radius,radius*1.05,height,26),std(THREE,wall,1),0,height/2,0));
    g.add(mesh(THREE,new THREE.ConeGeometry(radius*1.35,height*0.95,26),std(THREE,thatch,1),0,height+height*0.45,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(0.72,1.35,0.09),std(THREE,0x5b4230,0.95),0,0.68,radius*0.98));
    return g;
  },
  greekTemple(THREE,{w=12,d=7,columns=8,stone=0xe8e0cc}={}){
    const g=new THREE.Group(),m=std(THREE,stone,0.92);
    for(let i=0;i<3;i++)g.add(mesh(THREE,new THREE.BoxGeometry(w+1.6-i*0.55,0.32,d+1.6-i*0.55),m,0,0.16+i*0.32,0));
    const colH=4.6;
    const colGeo=new THREE.CylinderGeometry(0.30,0.36,colH,20);
    const positions=[];
    for(let i=0;i<columns;i++){const x=-w/2+0.7+i*(w-1.4)/(columns-1);
      positions.push([x,d/2-0.7],[x,-d/2+0.7]);}
    for(let i=1;i<4;i++){const z=-d/2+0.7+i*(d-1.4)/4;
      positions.push([-w/2+0.7,z],[w/2-0.7,z]);}
    positions.forEach(([x,z])=>{
      g.add(mesh(THREE,colGeo,m,x,0.96+colH/2,z));
      g.add(mesh(THREE,new THREE.BoxGeometry(0.82,0.22,0.82),m,x,0.96+colH+0.11,z));
      g.add(mesh(THREE,new THREE.BoxGeometry(0.80,0.18,0.80),m,x,1.02,z));
    });
    g.add(mesh(THREE,new THREE.BoxGeometry(w-1.8,colH,d-2.2),m,0,0.96+colH/2,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.7,0.55,d+0.7),m,0,0.96+colH+0.48,0));
    const ped=mesh(THREE,new THREE.CylinderGeometry(0.01,(w+0.7)/2,1.7,4),m,0,0.96+colH+1.6,0);
    ped.rotation.y=Math.PI/4;ped.scale.set(1,1,(d+0.7)/(w+0.7));g.add(ped);
    return g;
  },
  romanArch(THREE,{w=7,h=6.5,stone=0xd8c8a8}={}){
    const g=new THREE.Group(),m=std(THREE,stone,0.95);
    for(const s of[-1,1])g.add(mesh(THREE,new THREE.BoxGeometry(1.7,h,1.7),m,s*(w/2-0.85),h/2,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w,1.5,1.9),m,0,h+0.55,0));
    const arch=mesh(THREE,new THREE.TorusGeometry(w/2-0.9,0.55,14,36,Math.PI),m,0,h-1.1,0);
    g.add(arch);
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.5,0.4,2.2),m,0,h+1.5,0));
    return g;
  },
  medievalHouse(THREE,{w=4.2,h=5.4,d=3.6}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(w,h*0.52,d),std(THREE,0xcbb9a0,0.98),0,h*0.26,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w*1.06,h*0.48,d*1.06),std(THREE,0xf0e6d2,0.95),0,h*0.52+h*0.24,0));
    const beam=std(THREE,0x4a3424,0.95);
    for(const fx of[-0.48,-0.16,0.16,0.48])
      g.add(mesh(THREE,new THREE.BoxGeometry(0.14,h*0.48,0.07),beam,fx*w,h*0.76,d*0.535));
    g.add(mesh(THREE,new THREE.BoxGeometry(w*1.07,0.15,0.07),beam,0,h*0.76,d*0.535));
    const roof=mesh(THREE,new THREE.ConeGeometry(Math.hypot(w,d)*0.66,h*0.52,4),std(THREE,0x7a4a38,0.95),0,h+h*0.24,0);
    roof.rotation.y=Math.PI/4;roof.scale.set(1,1,d/w);g.add(roof);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.8,1.6,0.09),std(THREE,0x4a3424,0.95),-w*0.22,0.8,d/2+0.04));
    for(const [x,y] of[[w*0.24,1.5],[-w*0.26,h*0.76],[w*0.26,h*0.76]])
      g.add(mesh(THREE,new THREE.BoxGeometry(0.62,0.78,0.07),winLit(THREE),x,y,d*0.54));
    return g;
  },
  castle(THREE,{scale=1}={}){
    const g=new THREE.Group(),stone=std(THREE,0x9aa0a8,1),roof=std(THREE,0x3f5a7a,0.85);
    g.add(mesh(THREE,new THREE.BoxGeometry(7,9,6),stone,0,4.5,0));
    for(const sx of[-1,1])for(const sz of[-1,1]){
      g.add(mesh(THREE,new THREE.CylinderGeometry(1.35,1.55,11,20),stone,sx*4.1,5.5,sz*3.4));
      g.add(mesh(THREE,new THREE.ConeGeometry(1.85,3.2,20),roof,sx*4.1,12.6,sz*3.4));
    }
    const kr=mesh(THREE,new THREE.ConeGeometry(5.6,3.6,4),roof,0,10.8,0);kr.rotation.y=Math.PI/4;g.add(kr);
    for(let i=0;i<14;i++)g.add(mesh(THREE,new THREE.BoxGeometry(0.42,0.8,0.08),winLit(THREE),
      -2.8+(i%5)*1.4,2.2+Math.floor(i/5)*2.6,3.03));
    g.add(mesh(THREE,new THREE.BoxGeometry(1.7,2.9,0.14),std(THREE,0x4a3220,0.9),0,1.45,3.05));
    g.scale.setScalar(scale);return g;
  },
  cathedral(THREE,{w=9,h=15,d=16,stone=0xcabfa8}={}){
    const g=new THREE.Group(),m=std(THREE,stone,0.95);
    g.add(mesh(THREE,new THREE.BoxGeometry(w,h*0.52,d),m,0,h*0.26,0));
    const roof=mesh(THREE,new THREE.CylinderGeometry(0.01,w*0.62,h*0.30,4),std(THREE,0x5a6b7a,0.9),0,h*0.67,0);
    roof.rotation.y=Math.PI/4;roof.scale.set(1,1,d/w);g.add(roof);
    for(const s of[-1,1]){
      g.add(mesh(THREE,new THREE.BoxGeometry(2.3,h*0.78,2.3),m,s*(w/2-1.15),h*0.39,d/2-1.15));
      g.add(mesh(THREE,new THREE.ConeGeometry(1.85,h*0.34,4),std(THREE,0x5a6b7a,0.9),s*(w/2-1.15),h*0.95,d/2-1.15))
        .children;
      g.children[g.children.length-1].rotation.y=Math.PI/4;
      const win=mesh(THREE,new THREE.CylinderGeometry(0.55,0.55,0.09,24),
        new THREE.MeshStandardMaterial({color:0x7ab8e8,emissive:0x3a6b9e,emissiveIntensity:0.7}),
        s*(w/2-1.15),h*0.58,d/2+0.03);
      win.rotation.x=Math.PI/2;g.add(win);
    }
    const rose=mesh(THREE,new THREE.CylinderGeometry(1.25,1.25,0.10,36),
      new THREE.MeshStandardMaterial({color:0xe88ab8,emissive:0x9e3a6b,emissiveIntensity:0.65}),0,h*0.46,d/2+0.03);
    rose.rotation.x=Math.PI/2;g.add(rose);
    g.add(mesh(THREE,new THREE.BoxGeometry(1.7,3.1,0.14),std(THREE,0x4a3424,0.92),0,1.55,d/2+0.05));
    return g;
  },
  pagoda(THREE,{tiers=5,base=5.2}={}){
    const g=new THREE.Group();
    let w=base,y=0;
    for(let i=0;i<tiers;i++){
      const th=1.55;
      g.add(mesh(THREE,new THREE.BoxGeometry(w,th,w),std(THREE,i%2?0xe8ddc8:0xc93b3b,0.92),0,y+th/2,0));
      const roof=mesh(THREE,new THREE.ConeGeometry(w*0.92,0.85,4),std(THREE,0x33383f,0.9),0,y+th+0.42,0);
      roof.rotation.y=Math.PI/4;g.add(roof);
      for(const s of[-1,1])g.add(mesh(THREE,new THREE.BoxGeometry(0.55,0.7,0.07),winLit(THREE),s*w*0.24,y+th*0.55,w/2+0.03));
      y+=th+0.55;w*=0.82;
    }
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.035,0.06,1.5,12),std(THREE,0xd9a441,0.35,0.7),0,y+0.6,0));
    g.add(mesh(THREE,new THREE.SphereGeometry(0.14,18,12),std(THREE,0xd9a441,0.3,0.75),0,y+1.35,0));
    return g;
  },
  mosque(THREE,{w=10,d=10}={}){
    const g=new THREE.Group(),m=std(THREE,0xf0e9da,0.92);
    g.add(mesh(THREE,new THREE.BoxGeometry(w,4.6,d),m,0,2.3,0));
    const dome=mesh(THREE,new THREE.SphereGeometry(3.4,36,22,0,Math.PI*2,0,Math.PI*0.55),
      std(THREE,0x2a7d76,0.55,0.25),0,4.6,0);
    dome.scale.y=1.25;g.add(dome);
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.03,0.05,1.7,10),std(THREE,0xd9a441,0.35,0.7),0,9.3,0));
    for(const sx of[-1,1]){
      const mx=sx*(w/2+1.1);
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.42,0.55,11.5,18),m,mx,5.75,0));
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.72,0.72,0.28,20),m,mx,8.6,0));
      g.add(mesh(THREE,new THREE.ConeGeometry(0.62,2.0,18),std(THREE,0x2a7d76,0.6,0.2),mx,12.4,0));
    }
    for(let i=0;i<5;i++){
      const win=mesh(THREE,new THREE.CylinderGeometry(0.42,0.42,0.09,20),winLit(THREE),-3.2+i*1.6,2.9,d/2+0.03);
      win.rotation.x=Math.PI/2;g.add(win);
    }
    return g;
  },
  townhouse(THREE,{w=5,floors=4,brick=0x9a5a44}={}){
    const g=new THREE.Group(),h=floors*3.0;
    g.add(mesh(THREE,new THREE.BoxGeometry(w,h,5.4),std(THREE,brick,0.96),0,h/2,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.35,0.32,5.75),std(THREE,0xe8e0cc,0.92),0,h+0.16,0));
    for(let f=0;f<floors;f++)for(let i=0;i<3;i++){
      g.add(mesh(THREE,new THREE.BoxGeometry(0.78,1.35,0.09),f===0&&i===1?std(THREE,0x33302c,0.85):winGlass(THREE),
        -w/2+1.0+i*(w-2)/2,1.55+f*3.0,2.73));
      g.add(mesh(THREE,new THREE.BoxGeometry(0.95,0.10,0.16),std(THREE,0xe8e0cc,0.92),
        -w/2+1.0+i*(w-2)/2,0.82+f*3.0,2.76));
    }
    return g;
  },
  apartment(THREE,{w=14,floors=7,d=9,color=0xd8cfc0,seed=6}={}){
    const r=rng(seed),g=new THREE.Group(),h=floors*2.9;
    g.add(mesh(THREE,new THREE.BoxGeometry(w,h,d),std(THREE,color,0.94),0,h/2,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.3,0.35,d+0.3),std(THREE,0x8a8d90,0.95),0,h+0.17,0));
    const cols=Math.floor(w/1.9);
    const inst=new THREE.InstancedMesh(new THREE.BoxGeometry(1.05,1.35,0.08),
      new THREE.MeshStandardMaterial({roughness:0.25,metalness:0.15}),floors*cols*2);
    const dummy=new THREE.Object3D(),col=new THREE.Color();let idx=0;
    for(const side of[1,-1])for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
      dummy.position.set(-w/2+1.15+i*1.9,1.6+f*2.9,side*(d/2+0.03));
      dummy.rotation.set(0,0,0);dummy.updateMatrix();inst.setMatrixAt(idx,dummy.matrix);
      inst.setColorAt(idx,r()<0.42?col.set(0xffd98a):col.set(0x7fa8c0));idx++;
    }
    g.add(inst);
    for(let f=1;f<floors;f++)for(let i=0;i<cols;i+=2)
      g.add(mesh(THREE,new THREE.BoxGeometry(1.7,0.12,0.95),std(THREE,0xb8b0a0,0.95),
        -w/2+1.15+i*1.9,0.85+f*2.9,d/2+0.48));
    return g;
  },
  skyscraper(THREE,{w=13,d=13,floors=34,glass=0x6fa8c8,seed=10,spire=true}={}){
    const r=rng(seed),g=new THREE.Group(),h=floors*3.1;
    const core=mesh(THREE,new THREE.BoxGeometry(w,h,d),
      new THREE.MeshPhysicalMaterial({color:glass,roughness:0.10,metalness:0.35,
        transparent:true,opacity:0.92,transmission:0.18}),0,h/2,0);
    g.add(core);
    // mullion grid + lit windows (instanced, all 4 faces)
    const cols=Math.floor(w/1.55);
    const inst=new THREE.InstancedMesh(new THREE.BoxGeometry(1.18,2.2,0.06),
      new THREE.MeshStandardMaterial({roughness:0.2,metalness:0.2}),floors*cols*4);
    const dummy=new THREE.Object3D(),col=new THREE.Color();let idx=0;
    for(let face=0;face<4;face++)for(let f=0;f<floors;f++)for(let i=0;i<cols;i++){
      const u=-w/2+0.95+i*1.55,y=1.7+f*3.1;
      if(face===0)dummy.position.set(u,y,d/2+0.02);
      if(face===1)dummy.position.set(u,y,-d/2-0.02);
      if(face===2)dummy.position.set(w/2+0.02,y,u);
      if(face===3)dummy.position.set(-w/2-0.02,y,u);
      dummy.rotation.set(0,face>=2?Math.PI/2:0,0);dummy.updateMatrix();
      inst.setMatrixAt(idx,dummy.matrix);
      inst.setColorAt(idx,r()<0.38?col.set(0xffd98a):col.set(0xa8cce0));idx++;
    }
    g.add(inst);
    // stepped crown + spire + beacon
    g.add(mesh(THREE,new THREE.BoxGeometry(w*0.72,3.2,d*0.72),std(THREE,0x8a949e,0.5,0.5),0,h+1.6,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w*0.44,2.6,d*0.44),std(THREE,0x7a848e,0.5,0.5),0,h+4.5,0));
    if(spire){
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.05,0.30,9,14),std(THREE,0xb8bcc4,0.35,0.8),0,h+10.2,0));
      const beacon=new THREE.Mesh(new THREE.SphereGeometry(0.22,16,12),
        new THREE.MeshStandardMaterial({color:0xff3b30,emissive:0xff2018,emissiveIntensity:2.2}));
      beacon.position.y=h+14.8;g.add(beacon);g.userData.beacon=beacon;
    }
    g.add(mesh(THREE,new THREE.BoxGeometry(w+2.4,1.1,d+2.4),std(THREE,0x9aa0a8,0.9),0,0.55,0));
    return g;
  },
  tower(THREE,{height=26,radius=2.6,stone=0x9aa0a8}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(radius*0.82,radius,height,26),std(THREE,stone,0.98),0,height/2,0));
    g.add(mesh(THREE,new THREE.CylinderGeometry(radius*1.06,radius*1.06,0.7,26),std(THREE,stone,0.98),0,height+0.35,0));
    g.add(mesh(THREE,new THREE.ConeGeometry(radius*1.18,height*0.24,26),std(THREE,0x3f5a7a,0.88),0,height+0.7+height*0.12,0));
    for(let i=0;i<7;i++){
      const a=i/7*6.28;
      g.add(mesh(THREE,new THREE.BoxGeometry(0.42,0.85,0.09),winLit(THREE),
        Math.cos(a)*radius*0.88,height*(0.35+i*0.085),Math.sin(a)*radius*0.88))
        .children;
      g.children[g.children.length-1].rotation.y=-a+Math.PI/2;
    }
    return g;
  },
  windmill(THREE,{height=9}={}){
    const g=new THREE.Group(),s=height/9;
    g.add(mesh(THREE,new THREE.CylinderGeometry(1.35*s,1.95*s,height*0.78,22),std(THREE,0xe8e0cc,0.95),0,height*0.39,0));
    g.add(mesh(THREE,new THREE.ConeGeometry(1.75*s,2.1*s,22),std(THREE,0x7a4a38,0.95),0,height*0.78+1.0*s,0));
    const rotor=new THREE.Group();rotor.position.set(0,height*0.80,1.55*s);g.add(rotor);
    for(let i=0;i<4;i++){
      const blade=new THREE.Group();blade.rotation.z=i*Math.PI/2;
      blade.add(mesh(THREE,new THREE.BoxGeometry(0.16*s,3.6*s,0.06),std(THREE,0x6b4a2f,0.92),0,1.8*s,0));
      blade.add(mesh(THREE,new THREE.BoxGeometry(0.95*s,2.9*s,0.035),std(THREE,0xf0e6d2,0.94),0.52*s,2.15*s,0.02));
      rotor.add(blade);
    }
    g.userData.rotor=rotor;
    return g;
  },
  lighthouse(THREE,{height=14}={}){
    const g=new THREE.Group(),bands=6;
    for(let i=0;i<bands;i++){
      const r0=1.55-(i/bands)*0.55,r1=1.55-((i+1)/bands)*0.55;
      g.add(mesh(THREE,new THREE.CylinderGeometry(r1,r0,height/bands,26),
        std(THREE,i%2?0xc93b3b:0xf4f0e6,0.88),0,height/bands*(i+0.5),0));
    }
    g.add(mesh(THREE,new THREE.CylinderGeometry(1.25,1.25,0.30,26),std(THREE,0x33383f,0.85),0,height+0.15,0));
    const lamp=new THREE.Mesh(new THREE.CylinderGeometry(0.78,0.78,1.15,22),
      new THREE.MeshStandardMaterial({color:0xfff2c4,emissive:0xffd98a,emissiveIntensity:2.0,transparent:true,opacity:0.92}));
    lamp.position.y=height+0.9;g.add(lamp);g.userData.lamp=lamp;
    g.add(mesh(THREE,new THREE.ConeGeometry(1.15,1.15,24),std(THREE,0x33383f,0.88),0,height+2.05,0));
    const beam=new THREE.Mesh(new THREE.ConeGeometry(2.6,17,26,1,true),
      new THREE.MeshBasicMaterial({color:0xfff2c4,transparent:true,opacity:0.13,depthWrite:false,side:THREE.DoubleSide}));
    beam.rotation.z=Math.PI/2;beam.position.set(8.5,height+0.9,0);
    const beamPivot=new THREE.Group();beamPivot.position.y=0;beamPivot.add(beam);g.add(beamPivot);
    g.userData.beamPivot=beamPivot;
    return g;
  },
};
// ---- interiors / furniture ----
export const FURNITURE={
  table(THREE,{w=1.5,d=0.9,h=0.75,wood=0x8a6a44,era='modern'}={}){
    const g=new THREE.Group(),m=std(THREE,wood,0.82);
    const top=mesh(THREE,new THREE.BoxGeometry(w,0.055,d),m,0,h,0);g.add(top);
    for(const sx of[-1,1])for(const sz of[-1,1]){
      const leg=mesh(THREE,new THREE.CylinderGeometry(era==='ancient'?0.055:0.032,era==='ancient'?0.04:0.026,h,14),
        era==='modern'?std(THREE,0x3a3e44,0.4,0.7):m,sx*(w/2-0.09),h/2,sz*(d/2-0.09));
      g.add(leg);
    }
    if(era==='victorian'){
      g.add(mesh(THREE,new THREE.BoxGeometry(w*0.9,0.10,d*0.86),m,0,h-0.11,0));
    }
    return g;
  },
  desk(THREE,{w=1.45,wood=0x7a5c3e}={}){
    const g=new THREE.Group(),m=std(THREE,wood,0.8);
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.05,0.72),m,0,0.75,0));
    for(const s of[-1,1]){
      g.add(mesh(THREE,new THREE.BoxGeometry(0.44,0.72,0.66),m,s*(w/2-0.24),0.37,0));
      for(let i=0;i<3;i++){
        g.add(mesh(THREE,new THREE.BoxGeometry(0.38,0.17,0.025),std(THREE,0x8a6a44,0.82),s*(w/2-0.24),0.16+i*0.23,0.345));
        g.add(mesh(THREE,new THREE.SphereGeometry(0.02,12,9),std(THREE,0xd9a441,0.35,0.7),s*(w/2-0.24),0.16+i*0.23,0.37));
      }
    }
    // monitor + keyboard + lamp
    g.add(mesh(THREE,new THREE.BoxGeometry(0.56,0.36,0.03),std(THREE,0x1c1e22,0.4,0.4),-0.12,1.10,-0.16));
    const screen=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.32,0.012),
      new THREE.MeshStandardMaterial({color:0x9fd8f2,emissive:0x4a8ab5,emissiveIntensity:0.85}));
    screen.position.set(-0.12,1.10,-0.14);g.add(screen);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.05,0.20,0.05),std(THREE,0x33363c,0.5,0.6),-0.12,0.86,-0.16));
    g.add(mesh(THREE,new THREE.BoxGeometry(0.46,0.025,0.17),std(THREE,0xe8eaee,0.6),-0.10,0.79,0.10));
    const lampArm=mesh(THREE,new THREE.CylinderGeometry(0.014,0.014,0.52,10),std(THREE,0x33363c,0.45,0.7),0.52,1.02,-0.18);
    lampArm.rotation.z=0.45;g.add(lampArm);
    const shade=mesh(THREE,new THREE.ConeGeometry(0.11,0.16,20,1,true),std(THREE,0x2a7d76,0.55,0.3),0.40,1.28,-0.18);
    shade.rotation.z=0.7;g.add(shade);
    return g;
  },
  chair(THREE,{color=0x7a5c3e,era='modern'}={}){
    const g=new THREE.Group(),m=std(THREE,color,era==='modern'?0.7:0.88);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.46,0.05,0.44),m,0,0.46,0));
    for(const sx of[-1,1])for(const sz of[-1,1])
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.022,0.028,0.46,12),m,sx*0.19,0.23,sz*0.18));
    if(era==='ancient'){
      g.add(mesh(THREE,new THREE.BoxGeometry(0.46,0.72,0.05),m,0,0.86,-0.20));
      g.add(mesh(THREE,new THREE.SphereGeometry(0.05,14,10),std(THREE,0xd9a441,0.35,0.7),0,1.26,-0.20));
    }else{
      for(const s of[-1,1])g.add(mesh(THREE,new THREE.CylinderGeometry(0.02,0.024,0.52,12),m,s*0.19,0.72,-0.20));
      g.add(mesh(THREE,new THREE.BoxGeometry(0.44,0.13,0.04),m,0,0.94,-0.20));
      g.add(mesh(THREE,new THREE.BoxGeometry(0.44,0.10,0.04),m,0,0.72,-0.20));
    }
    return g;
  },
  sofa(THREE,{w=2.1,color=0x4a6b8a}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.96);
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.42,0.92),m,0,0.38,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.62,0.24),m,0,0.78,-0.36));
    for(const s of[-1,1])g.add(mesh(THREE,new THREE.BoxGeometry(0.26,0.34,0.92),m,s*(w/2-0.13),0.72,0));
    for(let i=0;i<3;i++){
      const cushion=mesh(THREE,new THREE.BoxGeometry(w/3-0.10,0.16,0.72),std(THREE,color,0.98),
        -w/3+i*w/3,0.64,0.05);
      g.add(cushion);
    }
    for(const sx of[-1,1])for(const sz of[-1,1])
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.03,0.025,0.18,12),std(THREE,0x4a3424,0.85),
        sx*(w/2-0.16),0.09,sz*0.36));
    return g;
  },
  bed(THREE,{w=1.6,l=2.15,blanket=0x4a7a9e,era='modern'}={}){
    const g=new THREE.Group(),wood=std(THREE,0x6b4a2f,0.88);
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.30,l),wood,0,0.28,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.95,0.09),wood,0,0.72,-l/2));
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.55,0.09),wood,0,0.52,l/2));
    g.add(mesh(THREE,new THREE.BoxGeometry(w-0.10,0.22,l-0.10),std(THREE,0xf4f0e6,0.96),0,0.52,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w-0.06,0.10,l*0.62),std(THREE,blanket,0.97),0,0.64,l*0.17));
    for(const s of[-1,1]){
      const pillow=mesh(THREE,new THREE.BoxGeometry(w*0.38,0.13,0.42),std(THREE,0xffffff,0.97),s*w*0.24,0.68,-l/2+0.34);
      pillow.rotation.x=-0.18;g.add(pillow);
    }
    if(era==='medieval')for(const sx of[-1,1])for(const sz of[-1,1])
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.045,0.055,1.95,14),wood,sx*(w/2-0.05),0.98,sz*(l/2-0.05)));
    return g;
  },
  cooker(THREE,{era='modern'}={}){
    const g=new THREE.Group();
    if(era==='ancient'||era==='medieval'){
      // stone hearth + hanging pot + fire
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.62,0.74,0.42,22),std(THREE,0x7a7268,1),0,0.21,0));
      for(let i=0;i<5;i++){
        const log=mesh(THREE,new THREE.CylinderGeometry(0.045,0.055,0.62,10),std(THREE,0x4a3220,0.95),
          (i-2)*0.10,0.46,(i%2?0.09:-0.09));
        log.rotation.set(Math.PI/2.4,0,i*0.65);g.add(log);
      }
      const fire=new THREE.Mesh(new THREE.ConeGeometry(0.30,0.62,20),
        new THREE.MeshStandardMaterial({color:0xff8a3c,emissive:0xff5a14,emissiveIntensity:2.4,transparent:true,opacity:0.9}));
      fire.position.y=0.72;g.add(fire);g.userData.fire=fire;
      const fl=new THREE.PointLight(0xff8a3c,9,6,1.8);fl.position.y=0.9;g.add(fl);g.userData.fireLight=fl;
      for(const s of[-1,1]){
        const post=mesh(THREE,new THREE.CylinderGeometry(0.035,0.045,1.65,12),std(THREE,0x5b4230,0.92),s*0.72,0.82,0);
        post.rotation.z=-s*0.18;g.add(post);
      }
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.03,0.03,1.55,12),std(THREE,0x5b4230,0.92),0,1.58,0))
        .children;
      g.children[g.children.length-1].rotation.z=Math.PI/2;
      const pot=mesh(THREE,new THREE.SphereGeometry(0.34,26,18),std(THREE,0x2e2c2a,0.55,0.65),0,1.02,0);
      pot.scale.y=0.82;g.add(pot);
      return g;
    }
    const body=mesh(THREE,new THREE.BoxGeometry(0.92,0.90,0.68),std(THREE,0xe8eaee,0.35,0.55),0,0.45,0);g.add(body);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.92,0.05,0.68),std(THREE,0x1c1e22,0.3,0.4),0,0.93,0));
    for(const sx of[-1,1])for(const sz of[-1,1]){
      const ring=mesh(THREE,new THREE.CylinderGeometry(0.115,0.115,0.018,26),std(THREE,0x33363c,0.5,0.6),
        sx*0.23,0.965,sz*0.16);
      g.add(ring);
    }
    const ovenWin=new THREE.Mesh(new THREE.BoxGeometry(0.66,0.44,0.03),
      new THREE.MeshStandardMaterial({color:0x2a2018,emissive:0xff7a2a,emissiveIntensity:0.35,roughness:0.2}));
    ovenWin.position.set(0,0.42,0.35);g.add(ovenWin);
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.018,0.78,12),std(THREE,0xb8bcc4,0.3,0.85),0,0.74,0.39))
      .children;
    g.children[g.children.length-1].rotation.z=Math.PI/2;
    for(let i=0;i<5;i++)
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.032,0.032,0.04,16),std(THREE,0x33363c,0.5,0.6),-0.32+i*0.16,0.83,0.35))
        .children;
    return g;
  },
  bathroom(THREE,{era='modern'}={}){
    const g=new THREE.Group();
    if(era==='ancient'){
      // stone basin + wooden bucket
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.55,0.40,0.62,24),std(THREE,0x9aa0a8,1),0,0.31,0));
      const water=new THREE.Mesh(new THREE.CircleGeometry(0.47,28),
        new THREE.MeshPhysicalMaterial({color:0x6fb8d8,transparent:true,opacity:0.85,roughness:0.08,transmission:0.4}));
      water.rotation.x=-Math.PI/2;water.position.y=0.58;g.add(water);
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.24,0.19,0.38,20),std(THREE,0x8a6a44,0.92),0.95,0.19,0.25));
      return g;
    }
    const ceramic=std(THREE,0xf6f8fa,0.22,0.05);
    // tub
    const tub=mesh(THREE,new THREE.BoxGeometry(1.75,0.58,0.82),ceramic,0,0.34,0);g.add(tub);
    const tubWater=new THREE.Mesh(new THREE.BoxGeometry(1.58,0.05,0.66),
      new THREE.MeshPhysicalMaterial({color:0x8fd0ee,transparent:true,opacity:0.85,roughness:0.06,transmission:0.45}));
    tubWater.position.y=0.60;g.add(tubWater);
    // toilet
    const toilet=new THREE.Group();toilet.position.set(1.45,0,-0.15);g.add(toilet);
    toilet.add(mesh(THREE,new THREE.BoxGeometry(0.46,0.52,0.18),ceramic,0,0.72,-0.24));
    const bowl=mesh(THREE,new THREE.CylinderGeometry(0.24,0.16,0.42,24),ceramic,0,0.30,0.02);
    bowl.scale.z=1.35;toilet.add(bowl);
    const seat=mesh(THREE,new THREE.TorusGeometry(0.21,0.035,12,30),ceramic,0,0.53,0.04);
    seat.rotation.x=Math.PI/2;seat.scale.set(1,1.3,1);toilet.add(seat);
    // sink + mirror + faucet
    const sink=new THREE.Group();sink.position.set(1.45,0,0.95);g.add(sink);
    sink.add(mesh(THREE,new THREE.CylinderGeometry(0.10,0.16,0.72,18),ceramic,0,0.36,0));
    sink.add(mesh(THREE,new THREE.CylinderGeometry(0.34,0.24,0.16,28),ceramic,0,0.80,0));
    const faucet=mesh(THREE,new THREE.TorusGeometry(0.13,0.020,10,22,Math.PI),std(THREE,0xb8bcc4,0.25,0.9),0,0.94,-0.10);
    sink.add(faucet);
    const mirror=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.85,0.03),
      new THREE.MeshStandardMaterial({color:0xcfe4f2,roughness:0.05,metalness:0.9}));
    mirror.position.set(0,1.55,-0.30);sink.add(mirror);
    return g;
  },
  bookshelf(THREE,{w=1.5,h=2.1,seed=4}={}){
    const r=rng(seed),g=new THREE.Group(),m=std(THREE,0x6b4a2f,0.88);
    for(const s of[-1,1])g.add(mesh(THREE,new THREE.BoxGeometry(0.05,h,0.34),m,s*(w/2-0.025),h/2,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.05,0.34),m,0,h-0.025,0));
    const shelves=5;
    for(let i=0;i<shelves;i++){
      const y=0.06+i*(h-0.12)/shelves;
      g.add(mesh(THREE,new THREE.BoxGeometry(w-0.06,0.04,0.32),m,0,y,0));
      let x=-w/2+0.10;
      while(x<w/2-0.14){
        const bw=0.035+r()*0.05,bh=0.24+r()*0.13;
        const book=mesh(THREE,new THREE.BoxGeometry(bw,bh,0.23),
          std(THREE,[0x8a3a3a,0x3a5a7a,0x3a6b4a,0x8a6a2e,0x5e3a6b,0x9e5a2e][Math.floor(r()*6)],0.85),
          x+bw/2,y+0.02+bh/2,0);
        if(r()<0.08)book.rotation.z=0.16;
        g.add(book);x+=bw+0.006;
      }
    }
    return g;
  },
  wardrobe(THREE,{w=1.5,h=2.15,wood=0x7a5c3e}={}){
    const g=new THREE.Group(),m=std(THREE,wood,0.85);
    g.add(mesh(THREE,new THREE.BoxGeometry(w,h,0.62),m,0,h/2,0));
    for(const s of[-1,1]){
      g.add(mesh(THREE,new THREE.BoxGeometry(w/2-0.06,h-0.14,0.035),std(THREE,0x8a6a44,0.85),s*w/4,h/2,0.325));
      g.add(mesh(THREE,new THREE.SphereGeometry(0.026,14,10),std(THREE,0xd9a441,0.35,0.7),s*0.055,h/2,0.37));
    }
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.08,0.09,0.68),m,0,h+0.045,0));
    return g;
  },
  fireplace(THREE,{w=1.7}={}){
    const g=new THREE.Group(),stone=std(THREE,0x8a7a68,1);
    g.add(mesh(THREE,new THREE.BoxGeometry(w,1.5,0.55),stone,0,0.75,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w*0.52,0.85,0.30),std(THREE,0x241a12,1),0,0.52,0.16));
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.22,0.09,0.72),std(THREE,0x6b4a2f,0.88),0,1.55,0));
    for(let i=0;i<4;i++){
      const log=mesh(THREE,new THREE.CylinderGeometry(0.05,0.06,0.66,12),std(THREE,0x4a3220,0.95),
        (i-1.5)*0.11,0.20,0.20);
      log.rotation.set(Math.PI/2.3,0,i*0.55);g.add(log);
    }
    const fire=new THREE.Mesh(new THREE.ConeGeometry(0.34,0.72,22),
      new THREE.MeshStandardMaterial({color:0xff8a3c,emissive:0xff5a14,emissiveIntensity:2.6,transparent:true,opacity:0.92}));
    fire.position.set(0,0.52,0.20);g.add(fire);g.userData.fire=fire;
    const fl=new THREE.PointLight(0xff8a3c,11,7,1.8);fl.position.set(0,0.8,0.55);g.add(fl);
    g.userData.fireLight=fl;
    return g;
  },
  lamp(THREE,{era='modern',h=1.55}={}){
    const g=new THREE.Group();
    if(era==='ancient'||era==='medieval'){
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.05,0.09,0.55,14),std(THREE,0x33302c,0.6,0.6),0,0.28,0));
      const flame=new THREE.Mesh(new THREE.ConeGeometry(0.075,0.30,16),
        new THREE.MeshStandardMaterial({color:0xffb45e,emissive:0xff8a2a,emissiveIntensity:2.8,transparent:true,opacity:0.95}));
      flame.position.y=0.72;g.add(flame);g.userData.fire=flame;
      const fl=new THREE.PointLight(0xffa63c,7,6,1.8);fl.position.y=0.8;g.add(fl);g.userData.fireLight=fl;
      return g;
    }
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.17,0.20,0.035,26),std(THREE,0x33363c,0.45,0.7),0,0.02,0));
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.018,h-0.25,12),std(THREE,0x33363c,0.45,0.7),0,(h-0.25)/2+0.03,0));
    const shade=mesh(THREE,new THREE.CylinderGeometry(0.17,0.24,0.30,28,1,true),
      new THREE.MeshStandardMaterial({color:0xf2e2c4,roughness:0.9,side:THREE.DoubleSide,
        emissive:0xffc98a,emissiveIntensity:0.55}),0,h-0.12,0);
    g.add(shade);
    const bulb=new THREE.PointLight(0xffd9a8,6,6,1.8);bulb.position.y=h-0.16;g.add(bulb);
    g.userData.fireLight=bulb;
    return g;
  },
  kitchenCounter(THREE,{w=2.6}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.88,0.66),std(THREE,0x4a5e6b,0.85),0,0.44,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(w+0.06,0.05,0.72),std(THREE,0xd8d2c8,0.35),0,0.91,0));
    for(let i=0;i<4;i++)
      g.add(mesh(THREE,new THREE.BoxGeometry(w/4-0.08,0.72,0.03),std(THREE,0x5a7080,0.85),
        -w/2+w/8+i*w/4,0.44,0.345));
    // sink + faucet
    g.add(mesh(THREE,new THREE.BoxGeometry(0.62,0.05,0.44),std(THREE,0xb8bcc4,0.3,0.85),-w*0.28,0.925,0));
    const faucet=mesh(THREE,new THREE.TorusGeometry(0.16,0.022,10,24,Math.PI),std(THREE,0xb8bcc4,0.25,0.9),-w*0.28,1.02,-0.12);
    g.add(faucet);
    // upper cabinets
    g.add(mesh(THREE,new THREE.BoxGeometry(w*0.72,0.85,0.38),std(THREE,0x5a7080,0.85),-w*0.10,2.05,-0.14));
    return g;
  },
  fridge(THREE,{color=0xdfe4e8}={}){
    const g=new THREE.Group(),m=std(THREE,color,0.32,0.55);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.86,1.85,0.72),m,0,0.925,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(0.86,0.025,0.03),std(THREE,0x9aa0a8,0.4,0.7),0,1.28,0.365));
    for(const y of[1.05,1.50])
      g.add(mesh(THREE,new THREE.CylinderGeometry(0.016,0.016,0.42,12),std(THREE,0x8a9098,0.3,0.85),0.34,y,0.40));
    return g;
  },
  tvStand(THREE,{w=1.8}={}){
    const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(w,0.42,0.46),std(THREE,0x5e4a38,0.88),0,0.30,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(1.45,0.84,0.045),std(THREE,0x14161a,0.35,0.4),0,1.12,-0.05));
    const screen=new THREE.Mesh(new THREE.BoxGeometry(1.38,0.78,0.015),
      new THREE.MeshStandardMaterial({color:0x6fb8e8,emissive:0x2a6b9e,emissiveIntensity:0.9}));
    screen.position.set(0,1.12,-0.02);g.add(screen);
    g.add(mesh(THREE,new THREE.BoxGeometry(0.5,0.05,0.30),std(THREE,0x2a2c30,0.6),0,0.62,-0.05));
    return g;
  },
};
// Era room presets: list of [builder, params, x, z, rotY]
export const ROOM_PRESETS={
  ancient:{floor:0x8a7a5e,items:[
    ['table',{era:'ancient',wood:0x6b4a2f},0,0,0],['chair',{era:'ancient'},-0.5,0.85,Math.PI],
    ['chair',{era:'ancient'},0.55,0.85,Math.PI],['cooker',{era:'ancient'},-2.1,-1.2,0.4],
    ['lamp',{era:'ancient'},1.9,-1.0,0],['bed',{era:'medieval',blanket:0x8a4a3a},2.3,1.1,-Math.PI/2],
    ['bathroom',{era:'ancient'},-2.2,1.4,0]]},
  medieval:{floor:0x7a6248,items:[
    ['table',{era:'victorian'},0,0,0],['chair',{},-0.55,0.85,Math.PI],['chair',{},0.55,0.85,Math.PI],
    ['fireplace',{},-2.3,-0.6,Math.PI/2],['bookshelf',{},2.2,-1.3,0],
    ['bed',{era:'medieval',blanket:0x5e3a6b},2.4,1.2,-Math.PI/2],['lamp',{era:'medieval'},1.8,0.2,0],
    ['wardrobe',{},-2.2,1.5,Math.PI/2]]},
  victorian:{floor:0x6b4a34,items:[
    ['sofa',{color:0x5e3a4e},0,0.9,Math.PI],['table',{era:'victorian',w:1.1,d:0.65},0,0,0],
    ['fireplace',{},0,-1.9,0],['bookshelf',{w:1.9},-2.5,-1.2,Math.PI/2],
    ['desk',{},2.4,-1.0,-Math.PI/2],['lamp',{h:1.65},-1.9,0.9,0],['wardrobe',{},2.5,1.4,-Math.PI/2]]},
  modern:{floor:0xb8a88e,items:[
    ['sofa',{color:0x4a6b8a},0,1.0,Math.PI],['table',{w:1.15,d:0.65},0,0.05,0],
    ['tvStand',{},0,-1.9,0],['desk',{},2.6,-1.1,-Math.PI/2],['lamp',{},-2.0,1.0,0],
    ['kitchenCounter',{w:2.8},-2.7,-1.55,Math.PI/2],['cooker',{},-2.7,0.45,Math.PI/2],
    ['fridge',{},-2.7,1.75,Math.PI/2],['bathroom',{},2.55,1.55,-Math.PI/2],
    ['bed',{blanket:0x4a7a9e},0.4,3.1,Math.PI]]},
};
export function buildRoom(THREE,era='modern',{w=7,d=6,h=3.1}={}){
  const preset=ROOM_PRESETS[era]||ROOM_PRESETS.modern;
  const g=new THREE.Group();
  const floor=mesh(THREE,new THREE.BoxGeometry(w,0.08,d),std(THREE,preset.floor,0.95),0,-0.04,0);
  g.add(floor);
  const wallM=std(THREE,era==='ancient'?0xcbb490:0xe8e2d4,0.96);
  g.add(mesh(THREE,new THREE.BoxGeometry(w,h,0.14),wallM,0,h/2,-d/2));
  g.add(mesh(THREE,new THREE.BoxGeometry(0.14,h,d),wallM,-w/2,h/2,0));
  // window on back wall
  const win=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.35,0.06),winGlass(THREE));
  win.position.set(-w*0.22,1.85,-d/2+0.05);g.add(win);
  g.add(mesh(THREE,new THREE.BoxGeometry(1.62,0.09,0.12),std(THREE,0x6b4a2f,0.9),-w*0.22,2.56,-d/2+0.06));
  g.add(mesh(THREE,new THREE.BoxGeometry(1.62,0.09,0.12),std(THREE,0x6b4a2f,0.9),-w*0.22,1.14,-d/2+0.06));
  preset.items.forEach(([name,params,x,z,rot])=>{
    if(!FURNITURE[name])return;
    const item=FURNITURE[name](THREE,params);
    item.position.set(x,0,z);item.rotation.y=rot||0;g.add(item);
  });
  return g;
}
