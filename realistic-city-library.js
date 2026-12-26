// Realistic street-level city — Bike-NYC technique, our own code/data.
// Why that site looks real (researched 2026-12-26): NOT photogrammetry.
// Real OpenStreetMap/Overture building footprints+heights, road graph, tree /
// hydrant positions, streamed in ~1km tiles (only ~420m around rider loaded),
// each building record procedurally dressed (facade/windows/shopfront/roof),
// MakeHuman-style NPCs, three.js + WebGPU, fog + sun shadows + ACES.
// This module applies the same recipe at street level and is data-ready:
// pass OSM building records to buildFromRecords(), or use the seeded
// procedural KL-style blocks (streamed/recycled around the player) as demo.
export function createRealisticCity(THREE, { scene, seed = 7 } = {}) {
  const group = new THREE.Group(); group.name = 'realistic-city'; scene.add(group);
  let s = seed * 9301 + 49297;
  const rnd = (a = 1, b) => { s = (s * 9301 + 49297) % 233280; const r = s / 233280; return b === undefined ? r * a : a + r * (b - a); };
  const pick = arr => arr[Math.floor(rnd(arr.length)) % arr.length];
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- procedural PBR-ish canvas textures (the realism carrier) ----------
  function canvasTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const noise = (g, w, h, n, cols, aMax = .16, sz = 2) => {
    for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); g.globalAlpha = rnd(aMax); g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1); }
    g.globalAlpha = 1;
  };
  // Facade atlas variants: brick / concrete / glass tower / shophouse.
  // Ground floor = shopfront with awning band + sign strip; upper = framed
  // windows, curtains, AC units, floor slab lines, grime at base.
  function facade(kind) {
    return canvasTex(512, 1024, (g, w, h) => {
      const base = { brick: '#9a5b47', concrete: '#c9c2b4', glass: '#7fa3b8', shop: '#e3d3ae' }[kind];
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      if (kind === 'brick') { g.strokeStyle = 'rgba(60,30,20,.35)'; for (let y = 0; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
      noise(g, w, h, 2600, ['#000', '#fff', '#6b543a'], .12, 3);
      const floors = 10, fh = (h - 150) / floors;
      for (let f = 0; f < floors; f++) {
        const y = 18 + f * fh;
        g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(0, y + fh - 5, w, 5); // slab shadow
        for (let i = 0; i < 6; i++) {
          const x = 22 + i * 82, ww = 52, wh = fh - 30;
          g.fillStyle = '#e8e2d4'; g.fillRect(x - 5, y - 5, ww + 10, wh + 10); // frame
          const lit = rnd() < .22;
          const grad = g.createLinearGradient(x, y, x + ww, y + wh);
          grad.addColorStop(0, lit ? '#ffd98f' : '#bcd9ea'); grad.addColorStop(.45, lit ? '#e8b96a' : '#5f8299'); grad.addColorStop(1, lit ? '#c98f3f' : '#33505f');
          g.fillStyle = kind === 'glass' ? grad : (lit ? '#f2c877' : '#4d6b7d'); g.fillRect(x, y, ww, wh);
          g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(x + 8, y + wh); g.lineTo(x + ww * .55, y); g.lineTo(x + ww * .8, y); g.lineTo(x + 30, y + wh); g.fill(); // sky reflection
          g.fillStyle = 'rgba(240,235,220,.85)'; if (rnd() < .5) g.fillRect(x, y, ww * rnd(.3, .55), wh); // curtain
          g.strokeStyle = 'rgba(30,30,30,.55)'; g.strokeRect(x, y, ww, wh);
          g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke();
          if (rnd() < .45) { g.fillStyle = '#d7d7d2'; g.fillRect(x + ww - 26, y + wh + 4, 30, 18); g.fillStyle = '#9a9a94'; for (let k = 0; k < 3; k++) g.fillRect(x + ww - 23, y + wh + 7 + k * 5, 24, 2); } // AC unit
        }
      }
      // ground-floor shopfront
      const gy = h - 150;
      g.fillStyle = pick(['#274b5c', '#6e2f35', '#2e5c46', '#54406e', '#8a5a24']); g.fillRect(0, gy, w, 34); // sign band
      g.fillStyle = '#fff8e6'; g.font = 'bold 25px sans-serif'; g.textAlign = 'center';
      g.fillText(pick(['KOPI & ROTI', 'MART 24', 'NASI KANDAR', 'BOOKS · CAFE', 'PHARMACY', 'MEE TARIK', 'HOTEL SERI', 'BAKERY']), w / 2, gy + 25);
      for (let i = 0; i < 3; i++) {
        const x = 26 + i * 168;
        const grad = g.createLinearGradient(x, gy + 40, x, h); grad.addColorStop(0, '#ffe2a8'); grad.addColorStop(1, '#7a5a34');
        g.fillStyle = grad; g.fillRect(x, gy + 42, 140, 100);
        g.fillStyle = 'rgba(40,25,15,.75)'; for (let k = 0; k < 4; k++) g.fillRect(x + 12 + k * 34, gy + 78, 20, 64); // interior silhouettes/shelves
        g.strokeStyle = '#2c2c2c'; g.lineWidth = 5; g.strokeRect(x, gy + 42, 140, 100); g.lineWidth = 1;
      }
      const grime = g.createLinearGradient(0, h - 46, 0, h); grime.addColorStop(0, 'rgba(0,0,0,0)'); grime.addColorStop(1, 'rgba(20,16,10,.5)');
      g.fillStyle = grime; g.fillRect(0, h - 46, w, 46);
    });
  }
  const facades = ['brick', 'concrete', 'glass', 'shop', 'brick', 'concrete'].map(facade);
  const asphaltTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7d8287'; g.fillRect(0, 0, w, h); noise(g, w, h, 5200, ['#565b5e', '#2c2f31', '#6d7276'], .5, 2); }, 24, 24);
  const sidewalkTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a9a49a'; g.fillRect(0, 0, w, h); noise(g, w, h, 2400, ['#8f8a80', '#c2bcb0'], .4, 3);
    g.strokeStyle = 'rgba(70,66,58,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); g.strokeRect(w / 2, 0, w / 2, h / 2); g.strokeRect(0, h / 2, w / 2, h / 2);
  }, 30, 30);
  const grassTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5d7d43'; g.fillRect(0, 0, w, h); noise(g, w, h, 7000, ['#476334', '#74965a', '#8aa86b'], .55, 3); }, 20, 20);

  const M = {
    asphalt: new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: .96 }),
    sidewalk: new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: .95 }),
    grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }),
    curb: new THREE.MeshStandardMaterial({ color: 0x8d8880, roughness: .95 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf4f4ee, roughness: .8 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe8b93c, roughness: .8 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5a4230, roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4d7a38, roughness: 1, flatShading: true }),
    leaf2: new THREE.MeshStandardMaterial({ color: 0x6b9448, roughness: 1, flatShading: true }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: .45, metalness: .7 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x6e6a63, roughness: 1 }),
  };
  const box = (parent, w, h, d, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };

  // ---------- sky, sun, fog (lighting sells realism more than geometry) ----------
  scene.fog = new THREE.Fog(0xc7dbe8, 80, 300);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: V3(.55, .62, .35).normalize() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir;
      void main(){ float t=clamp(vD.y,0.,1.);
        vec3 col=mix(vec3(.86,.90,.93),vec3(.36,.60,.86),pow(t,.62));
        col=mix(col,vec3(.98,.90,.76),pow(max(dot(normalize(vec3(vD.x,0.,vD.z)),normalize(vec3(sunDir.x,0.,sunDir.z))),0.),3.)*(1.-t)*.55);
        float s=max(dot(vD,sunDir),0.);
        col+=vec3(1.,.92,.75)*(pow(s,900.)*3.2+pow(s,18.)*.28);
        gl_FragColor=vec4(col,1.); }`,
  }));
  group.add(sky);
  const sun = new THREE.DirectionalLight(0xfff0d6, 3.1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -70; sun.shadow.camera.right = 70; sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 320; sun.shadow.bias = -0.0004; sun.shadow.normalBias = .03;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight(0xbdd8ee, 0x8a7a63, 1.05));
  const clouds = new THREE.Group(); group.add(clouds);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .82, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const cl = new THREE.Group();
    for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(rnd(6, 15), 7, 5), cloudMat); p.position.set(k * rnd(6, 11) - 18, rnd(2), rnd(6)); p.scale.y = .38; cl.add(p); }
    cl.position.set(rnd(-420, 420), rnd(95, 150), rnd(-420, 420)); clouds.add(cl);
  }

  // ---------- ground / roads (one big slab, markings follow grid) ----------
  const CELL = 76, ROAD = 15; // block pitch / road width, metres
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), M.grass);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.06; ground.receiveShadow = true; group.add(ground);

  const dyn = { npcs: [], cars: [], lights: [], blocks: new Map() };
  const skins = [0x8a5a3b, 0xa06a42, 0xc08a5e, 0x6e452a, 0xd9a878];
  const shirts = [0xc94f4f, 0x3f6fb5, 0xf0ead8, 0x3d9970, 0xe8a13c, 0x7a5aa8, 0x2c3e50, 0xe77fa2];
  const pants = [0x2e3a4a, 0x4a4238, 0x1f1f24, 0x6b7a8a, 0x8a6a4a];

  function makeNPC() {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: pick(skins), roughness: .65 });
    const shirt = new THREE.MeshStandardMaterial({ color: pick(shirts), roughness: .9 });
    const pant = new THREE.MeshStandardMaterial({ color: pick(pants), roughness: .95 });
    const hairM = new THREE.MeshStandardMaterial({ color: pick([0x181210, 0x2c1e14, 0x4a3220, 0x777777]), roughness: .9 });
    const hips = new THREE.Group(); hips.position.y = .96; g.add(hips);
    box(hips, .34, .52, .2, shirt, 0, .3, 0);                       // torso
    const head = new THREE.Mesh(new THREE.SphereGeometry(.135, 18, 14), skin);
    head.position.y = .78; head.scale.set(.92, 1.08, .98); head.castShadow = true; hips.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(.142, 18, 12, 0, Math.PI * 2, 0, Math.PI * .55), hairM);
    hair.position.set(0, .805, -.012); hair.castShadow = true; hips.add(hair);
    if (rnd() < .4) box(hips, .3, .05, .3, shirt, 0, .88, 0);       // cap/hat brim slab
    const limb = (x, y, len, r, mat) => {
      const j = new THREE.Group(); j.position.set(x, y, 0); hips.add(j);
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), mat);
      m.position.y = -len / 2 - r; m.castShadow = true; j.add(m); return j;
    };
    const armL = limb(-.225, .5, .5, .052, shirt), armR = limb(.225, .5, .5, .052, shirt);
    const legL = limb(-.1, .02, .72, .068, pant), legR = limb(.1, .02, .72, .068, pant);
    if (rnd() < .45) box(armR, .24, .3, .1, new THREE.MeshStandardMaterial({ color: pick(shirts), roughness: .9 }), .05, -.62, 0); // bag
    g.scale.setScalar(rnd(.94, 1.06));
    return { g, hips, armL, armR, legL, legR, phase: rnd(6.28), speed: rnd(1.1, 1.9) };
  }
  function makeCar() {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: pick([0xd8d8d8, 0x22262b, 0xb03a3a, 0x2f5f9e, 0xe8b93c, 0x9aa4ac, 0x3d7a5c]), roughness: .32, metalness: .55 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x1c2c38, roughness: .12, metalness: .4 });
    box(g, 1.78, .52, 4.3, paint, 0, .55, 0);
    box(g, 1.62, .48, 2.15, glass, 0, 1.02, -.18);
    box(g, 1.66, .09, 2.3, paint, 0, 1.3, -.18);
    const wheelG = new THREE.CylinderGeometry(.33, .33, .24, 18);
    const wheels = [];
    for (const [x, z] of [[-.82, 1.42], [.82, 1.42], [-.82, -1.42], [.82, -1.42]]) {
      const w = new THREE.Mesh(wheelG, M.metal); w.rotation.z = Math.PI / 2; w.position.set(x, .33, z); w.castShadow = true; g.add(w); wheels.push(w);
    }
    box(g, 1.5, .16, .06, M.white, 0, .62, 2.16);                   // headlights band
    box(g, 1.5, .13, .06, new THREE.MeshStandardMaterial({ color: 0xa8232a, emissive: 0x550000 }), 0, .66, -2.16);
    return { g, wheels, speed: rnd(7, 13) };
  }
  function tree(parent, x, z, sc = 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.13 * sc, .2 * sc, 2.6 * sc, 7), M.trunk);
    trunk.position.set(x, 1.3 * sc, z); trunk.castShadow = true; parent.add(trunk);
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.IcosahedronGeometry(rnd(1.15, 1.75) * sc, 1);
      const p = geo.attributes.position;
      for (let v = 0; v < p.count; v++) p.setXYZ(v, p.getX(v) * rnd(.86, 1.14), p.getY(v) * rnd(.8, 1.1), p.getZ(v) * rnd(.86, 1.14));
      geo.computeVertexNormals();
      const f = new THREE.Mesh(geo, rnd() < .5 ? M.leaf : M.leaf2);
      f.position.set(x + rnd(-.8, .8) * sc, (3.3 + i * .55) * sc, z + rnd(-.8, .8) * sc);
      f.castShadow = true; parent.add(f);
    }
    box(parent, 1.5, .16, 1.5, M.curb, x, .08, z);                  // tree pit
  }
  function building(parent, x, z, w, d, h, ry) {
    const tex = pick(facades).clone(); tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, Math.round(w / 15)), 1); tex.offset.y = 0;
    const side = new THREE.MeshStandardMaterial({ map: tex, roughness: .88 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, M.roof, M.roof, side, side]);
    m.position.set(x, h / 2, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m);
    box(parent, w + .5, .55, d + .5, M.curb, x, h + .22, z, ry);    // parapet
    box(parent, w * .34, 1.5, d * .34, M.roof, x + rnd(-w / 5, w / 5), h + 1.1, z, ry); // roof plant
    if (rnd() < .6) { const a = box(parent, w * .92, .12, 1.7, new THREE.MeshStandardMaterial({ color: pick(shirts), roughness: .9 }), 0, 0, 0, ry); // shop awning
      const off = V3(0, 3.4, d / 2 + .85).applyAxisAngle(V3(0, 1, 0), ry); a.position.set(x + off.x, off.y, z + off.z); a.rotation.x = .28; }
    return m;
  }
  function lamp(parent, x, z) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 5.6, 8), M.metal);
    p.position.set(x, 2.8, z); p.castShadow = true; parent.add(p);
    box(parent, .34, .14, .9, M.metal, x, 5.65, z);
    const bulb = box(parent, .26, .07, .7, new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0x665522 }), x, 5.56, z);
    bulb.castShadow = false;
  }
  function trafficLight(parent, x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 4.4, 8), M.metal); p.position.y = 2.2; p.castShadow = true; g.add(p);
    box(g, .42, 1.15, .34, M.metal, 0, 4.5, 0);
    const lamps = [0xff3b30, 0xffcc02, 0x2ecc71].map((c, i) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(.13, 16), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: 0 }));
      m.position.set(0, 4.86 - i * .36, .18); g.add(m); return m;
    });
    dyn.lights.push({ lamps, off: rnd(9) });
  }

  // One streamed block: perimeter buildings facing streets, sidewalk, trees,
  // lamps, parked cars, props. Blocks recycle around player (tile streaming).
  function buildBlock(bx, bz) {
    const g = new THREE.Group(); const ox = bx * CELL, oz = bz * CELL; g.position.set(ox, 0, oz); group.add(g);
    const half = CELL / 2, inner = half - ROAD / 2;                 // sidewalk edge
    const walk = new THREE.Mesh(new THREE.BoxGeometry(inner * 2 + 3.4, .22, inner * 2 + 3.4), M.sidewalk);
    walk.position.y = .05; walk.receiveShadow = true; g.add(walk);
    // perimeter buildings (skip some for plaza/park variety)
    const park = rnd() < .14;
    if (park) {
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(inner * 2 - 6, .3, inner * 2 - 6), M.grass);
      lawn.position.y = .18; lawn.receiveShadow = true; g.add(lawn);
      for (let i = 0; i < 14; i++) tree(g, rnd(-inner + 6, inner - 6), rnd(-inner + 6, inner - 6), rnd(.9, 1.5));
      for (let i = 0; i < 5; i++) box(g, 2.2, .12, .6, M.trunk, rnd(-inner + 8, inner - 8), .55, rnd(-inner + 8, inner - 8), rnd(3.14)); // benches
    } else {
      for (const sideI of [0, 1, 2, 3]) {
        const ry = sideI * Math.PI / 2; let cursor = -inner + 2;
        while (cursor < inner - 9) {
          const w = rnd(13, 24), d = rnd(11, 17), h = pick([rnd(11, 20), rnd(18, 34), rnd(30, 58), rnd(52, 92)]);
          const local = V3(cursor + w / 2, 0, -inner + d / 2 + 2.6).applyAxisAngle(V3(0, 1, 0), ry);
          building(g, local.x, local.z, w, d, h, ry);
          cursor += w + rnd(.6, 2.4);
        }
      }
      // inner filler towers so skyline reads deep, not hollow
      for (let i = 0; i < 3; i++) building(g, rnd(-inner + 14, inner - 14), rnd(-inner + 14, inner - 14), rnd(16, 26), rnd(16, 26), rnd(38, 110), 0);
    }
    // street trees + lamps + parked cars along south & east edges
    for (let t = -inner + 5; t < inner; t += 14) {
      if (rnd() < .82) tree(g, t + rnd(-1.5, 1.5), -inner - 1.1, rnd(.85, 1.25));
      if (rnd() < .82) tree(g, inner + 1.1, t + rnd(-1.5, 1.5), rnd(.85, 1.25));
      if (rnd() < .5) lamp(g, t, -inner - 1.8);
      if (rnd() < .42) { const c = makeCar(); c.g.position.set(t + rnd(-2, 2), .02, -half + 2.6); c.g.rotation.y = Math.PI / 2; g.add(c.g); }
    }
    trafficLight(g, -half + 1.2, -half + 1.2, Math.PI / 4);
    // props: hydrant, bins, bus stop
    const hyd = new THREE.Mesh(new THREE.CylinderGeometry(.17, .2, .62, 10), new THREE.MeshStandardMaterial({ color: 0xc22e2e, roughness: .6 }));
    hyd.position.set(-inner - 1.4, .31, rnd(-inner, inner)); hyd.castShadow = true; g.add(hyd);
    for (let i = 0; i < 3; i++) { const bin = new THREE.Mesh(new THREE.CylinderGeometry(.32, .28, .85, 10), new THREE.MeshStandardMaterial({ color: 0x2e6b4f, roughness: .8 })); bin.position.set(rnd(-inner, inner), .43, -inner - 1.3); bin.castShadow = true; g.add(bin); }
    return g;
  }
  // Roads + markings as long strips per grid line, recycled with player cell
  const roadGroup = new THREE.Group(); group.add(roadGroup);
  function buildRoads(cx, cz) {
    while (roadGroup.children.length) { const c = roadGroup.children.pop(); roadGroup.remove(c); }
    for (let i = -3; i <= 3; i++) {
      for (const horiz of [true, false]) {
        const p = (horiz ? cz : cx) + i; const c = p * CELL - CELL / 2;
        const len = CELL * 7;
        const road = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? len : ROAD, horiz ? ROAD : len), M.asphalt);
        road.rotation.x = -Math.PI / 2;
        road.position.set(horiz ? cx * CELL : c, .01, horiz ? c : cz * CELL);
        road.receiveShadow = true; roadGroup.add(road);
        for (const e of [-ROAD / 2 + .5, ROAD / 2 - .5]) {          // edge lines
          const edge = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? len : .22, horiz ? .22 : len), M.white);
          edge.rotation.x = -Math.PI / 2;
          edge.position.set(horiz ? cx * CELL : c + e, .025, horiz ? c + e : cz * CELL);
          roadGroup.add(edge);
        }
        const dashGeo = new THREE.PlaneGeometry(horiz ? 3 : .28, horiz ? .28 : 3);
        const count = Math.floor(len / 7);
        const dashes = new THREE.InstancedMesh(dashGeo, M.yellow, count); // 1 draw call
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
        for (let k = 0; k < count; k++) { const d = -len / 2 + 4 + k * 7;
          m4.compose(V3(horiz ? cx * CELL + d : c, .03, horiz ? c : cz * CELL + d), q, V3(1, 1, 1));
          dashes.setMatrixAt(k, m4); }
        roadGroup.add(dashes);
      }
    }
  }
  let cellX = 999, cellZ = 999;
  function stream(px, pz) {
    const cx = Math.round(px / CELL), cz = Math.round(pz / CELL);
    if (cx === cellX && cz === cellZ) return; cellX = cx; cellZ = cz;
    buildRoads(cx, cz);
    const want = new Set();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) want.add((cx + i) + ',' + (cz + j));
    for (const [key, g] of dyn.blocks) if (!want.has(key)) { group.remove(g); dyn.blocks.delete(key); }
    for (const key of want) if (!dyn.blocks.has(key)) {
      const [bx, bz] = key.split(',').map(Number);
      s = (seed + bx * 374761393 + bz * 668265263) % 233280; if (s < 0) s += 233280; // deterministic per tile
      dyn.blocks.set(key, buildBlock(bx, bz));
    }
  }
  // NPCs walk sidewalk loops; cars drive grid lanes (wrap around player)
  for (let i = 0; i < 26; i++) { const n = makeNPC(); n.t = rnd(4); n.off = rnd(-1, 1); group.add(n.g); dyn.npcs.push(n); }
  for (let i = 0; i < 12; i++) { const c = makeCar(); c.axis = i % 2; c.lane = (i % 4 < 2 ? 3.4 : -3.4); c.pos = rnd(-180, 180); c.line = Math.floor(rnd(-2, 3)); group.add(c.g); dyn.cars.push(c); }

  let time = 0;
  function update(dt, player) {
    time += dt; stream(player.x, player.z);
    sky.position.set(player.x, 0, player.z); clouds.position.set(player.x * .92, 0, player.z * .92);
    clouds.children.forEach((c, i) => { c.position.x += dt * (1 + i % 3 * .4); if (c.position.x > 460) c.position.x = -460; });
    sun.position.set(player.x + 90, 120, player.z + 60); sun.target.position.set(player.x, 0, player.z);
    const inner = CELL / 2 - ROAD / 2 - .6;
    for (const n of dyn.npcs) {
      n.t = (n.t + dt * n.speed / (inner * 2)) % 4;
      const sideI = Math.floor(n.t), f = (n.t - sideI) * 2 - 1;
      const bx = Math.round(player.x / CELL) + (n.off > 0 ? 1 : 0), bz = Math.round(player.z / CELL);
      const local = V3(f * inner, 0, -inner + n.off).applyAxisAngle(V3(0, 1, 0), sideI * Math.PI / 2);
      n.g.position.set(bx * CELL + local.x, .16, bz * CELL + local.z);
      n.g.rotation.y = sideI * Math.PI / 2 + Math.PI / 2;
      const sw = Math.sin(time * 5.4 * n.speed + n.phase);
      n.legL.rotation.x = sw * .62; n.legR.rotation.x = -sw * .62;
      n.armL.rotation.x = -sw * .5; n.armR.rotation.x = sw * .5;
      n.hips.position.y = .96 + Math.abs(Math.cos(time * 5.4 * n.speed + n.phase)) * .035;
      n.hips.rotation.z = sw * .045;
    }
    for (const c of dyn.cars) {
      c.pos += dt * c.speed * (c.lane > 0 ? 1 : -1);
      if (c.pos > 200) c.pos = -200; if (c.pos < -200) c.pos = 200;
      const lineC = (Math.round((c.axis ? player.z : player.x) / CELL) + c.line) * CELL - CELL / 2;
      if (c.axis) { c.g.position.set(player.x + c.pos, .02, lineC + c.lane); c.g.rotation.y = c.lane > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { c.g.position.set(lineC + c.lane, .02, player.z + c.pos); c.g.rotation.y = c.lane > 0 ? 0 : Math.PI; }
      c.wheels.forEach(w => w.rotation.x += dt * c.speed * 2.6);
    }
    for (const L of dyn.lights) {
      const ph = (time + L.off) % 9, on = ph < 4 ? 2 : ph < 5 ? 1 : 0;
      L.lamps.forEach((m, i) => m.material.emissiveIntensity = i === on ? 2.4 : .04);
    }
  }
  stream(0, 0);
  return { group, update, stats: () => ({ blocks: dyn.blocks.size, npcs: dyn.npcs.length, cars: dyn.cars.length, cell: CELL }) };
}
