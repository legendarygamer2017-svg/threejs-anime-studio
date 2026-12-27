// kl-swarm-props.js — SWARM LANE 4/7 NATURE+PROPS (KL Street View dressing)
// Mature rain trees (broad umbrella canopy, dappled shade), KLCC/Pavilion
// palms, hedge planters + low fencing, curved-roof bus shelter with blue
// seats, red-band bollards + sagging chains, yellow hydrant, parked
// kapchai motorcycle / e-scooter, mamak cafe table + umbrella, crate
// stacks, plus cones / bins / benches / lamps / potted plants / stools.
//
// INTEGRATION (no main-file edits made by this lane):
//   import { createKLSwarmProps, PROP_COLLIDERS } from './kl-swarm-props.js';
//   const props = createKLSwarmProps(THREE);
//   scene.add(props.rainTree({ x: 12, z: -8, rotY: 0.7, seed: 3 }));
//   // bulk placement (cloned builders, shared geo/mat) + world colliders:
//   const { group, colliders } = props.scatter(tileGroup, [
//     { kind: 'palm', x, z, rotY, seed }, { kind: 'bollardChain', x, z, rotY, count: 6 },
//   ]);
//   // true instancing for many repeats of one kind/variant (one
//   // InstancedMesh per part of the template builder):
//   props.instanced(tileGroup, 'rainTree', placements, { seed: 5 });
// Every builder returns a THREE.Group at ground level (y=0 = pavement)
// with userData { kind, colliderRadius, colliders:[{x,z,r,height}] }
// (local offsets, metres; multiply by opts.scale). Elongated props
// (busShelter, hedgePlanter, bollardChain, motorcycle) carry several
// collider circles along their length; colliderRadius is the largest.
// Standalone helpers rainTree(THREE, opts) etc. are also exported.
// Units are metres, forward is +X for vehicles, shelters face +Z.

export const PROP_COLLIDERS = {
  rainTree:          { radius: 0.55, height: 3.2, note: 'trunk only; canopy is overhead shade' },
  palm:              { radius: 0.35, height: 3.0, note: 'trunk only' },
  hedgePlanter:      { radius: 0.85, height: 1.05, note: '3 circles along length (default 4.6 m)' },
  busShelter:        { radius: 1.05, height: 2.7, note: '3 circles along length (default 4.8 m)' },
  bollardChain:      { radius: 0.20, height: 0.9, note: 'one circle per bollard' },
  bollard:           { radius: 0.20, height: 0.9 },
  hydrant:           { radius: 0.32, height: 0.85 },
  parkedMotorcycle:  { radius: 0.55, height: 1.25, note: '2 circles, front/rear wheel' },
  parkedEscooter:    { radius: 0.35, height: 1.15, note: '2 circles along deck' },
  cafeTableUmbrella: { radius: 1.15, height: 2.5, note: 'table + chairs footprint' },
  crateStack:        { radius: 0.55, height: 1.5 },
  trafficCone:       { radius: 0.28, height: 0.75 },
  litterBin:         { radius: 0.38, height: 0.85 },
  bench:             { radius: 0.65, height: 0.9, note: '2 circles along seat' },
  streetLamp:        { radius: 0.28, height: 3.0 },
  pottedPlant:       { radius: 0.42, height: 1.1 },
  plasticStool:      { radius: 0.30, height: 0.5 },
};

const _cache = new WeakMap();

