// kl-swarm-traffic.js — SWARM LANE 5/7 TRAFFIC + PEOPLE (drop-in builders)
// ============================================================================
// Improved vehicle / rider / pedestrian builders for the KL OSM city, matching
// what you actually see from the pavement in Bukit Bintang / KLCC: compact
// Perodua/Proton hatchbacks & sedans mostly silver / white / black / grey,
// X50/X70-style SUVs, Alza-style MPVs, pickups, blue-&-yellow taxis, green
// city buses + pink GoKL-style buses, cab-over box lorries, MANY kapchai /
// scooter motorbikes filtering between lanes and parked delivery riders with
// big top boxes, and dense pedestrians (umbrellas, hats, hijab, shopping
// bags, phones) at crossings and mall entrances. LEFT-HAND TRAFFIC, right-
// hand drive (driver sits on the +X side, doors that open to the kerb are
// on the -X side). No logos / brand badges are drawn — model names below are
// silhouette references only.
//
// CONVENTIONS (identical to kl-osm-city-library.js v1, so this is a swap):
//   * Forward is +Z, up is +Y, ground is y=0. Heading yaw = atan2(dx, dz).
//   * Lateral offset: pos = { x: p.x - p.dz*lat, z: p.z + p.dx*lat }.
//     lat > 0 is the LEFT side of travel. v1 uses lat=+3.1 for the driving
//     lane, +5.6 for the pavement, +4.6 parked, bikes weaving at 0.5..2.7.
//   * Return shapes are v1-compatible supersets:
//       makeCar        -> { g, wheels, ... }   (wheels spin on rotation.x)
//       makeBus/Lorry  -> { g, wheels, big:true, ... }
//       makeMotorcycle -> { g, wheels, lean, ... }
//       makeNPC        -> { g, hips, armL, armR, legL, legR, phase, speed }
//     Extra fields: kind, model, color, dims {hw, hl, h} (half-width /
//     half-length for colliders), brakeMats / headMats (emissive materials
//     the coordinator can brighten when braking), hold (NPC: which arm is
//     busy holding an umbrella/phone/bags and must not swing).
//
// INTEGRATION (coordinator, kl-osm-city-library.js — not edited by this lane):
//   import { createKLTraffic, lanePoint, filterLateral, brakeTarget,
//            stepAside, animateNPC, setBrakeLights } from './kl-swarm-traffic.js';
//   const T = createKLTraffic(THREE, { seed: 26 });
//   const c = T.makeCar();            // weighted KL fleet mix, see CAR_MODELS
//   const b = T.makeBus();            // or T.makeLorry()
//   const m = T.makeMotorcycle();     // kapchai/scooter, often delivery box
//   const n = T.makeNPC();            // umbrella/hat/hijab/bags/phone mix
//   // or call the standalone exports: makeCar(THREE, { model:'myvi', seed:7 })
//
// BEHAVIOUR NOTES — left-hand filtering / braking / step-aside:
//   * Cars keep lat=+3.1 (left lane). Overtaking / faster lane is lat closer
//     to 0 or negative on a two-way road — never put oncoming traffic at
//     lat>0 on the same polyline direction.
//   * Motorbikes FILTER: they do not sit in a lane centre. filterLateral()
//     weaves them in the gap between the car lane (3.1) and the kerb / next
//     lane, roughly lat 0.6..2.4, leaning into the weave. When traffic is
//     stopped at a red light they creep forward to the front of the queue
//     (target speed ~2-3 m/s while cars are at 0) and bunch at the stop
//     line — that front-of-queue bunch is the most KL-looking detail there
//     is. Parked delivery riders cluster at lat≈5.2-6.0 (pavement edge /
//     mall entrance) with lean + kickstand: makeMotorcycle({parked:true}).
//   * Braking: brakeTarget() generalises v1's in-lane check. Feed it every
//     obstacle ahead (player/rider, NPCs crossing, car ahead, filtering
//     bike that has cut in). It returns a target speed that eases to 0 with
//     a stopping gap, so cars brake early for a rider instead of clipping
//     them. Call setBrakeLights(car, car.v > target + 0.5) so the rear
//     lamps flare while decelerating — readable from behind / on a bike.
//   * NPC step-aside: stepAside() is v1's avoid logic as a pure helper —
//     pedestrians sidestep the player/rider within ~3.2 m, faster when
//     approached head-on, and drift back to their line afterwards. At
//     crossings, run NPCs across the carriageway (lat from +5.6 to -5.6)
//     in platoons during the pedestrian phase; cars must brakeTarget() on
//     them (range 22, width 2.2 in v1 already does this).
//   * Counts: v1 spawns 16 cars + 5 bus/lorry + 9 bikes + 54 NPCs. Street
//     View density wants roughly bikes >= cars: 14-18 bikes (a third of
//     them parked delivery), 54+ NPCs with extra platoons pinned at mall
//     entrances / crossings via makeCrowd(). Each builder is ~40-90 small
//     meshes with shared geometry/material caches; cull by distance as v1
//     already streams tiles, and reuse one createKLTraffic() instance.
//
// Deterministic: pass { seed } (or a shared { rng }) and the same fleet /
// crowd comes out every load. No assets, no textures from disk — plates,
// taxi signs and bus destination boards are tiny generated canvases.
//
// ROUND3 (lane A): NPCs get jointed elbows/knees (animateNPC bends them),
// neck+shoulders, smaller head, eyes, shaped hair, grounded shoes; moto
// rider shoulder/hem/knee-elbow pads; bicycle rider face/jersey/calf
// detail. Extra NPC parts are mostly fine-detail (LOD-hidden >45m).
// ROUND 2 (lane 5): richer close-up detail (door seams/wipers/projector
// lamps, bus passengers + ad panel + door poles, lorry curtain/tanker
// variants + chevrons, kapchai basket/chain/shocks, NPC patterned clothing
// / hijab pin+folds / striped umbrella / grocery bags, songkok/cane/school
// variants) plus a player-grade makeBicycleRider() with pedal/lean/steer
// animation. All additive — every v1 export/field is unchanged.
//   * Detail tiers: builders take { detail:'low'|'med'|'high' } (default
//     med). Fine detail lives in entity.detailGroup (NPCs: detailParts)
//     with castShadow off; call cullByDistance(entities, playerPos) once
//     per frame (or applyDistanceLOD(entity, dist)) to hide fine detail
//     past entity.lod.fine metres and the whole entity past lod.hide.
//     Parked/far spawns should pass detail:'low' to skip building it.
//   * Perf: box/cyl/sphere/capsule geometries are now shared via the geo
//     cache (was: one geometry per mesh), so a whole fleet reuses a few
//     hundred geometries instead of ~2,000.
//   * Animation hooks: animateNPC (holding arm stays put — use this
//     instead of swinging both arms inline), animateMotorcycle(bike,
//     {dt,speed,lean,time}), animateBicycleRider(rider, dt, speed, steer)
//     / rider.animate(dt, speed, steer). steer -1..1 (left..right).
// ============================================================================

// ---------- deterministic rng ----------
function makeRng(seed = 26) {
  let s = (seed * 9301 + 49297) % 233280; if (s <= 0) s += 233280;
  const rnd = (a = 1, b) => { s = (s * 9301 + 49297) % 233280; const r = s / 233280; return b === undefined ? r * a : a + r * (b - a); };
  rnd.pick = arr => arr[Math.floor(rnd(arr.length)) % arr.length];
  rnd.chance = p => rnd() < p;
  // weighted pick: entries are [value, weight]
  rnd.weighted = pairs => {
    let tot = 0; for (const p of pairs) tot += p[1];
    let r = rnd(tot);
    for (const p of pairs) { r -= p[1]; if (r <= 0) return p[0]; }
    return pairs[pairs.length - 1][0];
  };
  return rnd;
}
const rngOf = opts => opts.rng || makeRng(opts.seed ?? 26);

// ---------- shared caches (per THREE instance) ----------
const caches = new WeakMap();
function cache(THREE) {
  let c = caches.get(THREE);
  if (!c) { c = { mat: new Map(), geo: new Map(), tex: new Map() }; caches.set(THREE, c); }
  return c;
}
function mat(THREE, key, params) {
  const c = cache(THREE); let m = c.mat.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial(params); c.mat.set(key, m); }
  return m;
}
const M = THREE => ({
  dark:   mat(THREE, 'dark',   { color: 0x1d1f22, roughness: .92 }),
  tyre:   mat(THREE, 'tyre',   { color: 0x17181a, roughness: .98 }),
  glass:  mat(THREE, 'glass',  { color: 0x121e28, roughness: .32, metalness: .05, transparent: true, opacity: .97 }),
  glassBus: mat(THREE, 'glassBus', { color: 0x1a2c36, roughness: .12, metalness: .4 }),
  chrome: mat(THREE, 'chrome', { color: 0xc9d2d8, roughness: .22, metalness: .85 }),
  steel:  mat(THREE, 'steel',  { color: 0x9aa4ac, roughness: .35, metalness: .75 }),
  rim:    mat(THREE, 'rim',    { color: 0xb8bec4, roughness: .3, metalness: .8 }),
  interior: mat(THREE, 'interior', { color: 0x24262a, roughness: .95 }),
  white:  mat(THREE, 'white',  { color: 0xf4f4ee, roughness: .7 }),
  amber:  mat(THREE, 'amber',  { color: 0xe8890c, roughness: .4, emissive: 0x552f00 }),
  plate:  mat(THREE, 'plate',  { color: 0x101114, roughness: .5 }),
});
function geo(THREE, key, make) {
  const c = cache(THREE); let g = c.geo.get(key);
  if (!g) { g = make(); c.geo.set(key, g); }
  return g;
}
// tiny generated canvas texture (plates / signs / destination boards)
function canvasTex(THREE, key, w, h, draw) {
  const c = cache(THREE); let t = c.tex.get(key);
  if (t) return t;
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  c.tex.set(key, t); return t;
}
function plateMat(THREE, rnd) {
  const letters = 'VKLWABJNPST';
  const txt = `${letters[Math.floor(rnd(letters.length))]}${letters[Math.floor(rnd(letters.length))]}${letters[Math.floor(rnd(letters.length))]} ${1000 + Math.floor(rnd(9000))}`;
  const t = canvasTex(THREE, 'plate-' + txt, 256, 64, (g, w, h) => {
    g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2f2f2'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, w / 2, h / 2 + 2);
  });
  return t ? new THREE.MeshStandardMaterial({ map: t, roughness: .5 }) : M(THREE).plate;
}

// ---------- small build helpers ----------
// geometries are SHARED through the cache (round 2): identical boxes/cyls/
// spheres across the whole fleet reuse one GPU geometry. Never mutate a
// returned mesh's geometry in place — swap in a fresh one if you must.
const r3 = v => Math.round(v * 1000) / 1000;
function box(THREE, parent, w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo(THREE, `box${r3(w)}|${r3(h)}|${r3(d)}`, () => new THREE.BoxGeometry(w, h, d)), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; parent.add(m); return m;
}
function cyl(THREE, parent, r1, r2, h, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 14) {
  const m = new THREE.Mesh(geo(THREE, `cyl${r3(r1)}|${r3(r2)}|${r3(h)}|${seg}`, () => new THREE.CylinderGeometry(r1, r2, h, seg)), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; parent.add(m); return m;
}
function sph(THREE, parent, r, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo(THREE, `sph${r3(r)}`, () => new THREE.SphereGeometry(r, 14, 10)), material); // ROUND3 tri cut (was 18x14)
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = true; parent.add(m); return m;
}
// detail tiers + fine-detail group (hidden by applyDistanceLOD when far)
const detailLevel = opts => opts.detail === 'low' ? 0 : opts.detail === 'high' ? 2 : 1;
function fineGroup(THREE, parent) {
  const f = new THREE.Group(); f.name = 'fine-detail'; parent.add(f); return f;
}
function noShadow(o) { o.traverse(c => { c.castShadow = false; }); return o; }
// patterned cloth (NPC shirts/dresses/batik) as a tiny cached canvas
const cssHex = c => '#' + c.toString(16).padStart(6, '0');
function patternMat(THREE, base, pattern, accent = 0xffffff) {
  const key = `cloth-${base}-${pattern}-${accent}`;
  const t = canvasTex(THREE, key, 128, 128, (g, w, h) => {
    g.fillStyle = cssHex(base); g.fillRect(0, 0, w, h);
    g.fillStyle = cssHex(accent); g.strokeStyle = cssHex(accent);
    if (pattern === 'stripes') for (let y = 0; y < h; y += 24) g.fillRect(0, y, w, 9);
    else if (pattern === 'checks') { g.globalAlpha = .45; for (let i = 0; i < w; i += 32) { g.fillRect(i, 0, 13, h); g.fillRect(0, i, w, 13); } }
    else if (pattern === 'dots') for (let y = 12; y < h; y += 28) for (let x = 12; x < w; x += 28) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    else if (pattern === 'batik') { g.lineWidth = 4; for (let y = 0; y <= h; y += 32) for (let x = 0; x <= w; x += 32) {
      g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x + 16, y); g.lineTo(x + 32, y + 16); g.lineTo(x + 16, y + 32); g.closePath(); g.stroke();
      g.beginPath(); g.arc(x + 16, y + 16, 4, 0, 7); g.fill(); } }
  });
  if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return mat(THREE, key, t ? { map: t, roughness: .92 } : { color: base, roughness: .92 });
}
// capsule limb between two points (arms to handlebars, forks, umbrella ribs…)
function limb(THREE, parent, a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const dir = B.clone().sub(A), len = Math.max(dir.length() - r * 1.2, .01);
  const m = new THREE.Mesh(geo(THREE, `cap${r3(r)}|${r3(len)}`, () => new THREE.CapsuleGeometry(r, len, 3, 10)), material);
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; parent.add(m); return m;
}
// extrude a side profile (points are [forwardZ, upY]) across a width.
// Gives cars/bikes a real silhouette (sloped nose, raked screen) for 1 mesh.
function profile(THREE, parent, pts, width, material, bevel = .035) {
  const key = 'prof' + pts.flat().map(v => v.toFixed(2)).join(',') + '|' + width.toFixed(2);
  const g = geo(THREE, key, () => {
    const shape = new THREE.Shape();
    pts.forEach(([z, y], i) => i ? shape.lineTo(z, y) : shape.moveTo(z, y));
    shape.closePath();
    const depth = Math.max(width - bevel * 2, .02);
    const eg = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * .8, bevelSegments: 2, steps: 1 });
    eg.rotateY(-Math.PI / 2);            // shape +X (forward) -> +Z, extrude -> -X
    eg.translate(width / 2, 0, 0);
    return eg;
  });
  const m = new THREE.Mesh(g, material);
  m.castShadow = true; parent.add(m); return m;
}
// one spinnable wheel: group origin at axle, spin with rotation.x += v*dt/r
function makeWheel(THREE, r, w, opts = {}) {
  const m = M(THREE), g = new THREE.Group();
  const tyre = new THREE.Mesh(geo(THREE, `tyre${r}|${w}`, () => new THREE.TorusGeometry(r - w / 2, w / 2, 10, 24)), m.tyre);
  tyre.rotation.y = Math.PI / 2; tyre.castShadow = true; g.add(tyre);
  const rimR = r - w * .72;
  if (opts.openRim) { // wire-spoke wheel: rim is a ring, spokes show through
    const rim = new THREE.Mesh(geo(THREE, `rimring${r3(rimR)}`, () => new THREE.TorusGeometry(rimR, .016, 6, 28)), m.steel);
    rim.rotation.y = Math.PI / 2; g.add(rim);
  } else {
    const rim = new THREE.Mesh(geo(THREE, `rim${rimR}|${w}`, () => new THREE.CylinderGeometry(rimR, rimR, w * .82, 18)), opts.darkRim ? m.dark : m.rim);
    rim.rotation.z = Math.PI / 2; g.add(rim);
  }
  const nSpokes = opts.spokeCount ?? 5;
  if (opts.spokes !== false) for (let i = 0; i < nSpokes; i++) {
    const pivot = new THREE.Group(); pivot.rotation.x = i / nSpokes * Math.PI * 2; g.add(pivot);
    if (opts.thinSpokes) box(THREE, pivot, w * .45, rimR * .98, .014, m.steel, 0, rimR * .48, 0); // wire spokes (kapchai/bicycle)
    else box(THREE, pivot, w * .9, rimR * .92, rimR * .3, opts.darkRim ? m.steel : m.dark, 0, rimR * .45, 0);
  }
  cyl(THREE, g, rimR * .3, rimR * .3, w * .95, m.steel, 0, 0, 0, 0, 0, Math.PI / 2, 12);
  g.userData.r = r;
  return g;
}
function addWheels(THREE, parent, positions, r, w, opts) {
  const wheels = [];
  for (const [x, z] of positions) {
    const wh = makeWheel(THREE, r, w, opts);
    wh.position.set(x, r, z); parent.add(wh); wheels.push(wh);
  }
  return wheels;
}
// dark arch disc behind a wheel so the body reads as cut out around it
function arch(THREE, parent, x, z, r) {
  const m = new THREE.Mesh(geo(THREE, 'arch' + r, () => new THREE.CircleGeometry(r, 20)), M(THREE).dark);
  m.position.set(x, r * .92, z); m.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
  parent.add(m); return m;
}

