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
function box(THREE, parent, w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; parent.add(m); return m;
}
function cyl(THREE, parent, r1, r2, h, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; parent.add(m); return m;
}
function sph(THREE, parent, r, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = true; parent.add(m); return m;
}
// capsule limb between two points (arms to handlebars, forks, umbrella ribs…)
function limb(THREE, parent, a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const dir = B.clone().sub(A), len = Math.max(dir.length() - r * 1.2, .01);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 10), material);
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
  const rim = new THREE.Mesh(geo(THREE, `rim${rimR}|${w}`, () => new THREE.CylinderGeometry(rimR, rimR, w * .82, 18)), opts.darkRim ? m.dark : m.rim);
  rim.rotation.z = Math.PI / 2; g.add(rim);
  if (opts.spokes !== false) for (let i = 0; i < 5; i++) {
    const pivot = new THREE.Group(); pivot.rotation.x = i / 5 * Math.PI * 2; g.add(pivot);
    box(THREE, pivot, w * .9, rimR * .92, rimR * .3, opts.darkRim ? m.steel : m.dark, 0, rimR * .45, 0);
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
  // wheels + arches
  const wz = S.wb / 2, wx = W / 2 - .08;
  for (const sx of [-1, 1]) for (const zz of [wz, -wz]) arch(THREE, g, sx * (W / 2 - .045), zz, S.wheelR + .085);
  const wheels = addWheels(THREE, g, [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]], S.wheelR, .21, { darkRim: rnd.chance(.35) });
  return {
    g, wheels, kind: 'car', model: modelKey, label: S.label, taxi, color,
    dims: { hw: W / 2 + .14, hl: L / 2, h: S.roof + .06 },
    brakeMats: [brakeMat], headMats: [headMat], wheelR: S.wheelR,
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
  for (const sx of [-1, 1]) for (const zz of [3.55, -3.3]) arch(THREE, g, sx * (W / 2 - .06), zz, .58);
  const wheels = addWheels(THREE, g, [[-1.08, 3.55], [1.08, 3.55], [-1.08, -3.3], [1.08, -3.3]], .49, .34, { darkRim: true });
  return {
    g, wheels, kind: 'bus', model: 'bus', label: liv.label, big: true, route,
    dims: { hw: W / 2 + .2, hl: L / 2, h: H + .2 }, brakeMats: [brakeMat], headMats: [headMat], wheelR: .49,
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
  const cargo = box(THREE, g, W, 2.45, 5.1, m.white, 0, 1.98, -1.15);
  cargo.material = [cargoM, cargoM, m.white, m.dark, m.white, m.white];
  box(THREE, g, W - .06, 2.3, .07, m.steel, 0, 1.95, -3.73);
  box(THREE, g, .05, 2.3, .09, m.dark, 0, 1.95, -3.74);
  for (const sx of [-1, 1]) {
    box(THREE, g, .34, .2, .06, brakeMat, sx * (W / 2 - .32), .78, -3.76);
    box(THREE, g, .4, .5, .05, m.dark, sx * (W / 2 - .3), .42, -3.1);                             // mudflaps
    box(THREE, g, .05, .16, 3.6, m.steel, sx * (W / 2 - .02), .72, -1.3);                         // side guard
  }
  box(THREE, g, W - .3, .18, .08, m.steel, 0, .45, -3.78);                                        // rear underrun
  const plate = plateMat(THREE, rnd);
  box(THREE, g, .5, .13, .02, plate, 0, .52, 3.84);
  box(THREE, g, .5, .13, .02, plate, -(W / 2 - .45), .95, -3.78, 0, Math.PI);
  for (const sx of [-1, 1]) for (const zz of [2.55, -2.35]) arch(THREE, g, sx * (W / 2 - .06), zz, .56);
  const wheels = addWheels(THREE, g, [[-1.02, 2.55], [1.02, 2.55], [-1.02, -2.35], [1.02, -2.35]], .47, .36, { darkRim: true });
  return {
    g, wheels, kind: 'lorry', model: 'lorry', label: 'cab-over box lorry', big: true,
    dims: { hw: W / 2 + .16, hl: L / 2, h: 3.25 }, brakeMats: [brakeMat], headMats: [headMat], wheelR: .47,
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
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.165, .42, 4, 12), jacket);
  torso.position.set(0, hipY + .34, hipZ + .1); torso.rotation.x = lean; torso.scale.set(1.12, 1, .78);
  torso.castShadow = true; g.add(torso);
  const headY = hipY + .72, headZ = hipZ + .1 + Math.sin(lean) * .42;
  sph(THREE, g, .125, skin, 0, headY, headZ, .92, 1.08, .98);
  // full-face helmet + dark visor + chin bar (open-face variant = no chin bar)
  const helmetM = new THREE.MeshStandardMaterial({ color: opts.helmet ?? rnd.pick(HELMET_COLORS), roughness: .28, metalness: .15 });
  const helmet = sph(THREE, g, .152, helmetM, 0, headY + .025, headZ - .012, .96, 1.02, 1.05);
  const visor = sph(THREE, g, .145, mat(THREE, 'visor', { color: 0x10161c, roughness: .12, metalness: .5 }), 0, headY + .03, headZ + .045, .88, .62, .9);
  visor.castShadow = false;
  if (!opts.openFace) box(THREE, g, .19, .11, .1, helmetM, 0, headY - .1, headZ + .1);
  box(THREE, g, .2, .035, .05, mat(THREE, 'refl', { color: 0xd8e2e8, roughness: .4, emissive: 0x333a40 }), 0, headY - .02, headZ - .15); // rear reflector strip
  for (const sx of [-1, 1]) {
    const shoulder = [sx * .2, hipY + .52, hipZ + .16];
    if (opts.pillion) { // hands to grab rail / rider's waist
      limb(THREE, g, shoulder, [sx * .26, hipY + .18, hipZ + .3], .052, jacket);
      limb(THREE, g, [sx * .26, hipY + .18, hipZ + .3], [sx * .17, hipY + .02, hipZ + .42], .045, skin);
    } else {
      const elbow = [sx * .3, hipY + .28, hipZ + .34], grip = [sx * .27, 1.09, .42];
      limb(THREE, g, shoulder, elbow, .055, jacket);
      limb(THREE, g, elbow, grip, .045, rnd.chance(.5) ? jacket : skin);
      sph(THREE, g, .05, skin, ...grip);
    }
    const hip = [sx * .13, hipY, hipZ], knee = [sx * .21, .68, hipZ + .42], peg = [sx * .2, .34, hipZ + .3];
    limb(THREE, g, hip, knee, .075, pant);
    limb(THREE, g, knee, peg, .058, pant);
    box(THREE, g, .1, .06, .25, mat(THREE, 'shoeD', { color: 0x222222, roughness: .85 }), sx * .2, .3, hipZ + .36);
  }
  if (opts.backpack) {
    const bp = box(THREE, g, .34, .44, .18, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), 0, hipY + .36, hipZ - .14, lean);
    bp.geometry = new THREE.BoxGeometry(.34, .44, .18);
  }
  return { g, helmet };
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
    const wh = makeWheel(THREE, wr, ww, { darkRim: rnd.chance(.5) });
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
    if (!delivery && rnd.chance(.22)) { const p = makeRider(THREE, rnd, { pillion: true, openFace: rnd.chance(.4) }); lean.add(p.g); }
  }
  return {
    g, wheels, lean, rider, topBox, kind: 'motorcycle', model: type,
    label: (delivery ? dv.label + ' ' : '') + type + (parked ? ' (parked)' : ''),
    delivery, parked, color, dims: { hw: .42, hl: 1.02, h: delivery ? 1.6 : 1.45 },
    brakeMats: [brakeMat], headMats: [headMat], wheelR: wr,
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
  const child = opts.child ?? rnd.chance(.06);
  const female = opts.female ?? rnd.chance(.52);
  const skin = new THREE.MeshStandardMaterial({ color: opts.skin ?? rnd.pick(SKINS), roughness: .65 });
  const shirtC = opts.shirt ?? rnd.pick(SHIRTS);
  const shirt = new THREE.MeshStandardMaterial({ color: shirtC, roughness: .9 });
  const pant = new THREE.MeshStandardMaterial({ color: rnd.pick(PANTS), roughness: .95 });
  const hairM = new THREE.MeshStandardMaterial({ color: rnd.pick(HAIR), roughness: .92 });
  const g = new THREE.Group(); g.name = 'npc';
  const hips = new THREE.Group(); hips.position.y = .96; g.add(hips);
  const dress = female && rnd.chance(.34), tunic = female && !dress && rnd.chance(.3);
  // torso (tapered capsule reads softer than v1's box) + hips
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.165, .34, 4, 14), shirt);
  torso.position.y = .32; torso.scale.set(1.08, 1, .72); torso.castShadow = true; hips.add(torso);
  if (!female && rnd.chance(.22)) { // office shirt + tie hint
    box(THREE, hips, .07, .34, .02, new THREE.MeshStandardMaterial({ color: rnd.pick([0x8a1f2a, 0x24507a, 0x2c3e50]), roughness: .8 }), 0, .36, .125);
  }
  if (dress || tunic) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(.185, dress ? .35 : .27, dress ? .66 : .52, 16), dress ? shirt : pant);
    skirt.position.y = dress ? .0 : .04; skirt.castShadow = true; hips.add(skirt);
  } else box(THREE, hips, .3, .2, .19, pant, 0, .02, 0);
  // head, nose, ears
  const head = sph(THREE, hips, .135, skin, 0, .78, 0, .92, 1.08, .98);
  sph(THREE, hips, .028, skin, 0, .76, .125, .8, 1.1, .8);
  for (const sx of [-1, 1]) sph(THREE, hips, .032, skin, sx * .122, .78, 0, .5, .9, .7);
  if (rnd.chance(.14)) box(THREE, hips, .17, .1, .05, mat(THREE, 'mask', { color: 0xbcd6e4, roughness: .9 }), 0, .71, .1); // face mask
  if (rnd.chance(.16)) box(THREE, hips, .2, .045, .03, m.dark, 0, .8, .115);                      // sunglasses
  // hair / hijab / hat — the KL mix
  const style = opts.hair ?? (female
    ? rnd.weighted([['long', 30], ['hijab', 26], ['bun', 14], ['ponytail', 12], ['short', 10], ['hat', 8]])
    : rnd.weighted([['short', 58], ['cap', 24], ['hat', 10], ['bun', 8]]));
  if (style === 'hijab') {
    const hm = new THREE.MeshStandardMaterial({ color: rnd.pick(HIJAB), roughness: .92 });
    sph(THREE, hips, .152, hm, 0, .8, -.028, .98, 1.06, 1.0);
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(.16, .27, .42, 16), hm);
    drape.position.set(0, .52, -.02); drape.castShadow = true; hips.add(drape);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.143, 18, 12, 0, Math.PI * 2, 0, Math.PI * .58), hairM);
    cap.position.set(0, .805, -.014); cap.castShadow = true; hips.add(cap);
    if (style === 'long') box(THREE, hips, .24, .52, .09, hairM, 0, .52, -.13, .06);
    if (style === 'bun') sph(THREE, hips, .078, hairM, 0, .9, -.1);
    if (style === 'ponytail') limb(THREE, hips, [0, .88, -.12], [.03, .42, -.2], .05, hairM);
    if (style === 'cap') {
      const cm = new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 });
      cyl(THREE, hips, .148, .152, .085, cm, 0, .885, 0, 0, 0, 0, 16);
      box(THREE, hips, .19, .025, .17, cm, 0, .845, .18);
    }
    if (style === 'hat') { // bucket / sun hat for the midday glare
      const hm2 = new THREE.MeshStandardMaterial({ color: rnd.pick([0xe8dfc8, 0x2c3e50, 0x8a6a4a, 0xf0ead8]), roughness: .95 });
      cyl(THREE, hips, .145, .16, .13, hm2, 0, .9, 0, 0, 0, 0, 16);
      cyl(THREE, hips, .26, .28, .025, hm2, 0, .845, 0, 0, 0, 0, 20);
    }
  }
  // arms: sleeve upper + skin forearm + hand, jointed at shoulder for swing
  const mkArm = sx => {
    const j = new THREE.Group(); j.position.set(sx * .21, .52, 0); hips.add(j);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .2, 3, 10), shirt);
    upper.position.y = -.15; upper.castShadow = true; j.add(upper);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(.045, .2, 3, 10), skin);
    fore.position.set(0, -.42, .02); fore.rotation.x = -.18; fore.castShadow = true; j.add(fore);
    sph(THREE, j, .05, skin, 0, -.58, .06);
    j.rotation.z = sx * .1;
    return j;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  // legs + shoes (sandals / sneakers / heels by outfit)
  const shorts = !dress && !tunic && rnd.chance(.2);
  const mkLeg = sx => {
    const j = new THREE.Group(); j.position.set(sx * .1, .02, 0); hips.add(j);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.068, .62, 3, 10), shorts ? skin : pant);
    leg.position.y = -.42; leg.castShadow = true; j.add(leg);
    if (shorts) { const sh = new THREE.Mesh(new THREE.CapsuleGeometry(.082, .16, 3, 10), pant); sh.position.y = -.14; j.add(sh); }
    const shoeM = new THREE.MeshStandardMaterial({ color: rnd.pick([0x222222, 0xf0f0f0, 0x8a4a2a, 0x3355aa, 0xc94f4f]), roughness: .8 });
    if (dress && rnd.chance(.4)) { box(THREE, j, .09, .035, .22, shoeM, 0, -.86, .05); box(THREE, j, .07, .07, .05, shoeM, 0, -.9, -.04); }
    else box(THREE, j, .11, .07, .25, shoeM, 0, -.86, .055);
    return j;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  // carried things — one "hold" wins the right arm; bags ride the left
  let hold = null, umbrella = null;
  const roll = opts.hold ?? rnd.weighted([['umbrella', 24], ['phone', 18], ['shopping', 16], ['none', 42]]);
  if (roll === 'umbrella') {
    hold = 'umbrella';
    umbrella = new THREE.Group(); umbrella.position.set(.3, .52, .05); hips.add(umbrella);
    cyl(THREE, umbrella, .013, .013, .95, m.dark, 0, .42, 0, 0, 0, 0, 8);
    const canopyM = new THREE.MeshStandardMaterial({ color: rnd.pick(UMBRELLA), roughness: .85, side: THREE.DoubleSide });
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(.66, .26, 12, 1, true), canopyM);
    canopy.position.y = .98; canopy.castShadow = true; umbrella.add(canopy);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; limb(THREE, umbrella, [0, 1.06, 0], [Math.cos(a) * .64, .87, Math.sin(a) * .64], .006, m.dark); }
    cyl(THREE, umbrella, .012, .012, .12, m.dark, 0, 1.16, 0, 0, 0, 0, 6);
    armR.rotation.set(-.5, 0, -.55); // raised to grip the shaft
  } else if (roll === 'phone') {
    hold = 'phone';
    armR.rotation.set(-1.15, 0, -.15);
    box(THREE, armR, .085, .16, .02, m.dark, 0, -.62, .1, -.5);
    head.rotation.x = .32; // looking down at it — very KL pavement
  } else if (roll === 'shopping') {
    hold = 'shopping';
    for (const [dx, c] of [[.02, rnd.pick(SHIRTS)], [.14, 0xf0ead8]]) {
      box(THREE, armR, .24, .32, .13, new THREE.MeshStandardMaterial({ color: c, roughness: .9 }), dx, -.78, .05);
      const hd = new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 6, 12, Math.PI), m.dark);
      hd.position.set(dx, -.6, .05); armR.add(hd);
    }
  }
  const bagRoll = rnd.weighted([['tote', 22], ['backpack', 20], ['handbag', 16], ['none', 42]]);
  if (bagRoll === 'backpack') {
    box(THREE, hips, .32, .44, .17, new THREE.MeshStandardMaterial({ color: rnd.pick(SHIRTS), roughness: .9 }), 0, .34, -.2);
    box(THREE, hips, .24, .18, .05, m.dark, 0, .2, -.3);
  } else if (bagRoll === 'tote' || bagRoll === 'handbag') {
    const bm = new THREE.MeshStandardMaterial({ color: rnd.pick([0x8a5a3b, 0x1c1e22, 0xe8dfc8, 0xc94f4f, 0x2c3e50]), roughness: .85 });
    const tote = bagRoll === 'tote';
    box(THREE, armL, tote ? .3 : .26, tote ? .36 : .24, .11, bm, -.06, tote ? -.62 : -.7, .02);
    limb(THREE, armL, [-.06, tote ? -.44 : -.58, .02], [0, -.08, 0], .014, bm);
  }
  if (rnd.chance(.12)) cyl(THREE, armL, .04, .032, .13, m.white, 0, -.6, .08, 0, 0, 0, 12); // coffee cup
  const scale = child ? rnd(.62, .74) : rnd(.93, 1.06);
  g.scale.setScalar(scale);
  return {
    g, hips, armL, armR, legL, legR, head, umbrella, hold,
    kind: 'npc', female, child, style, phase: rnd(6.28), speed: child ? rnd(1.3, 2.1) : rnd(1.05, 1.85),
    dims: { hw: .3, hl: .3, h: 1.78 * scale },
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
// walk-cycle: swing free limbs, keep the holding arm still, sway umbrella
export function animateNPC(n, time, speedScale = 1) {
  const sw = Math.sin(time * 5.4 * n.speed * speedScale + n.phase);
  n.legL.rotation.x = sw * .62; n.legR.rotation.x = -sw * .62;
  n.armL.rotation.x = -sw * .5;
  if (!n.hold) n.armR.rotation.x = sw * .5;
  else if (n.hold === 'umbrella' && n.umbrella) n.umbrella.rotation.z = Math.sin(time * 1.7 + n.phase) * .05;
  n.hips.position.y = .96 + Math.abs(Math.cos(time * 5.4 * n.speed * speedScale + n.phase)) * .035;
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
// FACTORY — one shared seeded rng so a whole fleet/crowd is reproducible
// ============================================================================
export function createKLTraffic(THREE, { seed = 26 } = {}) {
  const rnd = makeRng(seed);
  return {
    makeCar: opts => makeCar(THREE, { rng: rnd, ...opts }),
    makeBus: opts => makeBus(THREE, { rng: rnd, ...opts }),
    makeLorry: opts => makeLorry(THREE, { rng: rnd, ...opts }),
    makeMotorcycle: opts => makeMotorcycle(THREE, { rng: rnd, ...opts }),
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
    animateNPC, lanePoint, filterLateral, filterLean, brakeTarget, scanAhead,
    approachSpeed, setBrakeLights, spinWheels, stepAside,
    CAR_MODELS, CAR_COLORS,
  };
}
export default createKLTraffic;
