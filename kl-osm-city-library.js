// Real KL street city — Bike-NYC technique, clean-room own code.
// Data: assets/kl-osm.json (© OpenStreetMap contributors, ODbL): 815 real
// building footprints+heights, 2,572 road polylines around KLCC/Bukit
// Bintang. Buildings/roads are baked into 250 m tiles, streamed within
// ~500 m of the rider, merged per tile (few draw calls), and procedurally
// dressed: framed windows/curtains/AC, lit shopfronts+signs+awnings at eye
// level, parapets, roof plant. Cars drive real road polylines and stop at
// cycling traffic lights; NPCs walk road edges. No BikeNYC code/assets.
import { createFacadeKit } from './kl-swarm-facades.js';
import { createKLSwarmProps } from './kl-swarm-props.js';
import { createKLRoadKit } from './kl-swarm-roads.js';
import { createLandmarks } from './kl-swarm-landmarks.js';
import { createKLTraffic } from './kl-swarm-traffic.js';
import { createKLLighting, klContactShadow } from './kl-swarm-lighting.js';
export function createKLOsmCity(THREE, { scene, data, seed = 26, renderer = null, quality = 'balanced' } = {}) {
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
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; // mandi: texture richness at grazing angles
  }
  const noise = (g, w, h, n, cols, aMax = .14, sz = 2) => {
    for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); g.globalAlpha = rnd(aMax); g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1); }
    g.globalAlpha = 1;
  };
  // One-floor facade tile (4 windows), repeated by metres: u = len/12, v = h/3.2
  function floorTex(kind) {
    return canvasTex(512, 256, (g, w, h) => {
      const base = { brick: '#9a5b47', concrete: '#c9c2b4', glass: '#7fa3b8', shop: '#e3d3ae', white: '#e8e4da', shophouse: '#e6d9bd', charcoal: '#3a3f44' }[kind];
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      if (kind === 'brick') { g.strokeStyle = 'rgba(60,30,20,.35)'; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
      noise(g, w, h, 1500, ['#000', '#fff', '#6b543a'], .11, 3);
      if (kind === 'shophouse') { // peeling paint, dark rain streaks, moss
        for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(70,58,40,.35)'; const sx = rnd(w); g.fillRect(sx, rnd(h * .4), rnd(3, 9), rnd(50, 190)); }
        for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(90,110,60,.3)'; g.beginPath(); g.arc(rnd(w), h - rnd(50), rnd(8, 30), 0, 7); g.fill(); }
        g.fillStyle = 'rgba(120,90,60,.5)'; for (let i = 0; i < 12; i++) g.fillRect(rnd(w), rnd(h), rnd(14, 60), rnd(6, 20));
      }
      if (kind === 'charcoal') { g.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); } // vertical mullions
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
        if (kind === 'shophouse') { g.strokeStyle = 'rgba(60,50,35,.8)'; for (let ly = y + 8; ly < y + wh; ly += 11) { g.beginPath(); g.moveTo(x, ly); g.lineTo(x + ww, ly); g.stroke(); } }
        g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke(); g.lineWidth = 1;
        if (kind !== 'glass' && rnd() < .5) { g.fillStyle = '#d9d9d4'; g.fillRect(x + ww - 30, y + wh + 8, 36, 22); g.fillStyle = '#98988f'; for (let k = 0; k < 3; k++) g.fillRect(x + ww - 26, y + wh + 12 + k * 6, 28, 3); } // AC
        if (kind !== 'glass' && rnd() < .38) { // balcony slab + railing
          g.fillStyle = 'rgba(240,236,226,.95)'; g.fillRect(x - 12, y + wh + 4, ww + 24, 8);
          g.strokeStyle = 'rgba(40,45,50,.75)'; g.lineWidth = 3;
          for (let bx = x - 10; bx < x + ww + 10; bx += 11) { g.beginPath(); g.moveTo(bx, y + wh - 34); g.lineTo(bx, y + wh + 4); g.stroke(); }
          g.beginPath(); g.moveTo(x - 12, y + wh - 34); g.lineTo(x + ww + 12, y + wh - 34); g.stroke(); g.lineWidth = 1;
        }
        if (rnd() < .3) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + ww + 14, 0, 7, h); } // vertical fin highlight
      }
      const ao = g.createLinearGradient(0, h - 46, 0, h); // contact AO at floor base
      ao.addColorStop(0, 'rgba(0,0,0,0)'); ao.addColorStop(1, 'rgba(20,16,10,.34)');
      g.fillStyle = ao; g.fillRect(0, h - 46, w, 46);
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
  const shopNames = [['KOPI & ROTI', '#274b5c'], ['MART 24', '#6e2f35'], ['NASI KANDAR', '#2e5c46'], ['BOOKS · CAFE', '#54406e'],
    ['PHARMACY', '#8a5a24'], ['MEE TARIK', '#7a3b2e'], ['BAKERY', '#33526e'], ['HOTEL SERI', '#4a2e4e'],
    ['PAVILION', '#3a3a3a'], ['LOT 10', '#8c1d40'], ['FAHRENHEIT 88', '#20506e'], ['SUNGEI WANG', '#6e5a1d']];
  function shopTexture(i) {
    return canvasTex(512, 256, (g, w, h) => {
      const [name, col] = shopNames[i % shopNames.length];
      g.fillStyle = col; g.fillRect(0, 0, w, 52);
      g.fillStyle = '#fff8e6'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center';
      g.fillText(name, w / 2, 38);
      for (let k = 0; k < 3; k++) {
        const x = 24 + k * 168, grad = g.createLinearGradient(x, 62, x, h);
        grad.addColorStop(0, '#ffe6ae'); grad.addColorStop(.55, '#c9a05e'); grad.addColorStop(1, '#6e4e2c');
        g.fillStyle = grad; g.fillRect(x, 62, 142, h - 62);
        g.fillStyle = 'rgba(40,25,15,.8)';
        for (let j = 0; j < 4; j++) g.fillRect(x + 14 + j * 34, 128 + (j % 2) * 22, 20, h - 128 - (j % 2) * 22);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x + 8, h); g.lineTo(x + 70, 62); g.lineTo(x + 104, 62); g.lineTo(x + 44, h); g.fill();
        g.strokeStyle = '#2c2c2c'; g.lineWidth = 6; g.strokeRect(x, 62, 142, h - 62); g.lineWidth = 1;
      }
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, h - 16, w, 16);
    });
  }
  const pavingTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b5aea0'; g.fillRect(0, 0, w, h); noise(g, w, h, 3600, ['#9d968a', '#c6c0b2', '#8a8478'], .5, 3);
    g.strokeStyle = 'rgba(90,84,74,.8)'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    g.fillStyle = 'rgba(70,66,60,.5)'; g.fillRect(0, h - 22, w, 22); // kerb grime
  }, 1, 1);
  function billboardTex(title, sub, c1, c2) {
    return canvasTex(512, 320, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, h); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.16)';
      for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(rnd(w), rnd(h), rnd(24, 90), 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.textAlign = 'center';
      g.font = '900 74px sans-serif'; g.fillText(title, w / 2, h / 2 - 6);
      g.font = '700 34px sans-serif'; g.fillText(sub, w / 2, h / 2 + 52);
    });
  }
  function signTex(lines, bg = '#14532d', fg = '#ffffff') {
    return canvasTex(512, 192, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = fg; g.textAlign = 'center';
      lines.forEach((t, i) => { g.font = (i ? '700 40px' : '900 52px') + ' sans-serif'; g.fillText(t, w / 2, 78 + i * 58); });
    });
  }
  const asphaltTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5f6468'; g.fillRect(0, 0, w, h); noise(g, w, h, 5200, ['#565b5e', '#2c2f31', '#6d7276'], .5, 2); }, 1, 1);
  const groundTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9aa08e'; g.fillRect(0, 0, w, h); noise(g, w, h, 4200, ['#7d8a6c', '#b3b8a4', '#8f8a80'], .45, 3);
    g.strokeStyle = 'rgba(90,88,78,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2);
  }, 160, 160);

  const facadeKit = createFacadeKit(THREE, { seed });
  const facadeMats = facadeKit.materials.facades;
  const M = {
    shop: new THREE.MeshStandardMaterial({ map: shopTex, roughness: .8 }),
    shops: facadeKit.materials.shopfronts,
    paving: new THREE.MeshStandardMaterial({ map: pavingTex, roughness: .95 }),
    podium: new THREE.MeshStandardMaterial({ color: 0x4c4a46, roughness: .9 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2c2e30, roughness: .95 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc22e2e, roughness: .6 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9fb4c0, roughness: .25, metalness: .8 }),
    kerbBW: new THREE.MeshStandardMaterial({ map: canvasTex(128, 32, (g, w, h) => {
      g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#22242a'; g.fillRect(w / 2, 0, w / 2, h);
      noise(g, w, h, 300, ['#000', '#888'], .35, 2);
    }), roughness: .9 }),
    busLane: new THREE.MeshStandardMaterial({ color: 0x9e2b25, roughness: .95, transparent: true, opacity: .82 }),
    yellowPaint: new THREE.MeshStandardMaterial({ color: 0xe3b93c, roughness: .9 }),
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

  const roadKit = createKLRoadKit(THREE, { seed });
  M.asphalt = roadKit.materials.asphalt;
  M.paving = roadKit.materials.paving; M.paving.side = THREE.DoubleSide; // winding-safe sidewalks
  M.kerbBW = roadKit.materials.kerbBW; M.kerbBW.side = THREE.DoubleSide;
  M.busLane = roadKit.materials.busLane;
  M.yellowPaint = roadKit.materials.yellowPaintWorn;
  M.white = roadKit.materials.whitePaintWorn;
  M.yellow = roadKit.materials.yellowPaintWorn;
  M.dark = roadKit.materials.patch;
  // ---------- sky / sun / fog / env (swarm lighting lane) ----------
  // HOOK (atmosphere/material richness, clean-room techniques only):
  // `light` owns sky shader (procedural cumulus), fog, sun+hemi+bounce,
  // structured env reflections, LED pulse, shadow-caster LOD and the
  // adaptive perf governor. Future slots: post chain would wrap the
  // renderer in bike-kl.html (no composer yet); water/veg richness would
  // swap env/sky here + prop/tree materials in tiles — API stays this.
  const light = createKLLighting(THREE, { scene, renderer, quality, adaptive: quality !== 'qa' });
  // Warm grade (mandi-sungai clean-room lesson: warm sun + haze + soft
  // shadows carry the look; exposure 1.07 in bike-kl, verified no clip):
  light.sun.color.set(0xffe2b0); light.sun.intensity = 2.9;
  light.hemi.color.set(0xd8e4ee); light.hemi.groundColor.set(0xa08a68); light.hemi.intensity = .68;
  if (scene.fog) scene.fog.color.set(0xe2ddca); // warm horizon haze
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
  const TILE = 250, RADIUS = 460;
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


  // ---------- street props (precomputed once, shared by tiles + collision) ----------
  const props = []; // {x,z,r,kind,rot}
  const propTiles = new Map();
  function addProp(kind, x, z, r, rot = 0) {
    const pr = { kind, x, z, r, rot };
    props.push(pr);
    const k = tileOf(x, z);
    (propTiles.get(k) || propTiles.set(k, []).get(k)).push(pr);
    const elong = { hedge: [1.6, .85], busstop: [1.7, 1.05], bench: [.65, .55], planter: [.6, .7] }[kind];
    if (elong) for (const off of [-elong[0], elong[0]]) { // ghost end circles, not rendered
      const gx = x + Math.sin(rot) * off, gz = z + Math.cos(rot) * off;
      const gp = { kind, x: gx, z: gz, r: elong[1], rot, ghost: true };
      props.push(gp);
      const gk = tileOf(gx, gz);
      (propTiles.get(gk) || propTiles.set(gk, []).get(gk)).push(gp);
    }
    return pr;
  }
  for (const [pts, type] of roads) {
    const w = roadWidth(type) / 2, isPath = !drivable(type);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < .5) continue;
      const nx = -dz / len, nz = dx / len, rot = Math.atan2(dx, dz);
      for (let d = hash(x1, z1) * 30; d < len; d += 30) {
        const t = d / len, px = x1 + dx * t, pz = z1 + dz * t, h1 = hash(px, pz), h2 = hash(pz, px);
        if (h1 < .55) addProp('tree', px + nx * (w + 2.6), pz + nz * (w + 2.6), .42, rot);
        if (!isPath && h2 < .42) addProp('lamp', px - nx * (w + 1.2), pz - nz * (w + 1.2), .22, rot);
        if (!isPath && h1 >= .78 && h1 < .86) addProp('bench', px + nx * (w + 2.2), pz + nz * (w + 2.2), .8, rot);
        if (!isPath && h2 >= .42 && h2 < .5) addProp('bin', px - nx * (w + 1.8), pz - nz * (w + 1.8), .34, rot);
        if (!isPath && h1 >= .86 && h1 < .9) addProp('hydrant', px + nx * (w + 1.5), pz + nz * (w + 1.5), .3, rot);
        if (!isPath && h2 >= .5 && h2 < .56) addProp('planter', px - nx * (w + 2.4), pz - nz * (w + 2.4), .85, rot);
        if (type === 'secondary' && h1 < .55) addProp('flag', px, pz, .18, rot); // divider flags
        if (!isPath && h2 >= .56 && h2 < .585 && len > 40) addProp('busstop', px + nx * (w + 2.8), pz + nz * (w + 2.8), 1.5, rot);
        if (!isPath && h1 >= .9) addProp('manhole', px + nx * (w * .4), pz + nz * (w * .4), 0, rot);
        if (type === 'secondary' && h2 >= .6 && h2 < .72) addProp('feather', px - nx * (w + 3.4), pz - nz * (w + 3.4), .16, rot);
        if (type === 'secondary' && h1 >= .4 && h1 < .62) addProp('hedge', px + nx * (w + 4.4), pz + nz * (w + 4.4), 1.1, rot);
        if (!isPath && h2 >= .72 && h2 < .78) addProp('bollard', px + nx * (w + .7), pz + nz * (w + .7), .2, rot);
        if (!isPath && h1 >= .62 && h1 < .68) addProp('cone', px - nx * (w - .8), pz - nz * (w - .8), .28, rot);
        if (!isPath && h2 >= .78 && h2 < .83) addProp('crate', px + nx * (w + 3.6), pz + nz * (w + 3.6), .55, rot);
        if ((Math.hypot(px - 500, pz + 420) < 260 || Math.hypot(px - 620, pz - 540) < 260) && h1 < .3)
          addProp('palm', px - nx * (w + 3), pz - nz * (w + 3), .4, rot);
      }
    }
  }
  // building colliders (real footprints)
  const bColl = buildings.map(b => {
    let pts = b[0];
    if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts = pts.slice(0, -1);
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    pts.forEach(q => { minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]); minZ = Math.min(minZ, q[1]); maxZ = Math.max(maxZ, q[1]); });
    return { pts, minX, maxX, minZ, maxZ, name: b[2] || '' };
  }).filter(b => b.pts.length >= 3);
  const CELL = 40, grid = new Map();
  const cellKey = (cx, cz) => cx + ',' + cz;
  function gridAdd(kind, idx, minX, minZ, maxX, maxZ) {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++)
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const k = cellKey(cx, cz);
        (grid.get(k) || grid.set(k, []).get(k)).push([kind, idx]);
      }
  }
  bColl.forEach((b, i) => gridAdd('b', i, b.minX - 2, b.minZ - 2, b.maxX + 2, b.maxZ + 2));
  props.forEach((pr, i) => { if (pr.r > 0) gridAdd('p', i, pr.x - pr.r - 2, pr.z - pr.r - 2, pr.x + pr.r + 2, pr.z + pr.r + 2); });
  const dynColliders = []; // filled later: {get:()=>({x,z,rot,hw,hl}|{x,z,r}), kind}
  function pointInPoly(x, z, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }
  // Push a circle (pos {x,z}, radius r) out of every nearby collider.
  // Returns strongest hit {kind,nx,nz,depth} or null. Slide = caller projects velocity.
  function resolveCircle(pos, r, ignore = null, mode = '') { // mode: ''|'static'|'buildings' (P2/P4)
    let hit = null, converged = false;
    for (let iter = 0; iter < 7; iter++) {
      let pushed = false;
      const consider = (nx, nz, depth, kind, ref) => {
        if (depth <= 0) return;
        pos.x += nx * depth; pos.z += nz * depth; pushed = true;
        if (!hit || depth > hit.depth) hit = { kind, nx, nz, depth, ref };
      };
      const cx = Math.floor(pos.x / CELL), cz = Math.floor(pos.z / CELL);
      const seen = new Set();
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) {
        for (const [kind, idx] of grid.get(cellKey(gx, gz)) || []) {
          const id = kind + idx; if (seen.has(id)) continue; seen.add(id);
          if (kind === 'p') {
            if (mode === 'buildings') continue;
            const pr = props[idx];
            const dx = pos.x - pr.x, dz = pos.z - pr.z, d = Math.hypot(dx, dz), min = r + pr.r;
            if (d < min) { const inv = d > 1e-4 ? 1 / d : 0; consider(d > 1e-4 ? dx * inv : 1, d > 1e-4 ? dz * inv : 0, min - d, pr.kind, pr); }
          } else {
            const b = bColl[idx];
            if (pos.x < b.minX - r || pos.x > b.maxX + r || pos.z < b.minZ - r || pos.z > b.maxZ + r) continue;
            // closest point on polygon boundary
            let bd = 1e18, bx = 0, bz = 0, enx = 0, enz = 0;
            for (let i = 0; i < b.pts.length; i++) {
              const [x1, z1] = b.pts[i], [x2, z2] = b.pts[(i + 1) % b.pts.length];
              const ex = x2 - x1, ez = z2 - z1, L2 = ex * ex + ez * ez || 1e-9;
              let t = ((pos.x - x1) * ex + (pos.z - z1) * ez) / L2; t = Math.max(0, Math.min(1, t));
              const qx = x1 + ex * t, qz = z1 + ez * t, d2 = (pos.x - qx) ** 2 + (pos.z - qz) ** 2;
              if (d2 < bd) { bd = d2; bx = qx; bz = qz; const L = Math.sqrt(L2); enx = -ez / L; enz = ex / L; }
            }
            const d = Math.sqrt(bd), inside = pointInPoly(pos.x, pos.z, b.pts);
            if (inside) {
              // P1 candidate-exit: abutting footprints (569 pairs, gap<0.5m)
              // make nearest-wall exit land inside the neighbour at depth r
              // and cycle forever. Try exit through every edge, shortest
              // first; take first landing outside ALL buildings w/ clearance.
              const cands = [];
              for (let i2 = 0; i2 < b.pts.length; i2++) {
                const [x1, z1] = b.pts[i2], [x2, z2] = b.pts[(i2 + 1) % b.pts.length];
                const ex = x2 - x1, ez = z2 - z1, L2 = ex * ex + ez * ez || 1e-9;
                let t = ((pos.x - x1) * ex + (pos.z - z1) * ez) / L2; t = Math.max(0, Math.min(1, t));
                const qx = x1 + ex * t, qz = z1 + ez * t, dd = Math.hypot(qx - pos.x, qz - pos.z);
                if (dd < 1e-4) continue;
                cands.push({ ux: (qx - pos.x) / dd, uz: (qz - pos.z) / dd, push: dd + r });
              }
              cands.sort((a, b2) => a.push - b2.push);
              let chosen = null, fallback = null;
              for (const c of cands) {
                const cx2 = pos.x + c.ux * c.push, cz2 = pos.z + c.uz * c.push;
                let score = 0; // 0 clean, 1 clearance-only, 2 inside another
                for (const o of bColl) {
                  if (cx2 < o.minX - r || cx2 > o.maxX + r || cz2 < o.minZ - r || cz2 > o.maxZ + r) continue;
                  if (pointInPoly(cx2, cz2, o.pts)) { score = 2; break; }
                  let bd2 = 1e18;
                  for (let i2 = 0; i2 < o.pts.length; i2++) {
                    const [x1, z1] = o.pts[i2], [x2, z2] = o.pts[(i2 + 1) % o.pts.length];
                    const ex = x2 - x1, ez = z2 - z1, L2 = ex * ex + ez * ez || 1e-9;
                    let t = ((cx2 - x1) * ex + (cz2 - z1) * ez) / L2; t = Math.max(0, Math.min(1, t));
                    bd2 = Math.min(bd2, (cx2 - (x1 + ex * t)) ** 2 + (cz2 - (z1 + ez * t)) ** 2);
                  }
                  if (Math.sqrt(bd2) < r - .02) score = Math.max(score, 1);
                }
                if (score === 0) { chosen = c; break; }
                if (!fallback || score < fallback.score) fallback = { ...c, score };
              }
              const c = chosen || fallback;
              if (c) consider(c.ux, c.uz, c.push, 'building', b);
              else { // degenerate: nearest-wall fallback
                let nx = bx - pos.x, nz = bz - pos.z;
                if (Math.hypot(nx, nz) < 1e-4) { nx = enx; nz = enz; }
                const inv = 1 / (Math.hypot(nx, nz) || 1);
                consider(nx * inv, nz * inv, d + r, 'building', b);
              }
            } else if (d < r) {
              let nx = pos.x - bx, nz = pos.z - bz;
              const inv = 1 / (Math.hypot(nx, nz) || 1);
              consider(nx * inv, nz * inv, r - d, 'building', b);
            }
          }
        }
      }
      for (const dc of mode ? [] : dynColliders) {
        if (dc === ignore) continue;
        const gp = dc.ref && dc.ref.g && dc.ref.g.position; // P5 pre-reject, no alloc
        if (gp && (Math.abs(pos.x - gp.x) > 9 || Math.abs(pos.z - gp.z) > 9)) continue;
        const c = dc.get(); if (!c) continue;
        if (Math.abs(pos.x - c.x) > 9 || Math.abs(pos.z - c.z) > 9) continue; // perf pre-reject
        if (c.hw !== undefined) { // oriented box (car), rot = rotation.y
          const cos = Math.cos(c.rot), sin = Math.sin(c.rot);
          const lx = (pos.x - c.x) * cos - (pos.z - c.z) * sin;
          const lz = (pos.x - c.x) * sin + (pos.z - c.z) * cos;
          const qx = Math.max(-c.hw, Math.min(c.hw, lx)), qz = Math.max(-c.hl, Math.min(c.hl, lz));
          let dx = lx - qx, dz = lz - qz; const d = Math.hypot(dx, dz);
          if (d < r) {
            if (d < 1e-4) { // centre inside box: exit via smallest penetration axis
              const px = c.hw - Math.abs(lx), pz = c.hl - Math.abs(lz);
              if (px < pz) { dx = Math.sign(lx || 1); dz = 0; consider(dx * Math.cos(c.rot) + dz * Math.sin(c.rot), -dx * Math.sin(c.rot) + dz * Math.cos(c.rot), px + r, dc.kind, dc); }
              else { dx = 0; dz = Math.sign(lz || 1); consider(dx * Math.cos(c.rot) + dz * Math.sin(c.rot), -dx * Math.sin(c.rot) + dz * Math.cos(c.rot), pz + r, dc.kind, dc); }
            } else {
              dx /= d; dz /= d;
              consider(dx * Math.cos(c.rot) + dz * Math.sin(c.rot), -dx * Math.sin(c.rot) + dz * Math.cos(c.rot), r - d, dc.kind, dc);
            }
          }
        } else { // circle (NPC)
          const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), min = r + c.r;
          if (d < min) { if (d > 1e-4) consider(dx / d, dz / d, min - d, dc.kind, dc); else consider(1, 0, min, dc.kind, dc); }
        }
      }
      if (!pushed) { converged = true; break; }
    }
    if (!converged && !mode) resolveCircle(pos, r, ignore, 'buildings'); // P2 building priority
    return hit;
  }
  // Swept move with substeps (no tunneling at Shift speed) + wall slide.
  function moveWithCollision(pos, vx, vz, dt, r, ignore = null) {
    const dist = Math.hypot(vx, vz) * dt;
    const steps = Math.max(1, Math.ceil(dist / .18));
    let hit = null, cvx = vx, cvz = vz;
    for (let i = 0; i < steps; i++) {
      pos.x += cvx * dt / steps; pos.z += cvz * dt / steps;
      const h = resolveCircle(pos, r, ignore);
      if (h) {
        hit = h;
        const into = cvx * h.nx + cvz * h.nz;
        if (into < 0) { cvx -= into * h.nx; cvz -= into * h.nz; } // slide along surface
      }
    }
    return { vx: cvx, vz: cvz, hit };
  }

  function buildTile(key) {
    const g = new THREE.Group(); g.name = 'tile-' + key;
    const facadeB = facadeMats.map(bucket), shopsB = M.shops.map(bucket), roofB = bucket(), curbB = bucket(), paveB = bucket(), podiumB = bucket(), wearB = bucket(), kerbB = bucket(), busB = bucket();
    const columnPts = []; const awningB = facadeKit.materials.awnings.map(bucket);
    const roofPts = [];
    const roadB = bucket(), pathB = bucket(), lineB = bucket(), dashB = bucket();
    const wetB = bucket(), pudB = bucket(), tactB = bucket(); // sparse opt-ins (roads r2)
    const tileProps = propTiles.get(key) || [];
    // roads first (ribbons)
    for (const ri of rTiles.get(key) || []) {
      const [pts, type] = roads[ri], w = roadWidth(type) / 2, isPath = !drivable(type);
      const b = isPath ? pathB : roadB;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
        const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < .5) continue;
        const nx = -dz / len, nz = dx / len, y = isPath ? .04 : .02;
        const uo = hash(x1 * 1.7, z1 * 1.7) * 7, vo = hash(z1 * 2.3, x1 * 2.3) * 5; // per-segment UV offset: breaks asphalt repeat
        quad(b, V3(x1 + nx * w, y, z1 + nz * w), V3(x2 + nx * w, y, z2 + nz * w),
          V3(x2 - nx * w, y, z2 - nz * w), V3(x1 - nx * w, y, z1 - nz * w),
          V3(0, 1, 0), uo, vo, uo + len / 9, vo + (w * 2) / 9);
        if (!isPath && type !== 'service') // sparse post-rain sheen, merged per tile
          roadKit.dressSegment({ wet: wetB, puddle: pudB }, { x1, z1, x2, z2, halfW: w }, { wet: true, puddles: true });
        if (!isPath) { // wide paved sidewalks + kerbs both sides (Bintang Walk feel)
          const sw = type === 'secondary' ? 4.6 : 3.1;
          for (const e of [-1, 1]) {
            quad(paveB, V3(x1 + nx * w * e, .07, z1 + nz * w * e), V3(x2 + nx * w * e, .07, z2 + nz * w * e),
              V3(x2 + nx * (w + sw) * e, .07, z2 + nz * (w + sw) * e), V3(x1 + nx * (w + sw) * e, .07, z1 + nz * (w + sw) * e),
              V3(0, 1, 0), 0, 0, len / 4, sw / 4);
            if (type === 'secondary' && e === 1 && hash(x1, z2) < .6) // tactile guide strip, sparse
              quad(tactB, V3(x1 + nx * (w + .55), .085, z1 + nz * (w + .55)), V3(x2 + nx * (w + .55), .085, z2 + nz * (w + .55)),
                V3(x2 + nx * (w + .95), .085, z2 + nz * (w + .95)), V3(x1 + nx * (w + .95), .085, z1 + nz * (w + .95)),
                V3(0, 1, 0), 0, 0, len / .4, 1);
            quad(kerbB, V3(x1 + nx * w * e, .02, z1 + nz * w * e), V3(x2 + nx * w * e, .02, z2 + nz * w * e),
              V3(x2 + nx * w * e, .1, z2 + nz * w * e), V3(x1 + nx * w * e, .1, z1 + nz * w * e),
              V3(nx * e, 0, nz * e), 0, 0, len * roadKit.KERB_UV_PER_M, 1); // black/white kerb blocks
            if (type === 'secondary' && e === 1) // red bus / no-waiting lane
              quad(busB, V3(x1 + nx * (w - 2.6), .04, z1 + nz * (w - 2.6)), V3(x2 + nx * (w - 2.6), .04, z2 + nz * (w - 2.6)),
                V3(x2 + nx * w, .04, z2 + nz * w), V3(x1 + nx * w, .04, z1 + nz * w), V3(0, 1, 0), 0, 0, len / 8, 1);
          }
          if (hash(x1 * 3, z1 * 3) < .5) { // asphalt wear / patch
            const t0 = hash(x2, z2) * .7, px = x1 + dx * t0, pz = z1 + dz * t0, pw = w * .3;
            quad(wearB, V3(px + nx * pw, .035, pz + nz * pw), V3(px + dx * .08 + nx * pw, .035, pz + dz * .08 + nz * pw),
              V3(px + dx * .08 - nx * pw, .035, pz + dz * .08 - nz * pw), V3(px - nx * pw, .035, pz - nz * pw),
              V3(0, 1, 0), 0, 0, 1, 1);
          }
        }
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
      const fb = facadeB[h > 70 ? (hash(cz, cx) < .6 ? 2 : 6) : matI]; // tall = glass curtain
      const shopB = shopsB[Math.floor(hash(cx * 2, cz * 2) * shopsB.length) % shopsB.length];
      const splitH = h > 55 ? h * .62 : h;                 // setback for towers
      const upper = pts.map(q => [cx + (q[0] - cx) * .84, cz + (q[1] - cz) * .84]);
      const wallRun = (poly, y0, y1, withShop) => {
        for (let i = 0; i < poly.length; i++) {
          const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
          const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < .4) continue;
          const nrm = V3(-dz / len, 0, dx / len);
          quad(fb, V3(x1, y0, z1), V3(x2, y0, z2), V3(x2, y1, z2), V3(x1, y1, z1), nrm, 0, y0 / 3.2, len / 12, y1 / 3.2);
          if (withShop && len >= 8) { // podium band + shopfront + awning at eye level
            const ox = nrm.x * .14, oz = nrm.z * .14, sh = Math.min(4.6, h * .8);
            quad(podiumB, V3(x1 + ox, 0, z1 + oz), V3(x2 + ox, 0, z2 + oz), V3(x2 + ox, sh + .5, z2 + oz), V3(x1 + ox, sh + .5, z1 + oz), nrm, 0, 0, len / 6, 1);
            const sx = nrm.x * .22, sz = nrm.z * .22;
            quad(shopB, V3(x1 + sx, 0, z1 + sz), V3(x2 + sx, 0, z2 + sz), V3(x2 + sx, sh, z2 + sz), V3(x1 + sx, sh, z1 + sz), nrm, 0, 0, len / 15, 1);
            for (let cd = 2.2; cd < len; cd += 4.4) columnPts.push([x1 + dx / len * cd + nrm.x * 1.75, z1 + dz / len * cd + nrm.z * 1.75]);
            const ax = nrm.x * 1.9, az = nrm.z * 1.9;
            quad(awningB[Math.floor(hash(cx, cz) * 3) % 3], V3(x1 + sx, sh + .18, z1 + sz), V3(x2 + sx, sh + .18, z2 + sz),
              V3(x2 + ax, sh - .4, z2 + az), V3(x1 + ax, sh - .4, z1 + az), V3(0, 1, 0), 0, 0, len / 3, 1); // striped awning
          }
        }
      };
      wallRun(pts, 0, splitH, true);
      if (splitH < h) { // setback terrace ring + slimmer upper tower
        for (let i = 0; i < pts.length; i++) {
          const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
          const [ux1, uz1] = upper[i], [ux2, uz2] = upper[(i + 1) % pts.length];
          quad(roofB, V3(x1, splitH, z1), V3(x2, splitH, z2), V3(ux2, splitH, uz2), V3(ux1, splitH, uz1), V3(0, 1, 0), 0, 0, 1, 1);
        }
        wallRun(upper, splitH, h, false);
      }
      const topPoly = splitH < h ? upper : pts;
      for (let i = 0; i < topPoly.length; i++) { // parapet
        const [x1, z1] = topPoly[i], [x2, z2] = topPoly[(i + 1) % topPoly.length];
        const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz); if (len < .4) continue;
        quad(curbB, V3(x1, h, z1), V3(x2, h, z2), V3(x2, h + .55, z2), V3(x1, h + .55, z1), V3(-dz / len, 0, dx / len), 0, 0, 1, 1);
      }
      if (h > 14 && hash(cx, cz * 3) < .8) roofPts.push([cx, h, cz, hash(cz, cx)]); // roof plant / tank
      pts = topPoly;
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
    shopsB.forEach((b, i) => { const m = bucketMesh(b, M.shops[i]); if (m) g.add(m); });
    awningB.forEach((b, i) => { const m = bucketMesh(b, facadeKit.materials.awnings[i], false); if (m) { m.castShadow = false; g.add(m); } });
    [[roofB, M.roof], [curbB, M.curb], [roadB, M.asphalt], [pathB, M.path], [lineB, M.white], [dashB, M.yellow],
     [paveB, M.paving], [podiumB, M.podium], [wearB, M.dark], [kerbB, M.kerbBW], [busB, M.busLane],
     [wetB, roadKit.materials.wet], [pudB, roadKit.materials.puddle], [tactB, roadKit.materials.tactile]]
      .forEach(([b, mat]) => { const m = bucketMesh(b, mat, false); if (m) { m.castShadow = false; g.add(m); } });
    if (roofPts.length) { // roof AC boxes + water tanks
      const ac = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.4, 1.8), M.curb, roofPts.length);
      const tank = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5, 1.5, 2.4, 14), M.steel, roofPts.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      roofPts.forEach(([x, y, z, hh], i) => {
        e.set(0, hh * 3.1, 0); q.setFromEuler(e);
        m4.compose(V3(x, y + .7, z), q, V3(1, 1, 1)); ac.setMatrixAt(i, m4);
        m4.compose(V3(x + 3.4, y + 1.2, z + 2.2), q, V3(hh < .5 ? 1 : .001, 1, hh < .5 ? 1 : .001)); tank.setMatrixAt(i, m4);
      });
      ac.castShadow = tank.castShadow = true; g.add(ac, tank);
    }
    if (columnPts.length) {
      const cols = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .19, 4.4, 10), M.curb, columnPts.length);
      const cm4 = new THREE.Matrix4();
      columnPts.forEach(([x, z], i) => { cm4.makeTranslation(x, 2.2, z); cols.setMatrixAt(i, cm4); });
      cols.castShadow = true; g.add(cols);
    }
    // instanced street props (trees layered canopy, lamps, benches, bins…)
    const byKind = k => tileProps.filter(pr => pr.kind === k && !pr.ghost);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
    const inst = (geo, mat, list, place, shadow = false) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((pr, i) => place(pr, i, im));
      im.castShadow = shadow; im.receiveShadow = true; g.add(im); return im;
    };
    const trees = byKind('tree');
    inst(new THREE.CylinderGeometry(.14, .24, 3.1, 7), M.trunk, trees, (pr, i, im) => {
      const sc = .8 + hash(pr.x, pr.z) * .55;
      m4.compose(V3(pr.x, 1.55 * sc, pr.z), q.identity(), V3(sc, sc, sc)); im.setMatrixAt(i, m4);
    });
    if (trees.length) {
      // Round 3: 7 smaller gapped clumps + angled branches (still 2 instanced
      // draws) so canopies read as foliage masses, not 3 plastic lollipops.
      const BLOBS = 7;
      const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.05, 1),
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), trees.length * BLOBS);
      const branches = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .09, 2.1, 6), M.trunk, trees.length * 3);
      const col = new THREE.Color();
      trees.forEach((pr, i) => {
        const sc = .8 + hash(pr.x, pr.z) * .55;
        for (let k = 0; k < BLOBS; k++) {
          const a = hash(pr.x + k * 3.1, pr.z - k) * 6.28;
          const rr = k === 0 ? 0 : (0.55 + hash(pr.z + k, pr.x) * 1.05) * sc;
          const y = (4.15 + hash(pr.x - k, pr.z + k) * 1.15 + (k === 0 ? .55 : 0)) * sc;
          eu.set(hash(pr.x + k, pr.z) * .7, a, hash(pr.z, pr.x + k) * .7); q.setFromEuler(eu);
          const cs = sc * (k === 0 ? .92 : .52 + hash(pr.x * 2 + k, pr.z) * .34);
          m4.compose(V3(pr.x + Math.cos(a) * rr, y, pr.z + Math.sin(a) * rr), q, V3(cs * 1.18, cs * .72, cs));
          canopy.setMatrixAt(i * BLOBS + k, m4);
          col.setHSL(.29 + hash(pr.z + k, pr.x) * .055, .46, .16 + hash(pr.x, pr.z + k) * .13);
          canopy.setColorAt(i * BLOBS + k, col);
        }
        for (let k = 0; k < 3; k++) {
          const a = hash(pr.x + k * 7, pr.z) * 6.28;
          eu.set(Math.cos(a) * .72, 0, Math.sin(a) * .72); q.setFromEuler(eu);
          m4.compose(V3(pr.x + Math.sin(a) * .62 * sc, 3.55 * sc, pr.z + Math.cos(a) * .62 * sc), q, V3(sc, sc, sc));
          branches.setMatrixAt(i * 3 + k, m4);
        }
      });
      canopy.castShadow = true; branches.castShadow = true; g.add(canopy, branches);
      // planter ring at tree base
      inst(new THREE.CylinderGeometry(.85, .95, .42, 12), M.curb, trees, (pr, i, im) => {
        m4.compose(V3(pr.x, .21, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
      });
    }
    const lamps = byKind('lamp');
    inst(new THREE.CylinderGeometry(.06, .09, 5.8, 8), M.metal, lamps, (pr, i, im) => {
      m4.compose(V3(pr.x, 2.9, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.BoxGeometry(.14, .12, 1.7), M.metal, lamps, (pr, i, im) => {
      eu.set(0, pr.rot + Math.PI / 2, 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x + Math.sin(pr.rot + Math.PI / 2) * .7, 5.78, pr.z + Math.cos(pr.rot + Math.PI / 2) * .7), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.BoxGeometry(.32, .13, .9),
      new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0x776633 }), lamps, (pr, i, im) => {
        eu.set(0, pr.rot + Math.PI / 2, 0); q.setFromEuler(eu);
        m4.compose(V3(pr.x + Math.sin(pr.rot + Math.PI / 2) * 1.35, 5.7, pr.z + Math.cos(pr.rot + Math.PI / 2) * 1.35), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
      }, false);
    const benches = byKind('bench');
    inst(new THREE.BoxGeometry(1.9, .09, .55), M.trunk, benches, (pr, i, im) => {
      eu.set(0, pr.rot - Math.PI / 2, 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x, .48, pr.z), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.BoxGeometry(1.9, .5, .08), M.trunk, benches, (pr, i, im) => {
      eu.set(-.18, pr.rot - Math.PI / 2, 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x - Math.cos(pr.rot) * .26, .82, pr.z + Math.sin(pr.rot) * .26), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.CylinderGeometry(.3, .26, .78, 12), M.metal, byKind('bin'), (pr, i, im) => {
      m4.compose(V3(pr.x, .39, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.CylinderGeometry(.17, .2, .62, 10), M.red, byKind('hydrant'), (pr, i, im) => {
      m4.compose(V3(pr.x, .31, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.SphereGeometry(.16, 10, 8), M.red, byKind('hydrant'), (pr, i, im) => {
      m4.compose(V3(pr.x, .68, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.BoxGeometry(1.7, .55, .8), M.curb, byKind('planter'), (pr, i, im) => {
      eu.set(0, pr.rot - Math.PI / 2, 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x, .28, pr.z), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.IcosahedronGeometry(.62, 1), M.leaf, byKind('planter'), (pr, i, im) => {
      eu.set(0, pr.rot - Math.PI / 2, 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x, .85, pr.z), q, V3(1.25, .75, .8)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.CircleGeometry(.42, 18), M.dark, byKind('manhole'), (pr, i, im) => {
      eu.set(-Math.PI / 2, 0, 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x, .045, pr.z), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    }, false);
    // Malaysian flags on divider poles
    const flags = byKind('flag');
    inst(new THREE.CylinderGeometry(.035, .045, 6.4, 7), M.metal, flags, (pr, i, im) => {
      m4.compose(V3(pr.x, 3.2, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    if (flags.length) {
      if (!M.flag) {
        const ft = canvasTex(256, 128, (g2, w, h) => {
          for (let i = 0; i < 14; i++) { g2.fillStyle = i % 2 ? '#ffffff' : '#cc0001'; g2.fillRect(0, i * h / 14, w, h / 14 + 1); }
          g2.fillStyle = '#010066'; g2.fillRect(0, 0, w / 2, h / 2);
          g2.fillStyle = '#fc0'; g2.beginPath(); g2.arc(52, 32, 17, 0, 7); g2.fill();
          g2.fillStyle = '#010066'; g2.beginPath(); g2.arc(60, 32, 15, 0, 7); g2.fill();
          g2.fillStyle = '#fc0'; g2.beginPath(); g2.arc(96, 32, 10, 0, 7); g2.fill();
        });
        M.flag = new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: .9 });
      }
      inst(new THREE.PlaneGeometry(1.7, .85, 6, 1), M.flag, flags, (pr, i, im) => {
        eu.set(0, pr.rot + .5, 0); q.setFromEuler(eu);
        m4.compose(V3(pr.x + Math.sin(pr.rot + .5) * .88, 5.85, pr.z + Math.cos(pr.rot + .5) * .88), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
      }, false);
    }
    const feathers = byKind('feather');
    inst(new THREE.CylinderGeometry(.03, .04, 3.6, 6), M.metal, feathers, (pr, i, im) => {
      m4.compose(V3(pr.x, 1.8, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    if (feathers.length) {
      const fl = new THREE.InstancedMesh(new THREE.PlaneGeometry(.62, 2.7),
        new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), feathers.length);
      const col = new THREE.Color();
      feathers.forEach((pr, i) => {
        eu.set(0, pr.rot + .4, .06); q.setFromEuler(eu);
        m4.compose(V3(pr.x + Math.sin(pr.rot + .4) * .34, 2.15, pr.z + Math.cos(pr.rot + .4) * .34), q, V3(1, 1, 1));
        fl.setMatrixAt(i, m4);
        col.set(pick([0xd43d2a, 0x1d6fb8, 0xf2b705, 0x2e9e6b, 0xe77fa2])); fl.setColorAt(i, col);
      });
      g.add(fl);
    }
    inst(new THREE.BoxGeometry(4.6, .85, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x3d6b32, roughness: 1, flatShading: true }), byKind('hedge'), (pr, i, im) => {
        eu.set(0, pr.rot - Math.PI / 2, 0); q.setFromEuler(eu);
        m4.compose(V3(pr.x, .55, pr.z), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
      });
    inst(new THREE.BoxGeometry(4.8, .32, 1.25), M.curb, byKind('hedge'), (pr, i, im) => {
      eu.set(0, pr.rot - Math.PI / 2, 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x, .16, pr.z), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.CylinderGeometry(.11, .11, .85, 10), M.metal, byKind('bollard'), (pr, i, im) => {
      m4.compose(V3(pr.x, .42, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.CylinderGeometry(.115, .115, .18, 10), M.red, byKind('bollard'), (pr, i, im) => {
      m4.compose(V3(pr.x, .68, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.ConeGeometry(.3, .72, 12), new THREE.MeshStandardMaterial({ color: 0xe8641c, roughness: .8 }), byKind('cone'), (pr, i, im) => {
      m4.compose(V3(pr.x, .36, pr.z), q.identity(), V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    inst(new THREE.BoxGeometry(.62, .5, .62), M.trunk, byKind('crate'), (pr, i, im) => {
      eu.set(0, pr.rot + hash(pr.x, pr.z), 0); q.setFromEuler(eu);
      m4.compose(V3(pr.x, .25, pr.z), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    const palms = byKind('palm');
    inst(new THREE.CylinderGeometry(.13, .2, 6.4, 8), M.trunk, palms, (pr, i, im) => {
      eu.set(.07, pr.rot, .05); q.setFromEuler(eu);
      m4.compose(V3(pr.x, 3.2, pr.z), q, V3(1, 1, 1)); im.setMatrixAt(i, m4);
    });
    if (palms.length) {
      const fronds = new THREE.InstancedMesh(new THREE.PlaneGeometry(.55, 3.4),
        new THREE.MeshStandardMaterial({ color: 0x3f7d34, side: THREE.DoubleSide, roughness: 1 }), palms.length * 8);
      palms.forEach((pr, i) => {
        for (let k = 0; k < 8; k++) {
          const a = k / 8 * Math.PI * 2 + hash(pr.x, pr.z);
          eu.set(1.05, a, 0, 'YXZ'); q.setFromEuler(eu);
          m4.compose(V3(pr.x + Math.sin(a) * 1.35, 6.85, pr.z + Math.cos(a) * 1.35), q, V3(1, 1, 1));
          fronds.setMatrixAt(i * 8 + k, m4);
        }
      });
      fronds.castShadow = true; g.add(fronds);
    }
    // bus stop shelters
    for (const pr of byKind('busstop')) {
      const g2 = new THREE.Group(); g2.position.set(pr.x, 0, pr.z); g2.rotation.y = pr.rot - Math.PI / 2; g.add(g2);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, .12, 1.7), M.metal); roof.position.y = 2.55; roof.castShadow = true; g2.add(roof);
      const back = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.9, .06),
        new THREE.MeshStandardMaterial({ color: 0xbfd9e8, transparent: true, opacity: .45, roughness: .15 }));
      back.position.set(0, 1.25, -.75); g2.add(back);
      for (const sx of [-2.1, 2.1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.55, 8), M.metal);
        post.position.set(sx, 1.27, .7); g2.add(post);
      }
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, .09, .45), M.trunk); bench.position.set(0, .55, -.35); g2.add(bench);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(.7, .9, .06),
        (M.busSign || (M.busSign = new THREE.MeshStandardMaterial({ map: signTex(['BAS', 'BUS STOP'], '#14532d'), roughness: .7 }))));
      sign.position.set(2.6, 1.9, .4); g2.add(sign);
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
    for (const k of want) if (!tiles.has(k)) { const g = buildTile(k); tiles.set(k, g); group.add(g);
      const [tx, tz] = k.split(',').map(Number);
      light.shadowLOD.register(g, tx * TILE + TILE / 2, tz * TILE + TILE / 2); }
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


  for (const L of lights) { // pole collider
    const pr = addProp('trafficlight', L.x + 7, L.z + 7, .3);
    gridAdd('p', props.length - 1, pr.x - 2.3, pr.z - 2.3, pr.x + 2.3, pr.z + 2.3);
  }
  { // zebra crossings + stop lines at signalised junctions
    const zb = bucket();
    lights.forEach((L, li) => {
      const a = li * .8, dx = Math.sin(a), dz = Math.cos(a), nx = -dz, nz = dx;
      for (let k = -3; k <= 3; k++) {
        const cx = L.x + nx * k * 1.55, cz = L.z + nz * k * 1.55;
        quad(zb, V3(cx - dx * 2.6 - nx * .55, .055, cz - dz * 2.6 - nz * .55), V3(cx + dx * 2.6 - nx * .55, .055, cz + dz * 2.6 - nz * .55),
          V3(cx + dx * 2.6 + nx * .55, .055, cz + dz * 2.6 + nz * .55), V3(cx - dx * 2.6 + nx * .55, .055, cz - dz * 2.6 + nz * .55),
          V3(0, 1, 0), 0, 0, 1, 1);
      }
      quad(zb, V3(L.x + dx * 5 - nx * 5.5, .055, L.z + dz * 5 - nz * 5.5), V3(L.x + dx * 5 + nx * 5.5, .055, L.z + dz * 5 + nz * 5.5),
        V3(L.x + dx * 5.7 + nx * 5.5, .055, L.z + dz * 5.7 + nz * 5.5), V3(L.x + dx * 5.7 - nx * 5.5, .055, L.z + dz * 5.7 - nz * 5.5),
        V3(0, 1, 0), 0, 0, 1, 1); // stop line
    });
    const zm = bucketMesh(zb, M.yellowPaint, false); if (zm) { zm.castShadow = false; group.add(zm); }
  }
  function streetSign(x, z, rot, lines, bg) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; group.add(g);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 3.4, 8), M.metal);
    pole.position.y = 1.7; pole.castShadow = true; g.add(pole);
    const mat = new THREE.MeshStandardMaterial({ map: signTex(lines, bg), roughness: .6, side: THREE.DoubleSide });
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, .07), mat);
    board.position.y = 3.1; board.castShadow = true; g.add(board);
    const pr = addProp('sign', x, z, .22); gridAdd('p', props.length - 1, x - 2.2, z - 2.2, x + 2.2, z + 2.2);
    return g;
  }
  streetSign(18, -4, .9, ['Jalan Sultan Ismail', 'KLCC ↑  Bukit Bintang ↓']);
  streetSign(430, 420, -.7, ['Jalan Bukit Bintang', 'Pavilion · Lot 10']);
  streetSign(120, -260, .4, ['Jalan Tun Razak', 'KLCC']);
  streetSign(470, -360, 2.6, ['KLCC', 'Petronas Twin Towers'], '#1d4e89');
  streetSign(300, 330, -.9, ['Raja Chulan', 'Monorail · MRT'], '#6e1d5a');
  streetSign(-120, 180, 1.2, ['ZON TUNDA', 'No parking'], '#b91c1c');
  streetSign(560, 520, -2.2, ['Bukit Bintang', 'MRT Entrance ↓'], '#14532d');
  // MRT entrances: stair box + canopy + sign
  for (const [x, z, rot] of [[545, 505, -.7], [315, 320, .5], [455, -330, 2.4]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; group.add(g);
    box(g, 5.5, 1.1, 3.2, M.podium, 0, .55, 0);
    box(g, 6.2, .18, 4, M.steel, 0, 3.1, 0);
    for (const sx of [-2.7, 2.7]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 3.1, 8), M.metal); post.position.set(sx, 1.55, 1.7); g.add(post); }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1, .08),
      new THREE.MeshStandardMaterial({ map: signTex(['MRT', 'Bukit Bintang'], '#14532d'), side: THREE.DoubleSide }));
    sign.position.set(0, 2.45, 1.75); g.add(sign);
    const pr = addProp('mrt', x, z, 2.2); gridAdd('p', props.length - 1, x - 4.2, z - 4.2, x + 4.2, z + 4.2);
  }
  // giant digital screens at Bukit Bintang junction + KLCC
  function billboard(x, z, rot, title, sub, c1, c2, w = 26, h = 15, y = 17) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; group.add(g);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.5, .7, y, 10), M.metal); pole.position.y = y / 2; g.add(pole);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(w, h, .8),
      facadeKit.ledMaterial(title, sub, title.includes('KLCC') ? 'towers' : title.includes('BUKIT') ? 'sale' : 'skyline'));
    screen.position.y = y + h / 2; g.add(screen); light.registerLED(screen.material);
    const pr = addProp('billboard', x, z, .8); gridAdd('p', props.length - 1, x - 2.8, z - 2.8, x + 2.8, z + 2.8);
  }
  billboard(585, 455, -2.35, 'BUKIT BINTANG', 'PAVILION · LOT 10 · FAHRENHEIT 88', '#7c2d12', '#db2777');
  billboard(505, 545, .75, 'KUALA LUMPUR', 'City of Lights', '#1e3a8a', '#0ea5e9', 22, 13, 15);
  billboard(430, -330, 2.8, 'KLCC', 'Petronas Twin Towers', '#164e63', '#0891b2', 20, 12, 14);

  for (const [x, z, rot, text] of [[34, 26, .9, 'Jln Sultan Ismail'], [540, 478, -.7, 'Jln Bukit Bintang'], [470, -392, 2.6, 'Persiaran Petronas']]) {
    const paint = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.4),
      new THREE.MeshStandardMaterial({ map: canvasTex(512, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(245,240,220,.88)';
        g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.fillText(text, w / 2, 82);
      }), transparent: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2 }));
    paint.rotation.set(-Math.PI / 2, 0, rot); paint.position.set(x, .06, z); group.add(paint);
  }
  { // swarm roads hero decals: box junction, arrows, bus-lane Malay lettering
    const bb = roadKit.bucket();
    roadKit.addBoxJunction(bb, { cx: 560, cz: 480, rot: -.7, w: 22, d: 18 });
    roadKit.addBoxJunction(bb, { cx: 40, cz: -30, rot: .9, w: 18, d: 15 });
    const bm = roadKit.bucketMesh(bb, roadKit.materials.yellowPaintWorn);
    if (bm) { bm.castShadow = false; group.add(bm); }
    for (const [x, z, rot, kind] of [[30, 34, .9, 'straight'], [24, -6, .9, 'straightLeft'], [545, 462, -.7, 'straight'], [575, 500, -.7, 'right']]) {
      group.add(roadKit.makeArrow({ kind, x, z, rot }));
    }
    for (const [x, z, rot] of [[36, 10, .9], [552, 492, -.7]]) {
      group.add(roadKit.makeBusLaneLettering({ x, z, rot }));
    }
  }
  { // overhead cables sagging along main streets
    const pts = [];
    for (const [rpts, type] of roads) {
      if (type !== 'secondary') continue;
      for (let i = 0; i + 1 < rpts.length; i++) {
        const [x1, z1] = rpts[i], [x2, z2] = rpts[i + 1];
        const len = Math.hypot(x2 - x1, z2 - z1); if (len < 18 || len > 90) continue;
        const nx = -(z2 - z1) / len, nz = (x2 - x1) / len;
        for (let k = 0; k < 8; k++) {
          const t0 = k / 8, t1 = (k + 1) / 8;
          pts.push(x1 + (x2 - x1) * t0 + nx * 8.5, 8.6 - Math.sin(t0 * Math.PI) * 1.1, z1 + (z2 - z1) * t0 + nz * 8.5,
                   x1 + (x2 - x1) * t1 + nx * 8.5, 8.6 - Math.sin(t1 * Math.PI) * 1.1, z1 + (z2 - z1) * t1 + nz * 8.5);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x2a2c2e, transparent: true, opacity: .55 })));
  }
  // ---------- landmarks: Petronas + KL Tower + WOLO (swarm lane 3) ----------
  {
    const L = createLandmarks(THREE);
    const t1 = L.petronasTower({ height: 360, baseRadius: 21 }); t1.position.set(438, 0, -468); group.add(t1);
    const t2 = L.petronasTower({ height: 360, baseRadius: 21 }); t2.position.set(492, 0, -436); group.add(t2);
    group.add(L.skybridgeBetween(t1.position, t2.position, { y: 150 }));
    const kt = L.klTower({ height: 340 }); kt.position.set(-410, 0, 133); group.add(kt);
    for (const [lx, lz, lr] of [[438, -468, 22], [492, -436, 22], [-410, 133, 14], [505, 415, 19]]) {
      const pr = addProp('landmark', lx, lz, lr);
      gridAdd('p', props.length - 1, lx - lr - 2, lz - lr - 2, lx + lr + 2, lz + lr + 2);
    }
    const wolo = L.woloTower({ height: 120, width: 36, depth: 28 });
    wolo.position.set(505, 0, 415); wolo.rotation.y = -.7; group.add(wolo);
    for (const [x, z, rot] of [[520, 455, -.7], [548, 478, -.7], [60, -60, .9]]) {
      const b = L.verticalBanner({ text: '武吉免登' }); b.position.set(x, 0, z); b.rotation.y = rot; group.add(b);
    }
    for (const [x, z, rot] of [[30, 52, .9], [565, 512, -.7], [455, -375, 2.6]]) {
      const f = L.malaysianFlag(); f.position.set(x, 0, z); f.rotation.y = rot; group.add(f);
      const pr = addProp('flagpole', x, z, .25); gridAdd('p', props.length - 1, x - 2.25, z - 2.25, x + 2.25, z + 2.25);
    }
  }
  // ---------- elevated KL Monorail along Jalan Sultan Ismail ----------
  // Curve Y=11 is beam TOP (guideway/station/service datum): soffit 9.45.
  const monoCurve = new THREE.CatmullRomCurve3([
    V3(-330, 11, 520), V3(-140, 11, 330), V3(38, 11, 90), V3(120, 11, -120),
    V3(210, 11, -330), V3(330, 11, -520), V3(470, 11, -640),
  ]);
  const monoLen = monoCurve.getLength();
  let monoService = null;
  {
    const L = createLandmarks(THREE);
    // Merged guideway (162 meshes total incl. stations/train at QA count):
    // twin beams, parapet ads, median piers every ~22.5 m.
    const guideway = L.monorailGuideway({ curve: monoCurve });
    group.add(guideway);
    for (const chunk of guideway.children) { // shadow LOD per chunk (own centre)
      const bb = new THREE.Box3().setFromObject(chunk), c = bb.getCenter(new THREE.Vector3());
      light.shadowLOD.register(chunk, c.x, c.z);
    }
    // Pier colliders from pierPoints. Piers sit on the curve (road median
    // line); r=1.15 covers the 1.75 m column + plinth, median slab is
    // low (0.4 m) so no extra circle — cars resolve 'static' around them.
    for (const pp of guideway.userData.pierPoints) {
      const pr = addProp('monorail-pillar', pp.x, pp.z, 1.15, pp.rot);
      gridAdd('p', props.length - 1, pp.x - 3.1, pp.z - 3.1, pp.x + 3.1, pp.z + 3.1);
    }
    // Stations ON the curve, rotation.y = atan2(tangent) so platforms
    // flank the beams and the +X fare-gate/stair entrance faces the
    // south-east pavement side. MR6 Bukit Bintang SW, MR7 Raja Chulan NE
    // (curve is stylised; old off-curve station boxes removed).
    const stationAt = [];
    for (const [frac, name, code] of [[.30, 'BUKIT BINTANG', 'MR6'], [.62, 'RAJA CHULAN', 'MR7']]) {
      const at = monoLen * frac, u = at / monoLen;
      const p = monoCurve.getPointAt(u), tan = monoCurve.getTangentAt(u);
      const st = L.monorailStation({ name, code, soffit: 9.45 });
      st.position.set(p.x, 0, p.z);
      st.rotation.y = Math.atan2(tan.x, tan.z);
      group.add(st); stationAt.push(at);
      light.shadowLOD.register(st, p.x, p.z);
      // concourse/stair footprint colliders (entrance side +X local)
      const ca = Math.cos(st.rotation.y), sa = Math.sin(st.rotation.y);
      for (const [lx, lz, rr] of [[0, 0, 5.2], [7.6, 18.6, 2.2], [-7.6, -18.6, 2.2], [7.4, -23.6, 2.0]]) {
        const wx = p.x + lx * ca + lz * sa, wz = p.z - lx * sa + lz * ca;
        const pr = addProp('monorail-station', wx, wz, rr, st.rotation.y);
        gridAdd('p', props.length - 1, wx - rr - 2, wz - rr - 2, wx + rr + 2, wz + rr + 2);
      }
    }
    // Arc-length service: brakes into MR6/MR7, dwells, ping-pong ends.
    monoService = L.monorailService({ curve: monoCurve, stopAt: stationAt, startAt: monoLen * .45 });
    group.add(monoService.group);
  }
  { // hero street props (swarm lane 4): rain trees, cafe, shelter, parked bikes
    const swarmProps = createKLSwarmProps(THREE);
    const placements = [
      { kind: 'rainTree', x: 44, z: -18, seed: 3, detail: 'low' },
      { kind: 'rainTree', x: 2, z: 42, seed: 7, detail: 'low' },
      { kind: 'rainTree', x: 560, z: 500, seed: 11, detail: 'low' },
      { kind: 'palm', x: 470, z: -360, seed: 5, detail: 'low' },
      { kind: 'palm', x: 500, z: -400, seed: 9, detail: 'low' },
      { kind: 'cafeTableUmbrella', x: 40, z: 24, rotY: .8, seed: 4 },
      { kind: 'cafeTableUmbrella', x: 575, z: 520, rotY: -.6, seed: 8 },
      { kind: 'busShelter', x: 14, z: -34, rotY: .9, seed: 2 },
      { kind: 'parkedMotorcycle', x: 36, z: 2, rotY: 1.4, seed: 6 },
      { kind: 'parkedMotorcycle', x: 38, z: 5, rotY: 1.5, seed: 12 },
      { kind: 'parkedEscooter', x: 20, z: 30, rotY: .4, seed: 3 },
      { kind: 'crateStack', x: 48, z: 14, rotY: .8, seed: 5 },
      { kind: 'hydrant', x: 16, z: 18, seed: 1 },
      { kind: 'bollardChain', x: 545, z: 488, rotY: -.7, count: 6, seed: 2 },
      { kind: 'hedgePlanter', x: 58, z: -6, rotY: .9, seed: 4 },
    ];
    const { colliders } = swarmProps.scatter(group, placements);
    for (const c of colliders) {
      const pr = addProp(c.kind, c.x, c.z, c.r);
      gridAdd('p', props.length - 1, c.x - c.r - 2, c.z - c.r - 2, c.x + c.r + 2, c.z + c.r + 2);
    }
  }
  // ---------- NPC pedestrians + cars on real roads ----------
  const skins = [0x8a5a3b, 0xa06a42, 0xc08a5e, 0x6e452a, 0xd9a878];
  const shirts = [0xc94f4f, 0x3f6fb5, 0xf0ead8, 0x3d9970, 0xe8a13c, 0x7a5aa8, 0x2c3e50, 0xe77fa2];
  const pants = [0x2e3a4a, 0x4a4238, 0x1f1f24, 0x6b7a8a, 0x8a6a4a];
  const trafficKit = createKLTraffic(THREE, { seed });
  function makeNPC() { const n = trafficKit.makeNPC(); n.speed = n.speed || rnd(1.1, 1.9); return n; }
  function makeCar(opts) { return trafficKit.makeCar(opts); }
  // long drivable polylines = car/NPC routes
  const routes = roads.filter(r => drivable(r[1]) && r[0].length >= 4)
    .map(r => { let len = 0; for (let i = 0; i + 1 < r[0].length; i++) len += Math.hypot(r[0][i + 1][0] - r[0][i][0], r[0][i + 1][1] - r[0][i][1]); return { pts: r[0], len, name: r[2] || '', halfW: roadWidth(r[1]) / 2 }; }) // P3 halfW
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
  for (let i = 0; i < 40 && routes.length; i++) {
    const n = makeNPC(); n.route = routes[i % routes.length]; n.d = routeDNear(n.route, 27, 9) + (i - 8) * 14;
    n.side = i % 2 ? 1 : -1; n.dir = i % 3 ? 1 : -1; group.add(n.g); npcs.push(n);
  }
  for (let i = 0; i < 13 && routes.length; i++) {
    const c = makeCar(); c.route = routes[(i * 3) % routes.length]; c.d = routeDNear(c.route, 27, 9) + 25 + i * 34;
    c.speed = rnd(6, 11); c.v = c.speed; group.add(c.g); cars.push(c);
  }
  const bikes = []; // motorcyclists filtering (swarm lane 5)
  for (let i = 0; i < 12 && routes.length; i++) {
    const b = trafficKit.makeMotorcycle();
    b.route = routes[(i * 4 + 1) % routes.length]; b.speed = rnd(9, 14); b.v = 10;
    b.d = routeDNear(b.route, 27, 9) + 15 + i * 34;
    group.add(b.g); bikes.push(b);
  }
  for (let i = 0; i < 5 && routes.length; i++) { // buses + lorry (swarm lane 5)
    const c = i < 4 ? trafficKit.makeBus() : trafficKit.makeLorry();
    c.route = routes[(i * 7 + 3) % routes.length]; c.speed = rnd(5, 8); c.v = 6; c.big = true;
    c.d = routeDNear(c.route, 27, 9) + 70 + i * 90;
    group.add(c.g); cars.push(c);
  }
  const parked = [];
  const parkedRoutes = routes.filter(r => r.halfW > 6); // P3: offset 5.4 needs wide road
  for (let i = 0; i < 16 && routes.length; i++) {
    const c = makeCar({ detail: 'low' }), r = (parkedRoutes.length ? parkedRoutes : routes)[(i * 5 + 2) % (parkedRoutes.length || routes.length)], p = routePoint(r, routeDNear(r, 27, 9) + 18 + i * 22);
    c.g.position.set(p.x - p.dz * 5.4, .02, p.z + p.dx * 5.4);
    c.g.rotation.y = Math.atan2(p.dx, p.dz); group.add(c.g); parked.push(c);
  }

  for (const e of [...npcs, ...cars, ...parked, ...bikes])
    light.shadowLOD.register(e.g, e.g.position.x, e.g.position.z);
  for (const e of [...cars, ...parked, ...bikes]) { // contact blob grounds vehicles outside shadow box
    const blob = klContactShadow(THREE, { radius: 1, opacity: .26 });
    blob.scale.set((e.dims?.hw ?? .5) + .35, (e.dims?.hl ?? 1.1) + .35, 1);
    blob.position.y = .03; e.g.add(blob);
  }
  for (const c of cars) { const dc = { kind: 'car', ref: c, get: () => ({ x: c.g.position.x, z: c.g.position.z, rot: c.g.rotation.y, hw: c.dims ? c.dims.hw : .98, hl: c.dims ? c.dims.hl : 2.3 }) }; c.collider = dc; dynColliders.push(dc); }
  for (const c of parked) dynColliders.push({ kind: 'parked-car', ref: c, get: () => ({ x: c.g.position.x, z: c.g.position.z, rot: c.g.rotation.y, hw: c.dims ? c.dims.hw : .98, hl: c.dims ? c.dims.hl : 2.3 }) });
  for (const n of npcs) { n.avoid = 0; n.avoidDir = 1;
    const dc = { kind: 'npc', ref: n, get: () => ({ x: n.g.position.x, z: n.g.position.z, r: .4 }) };
    n.collider = dc; dynColliders.push(dc); }
  for (const b of bikes) dynColliders.push({ kind: 'motorbike', ref: b, get: () => ({ x: b.g.position.x, z: b.g.position.z, rot: b.g.rotation.y, hw: .42, hl: 1.05 }) });

  // ---- mandi density: instanced grass tufts around near-spawn trees/planters
  {
    const spots = props.filter(pr => !pr.ghost && (pr.kind === 'tree' || pr.kind === 'planter' || pr.kind === 'hedge')
      && Math.hypot(pr.x - 27, pr.z - 9) < 190);
    const N = Math.min(420, spots.length * 6);
    if (N) {
      const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(.09, .42, 5),
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), N);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), col = new THREE.Color();
      for (let i = 0; i < N; i++) {
        const pr = spots[i % spots.length], a = hash(pr.x + i, pr.z) * 6.28, rr = .7 + hash(pr.z, pr.x + i) * 1.5;
        eu.set((hash(i, pr.x) - .5) * .5, a, (hash(i, pr.z) - .5) * .5); q.setFromEuler(eu);
        const sc = .7 + hash(pr.x * i + 1, pr.z) * .9;
        m4.compose(V3(pr.x + Math.cos(a) * rr, .24 * sc, pr.z + Math.sin(a) * rr), q, V3(sc, sc, sc));
        grass.setMatrixAt(i, m4);
        col.setHSL(.3 + hash(i, pr.z) * .04, .45, .15 + hash(pr.x, i) * .08); grass.setColorAt(i, col);
      }
      grass.receiveShadow = true; group.add(grass);
    }
  }
  // ---- animated drain water (fresnel glint + foam streaks, own shader)
  const waterMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime;
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1. - max(V.y, 0.), 2.2);
        float flow = sin((vUv.y * 46. - uTime * 1.6) + sin(vUv.x * 22.) * 1.4) * .5 + .5;
        float foam = smoothstep(.82, .98, flow) * smoothstep(.0, .18, vUv.x) * smoothstep(1., .82, vUv.x);
        vec3 col = mix(vec3(.16,.30,.34), vec3(.75,.86,.88), fres * .85);
        col += vec3(1.,.92,.75) * pow(flow, 6.) * .35; // sun glint streaks
        col = mix(col, vec3(.95,.97,.95), foam * .7);
        gl_FragColor = vec4(col, .82);
      }`,
  });
  for (const [x, z, rot, len] of [[22, 15.3, .9, 64], [552, 470, -.7, 52]]) {
    const drain = new THREE.Mesh(new THREE.PlaneGeometry(1.15, len), waterMat);
    drain.rotation.set(-Math.PI / 2, 0, rot); drain.position.set(x, .09, z);
    drain.renderOrder = 2; group.add(drain);
  }
  // ---- drifting leaves/dust particles around the rider (light, capped)
  const leafN = 220, leafPos = new Float32Array(leafN * 3), leafSeed = new Float32Array(leafN);
  for (let i = 0; i < leafN; i++) {
    leafPos.set([(hash(i, 1) - .5) * 90, hash(i, 2) * 9 + .4, (hash(i, 3) - .5) * 90], i * 3);
    leafSeed[i] = hash(i, 4) * 6.28;
  }
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
  const leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({
    color: 0xd8e6a8, size: .14, transparent: true, opacity: .75, depthWrite: false }));
  leaves.frustumCulled = false; group.add(leaves);
  function nearestStreet(x, z) {
    let best = '', bd = 1e9;
    for (const r of roads) { if (!r[2] || !drivable(r[1])) continue;
      for (const p of r[0]) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = r[2]; } } }
    return best || 'Kuala Lumpur';
  }
  let time = 0;
  function update(dt, player) {
    time += dt; stream(player.x, player.z);
    light.update(dt, player); // sky/sun texel-snap/LED/shadowLOD/governor
    if (time - (update._sr || 0) > 2) { update._sr = time; // moving casters: refresh LOD centres
      for (const e of [...npcs, ...cars, ...parked, ...bikes])
        light.shadowLOD.register(e.g, e.g.position.x, e.g.position.z);
    }
    for (const L of lights) {
      const ph = (time + L.off) % 9, on = ph < 4 ? 2 : ph < 5 ? 1 : 0; L.state = on;
      L.lamps.forEach((m, i) => m.material.emissiveIntensity = i === on ? 2.4 : .04);
    }
    trafficKit.cullByDistance([...npcs, ...cars, ...bikes, ...parked], player);
    for (const n of npcs) {
      n.d += dt * n.speed * n.dir;
      const p = routePoint(n.route, n.d);
      const off = (n.route.halfW ?? 5) + 1.6; // P3 route-width-aware pavement offset
      let nx2 = p.x - p.dz * off * n.side, nz2 = p.z + p.dx * off * n.side;
      const pdx = nx2 - player.x, pdz = nz2 - player.z, pd = Math.hypot(pdx, pdz);
      if (pd < 3.2 && pd > .01) { n.avoid = Math.min(1.6, n.avoid + dt * 3.2); n.avoidDir = (pdx * -p.dz + pdz * p.dx) >= 0 ? 1 : -1; }
      else n.avoid = Math.max(0, n.avoid - dt * 1.4);
      nx2 += -p.dz * n.avoid * n.avoidDir; nz2 += p.dx * n.avoid * n.avoidDir;
      const np = { x: nx2, z: nz2 };
      resolveCircle(np, .38, n.collider); // never clip buildings/props/cars
      n.g.position.set(np.x, .06, np.z);
      n.g.rotation.y = Math.atan2(p.dx * n.dir, p.dz * n.dir);
      trafficKit.animateNPC(n, time); // hold-aware walk cycle (umbrella/phone/bags)
    }
    for (const c of cars) {
      const p = routePoint(c.route, c.d);
      let target = c.speed;
      for (const L of lights) { // stop for red lights just ahead
        const ahead = (L.x - p.x) * p.dx + (L.z - p.z) * p.dz;
        const side = Math.abs((L.x - p.x) * -p.dz + (L.z - p.z) * p.dx);
        if (ahead > 4 && ahead < 26 && side < 14 && L.state === 0) target = 0;
      }
      { // brake for rider / NPC / car ahead in lane
        const lane = Math.min(3.1, Math.max(1.4, (c.route.halfW ?? 6.5) - 1.15)); // P3
        const cxp = p.x - p.dz * lane, czp = p.z + p.dx * lane;
        const check = (ox, oz, range, width) => {
          const ahead = (ox - cxp) * p.dx + (oz - czp) * p.dz;
          const side = Math.abs((ox - cxp) * -p.dz + (oz - czp) * p.dx);
          if (ahead > .5 && ahead < range && side < width) target = Math.min(target, Math.max(0, (ahead - 5) * .8));
        };
        check(player.x, player.z, 30, 2.6);
        for (const n of npcs) check(n.g.position.x, n.g.position.z, 22, 2.2);
        for (const o of cars) if (o !== c) check(o.g.position.x, o.g.position.z, 26, 2.4);
        for (const b of bikes) check(b.g.position.x, b.g.position.z, 24, 2.2);
        for (const o of parked) check(o.g.position.x, o.g.position.z, 24, 2.2);
      }
      c.v += Math.max(-dt * 9, Math.min(dt * 4.5, target - c.v));
      if (trafficKit.setBrakeLights) trafficKit.setBrakeLights(c, target < c.v - .5);
      c.d += dt * c.v;
      const q = routePoint(c.route, c.d);
      const lane2 = Math.min(3.1, Math.max(1.4, (c.route.halfW ?? 6.5) - 1.15));
      const cp = { x: q.x - q.dz * lane2, z: q.z + q.dx * lane2 };
      { // P4 corner coverage from real dims + static-only resolve
        const hw = c.dims?.hw ?? .98, hl = c.dims?.hl ?? 2.3;
        const rr = Math.hypot(hw, .6), span = Math.max(0, hl - .6);
        const nOff = Math.max(3, Math.ceil(span * 2 / 1.7) + 1); // car 3, lorry 5, bus 7
        for (let pass = 0; pass < 2; pass++) {
          let moved = false;
          for (let i = 0; i < nOff; i++) {
            const off = -span + 2 * span * i / (nOff - 1);
            const tp = { x: cp.x + q.dx * off, z: cp.z + q.dz * off };
            const ox = tp.x, oz = tp.z;
            resolveCircle(tp, rr, c.collider, 'static');
            if (tp.x !== ox || tp.z !== oz) moved = true;
            cp.x += tp.x - ox; cp.z += tp.z - oz;
          }
          if (!moved) break;
        }
      }
      c.g.position.set(cp.x, .02, cp.z); // left-hand traffic lane
      c.g.rotation.y = Math.atan2(q.dx, q.dz);
      c.wheels.forEach(w => w.rotation.x += dt * c.v * 2.6);
    }
    for (const b of bikes) {
      const p = routePoint(b.route, b.d);
      let target = b.speed;
      const aheadR = (player.x - p.x) * p.dx + (player.z - p.z) * p.dz;
      const sideR = Math.abs((player.x - p.x) * -p.dz + (player.z - p.z) * p.dx);
      if (aheadR > .5 && aheadR < 20 && sideR < 2.4) target = Math.min(target, 4);
      b.v += Math.max(-dt * 10, Math.min(dt * 6, target - b.v));
      b.d += dt * b.v;
      const q = routePoint(b.route, b.d);
      const weave = Math.sin(time * .7 + b.d * .02) * 1.1;
      b.g.position.set(q.x - q.dz * (1.6 + weave), .02, q.z + q.dx * (1.6 + weave));
      b.g.rotation.y = Math.atan2(q.dx, q.dz);
      trafficKit.animateMotorcycle(b, { dt, speed: b.v, lean: trafficKit.filterLean(time, b.d * .02), time });
    }
    if (monoService) monoService.update(dt); // arc-length stops/dwell/reverse
    waterMat.uniforms.uTime.value = time;
    { // leaves drift + wrap around rider
      const a = leafGeo.attributes.position.array;
      for (let i = 0; i < leafN; i++) {
        a[i * 3] += dt * (1.1 + Math.sin(time + leafSeed[i]) * .5);
        a[i * 3 + 1] += dt * Math.sin(time * 1.7 + leafSeed[i]) * .35;
        a[i * 3 + 2] += dt * .55;
        if (a[i * 3] - player.x > 45) a[i * 3] -= 90; if (a[i * 3] - player.x < -45) a[i * 3] += 90;
        if (a[i * 3 + 2] - player.z > 45) a[i * 3 + 2] -= 90; if (a[i * 3 + 2] - player.z < -45) a[i * 3 + 2] += 90;
        if (a[i * 3 + 1] < .25) a[i * 3 + 1] = 8.5; if (a[i * 3 + 1] > 10) a[i * 3 + 1] = .5;
      }
      leafGeo.attributes.position.needsUpdate = true;
    }
  }
  stream(0, 0);
  return {
    group, update, nearestStreet, roads, buildings,
    spawn: { x: 27, z: 9, heading: 0.9, street: 'Jalan Sultan Ismail' },
    moveWithCollision, resolveCircle, props, npcs, cars, parked, bikes, lights,
    lighting: light, quality, monorail: monoService,
    stats: () => ({ tiles: tiles.size, buildings: buildings.length, roads: roads.length, npcs: npcs.length, cars: cars.length, lights: lights.length, props: props.length, colliders: dynColliders.length }),
  };
}
