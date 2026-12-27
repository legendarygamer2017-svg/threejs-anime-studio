// kl-swarm-props.js — SWARM LANE 4 TREES/PROPS, ROUND 3 (KL Street View)
// ROUND3: canopy = many SMALL jittered blobs merged per material (86 low /
// 212 full vs 24/38) + alpha leaf-cluster cards on the shell, so trees
// read as foliage not lollipops while draw calls DROP (low 60 -> ~45).
// Hedge blobs merged the same way; palm fronds denser/finer.
// Rain trees: forked primary stems -> secondary limbs -> twigs under a
// layered, gapped umbrella canopy (dark underside / mid ring / flat top /
// sunlit dapple). Palms: 3 frond tiers + spear leaf, ringed bent trunk.
// Hedge planters (double-row trimmed hedge, flowers, fencing), bus
// shelter (ribbed curved roof, fascia, mullions, timetable), bollards +
// sagging chains, kapchai (helmet, basket, disc, two-tier seat), mamak
// cafe set (scalloped valance umbrella), crate stacks (labels, bottles,
// side stack), plus hydrant / e-scooter / cones / bins / benches / lamps.
// Perf: shared geo/material caches (quantised tube geo, seeded-colour
// material cache), small detail castShadow=false, detail:'low' tiers
// keep the same silhouette with ~half the meshes for hero placement.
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

