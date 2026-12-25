// Living world library (2026-12-25) — own procedural code, fictional systems only.
// Rail MRT/LRT/HSR + stations/tunnel/moving trains, helicopter+helipads, collision
// (no punch-through), lively town traffic/markets/lights, NPC daily survival
// (homes/jobs/food/water/sleep/money/health/weather/schedules/needs), bank/ATM/
// vault/accounts/salary/spending/saving, cinema + theme park, fictional tax/
// government/voting/public services/budget/laws, life cycle/generations (PG),
// real-time clock + speed, restaurants/shops/cooking, clinic/hospital/pharmacy,
// school/university, companies/offices/economy, fictional stock + crypto/free
// trade markets, thieves/police/crime/justice/reputation. No real politics/people.
export const LIVING_ZONES=[
 {id:'rail',label:'🚇 MRT/LRT/HSR stations + trains',x:0,z:-122,dx:-58,dz:66,h:40},
 {id:'bank',label:'🏦 Bank + ATM + vault',x:52,z:-84,dx:-30,dz:40,h:26},
 {id:'market',label:'🧺 Market + restaurants + shops',x:40,z:44,dx:-36,dz:46,h:30},
 {id:'hospital',label:'🏥 Hospital + clinic + pharmacy',x:-52,z:52,dx:38,dz:46,h:30},
 {id:'university',label:'🎓 University + school',x:-92,z:-44,dx:48,dz:54,h:34},
 {id:'offices',label:'🏢 Companies + stock exchange',x:96,z:-52,dx:-48,dz:56,h:36},
 {id:'cinema',label:'🎬 Cinema',x:-84,z:-96,dx:36,dz:44,h:26},
 {id:'themepark',label:'🎡 Theme park rides',x:164,z:-182,dx:-70,dz:80,h:46},
 {id:'townhall',label:'🏛 Town hall (fictional gov)',x:0,z:84,dx:-34,dz:48,h:30},
 {id:'helipad',label:'🚁 Helicopter + helipad',x:52,z:-84,dx:-44,dz:52,h:44}];