// ============================================================================
// CARS — compact Perodua/Proton fleet, SUVs, MPV, pickup, taxi
// ============================================================================
export const CAR_COLORS = [ // KL street mix: silver/white/black/grey dominate
  [0xc7ccd1, 22], [0xf2f2f0, 20], [0x1c1e22, 16], [0x8d959d, 12], [0x565d64, 7],
  [0x9e2b25, 5], [0x274b73, 5], [0x6e1f2a, 3], [0x2e5f4f, 3], [0xd8cfc0, 3],
  [0x3a6ea8, 2], [0xe0e4e8, 2],
];
// silhouette references only (no badges): L/W in metres, belt/roof heights,
// cab = glasshouse front/rear z, roofF/roofR = roof panel ends
export const CAR_MODELS = {
  myvi:   { label: 'Perodua Myvi hatch',  L: 3.95, W: 1.73, belt: .98, roof: 1.50, cabF: .78,  cabR: -1.42, roofF: .18,  roofR: -1.18, nose: .86, tail: 1.02, wheelR: .31, wb: 2.50, type: 'hatch', w: 20 },
  axia:   { label: 'Perodua Axia hatch',  L: 3.64, W: 1.62, belt: .96, roof: 1.50, cabF: .72,  cabR: -1.28, roofF: .14,  roofR: -1.05, nose: .84, tail: 1.00, wheelR: .29, wb: 2.45, type: 'hatch', w: 12 },
  bezza:  { label: 'Perodua Bezza sedan', L: 4.17, W: 1.71, belt: .94, roof: 1.51, cabF: .82,  cabR: -1.05, roofF: .22,  roofR: -.78,  nose: .84, tail: 1.04, wheelR: .30, wb: 2.55, type: 'sedan', w: 13 },
  saga:   { label: 'Proton Saga sedan',   L: 4.33, W: 1.69, belt: .95, roof: 1.50, cabF: .88,  cabR: -1.12, roofF: .26,  roofR: -.84,  nose: .86, tail: 1.05, wheelR: .31, wb: 2.47, type: 'sedan', w: 11 },
  persona:{ label: 'Proton Persona sedan',L: 4.36, W: 1.72, belt: .96, roof: 1.51, cabF: .90,  cabR: -1.14, roofF: .28,  roofR: -.86,  nose: .87, tail: 1.06, wheelR: .31, wb: 2.55, type: 'sedan', w: 6 },
  x50:    { label: 'Proton X50 SUV',      L: 4.33, W: 1.80, belt: 1.08, roof: 1.61, cabF: .86,  cabR: -1.52, roofF: .24,  roofR: -1.30, nose: 1.00, tail: 1.14, wheelR: .35, wb: 2.60, type: 'suv',   w: 10 },
  x70:    { label: 'Proton X70 SUV',      L: 4.51, W: 1.83, belt: 1.10, roof: 1.69, cabF: .92,  cabR: -1.62, roofF: .28,  roofR: -1.40, nose: 1.03, tail: 1.17, wheelR: .36, wb: 2.67, type: 'suv',   w: 6 },
  alza:   { label: 'Perodua Alza MPV',    L: 4.43, W: 1.73, belt: 1.04, roof: 1.67, cabF: .95,  cabR: -1.78, roofF: .34,  roofR: -1.60, nose: .94, tail: 1.10, wheelR: .32, wb: 2.75, type: 'mpv',   w: 8 },
  pickup: { label: 'double-cab pickup',   L: 5.30, W: 1.87, belt: 1.12, roof: 1.81, cabF: 1.05, cabR: -.55,  roofF: .48,  roofR: -.42,  nose: 1.10, tail: 1.18, wheelR: .39, wb: 3.10, type: 'pickup', w: 5 },
  taxi:   { label: 'KL taxi (Saga/Persona)', L: 4.33, W: 1.70, belt: .95, roof: 1.52, cabF: .88, cabR: -1.12, roofF: .26, roofR: -.84, nose: .86, tail: 1.05, wheelR: .31, wb: 2.50, type: 'sedan', w: 0 },
};
const TAXI_LIVERIES = [[0x1d4e9e, 0xf2c230], [0xf2c230, 0x1d4e9e], [0xe8e8e8, 0xc22e2e]]; // body, stripe

export function makeCar(THREE, opts = {}) {
  const rnd = rngOf(opts), m = M(THREE);
  const taxi = opts.taxi ?? (opts.model === 'taxi' || rnd.chance(.09));
  const modelKey = taxi ? 'taxi'
    : (opts.model && CAR_MODELS[opts.model] ? opts.model
      : rnd.weighted(Object.entries(CAR_MODELS).filter(([, v]) => v.w > 0).map(([k, v]) => [k, v.w])));
  const S = CAR_MODELS[modelKey], { L, W } = S;
  const livery = taxi ? rnd.pick(TAXI_LIVERIES) : null;
  const color = opts.color ?? (taxi ? livery[0] : rnd.weighted(CAR_COLORS));
  const paint = new THREE.MeshStandardMaterial({ color, roughness: .32, metalness: .5 });
  const g = new THREE.Group(); g.name = 'car-' + modelKey;
  const fz = L / 2, rz = -L / 2;

  // lower body silhouette: sloped nose, beltline, short tail / trunk deck
  profile(THREE, g, [
    [rz + .06, .26], [rz, S.tail - .18], [rz + .07, S.tail],
    [S.cabR - .1, S.belt + .03], [S.cabF + .12, S.belt + .02],
    [fz - .62, S.nose + .1], [fz - .1, S.nose], [fz, S.nose - .34],
    [fz - .03, .3], [fz - .3, .22], [rz + .3, .22],
  ], W, paint, .045);
  // glasshouse + roof panel + pillars
  profile(THREE, g, [[S.cabR, S.belt - .04], [S.roofR, S.roof], [S.roofF, S.roof], [S.cabF, S.belt - .04]], W - .18, m.glass, .03);
  profile(THREE, g, [[S.roofR - .07, S.roof - .015], [S.roofR - .02, S.roof + .045], [S.roofF + .02, S.roof + .045], [S.roofF + .07, S.roof - .015]], W - .14, paint, .025);
  for (const sx of [-1, 1]) {
    const px = sx * (W / 2 - .085);
    limb(THREE, g, [px, S.belt, S.cabF - .04], [px, S.roof, S.roofF + .02], .032, paint);       // A-pillar
    box(THREE, g, .045, S.roof - S.belt, .07, m.dark, px, (S.roof + S.belt) / 2, (S.roofF + S.roofR) / 2); // B-pillar
    limb(THREE, g, [px, S.belt, S.cabR + .05], [px, S.roof, S.roofR - .02], .04, paint);        // C-pillar
    box(THREE, g, .02, .035, S.cabF - S.cabR, m.chrome, sx * (W / 2 - .06), S.belt + .01, (S.cabF + S.cabR) / 2); // window trim
    // door handles + character line + skirt / cladding
    box(THREE, g, .025, .035, .2, m.dark, sx * (W / 2 + .005), S.belt - .14, S.roofF - .28);
    box(THREE, g, .025, .035, .2, m.dark, sx * (W / 2 + .005), S.belt - .14, S.roofR + .32);
    box(THREE, g, .015, .03, L * .62, m.dark, sx * (W / 2 + .002), S.belt - .34, -.1, .045);
    box(THREE, g, .04, S.type === 'suv' || S.type === 'pickup' ? .2 : .12, S.wb - .5,
      S.type === 'suv' || S.type === 'pickup' ? m.dark : paint, sx * (W / 2 - .02), .3, 0);
    if (taxi) box(THREE, g, .02, .16, L * .8, new THREE.MeshStandardMaterial({ color: livery[1], roughness: .5 }), sx * (W / 2 + .004), .62, 0);
    // mirror: stalk + painted housing + glass facing the driver
    limb(THREE, g, [sx * (W / 2 - .05), S.belt + .06, S.cabF - .18], [sx * (W / 2 + .09), S.belt + .12, S.cabF - .16], .022, m.dark);
    box(THREE, g, .07, .13, .2, paint, sx * (W / 2 + .13), S.belt + .13, S.cabF - .16);
    box(THREE, g, .055, .105, .012, m.chrome, sx * (W / 2 + .13), S.belt + .13, S.cabF - .27);
  }
  // interior hint + right-hand-drive wheel + driver (most cars are occupied)
  box(THREE, g, W - .34, .34, S.cabF - S.cabR - .2, m.interior, 0, S.belt + .1, (S.cabF + S.cabR) / 2);
  for (const sx of [-.38, .38]) box(THREE, g, .34, .3, .12, m.interior, sx, S.belt + .34, S.roofF - .42); // headrests
  const swheel = new THREE.Mesh(geo(THREE, 'swheel', () => new THREE.TorusGeometry(.17, .025, 8, 20)), m.dark);
  swheel.position.set(.38, S.belt + .22, S.cabF - .38); swheel.rotation.x = -.5; g.add(swheel); // RHD: +X
  if (opts.driver !== false && rnd.chance(.85)) {
    const skin = new THREE.MeshStandardMaterial({ color: rnd.pick([0x8a5a3b, 0xa06a42, 0xc08a5e, 0xd9a878]), roughness: .65 });
    sph(THREE, g, .115, skin, .38, S.belt + .42, S.roofF - .34, .92, 1.08, .98);
    sph(THREE, g, .12, mat(THREE, 'hairD', { color: 0x1a1410, roughness: .9 }), .38, S.belt + .47, S.roofF - .37, .95, .8, .95);
    box(THREE, g, .36, .34, .18, new THREE.MeshStandardMaterial({ color: rnd.pick([0x3f6fb5, 0xf0ead8, 0x2c3e50, 0xc94f4f]), roughness: .9 }), .38, S.belt + .14, S.roofF - .36);
  }
  // front face: grille, swept headlights + DRL, intake, fog lamps, plate
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffdf9e, emissiveIntensity: .55, roughness: .25 });
  box(THREE, g, W * .52, .17, .05, m.dark, 0, S.nose - .13, fz + .005);
  box(THREE, g, W * .52, .035, .055, m.chrome, 0, S.nose - .08, fz + .008);
  cyl(THREE, g, .055, .055, .03, m.chrome, 0, S.nose - .14, fz + .03, Math.PI / 2, 0, 0, 16);
  for (const sx of [-1, 1]) {
    box(THREE, g, .42, .13, .06, headMat, sx * (W / 2 - .3), S.nose - .1, fz - .015, 0, sx * -.32);
    box(THREE, g, .4, .03, .065, m.white, sx * (W / 2 - .3), S.nose - .045, fz - .01, 0, sx * -.32); // DRL
    box(THREE, g, .12, .09, .05, m.amber, sx * (W / 2 - .09), S.nose - .12, fz - .07, 0, sx * -.5);
    cyl(THREE, g, .055, .055, .04, headMat, sx * (W / 2 - .24), .42, fz - .01, Math.PI / 2, 0, 0, 12); // fog
  }
  box(THREE, g, W * .72, .16, .05, m.dark, 0, .38, fz - .01);
  const plate = plateMat(THREE, rnd);
  box(THREE, g, .46, .12, .02, plate, 0, .56, fz + .015);
  box(THREE, g, .46, .12, .02, plate, 0, .62, rz - .015, 0, Math.PI);
  // rear: full-width-ish tail lamps (brake material), valance, exhaust
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xa8232a, emissive: 0x7a0d12, emissiveIntensity: .5, roughness: .3 });
  for (const sx of [-1, 1]) {
    box(THREE, g, .44, .14, .06, brakeMat, sx * (W / 2 - .31), S.tail - .12, rz + .01, 0, sx * .28);
    box(THREE, g, .16, .05, .05, m.amber, sx * (W / 2 - .1), S.tail - .12, rz + .05, 0, sx * .5);
  }
  box(THREE, g, W * .8, .15, .05, m.dark, 0, .36, rz + .01);
  cyl(THREE, g, .035, .04, .16, m.chrome, -(W / 2 - .3), .24, rz - .04, Math.PI / 2, 0, 0, 10);
  // type details
  if (S.type === 'hatch' || S.type === 'suv' || S.type === 'mpv') {
    box(THREE, g, W - .3, .05, .3, paint, 0, S.roof + .03, S.roofR - .1, .18);                    // spoiler lip
    box(THREE, g, .5, .025, .03, m.dark, 0, S.belt + .22, S.cabR - .03, -.5);                     // rear wiper
  }
  if (S.type === 'suv' || S.type === 'mpv') for (const sx of [-1, 1])
    box(THREE, g, .05, .05, S.roofF - S.roofR - .15, m.steel, sx * (W / 2 - .24), S.roof + .09, (S.roofF + S.roofR) / 2); // roof rails
  if (S.type === 'pickup') { // open bed behind the cab
    box(THREE, g, W - .24, .1, 1.85, m.dark, 0, .86, -1.62);
    for (const sx of [-1, 1]) box(THREE, g, .09, .42, 1.95, paint, sx * (W / 2 - .06), 1.02, -1.62);
    box(THREE, g, W - .1, .42, .09, paint, 0, 1.02, rz + .08);
    box(THREE, g, .9, .06, .3, m.dark, 0, .32, -.2);                                              // side step hint
  }
  if (taxi) {
    const t = canvasTex(THREE, 'taxi-sign', 256, 96, (c2, w, h) => {
      c2.fillStyle = '#fff8e6'; c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#1d4e9e'; c2.font = 'bold 58px Arial'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.fillText('TEKSI', w / 2, h / 2 + 2);
    });
    const signM = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35, roughness: .5 });
    box(THREE, g, .62, .2, .26, t ? signM : m.white, 0, S.roof + .16, -.3);
    box(THREE, g, .3, .06, .18, m.dark, 0, S.roof + .05, -.3);
  } else if (rnd.chance(.3)) { // e-hailing sticker, windscreen corner
    box(THREE, g, .16, .11, .012, mat(THREE, 'ehail', { color: 0x00b14f, roughness: .6 }), -(W / 2 - .28), S.belt + .16, S.cabF - .1, -.62);
  }
  // shark-fin antenna
  profile(THREE, g, [[S.roofR + .32, S.roof + .04], [S.roofR + .14, S.roof + .16], [S.roofR + .05, S.roof + .04]], .05, paint, .01);
  // ---- round-2 fine detail (own group, shadowless, LOD-hidden when far) ----
  const dl = detailLevel(opts), fine = fineGroup(THREE, g);
  if (dl > 0) {
    for (const sx of [-1, 1]) {
      const px = sx * (W / 2 + .004);
      for (const dz of [S.cabF - .28, (S.roofF + S.roofR) / 2, S.cabR + .3]) // door shut lines
        box(THREE, fine, .012, S.belt - .38, .018, m.dark, px, (S.belt + .34) / 2 + .12, dz);
      box(THREE, fine, .014, .05, .14, m.amber, px, S.belt - .2, S.cabF - .42);            // side repeater
      box(THREE, fine, .05, .16, .3, m.dark, sx * (W / 2 - .1), .17, -S.wb / 2 - S.wheelR - .06); // rear mudflap
      if (dl > 1) box(THREE, fine, .05, .14, .26, m.dark, sx * (W / 2 - .1), .16, S.wb / 2 - S.wheelR - .05); // front mudflap
      cyl(THREE, fine, .07, .07, .03, m.dark, sx * (W / 2 - .3), S.nose - .1, fz + .025, Math.PI / 2, 0, 0, 14); // projector lens
      if (dl > 1) cyl(THREE, fine, .04, .04, .035, m.chrome, sx * (W / 2 - .3), S.nose - .1, fz + .03, Math.PI / 2, 0, 0, 12);
      box(THREE, fine, .3, .025, .02, m.white, sx * (W / 2 - .31), S.tail - .12, rz - .025); // tail-lamp segment
      box(THREE, fine, .16, .05, .02, brakeMat, sx * (W / 2 - .22), .42, rz - .03);         // rear reflector
      box(THREE, fine, .07, .03, .16, m.amber, sx * (W / 2 + .13), S.belt + .13, S.cabF - .05); // mirror indicator
      limb(THREE, fine, [sx * .34, S.belt + .04, S.cabF - .03], [sx * .13, S.belt + .4, S.cabF - .3], .013, m.dark); // wiper
      if (S.type === 'suv' || S.type === 'pickup')
        box(THREE, fine, .16, .05, S.wb - .7, m.dark, sx * (W / 2 + .04), .34, 0);           // side step
    }
    const flap = new THREE.Mesh(geo(THREE, 'flap', () => new THREE.CircleGeometry(.085, 16)), paint);
    flap.position.set(-(W / 2 + .006), S.belt - .28, -S.wb / 2 + .62); flap.rotation.y = -Math.PI / 2; fine.add(flap); // fuel flap
    box(THREE, fine, W * .86, .05, .03, m.dark, 0, .5, fz + .01);                           // bumper rub strips
    box(THREE, fine, W * .86, .05, .03, m.dark, 0, .52, rz - .01);
    box(THREE, fine, .42, .045, .03, brakeMat, 0, S.roof - .07, S.roofR - .14, .5);          // high brake light
    box(THREE, fine, .3, .09, .03, m.dark, 0, S.roof - .16, S.cabF - .42, -.4);              // rear-view mirror
    limb(THREE, fine, [.2, S.belt + .34, S.roofF - .24], [.52, S.belt + .02, S.roofF - .26], .022, m.dark); // driver seatbelt
    if (rnd.chance(.38)) { // front passenger (left seat, RHD car)
      const skin2 = new THREE.MeshStandardMaterial({ color: rnd.pick(SKINS), roughness: .65 });
      sph(THREE, fine, .11, skin2, -.38, S.belt + .4, S.roofF - .34, .92, 1.08, .98);
      sph(THREE, fine, .125, mat(THREE, 'hairD', { color: 0x1a1410, roughness: .9 }), -.38, S.belt + .45, S.roofF - .38, .95, .85, .95);
      box(THREE, fine, .34, .32, .17, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), -.38, S.belt + .13, S.roofF - .36);
    }
    if (opts.roofBox ?? ((S.type === 'suv' || S.type === 'mpv') && rnd.chance(.16))) { // holiday roof box
      const rb = mat(THREE, 'roofbox', { color: 0x2c2e30, roughness: .55 });
      box(THREE, fine, .78, .3, 1.5, rb, 0, S.roof + .26, (S.roofF + S.roofR) / 2);
      box(THREE, fine, .7, .1, 1.34, rb, 0, S.roof + .44, (S.roofF + S.roofR) / 2);
    }
    if (taxi) { // door lettering both sides
      const dt = canvasTex(THREE, 'taxi-door', 256, 96, (c2, w, h) => {
        c2.clearRect(0, 0, w, h); c2.fillStyle = '#ffffff'; c2.font = 'bold 52px Arial';
        c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('TEKSI', w / 2, h / 2);
      });
      if (dt) for (const sx of [-1, 1]) {
        const p = box(THREE, fine, .012, .3, .8, new THREE.MeshStandardMaterial({ map: dt, transparent: true, roughness: .6 }),
          sx * (W / 2 + .008), .78, -.1);
        if (sx < 0) p.rotation.y = Math.PI;
      }
    }
    if (dl > 1) for (let i = 0; i < 3; i++) // rear-screen demister lines
      box(THREE, fine, W - .5, .012, .012, m.dark, 0, S.belt + .16 + i * .13, S.cabR + .1 + i * .09, -.55);
    noShadow(fine);
  }
  // wheels + arches
  const wz = S.wb / 2, wx = W / 2 - .08;
  for (const sx of [-1, 1]) for (const zz of [wz, -wz]) arch(THREE, g, sx * (W / 2 - .045), zz, S.wheelR + .085);
  const wheels = addWheels(THREE, g, [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]], S.wheelR, .21, { darkRim: rnd.chance(.35) });
  return {
    g, wheels, kind: 'car', model: modelKey, label: S.label, taxi, color,
    dims: { hw: W / 2 + .14, hl: L / 2, h: S.roof + .06 },
    brakeMats: [brakeMat], headMats: [headMat], wheelR: S.wheelR,
    detailGroup: fine, lod: { fine: 70, hide: 300 },
  };
}