// Collider metadata: radius/height are the blocking circle(s); shape
// says how userData.colliders lays them out; shadeRadius (trees only)
// is the overhead canopy footprint — visual/shade use, NOT blocking.
// Builders also stamp userData.height (approx overall) + shadeRadius.
export const PROP_COLLIDERS = {
  rainTree:          { radius: 0.55, height: 3.2, shape: 'circle', shadeRadius: 5.4, note: 'trunk+planter only; canopy overhead' },
  palm:              { radius: 0.35, height: 3.0, shape: 'circle', shadeRadius: 2.6, note: 'trunk only; fronds overhead' },
  hedgePlanter:      { radius: 0.85, height: 1.05, shape: 'multi-circle', note: 'circles along length cover planter+fence line' },
  busShelter:        { radius: 1.05, height: 2.7, shape: 'multi-circle', note: '3 circles along length + BAS pole circle' },
  bollardChain:      { radius: 0.20, height: 0.9, shape: 'multi-circle', note: 'one circle per bollard; chain is visual' },
  bollard:           { radius: 0.20, height: 0.9, shape: 'circle' },
  hydrant:           { radius: 0.32, height: 0.85, shape: 'circle' },
  parkedMotorcycle:  { radius: 0.55, height: 1.25, shape: 'multi-circle', note: '2 circles, front/rear wheel' },
  parkedEscooter:    { radius: 0.35, height: 1.15, shape: 'multi-circle', note: '2 circles along deck' },
  cafeTableUmbrella: { radius: 1.15, height: 2.5, shape: 'circle', note: 'table + chairs footprint; umbrella overhead' },
  crateStack:        { radius: 0.55, height: 1.5, shape: 'multi-circle', note: 'main stack + side stack/cardboard circles' },
  trafficCone:       { radius: 0.28, height: 0.75, shape: 'circle' },
  litterBin:         { radius: 0.38, height: 0.85, shape: 'circle' },
  bench:             { radius: 0.65, height: 0.9, shape: 'multi-circle', note: '2 circles along seat' },
  streetLamp:        { radius: 0.28, height: 3.0, shape: 'circle' },
  pottedPlant:       { radius: 0.42, height: 1.1, shape: 'circle' },
  plasticStool:      { radius: 0.30, height: 0.5, shape: 'circle' },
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
  if (barkTex) { barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; barkTex.repeat.set(2, 2); }
  // near-white leaf speckle: multiplies the flat-shaded leaf colours so
  // canopy blobs read as foliage clumps, not smooth plastic lumps.
  const leafTex = canvasTex(256, 256, (g, w, h) => { // ROUND3 finer speckle
    g.fillStyle = '#dfe4d2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const x = hash(i, 3, 7) * w, y = hash(5, i, 11) * h, s = 2 + hash(i, i, 1) * 5;
      g.fillStyle = ['#93a87e', '#6f8560', '#c2cdb0', '#526b44', '#e6ead2'][i % 5]; // ROUND3 contrast
      g.globalAlpha = 0.55 + (i % 4) * 0.12;
      g.beginPath(); g.ellipse(x, y, s, s * 0.45, hash(i, 9, 2) * 3.1, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  });
  if (leafTex) { leafTex.wrapS = leafTex.wrapT = THREE.RepeatWrapping; leafTex.repeat.set(4, 4); }
  // ROUND3 alpha leaf-cluster card: leaflets with real gaps, alphaTest
  // shell cards break the solid-blob canopy silhouette (no sorting cost).
  const leafCardTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 340; i++) {
      const a = hash(i, 7, 3) * 6.28, rr = Math.sqrt(hash(3, i, 9)) * w * 0.46;
      const x = w / 2 + Math.cos(a) * rr, y = h / 2 + Math.sin(a) * rr * 0.82;
      const s = 7 + hash(i, i, 4) * 13;
      g.fillStyle = ['#2e5c26', '#3f7d34', '#4c8a3a', '#5a9a42', '#6fae52', '#24491f'][i % 6];
      g.globalAlpha = 0.85 + (i % 3) * 0.07;
      g.beginPath(); g.ellipse(x, y, s, s * 0.42, hash(i, 9, 2) * 3.1, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  });
  const timetableTex = canvasTex(128, 170, (g, w, h) => {
    g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#14532d'; g.fillRect(0, 0, w, 34);
    g.fillStyle = '#fff'; g.font = 'bold 17px sans-serif'; g.textAlign = 'center';
    g.fillText('JADUAL BAS', w / 2, 23);
    for (let r = 0; r < 9; r++) {
      g.fillStyle = r % 2 ? '#e3ddca' : '#f4f1e6'; g.fillRect(6, 42 + r * 14, w - 12, 12);
      g.fillStyle = '#3c4247'; g.font = 'bold 10px sans-serif'; g.textAlign = 'left';
      g.fillText(['T780', '300', 'U22', 'T788', '400', 'U64', 'T781', '303', 'U28'][r], 10, 52 + r * 14);
      g.font = '10px sans-serif'; g.fillText('KL SENTRAL · PAVILION', 44, 52 + r * 14);
    }
  });
  const frondTex = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#4a6b2f'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 4); g.stroke();
    for (let i = 0; i < 78; i++) { // ROUND3 finer leaflets
      const t = i / 78, y = h - t * (h - 10), len = (1 - t * 0.55) * w * 0.52;
      for (const dir of [-1, 1]) {
        g.strokeStyle = ['#3f7d34', '#4c8a3a', '#356b2b', '#5a9a42', '#2e5c26'][i % 5];
        g.lineWidth = 4.6 - t * 2.2;
        g.beginPath(); g.moveTo(w / 2, y);
        g.quadraticCurveTo(w / 2 + dir * len * 0.55, y - len * 0.4, w / 2 + dir * len, y - len * 0.2);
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
  // seeded-colour materials are cached so scatter() repeats share them
  const _colCache = new Map();
  const colored = (color, roughness = 0.55, metalness = 0) => {
    const k = `${color},${roughness},${metalness}`;
    if (!_colCache.has(k)) _colCache.set(k, std(color, { roughness, metalness }));
    return _colCache.get(k);
  };
  const M = {
    bark: std(0xe2d2ba, { map: barkTex || null, roughness: 1 }),
    trunkDark: std(0x4c3a2a, { roughness: 1 }),
    palmTrunk: std(0x8d7a5e, { roughness: 1 }),
    leaf: [0x35652c, 0x3f7534, 0x4a843c, 0x589646, 0x6cab4e].map(c => // ROUND3 lifted
      std(c, { map: leafTex || null, roughness: 1 })),
    leafDark: std(0x2a5526, { map: leafTex || null, roughness: 1 }),
    leafPale: std(0x7fae52, { map: leafTex || null, roughness: 1 }),
    leafCard: std(0xffffff, { map: leafCardTex || null, alphaTest: leafCardTex ? 0.42 : 0,
      side: THREE.DoubleSide, roughness: 1, emissive: 0x16280f, emissiveIntensity: 0.5,
      color: leafCardTex ? 0xffffff : 0x3d7231 }),
    flowerPink: std(0xd45d8a, { roughness: 1, flatShading: true }),
    flowerWhite: std(0xf2ead2, { roughness: 1, flatShading: true }),
    hedge: std(0x35632c, { map: leafTex || null, roughness: 1 }),
    hedgeLight: std(0x4d8438, { map: leafTex || null, roughness: 1 }),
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
    amber: std(0xe8861c, { emissive: 0x7a3c00, emissiveIntensity: 0.55, roughness: 0.4 }),
    reflective: std(0xf6f4ec, { emissive: 0x55554c, emissiveIntensity: 0.5, roughness: 0.35 }),
    timetable: std(0xffffff, { map: timetableTex || null, roughness: 0.6 }),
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
    // quantised cache: near-identical branches/rails share one geometry
    const q = v => Math.round(v * 40) / 40;
    const m = mesh(p, cached(`t${q(r1)},${q(r0)},${q(len)},${seg}`,
      () => new THREE.CylinderGeometry(r1, r0, len, seg)), mat);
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
        // ROUND3 two-octave displacement: lumpy at two scales, less regular
        const n = 0.8 + hash(v.x * 3 + variant * 9, v.y * 3, v.z * 3) * 0.3
          + hash(v.x * 9 + variant * 4, v.y * 9, v.z * 9) * 0.16;
        v.multiplyScalar(n); pos.setXYZ(i, v.x, v.y, v.z);
      }
      // ROUND3 smooth sphere-like normals (computeVertexNormals on a
      // non-indexed icosahedron gives flat facets = the low-poly look)
      const nor = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).normalize();
        nor.set([v.x, v.y, v.z], i * 3);
      }
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      return g;
    });
  }
  function blob(p, mat, x, y, z, sx, sy, sz, variant, ry = 0, shadow = true) {
    const m = mesh(p, blobGeo(variant), mat, x, y, z);
    m.scale.set(sx, sy, sz); m.rotation.y = ry; m.castShadow = shadows && shadow;
    return m;
  }
  // ROUND3 merge many transformed parts into ONE mesh per material+shadow
  // flag. Parts: {geo, mat, x,y,z, sx,sy,sz, rx,ry,rz, shadow}. This is
  // what lets the canopy use 3-4x more, smaller blobs for fewer draws.
  function mergedParts(parent, parts) {
    const groups = new Map();
    for (const pt of parts) {
      const k = pt.shadow === false ? 'n' : 's';
      if (!groups.has(pt.mat)) groups.set(pt.mat, { s: [], n: [] });
      groups.get(pt.mat)[k].push(pt);
    }
    const out = [];
    for (const [mat, byShadow] of groups) for (const k of ['s', 'n']) {
      const list = byShadow[k]; if (!list.length) continue;
      let total = 0; const geos = list.map(pt => {
        let geo = pt.geo.index ? pt.geo.toNonIndexed() : pt.geo.clone();
        const m4 = new THREE.Matrix4().compose(
          V(pt.x || 0, pt.y || 0, pt.z || 0),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(pt.rx || 0, pt.ry || 0, pt.rz || 0)),
          V(pt.sx ?? 1, pt.sy ?? pt.sx ?? 1, pt.sz ?? pt.sx ?? 1));
        geo.applyMatrix4(m4); total += geo.attributes.position.count; return geo;
      });
      const merged = new THREE.BufferGeometry();
      for (const attr of ['position', 'normal', 'uv']) {
        if (!geos[0].attributes[attr]) continue;
        const size = geos[0].attributes[attr].itemSize;
        const arr = new Float32Array(total * size); let off = 0;
        for (const geo of geos) { arr.set(geo.attributes[attr].array, off); off += geo.attributes[attr].array.length; }
        merged.setAttribute(attr, new THREE.BufferAttribute(arr, size));
      }
      geos.forEach(geo => geo.dispose());
      const m = mesh(parent, merged, mat);
      m.castShadow = shadows && k === 's';
      out.push(m);
    }
    return out;
  }
  const blobPart = (mat, x, y, z, sx, sy, sz, variant, rnd, shadow = true, detail = 1) => ({
    geo: blobGeo(variant, detail), mat, x, y, z, sx, sy, sz,
    rx: rnd ? rnd(-0.5, 0.5) : 0, ry: rnd ? rnd(3.2) : 0, rz: rnd ? rnd(-0.5, 0.5) : 0, shadow });
  // bent, drooping palm frond plane (alpha leaflets), origin at crown,
  // extends +Y then droops toward +Z; caller rotates around Y / tilts.
  function frondGeo() {
    return cached('frond', () => {
      const g = new THREE.PlaneGeometry(1.9, 4.1, 4, 10);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) + 2.05, t = y / 4.1, x = pos.getX(i);
        pos.setY(i, y * (1 - 0.38 * t * t));
        // droop + V-fold (leaflets angle down from the midrib)
        pos.setZ(i, 1.85 * t * t + Math.abs(x) * 0.42 * (1 - t * 0.4));
        pos.setX(i, x * (1 - 0.5 * t));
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
      kind, colliderRadius: meta.radius, shape: meta.shape || 'circle',
      height: meta.height, shadeRadius: meta.shadeRadius || 0,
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
    const low = opts.detail === 'low';
    const H = opts.height ?? rnd(8.6, 11);          // overall height
    const R = opts.canopyRadius ?? rnd(4.6, 6.2);
    const trunkH = H * 0.4, lean = rnd(-0.05, 0.05);
    g.userData.height = H; g.userData.shadeRadius = R;
    // planter ring + soil pit + leaf-litter patches + grass tufts
    cyl(g, 1.05, 1.15, 0.34, M.concrete, 0, 0.17, 0, 18);
    cyl(g, 0.95, 0.95, 0.06, M.soil, 0, 0.35, 0, 18);
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const a = rnd(Math.PI * 2), rr = rnd(1.15, 1.75);
      const lit = cyl(g, rnd(0.4, 0.7), rnd(0.45, 0.75), 0.025,
        colored([0x6b5a34, 0x7d6a3a, 0x5c6b34][i % 3], 1),
        Math.cos(a) * rr, 0.013, Math.sin(a) * rr, 10);
      lit.castShadow = false;
    }
    for (let i = 0; i < (low ? 3 : 6); i++) { // grass/shrub tufts at ring
      const a = i / 6 * Math.PI * 2 + rnd(0.6), s = rnd(0.16, 0.28);
      blob(g, M.leaf[2 + (i % 3)], Math.cos(a) * 0.82, 0.46, Math.sin(a) * 0.82,
        s, s * 0.8, s, i % 5, rnd(3), false);
    }
    // trunk: flared base taper + upper taper, buttress roots as ground tubes
    const trunk = cyl(g, 0.36, 0.58, trunkH, M.bark, lean * trunkH * 0.5, trunkH / 2 + 0.28, 0, 11);
    trunk.rotation.z = lean;
    cyl(g, 0.52, 0.72, 0.55, M.bark, 0, 0.5, 0, 11);           // root flare
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + rnd(0.4);
      tube(g, V(Math.cos(a) * 0.18, 0.95, Math.sin(a) * 0.18),
        V(Math.cos(a) * rnd(0.95, 1.25), 0.34, Math.sin(a) * rnd(0.95, 1.25)),
        0.17, 0.05, M.bark, 7);                                 // buttress root
    }
    const forkY = trunkH + 0.28, topX = lean * trunkH;
    const fork = V(topX, forkY, 0);
    sph(g, 0.42, M.bark, topX, forkY, 0, 1, 0.8, 1);            // fork collar
    // epiphyte fern clumps sitting in the fork (very KL rain tree)
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const a = rnd(Math.PI * 2), s = rnd(0.22, 0.36);
      blob(g, M.leafPale, topX + Math.cos(a) * 0.38, forkY + 0.28, Math.sin(a) * 0.38,
        s, s * 0.6, s, i % 5, rnd(3), false);
    }
    // branching: 3 primary stems fork, each splits into 2 secondary
    // limbs, each ending in twigs — visible under the canopy rim.
    const rimPts = [];
    const primaries = low ? 3 : 4;
    for (let i = 0; i < primaries; i++) {
      const a = i / primaries * Math.PI * 2 + rnd(0.7);
      const midR = R * rnd(0.3, 0.42), midY = forkY + (H * 0.78 - forkY) * 0.55;
      const mid = V(topX + Math.cos(a) * midR, midY, Math.sin(a) * midR);
      tube(g, fork, mid, 0.27, 0.16, M.bark, 8);
      if (!low) sph(g, 0.17, M.bark, mid.x, mid.y, mid.z, 1, 0.85, 1); // branch collar
      for (let k = 0; k < 2; k++) {
        const la = a + (k ? 1 : -1) * rnd(0.35, 0.65);
        const reach = R * rnd(0.68, 0.92), endY = H * rnd(0.76, 0.88);
        const elbow = V(mid.x + Math.cos(la) * reach * 0.38,
          mid.y + (endY - mid.y) * 0.5, mid.z + Math.sin(la) * reach * 0.38);
        const end = V(topX + Math.cos(la) * reach, endY, Math.sin(la) * reach);
        tube(g, mid, elbow, 0.15, 0.09, M.bark, 7);
        tube(g, elbow, end, 0.09, 0.04, M.trunkDark, 6);
        rimPts.push(end);
        for (let t = 0; t < (low ? 1 : 2); t++) {               // twigs (ROUND3: low too)
          const ta = la + rnd(-0.8, 0.8);
          tube(g, end, V(end.x + Math.cos(ta) * rnd(0.45, 0.9), end.y + rnd(0.2, 0.55),
            end.z + Math.sin(ta) * rnd(0.45, 0.9)), 0.035, 0.014, M.trunkDark, 5);
        }
      }
    }
    // ROUND3 layered canopy: many SMALL jittered blobs (merged per
    // material, so draws fall while blob count triples) + alpha leaf
    // cards on the shell. Gaps kept: ~10% of outer blobs skipped.
    const canopyY = H * 0.84;
    const parts = [];
    const layer = (count, rrMin, rrMax, yOff, sMin, sMax, mats, shadow, detail = 1) => {
      for (let i = 0; i < count; i++) {
        if (rrMin > 0.4 && rnd() < 0.1) continue; // sky gap in the rim
        const a = i / count * Math.PI * 2 + rnd(0.7), rr = R * rnd(rrMin, rrMax);
        const s = R * rnd(sMin, sMax);
        parts.push(blobPart(mats[i % mats.length], topX + Math.cos(a) * rr,
          canopyY + yOff + rnd(-0.45, 0.45), Math.sin(a) * rr,
          s, s * rnd(0.38, 0.62), s * rnd(0.8, 1.1), (i + count) % 5, rnd, shadow, detail));
      }
    };
    layer(low ? 28 : 38, 0.45, 0.8, -1.05, 0.1, 0.16, [M.leafDark, M.leaf[0]], true, 0); // detail0 inside  // underside
    layer(low ? 52 : 72, 0.54, 0.9, -0.3, 0.12, 0.19, M.leaf.slice(0, 4), true);        // outer ring
    layer(low ? 30 : 40, 0.22, 0.56, 0.2, 0.12, 0.19, M.leaf.slice(1), true, 0);           // inner ring
    layer(low ? 20 : 26, 0.04, 0.34, 0.58, 0.13, 0.2, [M.leaf[2], M.leaf[3], M.leaf[4]], true); // top
    // sunlit dapple + pale flower clusters, small and numerous
    for (let i = 0; i < (low ? 26 : 36); i++) {
      const a = rnd(Math.PI * 2), rr = R * Math.sqrt(rnd()) * 0.88, s = rnd(0.18, 0.36);
      parts.push(blobPart(i % 7 === 6 ? M.flowerWhite : M.leaf[4],
        topX + Math.cos(a) * rr, canopyY + 0.72 + (1 - rr / R) * 0.5 + rnd(0.25),
        Math.sin(a) * rr, s, s * 0.6, s, i % 5, rnd, false));
    }
    mergedParts(g, parts);
    // alpha leaf-cluster cards tucked on the canopy shell (rim + top):
    // merged to one mesh, castShadow off (alpha quad shadow would be solid)
    const cards = [];
    const cardGeo = cached('leafcard', () => new THREE.PlaneGeometry(1, 1));
    for (let i = 0; i < (low ? 52 : 76); i++) {
      const a = rnd(Math.PI * 2), rr = R * rnd(0.55, 1.02); // ROUND3 on shell
      const s = rnd(1.25, 2.15);
      cards.push({ geo: cardGeo, mat: M.leafCard,
        x: topX + Math.cos(a) * rr,
        y: canopyY + rnd(-0.85, 0.55) + (1 - rr / R) * 0.55,
        z: Math.sin(a) * rr, sx: s, sy: s * rnd(0.7, 0.95), sz: 1,
        rx: rnd(-0.9, 0.9), ry: a + Math.PI / 2 + rnd(-0.7, 0.7), rz: rnd(-0.6, 0.6),
        shadow: false });
    }
    mergedParts(g, cards);
    // hanging vines / seed pods from rim limbs
    for (let i = 0; i < (low ? 3 : 7); i++) {
      const p = rimPts[i % rimPts.length];
      const drop = rnd(1.0, 2.0);
      tube(g, V(p.x, p.y - 0.4, p.z),
        V(p.x + rnd(-0.25, 0.25), p.y - 0.4 - drop, p.z + rnd(-0.25, 0.25)),
        0.018, 0.01, M.leafDark, 4);
      if (!low && i % 3 === 0)
        blob(g, M.leaf[3], p.x, p.y - 0.4 - drop, p.z, 0.16, 0.22, 0.16, i % 5, 0, false);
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
    const low = opts.detail === 'low';
    const H = opts.height ?? rnd(7.4, 9.6);
    const bend = rnd(0.25, 0.85), bendA = rnd(Math.PI * 2);
    g.userData.height = H + 1.2; g.userData.shadeRadius = 2.6;
    cyl(g, 0.85, 0.95, 0.3, M.concrete, 0, 0.15, 0, 16);      // planter ring
    cyl(g, 0.76, 0.76, 0.05, M.soil, 0, 0.31, 0, 16);
    for (let i = 0; i < (low ? 2 : 4); i++) {                  // ground shrubs
      const a = rnd(Math.PI * 2), ss = rnd(0.18, 0.3);
      blob(g, M.leaf[2 + (i % 3)], Math.cos(a) * 0.58, 0.44, Math.sin(a) * 0.58,
        ss, ss * 0.75, ss, i % 5, rnd(3), false);
    }
    // segmented trunk following a quadratic bend, subtle ring bands,
    // bulged base (royal palm) tapering to the crownshaft
    const segs = 9; let prev = V(0, 0.25, 0);
    cyl(g, 0.3, 0.42, 0.7, M.palmTrunk, 0, 0.55, 0, 11);       // base bulge
    for (let i = 1; i <= segs; i++) {
      const t = i / segs, y = 0.25 + t * (H - 1.7);
      const off = bend * t * t;
      const p = V(Math.cos(bendA) * off, y, Math.sin(bendA) * off);
      const r = 0.23 - t * 0.08 + Math.sin(t * Math.PI) * 0.025;
      tube(g, prev, p, r + 0.012, r, M.palmTrunk, 9);
      if (i % 2 === 0) {                                       // ring scar
        const ringM = mesh(g, cached('pring', () => new THREE.TorusGeometry(0.2, 0.012, 6, 14)),
          colored(0x6e5c44, 1), p.x, p.y, p.z);
        ringM.rotation.x = Math.PI / 2; ringM.scale.setScalar(r / 0.2);
        ringM.castShadow = false;
      }
      prev = p;
    }
    const top = prev.clone();
    cyl(g, 0.16, 0.21, 0.9, colored(0x5d8a4a, 0.75), top.x, top.y + 0.42, top.z, 10); // crownshaft
    const crown = V(top.x, top.y + 0.88, top.z);
    sph(g, 0.24, colored(0x4c7a3e, 0.9), crown.x, crown.y - 0.05, crown.z, 1, 0.85, 1);
    for (let i = 0; i < 9; i++) { // coconut cluster, two staggered rows
      const a = i / 9 * Math.PI * 2, row = i % 2;
      sph(g, 0.105, colored(i % 4 === 3 ? 0xc07a2e : 0x7a8a3a, 0.85),
        crown.x + Math.cos(a) * (0.2 + row * 0.07), crown.y - 0.24 - row * 0.14,
        crown.z + Math.sin(a) * (0.2 + row * 0.07));
    }
    // fronds in 3 tiers (upright / spreading / drooping) + centre spear,
    // each rolled a little so the crown is not a flat pinwheel
    const tiers = low // ROUND3 denser crown (was 5/5/4 low, 6/7/6 full)
      ? [[6, 0.3, 0.58, 0.74], [7, 0.68, 0.98, 0.88], [5, 1.05, 1.35, 0.82]]
      : [[7, 0.26, 0.54, 0.77], [9, 0.62, 0.95, 0.92], [7, 1.0, 1.38, 0.85]];
    let fi = 0;
    for (const [count, tMin, tMax, sc] of tiers) {
      for (let i = 0; i < count; i++, fi++) {
        const a = i / count * Math.PI * 2 + fi * 0.37 + rnd(0.25);
        const holder = new THREE.Group();
        holder.position.copy(crown); holder.rotation.order = 'YXZ';
        holder.rotation.y = a; holder.rotation.x = rnd(tMin, tMax);
        const f = mesh(holder, frondGeo(), M.frond);
        f.scale.setScalar(sc * rnd(0.92, 1.12));
        f.rotation.y = rnd(-0.22, 0.22);                       // roll
        g.add(holder);
      }
    }
    { // unopened spear leaf, near-vertical
      const holder = new THREE.Group();
      holder.position.copy(crown); holder.rotation.set(0.1, rnd(3), 0.06);
      const f = mesh(holder, frondGeo(), M.frond);
      f.scale.set(0.36, 0.55, 0.36); g.add(holder);
    }
    for (let i = 0; i < (low ? 6 : 8); i++) { // dead skirt
      const a = i / 7 * Math.PI * 2 + rnd(0.5);
      const holder = new THREE.Group();
      holder.position.set(crown.x, crown.y - 0.38, crown.z);
      holder.rotation.order = 'YXZ';
      holder.rotation.y = a; holder.rotation.x = rnd(1.95, 2.45);
      const f = mesh(holder, frondGeo(), M.frondDead);
      f.scale.set(0.42, 0.32, 0.42); f.castShadow = false;
      g.add(holder);
    }
    if (!low) { // one fallen frond on the pavement
      const holder = new THREE.Group();
      holder.position.set(0.9, 0.05, 0.5);
      holder.rotation.order = 'YXZ'; holder.rotation.set(-Math.PI / 2 + 0.1, 0.7, 0);
      const f = mesh(holder, frondGeo(), M.frondDead);
      f.scale.setScalar(0.55); f.castShadow = false; g.add(holder);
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
    const low = opts.detail === 'low';
    const L = opts.length ?? 4.6, fence = opts.fence !== false;
    g.userData.height = 1.3;
    box(g, L, 0.42, 1.15, M.concrete, 0, 0.21, 0);
    box(g, L + 0.14, 0.1, 1.29, M.concreteDark, 0, 0.45, 0);   // rim
    box(g, L - 0.15, 0.06, 0.98, M.soil, 0, 0.5, 0);
    // panel grooves + corner caps on the planter face
    for (let i = 1; i < Math.round(L / 1.15); i++)
      box(g, 0.035, 0.34, 0.03, M.concreteDark, -L / 2 + i * (L / Math.round(L / 1.15)), 0.21, 0.585);
    for (const dir of [-1, 1])
      box(g, 0.16, 0.52, 1.24, M.concreteDark, dir * (L / 2 - 0.02), 0.26, 0);
    // double-row trimmed hedge: back row taller, front row lower,
    // staggered so the top reads clipped-but-organic, not one sausage
    // ROUND3 smaller hedge blobs, merged per material (draws down)
    const cols = Math.max(4, Math.round(L / 0.5));
    const hparts = [];
    for (let row = 0; row < 2; row++) {
      const z = row ? 0.27 : -0.27, y = row ? 0.84 : 0.99;
      for (let i = 0; i < cols; i++) {
        const x = -L / 2 + (i + 0.5 + (row ? 0.28 : 0)) * (L / cols);
        if (x > L / 2 - 0.2) continue;
        hparts.push(blobPart((i + row) % 2 ? M.hedge : M.leaf[1], x,
          y + rnd(-0.05, 0.06), z + rnd(-0.05, 0.05),
          L / cols * 0.58, row ? 0.3 : 0.36, 0.4, (i + row * 2) % 5, rnd));
      }
    }
    for (let i = 0; i < Math.round(L * (low ? 3 : 6)); i++) { // sunlit speckle
      const s = rnd(0.08, 0.18);
      hparts.push(blobPart(M.hedgeLight, rnd(-L / 2, L / 2), rnd(0.95, 1.3),
        rnd(-0.45, 0.45), s, s * 0.7, s, i % 5, rnd, false));
    }
    for (let i = 0; i < (low ? 5 : 10); i++) { // bougainvillea accents
      const s = rnd(0.07, 0.14);
      hparts.push(blobPart(i % 3 ? M.flowerPink : M.flowerWhite,
        rnd(-L / 2 + 0.3, L / 2 - 0.3), rnd(0.85, 1.22), rnd(0.3, 0.52),
        s, s * 0.75, s, i % 5, rnd, false));
    }
    mergedParts(g, hparts);
    if (fence) {
      const z = 0.78, posts = Math.max(2, Math.round(L / 1.5) + 1);
      for (let i = 0; i < posts; i++) {
        const x = -L / 2 + i * (L / (posts - 1));
        cyl(g, 0.035, 0.04, 0.78, M.blackMetal, x, 0.39, z, 8);
        sph(g, 0.05, M.blackMetal, x, 0.8, z);
        cyl(g, 0.09, 0.1, 0.04, M.concreteDark, x, 0.02, z, 10); // post foot
      }
      for (const y of [0.72, 0.38]) {
        const rail = cyl(g, 0.025, 0.025, L, M.blackMetal, 0, y, z, 7);
        rail.rotation.z = Math.PI / 2;
      }
      const bars = low ? 0 : Math.round(L / 0.3);
      for (let i = 1; i < bars; i++) {
        const bar = cyl(g, 0.011, 0.011, 0.66, M.blackMetal, -L / 2 + i * (L / bars), 0.4, z, 5);
        bar.castShadow = false;
      }
    }
    const n = Math.max(2, Math.round(L / 1.6));
    setColliders(g, Array.from({ length: n }, (_, i) => ({
      x: -L / 2 + (i + 0.5) * (L / n), z: 0.08, r: 0.85, height: 1.05,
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
    const low = opts.detail === 'low';
    g.userData.height = 2.85;
    box(g, L + 0.5, 0.09, 2.1, M.concrete, 0, 0.045, 0);        // pad
    box(g, L + 0.5, 0.025, 0.16, M.yellow, 0, 0.095, 0.92);     // kerb warning strip
    for (let i = 0; i < (low ? 0 : 8); i++)                    // tactile bumps
      cyl(g, 0.028, 0.032, 0.02, M.concreteDark, -L / 2 + 0.3 + i * (L - 0.6) / 7, 0.1, 0.68, 7).castShadow = false;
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
      // roof ribs following the arc + front fascia + gutter
      for (let rx = -L / 2; rx <= L / 2 + 0.01; rx += low ? L / 2 : L / 6)
        for (let i = 0; i < seg; i += 3.5) {
          const a0 = -half + (i / seg) * half * 2, a1 = -half + (Math.min(seg, i + 3.5) / seg) * half * 2;
          tube(g, V(rx, 2.36 + (Math.cos(a0) - Math.cos(half)) * R, Math.sin(a0) * R),
            V(rx, 2.36 + (Math.cos(a1) - Math.cos(half)) * R, Math.sin(a1) * R),
            0.022, 0.022, M.steel, 5).castShadow = false;
        }
      box(g, L + 0.56, 0.24, 0.06, colored(0x14532d, 0.55), 0, 2.32, 1.17); // green fascia
      box(g, L + 0.56, 0.07, 0.09, M.steelDark, 0, 2.16, 1.17);             // gutter
      const fasciaSign = box(g, 1.15, 0.19, 0.03, M.basSign, -L / 2 + 0.85, 2.32, 1.21);
      fasciaSign.castShadow = false;
      for (const sx of [-L / 2 - 0.25, L / 2 + 0.25]) // arc edge beams
        for (let i = 0; i < seg; i += 2) {
          const a0 = -half + (i / seg) * half * 2, a1 = -half + ((i + 2) / seg) * half * 2;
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
    for (let i = 1; i < 4; i++)                                  // glass mullions
      box(g, 0.05, 1.85, 0.06, M.steel, -L / 2 + i * (L / 4), 1.28, -0.72);
    box(g, 0.06, 0.06, 1.45, M.steel, -L / 2 + 0.25, 1.28, 0);   // side mid-rail
    // timetable panel on the back glass, left of the seats
    box(g, 0.56, 0.76, 0.04, M.steelDark, -L / 2 + 0.72, 1.5, -0.68);
    const tt = box(g, 0.48, 0.68, 0.02, M.timetable, -L / 2 + 0.72, 1.5, -0.65);
    tt.castShadow = false;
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
      box(g, 0.46, 0.035, 0.05, colored(0x174a94, 0.45), x, 0.66, -0.5); // seat seam
    }
    for (let i = 0; i <= seats; i++) {                           // armrest dividers
      const x = -0.25 - seats * 0.31 + i * 0.62;
      tube(g, V(x, 0.5, -0.52), V(x, 0.74, -0.52), 0.022, 0.022, M.steel, 6);
      tube(g, V(x, 0.74, -0.52), V(x, 0.72, -0.12), 0.022, 0.022, M.steel, 6);
    }
    // ad panel at right end + BAS sign on front post
    box(g, 0.95, 1.7, 0.1, M.steelDark, L / 2 - 0.62, 1.15, -0.45);
    const poster = box(g, 0.82, 1.5, 0.03, M.poster, L / 2 - 0.62, 1.18, -0.39);
    poster.castShadow = false;
    const sign = box(g, 0.52, 0.52, 0.04, M.basSign, L / 2 + 0.42, 2.15, 0.78);
    sign.castShadow = false;
    cyl(g, 0.035, 0.045, 2.4, M.steel, L / 2 + 0.42, 1.2, 0.78, 8);
    const flagSign = box(g, 0.04, 0.44, 0.44, M.basSign, L / 2 - 0.25, 2.05, 1.05);
    flagSign.castShadow = false;                                 // perpendicular flag
    tube(g, V(L / 2 - 0.25, 2.3, 0.78), V(L / 2 - 0.25, 2.3, 1.08), 0.02, 0.02, M.steel, 6);
    cyl(g, 0.045, 0.055, 2.3, M.steelDark, -L / 2 - 0.05, 1.15, -0.85, 8); // downpipe
    setColliders(g, [
      ...[-L / 3, 0, L / 3].map(x => ({ x, z: -0.1, r: 1.05, height: 2.7 })),
      { x: L / 2 + 0.42, z: 0.78, r: 0.22, height: 2.4 },        // BAS pole
    ]);
    return g;
  }

  // =======================================================================
  // BOLLARDS — steel/black, red band + white reflective stripe, domed
  // cap, base plate; bollardChain links them with sagging chains.
  // =======================================================================
  function bollardOne(p, x, z, variant, bolts = false) {
    cyl(p, 0.17, 0.19, 0.05, M.steelDark, x, 0.025, z, 12);     // base plate
    for (const [bx, bz] of bolts ? [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]] : [])
      cyl(p, 0.02, 0.02, 0.035, M.steel, x + bx, 0.06, z + bz, 6).castShadow = false; // bolts
    const body = variant === 'redWhite' ? M.white : M.steelDark;
    cyl(p, 0.105, 0.115, 0.82, body, x, 0.46, z, 14);
    cyl(p, 0.112, 0.112, 0.17, M.red, x, 0.68, z, 14);          // red band
    cyl(p, 0.113, 0.113, 0.055, M.reflective, x, 0.565, z, 14); // reflective stripe
    cyl(p, 0.112, 0.112, 0.045, M.red, x, 0.24, z, 14);         // lower band
    sph(p, 0.105, body, x, 0.87, z, 1, 0.55, 1);                 // dome cap
    const eye = mesh(p, cached('eye', () => new THREE.TorusGeometry(0.045, 0.013, 6, 12)),
      M.steel, x, 0.78, z);
    eye.rotation.y = Math.PI / 2;
  }
  function bollard(opts = {}) {
    const g = begin('bollard', opts);
    bollardOne(g, 0, 0, opts.variant, true);
    return g;
  }
  function bollardChain(opts = {}) {
    const g = begin('bollardChain', opts);
    const count = opts.count ?? 5, spacing = opts.spacing ?? 1.6;
    const xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * spacing);
    xs.forEach((x, i) => bollardOne(g, x, 0, opts.variant || (i % 3 === 2 ? 'redWhite' : undefined)));
    if (opts.chain !== false) {
      for (let i = 0; i < count - 1; i++) {
        const a = V(xs[i] + 0.1, 0.78, 0), b = V(xs[i + 1] - 0.1, 0.78, 0);
        const pts = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          pts.push(V(a.x + (b.x - a.x) * t, 0.78 - Math.sin(t * Math.PI) * 0.22, 0));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        mesh(g, new THREE.TubeGeometry(curve, 16, 0.02, 6), M.steelDark).castShadow = false;
        for (let k = 1; k < 7; k++) { // visible links, alternating twist
          const p = curve.getPoint(k / 7);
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
    mesh(p, new THREE.TorusGeometry(r - wdt * 0.85, 0.018, 6, 20), M.steel, x, r, 0); // rim
    const disc = cyl(p, r * 0.42, r * 0.42, 0.015, M.chrome, x, r, wdt * 0.42, 16);
    disc.rotation.x = Math.PI / 2; disc.castShadow = false;      // brake disc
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
    const bodyMat = colored(opts.color ??
      [0xb83a2e, 0x2456a8, 0xd86a1e, 0x2e8a5a, 0xe8e4da][Math.floor(rnd(5))], 0.35, 0.15);
    const low = opts.detail === 'low';
    g.userData.height = 1.45;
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
    const apron = sph(bike, 0.3, bodyMat, 0.47, 0.6, 0, 0.42, 1.25, 0.72); // curved leg apron
    apron.rotation.z = -0.28;
    box(bike, 0.05, 0.5, 0.1, M.white, 0.56, 0.62, 0).rotation.z = -0.28;   // apron stripe
    for (const dir of [-1, 1]) {                                 // front indicators
      const ind = box(bike, 0.07, 0.06, 0.1, M.amber, 0.5, 0.88, dir * 0.24);
      ind.rotation.z = -0.2; ind.castShadow = false;
      box(bike, 0.06, 0.05, 0.09, M.amber, -0.92, 0.78, dir * 0.17).castShadow = false; // rear
    }
    box(bike, 0.5, 0.06, 0.34, M.seatBlack, 0.08, 0.3, 0);       // floorboard
    for (let i = 0; i < (low ? 0 : 4); i++)                      // floorboard ribs
      box(bike, 0.44, 0.015, 0.03, M.steelDark, 0.08, 0.335, -0.12 + i * 0.08).castShadow = false;
    const spine = box(bike, 0.72, 0.3, 0.3, bodyMat, -0.18, 0.52, 0);
    spine.rotation.z = 0.1;
    const seat = box(bike, 0.82, 0.13, 0.34, M.seatBlack, -0.34, 0.82, 0);
    seat.rotation.z = 0.05;
    const pillion = box(bike, 0.36, 0.09, 0.32, M.seatBlack, -0.62, 0.9, 0); // stepped pillion
    pillion.rotation.z = 0.05;
    box(bike, 0.7, 0.02, 0.36, colored(0x3a3e44, 0.8), -0.34, 0.755, 0);     // seat base trim
    tube(bike, V(-0.78, 0.86, -0.14), V(-0.92, 0.92, 0), 0.02, 0.02, M.chrome, 6); // grab rail
    tube(bike, V(-0.78, 0.86, 0.14), V(-0.92, 0.92, 0), 0.02, 0.02, M.chrome, 6);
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
    if (!low && rnd() < 0.55) {                                  // wire front basket
      const bk = new THREE.Group(); bk.position.set(0.62, 0.78, 0); bk.rotation.z = -0.12;
      bike.add(bk);
      box(bk, 0.3, 0.03, 0.36, M.blackMetal, 0, -0.14, 0);
      for (let i = 0; i < 5; i++) {
        tube(bk, V(0.15, -0.14, -0.16 + i * 0.08), V(0.17, 0.14, -0.18 + i * 0.09), 0.008, 0.008, M.blackMetal, 4).castShadow = false;
        tube(bk, V(-0.15, -0.14, -0.16 + i * 0.08), V(-0.17, 0.14, -0.18 + i * 0.09), 0.008, 0.008, M.blackMetal, 4).castShadow = false;
      }
      for (const dir of [-1, 1])
        tube(bk, V(-0.17, 0.14, dir * 0.18), V(0.17, 0.14, dir * 0.18), 0.01, 0.01, M.blackMetal, 4);
      blob(bk, colored(0xe8e2d2, 1), 0, 0.02, 0, 0.13, 0.11, 0.15, 2, 0.4, false); // shopping bag
    }
    // helmet hooked on the left mirror stalk (ubiquitous KL parking)
    if (opts.helmet !== false) {
      const helm = sph(bike, 0.145, colored([0xf0ead8, 0xc22e24, 0x2456a8, 0x2c3e50][Math.floor(rnd(4))], 0.3),
        0.3, 1.22, -0.34, 1, 0.92, 1);
      helm.rotation.z = 0.35;
      const visor = box(bike, 0.16, 0.07, 0.2, colored(0x1c2c38, 0.15, 0.3), 0.4, 1.24, -0.34);
      visor.rotation.z = 0.35; visor.castShadow = false;
      box(bike, 0.26, 0.035, 0.26, M.seatBlack, 0.3, 1.1, -0.34).rotation.z = 0.35; // helmet rim
    }
    // engine, swingarm, exhaust, shocks, stand
    box(bike, 0.42, 0.3, 0.3, M.steelDark, -0.08, 0.3, 0);
    const chainCover = box(bike, 0.52, 0.13, 0.05, bodyMat, -0.42, 0.34, -0.13);
    chainCover.rotation.z = 0.04;
    for (const dir of [-1, 1]) {                                 // foot pegs
      const peg = cyl(bike, 0.025, 0.025, 0.14, M.seatBlack, -0.18, 0.34, dir * 0.24, 7);
      peg.rotation.x = Math.PI / 2;
    }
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
        colored([0x2e8a5a, 0xe8641c, 0x2456a8][Math.floor(rnd(3))], 0.6),
        -0.86, 1.1, 0);
      box(bike, 0.41, 0.09, 0.41, M.reflective, -0.86, 1.02, 0).castShadow = false; // box stripe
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
    const accent = colored([0x2e9e6b, 0xe8641c, 0x2456a8][Math.floor(rnd(3))], 0.5);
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
    box(c, 0.44, 0.06, 0.04, mat, 0, 0.98, -0.29).rotation.x = 0.14; // top rail
    for (const dir of [-1, 1])                                    // back posts + armrests
      tube(c, V(dir * 0.2, 0.45, -0.2), V(dir * 0.2, 0.98, -0.29), 0.022, 0.02, mat, 6);
    for (const [lx, lz] of [[-0.19, 0.18], [0.19, 0.18], [-0.19, -0.18], [0.19, -0.18]])
      tube(c, V(lx * 0.9, 0.45, lz * 0.9), V(lx * 1.12, 0, lz * 1.12), 0.024, 0.02, mat, 6);
    return c;
  }
  function cafeTableUmbrella(opts = {}) {
    const g = begin('cafeTableUmbrella', opts);
    const rnd = rng(opts.seed ?? 6);
    const low = opts.detail === 'low';
    g.userData.height = 2.6; g.userData.shadeRadius = 1.6;
    cyl(g, 0.34, 0.38, 0.09, M.concreteDark, 0, 0.045, 0, 14);   // umbrella base
    const tilt = rnd(-0.045, 0.045);
    const umb = new THREE.Group(); umb.rotation.z = tilt; g.add(umb);
    cyl(umb, 0.028, 0.032, 2.35, M.wood, 0, 1.22, 0, 8);         // pole
    cyl(umb, 0.05, 0.05, 0.12, M.steelDark, 0, 2.02, 0, 8);      // runner hub
    // scalloped canopy: cone whose rim alternates up/down per panel,
    // plus a striped valance skirt hanging from the rim
    const canopyGeo = cached('umb2', () => {
      const geo = new THREE.ConeGeometry(1.6, 0.52, 24, 1, true);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
        if (Math.hypot(x, z) > 1.2) { // rim vertices only
          const a = Math.atan2(z, x);
          pos.setY(i, y + Math.abs(Math.sin(a * 6)) * 0.09);
        }
      }
      geo.computeVertexNormals(); return geo;
    });
    const canopy = mesh(umb, canopyGeo, M.umbrella, 0, 2.3, 0);
    canopy.rotation.y = rnd(3);
    const valance = mesh(umb, cached('umbval', () =>
      new THREE.CylinderGeometry(1.58, 1.58, 0.17, 24, 1, true)), M.umbrella, 0, 2.0, 0);
    valance.rotation.y = canopy.rotation.y; valance.castShadow = false;
    sph(umb, 0.05, M.wood, 0, 2.62, 0);                          // finial
    for (let i = 0; i < 8; i++) {                                 // ribs + stretchers
      const a = i / 8 * Math.PI * 2 + canopy.rotation.y;
      tube(umb, V(0, 2.44, 0), V(Math.cos(a) * 1.56, 2.08, Math.sin(a) * 1.56), 0.011, 0.011, M.wood, 4).castShadow = false;
      tube(umb, V(0, 2.02, 0), V(Math.cos(a) * 0.85, 2.3, Math.sin(a) * 0.85), 0.008, 0.008, M.steelDark, 4).castShadow = false;
    }
    cyl(g, 0.54, 0.54, 0.035, M.white, 0, 0.74, 0, 20);          // table top
    const rimT = mesh(g, cached('tabrim', () => new THREE.TorusGeometry(0.54, 0.018, 6, 24)),
      M.steel, 0, 0.74, 0);
    rimT.rotation.x = Math.PI / 2;
    cyl(g, 0.035, 0.035, 0.7, M.steelDark, 0, 0.37, 0, 8);
    cyl(g, 0.3, 0.34, 0.04, M.steelDark, 0, 0.02, 0, 14);
    for (let i = 0; i < 3; i++) {                                 // teh cups, saucers, plates
      const a = rnd(Math.PI * 2), rr = rnd(0.18, 0.38);
      const cx = Math.cos(a) * rr, cz = Math.sin(a) * rr;
      cyl(g, 0.07, 0.055, 0.015, M.white, cx, 0.765, cz, 12).castShadow = false;
      cyl(g, 0.045, 0.035, 0.07, M.plastic[i % 4], cx, 0.81, cz, 10).castShadow = false;
      cyl(g, 0.038, 0.038, 0.012, colored(0xc98a4a, 0.35), cx, 0.845, cz, 10).castShadow = false; // teh
      const px = Math.cos(a + 1) * rr, pz = Math.sin(a + 1) * rr;
      cyl(g, 0.11, 0.09, 0.02, M.white, px, 0.77, pz, 14).castShadow = false;
      if (!low) blob(g, colored([0xd8a84a, 0xb87a3a, 0xe8d8a8][i % 3], 1),
        px, 0.8, pz, 0.075, 0.035, 0.075, i % 5, rnd(3), false);  // food mound
    }
    if (!low) {                                                   // tissue box + menu stand
      box(g, 0.2, 0.07, 0.11, colored(0x7ab8d8, 0.7), 0.14, 0.8, -0.2, 0.4).castShadow = false;
      box(g, 0.07, 0.05, 0.01, M.white, 0.14, 0.86, -0.2, 0.4).castShadow = false;
      const menu = box(g, 0.16, 0.22, 0.015, M.timetable, -0.2, 0.87, 0.16, -0.5);
      menu.rotation.x = -0.18; menu.castShadow = false;
    }
    const chairs = opts.chairs ?? 3;
    for (let i = 0; i < chairs; i++) {
      const a = i / chairs * Math.PI * 2 + rnd(0.5);
      plasticChair(g, Math.cos(a) * 0.92, Math.sin(a) * 0.92, -a - Math.PI / 2 + rnd(-0.3, 0.3),
        M.plastic[Math.floor(rnd(4))]);
    }
    if (!low) plasticStoolInto(g, 0.78, -0.55, Math.floor(rnd(4))); // spare stool
    return g;
  }
  function plasticStoolInto(p, x, z, ci) {
    const mat = M.plastic[ci % 4];
    cyl(p, 0.19, 0.17, 0.05, mat, x, 0.46, z, 14);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + 0.4;
      tube(p, V(x + Math.cos(a) * 0.13, 0.45, z + Math.sin(a) * 0.13),
        V(x + Math.cos(a) * 0.19, 0, z + Math.sin(a) * 0.19), 0.026, 0.022, mat, 6);
    }
  }

  // =======================================================================
  // CRATE STACK — slatted plastic crates (blue/red/green) stacked with
  // slight rotation, bottles in the top crate, stool + potted plant
  // companions at the threshold.
  // =======================================================================
  function crateOne(p, x, y, z, ry, mat, simple = false) {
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
      box(c, W, 0.05, 0.025, mat, 0, ySlat, D / 2 - 0.012).castShadow = false;
      box(c, W, 0.05, 0.025, mat, 0, ySlat, -D / 2 + 0.012).castShadow = false;
      if (!simple) {
        box(c, 0.025, 0.05, D, mat, W / 2 - 0.012, ySlat, 0).castShadow = false;
        box(c, 0.025, 0.05, D, mat, -W / 2 + 0.012, ySlat, 0).castShadow = false;
      }
    }
    for (let i = -1; i <= 1; i++) {                               // vertical ribs
      box(c, 0.035, H - 0.08, 0.02, mat, i * W / 3.4, H / 2, D / 2 - 0.01).castShadow = false;
      if (!simple)
        box(c, 0.035, H - 0.08, 0.02, mat, i * W / 3.4, H / 2, -D / 2 + 0.01).castShadow = false;
    }
    if (!simple) {
      box(c, 0.3, 0.09, 0.012, M.white, 0, 0.24, D / 2 + 0.004).castShadow = false; // label
      for (const dir of [-1, 1])                                  // hand holes
        box(c, 0.012, 0.07, 0.2, M.seatBlack, dir * (W / 2 + 0.002), 0.26, 0).castShadow = false;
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
        const bh = 0.17 + (i % 3) * 0.035;
        cyl(g, 0.04, 0.042, bh, colored([0x7a4a1e, 0x2e6b46, 0xd8d2c2, 0x9a3a2e][i % 4], 0.3),
          bx, y + bh / 2 - 0.04, bz, 9).castShadow = false;
        cyl(g, 0.018, 0.032, 0.1, M.plastic[i % 4], bx, y + bh + 0.015, bz, 8).castShadow = false; // neck+cap
      }
    }
    // shorter side stack (density) + leaning spare + cardboard + sack
    let sy = 0;
    for (let i = 0; i < 2; i++) {
      crateOne(g, 0.68, sy, -0.34, 0.22 + rnd(-0.08, 0.08), M.plastic[Math.floor(rnd(4))], true);
      sy += 0.345;
    }
    const spare = crateOne(g, 0.62, 0.02, 0.3, 0.5, M.plastic[Math.floor(rnd(4))], true);
    spare.rotation.z = 0.1;
    const card = box(g, 0.5, 0.42, 0.5, colored(0xb08d5a, 1), -0.62, 0.21, 0.24, 0.35);
    box(g, 0.52, 0.03, 0.2, colored(0x9a7a4c, 1), -0.62, 0.44, 0.24, 0.35);
    const flap = box(g, 0.48, 0.02, 0.24, colored(0xb08d5a, 1), -0.82, 0.5, 0.02, 0.35);
    flap.rotation.z = 0.7;                                        // open flap
    blob(g, colored(0xd8cfb8, 1), -0.55, 0.2, -0.42, 0.3, 0.24, 0.28, 3, 0.5); // rice sack
    card.castShadow = true;
    g.userData.height = Math.max(0.9, y + 0.3);
    setColliders(g, [
      { x: 0, z: 0, r: 0.55, height: Math.max(0.6, y) },
      { x: 0.68, z: -0.34, r: 0.48, height: 0.7 },
      { x: -0.6, z: 0.1, r: 0.5, height: 0.55 },
    ]);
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