export function createLiving(THREE,deps){
 const {scene,extras,onStatus=()=>{}}=deps;
 const group=new THREE.Group();group.name='living-world';group.visible=false;scene.add(group);
 let built=false,statsData={};
 let seed=777001;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
 function canvasTex(draw,w=512,h=512,rx=1,ry=1){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t;}
 const winTex=canvasTex((g,w,h)=>{g.fillStyle='#e6edf2';g.fillRect(0,0,w,h);
  for(let y=16;y<h-28;y+=48)for(let x=16;x<w-28;x+=48){
   g.fillStyle=rnd()>0.3?'#2a4d66':'#ffd98a';g.fillRect(x,y,34,32);
   g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y,34,7);}},512,512,2,2);
 const M={
  concrete:new THREE.MeshStandardMaterial({color:0xa8adb2,roughness:0.9}),
  asphalt:new THREE.MeshStandardMaterial({color:0x3c4045,roughness:0.95}),
  steel:new THREE.MeshStandardMaterial({color:0x8fa3b0,metalness:0.85,roughness:0.35}),
  dark:new THREE.MeshStandardMaterial({color:0x2c333c,metalness:0.6,roughness:0.5}),
  white:new THREE.MeshStandardMaterial({color:0xf2f4f6,roughness:0.55}),
  win:new THREE.MeshStandardMaterial({map:winTex,roughness:0.5,emissive:0x1c2c3c,emissiveIntensity:0.3}),
  glass:new THREE.MeshPhysicalMaterial({color:0x9fd4e8,roughness:0.08,transparent:true,opacity:0.55,envMapIntensity:1.6}),
  wood:new THREE.MeshStandardMaterial({color:0x8a6742,roughness:0.85}),
  roof:new THREE.MeshStandardMaterial({color:0x7a3a30,roughness:0.85}),
  wall:new THREE.MeshStandardMaterial({color:0xe8dcc4,roughness:0.9}),
  gold:new THREE.MeshStandardMaterial({color:0xd8a83a,metalness:1,roughness:0.3,emissive:0x553300,emissiveIntensity:0.35}),
  red:new THREE.MeshStandardMaterial({color:0xc83a3a,roughness:0.6}),
  green:new THREE.MeshStandardMaterial({color:0x3aa86e,roughness:0.6}),
  blue:new THREE.MeshStandardMaterial({color:0x2a7ac8,roughness:0.55}),
 };
 const mesh=(geo,mat,x=0,y=0,z=0,parent=group)=>{const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const box=(w,h,d,mat,x,y,z,parent)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
 const cyl=(rt,rb,h,mat,x,y,z,parent,seg=14)=>mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat,x,y,z,parent);
 function label(text,x,y,z,scale=1,color='#fff'){
  const cv=document.createElement('canvas');cv.width=640;cv.height=96;const g=cv.getContext('2d');
  g.font='700 46px Cinzel,serif';g.textAlign='center';g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=8;
  g.fillStyle=color;g.fillText(text,320,62);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
  sp.scale.set(13*scale,1.95*scale,1);sp.position.set(x,y,z);group.add(sp);return sp;}
 function signBoard(lines,x,y,z,w=10,h=6,bg='#12263a'){
  const cv=document.createElement('canvas');cv.width=640;cv.height=384;const g=cv.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,640,384);g.textAlign='left';
  lines.forEach((ln,i)=>{g.font=(i?'500 34px':'700 44px')+' "Noto Sans SC",sans-serif';
   g.fillStyle=ln[1]||'#fff';g.fillText(ln[0],28,64+i*52);});
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
  const m=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}),x,y,z);
  return{m,tex,cv,g,redraw(newLines){g.fillStyle=bg;g.fillRect(0,0,640,384);
   newLines.forEach((ln,i)=>{g.font=(i?'500 34px':'700 44px')+'"Noto Sans SC",sans-serif';
    g.fillStyle=ln[1]||'#fff';g.fillText(ln[0],28,64+i*52);});tex.needsUpdate=true;}};}

 // ---------- collision registry (no punch-through) ----------
 const colliders=[]; // {x,z,r} static circles + {x,z,hw,hd} boxes
 function addCollider(x,z,r){colliders.push({x,z,r});}
 function addBoxCollider(x,z,hw,hd){colliders.push({x,z,hw,hd});}
 function resolveCircle(p,radius){
  for(const c of colliders){
   if(c.r!==undefined){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),min=c.r+radius;
    if(d<min&&d>0.001){p.x=c.x+dx/d*min;p.z=c.z+dz/d*min;}}
   else{const nx=THREE.MathUtils.clamp(p.x,c.x-c.hw,c.x+c.hw),
     nz=THREE.MathUtils.clamp(p.z,c.z-c.hd,c.z+c.hd);
    const dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
    if(d<radius){if(d>0.001){p.x=nx+dx/d*radius;p.z=nz+dz/d*radius;}
     else p.x=c.x+c.hw+radius;}}}
  return p;}
 function groundHeight(x,z){
  let h=0;
  if(extras&&extras.heightAt)h=Math.max(h,extras.heightAt(x,z));
  return h;}
 const WATER_Y=0.55; // harbour/lake surface approx
 function physicsBody(m,r){return{m,r,vx:0,vy:0,vz:0,rest:false};}
 const testBodies=[];
 function dropTest(x=-185,z=-150){ // terrain + water collision proof bodies
  const s=mesh(new THREE.SphereGeometry(1.4,18,14),M.red,x,groundHeight(x,z)+26,z);
  const b=physicsBody(s,1.4);testBodies.push(b);
  const s2=mesh(new THREE.SphereGeometry(1.2,18,14),M.blue,150,14,262);
  const b2=physicsBody(s2,1.2);b2.water=true;testBodies.push(b2);
  return{terrainDrop:groundHeight(x,z),waterDrop:WATER_Y};}
 function tickBodies(dt){
  for(const b of testBodies){const p=b.m.position;
   b.vy-=22*dt;p.x+=b.vx*dt;p.y+=b.vy*dt;p.z+=b.vz*dt;
   resolveCircle(p,b.r);
   const floor=b.water?WATER_Y+b.r*0.35:groundHeight(p.x,p.z)+b.r;
   if(p.y<floor){p.y=floor; // hard floor: never below terrain/water surface
    if(b.water){b.vy*=0.86;b.vy+= (floor-p.y)*8*dt+Math.sin(performance.now()*0.002)*0.02;}
    else b.vy=Math.abs(b.vy)>2?-b.vy*0.42:0;
    b.vx*=0.8;b.vz*=0.8;}}}

 // ---------- clock / calendar ----------
 const clock={day:1,hour:8.2,speed:60,season:'spring'}; // speed = game-min per real-sec /60
 const SEASONS=['spring','summer','autumn','winter'];
 function clockText(){const hh=Math.floor(clock.hour),mm=Math.floor((clock.hour-hh)*60);
  return 'Day '+clock.day+' '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' '+clock.season;}
 let clockBoard=null;

 // ---------- fictional economy / government / markets ----------
 const gov={treasury:125000,taxRate:0.10,budget:{health:30,education:25,transport:20,police:15,parks:10},
  laws:['No littering in plaza','Trains yield at crossings','Market stalls close 22:00','Helicopter quiet hours 23:00-06:00'],
  votes:{parks:0,rail:0,clinic:0},electionDay:30,mayor:'Mayor Lina (fictional)'};
 const companies=[
  {sym:'RBN',name:'Reborn Rail Co',price:42,shares:10000,sector:'transport'},
  {sym:'PRT',name:'Port Logistics',price:68,shares:8000,sector:'shipping'},
  {sym:'MED',name:'Vale Clinic Group',price:55,shares:6000,sector:'health'},
  {sym:'EDU',name:'Academy Books',price:23,shares:9000,sector:'education'},
  {sym:'FOD',name:'Market Fresh Foods',price:31,shares:12000,sector:'food'},
  {sym:'TEC',name:'Crystal Systems',price:97,shares:5000,sector:'tech'}];
 const cryptos=[
  {sym:'RBNC',name:'Reborn Coin (fictional)',price:12.4,vol:0.09},
  {sym:'GLD8',name:'GoldEight (fictional)',price:3.8,vol:0.14},
  {sym:'PORT',name:'PortToken (fictional)',price:0.62,vol:0.2}];
 let stockBoard=null,cryptoBoard=null,govBoard=null;
 function marketTick(){
  companies.forEach(c=>{const drift=(rnd()-0.485)*0.045;c.price=Math.max(2,c.price*(1+drift));});
  cryptos.forEach(c=>{c.price=Math.max(0.05,c.price*(1+(rnd()-0.5)*2*c.vol));});
  if(stockBoard)stockBoard.redraw([['📈 REBORN EXCHANGE (fictional)','#ffd98a'],
   ...companies.map(c=>[c.sym+'  '+c.name.slice(0,18)+'  '+c.price.toFixed(1)+'c',
    rnd()>0.5?'#8affb0':'#ff9a9a'])]);
  if(cryptoBoard)cryptoBoard.redraw([['🪙 FREE TRADE / CRYPTO (fictional)','#bfe8ff'],
   ...cryptos.map(c=>[c.sym+'  '+c.price.toFixed(2)+'c','#fff']),
   ['Trade goods: grain · fish · crystal','#cfe8d8'],['No real money — story only','#ffd98a']]);
  if(govBoard)govBoard.redraw([['🏛 TOWN HALL — fictional gov','#ffd98a'],
   ['Mayor: '+gov.mayor,'#fff'],['Treasury: '+Math.round(gov.treasury)+' coins','#8affb0'],
   ['Tax '+(gov.taxRate*100)+'% · Health '+gov.budget.health+'% Edu '+gov.budget.education+'%','#fff'],
   ['Vote parks '+gov.votes.parks+' · rail '+gov.votes.rail+' · clinic '+gov.votes.clinic,'#bfe8ff'],
   ['Election day '+gov.electionDay+' · laws posted','#fff']]);
  if(clockBoard)clockBoard.redraw([['🕐 '+clockText(),'#fff'],
   ['Speed x'+clock.speed+' · fictional town','#bfe8ff']]);}

 // ---------- places ----------
 const PLACES={
  home:{x:-30,z:70},market:{x:40,z:44},restaurant:{x:66,z:30},shop:{x:16,z:62},
  bank:{x:52,z:-84},hospital:{x:-52,z:52},pharmacy:{x:-40,z:62},
  school:{x:-92,z:-44},university:{x:-108,z:-58},office:{x:96,z:-52},
  station:{x:0,z:-122},cinema:{x:-84,z:-96},park:{x:18,z:96},
  townhall:{x:0,z:84},police:{x:-18,z:84},themepark:{x:164,z:-182},
  port:{x:130,z:210},farm:{x:-140,z:60}};
 const JOBS=[
  {role:'Merchant',place:'market',wage:180},{role:'Cook',place:'restaurant',wage:165},
  {role:'Banker',place:'bank',wage:240},{role:'Doctor',place:'hospital',wage:320},
  {role:'Nurse',place:'hospital',wage:210},{role:'Pharmacist',place:'pharmacy',wage:200},
  {role:'Teacher',place:'school',wage:190},{role:'Professor',place:'university',wage:280},
  {role:'Engineer',place:'office',wage:300},{role:'Trader',place:'office',wage:260},
  {role:'Driver',place:'station',wage:175},{role:'Police',place:'police',wage:220},
  {role:'Farmer',place:'farm',wage:150},{role:'Dock worker',place:'port',wage:185},
  {role:'Cinema staff',place:'cinema',wage:140},{role:'Ride operator',place:'themepark',wage:150}];
 const NAMES=['Aina','Bala','Chen','Dewi','Ethan','Farah','Gopal','Hana','Irfan','Jia','Kumar','Lina',
  'Milo','Nora','Omar','Priya','Qin','Ravi','Siti','Tomas','Uma','Victor','Wen','Yusof','Zara','Kael Jr',
  'Lilith Fan','Mei','Arun','Sofia','Ken','Aisha','Bruno','Citra','Dario','Elin','Felix','Grace'];
 const STAGES=['newborn','child','teen','adult','adult','adult','old'];

 // ---------- NPC agents: needs, money, health, life cycle ----------
 const agents=[];
 function personMesh(scale,shirt,skinTone=0xf2cf9f){
  const g=new THREE.Group();
  const body=mesh(new THREE.CapsuleGeometry(0.30,0.72,4,10),
   new THREE.MeshStandardMaterial({color:shirt,roughness:0.8}),0,0.95,0,g);
  mesh(new THREE.SphereGeometry(0.27,14,12),
   new THREE.MeshStandardMaterial({color:skinTone,roughness:0.65}),0,1.72,0,g);
  const hair=mesh(new THREE.SphereGeometry(0.285,14,10,0,Math.PI*2,0,Math.PI*0.55),
   new THREE.MeshStandardMaterial({color:pick([0x2a2118,0x14161c,0x6e4a2a,0xb8b8c0,0x8a3a5a]),roughness:0.9}),0,1.76,0,g);
  const legL=box(0.17,0.62,0.19,M.dark,-0.14,0.32,0,g),legR=box(0.17,0.62,0.19,M.dark,0.14,0.32,0,g);
  const armL=box(0.13,0.58,0.15,new THREE.MeshStandardMaterial({color:shirt,roughness:0.8}),-0.42,1.05,0,g);
  const armR=box(0.13,0.58,0.15,new THREE.MeshStandardMaterial({color:shirt,roughness:0.8}),0.42,1.05,0,g);
  g.scale.setScalar(scale);group.add(g);
  return{g,legL,legR,armL,armR,body};}
 function spawnAgents(n=40){
  for(let i=0;i<n;i++){
   const stage=STAGES[i%STAGES.length];
   const age=stage==='newborn'?0:stage==='child'?6+Math.floor(rnd()*6):stage==='teen'?14+Math.floor(rnd()*4)
    :stage==='old'?68+Math.floor(rnd()*18):22+Math.floor(rnd()*38);
   const scale=stage==='newborn'?0.42:stage==='child'?0.66:stage==='teen'?0.86:stage==='old'?0.94:1;
   const job=(stage==='adult'||stage==='old')?JOBS[i%JOBS.length]:null;
   const home={x:PLACES.home.x+(rnd()-0.5)*46,z:PLACES.home.z+(rnd()-0.5)*30};
   const shirt=pick([0xc84a6e,0x2a7ac8,0x3aa86e,0xe8a83a,0x7a5ac8,0xe8e8f0,0x39424c,0xff8a5a]);
   const pm=personMesh(scale,shirt);
   pm.g.position.set(home.x,0,home.z);
   const a={name:NAMES[i%NAMES.length],stage,age,scale,job,home,pm,
    family:'Family '+(1+Math.floor(i/4)),generation:1+Math.floor(i/12),
    needs:{hunger:30+rnd()*40,thirst:30+rnd()*40,energy:60+rnd()*35,health:78+rnd()*22,fun:45+rnd()*40},
    money:120+rnd()*700,bank:400+rnd()*2600,savingsGoal:3000,
    shares:{},crypto:{},reputation:50+rnd()*30,good:rnd()>0.14,
    sick:0,level:1+Math.floor(rnd()*18),xp:Math.floor(rnd()*80),skillPoints:Math.floor(rnd()*6),
    hp:80+rnd()*40,maxHp:120,mp:40+rnd()*50,maxMp:90,
    stats:{str:5+Math.floor(rnd()*14),agi:5+Math.floor(rnd()*14),int:5+Math.floor(rnd()*14),vit:5+Math.floor(rnd()*14),luk:5+Math.floor(rnd()*14)},
    skills:{combat:Math.floor(rnd()*6),magic:Math.floor(rnd()*6),craft:Math.floor(rnd()*6),trade:Math.floor(rnd()*6)},
    state:'home',tx:home.x,tz:home.z,speed:(stage==='old'?1.15:stage==='child'?1.9:1.65)*(0.85+rnd()*0.4),
    phase:rnd()*6.28,paidDay:0,ateDay:-1,crime:0};
   if(i%9===4){a.good=false;a.job={role:'Thief (fictional)',place:'market',wage:0};}
   agents.push(a);}
  return agents.length;}
 function agentTarget(a){
  const h=clock.hour,n=a.needs;
  if(a.sick>0.4)return['hospital','clinic'];
  if(n.hunger>72||n.thirst>72)return[h>11&&h<21?'restaurant':'market','eat/drink'];
  if(h<6||h>22.5||n.energy<22)return['home','sleep'];
  if(a.stage==='child'||a.stage==='teen')return[h>7.5&&h<15?'school':'park','school/play'];
  if(a.stage==='newborn')return['home','with family'];
  if(h>8&&h<17&&a.job)return[a.job.place,'work: '+a.job.role];
  if(n.fun<32)return[pick(['cinema','themepark','park','market']),'fun'];
  if(a.money<60)return['bank','ATM/bank'];
  return[pick(['market','park','restaurant','shop','townhall']),'daily life'];}
 function agentTick(a,dt,gameHours){
  const n=a.needs;
  n.hunger=Math.min(100,n.hunger+gameHours*4.6);n.thirst=Math.min(100,n.thirst+gameHours*6.2);
  n.energy=Math.max(0,n.energy-gameHours*(a.state==='sleep'?-16:4.2));
  n.fun=Math.max(0,n.fun-gameHours*2.6);
  a.maxHp=90+a.level*6+a.stats.vit*2;a.maxMp=60+a.level*4+a.stats.int*2;
  a.hp=Math.min(a.maxHp,Math.max(1,a.hp+gameHours*(a.state==='sleep'?7:a.sick>0.4?-2.2:1.6)));
  a.mp=Math.min(a.maxMp,a.mp+gameHours*(a.state==='sleep'?9:3.2));
  if(a.state.startsWith('work')||a.state==='school/play'){a.xp+=gameHours*7;
   if(a.state.includes('Professor')||a.state.includes('Engineer'))a.mp=Math.max(0,a.mp-gameHours*2);}
  while(a.xp>=a.level*100){a.xp-=a.level*100;a.level++;a.skillPoints+=3;
   const keys=Object.keys(a.skills);a.skills[pick(keys)]++;
   const sk=Object.keys(a.stats);a.stats[pick(sk)]+=2;
   a.hp=a.maxHp;a.mp=a.maxMp;
   crimeLog.unshift(a.name+' level up! Lv '+a.level+' (+3 skill points)');}
  if(a.sick>0){a.sick=Math.max(0,a.sick-gameHours*0.05*(a.state==='clinic'?3.2:1));
   n.health=Math.max(8,n.health-gameHours*1.4);}
  else n.health=THREE.MathUtils.clamp(n.health+gameHours*(n.hunger>88||n.thirst>88?-1.1:0.55),8,100);
  if(rnd()<gameHours*0.004)a.sick=0.5+rnd()*0.5; // occasional illness
  const[place,why]=agentTarget(a);a.state=why;
  const dest=place==='home'?a.home:PLACES[place];
  a.tx=dest.x+(Math.sin(a.phase)*7);a.tz=dest.z+(Math.cos(a.phase*1.3)*6);
  const p=a.pm.g.position,dx=a.tx-p.x,dz=a.tz-p.z,d=Math.hypot(dx,dz);
  const moving=d>1.6;
  if(moving){const sp=a.speed*(clock.speed>240?2.2:1);
   p.x+=dx/d*sp*dt;p.z+=dz/d*sp*dt;a.pm.g.rotation.y=Math.atan2(dx,dz);
   resolveCircle(p,0.42*a.scale);
   p.y=groundHeight(p.x,p.z)+Math.abs(Math.sin(performance.now()*0.008+a.phase))*0.06;
   const swing=Math.sin(performance.now()*0.009+a.phase)*0.55;
   a.pm.legL.rotation.x=swing;a.pm.legR.rotation.x=-swing;
   a.pm.armL.rotation.x=-swing*0.8;a.pm.armR.rotation.x=swing*0.8;}
  else{ // arrived: satisfy need / transact
   p.y=groundHeight(p.x,p.z);
   a.pm.legL.rotation.x=a.pm.legR.rotation.x=0;
   if(why==='eat/drink'&&a.money>8){a.money-=9;n.hunger=Math.max(4,n.hunger-62);
    n.thirst=Math.max(4,n.thirst-70);gov.treasury+=9*gov.taxRate;}
   if(why==='sleep')n.energy=Math.min(100,n.energy+gameHours*16);
   if(why==='fun'&&a.money>6){a.money-=6;n.fun=Math.min(100,n.fun+55);}
   if(why==='clinic'&&a.money>15){a.money-=15;a.sick=Math.max(0,a.sick-gameHours*0.35);
    n.health=Math.min(100,n.health+gameHours*7);}
   if(why==='ATM/bank'){const take=Math.min(120,a.bank);a.bank-=take;a.money+=take;}
   if(why.startsWith('work')&&a.job&&clock.hour>16.7&&a.paidDay!==clock.day){
    a.paidDay=clock.day;const gross=a.job.wage,tax=gross*gov.taxRate;
    a.bank+=gross-tax;gov.treasury+=tax;
    const save=Math.min(a.bank*0.12,60);a.bank-=save;a.money+=save*0.4; // saving + spending money
    if(a.good&&rnd()<0.4){const c=pick(companies);const cost=Math.min(80,a.bank*0.08);
     if(cost>10){a.bank-=cost;a.shares[c.sym]=(a.shares[c.sym]||0)+cost/c.price;}}
    if(a.good&&rnd()<0.22){const c=pick(cryptos);const cost=Math.min(35,a.bank*0.04);
     if(cost>5){a.bank-=cost;a.crypto[c.sym]=(a.crypto[c.sym]||0)+cost/c.price;}}}
   if(!a.good&&place==='market'&&rnd()<gameHours*0.05){ // fictional petty crime
    const victim=pick(agents);if(victim&&victim!==a&&victim.money>20){
     victim.money-=18;a.money+=18;a.crime++;a.reputation=Math.max(0,a.reputation-9);
     victim.reputation=Math.min(100,victim.reputation+2);
     crimeLog.unshift(a.name+' stole 18c at market (fictional)');
     if(rnd()<0.55){a.money-=26;gov.treasury+=26;a.reputation=Math.max(0,a.reputation-6);
      crimeLog.unshift('Police caught '+a.name+': fine 26c, justice served');}}}
   if(place==='townhall'&&rnd()<gameHours*0.03){gov.votes[pick(['parks','rail','clinic'])]++;}}
  // life cycle ageing (1 game day = 1 year for visible generations)
  a.age+=gameHours/24;
  const ns=a.age<2?'newborn':a.age<13?'child':a.age<20?'teen':a.age<65?'adult':'old';
  if(ns!==a.stage){a.stage=ns;a.scale=ns==='child'?0.66:ns==='teen'?0.86:ns==='old'?0.94:1;
   a.pm.g.scale.setScalar(a.scale);
   if(ns==='adult'&&!a.job)a.job=pick(JOBS);}
  if(a.age>92&&rnd()<gameHours*0.002){ // peaceful passing, new generation arrives
   a.age=0;a.stage='newborn';a.scale=0.42;a.pm.g.scale.setScalar(0.42);
   a.generation++;a.needs.health=92;a.job=null;
   crimeLog.unshift(a.name+' family welcomed a newborn (generation '+a.generation+')');}}
 const crimeLog=[];

 // ---------- buildings ----------
 function tower(x,z,w,d,h,mat=M.win,labelText=null){
  box(w,h,d,mat,x,h/2,z);box(w+1.4,1,d+1.4,M.dark,x,h+0.5,z);
  addBoxCollider(x,z,w/2+0.5,d/2+0.5);
  if(labelText)label(labelText,x,h+4.4,z,0.9);return h;}
 function buildTown(){
  // homes
  for(let i=0;i<12;i++){const x=PLACES.home.x-30+(i%6)*12,z=PLACES.home.z-12+Math.floor(i/6)*22;
   box(7,4.4,6,M.wall,x,2.2,z);
   const roof=mesh(new THREE.ConeGeometry(5.4,3,4),M.roof,x,5.9,z);roof.rotation.y=Math.PI/4;
   box(1.2,2.4,0.2,M.wood,x,1.2,z+3.05);addBoxCollider(x,z,4,3.5);}
  label('HOMES',PLACES.home.x,11,PLACES.home.z,0.9);
  // market stalls + restaurants + shops (cooking)
  const stallCols=[0xc84a6e,0xe8a83a,0x3aa86e,0x2a7ac8,0xff8a5a,0x7a5ac8];
  for(let i=0;i<12;i++){const x=PLACES.market.x-22+(i%6)*8.6,z=PLACES.market.z-8+Math.floor(i/6)*15;
   box(5.4,2.2,3.4,M.wood,x,1.1,z);
   const canopy=box(6.2,0.28,4.4,new THREE.MeshStandardMaterial({color:stallCols[i%6],roughness:0.8}),x,3.5,z);
   canopy.rotation.x=0.14;
   for(let j=0;j<5;j++)mesh(new THREE.SphereGeometry(0.42,10,8),
    new THREE.MeshStandardMaterial({color:pick([0xff8a3a,0xffd23a,0x8ad65a,0xff5a6e]),roughness:0.6}),
    x-1.8+j*0.9,2.55,z+0.7);
   addBoxCollider(x,z,3.1,2.1);}
  label('MARKET — food · cooking · shops',PLACES.market.x,9,PLACES.market.z,0.95);
  tower(PLACES.restaurant.x,PLACES.restaurant.z,16,12,9,M.win,'RESTAURANT 🍜');
  tower(PLACES.shop.x,PLACES.shop.z,14,11,8,M.win,'SHOPS 🛍');
  // bank + ATM + vault + helipad roof
  const bx=PLACES.bank.x,bz=PLACES.bank.z;
  tower(bx,bz,24,18,17,M.win,'🏦 REBORN BANK');
  for(let i=0;i<6;i++)cyl(0.75,0.75,8,M.white,bx-10+i*4,4,bz+10.5);
  box(26,1.2,5,M.white,bx,8.4,bz+10.5);
  for(let i=0;i<3;i++){box(1.5,2.3,0.9,M.dark,bx-6+i*4,1.15,bz+12.6);
   box(1.05,0.8,0.1,new THREE.MeshStandardMaterial({color:0x7ae8ff,emissive:0x2a9ac8,emissiveIntensity:1.4}),
    bx-6+i*4,1.65,bz+13.1);}
  label('ATM ×3',bx-2,4.6,bz+14,0.65,'#bfe8ff');
  const vault=cyl(3.4,3.4,1.1,M.gold,bx+8.5,3.6,bz+9.4,group,28);vault.rotation.x=Math.PI/2;
  cyl(0.9,0.9,0.5,M.dark,bx+8.5,3.6,bz+10.1,group,18).rotation.x=Math.PI/2;
  label('VAULT',bx+8.5,8.6,bz+10,0.65,'#ffd98a');
  helipad(bx,17.6,bz);
  // hospital + clinic + pharmacy
  tower(PLACES.hospital.x,PLACES.hospital.z,26,18,16,M.white,'🏥 HOSPITAL');
  box(1.6,6,0.5,M.red,PLACES.hospital.x,12,PLACES.hospital.z+9.3);
  box(6,1.6,0.5,M.red,PLACES.hospital.x,12,PLACES.hospital.z+9.3);
  helipad(PLACES.hospital.x,16.6,PLACES.hospital.z);
  tower(PLACES.pharmacy.x,PLACES.pharmacy.z,13,10,7,M.win,'💊 PHARMACY + CLINIC');
  // school + university
  tower(PLACES.school.x,PLACES.school.z,24,15,10,M.win,'🏫 SCHOOL');
  tower(PLACES.university.x,PLACES.university.z,30,20,15,M.win,'🎓 UNIVERSITY');
  cyl(1.4,1.9,17,M.white,PLACES.university.x+19,8.5,PLACES.university.z,group,16);
  mesh(new THREE.ConeGeometry(3,5,16),M.blue,PLACES.university.x+19,19.5,PLACES.university.z);
  // companies / offices / exchange
  tower(PLACES.office.x,PLACES.office.z,24,18,30,M.win,'🏢 CRYSTAL SYSTEMS');
  tower(PLACES.office.x+30,PLACES.office.z+6,20,16,23,M.win,'🏢 PORT LOGISTICS');
  tower(PLACES.office.x-28,PLACES.office.z+10,18,15,19,M.win,'🏢 REBORN RAIL CO');
  stockBoard=signBoard([['📈 REBORN EXCHANGE','#ffd98a']],PLACES.office.x,7,PLACES.office.z+16,17,10);
  cryptoBoard=signBoard([['🪙 FREE TRADE','#bfe8ff']],PLACES.office.x+22,6,PLACES.office.z+16,15,9,'#1a2a1a');
  // town hall + police + clock board
  tower(PLACES.townhall.x,PLACES.townhall.z,26,17,14,M.white,'🏛 TOWN HALL');
  mesh(new THREE.SphereGeometry(6,20,14,0,Math.PI*2,0,Math.PI/2),M.blue,PLACES.townhall.x,14.5,PLACES.townhall.z);
  govBoard=signBoard([['🏛 TOWN HALL','#ffd98a']],PLACES.townhall.x,6.5,PLACES.townhall.z+13,16,9.5,'#26331a');
  clockBoard=signBoard([['🕐 Day 1','#fff']],PLACES.townhall.x-17,6,PLACES.townhall.z+10,12,7,'#12263a');
  tower(PLACES.police.x,PLACES.police.z,16,12,9,M.win,'🚓 POLICE');
  // cinema
  const cx=PLACES.cinema.x,cz=PLACES.cinema.z;
  box(30,13,20,M.dark,cx,6.5,cz);addBoxCollider(cx,cz,15.5,10.5);
  signBoard([['🎬 REBORN CINEMA','#ffd98a'],['Now: SSS Porter Returns','#fff'],
   ['Next: Demon Queen School','#ffb7d5'],['Tickets 6 coins','#8affb0']],cx,9,cz+10.4,22,9,'#2a1030');
  label('CINEMA',cx,17,cz,1);
  // park: trees, benches, fountain-ish pond, lamps
  for(let i=0;i<16;i++){const x=PLACES.park.x+(rnd()-0.5)*52,z=PLACES.park.z+(rnd()-0.5)*34;
   cyl(0.28,0.4,2.6,M.wood,x,1.3,z);
   mesh(new THREE.IcosahedronGeometry(2.1+rnd(),1),
    new THREE.MeshStandardMaterial({color:pick([0x4a8a45,0xffb7d5,0xe8a83a]),roughness:0.92}),x,4.4,z);
   addCollider(x,z,0.8);}
  label('PARK',PLACES.park.x,10,PLACES.park.z,0.85);
  streetLights();marketLights();}
 const lampHeads=[];
 function streetLights(){
  const spots=[];
  for(let i=-5;i<=5;i++){spots.push([i*18,9],[i*18,-9],[9,i*18],[-9,i*18]);}
  spots.push([40,30],[52,52],[-40,44],[0,70],[52,-70],[-84,-82]);
  for(const[x,z]of spots){cyl(0.14,0.2,6.4,M.dark,x,3.2,z);
   const head=mesh(new THREE.SphereGeometry(0.4,10,8),
    new THREE.MeshStandardMaterial({color:0xffd98a,emissive:0xffaa33,emissiveIntensity:0.25}),x,6.7,z);
   lampHeads.push(head);addCollider(x,z,0.45);}}
 function marketLights(){
  for(let i=0;i<14;i++){const x=PLACES.market.x-24+i*3.8;
   const bulb=mesh(new THREE.SphereGeometry(0.24,8,8),
    new THREE.MeshStandardMaterial({color:pick([0xffd98a,0xff9ad8,0x9ad6ff]),emissive:0xffaa33,emissiveIntensity:0.4}),
    x,6.4+Math.sin(i)*0.5,PLACES.market.z);
   lampHeads.push(bulb);}}
 function helipad(x,y,z){
  cyl(6.4,6.4,0.35,M.asphalt,x,y,z,group,28);
  const ring=mesh(new THREE.TorusGeometry(5.4,0.22,8,36),
   new THREE.MeshBasicMaterial({color:0xffd23a}),x,y+0.22,z);ring.rotation.x=Math.PI/2;
  box(0.7,0.12,4.6,M.white,x-1.5,y+0.24,z);box(0.7,0.12,4.6,M.white,x+1.5,y+0.24,z);
  box(3.4,0.12,0.7,M.white,x,y+0.24,z);}

 // ---------- rail: MRT / LRT / HSR ----------
 const trains=[];
 function trainMesh(cars,col,stripe,labelText){
  const g=new THREE.Group();group.add(g);
  for(let i=0;i<cars;i++){const cg=new THREE.Group();cg.position.x=-i*15.4;g.add(cg);
   box(14.6,3.4,3.1,M.white,0,2.2,0,cg);
   box(14.7,0.85,3.2,new THREE.MeshStandardMaterial({color:stripe,roughness:0.5}),0,1.15,0,cg);
   box(13.8,1.15,3.22,M.glass,0,2.95,0,cg);
   box(13,0.7,2.7,M.dark,0,4.25,0,cg);
   if(i===0){const nose=mesh(new THREE.CylinderGeometry(1.55,1.55,3.4,3,1),M.white,8.6,2.2,0,cg);
    nose.rotation.y=-Math.PI/2;nose.scale.set(1,1,1.7);
    box(0.3,1.1,2.4,M.glass,9.7,2.9,0,cg);}
   for(const dx of[-5,5])for(const dz of[-1.1,1.1])
    cyl(0.52,0.52,0.34,M.dark,dx,0.52,dz,cg,14).rotation.x=Math.PI/2;}
  label(labelText,0,9,0,0.8).position.set(0,-60,0); // hidden; trains labelled at stations
  return g;}
 function buildRail(){
  const lines=[
   {z:-116,y:11,name:'MRT',col:0x2a7ac8,cars:4,speed:17,dir:1},
   {z:-124,y:11,name:'LRT',col:0x3aa86e,cars:3,speed:13,dir:-1},
   {z:-140,y:3.2,name:'HSR',col:0xc83a6e,cars:6,speed:34,dir:1}];
  for(const L of lines){
   box(470,0.9,4.6,M.concrete,0,L.y-0.5,L.z);
   for(const dz of[-1.05,1.05])box(470,0.28,0.34,M.steel,0,L.y+0.12,L.z+dz);
   for(let x=-228;x<=228;x+=12)box(0.7,0.22,3.4,M.wood,x,L.y-0.02,L.z);
   if(L.y>6)for(let x=-220;x<=220;x+=26){cyl(1.05,1.35,L.y,M.concrete,x,L.y/2-0.4,L.z,group,12);
    addCollider(x,L.z,1.7);}
   // overhead wires
   for(let x=-220;x<=220;x+=44)cyl(0.16,0.2,6,M.dark,x,L.y+3,L.z-2.6);
   const wire=new THREE.Line(new THREE.BufferGeometry().setFromPoints(
    [V3(-235,L.y+6,L.z-2.6),V3(235,L.y+6,L.z-2.6)]),
    new THREE.LineBasicMaterial({color:0x222831}));group.add(wire);
   const tr=trainMesh(L.cars,0xffffff,L.col,L.name);
   tr.position.set(rnd()*200-100,L.y+0.25,L.z);
   if(L.dir<0)tr.rotation.y=Math.PI;
   trains.push({g:tr,...L,x:tr.position.x});}
  // stations
  for(const sx of[-120,0,120]){
   box(42,1.2,15,M.concrete,sx,10.4,-120);
   const roof=box(40,0.6,13,M.blue,sx,17.2,-120);roof.rotation.z=0.03;
   for(const dx of[-18,-6,6,18])cyl(0.5,0.6,7,M.steel,sx+dx,14,-120);
   box(30,4.6,1,M.glass,sx,13.4,-127.2);
   for(let i=0;i<10;i++)box(2.4,0.34,7,M.concrete,sx+23+i*1.15,9.8-i*0.98,-120); // stairs
   label(sx===0?'CENTRAL MRT · LRT':sx<0?'WEST STATION':'EAST STATION',sx,21.5,-120,0.95,'#bfe8ff');
   addBoxCollider(sx,-120,21,8);}
  // HSR station + tunnel portals
  box(56,9,16,M.win,0,4.5,-152);label('🚄 HSR STATION',0,13,-152,1);
  addBoxCollider(0,-152,28,8.5);
  for(const sx of[-206,206]){box(3,15,15,M.rock||M.concrete,sx,6,-140);
   const arch=mesh(new THREE.TorusGeometry(5.6,1,10,22,Math.PI),M.concrete,sx,3.2,-140);
   arch.rotation.y=Math.PI/2;
   const dark=mesh(new THREE.CircleGeometry(5.4,22,0,Math.PI),
    new THREE.MeshBasicMaterial({color:0x0a0e14,side:THREE.DoubleSide}),sx+(sx<0?1.7:-1.7),3.2,-140);
   dark.rotation.y=Math.PI/2;
   label('RAIL TUNNEL',sx,17,-140,0.75);}}

 // ---------- helicopter ----------
 const heli={g:null,rotor:null,tail:null,t:0};
 function buildHelicopter(){
  const g=new THREE.Group();group.add(g);heli.g=g;
  const body=mesh(new THREE.CapsuleGeometry(1.55,3.6,6,14),
   new THREE.MeshStandardMaterial({color:0xc83a4a,roughness:0.4,metalness:0.35}),0,0,0,g);
  body.rotation.z=Math.PI/2;
  mesh(new THREE.SphereGeometry(1.35,16,12),M.glass,2.2,0.25,0,g);
  const tail=cyl(0.32,0.55,5.6,M.red,-4.6,0.35,0,g,10);tail.rotation.z=Math.PI/2;
  box(0.24,1.9,1.1,M.red,-7.4,0.8,0,g);
  heli.tail=box(0.12,1.7,0.34,M.dark,-7.55,0.8,0.35,g);
  cyl(0.22,0.22,1,M.dark,0,1.75,0,g);
  heli.rotor=new THREE.Group();heli.rotor.position.y=2.3;g.add(heli.rotor);
  box(13.5,0.09,0.55,M.dark,0,0,0,heli.rotor);
  box(0.55,0.09,13.5,M.dark,0,0,0,heli.rotor);
  for(const dz of[-1.25,1.25]){const skid=cyl(0.11,0.11,5.4,M.dark,0.2,-1.95,dz,g,8);
   skid.rotation.z=Math.PI/2;
   for(const dx of[-1.5,1.7])cyl(0.09,0.09,1.1,M.dark,dx,-1.45,dz,g,8);}
  label('HELICOPTER',52,30,-84,0.8,'#ffb7d5');
  helipad(130,2.6,196);label('PORT HELIPAD',130,8,196,0.7);}

 // ---------- traffic ----------
 const cars=[],trafficLights=[];
 function carMesh(col){
  const g=new THREE.Group();group.add(g);
  box(4.2,1.05,1.9,new THREE.MeshStandardMaterial({color:col,roughness:0.42,metalness:0.35}),0,0.78,0,g);
  box(2.2,0.95,1.75,M.glass,-0.2,1.72,0,g);
  for(const[dx,dz]of[[-1.45,-0.95],[1.45,-0.95],[-1.45,0.95],[1.45,0.95]])
   cyl(0.42,0.42,0.3,M.dark,dx,0.42,dz,g,14).rotation.x=Math.PI/2;
  box(0.24,0.34,1.5,new THREE.MeshStandardMaterial({color:0xfff2b0,emissive:0xffcc55,emissiveIntensity:1.2}),2.14,0.85,0,g);
  box(0.24,0.3,1.5,new THREE.MeshStandardMaterial({color:0xff5a5a,emissive:0xcc2222,emissiveIntensity:0.9}),-2.14,0.85,0,g);
  return g;}
 function buildTraffic(){
  const cols=[0xc84a3a,0x2a7ac8,0xe8e8f0,0x39424c,0xe8a83a,0x3aa86e,0xff8ab0];
  for(let i=0;i<16;i++){
   const axis=i%2?'x':'z',lane=(i%4<2)?4.2:-4.2,dir=lane>0?1:-1;
   const g=carMesh(cols[i%7]);
   cars.push({g,axis,lane,dir,pos:-150+i*19,speed:8+rnd()*5});}
  for(const[dx,dz,ry]of[[8,8,0],[-8,-8,Math.PI],[8,-8,Math.PI/2],[-8,8,-Math.PI/2]]){
   cyl(0.16,0.2,5.6,M.dark,dx,2.8,dz);
   const head=box(0.85,2.2,0.85,M.dark,dx,6.4,dz);
   const lamps=[0xff4444,0xffcc33,0x44dd77].map((c,j)=>{
    const s=mesh(new THREE.SphereGeometry(0.3,10,8),
     new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0.15}),
     dx+Math.sin(ry)*0.48,7.15-j*0.72,dz+Math.cos(ry)*0.48);return s;});
   trafficLights.push({lamps,phase:ry});addCollider(dx,dz,0.5);}}

 // ---------- theme park ----------
 const ferris={wheel:null,cabins:[]},coaster={curve:null,car:null,t:0};let carousel=null;
 function buildThemePark(){
  const cx=PLACES.themepark.x,cz=PLACES.themepark.z;
  cyl(52,54,0.6,new THREE.MeshStandardMaterial({color:0x7ab86a,roughness:0.95}),cx,0.3,cz,group,40);
  // ferris wheel
  const fx=cx-26,fz=cz-18;
  for(const s of[-1,1]){const leg=cyl(0.55,0.75,27,M.steel,fx+s*6,13.5,fz,group,10);leg.rotation.z=s*0.23;}
  ferris.wheel=new THREE.Group();ferris.wheel.position.set(fx,27,fz);group.add(ferris.wheel);
  const rim=mesh(new THREE.TorusGeometry(19,0.55,10,56),M.red,0,0,0,ferris.wheel);
  const rim2=mesh(new THREE.TorusGeometry(19,0.4,10,56),M.gold,0,0,2.6,ferris.wheel);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
   const spoke=cyl(0.16,0.16,19,M.steel,Math.cos(a)*9.5,Math.sin(a)*9.5,1.3,ferris.wheel,8);
   spoke.rotation.z=a+Math.PI/2;
   const cab=new THREE.Group();cab.position.set(Math.cos(a)*19,Math.sin(a)*19,1.3);
   ferris.wheel.add(cab);
   box(3,2.8,2.8,new THREE.MeshStandardMaterial({color:pick([0xff8ab0,0x7ac8ff,0xffd23a,0x8affb0]),roughness:0.55}),0,-2,0,cab);
   box(3.2,0.5,3,M.white,0,-0.45,0,cab);
   ferris.cabins.push(cab);}
  label('🎡 FERRIS WHEEL',fx,52,fz,1,'#ffb7d5');
  addCollider(fx,fz,8);
  // roller coaster: closed loop track + moving car
  const pts=[];
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;
   pts.push(V3(cx+22+Math.cos(a)*34,7+Math.max(0,Math.sin(a*2.3))*17+Math.sin(a*5)*2.4,cz+16+Math.sin(a)*26));}
  coaster.curve=new THREE.CatmullRomCurve3(pts,true);
  const track=mesh(new THREE.TubeGeometry(coaster.curve,160,0.32,8,true),M.blue);
  const track2=mesh(new THREE.TubeGeometry(coaster.curve,160,0.2,8,true),M.steel);
  track2.position.y=-0.55;
  for(let i=0;i<20;i++){const p=coaster.curve.getPointAt(i/20);
   cyl(0.34,0.48,p.y,M.steel,p.x,p.y/2,p.z,group,8);addCollider(p.x,p.z,0.9);}
  coaster.car=new THREE.Group();group.add(coaster.car);
  for(let i=0;i<3;i++){box(3.4,1.1,2,new THREE.MeshStandardMaterial(
    {color:[0xc83a4a,0xe8a83a,0x3aa86e][i],roughness:0.5}),-i*3.8,0.75,0,coaster.car);
   box(3,0.8,1.8,M.dark,-i*3.8,1.65,0,coaster.car);}
  label('🎢 ROLLER COASTER',cx+22,34,cz+16,1,'#bfe8ff');
  // carousel
  const gx=cx-6,gz=cz+26;carousel=new THREE.Group();carousel.position.set(gx,0,gz);group.add(carousel);
  cyl(9,9.6,0.7,M.red,0,0.35,0,carousel,28);
  cyl(0.7,0.9,8.5,M.gold,0,4.6,0,carousel,12);
  mesh(new THREE.ConeGeometry(10.5,4.6,28),new THREE.MeshStandardMaterial({color:0xc84a6e,roughness:0.7}),0,11,0,carousel);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,x=Math.cos(a)*6.6,z=Math.sin(a)*6.6;
   cyl(0.12,0.12,7.6,M.gold,x,4.4,z,carousel,8);
   const horse=box(1.9,1,0.7,M.white,x,2.4+(i%2)*0.9,z,carousel);horse.rotation.y=-a;
   box(0.7,0.9,0.55,M.white,x+Math.cos(a+1.57)*0.95,3+(i%2)*0.9,z+Math.sin(a+1.57)*0.95,carousel);}
  label('🎠 CAROUSEL',gx,17,gz,0.9,'#ffd98a');
  addCollider(gx,gz,10);
  label('THEME PARK',cx,58,cz,1.25,'#ffb7d5');}

 function build(){
  if(built){group.visible=true;return statsData;}
  buildTown();buildRail();buildHelicopter();buildTraffic();buildThemePark();
  spawnAgents(40);marketTick();
  built=true;group.visible=true;
  statsData={agents:agents.length,trains:trains.length,cars:cars.length,colliders:colliders.length,
   companies:companies.length,cryptos:cryptos.length,clock:clockText()};
  onStatus('🏙 Living world ready — rail/helicopter/traffic/NPC life/bank/markets/cinema/theme park.');
  return statsData;}
 let marketAcc=0,boardAcc=0;
 function tick(t,dt){
  if(!built)return;
  // clock: speed = game minutes per real second at speed 60 => 1 game hour / real minute... scaled:
  const gameHours=dt*clock.speed/3600*60; // speed 60 => 1 game-hour per 60 real-sec
  clock.hour+=gameHours;
  if(clock.hour>=24){clock.hour-=24;clock.day++;
   if(clock.day%30===1){clock.season=SEASONS[(SEASONS.indexOf(clock.season)+1)%4];
    if(extras&&extras.setSeason)extras.setSeason(clock.season);}
   if(clock.day===gov.electionDay){ // fictional election
    const winner=Object.entries(gov.votes).sort((a,b)=>b[1]-a[1])[0][0];
    gov.budget[winner==='parks'?'parks':winner==='rail'?'transport':'health']+=5;
    gov.votes={parks:0,rail:0,clinic:0};gov.electionDay+=30;
    crimeLog.unshift('Fictional election: '+winner+' budget +5%');}}
  if(extras&&extras.skyState&&extras.skyState.enabled&&!extras.skyState.auto)
   extras.setTime(clock.hour);
  marketAcc+=dt;if(marketAcc>2.4){marketAcc=0;marketTick();}
  // trains (stop briefly at stations)
  trains.forEach(tr=>{const nearStation=[-120,0,120].some(s=>Math.abs(tr.x-s)<7);
   const sp=tr.speed*(nearStation&&tr.name!=='HSR'?0.25:1);
   tr.x+=tr.dir*sp*dt;if(tr.x>238)tr.x=-238;if(tr.x<-238)tr.x=238;
   tr.g.position.x=tr.x;});
  // helicopter circuit: bank helipad -> hospital -> port -> cruise -> back
  heli.t+=dt*0.045;
  const hp=[[52,34,-84],[-52,36,52],[130,30,196],[214,38,238],[96,44,-52]];
  const seg=Math.floor(heli.t)%hp.length,u=heli.t%1;
  const A=hp[seg],B=hp[(seg+1)%hp.length],e=u*u*(3-2*u);
  const hx=THREE.MathUtils.lerp(A[0],B[0],e),hz=THREE.MathUtils.lerp(A[2],B[2],e);
  const hy=THREE.MathUtils.lerp(A[1],B[1],e)+Math.sin(u*Math.PI)*13;
  if(heli.g){heli.g.position.set(hx,hy,hz);
   heli.g.rotation.y=Math.atan2(B[0]-A[0],B[2]-A[2])-Math.PI/2;
   heli.g.rotation.z=Math.sin(t*1.4)*0.045;
   heli.rotor.rotation.y+=dt*38;heli.tail.rotation.x+=dt*44;}
  // traffic + lights
  const lightCycle=Math.floor(t/6)%2; // 0 = x green, 1 = z green
  trafficLights.forEach((tl,i)=>{tl.lamps.forEach((lamp,j)=>{
   const on=(j===2&&((i<2)===(lightCycle===0)))||(j===0&&((i<2)!==(lightCycle===0)));
   lamp.material.emissiveIntensity=on?2.2:0.12;});});
  cars.forEach(c=>{const green=(c.axis==='x')===(lightCycle===0);
   const nearCross=Math.abs(c.pos)<13;
   const sp=(nearCross&&!green)?0:c.speed;
   c.pos+=c.dir*sp*dt;if(c.pos>185)c.pos=-185;if(c.pos<-185)c.pos=185;
   if(c.axis==='x'){c.g.position.set(c.pos,0,c.lane);c.g.rotation.y=c.dir>0?0:Math.PI;}
   else{c.g.position.set(c.lane,0,c.pos);c.g.rotation.y=c.dir>0?-Math.PI/2:Math.PI/2;}
   resolveCircle(c.g.position,0.2);});
  // lamps glow at night
  const night=clock.hour<6.4||clock.hour>18.6;
  lampHeads.forEach(l=>l.material.emissiveIntensity=night?2.4:0.25);
  // theme park rides
  if(ferris.wheel){ferris.wheel.rotation.z+=dt*0.14;
   ferris.cabins.forEach(c=>c.rotation.z=-ferris.wheel.rotation.z);}
  if(carousel)carousel.rotation.y+=dt*0.5;
  if(coaster.curve){coaster.t=(coaster.t+dt*0.028)%1;
   const p=coaster.curve.getPointAt(coaster.t),q=coaster.curve.getPointAt((coaster.t+0.012)%1);
   coaster.car.position.copy(p);coaster.car.lookAt(q.x,p.y,q.z);
   coaster.car.rotateY(-Math.PI/2);}
  agents.forEach(a=>agentTick(a,dt,gameHours));
  tickBodies(dt);
  return{clock:clockText()};}
 function summary(){
  const byState={};agents.forEach(a=>byState[a.state]=(byState[a.state]||0)+1);
  return{clock:clockText(),agents:agents.length,byState,
   avgMoney:Math.round(agents.reduce((s,a)=>s+a.money+a.bank,0)/Math.max(1,agents.length)),
   avgHealth:Math.round(agents.reduce((s,a)=>s+a.needs.health,0)/Math.max(1,agents.length)),
   sick:agents.filter(a=>a.sick>0.4).length,
   treasury:Math.round(gov.treasury),votes:{...gov.votes},
   stocks:companies.map(c=>c.sym+' '+c.price.toFixed(1)),
   crypto:cryptos.map(c=>c.sym+' '+c.price.toFixed(2)),
   crimeLog:crimeLog.slice(0,5),
   sample:agents.slice(0,6).map(a=>({name:a.name,age:Math.floor(a.age),stage:a.stage,
    job:a.job?a.job.role:'—',state:a.state,money:Math.round(a.money),bank:Math.round(a.bank),
    health:Math.round(a.needs.health),rep:Math.round(a.reputation),level:a.level,xp:Math.round(a.xp),
    hp:Math.round(a.hp)+'/'+Math.round(a.maxHp),mp:Math.round(a.mp)+'/'+Math.round(a.maxMp),
    skillPoints:a.skillPoints,stats:a.stats,skills:a.skills}))};}
 return{group,build,tick,summary,clock,gov,companies,cryptos,agents,colliders,
  resolveCircle,groundHeight,dropTest,
  setSpeed:v=>{clock.speed=v;return clockText();},
  setHour:h=>{clock.hour=h;if(extras&&extras.setTime)extras.setTime(h);return clockText();},
  vote:k=>{if(gov.votes[k]!==undefined)gov.votes[k]++;return{...gov.votes};},
  stats:()=>({...statsData,built,...summary()})};}