// ============================================================================
// BUS + LORRY
// ============================================================================
const BUS_LIVERIES = [
  { body: 0x2e7d6b, stripe: 0xf2f2f0, label: 'green city bus' },
  { body: 0xd6336c, stripe: 0xffffff, label: 'pink GoKL-style bus' },
  { body: 0xe8e8e8, stripe: 0x2f5f9e, label: 'white/blue bus' },
  { body: 0x2f5f9e, stripe: 0xf2c230, label: 'blue bus' },
];
const BUS_ROUTES = [['100', 'Bukit Bintang'], ['402', 'KLCC'], ['GOKL', 'Pasar Seni'], ['300', 'Titiwangsa'], ['772', 'Mid Valley'], ['GOKL', 'KL Sentral']];

export function makeBus(THREE, opts = {}) {
  const rnd = rngOf(opts), m = M(THREE);
  const liv = opts.livery ?? rnd.pick(BUS_LIVERIES);
  const route = opts.route ?? rnd.pick(BUS_ROUTES);
  const L = 10.8, W = 2.5, H = 3.0;
  const paint = new THREE.MeshStandardMaterial({ color: liv.body, roughness: .42, metalness: .25 });
  const stripeM = new THREE.MeshStandardMaterial({ color: liv.stripe, roughness: .5 });
  const g = new THREE.Group(); g.name = 'bus';
  // rounded-front body shell
  profile(THREE, g, [
    [-L / 2 + .08, .35], [-L / 2, H - .35], [-L / 2 + .25, H - .05], [L / 2 - .75, H - .05],
    [L / 2 - .12, H - .55], [L / 2, 1.15], [L / 2 - .05, .42], [L / 2 - .4, .32], [-L / 2 + .4, .32],
  ], W, paint, .06);
  // window band with pillars (both sides) + windscreen
  for (const sx of [-1, 1]) {
    box(THREE, g, .04, 1.0, L - 1.7, m.glassBus, sx * (W / 2 + .005), 2.18, -.35);
    for (let i = 0; i < 8; i++) box(THREE, g, .05, 1.02, .09, paint, sx * (W / 2 + .012), 2.18, -L / 2 + 1.15 + i * 1.18);
    box(THREE, g, .03, .34, L - .8, stripeM, sx * (W / 2 + .008), 1.28, -.1);                    // side stripe
    box(THREE, g, .03, .5, L - 1.2, m.dark, sx * (W / 2 - .01), .58, 0);                         // skirt
  }
  box(THREE, g, W - .3, 1.15, .06, m.glassBus, 0, 2.12, L / 2 - .16, -.16);                       // windscreen
  box(THREE, g, .05, 1.1, .07, paint, 0, 2.12, L / 2 - .14, -.16);
  for (const sx of [-1, 1]) box(THREE, g, .55, .03, .03, m.dark, sx * .55, 1.62, L / 2 - .05, 0, 0, sx * .5); // wipers
  // destination LED board (front) + side route box
  const dest = canvasTex(THREE, 'dest-' + route.join('-'), 512, 80, (c2, w, h) => {
    c2.fillStyle = '#0a0a0a'; c2.fillRect(0, 0, w, h);
    c2.fillStyle = '#ffb020'; c2.font = 'bold 46px Arial'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
    c2.fillText(`${route[0]}  ${route[1]}`, w / 2, h / 2 + 2);
  });
  const destM = dest ? new THREE.MeshStandardMaterial({ map: dest, emissive: 0xffffff, emissiveMap: dest, emissiveIntensity: .8 }) : m.dark;
  box(THREE, g, 1.9, .34, .07, destM, 0, 2.82, L / 2 - .3, -.1);
  box(THREE, g, .05, .3, 1.15, destM, -(W / 2 + .02), 2.62, L / 2 - 1.5);
  // doors on the KERB side (-X in left-hand traffic): front + middle, glazed
  for (const dz of [L / 2 - 1.35, -.4]) {
    box(THREE, g, .06, 2.05, 1.24, m.dark, -(W / 2 + .01), 1.42, dz);
    for (const s2 of [-1, 1]) box(THREE, g, .07, 1.5, .54, m.glassBus, -(W / 2 + .02), 1.68, dz + s2 * .3);
    box(THREE, g, .07, .08, 1.24, stripeM, -(W / 2 + .02), .52, dz);
    box(THREE, g, .3, .07, 1.1, m.steel, -(W / 2 + .1), .3, dz);                                  // step
  }
  // front/rear lamps, grille, plates, mirrors on arms, roof AC pod
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffdf9e, emissiveIntensity: .6, roughness: .25 });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xa8232a, emissive: 0x7a0d12, emissiveIntensity: .5, roughness: .3 });
  for (const sx of [-1, 1]) {
    cyl(THREE, g, .14, .14, .06, headMat, sx * (W / 2 - .42), .95, L / 2 - .02, Math.PI / 2, 0, 0, 16);
    cyl(THREE, g, .09, .09, .06, m.amber, sx * (W / 2 - .16), .95, L / 2 - .04, Math.PI / 2, 0, 0, 12);
    box(THREE, g, .2, .62, .06, brakeMat, sx * (W / 2 - .28), 1.25, -L / 2 - .01);
    limb(THREE, g, [sx * (W / 2 - .1), 2.55, L / 2 - .5], [sx * (W / 2 + .3), 2.5, L / 2 - .28], .028, m.dark);
    box(THREE, g, .09, .42, .2, m.dark, sx * (W / 2 + .32), 2.32, L / 2 - .26);
    box(THREE, g, .07, .36, .012, m.chrome, sx * (W / 2 + .32), 2.32, L / 2 - .37);
  }
  box(THREE, g, 1.3, .3, .06, m.dark, 0, .78, L / 2 - .01);
  const plate = plateMat(THREE, rnd);
  box(THREE, g, .5, .13, .02, plate, 0, .5, L / 2 + .01);
  box(THREE, g, .5, .13, .02, plate, 0, .62, -L / 2 - .02, 0, Math.PI);
  box(THREE, g, 1.7, .22, 4.6, m.white, 0, H + .08, -.6);                                         // AC pod
  box(THREE, g, W - .5, .7, .06, m.dark, 0, 1.95, -L / 2 - .01);                                  // rear grille
  // ---- round-2 fine detail ----
  const dl = detailLevel(opts), fine = fineGroup(THREE, g);
  if (dl > 0) {
    const poleM = mat(THREE, 'buspole', { color: 0xf2c230, roughness: .45, metalness: .3 });
    for (const dz of [L / 2 - 1.35, -.4]) { // yellow grab poles + door edge warning stripes
      cyl(THREE, fine, .025, .025, 1.9, poleM, -(W / 2 - .12), 1.45, dz, 0, 0, 0, 8);
      box(THREE, fine, .02, 2.0, .07, poleM, -(W / 2 + .045), 1.42, dz + .6);
      box(THREE, fine, .02, 2.0, .07, poleM, -(W / 2 + .045), 1.42, dz - .6);
    }
    // passengers behind the glass: flattened heads (some hijab) along both sides
    const nPax = dl > 1 ? 9 : 5;
    for (const sx of [-1, 1]) for (let i = 0; i < nPax; i++) {
      if (!rnd.chance(.72)) continue;
      const pz = -L / 2 + 1.7 + i * ((L - 3.4) / Math.max(nPax - 1, 1)) + rnd(-.15, .15);
      const hijab = rnd.chance(.3);
      sph(THREE, fine, .13, new THREE.MeshStandardMaterial({
        color: hijab ? rnd.pick(HIJAB) : rnd.pick(SKINS), roughness: .8 }),
        sx * (W / 2 - .02), 2.28 + rnd(-.04, .04), pz, .45, 1.05, .95);
      if (!hijab) sph(THREE, fine, .125, mat(THREE, 'hairD', { color: 0x1a1410, roughness: .9 }),
        sx * (W / 2 - .02), 2.36, pz - .02, .45, .75, .95);
      if (dl > 1) box(THREE, fine, .06, .34, .36, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }),
        sx * (W / 2 - .03), 1.92, pz);
    }
    // driver (right seat) + big steering wheel behind the windscreen
    sph(THREE, fine, .14, new THREE.MeshStandardMaterial({ color: rnd.pick(SKINS), roughness: .65 }), .62, 2.18, L / 2 - .75, .92, 1.08, .98);
    box(THREE, fine, .44, .5, .24, new THREE.MeshStandardMaterial({ color: 0x2e5f4f, roughness: .9 }), .62, 1.78, L / 2 - .8);
    const bsw = new THREE.Mesh(geo(THREE, 'buswheel', () => new THREE.TorusGeometry(.27, .03, 8, 22)), m.dark);
    bsw.position.set(.62, 1.72, L / 2 - .45); bsw.rotation.x = -.65; fine.add(bsw);
    // side ad panel (generic, no brands) on the offside + route disc at rear
    const ad = canvasTex(THREE, 'bus-ad-' + liv.body, 512, 160, (c2, w, h) => {
      c2.fillStyle = '#fdf6e3'; c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#d6336c'; c2.beginPath(); c2.arc(90, 80, 58, 0, 7); c2.fill();
      c2.fillStyle = '#20503c'; c2.font = 'bold 56px Arial'; c2.textAlign = 'left'; c2.textBaseline = 'middle';
      c2.fillText('JOM NAIK BAS', 170, 62);
      c2.font = '34px Arial'; c2.fillStyle = '#5a6a62'; c2.fillText('Kuala Lumpur • setiap hari', 172, 114);
    });
    if (ad) box(THREE, fine, .02, 1.05, 3.4, new THREE.MeshStandardMaterial({ map: ad, roughness: .65 }), W / 2 + .015, 1.55, -1.2);
    box(THREE, fine, .85, .3, .05, destM, .55, 2.72, -L / 2 - .03);                               // rear route board
    box(THREE, fine, .3, .3, .02, mat(THREE, 'access', { color: 0x1d4e9e, roughness: .6 }), -(W / 2 + .03), 1.15, L / 2 - .55); // accessibility sticker
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) box(THREE, fine, .02, .07, .16, m.amber, sx * (W / 2 + .012), .78, -3.6 + i * 2.4); // side markers
      box(THREE, fine, .06, .42, .4, m.dark, sx * 1.08, .3, -3.95);                               // mudflaps
      box(THREE, fine, .18, .3, .03, m.white, sx * (W / 2 - .28), .82, -L / 2 - .03);             // reverse lamps
      if (dl > 1) for (let i = 0; i < 5; i++) box(THREE, fine, .5, .035, .02, m.dark, sx * .55, 1.72 + i * .12, -L / 2 - .045); // engine vent slats
    }
    if (dl > 1) for (let i = 0; i < 6; i++) box(THREE, fine, 1.5, .03, .09, m.steel, 0, H + .2, -2.4 + i * .72); // AC pod vents
    cyl(THREE, fine, .05, .055, .3, m.dark, -(W / 2 - .35), .3, -L / 2 + .1, Math.PI / 2, 0, 0, 10); // exhaust
    noShadow(fine);
  }
  for (const sx of [-1, 1]) for (const zz of [3.55, -3.3]) arch(THREE, g, sx * (W / 2 - .06), zz, .58);
  const wheels = addWheels(THREE, g, [[-1.08, 3.55], [1.08, 3.55], [-1.08, -3.3], [1.08, -3.3]], .49, .34, { darkRim: true });
  return {
    g, wheels, kind: 'bus', model: 'bus', label: liv.label, big: true, route,
    dims: { hw: W / 2 + .2, hl: L / 2, h: H + .2 }, brakeMats: [brakeMat], headMats: [headMat], wheelR: .49,
    detailGroup: fine, lod: { fine: 85, hide: 320 },
  };
}