export function createKLSwarmProps(THREE, { shadows = true } = {}) {
  if (_cache.has(THREE)) return _cache.get(THREE);

  // ---- deterministic rng -------------------------------------------------
  const rng = seed => {
    let s = (seed | 0) * 9301 + 49297;
    return (a = 1, b) => {
      s = (s * 9301 + 49297) % 233280;
      const r = s / 233280;
      return b === undefined ? r * a : a + r * (b - a);
    };
  };
  const hash = (x, y, z) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };

  // ---- canvas textures (guarded so the module imports under node) -------
  function canvasTex(w, h, draw) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const barkTex = canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#5d4a38'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = ['#4a3828', '#6e5942', '#7d6a4f', '#3e2f22'][i % 4];
      g.globalAlpha = 0.35 + (i % 5) * 0.1;
      const x = (i * 37) % w; g.fillRect(x, (i * 53) % h, 3 + (i % 4), 30 + (i % 7) * 18);
    }
    g.globalAlpha = 0.5; g.fillStyle = '#5f7350'; // moss at base
    for (let i = 0; i < 26; i++) g.fillRect((i * 41) % w, h - 8 - (i % 6) * 7, 9, 5);
    g.globalAlpha = 1;
  });
  if (barkTex) { barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; }
  const frondTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#4a6b2f'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 4); g.stroke();
    for (let i = 0; i < 34; i++) {
      const t = i / 34, y = h - t * (h - 14), len = (1 - t * 0.6) * w * 0.5;
      for (const dir of [-1, 1]) {
        g.strokeStyle = ['#3f7d34', '#4c8a3a', '#356b2b', '#5a9a42'][i % 4];
        g.lineWidth = 7.5 - t * 3.5;
        g.beginPath(); g.moveTo(w / 2, y);
        g.quadraticCurveTo(w / 2 + dir * len * 0.6, y - len * 0.34, w / 2 + dir * len, y - len * 0.16);
        g.stroke();
      }
    }
  });
  const posterTex = canvasTex(256, 340, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0e6e8c'); grad.addColorStop(1, '#123a5e');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w * 0.72, 74, 40, 0, 7); g.fill();
    g.fillStyle = '#0b2c47';
    for (let i = 0; i < 7; i++) g.fillRect(8 + i * 36, h - 90 - (i % 3) * 44, 28, 90 + (i % 3) * 44);
    g.fillStyle = '#ffffff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'left';
    g.fillText('KL', 18, 62); g.font = 'bold 25px sans-serif';
    g.fillText('JOM NAIK BAS', 18, 100);
    g.font = '17px sans-serif'; g.fillStyle = '#cfe8f5';
    g.fillText('rapidKL · MRT · LRT', 18, 128);
  });
  const basTex = canvasTex(192, 192, (g, w, h) => {
    g.fillStyle = '#14532d'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'bold 58px sans-serif'; g.fillText('BAS', w / 2, 86);
    g.font = 'bold 27px sans-serif'; g.fillText('BUS STOP', w / 2, 132);
  });
  const umbrellaTex = canvasTex(256, 64, (g, w, h) => {
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#f4ead2' : '#c63a2e'; g.fillRect(i * w / 12, 0, w / 12 + 1, h); }
  });
  if (umbrellaTex) umbrellaTex.wrapS = THREE.RepeatWrapping;

  // ---- shared materials ---------------------------------------------------
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...o });
  const M = {
    bark: std(0xe2d2ba, { map: barkTex || null, roughness: 1 }),
    trunkDark: std(0x4c3a2a, { roughness: 1 }),
    palmTrunk: std(0x8d7a5e, { roughness: 1 }),
    leaf: [0x2a5524, 0x33632b, 0x3d7231, 0x4a8138, 0x5c9440].map(c =>
      std(c, { roughness: 1, flatShading: true })),
    leafDark: std(0x24491f, { roughness: 1, flatShading: true }),
    hedge: std(0x35632c, { roughness: 1, flatShading: true }),
    hedgeLight: std(0x4d8438, { roughness: 1, flatShading: true }),
    frond: std(0xffffff, { map: frondTex || null, alphaTest: frondTex ? 0.35 : 0,
      side: THREE.DoubleSide, roughness: 1, color: frondTex ? 0xffffff : 0x3f7d34 }),
    frondDead: std(0x7d6438, { side: THREE.DoubleSide, roughness: 1 }),
    concrete: std(0xb9b3a4, { roughness: 0.95 }),
    concreteDark: std(0x8f8a7c, { roughness: 0.95 }),
    soil: std(0x3d2f22, { roughness: 1 }),
    steel: std(0x9aa2a8, { roughness: 0.45, metalness: 0.75 }),
    steelDark: std(0x3c4247, { roughness: 0.55, metalness: 0.6 }),
    blackMetal: std(0x22262a, { roughness: 0.6, metalness: 0.5 }),
    chrome: std(0xd7dde2, { roughness: 0.22, metalness: 0.9 }),
    red: std(0xc22e24, { roughness: 0.55 }),
    white: std(0xf2f0e8, { roughness: 0.6 }),
    yellow: std(0xf5b921, { roughness: 0.5 }),
    blueSeat: std(0x1d5fb8, { roughness: 0.45 }),
    glass: std(0xbfe0ee, { transparent: true, opacity: 0.32, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide }),
    roofMetal: std(0x7fa5ad, { roughness: 0.4, metalness: 0.55, side: THREE.DoubleSide }),
    wood: std(0x8a6238, { roughness: 0.9 }),
    woodLight: std(0xb0824e, { roughness: 0.9 }),
    terracotta: std(0xa85a3a, { roughness: 0.95 }),
    tire: std(0x1c1e20, { roughness: 0.95 }),
    seatBlack: std(0x24262a, { roughness: 0.8 }),
    coneOrange: std(0xe8641c, { roughness: 0.75 }),
    binGreen: std(0x2e5c46, { roughness: 0.7, metalness: 0.25 }),
    lampHead: std(0xfff2cc, { emissive: 0x776633, emissiveIntensity: 0.7 }),
    poster: std(0xffffff, { map: posterTex || null, roughness: 0.6 }),
    basSign: std(0xffffff, { map: basTex || null, roughness: 0.6 }),
    umbrella: std(0xffffff, { map: umbrellaTex || null, roughness: 0.85, side: THREE.DoubleSide }),
    plastic: [0x2456a8, 0xc63a2e, 0x2e8a5a, 0xe8a41c].map(c => std(c, { roughness: 0.55 })),
  };

  // ---- small geometry helpers (shared geo cache) --------------------------
  const geoCache = new Map();
  const cached = (key, make) => {
    if (!geoCache.has(key)) geoCache.set(key, make());
    return geoCache.get(key);
  };
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadows; m.receiveShadow = true;
    parent.add(m); return m;
  }
  const box = (p, w, h, d, mat, x, y, z, ry = 0) => {
    const m = mesh(p, cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), mat, x, y, z);
    m.rotation.y = ry; return m;
  };
  const cyl = (p, rt, rb, h, mat, x, y, z, seg = 12) =>
    mesh(p, cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat, x, y, z);
  const sph = (p, r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = mesh(p, cached(`s${r}`, () => new THREE.SphereGeometry(r, 14, 10)), mat, x, y, z);
    m.scale.set(sx, sy, sz); return m;
  };
  // cylinder stretched between two points (branches, rails, stems…)
  const _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3(), _mid = new THREE.Vector3();
  function tube(p, a, b, r0, r1, mat, seg = 7) {
    _dir.subVectors(b, a);
    const len = _dir.length();
    const m = mesh(p, new THREE.CylinderGeometry(r1, r0, len, seg), mat);
    _mid.addVectors(a, b).multiplyScalar(0.5); m.position.copy(_mid);
    m.quaternion.setFromUnitVectors(_up, _dir.normalize());
    return m;
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // displaced icosahedron blob variants for canopies / hedges (cached)
  function blobGeo(variant, detail = 1) {
    return cached(`blob${variant},${detail}`, () => {
      const g = new THREE.IcosahedronGeometry(1, detail);
      const pos = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const n = 0.82 + hash(v.x * 3 + variant * 9, v.y * 3, v.z * 3) * 0.36;
        v.multiplyScalar(n); pos.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals(); return g;
    });
  }
  function blob(p, mat, x, y, z, sx, sy, sz, variant, ry = 0) {
    const m = mesh(p, blobGeo(variant), mat, x, y, z);
    m.scale.set(sx, sy, sz); m.rotation.y = ry; return m;
  }
  // bent, drooping palm frond plane (alpha leaflets), origin at crown,
  // extends +Y then droops toward +Z; caller rotates around Y / tilts.
  function frondGeo() {
    return cached('frond', () => {
      const g = new THREE.PlaneGeometry(1.55, 3.9, 1, 10);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) + 1.95, t = y / 3.9;
        pos.setY(i, y * (1 - 0.34 * t * t));
        pos.setZ(i, 1.55 * t * t);
        pos.setX(i, pos.getX(i) * (1 - 0.55 * t));
      }
      g.computeVertexNormals(); return g;
    });
  }

  // ---- group scaffolding --------------------------------------------------
  function begin(kind, opts = {}) {
    const g = new THREE.Group();
    g.name = `kl-prop-${kind}`;
    const meta = PROP_COLLIDERS[kind] || { radius: 0.5, height: 1 };
    g.userData = {
      kind, colliderRadius: meta.radius,
      colliders: [{ x: 0, z: 0, r: meta.radius, height: meta.height }],
    };
    const { x = 0, z = 0, y = 0, rotY = 0, scale = 1, parent = null } = opts;
    g.position.set(x, y, z); g.rotation.y = rotY;
    if (scale !== 1) g.scale.setScalar(scale);
    if (parent) parent.add(g);
    return g;
  }
  const setColliders = (g, list) => {
    g.userData.colliders = list;
    g.userData.colliderRadius = Math.max(...list.map(c => c.r));
  };

  // =======================================================================
  // RAIN TREE — mature Samanea: buttressed trunk, radiating limbs, broad
  // flat umbrella canopy in layered blobs, sunlit dapple clusters on top,
  // darker underside, soil pit + concrete ring. ~10 m tall, ~12 m canopy.
  // =======================================================================
  function rainTree(opts = {}) {
    const g = begin('rainTree', opts);
    const rnd = rng(opts.seed ?? 1);
    const H = opts.height ?? rnd(8.6, 11);          // overall height
    const trunkH = H * 0.42, lean = rnd(-0.05, 0.05);
    // planter ring + soil pit + fallen-leaf litter disc
    cyl(g, 1.05, 1.15, 0.34, M.concrete, 0, 0.17, 0, 18);
    cyl(g, 0.95, 0.95, 0.06, M.soil, 0, 0.35, 0, 18);
    const litter = cyl(g, 1.7, 1.8, 0.03, std(0x6b5a34, { roughness: 1 }), 0, 0.015, 0, 18);
    litter.castShadow = false;
    // trunk: two stacked tapers with slight lean, buttress roots
    const trunk = cyl(g, 0.34, 0.52, trunkH, M.bark, lean * trunkH * 0.5, trunkH / 2 + 0.3, 0, 11);
    trunk.rotation.z = lean;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + rnd(0.4);
      const root = box(g, 0.85, 0.75, 0.13, M.bark, Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5, -a);
      root.rotation.z = Math.cos(a) * 0.5; root.rotation.x = -Math.sin(a) * 0.5;
    }
    const crownY = trunkH + 0.3, topX = lean * trunkH;
    // main limbs radiating up/out to the umbrella rim + secondary twigs
    const limbs = 6 + Math.floor(rnd(3));
    const rimPts = [];
    for (let i = 0; i < limbs; i++) {
      const a = i / limbs * Math.PI * 2 + rnd(0.5);
      const reach = rnd(2.6, 4.1), endY = H * rnd(0.72, 0.86);
      const mid = V(topX + Math.cos(a) * reach * 0.45, crownY + (endY - crownY) * 0.55, Math.sin(a) * reach * 0.45);
      const end = V(topX + Math.cos(a) * reach, endY, Math.sin(a) * reach);
      tube(g, V(topX, crownY - 0.2, 0), mid, 0.24, 0.14, M.bark, 8);
      tube(g, mid, end, 0.14, 0.06, M.trunkDark, 7);
      rimPts.push(end);
      for (let k = 0; k < (opts.detail === 'low' ? 0 : 2); k++) { // twigs
        const ta = a + rnd(-0.7, 0.7);
        tube(g, end, V(end.x + Math.cos(ta) * rnd(0.8, 1.5), end.y + rnd(0.3, 0.8),
          end.z + Math.sin(ta) * rnd(0.8, 1.5)), 0.05, 0.02, M.trunkDark, 5);
      }
    }
    // canopy: dark underside disc-layer, mid ring blobs, flat top layer
    const canopyY = H * 0.84, R = opts.canopyRadius ?? rnd(4.6, 6.2);
    blob(g, M.leafDark, topX, canopyY - 0.85, 0, R * 0.92, 0.85, R * 0.92, 0, rnd(3));
    blob(g, M.leaf[1], topX, canopyY - 0.1, 0, R * 0.78, 1.15, R * 0.78, 1, rnd(3));
    const ring = 9;
    for (let i = 0; i < ring; i++) {
      const a = i / ring * Math.PI * 2 + rnd(0.35), rr = R * rnd(0.62, 0.8);
      const s = R * rnd(0.34, 0.44);
      blob(g, M.leaf[i % 4], topX + Math.cos(a) * rr, canopyY + rnd(-0.65, 0.3),
        Math.sin(a) * rr, s, s * 0.62, s, i % 5, rnd(3));
    }
    for (let i = 0; i < 6; i++) { // upper layer, flatter umbrella top
      const a = i / 6 * Math.PI * 2 + rnd(0.6), rr = R * rnd(0.15, 0.45);
      const s = R * rnd(0.36, 0.48);
      blob(g, M.leaf[(i + 2) % 5], topX + Math.cos(a) * rr, canopyY + rnd(0.55, 0.95),
        Math.sin(a) * rr, s, s * 0.45, s, (i + 2) % 5, rnd(3));
    }
    // dapple: small sunlit leaf clusters sprinkled on the top surface
    for (let i = 0; i < (opts.detail === 'low' ? 8 : 26); i++) {
      const a = rnd(Math.PI * 2), rr = R * Math.sqrt(rnd()) * 0.92;
      const s = rnd(0.35, 0.8);
      blob(g, M.leaf[4], topX + Math.cos(a) * rr,
        canopyY + 0.75 + (1 - rr / R) * 0.75 + rnd(0.25), Math.sin(a) * rr,
        s, s * 0.5, s, i % 5, rnd(3));
    }
    // a few hanging seed pods / vines at the rim
    for (let i = 0; i < (opts.detail === 'low' ? 0 : 7); i++) {
      const p = rimPts[i % rimPts.length];
      tube(g, V(p.x, p.y - 0.5, p.z), V(p.x + rnd(-0.2, 0.2), p.y - rnd(1.1, 1.9), p.z + rnd(-0.2, 0.2)),
        0.02, 0.012, M.leafDark, 4);
    }
    return g;
  }

  // =======================================================================
  // PALM — KLCC/Pavilion royal palm: ringed, gently curving trunk,
  // green crownshaft, coconut cluster, 12 drooping alpha fronds,
  // dead-frond skirt. ~8.5 m.
  // =======================================================================
  function palm(opts = {}) {
    const g = begin('palm', opts);
    const rnd = rng(opts.seed ?? 2);
    const H = opts.height ?? rnd(7.4, 9.6);
    const bend = rnd(0.25, 0.85), bendA = rnd(Math.PI * 2);
    cyl(g, 0.85, 0.95, 0.3, M.concrete, 0, 0.15, 0, 16);      // planter ring
    cyl(g, 0.76, 0.76, 0.05, M.soil, 0, 0.31, 0, 16);
    // segmented trunk following a quadratic bend, ring texture via bands
    const segs = 9; let prev = V(0, 0.25, 0);
    for (let i = 1; i <= segs; i++) {
      const t = i / segs, y = 0.25 + t * (H - 1.1);
      const off = bend * t * t;
      const p = V(Math.cos(bendA) * off, y, Math.sin(bendA) * off);
      tube(g, prev, p, 0.21 - t * 0.07, 0.20 - t * 0.07, M.palmTrunk, 9);
      const ringM = mesh(g, cached('pring', () => new THREE.TorusGeometry(0.2, 0.011, 6, 14)),
        M.trunkDark, p.x, p.y, p.z);
      ringM.rotation.x = Math.PI / 2; ringM.scale.setScalar(1 - t * 0.3);
      prev = p;
    }
    const top = prev.clone();
    cyl(g, 0.17, 0.2, 0.85, std(0x5d8a4a, { roughness: 0.8 }), top.x, top.y + 0.4, top.z, 10); // crownshaft
    const crown = V(top.x, top.y + 0.85, top.z);
    for (let i = 0; i < 7; i++) { // coconuts
      const a = i / 7 * Math.PI * 2;
      sph(g, 0.11, std(0x7a8a3a, { roughness: 0.9 }),
        crown.x + Math.cos(a) * 0.2, crown.y - 0.22, crown.z + Math.sin(a) * 0.2);
    }
    const fronds = opts.detail === 'low' ? 10 : 15;
    for (let i = 0; i < fronds; i++) {
      const a = i / fronds * Math.PI * 2 + rnd(0.3);
      const holder = new THREE.Group();
      holder.position.copy(crown); holder.rotation.y = a;
      holder.rotation.x = rnd(0.18, 0.78);            // tilt out/down variety
      const f = mesh(holder, frondGeo(), M.frond);
      f.scale.setScalar(rnd(1.05, 1.38));
      g.add(holder);
    }
    for (let i = 0; i < 6; i++) { // dead skirt
      const a = i / 6 * Math.PI * 2 + rnd(0.5);
      const holder = new THREE.Group();
      holder.position.set(crown.x, crown.y - 0.35, crown.z);
      holder.rotation.y = a; holder.rotation.x = rnd(1.9, 2.4);
      const f = mesh(holder, frondGeo(), M.frondDead);
      f.scale.set(0.45, 0.34, 0.45); f.castShadow = false;
      g.add(holder);
    }
    return g;
  }

  // =======================================================================
  // HEDGE PLANTER — concrete planter, trimmed hedge (displaced blobs +
  // speckle), low black fencing along the front. Length along X.
  // =======================================================================
  function hedgePlanter(opts = {}) {
    const g = begin('hedgePlanter', opts);
    const rnd = rng(opts.seed ?? 3);
    const L = opts.length ?? 4.6, fence = opts.fence !== false;
    box(g, L, 0.42, 1.15, M.concrete, 0, 0.21, 0);
    box(g, L + 0.14, 0.1, 1.29, M.concreteDark, 0, 0.45, 0);   // rim
    box(g, L - 0.15, 0.06, 0.98, M.soil, 0, 0.5, 0);
    const blobs = Math.max(3, Math.round(L / 0.78));
    for (let i = 0; i < blobs; i++) {
      const x = -L / 2 + (i + 0.5) * (L / blobs);
      blob(g, i % 2 ? M.hedge : M.leaf[1], x, 0.84, rnd(-0.05, 0.05),
        L / blobs * 0.66, 0.36, 0.52, i % 5, rnd(3));
    }
    for (let i = 0; i < Math.round(L * (opts.detail === 'low' ? 3 : 8)); i++) { // sunlit speckle
      const s = rnd(0.09, 0.2);
      blob(g, M.hedgeLight, rnd(-L / 2, L / 2), rnd(0.95, 1.28), rnd(-0.42, 0.42),
        s, s * 0.7, s, i % 5, rnd(3));
    }
    if (fence) {
      const z = 0.78, posts = Math.max(2, Math.round(L / 1.5) + 1);
      for (let i = 0; i < posts; i++) {
        const x = -L / 2 + i * (L / (posts - 1));
        cyl(g, 0.035, 0.04, 0.78, M.blackMetal, x, 0.39, z, 8);
        sph(g, 0.05, M.blackMetal, x, 0.8, z);
      }
      for (const y of [0.72, 0.38]) {
        const rail = cyl(g, 0.025, 0.025, L, M.blackMetal, 0, y, z, 7);
        rail.rotation.z = Math.PI / 2;
      }
      const bars = opts.detail === 'low' ? 0 : Math.round(L / 0.28);
      for (let i = 0; i <= bars; i++)
        cyl(g, 0.012, 0.012, 0.66, M.blackMetal, -L / 2 + i * (L / bars), 0.4, z, 5);
    }
    const n = Math.max(2, Math.round(L / 1.6));
    setColliders(g, Array.from({ length: n }, (_, i) => ({
      x: -L / 2 + (i + 0.5) * (L / n), z: 0, r: 0.85, height: 1.05,
    })));
    return g;
  }

  // =======================================================================
  // BUS SHELTER — curved translucent/metal roof on steel posts, glass
  // back + side, row of blue moulded seats, ad panel, BAS sign.
  // Length along X, open front faces +Z.
  // =======================================================================
  function busShelter(opts = {}) {
    const g = begin('busShelter', opts);
    const L = opts.length ?? 4.8, seats = opts.seats ?? 4;
    box(g, L + 0.5, 0.09, 2.1, M.concrete, 0, 0.045, 0);        // pad
    for (const sx of [-L / 2 + 0.25, 0, L / 2 - 0.25]) {
      cyl(g, 0.055, 0.065, 2.5, M.steel, sx, 1.25, -0.72, 10);  // back posts
      cyl(g, 0.055, 0.065, 2.42, M.steel, sx, 1.21, 0.78, 10);  // front posts
    }
    // curved roof: arc strip across Z, extruded along X
    {
      const R = 2.0, half = 0.62, seg = 14, pos = [], idx = [], uv = [];
      for (let i = 0; i <= seg; i++) {
        const a = -half + (i / seg) * half * 2;
        const z = Math.sin(a) * R, y = 2.34 + (Math.cos(a) - Math.cos(half)) * R;
        pos.push(-L / 2 - 0.25, y, z, L / 2 + 0.25, y, z);
        uv.push(0, i / seg, 1, i / seg);
        if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      mesh(g, geo, M.roofMetal);
      for (const sx of [-L / 2 - 0.25, L / 2 + 0.25]) // arc edge beams
        for (let i = 0; i < seg; i++) {
          const a0 = -half + (i / seg) * half * 2, a1 = -half + ((i + 1) / seg) * half * 2;
          tube(g, V(sx, 2.34 + (Math.cos(a0) - Math.cos(half)) * R, Math.sin(a0) * R),
            V(sx, 2.34 + (Math.cos(a1) - Math.cos(half)) * R, Math.sin(a1) * R),
            0.035, 0.035, M.steelDark, 6);
        }
    }
    const back = box(g, L - 0.2, 1.85, 0.04, M.glass, 0, 1.28, -0.72);
    back.castShadow = false;
    box(g, L - 0.2, 0.07, 0.07, M.steel, 0, 2.22, -0.72);       // glass rails
    box(g, L - 0.2, 0.07, 0.07, M.steel, 0, 0.36, -0.72);
    const side = box(g, 0.04, 1.85, 1.45, M.glass, -L / 2 + 0.25, 1.28, 0);
    side.castShadow = false;
    // blue moulded seats on a beam
    const beam = cyl(g, 0.045, 0.045, L - 1.1, M.steel, -0.25, 0.42, -0.42, 9);
    beam.rotation.z = Math.PI / 2;
    for (let i = 0; i < seats; i++) {
      const x = -0.25 - (seats - 1) * 0.31 + i * 0.62;
      const seat = box(g, 0.54, 0.07, 0.46, M.blueSeat, x, 0.52, -0.3);
      seat.rotation.x = -0.1;
      const backr = box(g, 0.54, 0.52, 0.07, M.blueSeat, x, 0.82, -0.55);
      backr.rotation.x = 0.16;
      box(g, 0.1, 0.2, 0.3, M.steelDark, x, 0.38, -0.42);       // bracket
    }
    // ad panel at right end + BAS sign on front post
    box(g, 0.95, 1.7, 0.1, M.steelDark, L / 2 - 0.62, 1.15, -0.45);
    const poster = box(g, 0.82, 1.5, 0.03, M.poster, L / 2 - 0.62, 1.18, -0.39);
    poster.castShadow = false;
    const sign = box(g, 0.52, 0.52, 0.04, M.basSign, L / 2 + 0.42, 2.15, 0.78);
    sign.castShadow = false;
    cyl(g, 0.035, 0.045, 2.4, M.steel, L / 2 + 0.42, 1.2, 0.78, 8);
    setColliders(g, [-L / 3, 0, L / 3].map(x => ({ x, z: -0.1, r: 1.05, height: 2.7 })));
    return g;
  }

  // =======================================================================
  // BOLLARDS — steel/black, red band + white reflective stripe, domed
  // cap, base plate; bollardChain links them with sagging chains.
  // =======================================================================
  function bollardOne(p, x, z) {
    cyl(p, 0.17, 0.19, 0.05, M.steelDark, x, 0.025, z, 12);     // base plate
    cyl(p, 0.105, 0.115, 0.82, M.steelDark, x, 0.46, z, 14);
    cyl(p, 0.112, 0.112, 0.17, M.red, x, 0.68, z, 14);          // red band
    cyl(p, 0.113, 0.113, 0.05, M.white, x, 0.565, z, 14);       // reflective stripe
    sph(p, 0.105, M.steelDark, x, 0.87, z, 1, 0.55, 1);         // dome cap
    const eye = mesh(p, cached('eye', () => new THREE.TorusGeometry(0.045, 0.013, 6, 12)),
      M.steel, x, 0.78, z);
    eye.rotation.y = Math.PI / 2;
  }
  function bollard(opts = {}) {
    const g = begin('bollard', opts);
    bollardOne(g, 0, 0);
    return g;
  }
  function bollardChain(opts = {}) {
    const g = begin('bollardChain', opts);
    const count = opts.count ?? 5, spacing = opts.spacing ?? 1.6;
    const xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * spacing);
    xs.forEach(x => bollardOne(g, x, 0));
    if (opts.chain !== false) {
      for (let i = 0; i < count - 1; i++) {
        const a = V(xs[i] + 0.1, 0.78, 0), b = V(xs[i + 1] - 0.1, 0.78, 0);
        const pts = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          pts.push(V(a.x + (b.x - a.x) * t, 0.78 - Math.sin(t * Math.PI) * 0.22, 0));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        mesh(g, new THREE.TubeGeometry(curve, 20, 0.021, 6), M.steelDark);
        for (let k = 1; k < 9; k++) { // visible links
          const p = curve.getPoint(k / 9);
          const link = mesh(g, cached('link', () => new THREE.TorusGeometry(0.038, 0.011, 5, 10)),
            M.steel, p.x, p.y, p.z);
          link.rotation.set(k % 2 ? Math.PI / 2 : 0, 0.5, 0);
          link.castShadow = false;
        }
      }
    }
    setColliders(g, xs.map(x => ({ x, z: 0, r: 0.2, height: 0.9 })));
    return g;
  }

  // =======================================================================
  // HYDRANT — KL yellow pillar hydrant: flange base, side caps with
  // chains, domed top, operating nut.
  // =======================================================================
  function hydrant(opts = {}) {
    const g = begin('hydrant', opts);
    cyl(g, 0.26, 0.3, 0.09, M.yellow, 0, 0.045, 0, 14);         // flange
    cyl(g, 0.16, 0.19, 0.52, M.yellow, 0, 0.35, 0, 14);         // body
    cyl(g, 0.185, 0.185, 0.07, M.red, 0, 0.6, 0, 14);           // red collar
    sph(g, 0.16, M.yellow, 0, 0.66, 0, 1, 0.8, 1);              // dome
    cyl(g, 0.055, 0.055, 0.1, M.steelDark, 0, 0.82, 0, 6);      // nut
    for (const dir of [-1, 1]) {                                 // side outlets
      const cap = cyl(g, 0.095, 0.095, 0.13, M.yellow, dir * 0.2, 0.44, 0, 12);
      cap.rotation.z = Math.PI / 2;
      const face = cyl(g, 0.07, 0.07, 0.04, M.steelDark, dir * 0.27, 0.44, 0, 6);
      face.rotation.z = Math.PI / 2;
      tube(g, V(dir * 0.24, 0.38, 0.05), V(dir * 0.1, 0.16, 0.13), 0.012, 0.012, M.steelDark, 5);
    }
    const front = cyl(g, 0.11, 0.11, 0.12, M.yellow, 0, 0.4, 0.2, 12);
    front.rotation.x = Math.PI / 2;
    return g;
  }

  // =======================================================================
  // PARKED MOTORCYCLE — kapchai underbone: step-through leg shield,
  // long seat, mirrors, chrome exhaust, side-stand lean, optional
  // delivery top box. Forward +X, ~1.9 m long.
  // =======================================================================
  function wheel(p, x, r, wdt) {
    const tire = mesh(p, new THREE.TorusGeometry(r - wdt / 2, wdt / 2, 9, 22), M.tire, x, r, 0);
    const hub = cyl(p, 0.055, 0.055, 0.07, M.steel, x, r, 0, 10);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const sp = box(p, (r - 0.05) * 2, 0.028, 0.02, M.steel, x, r, 0);
      sp.rotation.z = i / 5 * Math.PI;
    }
    return tire;
  }
  function parkedMotorcycle(opts = {}) {
    const g = begin('parkedMotorcycle', opts);
    const rnd = rng(opts.seed ?? 4);
    const bodyMat = opts.color ? std(opts.color, { roughness: 0.35, metalness: 0.15 })
      : std([0xb83a2e, 0x2456a8, 0xd86a1e, 0x2e8a5a, 0xe8e4da][Math.floor(rnd(5))],
        { roughness: 0.35, metalness: 0.15 });
    const bike = new THREE.Group();
    bike.rotation.x = 0.13; bike.position.y = 0.02;              // stand lean
    g.add(bike);
    wheel(bike, 0.66, 0.31, 0.11);
    wheel(bike, -0.66, 0.30, 0.12);
    // front fork + fender + leg shield
    tube(bike, V(0.66, 0.31, 0.05), V(0.44, 0.98, 0.04), 0.028, 0.024, M.chrome, 7);
    tube(bike, V(0.66, 0.31, -0.05), V(0.44, 0.98, -0.04), 0.028, 0.024, M.chrome, 7);
    const fender = mesh(bike, new THREE.TorusGeometry(0.35, 0.045, 7, 14, 1.7), bodyMat, 0.66, 0.31, 0);
    fender.rotation.z = 0.7; fender.scale.z = 1.6;
    const shield = box(bike, 0.16, 0.72, 0.42, bodyMat, 0.4, 0.62, 0);
    shield.rotation.z = -0.28;
    box(bike, 0.5, 0.06, 0.34, M.seatBlack, 0.08, 0.3, 0);       // floorboard
    const spine = box(bike, 0.72, 0.3, 0.3, bodyMat, -0.18, 0.52, 0);
    spine.rotation.z = 0.1;
    const seat = box(bike, 0.82, 0.13, 0.34, M.seatBlack, -0.34, 0.82, 0);
    seat.rotation.z = 0.05;
    const tail = box(bike, 0.42, 0.26, 0.3, bodyMat, -0.72, 0.66, 0);
    tail.rotation.z = 0.22;
    box(bike, 0.06, 0.1, 0.18, M.red, -0.94, 0.72, 0);           // tail light
    box(bike, 0.03, 0.17, 0.26, M.white, -0.97, 0.5, 0);         // plate
    // handlebar, headlamp, mirrors
    tube(bike, V(0.44, 0.95, 0), V(0.38, 1.1, 0), 0.03, 0.03, M.steelDark, 7);
    const bar = cyl(bike, 0.022, 0.022, 0.58, M.chrome, 0.38, 1.12, 0, 8);
    bar.rotation.x = Math.PI / 2;
    for (const dir of [-1, 1]) {
      const grip = cyl(bike, 0.032, 0.032, 0.13, M.seatBlack, 0.38, 1.12, dir * 0.26, 8);
      grip.rotation.x = Math.PI / 2;
      tube(bike, V(0.38, 1.12, dir * 0.18), V(0.34, 1.34, dir * 0.3), 0.011, 0.011, M.steelDark, 5);
      const mir = box(bike, 0.04, 0.11, 0.16, M.blackMetal, 0.33, 1.37, dir * 0.32);
      mir.rotation.y = dir * 0.25;
    }
    const lamp = cyl(bike, 0.085, 0.07, 0.1, M.chrome, 0.5, 1.02, 0, 12);
    lamp.rotation.z = Math.PI / 2 - 0.25;
    const lens = cyl(bike, 0.072, 0.072, 0.02, M.lampHead, 0.55, 1.03, 0, 12);
    lens.rotation.z = Math.PI / 2 - 0.25;
    // engine, swingarm, exhaust, shocks, stand
    box(bike, 0.42, 0.3, 0.3, M.steelDark, -0.08, 0.3, 0);
    tube(bike, V(-0.15, 0.32, 0.08), V(-0.66, 0.3, 0.08), 0.03, 0.03, M.steelDark, 6);
    tube(bike, V(-0.55, 0.78, 0.13), V(-0.66, 0.32, 0.1), 0.028, 0.028, M.red, 7);
    tube(bike, V(-0.55, 0.78, -0.13), V(-0.66, 0.32, -0.1), 0.028, 0.028, M.red, 7);
    const muffler = cyl(bike, 0.065, 0.075, 0.52, M.chrome, -0.52, 0.34, 0.17, 12);
    muffler.rotation.z = Math.PI / 2 - 0.08;
    tube(bike, V(0.05, 0.24, 0.12), V(-0.28, 0.32, 0.17), 0.032, 0.032, M.steel, 7);
    tube(bike, V(-0.05, 0.3, 0.12), V(-0.18, 0.02, 0.34), 0.018, 0.018, M.steelDark, 6); // side stand
    if (opts.topBox !== false && rnd() < 0.75) {                  // delivery box
      box(bike, 0.3, 0.05, 0.34, M.steelDark, -0.82, 0.88, 0);    // rack
      const tb = box(bike, 0.4, 0.38, 0.4,
        std([0x2e8a5a, 0xe8641c, 0x2456a8][Math.floor(rnd(3))], { roughness: 0.6 }),
        -0.86, 1.1, 0);
      box(bike, 0.42, 0.06, 0.42, M.seatBlack, -0.86, 1.31, 0);
      tb.rotation.z = 0.02;
    }
    setColliders(g, [
      { x: 0.55, z: 0, r: 0.5, height: 1.25 },
      { x: -0.55, z: 0, r: 0.55, height: 1.25 },
    ]);
    return g;
  }

  // E-SCOOTER parked on sidewalk: deck, stem, small wheels, rear fender.
  function parkedEscooter(opts = {}) {
    const g = begin('parkedEscooter', opts);
    const rnd = rng(opts.seed ?? 5);
    const accent = std([0x2e9e6b, 0xe8641c, 0x2456a8][Math.floor(rnd(3))], { roughness: 0.5 });
    const sc = new THREE.Group(); sc.rotation.x = 0.06; g.add(sc);
    wheel(sc, 0.44, 0.115, 0.07);
    wheel(sc, -0.44, 0.115, 0.07);
    box(sc, 0.82, 0.055, 0.17, M.seatBlack, -0.02, 0.17, 0);     // deck
    box(sc, 0.82, 0.02, 0.13, accent, -0.02, 0.205, 0);          // grip strip
    tube(sc, V(0.42, 0.14, 0), V(0.34, 1.08, 0), 0.028, 0.024, M.steelDark, 8); // stem
    const bar = cyl(sc, 0.02, 0.02, 0.46, M.steelDark, 0.33, 1.12, 0, 8);
    bar.rotation.x = Math.PI / 2;
    for (const dir of [-1, 1]) {
      const grip = cyl(sc, 0.03, 0.03, 0.12, M.seatBlack, 0.33, 1.12, dir * 0.19, 8);
      grip.rotation.x = Math.PI / 2;
    }
    box(sc, 0.09, 0.05, 0.14, M.blackMetal, 0.35, 1.15, 0);      // display
    const fender = mesh(sc, new THREE.TorusGeometry(0.14, 0.03, 6, 12, 1.9), accent, -0.44, 0.115, 0);
    fender.rotation.z = 0.5; fender.scale.z = 1.4;
    box(sc, 0.05, 0.04, 0.1, M.red, -0.58, 0.2, 0);              // rear light
    tube(sc, V(-0.1, 0.15, 0.06), V(-0.2, 0.01, 0.2), 0.012, 0.012, M.steelDark, 5);
    setColliders(g, [
      { x: 0.35, z: 0, r: 0.32, height: 1.15 },
      { x: -0.35, z: 0, r: 0.32, height: 1.15 },
    ]);
    return g;
  }

  // =======================================================================
  // CAFE TABLE + UMBRELLA — mamak set: striped umbrella, round table,
  // plastic chairs, cups/plates. Chairs at seeded angles.
  // =======================================================================
  function plasticChair(p, x, z, ry, mat) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; p.add(c);
    box(c, 0.44, 0.045, 0.42, mat, 0, 0.45, 0);
    for (let i = 0; i < 3; i++) {
      const slat = box(c, 0.42, 0.09, 0.035, mat, 0, 0.66 + i * 0.14, -0.22 - i * 0.025);
      slat.rotation.x = 0.14;
    }
    for (const [lx, lz] of [[-0.19, 0.18], [0.19, 0.18], [-0.19, -0.18], [0.19, -0.18]])
      tube(c, V(lx * 0.9, 0.45, lz * 0.9), V(lx * 1.12, 0, lz * 1.12), 0.024, 0.02, mat, 6);
    return c;
  }
  function cafeTableUmbrella(opts = {}) {
    const g = begin('cafeTableUmbrella', opts);
    const rnd = rng(opts.seed ?? 6);
    cyl(g, 0.34, 0.38, 0.09, M.concreteDark, 0, 0.045, 0, 14);   // umbrella base
    cyl(g, 0.028, 0.032, 2.35, M.wood, 0, 1.22, 0, 8);           // pole
    const canopy = mesh(g, cached('umb', () => new THREE.ConeGeometry(1.55, 0.5, 12, 1, true)),
      M.umbrella, 0, 2.28, 0);
    canopy.rotation.y = rnd(3);
    sph(g, 0.05, M.wood, 0, 2.58, 0);                            // finial
    for (let i = 0; i < 8; i++) {                                 // ribs
      const a = i / 8 * Math.PI * 2;
      tube(g, V(0, 2.42, 0), V(Math.cos(a) * 1.5, 2.06, Math.sin(a) * 1.5), 0.011, 0.011, M.wood, 4);
    }
    cyl(g, 0.52, 0.52, 0.04, M.white, 0, 0.74, 0, 20);           // table top
    cyl(g, 0.035, 0.035, 0.7, M.steelDark, 0, 0.37, 0, 8);
    cyl(g, 0.3, 0.34, 0.04, M.steelDark, 0, 0.02, 0, 14);
    for (let i = 0; i < 3; i++) {                                 // cups + plates
      const a = rnd(Math.PI * 2), rr = rnd(0.18, 0.38);
      cyl(g, 0.045, 0.035, 0.07, M.plastic[i % 4], Math.cos(a) * rr, 0.8, Math.sin(a) * rr, 10);
      cyl(g, 0.11, 0.09, 0.02, M.white, Math.cos(a + 1) * rr, 0.77, Math.sin(a + 1) * rr, 14);
    }
    const chairs = opts.chairs ?? 3;
    for (let i = 0; i < chairs; i++) {
      const a = i / chairs * Math.PI * 2 + rnd(0.5);
      plasticChair(g, Math.cos(a) * 0.92, Math.sin(a) * 0.92, -a - Math.PI / 2 + rnd(-0.3, 0.3),
        M.plastic[Math.floor(rnd(4))]);
    }
    return g;
  }

  // =======================================================================
  // CRATE STACK — slatted plastic crates (blue/red/green) stacked with
  // slight rotation, bottles in the top crate, stool + potted plant
  // companions at the threshold.
  // =======================================================================
  function crateOne(p, x, y, z, ry, mat) {
    const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; p.add(c);
    const W = 0.58, D = 0.42, H = 0.34;
    box(c, W, 0.035, D, mat, 0, 0.02, 0);                        // base
    box(c, W + 0.03, 0.055, 0.05, mat, 0, H - 0.028, D / 2 - 0.01); // top rim frame
    box(c, W + 0.03, 0.055, 0.05, mat, 0, H - 0.028, -D / 2 + 0.01);
    box(c, 0.05, 0.055, D + 0.03, mat, W / 2 - 0.01, H - 0.028, 0);
    box(c, 0.05, 0.055, D + 0.03, mat, -W / 2 + 0.01, H - 0.028, 0);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      box(c, 0.05, H, 0.05, mat, cx * (W / 2 - 0.025), H / 2, cz * (D / 2 - 0.025));
    for (const ySlat of [0.11, 0.2]) {                            // side slats (gaps show)
      box(c, W, 0.05, 0.025, mat, 0, ySlat, D / 2 - 0.012);
      box(c, W, 0.05, 0.025, mat, 0, ySlat, -D / 2 + 0.012);
      box(c, 0.025, 0.05, D, mat, W / 2 - 0.012, ySlat, 0);
      box(c, 0.025, 0.05, D, mat, -W / 2 + 0.012, ySlat, 0);
    }
    for (let i = -2; i <= 2; i++) {                               // vertical ribs
      box(c, 0.035, H - 0.08, 0.02, mat, i * W / 5.2, H / 2, D / 2 - 0.01);
      box(c, 0.035, H - 0.08, 0.02, mat, i * W / 5.2, H / 2, -D / 2 + 0.01);
    }
    return c;
  }
  function crateStack(opts = {}) {
    const g = begin('crateStack', opts);
    const rnd = rng(opts.seed ?? 7);
    const n = opts.count ?? 3;
    let y = 0;
    for (let i = 0; i < n; i++) {
      crateOne(g, rnd(-0.03, 0.03), y, rnd(-0.03, 0.03), rnd(-0.14, 0.14),
        M.plastic[Math.floor(rnd(4))]);
      y += 0.345;
    }
    if (opts.bottles !== false) {                                 // bottles in top crate
      for (let i = 0; i < 8; i++) {
        const bx = -0.2 + (i % 4) * 0.13, bz = i < 4 ? -0.1 : 0.1;
        cyl(g, 0.04, 0.042, 0.2, std([0x7a4a1e, 0x2e6b46, 0xd8d2c2][i % 3],
          { roughness: 0.3 }), bx, y + 0.06, bz, 9);
        cyl(g, 0.016, 0.03, 0.09, M.steelDark, bx, y + 0.2, bz, 8);
      }
    }
    // leaning spare crate + cardboard box beside the stack
    const spare = crateOne(g, 0.62, 0.02, 0.18, 0.5, M.plastic[Math.floor(rnd(4))]);
    spare.rotation.z = 0.1;
    const card = box(g, 0.5, 0.42, 0.5, std(0xb08d5a, { roughness: 1 }), -0.6, 0.21, 0.24, 0.35);
    box(g, 0.52, 0.03, 0.2, std(0x9a7a4c, { roughness: 1 }), -0.6, 0.44, 0.24, 0.35);
    card.castShadow = true;
    setColliders(g, [{ x: 0, z: 0, r: 0.55, height: Math.max(0.6, y) }]);
    return g;
  }

  // ---- bonus street furniture (bins / benches / lamps / cones / pots) ---
  function trafficCone(opts = {}) {
    const g = begin('trafficCone', opts);
    box(g, 0.4, 0.04, 0.4, M.coneOrange, 0, 0.02, 0, (opts.seed ?? 0) * 0.4);
    cyl(g, 0.035, 0.19, 0.72, M.coneOrange, 0, 0.4, 0, 14);
    cyl(g, 0.105, 0.145, 0.18, M.white, 0, 0.44, 0, 14);         // reflective band
    cyl(g, 0.045, 0.06, 0.07, M.coneOrange, 0, 0.74, 0, 10);
    return g;
  }
  function litterBin(opts = {}) {
    const g = begin('litterBin', opts);
    cyl(g, 0.3, 0.26, 0.78, M.binGreen, 0, 0.42, 0, 16);
    const rim = mesh(g, cached('binrim', () => new THREE.TorusGeometry(0.3, 0.03, 7, 18)),
      M.steelDark, 0, 0.82, 0);
    rim.rotation.x = Math.PI / 2;
    const mouth = cyl(g, 0.26, 0.26, 0.03, M.seatBlack, 0, 0.8, 0, 16);
    mouth.castShadow = false;
    for (let i = 0; i < 3; i++) {
      const band = mesh(g, cached(`binb${i}`, () => new THREE.TorusGeometry(0.295 - i * 0.012, 0.014, 6, 18)),
        M.steel, 0, 0.22 + i * 0.24, 0);
      band.rotation.x = Math.PI / 2;
    }
    cyl(g, 0.32, 0.34, 0.06, M.concreteDark, 0, 0.03, 0, 16);
    return g;
  }
  function bench(opts = {}) {
    const g = begin('bench', opts);
    const L = opts.length ?? 1.9;
    for (let i = 0; i < 3; i++)
      box(g, L, 0.045, 0.13, M.wood, 0, 0.46, -0.17 + i * 0.16);
    for (let i = 0; i < 2; i++) {
      const slat = box(g, L, 0.13, 0.04, M.wood, 0, 0.72 + i * 0.2, -0.3 - i * 0.045);
      slat.rotation.x = 0.18;
    }
    for (const dir of [-1, 1]) {
      box(g, 0.07, 0.46, 0.55, M.blackMetal, dir * (L / 2 - 0.12), 0.23, 0);
      const arm = box(g, 0.06, 0.05, 0.6, M.blackMetal, dir * (L / 2 - 0.12), 0.66, -0.02);
      arm.rotation.x = -0.06;
      tube(g, V(dir * (L / 2 - 0.12), 0.46, -0.26), V(dir * (L / 2 - 0.12), 0.95, -0.36),
        0.03, 0.03, M.blackMetal, 6);
    }
    setColliders(g, [-L / 4, L / 4].map(x => ({ x, z: 0, r: 0.65, height: 0.9 })));
    return g;
  }
  function streetLamp(opts = {}) {
    const g = begin('streetLamp', opts);
    const H = opts.height ?? 5.8;
    cyl(g, 0.22, 0.28, 0.5, M.steelDark, 0, 0.25, 0, 12);
    cyl(g, 0.055, 0.085, H, M.steel, 0, H / 2 + 0.3, 0, 10);
    const pts = [V(0, H + 0.28, 0), V(0.5, H + 0.48, 0), V(1.15, H + 0.52, 0), V(1.6, H + 0.44, 0)];
    mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.04, 7), M.steel);
    box(g, 0.78, 0.09, 0.3, M.steelDark, 1.72, H + 0.42, 0);
    const lens = box(g, 0.66, 0.04, 0.22, M.lampHead, 1.72, H + 0.37, 0);
    lens.castShadow = false;
    return g;
  }
  function pottedPlant(opts = {}) {
    const g = begin('pottedPlant', opts);
    const rnd = rng(opts.seed ?? 8);
    cyl(g, 0.34, 0.25, 0.46, M.terracotta, 0, 0.23, 0, 14);
    cyl(g, 0.37, 0.37, 0.09, M.terracotta, 0, 0.47, 0, 14);
    cyl(g, 0.31, 0.31, 0.04, M.soil, 0, 0.52, 0, 14);
    for (let i = 0; i < 9; i++) {                                 // broad leaves
      const a = i / 9 * Math.PI * 2 + rnd(0.5), tilt = rnd(0.5, 1.0);
      const leaf = sph(g, 0.3, M.leaf[i % 4],
        Math.cos(a) * 0.24, 0.78 + rnd(0.25), Math.sin(a) * 0.24, 1, 0.22, 0.5);
      leaf.rotation.set(Math.sin(a) * tilt, -a, Math.cos(a) * tilt);
      tube(g, V(0, 0.52, 0), V(Math.cos(a) * 0.2, 0.72, Math.sin(a) * 0.2), 0.016, 0.012, M.leafDark, 5);
    }
    blob(g, M.leaf[2], 0, 0.95, 0, 0.34, 0.3, 0.34, 3, rnd(3));
    return g;
  }
  function plasticStool(opts = {}) {
    const g = begin('plasticStool', opts);
    const mat = M.plastic[Math.abs(opts.seed ?? 0) % 4];
    cyl(g, 0.19, 0.17, 0.05, mat, 0, 0.46, 0, 14);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + 0.4;
      tube(g, V(Math.cos(a) * 0.13, 0.45, Math.sin(a) * 0.13),
        V(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19), 0.026, 0.022, mat, 6);
    }
    const ring = mesh(g, cached('stoolring', () => new THREE.TorusGeometry(0.17, 0.014, 6, 16)),
      mat, 0, 0.15, 0);
    ring.rotation.x = Math.PI / 2;
    return g;
  }

  const builders = {
    rainTree, palm, hedgePlanter, busShelter, bollardChain, bollard,
    hydrant, parkedMotorcycle, parkedEscooter, cafeTableUmbrella,
    crateStack, trafficCone, litterBin, bench, streetLamp, pottedPlant,
    plasticStool,
  };

  // ---- placement helpers --------------------------------------------------
  function worldColliders(kind, place, local) {
    const rot = place.rotY ?? 0, sc = place.scale ?? 1;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    return local.map(c => ({
      kind,
      x: (place.x ?? 0) + (c.x * cos + c.z * sin) * sc,
      z: (place.z ?? 0) + (-c.x * sin + c.z * cos) * sc,
      r: c.r * sc, height: c.height * sc,
    }));
  }
  // Cloned-builder placement for mixed lists. Returns world colliders
  // ready to merge into the city collider grid.
  function scatter(parent, placements) {
    const group = new THREE.Group(); group.name = 'kl-swarm-props-scatter';
    if (parent) parent.add(group);
    const colliders = [];
    for (const place of placements) {
      const build = builders[place.kind];
      if (!build) continue;
      const obj = build(place);
      group.add(obj);
      colliders.push(...worldColliders(place.kind, place, obj.userData.colliders));
    }
    return { group, colliders };
  }
  // True instancing: build one template, decompose into parts, emit one
  // InstancedMesh per part across all placements (same seed/variant).
  // Best for rainTree/palm/hedgePlanter/bollard/cone/hydrant/crateStack
  // repeats; call again with another seed for visual variety.
  function instanced(parent, kind, placements, templateOpts = {}) {
    const group = new THREE.Group(); group.name = `kl-swarm-instanced-${kind}`;
    if (parent) parent.add(group);
    if (!placements.length || !builders[kind]) return { group, colliders: [] };
    const template = builders[kind]({ ...templateOpts, x: 0, z: 0, rotY: 0, scale: 1 });
    template.updateMatrixWorld(true);
    const parts = [];
    template.traverse(o => {
      if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, matrix: o.matrixWorld.clone(),
        cast: o.castShadow });
    });
    const placeM = new THREE.Matrix4(), q = new THREE.Quaternion(),
      e = new THREE.Euler(), m = new THREE.Matrix4();
    for (const part of parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, placements.length);
      placements.forEach((place, i) => {
        e.set(0, place.rotY ?? 0, 0); q.setFromEuler(e);
        const sc = place.scale ?? 1;
        placeM.compose(V(place.x ?? 0, place.y ?? 0, place.z ?? 0), q, V(sc, sc, sc));
        m.multiplyMatrices(placeM, part.matrix);
        im.setMatrixAt(i, m);
      });
      im.castShadow = part.cast; im.receiveShadow = true;
      im.instanceMatrix.needsUpdate = true;
      group.add(im);
    }
    const colliders = placements.flatMap(place =>
      worldColliders(kind, place, template.userData.colliders));
    return { group, colliders };
  }

  const api = { ...builders, scatter, instanced, worldColliders, materials: M, PROP_COLLIDERS };
  _cache.set(THREE, api);
  return api;
}

// Standalone helpers: rainTree(THREE, opts) etc.
export const rainTree = (THREE, opts) => createKLSwarmProps(THREE).rainTree(opts);
export const palm = (THREE, opts) => createKLSwarmProps(THREE).palm(opts);
export const hedgePlanter = (THREE, opts) => createKLSwarmProps(THREE).hedgePlanter(opts);
export const busShelter = (THREE, opts) => createKLSwarmProps(THREE).busShelter(opts);
export const bollardChain = (THREE, opts) => createKLSwarmProps(THREE).bollardChain(opts);
export const hydrant = (THREE, opts) => createKLSwarmProps(THREE).hydrant(opts);
export const parkedMotorcycle = (THREE, opts) => createKLSwarmProps(THREE).parkedMotorcycle(opts);
export const parkedEscooter = (THREE, opts) => createKLSwarmProps(THREE).parkedEscooter(opts);
export const cafeTableUmbrella = (THREE, opts) => createKLSwarmProps(THREE).cafeTableUmbrella(opts);
export const crateStack = (THREE, opts) => createKLSwarmProps(THREE).crateStack(opts);
export default createKLSwarmProps;
