// Real KL street city — Bike-NYC technique, clean-room own code.
// Data: assets/kl-osm.json (© OpenStreetMap contributors, ODbL): 815 real
// building footprints+heights, 2,572 road polylines around KLCC/Bukit
// Bintang. Buildings/roads are baked into 250 m tiles, streamed within
// ~500 m of the rider, merged per tile (few draw calls), and procedurally
// dressed: framed windows/curtains/AC, lit shopfronts+signs+awnings at eye
// level, parapets, roof plant. Cars drive real road polylines and stop at
// cycling traffic lights; NPCs walk road edges. No BikeNYC code/assets.
export function createKLOsmCity(THREE, { scene, data, seed = 26 } = {}) {
  const group = new THREE.Group(); group.name = 'kl-osm-city'; scene.add(group);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let s = seed * 9301 + 49297;
  const rnd = (a = 1, b) => { s = (s * 9301 + 49297) % 233280; const r = s / 233280; return b === undefined ? r * a : a + r * (b - a); };
  const pick = arr => arr[Math.floor(rnd(arr.length)) % arr.length];
  const hash = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };

  // ---------- procedural textures ----------
  function canvasTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const noise = (g, w, h, n, cols, aMax = .14, sz = 2) => {
    for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); g.globalAlpha = rnd(aMax); g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1); }
    g.globalAlpha = 1;
  };
  // One-floor facade tile (4 windows), repeated by metres: u = len/12, v = h/3.2
  function floorTex(kind) {
    return canvasTex(512, 256, (g, w, h) => {
      const base = { brick: '#9a5b47', concrete: '#c9c2b4', glass: '#7fa3b8', shop: '#e3d3ae', white: '#e8e4da' }[kind];
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      if (kind === 'brick') { g.strokeStyle = 'rgba(60,30,20,.35)'; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
      noise(g, w, h, 1500, ['#000', '#fff', '#6b543a'], .11, 3);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, h - 10, w, 10);       // slab shadow
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, w, 4);
      for (let i = 0; i < 4; i++) {
        const x = 26 + i * 128, ww = 76, y = 34, wh = 168;
        g.fillStyle = '#efe9da'; g.fillRect(x - 6, y - 6, ww + 12, wh + 12); // frame
        const lit = rnd() < .2;
        const grad = g.createLinearGradient(x, y, x + ww, y + wh);
        grad.addColorStop(0, lit ? '#ffd98f' : '#c4e0ef'); grad.addColorStop(.45, lit ? '#e8b96a' : '#64879e'); grad.addColorStop(1, lit ? '#c98f3f' : '#334f61');
        g.fillStyle = grad; g.fillRect(x, y, ww, wh);
        g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(x + 10, y + wh); g.lineTo(x + ww * .55, y); g.lineTo(x + ww * .82, y); g.lineTo(x + 34, y + wh); g.fill();
        if (kind !== 'glass' && rnd() < .5) { g.fillStyle = 'rgba(242,236,220,.88)'; g.fillRect(x, y, ww * rnd(.3, .55), wh); } // curtain
        g.strokeStyle = 'rgba(28,28,28,.6)'; g.lineWidth = 2; g.strokeRect(x, y, ww, wh);
        g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke(); g.lineWidth = 1;
        if (kind !== 'glass' && rnd() < .5) { g.fillStyle = '#d9d9d4'; g.fillRect(x + ww - 30, y + wh + 8, 36, 22); g.fillStyle = '#98988f'; for (let k = 0; k < 3; k++) g.fillRect(x + ww - 26, y + wh + 12 + k * 6, 28, 3); } // AC
      }
    });
  }
  const shopTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = pick(['#274b5c', '#6e2f35', '#2e5c46', '#54406e', '#8a5a24']); g.fillRect(0, 0, w, 52);
    g.fillStyle = '#fff8e6'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center';
    g.fillText(pick(['KOPI & ROTI', 'MART 24', 'NASI KANDAR', 'BOOKS · CAFE', 'PHARMACY', 'MEE TARIK', 'BAKERY', 'HOTEL SERI']), w / 2, 38);
    for (let i = 0; i < 3; i++) {
      const x = 24 + i * 168, grad = g.createLinearGradient(x, 62, x, h);
      grad.addColorStop(0, '#ffe6ae'); grad.addColorStop(1, '#7a5a34');
      g.fillStyle = grad; g.fillRect(x, 62, 142, h - 62);
      g.fillStyle = 'rgba(40,25,15,.78)'; for (let k = 0; k < 4; k++) g.fillRect(x + 14 + k * 34, 128, 20, h - 128);
      g.strokeStyle = '#2c2c2c'; g.lineWidth = 6; g.strokeRect(x, 62, 142, h - 62); g.lineWidth = 1;
    }
  });
  const asphaltTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5f6468'; g.fillRect(0, 0, w, h); noise(g, w, h, 5200, ['#565b5e', '#2c2f31', '#6d7276'], .5, 2); }, 1, 1);
  const groundTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9aa08e'; g.fillRect(0, 0, w, h); noise(g, w, h, 4200, ['#7d8a6c', '#b3b8a4', '#8f8a80'], .45, 3);
    g.strokeStyle = 'rgba(90,88,78,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2);
  }, 160, 160);

  const facadeMats = ['brick', 'concrete', 'glass', 'shop', 'white', 'concrete'].map(k =>
    new THREE.MeshStandardMaterial({ map: floorTex(k), roughness: .88 }));
  const M = {
    shop: new THREE.MeshStandardMaterial({ map: shopTex, roughness: .8 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x6e6a63, roughness: 1 }),
    curb: new THREE.MeshStandardMaterial({ color: 0x8d8880, roughness: .95 }),
    asphalt: new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: .96 }),
    path: new THREE.MeshStandardMaterial({ color: 0xb8b2a4, roughness: .95 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf4f4ee, roughness: .8 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe8b93c, roughness: .8 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5a4230, roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4d7a38, roughness: 1, flatShading: true }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: .45, metalness: .7 }),
  };

  // ---------- sky / sun / fog ----------
  scene.fog = new THREE.Fog(0xc7dbe8, 90, 620);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 14), new THREE.ShaderMaterial({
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
  Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 1, far: 380 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = .03;
  group.add(sun, sun.target);
  group.add(new THREE.HemisphereLight(0xbdd8ee, 0x8a7a63, 1.05));
  const clouds = new THREE.Group(); group.add(clouds);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .82, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const cl = new THREE.Group();
    for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(rnd(7, 17), 7, 5), cloudMat); p.position.set(k * rnd(7, 12) - 20, rnd(2), rnd(7)); p.scale.y = .38; cl.add(p); }
    cl.position.set(rnd(-520, 520), rnd(120, 190), rnd(-520, 520)); clouds.add(cl);
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.08; ground.receiveShadow = true; group.add(ground);

  // ---------- merged-geometry bucket ----------
  function bucket() { return { pos: [], nor: [], uv: [], idx: [], n: 0 }; }
  function quad(b, a, c, d, e, nrm, u0, v0, u1, v1) { // a-b-c-d CCW seen from normal side
    b.pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z, e.x, e.y, e.z);
    for (let i = 0; i < 4; i++) b.nor.push(nrm.x, nrm.y, nrm.z);
    b.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    b.idx.push(b.n, b.n + 1, b.n + 2, b.n, b.n + 2, b.n + 3); b.n += 4;
  }
  function bucketMesh(b, mat, shadow = true) {
    if (!b.n) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setIndex(b.idx);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = true; return m;
  }

  // ---------- data prep: tiles ----------
  const TILE = 250, RADIUS = 520;
  const buildings = data.buildings || [], roads = data.roads || [];
  const centroid = pts => { let x = 0, z = 0; pts.forEach(p => { x += p[0]; z += p[1]; }); return [x / pts.length, z / pts.length]; };
  const tileOf = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
  const bTiles = new Map(), rTiles = new Map();
  buildings.forEach((b, i) => { const [x, z] = centroid(b[0]); const k = tileOf(x, z); (bTiles.get(k) || bTiles.set(k, []).get(k)).push(i); });
  const roadWidth = t => ({ secondary: 13, tertiary: 10, residential: 8, unclassified: 8, service: 5.5, motorway_link: 8, secondary_link: 8, tertiary_link: 7, pedestrian: 6, cycleway: 3, footway: 2.6, path: 2.2, steps: 2.4, corridor: 2.4, track: 3 }[t] || 6);
  const drivable = t => ['secondary', 'tertiary', 'residential', 'unclassified', 'service'].includes(t);
  roads.forEach((r, i) => {
    const seen = new Set();
    r[0].forEach(p => { const k = tileOf(p[0], p[1]); if (!seen.has(k)) { seen.add(k); (rTiles.get(k) || rTiles.set(k, []).get(k)).push(i); } });
  });

  function buildTile(key) {
    const g = new THREE.Group(); g.name = 'tile-' + key;
    const facadeB = facadeMats.map(bucket), shopB = bucket(), roofB = bucket(), curbB = bucket();
    const roadB = bucket(), pathB = bucket(), lineB = bucket(), dashB = bucket();
    const treePts = [], lampPts = [];
    // roads first (ribbons)
    for (const ri of rTiles.get(key) || []) {
      const [pts, type] = roads[ri], w = roadWidth(type) / 2, isPath = !drivable(type);
      const b = isPath ? pathB : roadB;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
        const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < .5) continue;
        const nx = -dz / len, nz = dx / len, y = isPath ? .04 : .02;
        quad(b, V3(x1 + nx * w, y, z1 + nz * w), V3(x2 + nx * w, y, z2 + nz * w),
          V3(x2 - nx * w, y, z2 - nz * w), V3(x1 - nx * w, y, z1 - nz * w),
          V3(0, 1, 0), 0, 0, len / 9, (w * 2) / 9);
        if (!isPath && w >= 4) { // edge lines + centre dashes
          for (const e of [-1, 1]) quad(lineB,
            V3(x1 + nx * (w - .5) * e, .045, z1 + nz * (w - .5) * e), V3(x2 + nx * (w - .5) * e, .045, z2 + nz * (w - .5) * e),
            V3(x2 + nx * (w - .72) * e, .045, z2 + nz * (w - .72) * e), V3(x1 + nx * (w - .72) * e, .045, z1 + nz * (w - .72) * e),
            V3(0, 1, 0), 0, 0, 1, 1);
          const steps = Math.floor(len / 7);
          for (let k = 0; k < steps; k++) {
            const t0 = (k * 7 + 1) / len, t1 = Math.min(1, (k * 7 + 4) / len);
            quad(dashB, V3(x1 + dx * t0 + nx * .16, .05, z1 + dz * t0 + nz * .16),
              V3(x1 + dx * t1 + nx * .16, .05, z1 + dz * t1 + nz * .16),
              V3(x1 + dx * t1 - nx * .16, .05, z1 + dz * t1 - nz * .16),
              V3(x1 + dx * t0 - nx * .16, .05, z1 + dz * t0 - nz * .16), V3(0, 1, 0), 0, 0, 1, 1);
          }
        }
        // street trees + lamps at real-ish road edges, deterministic
        const every = 30;
        for (let d = hash(x1, z1) * every; d < len; d += every) {
          const t = d / len, px = x1 + dx * t, pz = z1 + dz * t;
          if (tileOf(px, pz) !== key) continue;
          if (hash(px, pz) < .78) treePts.push([px + nx * (w + 2.4), pz + nz * (w + 2.4)]);
          if (!isPath && hash(pz, px) < .4) lampPts.push([px - nx * (w + 1.1), pz - nz * (w + 1.1)]);
        }
      }
    }
    // buildings: real footprint walls + roof + parapet + shopfront band
    for (const bi of bTiles.get(key) || []) {
      let [pts, h] = buildings[bi]; h = Math.max(6, Math.min(230, h || 15));
      if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts = pts.slice(0, -1);
      if (pts.length < 3) continue;
      let area = 0; for (let i = 0; i < pts.length; i++) { const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length]; area += x1 * z2 - x2 * z1; }
      if (area > 0) pts = [...pts].reverse(); // ensure outward normals below
      const [cx, cz] = centroid(pts);
      const matI = Math.floor(hash(cx, cz) * facadeMats.length) % facadeMats.length;
      const fb = facadeB[h > 70 ? 2 : matI]; // tall = glass
      for (let i = 0; i < pts.length; i++) {
        const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
        const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < .4) continue;
        const nrm = V3(-dz / len, 0, dx / len);
        quad(fb, V3(x1, 0, z1), V3(x2, 0, z2), V3(x2, h, z2), V3(x1, h, z1), nrm, 0, 0, len / 12, h / 3.2);
        quad(curbB, V3(x1, h, z1), V3(x2, h, z2), V3(x2, h + .55, z2), V3(x1, h + .55, z1), nrm, 0, 0, 1, 1); // parapet
        if (h <= 65 && len >= 9 && len <= 42) { // eye-level shopfront + awning, slightly proud of wall
          const ox = nrm.x * .07, oz = nrm.z * .07, sh = Math.min(4.4, h * .8);
          quad(shopB, V3(x1 + ox, 0, z1 + oz), V3(x2 + ox, 0, z2 + oz), V3(x2 + ox, sh, z2 + oz), V3(x1 + ox, sh, z1 + oz), nrm, 0, 0, len / 15, 1);
          const ax = nrm.x * 1.7, az = nrm.z * 1.7;
          quad(curbB, V3(x1 + ox, sh + .15, z1 + oz), V3(x2 + ox, sh + .15, z2 + oz),
            V3(x2 + ax, sh - .35, z2 + az), V3(x1 + ax, sh - .35, z1 + az), V3(0, 1, 0), 0, 0, 1, 1); // awning slab
        }
      }
      try { // roof via ShapeUtils triangulation of the real footprint
        const contour = pts.map(p => new THREE.Vector2(p[0], p[1]));
        const faces = THREE.ShapeUtils.triangulateShape(contour, []);
        for (const f of faces) {
          const base = roofB.n;
          for (const vi of f) { roofB.pos.push(pts[vi][0], h, pts[vi][1]); roofB.nor.push(0, 1, 0); roofB.uv.push(pts[vi][0] / 18, pts[vi][1] / 18); }
          roofB.idx.push(base, base + 2, base + 1); roofB.n += 3;
        }
      } catch (e) { /* degenerate footprint: walls still stand */ }
    }
    facadeB.forEach((b, i) => { const m = bucketMesh(b, facadeMats[i]); if (m) g.add(m); });
    [[shopB, M.shop], [roofB, M.roof], [curbB, M.curb], [roadB, M.asphalt], [pathB, M.path], [lineB, M.white], [dashB, M.yellow]]
      .forEach(([b, mat]) => { const m = bucketMesh(b, mat, mat === M.shop); if (m) { m.castShadow = mat === M.shop; g.add(m); } });
    // instanced trees + lamps
    if (treePts.length) {
      const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13, .2, 2.6, 7), M.trunk, treePts.length);
      const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.3, 1), M.leaf, treePts.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      treePts.forEach(([x, z], i) => {
        const sc = .62 + hash(x, z) * .42;
        m4.compose(V3(x, 1.3 * sc, z), q, V3(sc, sc, sc)); trunk.setMatrixAt(i, m4);
        e.set(0, hash(z, x) * 3.14, 0); q.setFromEuler(e);
        m4.compose(V3(x, 3.7 * sc, z), q, V3(sc, sc * .92, sc)); canopy.setMatrixAt(i, m4); q.identity();
      });
      trunk.castShadow = canopy.castShadow = true; g.add(trunk, canopy);
    }
    if (lampPts.length) {
      const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .08, 5.6, 8), M.metal, lampPts.length);
      const head = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, .13, .85),
        new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0x665522 }), lampPts.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      lampPts.forEach(([x, z], i) => {
        m4.compose(V3(x, 2.8, z), q, V3(1, 1, 1)); pole.setMatrixAt(i, m4);
        m4.compose(V3(x, 5.65, z), q, V3(1, 1, 1)); head.setMatrixAt(i, m4);
      });
      pole.castShadow = true; g.add(pole, head);
    }
    return g;
  }
  const tiles = new Map();
  let lastTileKey = '';
  function stream(px, pz) {
    const key = tileOf(px, pz);
    if (key === lastTileKey) return; lastTileKey = key;
    const want = new Set();
    for (const k of new Set([...bTiles.keys(), ...rTiles.keys()])) {
      const [tx, tz] = k.split(',').map(Number);
      const cx = tx * TILE + TILE / 2, cz = tz * TILE + TILE / 2;
      if (Math.hypot(cx - px, cz - pz) < RADIUS + TILE * .7) want.add(k);
    }
    for (const [k, g] of tiles) if (!want.has(k)) {
      g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      group.remove(g); tiles.delete(k);
    }
    for (const k of want) if (!tiles.has(k)) { const g = buildTile(k); tiles.set(k, g); group.add(g); }
  }

  // ---------- traffic lights at real intersections ----------
  const nodeCount = new Map();
  roads.forEach(r => { if (!drivable(r[1])) return; r[0].forEach(p => {
    const k = Math.round(p[0] / 6) + ',' + Math.round(p[1] / 6);
    const e = nodeCount.get(k) || { x: p[0], z: p[1], n: 0 }; e.n++; nodeCount.set(k, e);
  }); });
  const lights = [];
  const box = (parent, w, h, d, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; parent.add(m); return m;
  };
  [...nodeCount.values()].filter(e => e.n >= 5 && Math.hypot(e.x, e.z) < 650)
    .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 36)
    .forEach((e, i) => {
      const g = new THREE.Group(); g.position.set(e.x + 7, 0, e.z + 7); g.rotation.y = i * .8; group.add(g);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 4.4, 8), M.metal); p.position.y = 2.2; p.castShadow = true; g.add(p);
      box(g, .42, 1.15, .34, M.metal, 0, 4.5, 0);
      const lamps = [0xff3b30, 0xffcc02, 0x2ecc71].map((c, j) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(.13, 16),
          new THREE.MeshStandardMaterial({ color: 0x222222, emissive: c, emissiveIntensity: 0 }));
        m.position.set(0, 4.86 - j * .36, .18); g.add(m); return m;
      });
      lights.push({ x: e.x, z: e.z, lamps, off: (i % 4) * 2.25 });
    });

  // ---------- NPC pedestrians + cars on real roads ----------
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
    box(hips, .34, .52, .2, shirt, 0, .3, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.135, 18, 14), skin);
    head.position.y = .78; head.scale.set(.92, 1.08, .98); head.castShadow = true; hips.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(.142, 18, 12, 0, Math.PI * 2, 0, Math.PI * .55), hairM);
    hair.position.set(0, .805, -.012); hair.castShadow = true; hips.add(hair);
    const limb = (x, y, len, r, mat) => {
      const j = new THREE.Group(); j.position.set(x, y, 0); hips.add(j);
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), mat);
      m.position.y = -len / 2 - r; m.castShadow = true; j.add(m); return j;
    };
    const armL = limb(-.225, .5, .5, .052, shirt), armR = limb(.225, .5, .5, .052, shirt);
    const legL = limb(-.1, .02, .72, .068, pant), legR = limb(.1, .02, .72, .068, pant);
    if (rnd() < .45) box(armR, .24, .3, .1, new THREE.MeshStandardMaterial({ color: pick(shirts), roughness: .9 }), .05, -.62, 0);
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
    const wheelG = new THREE.CylinderGeometry(.33, .33, .24, 18), wheels = [];
    for (const [x, z] of [[-.82, 1.42], [.82, 1.42], [-.82, -1.42], [.82, -1.42]]) {
      const w = new THREE.Mesh(wheelG, M.metal); w.rotation.z = Math.PI / 2; w.position.set(x, .33, z); w.castShadow = true; g.add(w); wheels.push(w);
    }
    box(g, 1.5, .16, .06, M.white, 0, .62, 2.16);
    box(g, 1.5, .13, .06, new THREE.MeshStandardMaterial({ color: 0xa8232a, emissive: 0x550000 }), 0, .66, -2.16);
    return { g, wheels };
  }
  // long drivable polylines = car/NPC routes
  const routes = roads.filter(r => drivable(r[1]) && r[0].length >= 4)
    .map(r => { let len = 0; for (let i = 0; i + 1 < r[0].length; i++) len += Math.hypot(r[0][i + 1][0] - r[0][i][0], r[0][i + 1][1] - r[0][i][1]); return { pts: r[0], len, name: r[2] || '' }; })
    .filter(r => r.len > 120).sort((a, b) => Math.min(...a.pts.map(p=>Math.hypot(p[0]-27,p[1]-9))) - Math.min(...b.pts.map(p=>Math.hypot(p[0]-27,p[1]-9)))).slice(0, 60);
  function routePoint(route, d) { // d metres along polyline -> pos + heading
    d = ((d % route.len) + route.len) % route.len;
    for (let i = 0; i + 1 < route.pts.length; i++) {
      const [x1, z1] = route.pts[i], [x2, z2] = route.pts[i + 1];
      const seg = Math.hypot(x2 - x1, z2 - z1);
      if (d <= seg) { const t = seg ? d / seg : 0; return { x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, dx: (x2 - x1) / (seg || 1), dz: (z2 - z1) / (seg || 1) }; }
      d -= seg;
    }
    const p = route.pts[route.pts.length - 1]; return { x: p[0], z: p[1], dx: 0, dz: 1 };
  }
  function routeDNear(route, x, z) { let best = 0, bd = 1e18, acc = 0;
    for (let i = 0; i + 1 < route.pts.length; i++) { const [x1, z1] = route.pts[i], [x2, z2] = route.pts[i + 1];
      const seg = Math.hypot(x2 - x1, z2 - z1);
      for (let t = 0; t <= 1; t += .1) { const d = (x1 + (x2 - x1) * t - x) ** 2 + (z1 + (z2 - z1) * t - z) ** 2;
        if (d < bd) { bd = d; best = acc + seg * t; } }
      acc += seg; }
    return best; }
  const npcs = [], cars = [];
  for (let i = 0; i < 34 && routes.length; i++) {
    const n = makeNPC(); n.route = routes[i % routes.length]; n.d = routeDNear(n.route, 27, 9) + (i - 8) * 14;
    n.side = i % 2 ? 1 : -1; n.dir = i % 3 ? 1 : -1; group.add(n.g); npcs.push(n);
  }
  for (let i = 0; i < 16 && routes.length; i++) {
    const c = makeCar(); c.route = routes[(i * 3) % routes.length]; c.d = routeDNear(c.route, 27, 9) + 25 + i * 34;
    c.speed = rnd(6, 11); c.v = c.speed; group.add(c.g); cars.push(c);
  }
  const parked = [];
  for (let i = 0; i < 22 && routes.length; i++) {
    const c = makeCar(), r = routes[(i * 5 + 2) % routes.length], p = routePoint(r, routeDNear(r, 27, 9) + 18 + i * 22);
    c.g.position.set(p.x - p.dz * 4.6, .02, p.z + p.dx * 4.6);
    c.g.rotation.y = Math.atan2(p.dx, p.dz); group.add(c.g); parked.push(c);
  }

  function nearestStreet(x, z) {
    let best = '', bd = 1e9;
    for (const r of roads) { if (!r[2] || !drivable(r[1])) continue;
      for (const p of r[0]) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = r[2]; } } }
    return best || 'Kuala Lumpur';
  }
  let time = 0;
  function update(dt, player) {
    time += dt; stream(player.x, player.z);
    sky.position.set(player.x, 0, player.z); clouds.position.set(player.x * .92, 0, player.z * .92);
    clouds.children.forEach((c, i) => { c.position.x += dt * (1 + i % 3 * .4); if (c.position.x > 560) c.position.x = -560; });
    sun.position.set(player.x + 110, 140, player.z + 70); sun.target.position.set(player.x, 0, player.z);
    for (const L of lights) {
      const ph = (time + L.off) % 9, on = ph < 4 ? 2 : ph < 5 ? 1 : 0; L.state = on;
      L.lamps.forEach((m, i) => m.material.emissiveIntensity = i === on ? 2.4 : .04);
    }
    for (const n of npcs) {
      n.d += dt * n.speed * n.dir;
      const p = routePoint(n.route, n.d);
      n.g.position.set(p.x - p.dz * 5.6 * n.side, .06, p.z + p.dx * 5.6 * n.side);
      n.g.rotation.y = Math.atan2(p.dx * n.dir, p.dz * n.dir);
      const sw = Math.sin(time * 5.4 * n.speed + n.phase);
      n.legL.rotation.x = sw * .62; n.legR.rotation.x = -sw * .62;
      n.armL.rotation.x = -sw * .5; n.armR.rotation.x = sw * .5;
      n.hips.position.y = .96 + Math.abs(Math.cos(time * 5.4 * n.speed + n.phase)) * .035;
    }
    for (const c of cars) {
      const p = routePoint(c.route, c.d);
      let target = c.speed;
      for (const L of lights) { // stop for red lights just ahead
        const ahead = (L.x - p.x) * p.dx + (L.z - p.z) * p.dz;
        const side = Math.abs((L.x - p.x) * -p.dz + (L.z - p.z) * p.dx);
        if (ahead > 4 && ahead < 26 && side < 14 && L.state === 0) target = 0;
      }
      c.v += Math.max(-dt * 9, Math.min(dt * 4.5, target - c.v));
      c.d += dt * c.v;
      const q = routePoint(c.route, c.d);
      c.g.position.set(q.x - q.dz * 3.1, .02, q.z + q.dx * 3.1); // left-hand traffic lane
      c.g.rotation.y = Math.atan2(q.dx, q.dz);
      c.wheels.forEach(w => w.rotation.x += dt * c.v * 2.6);
    }
  }
  stream(0, 0);
  return {
    group, update, nearestStreet, roads, buildings,
    spawn: { x: 27, z: 9, heading: 0.9, street: 'Jalan Sultan Ismail' },
    stats: () => ({ tiles: tiles.size, buildings: buildings.length, roads: roads.length, npcs: npcs.length, cars: cars.length, lights: lights.length }),
  };
}