export function makeLorry(THREE, opts = {}) {
  const rnd = rngOf(opts), m = M(THREE);
  const L = 7.6, W = 2.45;
  const cabColor = opts.color ?? rnd.pick([0xe8e8e8, 0xd8d8d8, 0x2f5f9e, 0xc7ccd1, 0x2e7d6b]);
  const paint = new THREE.MeshStandardMaterial({ color: cabColor, roughness: .45, metalness: .3 });
  const g = new THREE.Group(); g.name = 'lorry';
  // cab-over cab (the KL norm: flat face, big screen, mirrors on stalks)
  profile(THREE, g, [
    [1.55, .45], [1.55, 2.55], [1.85, 2.72], [3.35, 2.72], [3.72, 2.3], [3.78, 1.0], [3.72, .5], [3.3, .38], [1.9, .38],
  ], W - .1, paint, .05);
  box(THREE, g, W - .45, .95, .06, m.glassBus, 0, 2.05, 3.66, -.14);
  box(THREE, g, .06, .9, .07, paint, 0, 2.05, 3.68, -.14);
  for (const sx of [-1, 1]) {
    box(THREE, g, .04, .72, 1.05, m.glassBus, sx * (W / 2 - .04), 2.12, 2.85);                   // side windows
    limb(THREE, g, [sx * (W / 2 - .12), 2.5, 3.45], [sx * (W / 2 + .22), 2.42, 3.6], .026, m.dark);
    box(THREE, g, .08, .4, .18, m.dark, sx * (W / 2 + .24), 2.26, 3.6);
    box(THREE, g, .025, .04, .22, m.dark, sx * (W / 2 - .03), 1.5, 2.5);                          // handle
    cyl(THREE, g, .26, .26, 1.15, m.steel, sx * (W / 2 - .28), .62, .9, Math.PI / 2, 0, 0, 16);  // fuel tank
  }
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffdf9e, emissiveIntensity: .6, roughness: .25 });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xa8232a, emissive: 0x7a0d12, emissiveIntensity: .5, roughness: .3 });
  for (const sx of [-1, 1]) {
    box(THREE, g, .44, .24, .06, headMat, sx * (W / 2 - .45), .92, 3.78);
    box(THREE, g, .18, .16, .06, m.amber, sx * (W / 2 - .16), .92, 3.76);
  }
  box(THREE, g, W - .2, .34, .14, m.dark, 0, .52, 3.76);                                          // bumper
  box(THREE, g, 1.1, .26, .06, m.dark, 0, 1.28, 3.79);                                            // grille
  // cargo box with ribbed sides + generic livery text, rear doors
  const boxTex = canvasTex(THREE, 'lorry-side', 512, 256, (c2, w, h) => {
    c2.fillStyle = '#e9e5da'; c2.fillRect(0, 0, w, h);
    c2.fillStyle = 'rgba(0,0,0,.08)';
    for (let x = 0; x < w; x += 32) c2.fillRect(x, 0, 5, h);
    c2.fillStyle = '#20503c'; c2.font = 'bold 54px Arial'; c2.textAlign = 'center';
    c2.fillText('LOGISTIK KL', w / 2, h / 2 - 8);
    c2.font = '30px Arial'; c2.fillStyle = '#5a6a62';
    c2.fillText('Kuala Lumpur  •  Selangor', w / 2, h / 2 + 44);
  });
  const cargoM = boxTex ? new THREE.MeshStandardMaterial({ map: boxTex, roughness: .75 }) : m.white;
  const cargoKind = opts.cargo ?? rnd.weighted([['box', 68], ['curtain', 20], ['tanker', 12]]);
  if (cargoKind === 'tanker') { // cylindrical tank on a chassis, ladder + walkway
    box(THREE, g, W - .5, .3, 5.2, m.dark, 0, .78, -1.15);
    const tankM = new THREE.MeshStandardMaterial({ color: rnd.pick([0xe8e8e8, 0xc7ccd1, 0xf2f2f0]), roughness: .3, metalness: .55 });
    cyl(THREE, g, 1.08, 1.08, 5.0, tankM, 0, 2.0, -1.15, Math.PI / 2, 0, 0, 24);
    for (const zz of [-3.2, -1.15, .9]) {
      const ring = new THREE.Mesh(geo(THREE, 'tankring', () => new THREE.TorusGeometry(1.09, .035, 8, 28)), m.steel);
      ring.position.set(0, 2.0, zz); g.add(ring);
    }
    box(THREE, g, .5, .05, 4.4, m.dark, 0, 3.1, -1.15);                                           // top walkway
    for (let i = 0; i < 5; i++) box(THREE, g, .42, .04, .05, m.steel, 0, 1.0 + i * .42, -3.78);  // rear ladder rungs
    for (const sx of [-1, 1]) limb(THREE, g, [sx * .22, .85, -3.78], [sx * .22, 2.95, -3.78], .025, m.steel);
    const haz = canvasTex(THREE, 'tanker-side', 256, 128, (c2, w, h) => {
      c2.clearRect(0, 0, w, h); c2.fillStyle = '#20503c'; c2.font = 'bold 44px Arial';
      c2.textAlign = 'center'; c2.fillText('AIR • KL', w / 2, 58);
      c2.fillStyle = '#c22e2e'; c2.fillRect(28, 82, w - 56, 16);
    });
    if (haz) for (const sx of [-1, 1]) {
      const p = box(THREE, g, .015, .62, 1.7, new THREE.MeshStandardMaterial({ map: haz, transparent: true, roughness: .6 }), sx * 1.09, 2.05, -1.15);
      if (sx < 0) p.rotation.y = Math.PI;
    }
  } else {
    const cargo = box(THREE, g, W, 2.45, 5.1, m.white, 0, 1.98, -1.15);
    if (cargoKind === 'curtain') { // tautliner curtain: vertical straps + buckles over a coloured side
      const curtM = new THREE.MeshStandardMaterial({ color: rnd.pick([0x2f5f9e, 0x2e7d6b, 0x8a3324, 0x565d64]), roughness: .85 });
      cargo.material = [curtM, curtM, m.white, m.dark, m.white, m.white];
      for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
        box(THREE, g, .02, 2.3, .07, m.dark, sx * (W / 2 + .008), 1.98, -3.45 + i * .58);
        box(THREE, g, .025, .12, .1, m.steel, sx * (W / 2 + .012), .95, -3.45 + i * .58);
      }
    } else cargo.material = [cargoM, cargoM, m.white, m.dark, m.white, m.white];
    box(THREE, g, W - .06, 2.3, .07, m.steel, 0, 1.95, -3.73);
    box(THREE, g, .05, 2.3, .09, m.dark, 0, 1.95, -3.74);
    for (const sx of [-1, 1]) for (const hy of [1.15, 1.95, 2.75]) // rear door hinges
      box(THREE, g, .14, .09, .04, m.dark, sx * (W / 2 - .18), hy, -3.78);
  }
  for (const sx of [-1, 1]) {
    box(THREE, g, .34, .2, .06, brakeMat, sx * (W / 2 - .32), .78, -3.76);
    box(THREE, g, .4, .5, .05, m.dark, sx * (W / 2 - .3), .42, -3.1);                             // mudflaps
    box(THREE, g, .05, .16, 3.6, m.steel, sx * (W / 2 - .02), .72, -1.3);                         // side guard
  }
  box(THREE, g, W - .3, .18, .08, m.steel, 0, .45, -3.78);                                        // rear underrun
  const plate = plateMat(THREE, rnd);
  box(THREE, g, .5, .13, .02, plate, 0, .52, 3.84);
  box(THREE, g, .5, .13, .02, plate, -(W / 2 - .45), .95, -3.78, 0, Math.PI);
  // ---- round-2 fine detail ----
  const dl = detailLevel(opts), fine = fineGroup(THREE, g);
  if (dl > 0) {
    box(THREE, fine, W - .3, .06, .42, paint, 0, 2.62, 3.78, .18);                                // sun visor
    for (const mx of [-.6, 0, .6]) box(THREE, fine, .13, .06, .04, m.amber, mx, 2.78, 3.55);     // roof markers
    cyl(THREE, fine, .035, .07, .34, m.chrome, .75, 2.86, 2.9, Math.PI / 2, 0, 0, 10);            // air horn
    for (const sx of [-1, 1]) {
      box(THREE, fine, .34, .05, .5, m.steel, sx * (W / 2 - .05), .42, 2.9);                      // cab steps
      box(THREE, fine, .3, .05, .44, m.steel, sx * (W / 2 - .08), .78, 2.9);
      limb(THREE, fine, [sx * (W / 2 - .02), 1.15, 3.35], [sx * (W / 2 - .02), 2.05, 3.35], .02, m.dark); // grab handle
      box(THREE, fine, .014, 1.5, .02, m.dark, sx * (W / 2 - .035), 1.7, 2.28);                   // door shut line
      box(THREE, fine, .02, .07, .18, m.amber, sx * (W / 2 - .03), 1.05, 3.3);                    // side indicator
      for (let i = 0; i < (dl > 1 ? 5 : 3); i++) // red/white reflective side tape
        box(THREE, fine, .015, .09, .42, i % 2 ? m.white : brakeMat, sx * (W / 2 + .006), .82, -3.3 + i * (dl > 1 ? 1.05 : 1.75));
      box(THREE, fine, .2, .12, .03, m.white, sx * (W / 2 - .32), .62, -3.8);                     // reverse lamp
    }
    // driver silhouette + wheel (RHD)
    sph(THREE, fine, .135, new THREE.MeshStandardMaterial({ color: rnd.pick(SKINS), roughness: .65 }), .55, 2.22, 2.95, .92, 1.08, .98);
    box(THREE, fine, .42, .46, .22, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), .55, 1.84, 2.9);
    const lsw = new THREE.Mesh(geo(THREE, 'buswheel', () => new THREE.TorusGeometry(.27, .03, 8, 22)), m.dark);
    lsw.position.set(.55, 1.78, 3.32); lsw.rotation.x = -.7; fine.add(lsw);
    // rear chevron board (red/yellow diagonals) — unmistakable KL lorry rear
    const chev = canvasTex(THREE, 'chevron', 256, 96, (c2, w, h) => {
      c2.fillStyle = '#f2c230'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#c22e2e';
      for (let x = -h; x < w; x += 56) { c2.beginPath(); c2.moveTo(x, h); c2.lineTo(x + 28, h); c2.lineTo(x + 28 + h, 0); c2.lineTo(x + h, 0); c2.fill(); }
    });
    if (chev) box(THREE, fine, 1.7, .42, .03, new THREE.MeshStandardMaterial({ map: chev, roughness: .6 }), 0, 1.28, -3.8);
    // spare wheel slung under the box, offside
    const spare = makeWheel(THREE, .44, .3, { darkRim: true });
    spare.position.set(W / 2 - .18, .52, -.2); spare.rotation.z = 0; fine.add(spare);
    cyl(THREE, fine, .05, .06, .34, m.dark, -(W / 2 - .4), .34, -3.5, Math.PI / 2, 0, 0, 10);     // exhaust
    noShadow(fine);
  }
  for (const sx of [-1, 1]) for (const zz of [2.55, -2.35]) arch(THREE, g, sx * (W / 2 - .06), zz, .56);
  const wheels = addWheels(THREE, g, [[-1.02, 2.55], [1.02, 2.55], [-1.02, -2.35], [1.02, -2.35]], .47, .36, { darkRim: true });
  return {
    g, wheels, kind: 'lorry', model: 'lorry', cargo: cargoKind,
    label: 'cab-over ' + cargoKind + ' lorry', big: true,
    dims: { hw: W / 2 + .16, hl: L / 2, h: 3.25 }, brakeMats: [brakeMat], headMats: [headMat], wheelR: .47,
    detailGroup: fine, lod: { fine: 80, hide: 320 },
  };
}

// ============================================================================
// MOTORCYCLES — kapchai underbones, scooters, delivery riders, parked clusters
// ============================================================================
const BIKE_COLORS = [[0xc22e2e, 18], [0x2244aa, 16], [0x1c1e22, 18], [0xe8e8e8, 14], [0x2e7d6b, 8], [0xf2c230, 7], [0x6e1f2a, 6], [0x565d64, 7], [0xe8641c, 6]];
const DELIVERY_BOXES = [ // generic colours, no platform logos
  { box: 0x00b14f, jacket: 0x00b14f, label: 'green delivery' },
  { box: 0xd70f64, jacket: 0x2c2e30, label: 'pink delivery' },
  { box: 0xf26522, jacket: 0x2c2e30, label: 'orange delivery' },
  { box: 0x1c1e22, jacket: 0x3f6fb5, label: 'black top box' },
];
const HELMET_COLORS = [0xf0f0f0, 0xc22e2e, 0x2244aa, 0xffcc02, 0x1c1e22, 0xe8641c, 0x9aa4ac];
const SKINS = [0x8a5a3b, 0xa06a42, 0xc08a5e, 0x6e452a, 0xd9a878, 0x7c4f30];
const SHIRTS = [0xc94f4f, 0x3f6fb5, 0xf0ead8, 0x3d9970, 0xe8a13c, 0x7a5aa8, 0x2c3e50, 0xe77fa2, 0x1f8a70, 0xf2f2f0, 0x8a3324, 0x24507a];
const PANTS = [0x2e3a4a, 0x4a4238, 0x1f1f24, 0x6b7a8a, 0x8a6a4a, 0x35507a, 0xd8d3c8];

function makeRider(THREE, rnd, opts = {}) {
  // seated rider, origin at bike ground centre; grips at (±.27, 1.08, .42)
  const g = new THREE.Group();
  const jacket = new THREE.MeshStandardMaterial({ color: opts.jacket ?? rnd.pick(SHIRTS), roughness: .9 });
  const pant = new THREE.MeshStandardMaterial({ color: rnd.pick(PANTS), roughness: .95 });
  const skin = new THREE.MeshStandardMaterial({ color: rnd.pick(SKINS), roughness: .65 });
  const hipY = opts.pillion ? 1.02 : .98, hipZ = opts.pillion ? -.52 : -.16;
  const lean = opts.pillion ? .18 : .34;
  const torso = new THREE.Mesh(geo(THREE, 'cap0.165|0.42', () => new THREE.CapsuleGeometry(.165, .42, 4, 12)), jacket);
  torso.position.set(0, hipY + .34, hipZ + .1); torso.rotation.x = lean; torso.scale.set(1.12, 1, .78);
  torso.castShadow = true; g.add(torso);
  // ROUND3 shoulder mass + jacket hem so torso is not a plain capsule
  sph(THREE, g, .145, jacket, 0, hipY + .56, hipZ + .17, 1.55, .62, .85);
  const hem = cyl(THREE, g, .175, .19, .13, jacket, 0, hipY + .06, hipZ + .03, lean, 0, 0, 14);
  hem.scale.set(1.1, 1, .8);
  // jacket zip + reflective chest/back stripes (delivery riders especially)
  const reflM = mat(THREE, 'refl', { color: 0xd8e2e8, roughness: .4, emissive: 0x333a40 });
  box(THREE, g, .025, .4, .02, M(THREE).dark, 0, hipY + .34, hipZ + .24, lean);
  box(THREE, g, .3, .05, .02, reflM, 0, hipY + .42, hipZ + .235, lean);
  box(THREE, g, .3, .05, .02, reflM, 0, hipY + .42, hipZ - .045, lean);
  const headY = hipY + .72, headZ = hipZ + .1 + Math.sin(lean) * .42;
  sph(THREE, g, .125, skin, 0, headY, headZ, .92, 1.08, .98);
  // full-face helmet + dark visor + chin bar (open-face variant = no chin bar)
  const helmetM = new THREE.MeshStandardMaterial({ color: opts.helmet ?? rnd.pick(HELMET_COLORS), roughness: .28, metalness: .15 });
  const helmet = sph(THREE, g, .152, helmetM, 0, headY + .025, headZ - .012, .96, 1.02, 1.05);
  const visor = sph(THREE, g, .145, mat(THREE, 'visor', { color: 0x10161c, roughness: .12, metalness: .5 }), 0, headY + .03, headZ + .045, .88, .62, .9);
  visor.castShadow = false;
  if (!opts.openFace) box(THREE, g, .19, .11, .1, helmetM, 0, headY - .1, headZ + .1);
  else box(THREE, g, .2, .025, .14, helmetM, 0, headY + .07, headZ + .16, -.18); // ROUND3 open-face peak
  limb(THREE, g, [-.11, headY - .06, headZ + .04], [0, headY - .17, headZ + .07], .014, M(THREE).dark); // chin strap
  limb(THREE, g, [.11, headY - .06, headZ + .04], [0, headY - .17, headZ + .07], .014, M(THREE).dark);
  box(THREE, g, .2, .035, .05, mat(THREE, 'refl', { color: 0xd8e2e8, roughness: .4, emissive: 0x333a40 }), 0, headY - .02, headZ - .15); // rear reflector strip
  box(THREE, g, .07, .03, .3, M(THREE).dark, 0, headY + .165, headZ - .01, -.12);                  // helmet centre stripe
  for (const sx of [-1, 1]) {
    cyl(THREE, g, .032, .032, .02, M(THREE).dark, sx * .145, headY + .04, headZ + .05, 0, 0, Math.PI / 2, 10); // visor pivots
    box(THREE, g, .05, .025, .09, M(THREE).dark, sx * .07, headY + .15, headZ + .08, -.3);        // vents
  }
  if (opts.hijab) { // pillion hijab drape flowing over the shoulders, under the helmet
    const hm = new THREE.MeshStandardMaterial({ color: rnd.pick(HIJAB), roughness: .92 });
    const drape = new THREE.Mesh(geo(THREE, 'cyl0.17|0.3|0.46|16', () => new THREE.CylinderGeometry(.17, .3, .46, 16)), hm);
    drape.position.set(0, headY - .3, headZ - .06); drape.rotation.x = lean * .6; drape.castShadow = true; g.add(drape);
  }
  for (const sx of [-1, 1]) {
    const shoulder = [sx * .2, hipY + .52, hipZ + .16];
    if (opts.pillion) { // hands to grab rail / rider's waist
      limb(THREE, g, shoulder, [sx * .26, hipY + .18, hipZ + .3], .052, jacket);
      limb(THREE, g, [sx * .26, hipY + .18, hipZ + .3], [sx * .17, hipY + .02, hipZ + .42], .045, skin);
    } else {
      const elbow = [sx * .3, hipY + .28, hipZ + .34], grip = [sx * .27, 1.09, .42];
      limb(THREE, g, shoulder, elbow, .055, jacket);
      limb(THREE, g, elbow, grip, .045, rnd.chance(.5) ? jacket : skin);
      sph(THREE, g, .052, rnd.chance(.55) ? M(THREE).dark : skin, ...grip); // glove or bare hand
    }
    const hip = [sx * .13, hipY, hipZ], knee = [sx * .21, .68, hipZ + .42], peg = [sx * .2, .34, hipZ + .3];
    limb(THREE, g, hip, knee, .075, pant);
    limb(THREE, g, knee, peg, .058, pant);
    sph(THREE, g, .07, M(THREE).dark, knee[0], knee[1], knee[2] + .045, .95, 1.05, .55); // ROUND3 knee pad
    sph(THREE, g, .055, jacket, sx * .3, hipY + .28, hipZ + .3, .8, 1, .8);              // elbow pad mass
    box(THREE, g, .1, .06, .25, mat(THREE, 'shoeD', { color: 0x222222, roughness: .85 }), sx * .2, .3, hipZ + .36);
    box(THREE, g, .105, .022, .26, M(THREE).white, sx * .2, .272, hipZ + .36); // sneaker sole
  }
  if (opts.backpack) {
    box(THREE, g, .34, .44, .18, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), 0, hipY + .36, hipZ - .14, lean);
    box(THREE, g, .24, .16, .05, M(THREE).dark, 0, hipY + .24, hipZ - .25, lean);                 // front pocket
    for (const sx of [-1, 1]) limb(THREE, g, [sx * .13, hipY + .56, hipZ - .02], [sx * .15, hipY + .2, hipZ + .2], .028, M(THREE).dark); // straps
  }
  return { g, helmet, torso };
}

