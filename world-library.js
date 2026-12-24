// World library: character classes, vehicles, water/terrain/sky, tree species,
// professions/outfits/tools. Builders (THREE, params) -> Group, facing +X, ground y=0.
const std=(THREE,c,r=0.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function mesh(THREE,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function rng(seed){let s=seed||7;return()=>{s=(s*16807)%2147483647;return s/2147483647;};}

// ---- biped base (proportions via rig-library ratios; simplified builder) ----
function biped(THREE,{height=1.7,skin=0xf6cfae,muscle=0.7,shirt=0x8a6a4a,pants=0x4a4038}={}){
  const g=new THREE.Group(),H=height,k=0.78+muscle*0.42;
  const hipY=0.53*H,shY=0.818*H;
  const pelvis=mesh(THREE,new THREE.SphereGeometry(0.145*(H/1.65),24,18),std(THREE,pants,0.9),0,hipY,0);
  pelvis.scale.set(0.95,0.72,1.25);g.add(pelvis);
  const torso=mesh(THREE,new THREE.CylinderGeometry(0.135*k*(H/1.65),0.105*k*(H/1.65),shY-hipY,24),
    std(THREE,shirt,0.88),0,(hipY+shY)/2,0);
  torso.scale.z=1.35;g.add(torso);
  const headG=new THREE.Group();headG.position.set(0,shY+0.055*H+0.13*H*0.42,0);g.add(headG);
  const head=mesh(THREE,new THREE.SphereGeometry(0.065*H,30,22),std(THREE,skin,0.6),0,0,0);
  head.scale.set(0.92,1.05,0.88);headG.add(head);
  for(const s of[-1,1])
    headG.add(mesh(THREE,new THREE.SphereGeometry(0.011*H,14,10),std(THREE,0x2a1c14,0.3),
      0.052*H,0.008*H,s*0.026*H));
  const arms={},legs={};
  for(const [name,s] of[['L',1],['R',-1]]){
    const sh=new THREE.Group();sh.position.set(0,shY-0.02,s*0.083*H);g.add(sh);
    sh.add(mesh(THREE,new THREE.CylinderGeometry(0.042*k,0.052*k,0.188*H,16),std(THREE,shirt,0.88),0,-0.094*H,0));
    const el=new THREE.Group();el.position.y=-0.188*H;sh.add(el);
    el.add(mesh(THREE,new THREE.CylinderGeometry(0.03*k,0.038*k,0.146*H,14),std(THREE,skin,0.65),0,-0.073*H,0));
    el.add(mesh(THREE,new THREE.SphereGeometry(0.042,16,12),std(THREE,skin,0.65),0,-0.146*H-0.03,0));
    arms[name]={sh,el};
    const hip=new THREE.Group();hip.position.set(0,hipY,s*0.058*H);g.add(hip);
    hip.add(mesh(THREE,new THREE.CylinderGeometry(0.052*k,0.075*k,0.245*H,16),std(THREE,pants,0.9),0,-0.122*H,0));
    const knee=new THREE.Group();knee.position.y=-0.245*H;hip.add(knee);
    knee.add(mesh(THREE,new THREE.CylinderGeometry(0.034*k,0.05*k,0.246*H,14),std(THREE,skin,0.7),0,-0.123*H,0));
    knee.add(mesh(THREE,new THREE.BoxGeometry(0.21,0.055,0.085),std(THREE,0x4a3220,0.85),0.055,-0.246*H-0.028,0));
    legs[name]={hip,knee};
  }
  g.userData={head:headG,arms,legs,height:H};
  return g;
}
export const CHARACTERS={
  wizard(THREE,{robe=0x3a4a8a}={}){
    const g=biped(THREE,{height:1.72,shirt:robe,pants:robe,muscle:0.45});
    const skirt=mesh(THREE,new THREE.CylinderGeometry(0.16,0.36,0.85,32,3,true),
      new THREE.MeshStandardMaterial({color:robe,roughness:0.92,side:THREE.DoubleSide}),0,0.52,0);
    skirt.scale.z=1.12;g.add(skirt);
    const hat=new THREE.Group();hat.position.y=0.10;g.userData.head.add(hat);
    hat.add(mesh(THREE,new THREE.CylinderGeometry(0.27,0.29,0.02,36),std(THREE,robe,0.92),0,0.02,0));
    const cone=mesh(THREE,new THREE.ConeGeometry(0.15,0.52,28),std(THREE,robe,0.92),-0.04,0.28,0);
    cone.rotation.z=0.18;hat.add(cone);
    const beard=mesh(THREE,new THREE.ConeGeometry(0.085,0.42,20),std(THREE,0xe8e4da,0.95),0.075,-0.20,0);
    beard.rotation.z=0.12;g.userData.head.add(beard);
    return g;
  },
  knight(THREE,{armor=0xb8bcc4,plume=0xc93b3b}={}){
    const g=biped(THREE,{height:1.82,muscle:1.35,shirt:armor,pants:0x6a6e76});
    for(const s of[-1,1])
      g.add(mesh(THREE,new THREE.SphereGeometry(0.10,22,16),std(THREE,armor,0.32,0.85),0,1.47,s*0.17));
    const helm=mesh(THREE,new THREE.SphereGeometry(0.125,28,20),std(THREE,armor,0.3,0.88),0,0.015,0);
    helm.scale.set(0.98,1.08,0.95);g.userData.head.add(helm);
    g.userData.head.add(mesh(THREE,new THREE.BoxGeometry(0.03,0.035,0.13),std(THREE,0x2a2c30,0.6),0.105,0.01,0));
    const pl=mesh(THREE,new THREE.BoxGeometry(0.34,0.13,0.035),std(THREE,plume,0.9),-0.02,0.17,0);
    g.userData.head.add(pl);
    return g;
  },
  dwarf(THREE,{beard=0xb85a2a}={}){
    const g=biped(THREE,{height:1.32,muscle:1.5,shirt:0x6b4a2f,pants:0x4a3a2c,skin:0xe8b48c});
    const b=mesh(THREE,new THREE.ConeGeometry(0.13,0.52,22),std(THREE,beard,0.95),0.09,-0.26,0);
    b.rotation.z=0.10;g.userData.head.add(b);
    const helm=mesh(THREE,new THREE.SphereGeometry(0.115,26,18,0,Math.PI*2,0,Math.PI*0.55),
      std(THREE,0x8a8d90,0.4,0.8),0,0.03,0);
    g.userData.head.add(helm);
    return g;
  },
  swordsman(THREE,{shirt=0x3a5a6b}={}){
    const g=biped(THREE,{height:1.76,muscle:1.0,shirt,pants:0x33302c});
    const hair=mesh(THREE,new THREE.SphereGeometry(0.115,28,20),std(THREE,0x1c1c22,0.6),-0.025,0.045,0);
    hair.scale.set(0.98,1.02,0.95);g.userData.head.add(hair);
    const scabbard=mesh(THREE,new THREE.BoxGeometry(0.05,0.78,0.09),std(THREE,0x4a3220,0.85),-0.05,0.78,-0.20);
    scabbard.rotation.z=0.5;g.add(scabbard);
    return g;
  },
  elf(THREE,{hair=0xe8d9a8,dress=0x2a7d76,female=true}={}){
    const g=biped(THREE,{height:1.68,muscle:0.5,shirt:dress,pants:dress});
    for(const s of[-1,1]){
      const ear=mesh(THREE,new THREE.ConeGeometry(0.035,0.22,14),std(THREE,0xf6cfae,0.6),-0.01,0.04,s*0.135);
      ear.rotation.x=s*1.85;g.userData.head.add(ear);
    }
    const cap=mesh(THREE,new THREE.SphereGeometry(0.118,30,22),std(THREE,hair,0.55),-0.028,0.045,0);
    g.userData.head.add(cap);
    const fall=mesh(THREE,new THREE.CylinderGeometry(0.10,0.08,0.62,22),std(THREE,hair,0.55),-0.08,-0.30,0);
    g.userData.head.add(fall);
    if(female){
      const skirt=mesh(THREE,new THREE.CylinderGeometry(0.15,0.28,0.36,34,3,true),
        new THREE.MeshStandardMaterial({color:dress,roughness:0.88,side:THREE.DoubleSide}),0,0.74,0);
      skirt.scale.z=1.15;g.add(skirt);
    }
    return g;
  },
  wolfman(THREE,{fur=0x5a4a3e}={}){
    const g=biped(THREE,{height:1.88,muscle:1.6,skin:fur,shirt:fur,pants:0x3a3028});
    const muzzle=mesh(THREE,new THREE.SphereGeometry(0.085,20,14),std(THREE,0x8a7a68,0.9),0.13,-0.035,0);
    muzzle.scale.set(1.5,0.78,0.82);g.userData.head.add(muzzle);
    g.userData.head.add(mesh(THREE,new THREE.SphereGeometry(0.032,14,10),std(THREE,0x1a1208,0.5),0.245,-0.015,0));
    for(const s of[-1,1]){
      const ear=mesh(THREE,new THREE.ConeGeometry(0.045,0.17,12),std(THREE,fur,0.95),-0.02,0.16,s*0.075);
      ear.rotation.x=s*0.22;g.userData.head.add(ear);
      for(let c=0;c<3;c++){ // claws
        const claw=mesh(THREE,new THREE.ConeGeometry(0.011,0.09,8),std(THREE,0xe8dcc4,0.5),
          0.05,-0.36,(c-1)*0.035);
        claw.rotation.z=-1.9;g.userData.arms[s>0?'L':'R'].el.add(claw);
      }
    }
    const tail=new THREE.CatmullRomCurve3([new THREE.Vector3(-0.12,0.95,0),
      new THREE.Vector3(-0.45,0.80,0),new THREE.Vector3(-0.62,0.42,0)]);
    g.add(mesh(THREE,new THREE.TubeGeometry(tail,14,0.055,10),std(THREE,fur,0.95)));
    return g;
  },
  priest(THREE,{robe=0xf0eadc,trim=0xd9a441}={}){
    const g=biped(THREE,{height:1.70,muscle:0.5,shirt:robe,pants:robe});
    const skirt=mesh(THREE,new THREE.CylinderGeometry(0.16,0.34,0.88,34,3,true),
      new THREE.MeshStandardMaterial({color:robe,roughness:0.92,side:THREE.DoubleSide}),0,0.50,0);
    skirt.scale.z=1.12;g.add(skirt);
    const stole=mesh(THREE,new THREE.BoxGeometry(0.03,0.62,0.16),std(THREE,trim,0.6,0.35),0.145,1.12,0);
    g.add(stole);
    const cross=new THREE.Group();cross.position.set(0.17,1.02,0);g.add(cross);
    cross.add(mesh(THREE,new THREE.BoxGeometry(0.02,0.17,0.035),std(THREE,trim,0.3,0.75)));
    cross.add(mesh(THREE,new THREE.BoxGeometry(0.02,0.035,0.12),std(THREE,trim,0.3,0.75),0,0.03,0));
    return g;
  },
};
export const VEHICLES={
  car(THREE,{color=0xc93b3b,length=4.2}={}){
    const g=new THREE.Group(),paint=std(THREE,color,0.28,0.55);
    const body=mesh(THREE,new THREE.BoxGeometry(length,0.52,1.78),paint,0,0.52,0);g.add(body);
    const nose=mesh(THREE,new THREE.BoxGeometry(length*0.24,0.34,1.70),paint,length*0.46,0.42,0);
    nose.rotation.z=-0.10;g.add(nose);
    const cabin=mesh(THREE,new THREE.BoxGeometry(length*0.46,0.50,1.62),
      new THREE.MeshPhysicalMaterial({color:0x9fc4d8,transparent:true,opacity:0.55,roughness:0.08,metalness:0.1}),
      -length*0.05,1.02,0);
    g.add(cabin);
    const roof=mesh(THREE,new THREE.BoxGeometry(length*0.40,0.06,1.56),paint,-length*0.05,1.30,0);g.add(roof);
    g.userData.wheels=[];
    for(const sx of[-1,1])for(const sz of[-1,1]){
      const wheel=new THREE.Group();wheel.position.set(sx*length*0.33,0.34,sz*0.86);
      const tyre=mesh(THREE,new THREE.CylinderGeometry(0.34,0.34,0.24,28),std(THREE,0x1c1c20,0.95));
      tyre.rotation.x=Math.PI/2;wheel.add(tyre);
      const hub=mesh(THREE,new THREE.CylinderGeometry(0.17,0.17,0.26,20),std(THREE,0xb8bcc4,0.3,0.85));
      hub.rotation.x=Math.PI/2;wheel.add(hub);
      g.add(wheel);g.userData.wheels.push(wheel);
    }
    for(const s of[-1,1]){
      g.add(mesh(THREE,new THREE.BoxGeometry(0.06,0.13,0.42),
        new THREE.MeshStandardMaterial({color:0xfff2c4,emissive:0xffd98a,emissiveIntensity:1.2}),
        length*0.56,0.52,s*0.58));
      g.add(mesh(THREE,new THREE.BoxGeometry(0.05,0.11,0.40),
        new THREE.MeshStandardMaterial({color:0xc93b3b,emissive:0x8a1414,emissiveIntensity:0.9}),
        -length*0.505,0.58,s*0.58));
    }
    return g;
  },
  cart(THREE,{wood=0x8a6a44}={}){
    const g=new THREE.Group(),m=std(THREE,wood,0.92);
    g.add(mesh(THREE,new THREE.BoxGeometry(1.9,0.14,1.25),m,0,0.78,0));
    for(const s of[-1,1]){
      g.add(mesh(THREE,new THREE.BoxGeometry(1.9,0.42,0.07),m,0,1.05,s*0.60));
      const wheel=new THREE.Group();wheel.position.set(-0.25,0.62,s*0.72);
      const rim=mesh(THREE,new THREE.TorusGeometry(0.60,0.05,10,36),m);wheel.add(rim);
      for(let i=0;i<6;i++){const spoke=mesh(THREE,new THREE.CylinderGeometry(0.028,0.028,1.14,8),m);
        spoke.rotation.z=i*Math.PI/6;wheel.add(spoke);}
      g.add(wheel);
      const shaft=mesh(THREE,new THREE.CylinderGeometry(0.035,0.045,1.9,10),m,1.75,0.72,s*0.42);
      shaft.rotation.z=Math.PI/2-0.10;g.add(shaft);
    }
    return g;
  },
  boat(THREE,{hull=0x6b4a2f,sail=0xf4efe2}={}){
    const g=new THREE.Group();
    const hullMesh=mesh(THREE,new THREE.CylinderGeometry(0.85,0.35,3.6,18,1,false,0,Math.PI),
      std(THREE,hull,0.9),0,0.55,0);
    hullMesh.rotation.set(0,0,Math.PI/2);hullMesh.rotation.y=Math.PI/2;hullMesh.scale.set(1,1,0.62);g.add(hullMesh);
    g.add(mesh(THREE,new THREE.BoxGeometry(3.3,0.09,1.45),std(THREE,0x8a6a44,0.92),0,0.92,0));
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.045,0.06,3.1,12),std(THREE,0x5b4230,0.9),0.15,2.4,0));
    const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(0,2.5);shape.lineTo(-1.75,0.25);shape.closePath();
    const sailMesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),
      new THREE.MeshStandardMaterial({color:sail,roughness:0.9,side:THREE.DoubleSide}));
    sailMesh.position.set(0.20,1.05,0);sailMesh.castShadow=true;g.add(sailMesh);
    g.userData.sail=sailMesh;
    return g;
  },
};
export const TERRAIN={
  pond(THREE,{radius=3.2,color=0x3f8ab5}={}){
    const g=new THREE.Group();
    const water=new THREE.Mesh(new THREE.CircleGeometry(radius,48),
      new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:0.82,roughness:0.08,metalness:0,
        transmission:0.35,thickness:0.4}));
    water.rotation.x=-Math.PI/2;water.position.y=0.03;water.receiveShadow=true;g.add(water);
    const bed=mesh(THREE,new THREE.CylinderGeometry(radius*1.04,radius*1.12,0.10,48),std(THREE,0x7a6a4e,1),0,-0.03,0);
    g.add(bed);g.userData.water=water;
    return g;
  },
  sea(THREE,{size=120,color=0x2a6b9e}={}){
    const geo=new THREE.PlaneGeometry(size,size,72,72);
    const water=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:0.92,
      roughness:0.12,metalness:0,transmission:0.25,thickness:1.2}));
    water.rotation.x=-Math.PI/2;water.receiveShadow=true;
    const g=new THREE.Group();g.add(water);
    g.userData={water,base:geo.attributes.position.array.slice(),
      update(t,amp=0.16){
        const p=geo.attributes.position;
        for(let i=0;i<p.count;i++){
          const x=g.userData.base[i*3],y=g.userData.base[i*3+1];
          p.setZ(i,Math.sin(x*0.22+t*1.3)*amp+Math.cos(y*0.19+t*0.9)*amp*0.7);
        }
        p.needsUpdate=true;geo.computeVertexNormals();
      }};
    return g;
  },
  river(THREE,{length=40,width=3.4,color=0x3f8ab5,bend=3}={}){
    const geo=new THREE.PlaneGeometry(length,width,72,8);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i);
      p.setY(i,p.getY(i)+Math.sin(x/length*Math.PI*2)*bend);
    }
    const water=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:0.85,
      roughness:0.10,transmission:0.3,thickness:0.5}));
    water.rotation.x=-Math.PI/2;water.position.y=0.03;water.receiveShadow=true;
    const g=new THREE.Group();g.add(water);g.userData.water=water;
    return g;
  },
  beach(THREE,{width=30,depth=9,sand=0xe3c98f}={}){
    const g=new THREE.Group();
    const geo=new THREE.PlaneGeometry(width,depth,48,16);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);
      p.setZ(i,Math.max(0,(y/depth+0.5))*0.85+Math.sin(p.getX(i)*0.7)*0.05);
    }
    geo.computeVertexNormals();
    const m=mesh(THREE,geo,std(THREE,sand,1));m.rotation.x=-Math.PI/2;g.add(m);
    const r=rng(21);
    for(let i=0;i<34;i++){
      const shell=mesh(THREE,new THREE.SphereGeometry(0.05+r()*0.06,14,10),
        std(THREE,[0xf2d8c8,0xe8a8b8,0xffffff][i%3],0.6),(r()-0.5)*width*0.9,0.16,(r()-0.5)*depth*0.55);
      shell.scale.y=0.4;g.add(shell);
    }
    return g;
  },
  underground(THREE,{width=16,height=5,depth=10}={}){
    // cave room: rock shell interior, stalactites, crystals, torch glow points
    const g=new THREE.Group(),rock=std(THREE,0x4e463e,1);
    const shell=new THREE.Mesh(new THREE.SphereGeometry(width/2,36,22),
      new THREE.MeshStandardMaterial({color:0x554c42,roughness:1,side:THREE.BackSide}));
    shell.scale.set(1,height/(width/2),depth/width);shell.position.y=0.4;g.add(shell);
    const floor=mesh(THREE,new THREE.CircleGeometry(width/2,40),std(THREE,0x453c33,1),0,0.02,0);
    floor.rotation.x=-Math.PI/2;floor.scale.set(1,depth/width,1);g.add(floor);
    const r=rng(31);
    for(let i=0;i<26;i++){
      const a=r()*6.28,d=r()*width*0.4;
      const st=mesh(THREE,new THREE.ConeGeometry(0.16+r()*0.3,0.9+r()*1.6,12),rock,
        Math.cos(a)*d,height-0.55-r()*0.5,Math.sin(a)*d*depth/width);
      st.rotation.x=Math.PI;g.add(st);
      const sm=mesh(THREE,new THREE.ConeGeometry(0.20+r()*0.34,0.7+r()*1.3,12),rock,
        Math.cos(a+2)*d,0.45,Math.sin(a+2)*d*depth/width);
      g.add(sm);
    }
    for(let i=0;i<12;i++){
      const a=r()*6.28,d=2+r()*width*0.36;
      const cry=new THREE.Mesh(new THREE.OctahedronGeometry(0.16+r()*0.24),
        new THREE.MeshStandardMaterial({color:0x9ff3ff,emissive:0x1fb6c9,emissiveIntensity:1.5,roughness:0.2}));
      cry.position.set(Math.cos(a)*d,0.30,Math.sin(a)*d*depth/width);
      cry.scale.y=2.1;cry.rotation.z=(r()-0.5)*0.7;g.add(cry);
    }
    return g;
  },
  skyDome(THREE,{top=0x7fb6dd,mid=0xbfd9e8,bottom=0xeef3e4,radius=90}={}){
    const uniforms={top:{value:new THREE.Color(top)},mid:{value:new THREE.Color(mid)},
      bot:{value:new THREE.Color(bottom)}};
    const sky=new THREE.Mesh(new THREE.SphereGeometry(radius,36,20),new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,fog:false,uniforms,
      vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 bot;varying vec3 vP;'+
        'void main(){float h=normalize(vP).y;'+
        'vec3 c=h>0.18?mix(mid,top,smoothstep(0.18,0.75,h)):mix(bot,mid,smoothstep(-0.08,0.18,h));'+
        'gl_FragColor=vec4(c,1.0);}'}));
    sky.userData.uniforms=uniforms;
    return sky;
  },
  ground(THREE,{size=80,color=0x5d8a48,map=null,hills=0}={}){
    const geo=new THREE.PlaneGeometry(size,size,64,64);
    if(hills>0){
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i);
        p.setZ(i,(Math.sin(x*0.08)+Math.cos(y*0.07))*hills*
          Math.min(1,Math.hypot(x,y)/(size*0.32)));
      }
      geo.computeVertexNormals();
    }
    const m=mesh(THREE,geo,std(THREE,color,1,0,map));m.rotation.x=-Math.PI/2;
    const g=new THREE.Group();g.add(m);return g;
  },
};
export const TREE_SPECIES={
  coconut(THREE,{height=6.5,lean=0.16,seed=5}={}){
    const r=rng(seed),g=new THREE.Group();
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),
      new THREE.Vector3(lean*height*0.4,height*0.55,0),
      new THREE.Vector3(lean*height,height,0)]);
    g.add(mesh(THREE,new THREE.TubeGeometry(curve,18,0.14,12),std(THREE,0x8a7358,1)));
    const top=curve.getPoint(1);
    for(let i=0;i<11;i++){
      const a=i/11*6.28;
      const frond=new THREE.Group();frond.position.copy(top);frond.rotation.y=a;
      const fc=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),
        new THREE.Vector3(1.15,0.55,0),new THREE.Vector3(2.25,-0.15,0),new THREE.Vector3(2.85,-1.05,0)]);
      const leaf=mesh(THREE,new THREE.TubeGeometry(fc,16,0.035,7),std(THREE,0x2f7a44,0.9));
      leaf.scale.z=2.6;frond.add(leaf);g.add(frond);
    }
    for(let i=0;i<6;i++){
      const a=r()*6.28;
      g.add(mesh(THREE,new THREE.SphereGeometry(0.14,16,12),std(THREE,0x6b7a34,0.85),
        top.x+Math.cos(a)*0.22,top.y-0.24,Math.sin(a)*0.22));
    }
    return g;
  },
  sakura(THREE,{height=4.4,seed=8}={}){
    const r=rng(seed),g=new THREE.Group(),s=height/4.4;
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.15*s,0.28*s,2.3*s,16),std(THREE,0x4a3428,1),0,1.15*s,0));
    for(let j=0;j<11;j++){
      const a=r()*6.28,d=r()*1.25*s;
      const blob=mesh(THREE,new THREE.SphereGeometry((0.8+r()*0.7)*s,20,15),
        std(THREE,[0xf2b8cc,0xf6cddc,0xeaa4c0][j%3],0.92),
        Math.cos(a)*d,(3.0+r()*1.5)*s,Math.sin(a)*d);
      blob.scale.y=0.78;g.add(blob);
    }
    return g;
  },
  oak(THREE,{height=5.2,seed=12}={}){
    const r=rng(seed),g=new THREE.Group(),s=height/5.2;
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.24*s,0.42*s,2.5*s,18),std(THREE,0x5b4230,1),0,1.25*s,0));
    for(let b=0;b<6;b++){const a=b/6*6.28+r();
      const br=mesh(THREE,new THREE.CylinderGeometry(0.05*s,0.11*s,1.7*s,10),std(THREE,0x5b4230,1),
        Math.cos(a)*0.65*s,(2.5+r())*s,Math.sin(a)*0.65*s);
      br.rotation.set(Math.sin(a)*0.95,0,-Math.cos(a)*0.95);g.add(br);}
    for(let j=0;j<10;j++){const a=r()*6.28,d=r()*1.5*s;
      const blob=mesh(THREE,new THREE.SphereGeometry((1.0+r()*0.8)*s,20,15),std(THREE,0x3a6b34,0.95),
        Math.cos(a)*d,(3.6+r()*1.8)*s,Math.sin(a)*d);
      blob.scale.y=0.85;g.add(blob);}
    return g;
  },
  bamboo(THREE,{height=5.5,count=9,seed=14}={}){
    const r=rng(seed),g=new THREE.Group();
    for(let i=0;i<count;i++){
      const x=(r()-0.5)*1.7,z=(r()-0.5)*1.7,h=height*(0.75+r()*0.4);
      const stalk=mesh(THREE,new THREE.CylinderGeometry(0.045,0.06,h,12),std(THREE,0x6fae5a,0.75),x,h/2,z);
      stalk.rotation.z=(r()-0.5)*0.07;g.add(stalk);
      for(let j=1;j<6;j++)
        g.add(mesh(THREE,new THREE.TorusGeometry(0.052,0.010,8,18),std(THREE,0x4a7a3c,0.8),x,h*j/6,z))
          .children;
      for(let j=0;j<7;j++){
        const leaf=mesh(THREE,new THREE.SphereGeometry(0.30,14,10),std(THREE,0x4a8a44,0.9),
          x+(r()-0.5)*0.7,h*(0.62+r()*0.36),z+(r()-0.5)*0.7);
        leaf.scale.set(1.6,0.32,0.6);leaf.rotation.y=r()*3;g.add(leaf);
      }
    }
    g.children.forEach(c=>{if(c.geometry&&c.geometry.type==='TorusGeometry')c.rotation.x=Math.PI/2;});
    return g;
  },
  willow(THREE,{height=5,seed=16}={}){
    const r=rng(seed),g=new THREE.Group(),s=height/5;
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.20*s,0.36*s,2.4*s,16),std(THREE,0x5b4a38,1),0,1.2*s,0));
    const crown=mesh(THREE,new THREE.SphereGeometry(1.55*s,26,18),std(THREE,0x5a8a4a,0.95),0,3.9*s,0);
    crown.scale.y=0.82;g.add(crown);
    for(let i=0;i<42;i++){
      const a=r()*6.28,d=(0.9+r()*0.75)*s,len=(1.7+r()*1.3)*s;
      const strand=mesh(THREE,new THREE.CylinderGeometry(0.016,0.028,len,7),std(THREE,0x6fa05a,0.92),
        Math.cos(a)*d,3.9*s-len/2,Math.sin(a)*d);
      strand.rotation.set(Math.sin(a)*0.16,0,-Math.cos(a)*0.16);g.add(strand);
    }
    return g;
  },
  deadTree(THREE,{height=4.6,seed=18}={}){
    const r=rng(seed),g=new THREE.Group(),s=height/4.6,m=std(THREE,0x4e4238,1);
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.10*s,0.30*s,2.9*s,14),m,0,1.45*s,0));
    for(let b=0;b<8;b++){
      const a=b/8*6.28+r(),len=(1.0+r()*1.1)*s;
      const br=mesh(THREE,new THREE.CylinderGeometry(0.018*s,0.06*s,len,9),m,
        Math.cos(a)*len*0.34,(2.5+r()*1.3)*s,Math.sin(a)*len*0.34);
      br.rotation.set(Math.sin(a)*1.05,0,-Math.cos(a)*1.05);g.add(br);
    }
    return g;
  },
};
// ---- professions: outfit + tool presets applied to biped ----
export const PROFESSIONS={
  farmer:{shirt:0x8a7a4a,pants:0x5a4a34,hat:'straw',tool:'hoe'},
  blacksmith:{shirt:0x4a4038,pants:0x33302c,apron:0x6b4a2f,tool:'hammer'},
  doctor:{shirt:0xf4f6f8,pants:0xdfe6ea,coat:0xffffff,tool:'stethoscope'},
  chef:{shirt:0xffffff,pants:0x33363c,hat:'chef',tool:'pan'},
  teacher:{shirt:0x4a6b8a,pants:0x3a3f4a,tool:'book'},
  soldier:{shirt:0x4a5a3c,pants:0x3e4c34,helmet:0x3e4c34,tool:'rifle'},
  police:{shirt:0x2a3a5e,pants:0x232c44,hat:'cap',tool:'radio'},
  firefighter:{shirt:0xc93b2a,pants:0x8a2a1e,helmet:0xe8c93c,tool:'hose'},
  engineer:{shirt:0xe87a2a,pants:0x3a4450,hat:'hardhat',tool:'wrench'},
  fisher:{shirt:0x3a7a8a,pants:0x4a5a4e,hat:'straw',tool:'rod'},
  miner:{shirt:0x6b5a44,pants:0x4a4034,hat:'hardhat',tool:'pickaxe'},
  merchant:{shirt:0x7a4a6b,pants:0x4a3a4e,tool:'scales'},
  bard:{shirt:0x8a3a5e,pants:0x4a2c3e,hat:'feather',tool:'lute'},
  hunter:{shirt:0x4e5e3c,pants:0x3e4630,tool:'bow'},
  sailor:{shirt:0xf0f2f4,pants:0x2a3a5e,hat:'cap',tool:'rope'},
  monk:{shirt:0xc97a2e,pants:0xa85f22,tool:'staff'},
  alchemist:{shirt:0x3c5e4e,pants:0x33473c,tool:'flask'},
  guard:{shirt:0x5e6b7a,pants:0x424a54,helmet:0x8a8d90,tool:'spear'},
};
export const TOOLS={
  hammer(THREE){const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.022,0.42,12),std(THREE,0x8a6a44,0.9),0,0.10,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(0.09,0.09,0.24),std(THREE,0x6a6e76,0.4,0.8),0,0.33,0));return g;},
  wrench(THREE){const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(0.035,0.34,0.07),std(THREE,0xb8bcc4,0.3,0.85),0,0.10,0));
    const jaw=mesh(THREE,new THREE.TorusGeometry(0.055,0.022,10,20,4.2),std(THREE,0xb8bcc4,0.3,0.85),0,0.31,0);
    g.add(jaw);return g;},
  pickaxe(THREE){const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.02,0.025,0.78,12),std(THREE,0x8a6a44,0.9),0,0.22,0));
    const head=mesh(THREE,new THREE.TorusGeometry(0.34,0.032,10,26,Math.PI),std(THREE,0x8a8d90,0.4,0.8),0,0.62,0);
    head.rotation.z=0;g.add(head);return g;},
  hoe(THREE){const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.018,0.022,1.25,12),std(THREE,0x8a6a44,0.9),0,0.45,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(0.26,0.16,0.03),std(THREE,0x8a8d90,0.45,0.75),0.10,1.08,0));return g;},
  book(THREE,{color=0x7a3a3a}={}){const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.BoxGeometry(0.24,0.34,0.055),std(THREE,color,0.8),0,0.05,0));
    g.add(mesh(THREE,new THREE.BoxGeometry(0.21,0.31,0.045),std(THREE,0xf4efe2,0.9),0.008,0.05,0));return g;},
  flask(THREE,{color=0x5ad06a}={}){const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.085,22,16),
      new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:0.75,roughness:0.1,transmission:0.5}));
    body.position.y=0.02;g.add(body);
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.026,0.034,0.13,14),
      new THREE.MeshPhysicalMaterial({color:0xcfe8f2,transparent:true,opacity:0.5,roughness:0.08}),0,0.14,0));return g;},
  lute(THREE){const g=new THREE.Group();
    const body=mesh(THREE,new THREE.SphereGeometry(0.24,26,18),std(THREE,0xb07a44,0.75),0,0,0);
    body.scale.set(1.15,1.3,0.55);g.add(body);
    const neckM=mesh(THREE,new THREE.BoxGeometry(0.62,0.055,0.035),std(THREE,0x5b4230,0.85),0.42,0.20,0);
    neckM.rotation.z=0.42;g.add(neckM);
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.07,0.07,0.02,22),std(THREE,0x2e2018,0.9),0.02,0.03,0.125))
      .children;
    g.children[g.children.length-1].rotation.x=Math.PI/2;
    return g;},
  rod(THREE){const g=new THREE.Group();
    const pole=mesh(THREE,new THREE.CylinderGeometry(0.006,0.016,2.3,10),std(THREE,0x4a5a6b,0.6),0,0.95,0);
    pole.rotation.z=-0.5;g.add(pole);
    const line=mesh(THREE,new THREE.CylinderGeometry(0.002,0.002,1.5,5),std(THREE,0xe8eef2,0.9),1.05,1.25,0);
    g.add(line);return g;},
  pan(THREE){const g=new THREE.Group();
    g.add(mesh(THREE,new THREE.CylinderGeometry(0.17,0.14,0.045,30),std(THREE,0x2e2e34,0.45,0.7),0.16,0,0));
    const handle=mesh(THREE,new THREE.BoxGeometry(0.30,0.025,0.045),std(THREE,0x1c1c20,0.7),-0.16,0.01,0);
    g.add(handle);return g;},
};
export function buildProfession(THREE,name,{height=1.7,skin=0xf6cfae}={}){
  const p=PROFESSIONS[name]||PROFESSIONS.farmer;
  const g=biped(THREE,{height,skin,muscle:0.7,shirt:p.shirt,pants:p.pants});
  if(p.apron){
    const apron=mesh(THREE,new THREE.BoxGeometry(0.035,0.62,0.34),std(THREE,p.apron,0.95),0.155,0.92,0);
    g.add(apron);
  }
  if(p.coat){
    const coat=mesh(THREE,new THREE.CylinderGeometry(0.165,0.21,0.72,28,2,true),
      new THREE.MeshStandardMaterial({color:p.coat,roughness:0.9,side:THREE.DoubleSide}),0,0.92,0);
    coat.scale.z=1.3;g.add(coat);
  }
  if(p.hat==='straw'){
    const hat=new THREE.Group();hat.position.y=0.085;g.userData.head.add(hat);
    hat.add(mesh(THREE,new THREE.CylinderGeometry(0.26,0.28,0.02,34),std(THREE,0xe3c98f,0.95)));
    hat.add(mesh(THREE,new THREE.SphereGeometry(0.115,24,14,0,Math.PI*2,0,Math.PI*0.55),std(THREE,0xd9b978,0.95),0,0.005,0));
  }else if(p.hat==='chef'){
    const hat=new THREE.Group();hat.position.y=0.09;g.userData.head.add(hat);
    hat.add(mesh(THREE,new THREE.CylinderGeometry(0.115,0.12,0.13,26),std(THREE,0xffffff,0.92),0,0.05,0));
    hat.add(mesh(THREE,new THREE.SphereGeometry(0.145,24,16),std(THREE,0xffffff,0.92),0,0.17,0));
  }else if(p.hat==='hardhat'||p.helmet){
    const helm=mesh(THREE,new THREE.SphereGeometry(0.125,28,18,0,Math.PI*2,0,Math.PI*0.58),
      std(THREE,p.helmet||0xe8c93c,0.45,0.25),0,0.03,0);
    g.userData.head.add(helm);
    const brim=mesh(THREE,new THREE.CylinderGeometry(0.145,0.15,0.018,30),
      std(THREE,p.helmet||0xe8c93c,0.45,0.25),0,0.045,0);
    g.userData.head.add(brim);
  }else if(p.hat==='cap'){
    const cap=mesh(THREE,new THREE.SphereGeometry(0.118,26,16,0,Math.PI*2,0,Math.PI*0.55),
      std(THREE,p.shirt,0.9),0,0.035,0);
    g.userData.head.add(cap);
    g.userData.head.add(mesh(THREE,new THREE.BoxGeometry(0.15,0.018,0.13),std(THREE,p.shirt,0.9),0.14,0.045,0));
  }else if(p.hat==='feather'){
    const cap=mesh(THREE,new THREE.SphereGeometry(0.118,26,16,0,Math.PI*2,0,Math.PI*0.55),
      std(THREE,0x8a3a5e,0.9),0,0.035,0);
    g.userData.head.add(cap);
    const feather=mesh(THREE,new THREE.SphereGeometry(0.16,16,10),std(THREE,0xf2f0e8,0.9),-0.10,0.20,0.06);
    feather.scale.set(1.6,0.32,0.18);feather.rotation.z=0.7;g.userData.head.add(feather);
  }
  if(p.tool&&TOOLS[p.tool]){
    const tool=TOOLS[p.tool](THREE);
    tool.position.set(0,-0.30,0);tool.rotation.z=0.35;
    g.userData.arms.R.el.add(tool);
  }
  return g;
}
export {biped};
