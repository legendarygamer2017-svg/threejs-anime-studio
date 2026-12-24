// Modular weather / physics / material-interaction effects.
// Each system: constructor(THREE, opts), .group, .update(t, dt, ctx)
export class WindField{
  constructor({base=0.4,gust=0.8}={}){this.base=base;this.gust=gust;}
  at(t){return this.base+this.gust*Math.max(0,Math.sin(t*0.7)+Math.sin(t*1.9)*0.5-0.4);}
}
export class RainSystem{
  constructor(THREE,{count=1600,area=26,height=11}={}){
    this.count=count;this.area=area;this.height=height;
    this.pos=new Float32Array(count*3);this.vel=new Float32Array(count);
    let s=31;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    for(let i=0;i<count;i++){this.pos.set([(rnd()-0.5)*area,rnd()*height,(rnd()-0.5)*14],i*3);this.vel[i]=7+rnd()*4;}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));
    this.group=new THREE.Points(g,new THREE.PointsMaterial({color:0xbdd8ee,size:0.055,transparent:true,opacity:0}));
    this.group.frustumCulled=false;
  }
  update(t,dt,{centerX=0,intensity=0,wind=0}={}){
    this.group.material.opacity=intensity*0.75;
    if(intensity<=0.01)return;
    for(let i=0;i<this.count;i++){
      let y=this.pos[i*3+1]-this.vel[i]*dt;
      let x=this.pos[i*3]+wind*dt*1.6;
      if(y<0){y=this.height;x=centerX+(Math.random()-0.5)*this.area;}
      this.pos[i*3]=x;this.pos[i*3+1]=y;
    }
    this.group.geometry.attributes.position.needsUpdate=true;
  }
}
export class RippleSystem{ // rain puddle rings on ground
  constructor(THREE,{count=26}={}){
    this.group=new THREE.Group();this.rings=[];
    let s=17;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    for(let i=0;i<count;i++){
      const r=new THREE.Mesh(new THREE.RingGeometry(0.09,0.105,28),
        new THREE.MeshBasicMaterial({color:0xd8ecff,transparent:true,opacity:0,side:THREE.DoubleSide}));
      r.rotation.x=-Math.PI/2;r.position.set((rnd()-0.5)*20,0.02,(rnd()-0.5)*2.2);
      r.userData.phase=rnd();this.group.add(r);this.rings.push(r);
    }
  }
  update(t,dt,{centerX=0,intensity=0}={}){
    this.rings.forEach((r,i)=>{
      const u=((t*0.9+r.userData.phase)%1);
      const sc=0.4+u*2.4;r.scale.set(sc,sc,sc);
      r.material.opacity=intensity*(1-u)*0.55;
      if(u<0.03)r.position.x=centerX+(Math.random()-0.5)*18;
    });
  }
}
export class ExplosionSystem{ // radial burst: flash, shockwave ring, debris with gravity+ground collision
  constructor(THREE,{debris=90}={}){
    this.group=new THREE.Group();this.debris=[];
    this.flash=new THREE.PointLight(0xaef7ff,0,14,1.5);this.group.add(this.flash);
    this.ring=new THREE.Mesh(new THREE.TorusGeometry(1,0.03,8,64),
      new THREE.MeshBasicMaterial({color:0xaef7ff,transparent:true,opacity:0}));
    this.ring.rotation.x=Math.PI/2;this.group.add(this.ring);
    let s=23;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
    const mats=[0x8a6a44,0x5d8a48,0x9ff3ff,0xd9a441].map(c=>
      new THREE.MeshStandardMaterial({color:c,roughness:0.8,emissive:c,emissiveIntensity:0.12}));
    for(let i=0;i<debris;i++){
      const m=new THREE.Mesh(new THREE.TetrahedronGeometry(0.025+rnd()*0.05),mats[i%4]);
      m.castShadow=true;this.group.add(m);
      this.debris.push({m,v:new THREE.Vector3(),spin:new THREE.Vector3(rnd()*9,rnd()*9,rnd()*9),seed:rnd()});
    }
    this.t0=-99;this.origin=new THREE.Vector3();
  }
  trigger(t,origin){this.t0=t;this.origin.copy(origin);
    this.debris.forEach(d=>{
      const a=d.seed*6.28,sp=1.6+d.seed*3.4;
      d.m.position.copy(origin);
      d.v.set(Math.cos(a)*sp,2.2+d.seed*3.2,Math.sin(a)*sp);
    });
  }
  update(t,dt){
    const age=t-this.t0;
    if(age<0||age>2.6){this.flash.intensity=0;this.ring.material.opacity=0;
      this.debris.forEach(d=>d.m.visible=false);return;}
    this.flash.position.copy(this.origin).y+=0.6;
    this.flash.intensity=Math.max(0,16*(1-age/0.55));
    const ru=Math.min(1,age/0.9);
    this.ring.position.set(this.origin.x,0.12,this.origin.z);
    this.ring.scale.setScalar(0.3+ru*4.6);
    this.ring.material.opacity=(1-ru)*0.8;
    this.debris.forEach(d=>{
      d.m.visible=true;
      d.v.y-=9.8*dt;                       // gravity
      d.m.position.addScaledVector(d.v,dt);
      if(d.m.position.y<0.04){             // ground collision + bounce/friction
        d.m.position.y=0.04;d.v.y*=-0.38;d.v.x*=0.72;d.v.z*=0.72;
      }
      d.m.rotation.x+=d.spin.x*dt;d.m.rotation.y+=d.spin.y*dt;
    });
  }
}
export class HeatGlow{ // heat / melting: emissive ramp + drip particles + scale sag
  constructor(THREE,mesh,{hot=0xff6a2a}={}){
    this.mesh=mesh;this.hot=new THREE.Color(hot);
    this.base=mesh.material.emissive?mesh.material.emissive.clone():new THREE.Color(0);
    this.baseScale=mesh.scale.clone();
  }
  update(heat){ // 0 cold .. 1 melting
    if(this.mesh.material.emissive){
      this.mesh.material.emissive.copy(this.base).lerp(this.hot,heat);
      this.mesh.material.emissiveIntensity=0.4+heat*2.6;
    }
    this.mesh.scale.set(this.baseScale.x*(1+heat*0.14),
      this.baseScale.y*(1-heat*0.30),this.baseScale.z*(1+heat*0.14));
  }
}
// Material interaction table (for future systems): pairs -> effect
export const MATERIAL_INTERACTIONS={
  'rain+ground':'ripples, darkening, splash particles',
  'rain+cloth':'darken, heavier drape (lower wind response)',
  'wind+hair/cloak':'verlet sway, gust response',
  'fire+wood':'char emissive, smoke, breaking into debris',
  'heat+ice':'melt sag, drip particles, puddle ripple',
  'explosion+debris':'radial impulse, gravity, ground bounce',
  'blade+cloth':'tearing: split cloth constraint row, flap physics',
  'water+fire':'steam particles, emissive decay',
  'magic+crystal':'bloom, ring resonance, particle spiral',
};