export function makeMotorcycle(THREE, opts = {}) {
  const rnd = rngOf(opts), m = M(THREE);
  const parked = opts.parked ?? false;
  const delivery = opts.delivery ?? (!parked && rnd.chance(.42));
  const type = opts.type ?? (delivery ? rnd.pick(['scooter', 'kapchai', 'scooter']) : rnd.weighted([['kapchai', 55], ['scooter', 35], ['sport', 10]]));
  const color = opts.color ?? rnd.weighted(BIKE_COLORS);
  const paint = new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .35 });
  const g = new THREE.Group(); g.name = 'motorcycle-' + type;
  const lean = new THREE.Group(); g.add(lean); // parked lean / filtering lean lives here
  const scooter = type === 'scooter';
  // body silhouette: leg shield, floorboard/step-through or tank, stepped seat, tail
  if (scooter) profile(THREE, lean, [
    [-.82, .52], [-.8, .78], [-.42, .86], [.08, .8], [.3, .52], [.52, .5], [.62, .95], [.7, 1.02], [.78, .6], [.66, .3], [.2, .26], [-.55, .3],
  ], .3, paint, .04);
  else profile(THREE, lean, [
    [-.86, .6], [-.8, .86], [-.3, .9], [.22, .88], [.48, 1.0], [.66, .92], [.6, .55], [.34, .42], [-.1, .4], [-.6, .44],
  ], .26, paint, .035);
  box(THREE, lean, .3, .09, .62, m.dark, 0, .94, -.34, .05);                                      // seat
  box(THREE, lean, .28, .08, .34, m.dark, 0, 1.0, -.68, .1);                                      // pillion step
  box(THREE, lean, .34, .3, .5, m.dark, 0, .42, -.05);                                            // engine
  if (!scooter) box(THREE, lean, .2, .16, .55, paint, 0, .86, .3, -.12);                          // tank spine
  // front end: fork, mudguard, headlamp, bars, mirrors
  for (const sx of [-1, 1]) limb(THREE, lean, [sx * .07, .3, .66], [sx * .06, 1.06, .46], .028, m.steel);
  const guard = new THREE.Mesh(geo(THREE, 'mudguard', () => new THREE.TorusGeometry(.34, .045, 8, 14, 1.7)), paint);
  guard.position.set(0, .3, .66); guard.rotation.set(0, Math.PI / 2, .5); guard.scale.set(1, 1, 1.6); lean.add(guard);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffdf9e, emissiveIntensity: .7, roughness: .25 });
  box(THREE, lean, .2, .15, .09, headMat, 0, 1.02, .6, -.3);
  box(THREE, lean, .24, .06, .05, m.dark, 0, 1.12, .54, -.3);                                     // flyscreen brow
  cyl(THREE, lean, .022, .022, .58, m.steel, 0, 1.1, .42, 0, 0, Math.PI / 2, 10);                 // handlebar
  for (const sx of [-1, 1]) {
    cyl(THREE, lean, .032, .032, .13, m.dark, sx * .28, 1.1, .42, 0, 0, Math.PI / 2, 10);         // grips
    limb(THREE, lean, [sx * .2, 1.12, .42], [sx * .3, 1.32, .4], .014, m.dark);                    // mirror stalk
    sph(THREE, lean, .075, m.dark, sx * .32, 1.35, .4, 1.25, .8, .35);
    sph(THREE, lean, .065, m.chrome, sx * .32, 1.35, .375, 1.2, .75, .2);
    box(THREE, lean, .07, .05, .04, m.amber, sx * .17, .92, .58);                                 // indicators
    box(THREE, lean, .06, .05, .04, m.amber, sx * .15, .72, -.88);
  }
  if (rnd.chance(.5)) box(THREE, lean, .09, .15, .02, m.dark, .1, 1.22, .44, -.4, -.2);            // phone mount
  // exhaust (right side), swingarm, rear mudguard, plate, tail lamp
  limb(THREE, lean, [.12, .36, .18], [.16, .42, -.55], .04, m.chrome);
  const muffler = new THREE.Mesh(new THREE.CapsuleGeometry(.065, .3, 4, 12), m.chrome);
  muffler.position.set(.17, .45, -.68); muffler.rotation.x = Math.PI / 2 - .12; muffler.castShadow = true; lean.add(muffler);
  for (const sx of [-1, 1]) limb(THREE, lean, [sx * .08, .42, -.08], [sx * .06, .3, -.68], .03, m.dark);
  box(THREE, lean, .2, .3, .04, m.dark, 0, .52, -.92, .35);
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xa8232a, emissive: 0x7a0d12, emissiveIntensity: .55, roughness: .3 });
  box(THREE, lean, .16, .08, .05, brakeMat, 0, .82, -.88, .2);
  box(THREE, lean, .24, .09, .02, plateMat(THREE, rnd), 0, .62, -.95, .3, Math.PI);
  // wheels (kapchai skinny, scooter smaller/fatter)
  const wr = scooter ? .27 : .31, ww = scooter ? .13 : .1;
  const wheels = [];
  for (const zz of [.66, -.68]) {
    const wh = makeWheel(THREE, wr, ww, { darkRim: rnd.chance(.5),
      spokeCount: type === 'kapchai' ? 10 : 5, thinSpokes: type === 'kapchai', openRim: type === 'kapchai' });
    wh.position.set(0, wr, zz); lean.add(wh); wheels.push(wh);
    cyl(THREE, lean, .09, .09, .03, m.steel, .045, wr, zz, 0, 0, Math.PI / 2, 16);               // brake disc
  }
  // top box: delivery cube / normal rounded box / none
  const dv = delivery ? rnd.pick(DELIVERY_BOXES) : null;
  let topBox = null;
  if (delivery) {
    box(THREE, lean, .3, .05, .34, m.dark, 0, 1.06, -.78);                                       // rack
    topBox = box(THREE, lean, .46, .46, .46, new THREE.MeshStandardMaterial({ color: dv.box, roughness: .8 }), 0, 1.34, -.82);
    box(THREE, lean, .47, .07, .47, m.dark, 0, 1.13, -.82);
    box(THREE, lean, .3, .16, .015, m.white, 0, 1.38, -1.06);                                     // blank label panel
  } else if (rnd.chance(.55)) {
    box(THREE, lean, .28, .05, .3, m.dark, 0, 1.05, -.76);
    topBox = box(THREE, lean, .4, .34, .42, new THREE.MeshStandardMaterial({ color: rnd.pick([0x1c1e22, 0xe8e8e8, color]), roughness: .5 }), 0, 1.25, -.8);
    box(THREE, lean, .3, .05, .04, brakeMat, 0, 1.22, -1.02);
  }
  // rider(s) or parked stance
  let rider = null;
  if (parked) {
    lean.rotation.z = .13; lean.position.y = .015;
    limb(THREE, lean, [-.1, .38, -.12], [-.34, .02, -.2], .02, m.steel);                          // side stand
    if (rnd.chance(.45)) { // helmet hanging on the mirror
      sph(THREE, lean, .14, new THREE.MeshStandardMaterial({ color: rnd.pick(HELMET_COLORS), roughness: .3 }), .36, 1.18, .4, .96, 1.02, 1.05);
    }
    if (rnd.chance(.5)) box(THREE, lean, .3, .4, .22, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), .42, .2, -.7, 0, rnd(.8)); // bag on ground
  } else {
    rider = makeRider(THREE, rnd, { jacket: dv?.jacket, backpack: !delivery && rnd.chance(.35), openFace: rnd.chance(.3) });
    lean.add(rider.g);
    if (!delivery && rnd.chance(.22)) {
      const p = makeRider(THREE, rnd, { pillion: true, openFace: rnd.chance(.4), hijab: rnd.chance(.4) });
      lean.add(p.g);
    }
    if (opts.poncho ?? rnd.chance(.07)) { // KL rain poncho over rider + bars
      const poncho = new THREE.Mesh(geo(THREE, 'cone0.52|0.85|14', () => new THREE.ConeGeometry(.52, .85, 14, 1, true)),
        new THREE.MeshStandardMaterial({ color: rnd.pick([0xf2c230, 0x2f5f9e, 0xe8641c, 0x9db8c8]),
          roughness: .6, side: THREE.DoubleSide, transparent: true, opacity: .94 }));
      poncho.position.set(0, 1.18, .02); poncho.rotation.x = .22; poncho.scale.set(1, 1, 1.25);
      poncho.castShadow = true; lean.add(poncho);
    }
  }
  // ---- round-2 fine detail (inside lean group so it leans with the bike) ----
  const dl = detailLevel(opts), fine = fineGroup(THREE, lean);
  if (dl > 0) {
    for (const sx of [-1, 1]) {
      limb(THREE, fine, [sx * .11, .78, -.42], [sx * .09, .34, -.66], .032, m.dark);               // rear shock
      limb(THREE, fine, [sx * .11, .7, -.47], [sx * .1, .44, -.61], .045, paint);                 // shock spring cover
      box(THREE, fine, .16, .035, .09, m.dark, sx * .2, .3, .02);                                 // foot peg rubber
      box(THREE, fine, .015, .09, .5, m.white, sx * .155, .72, -.35, .12);                        // side-panel stripe
      box(THREE, fine, .1, .06, .04, m.dark, sx * .09, .3, .66);                                  // brake caliper
    }
    box(THREE, fine, .05, .14, .62, m.dark, -.13, .36, -.38);                                     // chain cover (left)
    if (dl > 1) for (let i = 0; i < 3; i++) box(THREE, fine, .3, .02, .34, m.steel, 0, .34 + i * .07, -.02); // engine cooling fins
    limb(THREE, fine, [.14, .34, -.18], [.26, .2, -.3], .018, m.steel);                            // kick starter
    box(THREE, fine, .34, .03, .5, m.dark, 0, .3, .18);                                           // floorboard mat (scooter)
    const grab = new THREE.Mesh(geo(THREE, 'grab', () => new THREE.TorusGeometry(.16, .022, 8, 16, Math.PI)), m.chrome);
    grab.position.set(0, .98, -.82); grab.rotation.set(0, Math.PI / 2, 0); fine.add(grab);         // pillion grab rail
    if (dl > 1) for (let i = 0; i < 4; i++) box(THREE, fine, .2, .015, .03, m.dark, 0, .985, -.52 + i * .13); // seat stitching
    box(THREE, fine, .16, .07, .015, plateMat(THREE, rnd), 0, .88, .68, -.25);                    // front plate
    if (delivery && topBox) { // reflective tape + side label panels on the delivery cube
      const reflM = mat(THREE, 'refl', { color: 0xd8e2e8, roughness: .4, emissive: 0x333a40 });
      box(THREE, fine, .47, .06, .47, reflM, 0, 1.52, -.82);
      for (const sx of [-1, 1]) box(THREE, fine, .015, .2, .3, m.white, sx * .235, 1.34, -.82);
    }
    if (!delivery && type === 'kapchai' && (opts.basket ?? rnd.chance(.3))) { // market front basket
      const bm = m.dark;
      box(THREE, fine, .36, .03, .3, bm, 0, .68, .78);
      for (const sx of [-1, 1]) {
        box(THREE, fine, .02, .26, .3, bm, sx * .18, .82, .78);
        limb(THREE, fine, [sx * .14, .72, .66], [sx * .1, .95, .52], .016, m.steel);
      }
      box(THREE, fine, .36, .26, .02, bm, 0, .82, .93);
      box(THREE, fine, .36, .26, .02, bm, 0, .82, .63);
      if (rnd.chance(.6)) { // groceries poking out of the basket
        sph(THREE, fine, .09, mat(THREE, 'veg', { color: 0x3d9970, roughness: .9 }), -.08, .98, .8, 1, .8, 1);
        sph(THREE, fine, .07, mat(THREE, 'veg2', { color: 0x7ab648, roughness: .9 }), .09, .97, .74, 1, .8, 1);
        box(THREE, fine, .16, .2, .1, m.white, .02, .96, .86, .2, .4);
      }
    }
    noShadow(fine);
  }
  return {
    g, wheels, lean, rider, topBox, kind: 'motorcycle', model: type,
    label: (delivery ? dv.label + ' ' : '') + type + (parked ? ' (parked)' : ''),
    delivery, parked, color, dims: { hw: .42, hl: 1.02, h: delivery ? 1.6 : 1.45 },
    brakeMats: [brakeMat], headMats: [headMat], wheelR: wr,
    detailGroup: fine, lod: { fine: 60, hide: 280 },
  };
}

// ============================================================================
// NPC PEDESTRIANS — dense KL crowd: umbrellas, hats, hijab, bags, phones
// ============================================================================
const HAIR = [0x181210, 0x2c1e14, 0x4a3220, 0x777777, 0x8a5a2a];
const HIJAB = [0xe8e2d4, 0x2c3e50, 0x7a5aa8, 0xc94f6d, 0x3d9970, 0x8a6a4a, 0x1f1f24, 0xe8a13c, 0x9db8c8];
const UMBRELLA = [0x2c3e50, 0xc22e2e, 0x2f5f9e, 0xf0ead8, 0xe77fa2, 0x3d9970, 0x1c1e22, 0xe8a13c];

export function makeNPC(THREE, opts = {}) {
  const rnd = rngOf(opts), m = M(THREE);
  const dl = detailLevel(opts), fine = [];
  const F = o => { fine.push(o); return o; }; // fine-detail part (LOD-hidden when far)
  const child = opts.child ?? rnd.chance(.06);
  const elderly = !child && (opts.elderly ?? rnd.chance(.07));
  const school = child && rnd.chance(.65); // white shirt + navy bottoms + school bag
  const female = opts.female ?? rnd.chance(.52);
  const skin = new THREE.MeshStandardMaterial({ color: opts.skin ?? rnd.pick(SKINS), roughness: .65 });
  const shirtC = school ? 0xf4f4ee : (opts.shirt ?? rnd.pick(SHIRTS));
  const pattern = school ? null : (opts.pattern ?? rnd.weighted(
    [['plain', 52], ['stripes', 16], ['checks', 12], ['dots', 8], ['batik', 12]]));
  const shirt = pattern && pattern !== 'plain'
    ? patternMat(THREE, shirtC, pattern, rnd.pick([0xffffff, 0xf0ead8, 0x2c3e50, 0xe8a13c]))
    : new THREE.MeshStandardMaterial({ color: shirtC, roughness: .9 });
  const pant = new THREE.MeshStandardMaterial({ color: school ? 0x24365e : rnd.pick(PANTS), roughness: .95 });
  const hairM = new THREE.MeshStandardMaterial({ color: rnd.pick(HAIR), roughness: .92 });
  const g = new THREE.Group(); g.name = 'npc';
  const hips = new THREE.Group(); hips.position.y = .96; g.add(hips);
  const dress = female && rnd.chance(.34), tunic = female && !dress && rnd.chance(.3);
  // torso (tapered capsule reads softer than v1's box) + hips
  const torso = new THREE.Mesh(geo(THREE, 'cap0.165|0.34', () => new THREE.CapsuleGeometry(.165, .34, 4, 14)), shirt);
  torso.position.y = .32; torso.scale.set(female ? 1.0 : 1.14, 1, .72); torso.castShadow = true; hips.add(torso);
  // ROUND3 shoulders + shirt hem + neck: kills the capsule-on-hips look
  sph(THREE, hips, .13, shirt, 0, .53, 0, female ? 1.45 : 1.62, .58, .82);
  if (!dress && !tunic) {
    const hem = cyl(THREE, hips, .158, .172, .15, shirt, 0, .1, 0, 0, 0, 0, 16);
    hem.scale.set(female ? 1.0 : 1.1, 1, .74);
  }
  cyl(THREE, hips, .045, .055, .14, skin, 0, .62, 0, 0, 0, 0, 10); // neck
  if (elderly) hips.rotation.x = .1; // slight stoop (animateNPC only bobs y)
  if (dl > 0) {
    F(cyl(THREE, hips, .085, .1, .05, shirt, 0, .6, 0, 0, 0, 0, 14));                            // collar
    if (dl > 1) for (let i = 0; i < 3; i++) F(sph(THREE, hips, .014, m.white, 0, .48 - i * .13, .122)); // buttons
    if (female && rnd.chance(.3)) { // necklace + pendant
      const nk = new THREE.Mesh(geo(THREE, 'necklace', () => new THREE.TorusGeometry(.075, .008, 6, 18)), m.chrome);
      nk.position.set(0, .56, .045); nk.rotation.x = 1.15; hips.add(F(nk));
      F(sph(THREE, hips, .022, m.chrome, 0, .47, .125));
    }
    if (school) F(box(THREE, hips, .09, .09, .015, mat(THREE, 'badge', { color: 0x8a1f2a, roughness: .7 }), .09, .46, .12)); // school badge
    if (!female && !child && rnd.chance(.18)) // lanyard + ID card (office crowd)
      F(box(THREE, hips, .09, .13, .012, m.white, .05, .3, .13, .1));
  }
  if (!female && rnd.chance(.22)) { // office shirt + tie hint
    box(THREE, hips, .07, .34, .02, new THREE.MeshStandardMaterial({ color: rnd.pick([0x8a1f2a, 0x24507a, 0x2c3e50]), roughness: .8 }), 0, .36, .125);
  }
  if (dress || tunic) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(.185, dress ? .35 : .27, dress ? .66 : .52, 16), dress ? shirt : pant);
    skirt.position.y = dress ? .0 : .04; skirt.castShadow = true; hips.add(skirt);
  } else box(THREE, hips, .3, .2, .19, pant, 0, .02, 0);
  // ROUND3 head: smaller (was r.135, ~2m tall at max scale), with eyes
  const head = sph(THREE, hips, .122, skin, 0, .76, 0, .92, 1.12, .98);
  sph(THREE, hips, .024, skin, 0, .735, .112, .8, 1.1, .8); // nose
  for (const sx of [-1, 1]) sph(THREE, hips, .028, skin, sx * .11, .76, 0, .5, .9, .7); // ears
  if (dl > 0) for (const sx of [-1, 1]) // eyes (fine detail, LOD-hidden far)
    F(sph(THREE, hips, .0135, m.dark, sx * .044, .79, .108, 1, 1.25, .55));
  if (dl > 1) for (const sx of [-1, 1]) // brows + mouth
    F(box(THREE, hips, .038, .009, .01, hairM, sx * .045, .822, .11, 0, sx * .15, sx * -.08));
  if (dl > 1) F(box(THREE, hips, .032, .008, .01,
    mat(THREE, 'lips', { color: 0x9a5a52, roughness: .8 }), 0, .685, .112));
  if (rnd.chance(.14)) box(THREE, hips, .155, .09, .05, mat(THREE, 'mask', { color: 0xbcd6e4, roughness: .9 }), 0, .695, .09); // face mask
  if (rnd.chance(.16)) box(THREE, hips, .185, .042, .03, m.dark, 0, .79, .105);                      // sunglasses
  else if (dl > 0 && rnd.chance(.24)) { // spectacles: two lens rings + bridge
    for (const sx of [-1, 1]) {
      const lens = new THREE.Mesh(geo(THREE, 'lens', () => new THREE.TorusGeometry(.04, .007, 6, 16)), m.dark);
      lens.position.set(sx * .05, .79, .11); hips.add(F(lens));
      if (dl > 1) limb(THREE, hips, [sx * .092, .8, .1], [sx * .115, .79, 0], .006, m.dark);
    }
    F(box(THREE, hips, .032, .012, .012, m.dark, 0, .8, .112));
  }
  if (dl > 0 && female && rnd.chance(.35)) for (const sx of [-1, 1])                              // earrings
    F(sph(THREE, hips, .015, m.chrome, sx * .117, .705, 0));
  if (dl > 0 && !female && !child && rnd.chance(.22))                                             // beard
    F(sph(THREE, hips, .095, hairM, 0, .675, .04, .88, .85, .85));
  if (dl > 0 && rnd.chance(.18)) for (const sx of [-1, 1])                                        // earbuds
    F(sph(THREE, hips, .018, m.white, sx * .117, .76, .01));
  // hair / hijab / hat — the KL mix
  const style = opts.hair ?? (female
    ? rnd.weighted([['long', 30], ['hijab', 26], ['bun', 14], ['ponytail', 12], ['short', 10], ['hat', 8]])
    : rnd.weighted([['short', 50], ['cap', 22], ['hat', 10], ['bun', 8], ['songkok', 10]]));
  if (style === 'hijab') {
    const hijabC = rnd.pick(HIJAB);
    const hm = pattern && rnd.chance(.3) ? patternMat(THREE, hijabC, 'dots', 0xffffff)
      : new THREE.MeshStandardMaterial({ color: hijabC, roughness: .92 });
    sph(THREE, hips, .14, hm, 0, .78, -.026, .98, 1.08, 1.0);
    const drape = new THREE.Mesh(geo(THREE, 'cyl0.16|0.27|0.42|16', () => new THREE.CylinderGeometry(.16, .27, .42, 16)), hm);
    drape.position.set(0, .5, -.02); drape.castShadow = true; hips.add(drape);
    if (dl > 0) {
      const foldM = new THREE.MeshStandardMaterial({ color: hijabC, roughness: .95 });
      F(box(THREE, hips, .185, .042, .03, m.white, 0, .862, .092, -.35));                             // inner cap band
      F(sph(THREE, hips, .025, m.chrome, .125, .7, .07));                                         // brooch pin
      for (const fx of [-.12, 0, .12])                                                            // drape folds
        F(limb(THREE, hips, [fx, .68, .13 - Math.abs(fx) * .5], [fx * 1.5, .34, .17 - Math.abs(fx) * .4], .016, foldM));
      F(box(THREE, hips, .13, .34, .025, hm, .17, .42, -.1, .08, 0, -.1));                        // shawl tail over shoulder
    }
  } else {
    const cap = new THREE.Mesh(geo(THREE, 'haircap', () =>
      new THREE.SphereGeometry(.132, 18, 12, 0, Math.PI * 2, 0, Math.PI * .6)), hairM);
    cap.position.set(0, .78, -.013); cap.scale.set(.96, 1.05, 1); cap.castShadow = true; hips.add(cap);
    if (style === 'long') { // ROUND3 shaped back hair + side locks, not a slab
      const back = new THREE.Mesh(geo(THREE, 'cap0.115|0.34', () => new THREE.CapsuleGeometry(.115, .34, 4, 12)), hairM);
      back.position.set(0, .5, -.125); back.scale.set(1.12, 1, .48); back.rotation.x = .07;
      back.castShadow = true; hips.add(back);
      if (dl > 0) for (const sx of [-1, 1])
        F(limb(THREE, hips, [sx * .105, .78, -.02], [sx * .125, .48, -.05], .032, hairM));
    }
    if (style === 'bun') sph(THREE, hips, .072, hairM, 0, .875, -.095);
    if (style === 'ponytail') { limb(THREE, hips, [0, .855, -.11], [.02, .58, -.18], .048, hairM);
      limb(THREE, hips, [.02, .58, -.18], [.045, .36, -.16], .034, hairM); }
    if (style === 'cap') {
      const cm = new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 });
      cyl(THREE, hips, .136, .14, .08, cm, 0, .862, 0, 0, 0, 0, 16);
      box(THREE, hips, .175, .022, .16, cm, 0, .825, .165);
    }
    if (style === 'hat') { // bucket / sun hat for the midday glare
      const hm2 = new THREE.MeshStandardMaterial({ color: rnd.pick([0xe8dfc8, 0x2c3e50, 0x8a6a4a, 0xf0ead8]), roughness: .95 });
      cyl(THREE, hips, .133, .148, .12, hm2, 0, .878, 0, 0, 0, 0, 16);
      cyl(THREE, hips, .24, .26, .025, hm2, 0, .825, 0, 0, 0, 0, 20);
    }
    if (style === 'songkok') { // black songkok / white kopiah
      const sm = new THREE.MeshStandardMaterial({ color: rnd.chance(.7) ? 0x14151a : 0xf4f4ee, roughness: .85 });
      cyl(THREE, hips, .117, .13, .105, sm, 0, .88, -.01, .06, 0, 0, 18);
      cyl(THREE, hips, .117, .117, .02, sm, 0, .938, -.017, .06, 0, 0, 18);
    }
    if (dl > 0 && female && (style === 'long' || style === 'ponytail') && rnd.chance(.4))
      F(sph(THREE, hips, .028, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .7 }), .095, .855, -.06)); // hair clip
  }
  // ROUND3 arms: shoulder joint + elbow joint (animateNPC bends elbow)
  const mkArm = sx => {
    const j = new THREE.Group(); j.position.set(sx * .205, .52, 0); hips.add(j);
    const upper = new THREE.Mesh(geo(THREE, 'cap0.052|0.18', () => new THREE.CapsuleGeometry(.052, .18, 3, 10)), shirt);
    upper.position.y = -.13; upper.castShadow = true; j.add(upper);
    if (dl > 1) F(cyl(THREE, j, .056, .058, .05, shirt, 0, -.24, 0, 0, 0, 0, 10)); // sleeve cuff
    const elbow = new THREE.Group(); elbow.position.set(0, -.27, 0);
    elbow.rotation.x = -.25; j.add(elbow);
    const fore = new THREE.Mesh(geo(THREE, 'cap0.042|0.18', () => new THREE.CapsuleGeometry(.042, .18, 3, 10)), skin);
    fore.position.set(0, -.13, .01); fore.castShadow = true; elbow.add(fore);
    const hand = sph(THREE, elbow, .048, skin, 0, -.3, .03, .82, 1.18, .5);
    hand.castShadow = true;
    if (dl > 0 && sx < 0 && rnd.chance(.4)) { // wristwatch on the left arm
      cyl(THREE, elbow, .048, .048, .035, m.dark, 0, -.24, .02, 0, 0, 0, 12);
      F(box(THREE, elbow, .042, .02, .042, m.chrome, 0, -.24, .062));
    }
    if (dl > 0 && sx > 0 && female && rnd.chance(.3)) // bangle
      F(cyl(THREE, elbow, .047, .047, .018, mat(THREE, 'gold', { color: 0xd8a830, roughness: .3, metalness: .8 }), 0, -.23, .02, 0, 0, 0, 12));
    j.rotation.z = sx * .1;
    return [j, elbow];
  };
  const [armL, elbowL] = mkArm(-1), [armR, elbowR] = mkArm(1);
  // ROUND3 legs: thigh + knee joint + calf shin; shoes reach the ground
  // (r2 soles floated ~8cm). Dress = bare legs, tunic/shorts as before.
  const shorts = !dress && !tunic && rnd.chance(.2);
  const mkLeg = sx => {
    const j = new THREE.Group(); j.position.set(sx * .1, .02, 0); hips.add(j);
    const thighM = dress || shorts ? skin : pant;
    const thigh = new THREE.Mesh(geo(THREE, 'cap0.072|0.32', () => new THREE.CapsuleGeometry(.072, .32, 3, 10)), thighM);
    thigh.position.y = -.22; thigh.castShadow = true; j.add(thigh);
    if (shorts) { const sh = new THREE.Mesh(geo(THREE, 'cap0.084|0.15', () => new THREE.CapsuleGeometry(.084, .15, 3, 10)), pant);
      sh.position.y = -.13; sh.castShadow = true; j.add(sh); }
    const shin = new THREE.Group(); shin.position.set(0, -.46, 0);
    shin.rotation.x = .12; j.add(shin);
    const calf = new THREE.Mesh(geo(THREE, 'cap0.052|0.3', () => new THREE.CapsuleGeometry(.052, .3, 3, 10)),
      dress || shorts ? skin : pant);
    calf.position.set(0, -.19, -.012); calf.scale.set(.92, 1, 1.05); calf.castShadow = true; shin.add(calf);
    const shoeM = new THREE.MeshStandardMaterial({ color: rnd.pick([0x222222, 0xf0f0f0, 0x8a4a2a, 0x3355aa, 0xc94f4f]), roughness: .8 });
    if (dress && rnd.chance(.4)) { box(THREE, shin, .085, .03, .21, shoeM, 0, -.455, .05);
      box(THREE, shin, .065, .075, .045, shoeM, 0, -.485, -.04); }
    else if (dl > 0 && rnd.chance(.22)) { // sandals / slippers with straps
      box(THREE, shin, .105, .028, .24, shoeM, 0, -.5, .055);
      box(THREE, shin, .095, .022, .05, shoeM, 0, -.462, .1, -.4);
      limb(THREE, shin, [0, -.468, .13], [0, -.44, .02], .013, shoeM);
    } else {
      box(THREE, shin, .105, .065, .24, shoeM, 0, -.462, .055);
      if (dl > 1) F(sph(THREE, shin, .052, shoeM, 0, -.468, .165, .95, .55, 1)); // rounded toe
      if (dl > 0) { // white sole + sock cuff
        F(box(THREE, shin, .11, .024, .25, m.white, 0, -.502, .055));
        if (dl > 1) F(cyl(THREE, shin, .052, .057, .09, m.white, 0, -.37, -.01, 0, 0, 0, 10));
      }
    }
    return [j, shin];
  };
  const [legL, shinL] = mkLeg(-1), [legR, shinR] = mkLeg(1);
  // carried things — one "hold" wins the right arm; bags ride the left
  let hold = null, umbrella = null;
  const roll = opts.hold ?? (elderly && rnd.chance(.55) ? 'cane'
    : rnd.weighted([['umbrella', 24], ['phone', 18], ['shopping', 16], ['none', 42]]));
  if (roll === 'umbrella') {
    hold = 'umbrella';
    umbrella = new THREE.Group(); umbrella.position.set(.3, .52, .05); hips.add(umbrella);
    cyl(THREE, umbrella, .013, .013, .95, m.dark, 0, .42, 0, 0, 0, 0, 8);
    const umbC = rnd.pick(UMBRELLA);
    const canopyM = rnd.chance(.45) // two-tone panelled canopy
      ? patternMat(THREE, umbC, 'stripes', 0xf4f4ee)
      : new THREE.MeshStandardMaterial({ color: umbC, roughness: .85, side: THREE.DoubleSide });
    if (canopyM.side !== THREE.DoubleSide) canopyM.side = THREE.DoubleSide;
    const canopy = new THREE.Mesh(geo(THREE, 'cone0.66|0.26|12', () => new THREE.ConeGeometry(.66, .26, 12, 1, true)), canopyM);
    canopy.position.y = .98; canopy.castShadow = true; umbrella.add(canopy);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; limb(THREE, umbrella, [0, 1.06, 0], [Math.cos(a) * .64, .87, Math.sin(a) * .64], .006, m.dark); }
    if (dl > 1) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; // scalloped rim + rib tips
      F(sph(THREE, umbrella, .032, canopyM, Math.cos(a) * .65, .855, Math.sin(a) * .65, 1, .55, 1)); }
    cyl(THREE, umbrella, .012, .012, .12, m.dark, 0, 1.16, 0, 0, 0, 0, 6);
    const jh = new THREE.Mesh(geo(THREE, 'jhandle', () => new THREE.TorusGeometry(.055, .013, 6, 12, Math.PI)), m.dark);
    jh.position.set(.055, -.06, 0); jh.rotation.z = Math.PI; umbrella.add(jh); // curved J handle
    armR.rotation.set(-.5, 0, -.55); // raised to grip the shaft
  } else if (roll === 'phone') {
    hold = 'phone';
    armR.rotation.set(-1.15, 0, -.15);
    box(THREE, armR, .085, .16, .02, m.dark, 0, -.62, .1, -.5);
    if (dl > 0) F(box(THREE, armR, .07, .14, .006,
      mat(THREE, 'phonescreen', { color: 0xbfe0f2, emissive: 0x7fb8d8, emissiveIntensity: .7, roughness: .3 }),
      0, -.615, .088, -.5)); // glowing screen facing the owner
    head.rotation.x = .32; // looking down at it — very KL pavement
  } else if (roll === 'shopping') {
    hold = 'shopping';
    const bagTex = canvasTex(THREE, 'shopbag', 128, 160, (c2, w, h) => {
      c2.fillStyle = '#f6f1e2'; c2.fillRect(0, 0, w, h);
      c2.fillStyle = '#d6336c'; c2.fillRect(0, 18, w, 34);
      c2.fillStyle = '#ffffff'; c2.font = 'bold 30px Arial'; c2.textAlign = 'center';
      c2.fillText('SALE', w / 2, 44);
      c2.fillStyle = '#20503c'; c2.font = 'bold 24px Arial'; c2.fillText('PASAR KL', w / 2, 104);
    });
    for (const [dx, c] of [[.02, rnd.pick(SHIRTS)], [.14, 0xf0ead8]]) {
      const bm2 = bagTex && dx > .1
        ? new THREE.MeshStandardMaterial({ map: bagTex, roughness: .9 })
        : new THREE.MeshStandardMaterial({ color: c, roughness: .9 });
      box(THREE, armR, .24, .32, .13, bm2, dx, -.78, .05);
      const hd = new THREE.Mesh(geo(THREE, 'baghandle', () => new THREE.TorusGeometry(.07, .012, 6, 12, Math.PI)), m.dark);
      hd.position.set(dx, -.6, .05); armR.add(hd);
    }
    if (dl > 0) { // groceries/tissue poking out of the bags
      F(sph(THREE, armR, .07, mat(THREE, 'veg', { color: 0x3d9970, roughness: .9 }), .03, -.58, .05, 1, .75, 1));
      F(sph(THREE, armR, .055, m.white, .15, -.59, .04, 1, .8, 1));
      F(cyl(THREE, armR, .025, .035, .22, mat(THREE, 'baguette', { color: 0xd8a860, roughness: .9 }), -.05, -.52, .02, 0, 0, .35, 8));
    }
  } else if (roll === 'cane') {
    hold = 'cane';
    armR.rotation.set(-.35, 0, -.25);
    limb(THREE, armR, [0, -.58, .06], [.06, -1.5, .22], .016,
      new THREE.MeshStandardMaterial({ color: 0x6e452a, roughness: .8 }));
    const ch = new THREE.Mesh(geo(THREE, 'jhandle', () => new THREE.TorusGeometry(.055, .013, 6, 12, Math.PI)), m.dark);
    ch.position.set(0, -.56, .06); ch.rotation.set(0, Math.PI / 2, 0); armR.add(ch);
  }
  const bagRoll = school ? 'backpack' : rnd.weighted([['tote', 22], ['backpack', 20], ['handbag', 16], ['none', 42]]);
  if (bagRoll === 'backpack') {
    const bpM = new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 });
    box(THREE, hips, .32, .44, .17, bpM, 0, .34, -.2);
    box(THREE, hips, .24, .18, .05, m.dark, 0, .2, -.3);
    if (dl > 0) {
      F(box(THREE, hips, .34, .07, .19, m.dark, 0, .52, -.2));                                    // top flap
      F(cyl(THREE, hips, .045, .045, .2, mat(THREE, 'bottle', { color: 0x3f8fb5, roughness: .35 }), .2, .28, -.2, 0, 0, 0, 10)); // water bottle
      for (const sx of [-1, 1]) F(limb(THREE, hips, [sx * .12, .54, -.1], [sx * .14, .22, .12], .026, bpM)); // shoulder straps
    }
  } else if (bagRoll === 'tote' || bagRoll === 'handbag') {
    const bm = new THREE.MeshStandardMaterial({ color: rnd.pick([0x8a5a3b, 0x1c1e22, 0xe8dfc8, 0xc94f4f, 0x2c3e50]), roughness: .85 });
    const tote = bagRoll === 'tote';
    box(THREE, armL, tote ? .3 : .26, tote ? .36 : .24, .11, bm, -.06, tote ? -.62 : -.7, .02);
    limb(THREE, armL, [-.06, tote ? -.44 : -.58, .02], [0, -.08, 0], .014, bm);
    if (dl > 0 && !tote) { // handbag flap + gold clasp + chain strap
      F(box(THREE, armL, .27, .09, .12, bm, -.06, -.6, .02));
      F(box(THREE, armL, .06, .04, .02, mat(THREE, 'gold', { color: 0xd8a830, roughness: .3, metalness: .8 }), -.06, -.62, .085));
      F(limb(THREE, armL, [-.16, -.58, .02], [-.02, -.1, 0], .009, m.chrome));
    }
    if (dl > 0 && tote) F(box(THREE, armL, .2, .1, .12, m.white, -.06, -.42, .02));               // parcel in tote
  }
  if (rnd.chance(.12)) cyl(THREE, armL, .04, .032, .13, m.white, 0, -.6, .08, 0, 0, 0, 12); // coffee cup
  const scale = child ? rnd(.6, .72) : rnd(.92, 1.03); // ROUND3 ~1.71-1.91m adults
  g.scale.setScalar(scale);
  fine.forEach(noShadow);
  return {
    g, hips, armL, armR, elbowL, elbowR, legL, legR, shinL, shinR, head, umbrella, hold,
    kind: 'npc', female, child, elderly, school, style, pattern,
    phase: rnd(6.28), speed: child ? rnd(1.3, 2.1) : elderly ? rnd(.65, 1.0) : rnd(1.05, 1.85),
    dims: { hw: .3, hl: .3, h: 1.86 * scale },
    detailParts: fine, lod: { fine: 45, hide: 260 },
  };
}
// a dense platoon for a crossing / mall entrance: returns NPCs already
// positioned in a loose cluster around (x,z) facing `heading` (radians)
export function makeCrowd(THREE, count = 14, opts = {}) {
  const rnd = rngOf(opts), out = [];
  const { x = 0, z = 0, heading = 0, spreadX = 3.2, spreadZ = 2.2 } = opts;
  for (let i = 0; i < count; i++) {
    const n = makeNPC(THREE, { rng: rnd });
    const lx = rnd(-spreadX, spreadX), lz = rnd(-spreadZ, spreadZ);
    n.g.position.set(x + lx * Math.cos(heading) - lz * Math.sin(heading), .02,
                     z + lx * Math.sin(heading) + lz * Math.cos(heading));
    n.g.rotation.y = heading + rnd(-.35, .35);
    n.home = { x: n.g.position.x, z: n.g.position.z, heading: n.g.rotation.y };
    out.push(n);
  }
  return out;
}
// walk-cycle: swing free limbs, keep the holding arm still, sway umbrella.
// NOTE for integrators: call this instead of swinging both arms inline, or
// umbrella/phone/shopping arms windmill through the carried item.
export function animateNPC(n, time, speedScale = 1) {
  if (n.g && !n.g.visible) return; // culled by cullByDistance: skip the math
  const t = time * 5.4 * n.speed * speedScale + n.phase;
  const sw = Math.sin(t);
  n.legL.rotation.x = sw * .62; n.legR.rotation.x = -sw * .62;
  // ROUND3 knee bend peaks through forward swing (heel-back only)
  if (n.shinL) n.shinL.rotation.x = .1 + .68 * Math.max(0, -Math.cos(t));
  if (n.shinR) n.shinR.rotation.x = .1 + .68 * Math.max(0, Math.cos(t));
  n.armL.rotation.x = -sw * .5;
  if (n.elbowL) n.elbowL.rotation.x = -.3 - .22 * Math.max(0, sw);
  if (n.elbowR && !n.hold) n.elbowR.rotation.x = -.3 - .22 * Math.max(0, -sw);
  if (!n.hold) n.armR.rotation.x = sw * .5;
  else if (n.hold === 'umbrella' && n.umbrella) {
    n.umbrella.rotation.z = Math.sin(time * 1.7 + n.phase) * .05;
    n.umbrella.rotation.x = Math.cos(time * 1.3 + n.phase) * .035;
  } else if (n.hold === 'shopping') n.armR.rotation.z = .1 + sw * .07; // bags sway, arm stays down
  else if (n.hold === 'cane') n.armR.rotation.x = -.35 + sw * .22;      // cane taps with the step
  else if (n.hold === 'phone' && n.head) n.head.rotation.x = .32 + Math.sin(time * 2.1 + n.phase) * .04;
  n.hips.position.y = .96 + Math.abs(Math.cos(t)) * .035;
  n.hips.rotation.z = sw * .035; // gentle weight shift
}

// ============================================================================
// BICYCLE + RIDER — player-grade, drop-in for bike-kl.html's inline rider
// Same footprint as the inline build (wheels z=±.52 r=.34, saddle y=.98,
// bars y=1.06 z=.40) so camera/collision tuning carries over. Swap:
//   const R = makeBicycleRider(THREE, { seed: 5 }); scene.add(R.g);
//   R.g.position/rotation.y as before; per frame:
//   R.animate(dt, speed, (keys.KeyD?1:0) - (keys.KeyA?1:0));
// animate() pedals (cranks+pedals stay level, knees bend), spins wheels,
// bobs the rider, and leans/steers the front end into the turn.
// { parked:true } = locked bike, no rider, kickstand down, slight lean.
// ============================================================================
export function makeBicycleRider(THREE, opts = {}) {
  const rnd = rngOf(opts), m = M(THREE);
  const dl = detailLevel(opts), parked = opts.parked ?? false;
  const frameC = opts.color ?? rnd.pick([0x1f7a8c, 0xc22e2e, 0x2e7d6b, 0xe8641c, 0x2c3e50, 0xf2c230, 0xe77fa2]);
  const frameM = new THREE.MeshStandardMaterial({ color: frameC, roughness: .32, metalness: .45 });
  const g = new THREE.Group(); g.name = 'bicycle-rider';
  const lean = new THREE.Group(); g.add(lean);
  const bike = new THREE.Group(); lean.add(bike);
  const fine = fineGroup(THREE, bike);
  const tube = (a, b, r = .026, material = frameM) => limb(THREE, bike, a, b, r, material);
  // diamond frame: BB (0,.32,-.02), seat top (0,.92,-.32), head tube (.98,.34)-(.82,.47)
  tube([0, .9, -.31], [0, .97, .33]); tube([0, .84, .45], [0, .33, -.01], .03);
  tube([0, .33, -.01], [0, .92, -.32]); tube([0, .97, .33], [0, .83, .46], .034);
  for (const sx of [-1, 1]) {
    tube([sx * .045, .9, -.32], [sx * .045, .34, -.52], .016);
    tube([sx * .045, .33, -.02], [sx * .045, .34, -.52], .016);
  }
  cyl(THREE, bike, .02, .02, .16, m.steel, 0, .95, -.33, .28, 0, 0, 10);                          // seatpost
  sph(THREE, bike, .13, m.dark, 0, 1.0, -.35, 1.05, .32, 1.5);                                    // saddle
  // steering assembly: fork + bars + front wheel turn together
  const steerGroup = new THREE.Group(); steerGroup.position.set(0, .9, .4); bike.add(steerGroup);
  for (const sx of [-1, 1]) limb(THREE, steerGroup, [sx * .05, -.06, .05], [sx * .05, -.56, .12], .018, frameM);
  cyl(THREE, steerGroup, .02, .02, .14, m.steel, 0, .1, -.02, .5, 0, 0, 10);                      // stem
  cyl(THREE, steerGroup, .018, .018, .56, m.steel, 0, .17, -.03, 0, 0, Math.PI / 2, 10);          // flat bar
  for (const sx of [-1, 1]) {
    cyl(THREE, steerGroup, .026, .026, .13, m.dark, sx * .26, .17, -.03, 0, 0, Math.PI / 2, 10);  // grips
    limb(THREE, steerGroup, [sx * .2, .16, -.01], [sx * .23, .08, .05], .011, m.steel);           // brake lever
    box(THREE, steerGroup, .07, .05, .06, m.dark, sx * .17, .18, -.03);                           // shifter/brake hood
  }
  if (dl > 0) {
    sph(THREE, fine, .032, m.chrome, .12, 1.1, .38, 1, .7, 1);                                    // bell
    const lampM = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffdf9e, emissiveIntensity: .8, roughness: .3 });
    cyl(THREE, steerGroup, .04, .045, .07, lampM, 0, .02, .1, Math.PI / 2, 0, 0, 12);             // front lamp
    var headMats = [lampM];
  }
  // wheels: wire spokes, reflectors, mudguards
  const wheels = [];
  const mkBikeWheel = (parent, z) => {
    const wh = makeWheel(THREE, .34, .055, { spokeCount: 12, thinSpokes: true, openRim: true });
    wh.position.set(0, .34, z); parent.add(wh); wheels.push(wh);
    if (dl > 0) for (const a of [.6, .6 + Math.PI])
      box(THREE, wh, .02, .09, .045, m.amber, 0, Math.cos(a) * .24, Math.sin(a) * .24, a);
    return wh;
  };
  const frontWheel = mkBikeWheel(steerGroup, .12); frontWheel.position.y = -.56;
  mkBikeWheel(bike, -.52);
  for (const [parent, y, z] of [[steerGroup, -.56, .12], [bike, .34, -.52]]) {
    const guard = new THREE.Mesh(geo(THREE, 'bikeguard', () => new THREE.TorusGeometry(.37, .022, 6, 18, 2.0)), frameM);
    guard.position.set(0, y, z); guard.rotation.set(0, Math.PI / 2, .55); guard.scale.set(1, 1, 1.8);
    parent.add(guard);
  }
  // drivetrain: chainring, cranks + level pedals, chain to rear cog
  const cranks = new THREE.Group(); cranks.position.set(0, .32, -.02); bike.add(cranks);
  const ring = new THREE.Mesh(geo(THREE, 'chainring', () => new THREE.TorusGeometry(.105, .014, 6, 24)), m.steel);
  ring.rotation.y = Math.PI / 2; ring.position.x = .055; cranks.add(ring);
  const pedals = {};
  for (const [side, sx] of [['L', -1], ['R', 1]]) {
    box(THREE, cranks, .03, .19, .045, m.dark, sx * .1, sx * -.085, 0);                           // crank arm
    const pedal = new THREE.Group(); pedal.position.set(sx * .15, sx * -.17, 0); cranks.add(pedal);
    box(THREE, pedal, .11, .025, .09, m.dark, sx * .03, 0, 0);
    box(THREE, pedal, .02, .04, .07, m.amber, sx * .09, 0, 0);
    pedals[side] = pedal;
  }
  if (dl > 0) {
    limb(THREE, fine, [.06, .42, -.04], [.06, .37, -.5], .011, m.dark);                            // chain top run
    limb(THREE, fine, [.06, .23, -.04], [.06, .31, -.5], .011, m.dark);                            // chain bottom run
    cyl(THREE, fine, .045, .045, .02, m.steel, .055, .34, -.52, 0, 0, Math.PI / 2, 14);            // rear cog
    box(THREE, fine, .05, .13, .09, m.dark, .07, .24, -.55, .4);                                   // rear derailleur
    // bottle + cage on the down tube, U-lock on the seat tube
    cyl(THREE, fine, .042, .042, .21, mat(THREE, 'bottle', { color: 0x3f8fb5, roughness: .35 }), 0, .58, .14, .95, 0, 0, 12);
    cyl(THREE, fine, .02, .028, .05, m.white, 0, .66, .24, .95, 0, 0, 10);
    const lock = new THREE.Mesh(geo(THREE, 'ulock', () => new THREE.TorusGeometry(.09, .016, 6, 14, Math.PI)), m.dark);
    lock.position.set(-.07, .55, -.22); lock.rotation.set(0, 0, Math.PI); fine.add(lock);
  }
  // rear rack + crate/bag, or front basket (city-bike KL)
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0xa8232a, emissive: 0x7a0d12, emissiveIntensity: .7, roughness: .3 });
  box(THREE, bike, .3, .025, .36, m.steel, 0, .72, -.5);
  for (const sx of [-1, 1]) limb(THREE, bike, [sx * .13, .72, -.62], [sx * .05, .36, -.52], .013, m.steel);
  box(THREE, bike, .09, .06, .03, brakeMat, 0, .68, -.7);                                          // rear light
  if (opts.basket ?? rnd.chance(.4)) {
    box(THREE, steerGroup, .38, .03, .3, m.dark, 0, -.18, .2);
    for (const sx of [-1, 1]) box(THREE, steerGroup, .02, .28, .3, m.dark, sx * .19, -.03, .2);
    box(THREE, steerGroup, .38, .28, .02, m.dark, 0, -.03, .35);
    box(THREE, steerGroup, .38, .28, .02, m.dark, 0, -.03, .05);
    if (dl > 0 && rnd.chance(.6)) sph(THREE, fine, .09, mat(THREE, 'veg', { color: 0x3d9970, roughness: .9 }), -.07, .82, .58, 1, .8, 1);
  } else if (rnd.chance(.55)) {
    box(THREE, bike, .34, .3, .34, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), 0, .9, -.5); // delivery/backpack on rack
    box(THREE, bike, .35, .06, .35, m.dark, 0, .76, -.5);
  }
  let person = null, legL = null, legR = null, shinL = null, shinR = null, armL = null, armR = null, head = null;
  if (parked) {
    lean.rotation.z = .11;
    limb(THREE, bike, [-.05, .34, -.3], [-.3, .02, -.42], .016, m.steel);                          // kickstand
  } else {
    const female = opts.female ?? rnd.chance(.5);
    const skin = new THREE.MeshStandardMaterial({ color: opts.skin ?? rnd.pick(SKINS), roughness: .65 });
    const jerseyC = opts.jersey ?? rnd.pick([0xe85d75, 0x3f6fb5, 0xf2c230, 0x3d9970, 0xf0ead8, 0xe8641c]);
    const jersey = patternMat(THREE, jerseyC, 'stripes', 0xffffff);
    const shortsM = new THREE.MeshStandardMaterial({ color: rnd.pick([0x2e4a6b, 0x1f1f24, 0x4a4238]), roughness: .95 });
    person = new THREE.Group(); person.position.set(0, .98, -.34); lean.add(person);
    const torso = new THREE.Mesh(geo(THREE, 'cap0.165|0.34', () => new THREE.CapsuleGeometry(.165, .34, 4, 14)), jersey);
    torso.position.set(0, .3, .1); torso.rotation.x = .52; torso.scale.set(1.08, 1, .74);
    torso.castShadow = true; person.add(torso);
    if (dl > 0) box(THREE, fine, .3, .05, .02, mat(THREE, 'refl', { color: 0xd8e2e8, roughness: .4, emissive: 0x333a40 }), 0, 1.34, -.28, .52);
    cyl(THREE, person, .045, .055, .13, skin, 0, .55, .27, .45, 0, 0, 10); // ROUND3 neck
    sph(THREE, person, .125, jersey, 0, .5, .2, 1.55, .6, .85);            // shoulders
    head = sph(THREE, person, .125, skin, 0, .66, .32, .92, 1.12, .98);
    sph(THREE, person, .023, skin, 0, .635, .432, .8, 1.1, .8);            // nose
    if (dl > 0) for (const sx of [-1, 1])
      noShadow(sph(THREE, person, .013, m.dark, sx * .044, .685, .428, 1, 1.25, .55)); // eyes
    if (dl > 0) { // jersey zip + rear pockets (camera mostly sees the back)
      noShadow(box(THREE, person, .022, .42, .018, m.dark, 0, .32, .285, .52));
      for (const px of [-.09, .09])
        noShadow(box(THREE, person, .13, .15, .03, jersey, px, .18, -.045, .52));
    }
    if (opts.helmet ?? rnd.chance(.75)) { // vented cycling helmet + straps
      const helmM = new THREE.MeshStandardMaterial({ color: rnd.pick(HELMET_COLORS), roughness: .3, metalness: .15 });
      const helm = new THREE.Mesh(geo(THREE, 'helmcap2', () => new THREE.SphereGeometry(.144, 18, 12, 0, Math.PI * 2, 0, Math.PI * .55)), helmM);
      helm.position.set(0, .7, .3); helm.rotation.x = .35; helm.scale.set(.95, .9, 1.12); helm.castShadow = true; person.add(helm);
      if (dl > 0) for (const hx of [-.09, -.045, 0, .045, .09]) F2(box(THREE, person, .028, .018, .2, m.dark, hx, .785, .3, .35)); // vents
      if (dl > 0) F2(box(THREE, person, .16, .035, .03, mat(THREE, 'refl', { color: 0xd8e2e8, roughness: .4, emissive: 0x333a40 }), 0, .72, .155, .35)); // rear reflector
      for (const sx of [-1, 1]) limb(THREE, person, [sx * .12, .68, .3], [sx * .05, .54, .36], .011, m.dark);
    } else {
      const hair = new THREE.Mesh(geo(THREE, 'helmcap', () => new THREE.SphereGeometry(.143, 18, 12, 0, Math.PI * 2, 0, Math.PI * .58)),
        new THREE.MeshStandardMaterial({ color: rnd.pick(HAIR), roughness: .92 }));
      hair.position.set(0, .685, .3); hair.rotation.x = .3; person.add(hair);
      if (female) limb(THREE, person, [0, .66, .18], [.02, .34, .02], .05,
        new THREE.MeshStandardMaterial({ color: rnd.pick(HAIR), roughness: .92 }));               // ponytail
    }
    if (dl > 0) { // sunglasses
      box(THREE, person, .2, .045, .03, m.dark, 0, .68, .44, .3);
    }
    const mkArm = sx => {
      const j = new THREE.Group(); j.position.set(sx * .21, .5, .24); person.add(j);
      limb(THREE, j, [0, 0, 0], [sx * .07, -.24, .22], .055, jersey);
      limb(THREE, j, [sx * .07, -.24, .22], [sx * .06, -.42, .5], .044, skin);
      sph(THREE, j, .05, rnd.chance(.5) ? m.dark : skin, sx * .06, -.43, .53);                     // glove/hand on grip
      return j;
    };
    armL = mkArm(-1); armR = mkArm(1);
    const mkLeg = sx => {
      const j = new THREE.Group(); j.position.set(sx * .11, .02, .02); person.add(j);
      limb(THREE, j, [0, 0, 0], [sx * .03, -.36, .3], .078, shortsM);                              // thigh
      const shin = new THREE.Group(); shin.position.set(sx * .03, -.36, .3); j.add(shin);
      limb(THREE, shin, [0, 0, 0], [sx * .02, -.4, -.14], .052, skin);                             // shin
      sph(THREE, shin, .062, skin, sx * .008, -.13, -.075, .85, 1.35, .9);                         // ROUND3 calf
      sph(THREE, shin, .058, shortsM, sx * .015, -.02, .01, 1, .8, 1);                             // shorts hem/knee
      box(THREE, shin, .1, .06, .26, mat(THREE, 'shoeD', { color: 0x222222, roughness: .85 }), sx * .03, -.43, -.1);
      sph(THREE, shin, .05, mat(THREE, 'shoeD', { color: 0x222222, roughness: .85 }), sx * .03, -.438, .015, .95, .55, 1); // toe
      box(THREE, shin, .105, .022, .27, m.white, sx * .03, -.468, -.1);
      return [j, shin];
    };
    [legL, shinL] = mkLeg(-1); [legR, shinR] = mkLeg(1);
    if (dl > 0 && rnd.chance(.35)) { // small backpack
      box(THREE, person, .3, .4, .16, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), 0, .38, -.06, .52);
    }
  }
  function F2(o) { noShadow(o); return o; }
  noShadow(fine);
  const rider = {
    g, bike, lean, steerGroup, person, head, armL, armR, legL, legR, shinL, shinR,
    wheels, cranks, pedals, parked, kind: 'bicycle', model: 'bicycle', label: 'bicycle rider',
    color: frameC, dims: { hw: .34, hl: .9, h: 1.78 }, wheelR: .34,
    brakeMats: [brakeMat], headMats: headMats || [],
    detailGroup: fine, lod: { fine: 55, hide: 260 },
    pedalPhase: rnd(6.28), leanCurrent: parked ? .11 : 0, steerCurrent: 0,
  };
  rider.animate = (dt, speed, steer = 0) => animateBicycleRider(rider, dt, speed, steer);
  return rider;
}
// pedal/lean/steer animation. steer: -1 full left .. +1 full right
// (matches bike-kl keys: A=-1, D=+1; lean sign matches its rotation.z).
export function animateBicycleRider(r, dt = 0, speed = 0, steer = 0) {
  if (!r || r.parked || dt <= 0) return r;
  const cadence = speed > .2 ? Math.min(speed * 1.35, 8.5) : 0;
  r.pedalPhase = (r.pedalPhase || 0) + dt * cadence;
  const ph = r.pedalPhase;
  if (r.cranks) r.cranks.rotation.x = ph;
  if (r.pedals) { r.pedals.L.rotation.x = -ph; r.pedals.R.rotation.x = -ph; } // pedals stay level
  if (r.legL) { // knees bend through the stroke, feet follow the cranks
    r.legL.rotation.x = Math.sin(ph) * .42 - .06;
    r.legR.rotation.x = Math.sin(ph + Math.PI) * .42 - .06;
    if (r.shinL) r.shinL.rotation.x = -.5 + Math.cos(ph) * .38;
    if (r.shinR) r.shinR.rotation.x = -.5 + Math.cos(ph + Math.PI) * .38;
  }
  for (const w of r.wheels || []) w.rotation.x += dt * speed / (r.wheelR || .34);
  if (r.person) r.person.position.y = .98 + (cadence ? Math.abs(Math.sin(ph)) * .02 : 0);
  const leanTarget = -steer * .26 * Math.min(1, speed / 5);
  const k = Math.min(1, dt * 6); // smooth in/out of the lean, no snap
  r.leanCurrent = (r.leanCurrent || 0) + (leanTarget - (r.leanCurrent || 0)) * k;
  r.steerCurrent = (r.steerCurrent || 0) + (steer - (r.steerCurrent || 0)) * k;
  if (r.lean) r.lean.rotation.z = r.leanCurrent;
  if (r.steerGroup) r.steerGroup.rotation.y = -r.steerCurrent * .3;
  return r;
}
// motorcycle motion hook: lean into the filtering weave, spin wheels,
// tiny top-box/rider vibration. lean in radians (+ = weave left, as
// filterLean() returns). Parked bikes keep their kickstand lean.
export function animateMotorcycle(b, { dt = 0, speed = 0, lean = 0, time = 0 } = {}) {
  if (!b || b.parked) return b;
  if (b.lean) b.lean.rotation.z = lean;
  for (const w of b.wheels || []) w.rotation.x += dt * speed / (b.wheelR || .3);
  if (b.topBox) b.topBox.position.y = (b.delivery ? 1.34 : 1.25) + Math.sin(time * 31) * .004 * Math.min(1, speed / 8);
  if (b.rider) b.rider.g.position.y = Math.sin(time * 23) * .006 * Math.min(1, speed / 8);
  return b;
}

// ============================================================================
// BEHAVIOUR HELPERS — left-hand traffic, filtering, braking, step-aside
// ============================================================================
// point at lateral offset `lat` from a route point p {x,z,dx,dz}.
// lat>0 = LEFT of travel (v1 convention): lane 3.1, pavement 5.6, parked 4.6
export const lanePoint = (p, lat) => ({ x: p.x - p.dz * lat, z: p.z + p.dx * lat });
// motorbike filtering line: weaves in the gap left of the car lane, and
// creeps to the front of a stopped queue instead of waiting in lane
export function filterLateral(time, phase, opts = {}) {
  const centre = opts.centre ?? 1.55, amp = opts.amp ?? .85;
  return centre + Math.sin(time * .7 + phase) * amp; // ~0.7..2.4
}
export const filterLean = (time, phase) => Math.cos(time * .7 + phase) * .07;
// target speed that brakes smoothly for one obstacle ahead in the lane.
// Returns Infinity when the obstacle is not in the way. Generalises v1's
// check(): stop `gap` metres short, ease in over `range` metres.
export function brakeTarget(self, obstacle, opts = {}) {
  const { range = 26, width = 2.4, gap = 5, ease = .8 } = opts;
  const ox = obstacle.x - self.x, oz = obstacle.z - self.z;
  const ahead = ox * self.dx + oz * self.dz;
  const side = Math.abs(ox * -self.dz + oz * self.dx);
  if (ahead <= 1.5 || ahead >= range || side >= width) return Infinity;
  return Math.max(0, (ahead - gap) * ease);
}
// scan many obstacles (player, NPCs, cars, bikes) -> lowest target speed
export function scanAhead(self, obstacles, cruise, opts = {}) {
  let target = cruise;
  for (const o of obstacles) {
    const t = brakeTarget(self, o, opts);
    if (t < target) target = t;
  }
  return target;
}
// accelerate/brake toward a target with car-like limits (v1 numbers)
export const approachSpeed = (v, target, dt, accel = 4.5, brake = 9) =>
  v + Math.max(-dt * brake, Math.min(dt * accel, target - v));
// flare rear lamps while actually decelerating
export function setBrakeLights(vehicle, braking) {
  for (const bm of vehicle.brakeMats || []) bm.emissiveIntensity = braking ? 2.6 : .5;
}
export const spinWheels = (vehicle, v, dt) => {
  const r = vehicle.wheelR || .33;
  for (const w of vehicle.wheels || []) w.rotation.x += v * dt / r;
};
// pedestrian step-aside (v1 avoid logic, pure): mutates/returns npc.avoid
// state; add the returned offset along the route's left normal.
export function stepAside(npc, pos, player, routeDir, dt) {
  const pdx = pos.x - player.x, pdz = pos.z - player.z;
  const pd = Math.hypot(pdx, pdz);
  npc.avoid = npc.avoid || 0; npc.avoidDir = npc.avoidDir || 1;
  if (pd < 3.2 && pd > .01) {
    npc.avoid = Math.min(1.6, npc.avoid + dt * 3.2);
    npc.avoidDir = (pdx * -routeDir.dz + pdz * routeDir.dx) >= 0 ? 1 : -1;
  } else npc.avoid = Math.max(0, npc.avoid - dt * 1.4);
  return { x: -routeDir.dz * npc.avoid * npc.avoidDir, z: routeDir.dx * npc.avoid * npc.avoidDir };
}

// ============================================================================
// DISTANCE LOD / CULLING — call once per frame with the player position.
// Fine detail (entity.detailGroup / NPC detailParts) hides past lod.fine
// metres; the whole entity hides past lod.hide. Returns visible count.
// Entities without lod fields fall back to 60/300. Safe on plain {g} objects.
// ============================================================================
export function applyDistanceLOD(entity, distance) {
  if (!entity || !entity.g) return false;
  const lod = entity.lod || { fine: 60, hide: 300 };
  const visible = distance < lod.hide;
  entity.g.visible = visible;
  const fineVisible = visible && distance < lod.fine;
  if (entity.detailGroup) entity.detailGroup.visible = fineVisible;
  if (entity.detailParts) for (const p of entity.detailParts) p.visible = fineVisible;
  return visible;
}
export function cullByDistance(entities, playerPos, opts = {}) {
  let visible = 0;
  for (const e of entities || []) {
    if (!e || !e.g) continue;
    const dx = e.g.position.x - playerPos.x, dz = e.g.position.z - playerPos.z;
    const d = Math.hypot(dx, dz);
    if (opts.hide !== undefined || opts.fine !== undefined) {
      const lod = { ...(e.lod || { fine: 60, hide: 300 }), ...opts };
      const keep = e.lod; e.lod = lod;
      if (applyDistanceLOD(e, d)) visible++;
      e.lod = keep;
    } else if (applyDistanceLOD(e, d)) visible++;
  }
  return visible;
}

// ============================================================================
// FACTORY — one shared seeded rng so a whole fleet/crowd is reproducible
// ============================================================================
export function createKLTraffic(THREE, { seed = 26 } = {}) {
  const rnd = makeRng(seed);
  return {
    makeCar: opts => makeCar(THREE, { rng: rnd, ...opts }),
    makeBus: opts => makeBus(THREE, { rng: rnd, ...opts }),
    makeLorry: opts => makeLorry(THREE, { rng: rnd, ...opts }),
    makeMotorcycle: opts => makeMotorcycle(THREE, { rng: rnd, ...opts }),
    makeBicycleRider: opts => makeBicycleRider(THREE, { rng: rnd, ...opts }),
    makeNPC: opts => makeNPC(THREE, { rng: rnd, ...opts }),
    makeCrowd: (count, opts) => makeCrowd(THREE, count, { rng: rnd, ...opts }),
    // parked delivery-rider cluster for a mall entrance / pavement edge
    makeParkedRiders: (count = 5, opts = {}) => {
      const out = [];
      for (let i = 0; i < count; i++) {
        const b = makeMotorcycle(THREE, { rng: rnd, parked: true, delivery: rnd.chance(.75) });
        b.g.position.set((opts.x || 0) + i * 1.05, .02, (opts.z || 0) + rnd(-.25, .25));
        b.g.rotation.y = (opts.heading || 0) + rnd(-.14, .14);
        out.push(b);
      }
      return out;
    },
    animateNPC, animateMotorcycle, animateBicycleRider,
    applyDistanceLOD, cullByDistance,
    lanePoint, filterLateral, filterLean, brakeTarget, scanAhead,
    approachSpeed, setBrakeLights, spinWheels, stepAside,
    CAR_MODELS, CAR_COLORS,
  };
}
export default createKLTraffic;
