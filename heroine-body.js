// heroine-body.js — ONE integrated parametric body (no overlay garment on a
// foreign rig). Skin, fitted cloth, hair and boots are all built from the same
// measured profile, so nothing can float or detach. Approved reference ratio:
// 168 cm, ~7.5 heads, slim waist, flat stomach, long legs, slender neck.
export const HEROINE_MEASUREMENTS = {
  height: 1.68, headHeight: 0.22, headsTall: 7.64,
  chin: 1.46, shoulder: 1.375, bust: 1.24, waist: 1.08, hip: 0.94,
  knee: 0.48, ankle: 0.06,
  shoulderHalfWidth: 0.17, bustHalfWidth: 0.124, waistHalfWidth: 0.090,
  waistHalfDepth: 0.056, hipHalfWidth: 0.138, thighRadius: 0.07,
};
function loftGeo(sections, seg = 64) {
  const verts = [], uvs = [], idx = [];
  sections.forEach((q, ri) => {
    const [y, hw, hd, cz = 0, gap = 0, cx = 0] = q;
    const a0 = gap, a1 = Math.PI * 2 - gap;
    for (let j = 0; j <= seg; j++) {
      const t = a0 + (a1 - a0) * j / seg, sn = Math.sin(t), cs = Math.cos(t), e = 0.97;
      verts.push(cx + hw * Math.sign(sn) * Math.pow(Math.abs(sn), e), y,
        cz + hd * Math.sign(cs) * Math.pow(Math.abs(cs), e));
      uvs.push(j / seg * 3, ri / Math.max(1, sections.length - 1) * 2);
    }
  });
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
let THREE;
export function createIntegratedHeroine(three, opts = {}) {
  THREE = three;
  const group = new THREE.Group(); group.name = 'integrated-heroine';
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xf3d8c6, roughness: 0.32,
    sheen: 1.0, sheenColor: new THREE.Color(0xffe0d0), clearcoat: 0.3, clearcoatRoughness: 0.5,
    emissive: 0x2e160d, emissiveIntensity: 0.38, envMapIntensity: 0.75 });
  const clothTex = opts.clothTexture ? opts.clothTexture.clone() : null;
  if (clothTex) { clothTex.repeat.set(0.34, 0.30); clothTex.needsUpdate = true; }
  const cloth = new THREE.MeshPhysicalMaterial({ map: clothTex,
    color: 0xffffff, roughness: 0.52, sheen: 0.28, sheenColor: new THREE.Color(0x4a3670),
    clearcoat: 0.28, clearcoatRoughness: 0.45, side: THREE.DoubleSide });
  const clothDark = new THREE.MeshPhysicalMaterial({ color: 0x171126, roughness: 0.5,
    sheen: 0.7, sheenColor: new THREE.Color(0x8a5cff), clearcoat: 0.3, side: THREE.DoubleSide });
  const violet = new THREE.MeshPhysicalMaterial({ color: 0x4a2380, roughness: 0.46,
    sheen: 0.9, sheenColor: new THREE.Color(0xb18cff), clearcoat: 0.35, side: THREE.DoubleSide });
  const hairMat = new THREE.MeshPhysicalMaterial({ color: 0x0c0916, roughness: 0.42,
    sheen: 0.55, sheenColor: new THREE.Color(0x3a2a5c), clearcoat: 0.25, clearcoatRoughness: 0.3 });
  const hairMat2 = new THREE.MeshPhysicalMaterial({ color: 0x1c1233, roughness: 0.44,
    sheen: 0.55, sheenColor: new THREE.Color(0x4a3670), clearcoat: 0.25 });
  const stocking = new THREE.MeshPhysicalMaterial({ color: 0x2a1c22, roughness: 0.42,
    sheen: 0.8, sheenColor: new THREE.Color(0x9a6a7a), clearcoat: 0.35 });
  const leather = new THREE.MeshPhysicalMaterial({ color: 0x100c16, roughness: 0.3,
    clearcoat: 0.75, sheen: 0.6, sheenColor: new THREE.Color(0x7a5cc9) });
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xd8ae4e, metalness: 0.88, roughness: 0.28 });
  const gemMat = new THREE.MeshPhysicalMaterial({ color: 0xb18cff, emissive: 0x6a2cff,
    emissiveIntensity: 1.5, flatShading: true });
  const bodysuitMat = new THREE.MeshPhysicalMaterial({ color: 0x173a44, roughness: 0.48,
    sheen: 0.7, sheenColor: new THREE.Color(0x2a6a7a), side: THREE.DoubleSide });
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x0a0714, roughness: 0.72 });
  const add = (parent, mesh, x = 0, y = 0, z = 0) => {
    mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh;
  };
  const ellipsoid = (parent, mat, sx, sy, sz, x, y, z) => {
    const m = add(parent, new THREE.Mesh(new THREE.SphereGeometry(1, 36, 26), mat), x, y, z);
    m.scale.set(sx, sy, sz); return m;
  };
  const loft = (parent, sections, mat, seg = 64) =>
    add(parent, new THREE.Mesh(loftGeo(sections, seg), mat));
  const tube = (parent, pts, r, mat, flat = 0.62) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const m = add(parent, new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r, 12, false), mat));
    return m; // round section; never scale coordinates
  };

  // ---- torso: ONE profile. Cloth = same profile + 5 mm, never a barrel. ----
  const torsoProfile = [
    [0.86, 0.112, 0.072, -0.005], [0.94, 0.136, 0.088, -0.008],
    [1.02, 0.108, 0.066, -0.004], [1.08, 0.082, 0.052, -0.002], // slim waist, flat stomach
    [1.14, 0.100, 0.060, 0.000], [1.185, 0.108, 0.064, 0.004],  // underbust curve in
    [1.235, 0.119, 0.079, 0.014],                                // bust apex, forward
    [1.285, 0.114, 0.068, 0.007], [1.33, 0.108, 0.060, 0.003],  // upper chest slopes back
    [1.375, 0.096, 0.054, 0.001], [1.41, 0.072, 0.047, 0],      // trapezius slope to neck
    [1.44, 0.052, 0.042, 0]];
  const bodyGroup = new THREE.Group(); group.add(bodyGroup);
  loft(bodyGroup, torsoProfile, skin);
  const clothGroup = new THREE.Group(); group.add(clothGroup);
  const clothProfile = torsoProfile.map(([y, hw, hd, cz]) => [y, hw + 0.005, hd + 0.005, cz]);
  loft(clothGroup, clothProfile, cloth); // pelvis -> neck fitted bodice, no skin patch
  for (const sd of [-1, 1]) { // natural bust: two soft forms proud of bodice, centre valley
    const bust = ellipsoid(clothGroup, cloth, 0.045, 0.050, 0.038, sd * 0.042, 1.246, 0.047);
    bust.rotation.set(0.18, sd * -0.22, sd * 0.10);
    // princess seam tracing over the bust curve (reference tailoring)
    tube(clothGroup, [[sd * 0.030, 1.375, 0.052], [sd * 0.052, 1.300, 0.072],
      [sd * 0.058, 1.238, 0.092], [sd * 0.048, 1.175, 0.068], [sd * 0.038, 1.095, 0.056]],
      0.0018, seamMat, 1);
  }
  // underbust shadow seam + centre front seam: chest curvature reads in light
  tube(clothGroup, [[-0.085, 1.185, 0.052], [-0.045, 1.172, 0.068], [0, 1.178, 0.070],
    [0.045, 1.172, 0.068], [0.085, 1.185, 0.052]], 0.0020, seamMat, 1);
  tube(clothGroup, [[0, 1.415, 0.046], [0, 1.330, 0.064], [0, 1.250, 0.078],
    [0, 1.170, 0.062], [0, 1.090, 0.056]], 0.0024, seamMat, 1);
  // shoulder slope is in the torso profile (trapezius sections)
  // mandarin collar attached to neck, sash attached to waist
  loft(clothGroup, [[1.395, 0.058, 0.050, 0], [1.435, 0.053, 0.045, 0], [1.462, 0.050, 0.042, 0]], clothDark, 44);
  const sash = add(clothGroup, new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.016, 14, 48), clothDark), 0, 1.08, -0.002);
  sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.66, 1);
  const buckle = add(clothGroup, new THREE.Mesh(new THREE.OctahedronGeometry(0.021), gemMat), 0, 1.08, 0.064);
  buckle.scale.set(0.8, 1.35, 0.55);
  for (let i = 0; i < 3; i++) { // frog buttons ON the bodice front surface
    const y = 1.345 - i * 0.082, z = [0.066, 0.082, 0.070][i];
    for (const sd of [-1, 1]) ellipsoid(clothGroup, gold, 0.013, 0.008, 0.006, sd * 0.027, y, z);
    const loop = add(clothGroup, new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0026, 8, 22), gold), 0, y, z + 0.004);
    loop.scale.set(1.5, 0.6, 0.6);
  }
  // long open-front coat: waist -> ankle, front slit widening, legs visible
  loft(clothGroup, [
    [0.16, 0.205, 0.132, -0.010, 0.98], [0.34, 0.178, 0.116, -0.008, 0.90],
    [0.56, 0.152, 0.100, -0.006, 0.80], [0.78, 0.143, 0.094, -0.005, 0.70],
    [0.96, 0.156, 0.101, -0.006, 0.60], [1.09, 0.116, 0.074, -0.002, 0.52]], cloth, 72);
  // violet inner lining strip following the slit edge
  for (const sd of [-1, 1]) tube(clothGroup, [
    [sd * 0.088, 1.07, 0.052], [sd * 0.118, 0.78, 0.058],
    [sd * 0.140, 0.48, 0.058], [sd * 0.170, 0.18, 0.050]], 0.010, violet, 0.5);
  // short front skirt panel over pelvis (reference), fitted to hip curve
  loft(clothGroup, [
    [0.74, 0.146, 0.094, -0.004, 0.30], [0.94, 0.158, 0.102, -0.006, 0.34],
    [1.08, 0.108, 0.068, -0.002, 0.40]], cloth, 64);
  // anatomy bodysuit = same profile, modest
  const bodysuit = new THREE.Group(); bodysuit.visible = false; group.add(bodysuit);
  loft(bodysuit, torsoProfile.map(([y, hw, hd, cz]) => [y, hw + 0.004, hd + 0.004, cz]), bodysuitMat);

  // ---- neck + head (small, 7.6 heads) ----
  const neckGroup = new THREE.Group(); neckGroup.position.set(0, 1.42, 0); group.add(neckGroup);
  loft(neckGroup, [[-0.05, 0.042, 0.040, 0], [0.03, 0.034, 0.032, 0], [0.09, 0.037, 0.035, 0.002]], skin, 36);
  ellipsoid(neckGroup, skin, 0.052, 0.030, 0.044, 0, -0.035, 0); // neck base blends into trapezius
  ellipsoid(neckGroup, skin, 0.034, 0.030, 0.034, 0, 0.075, 0.006); // throat under jaw, no gap
  const headGroup = new THREE.Group(); headGroup.position.set(0, 0.045, 0.004); neckGroup.add(headGroup);
  // ONE face loft: small pointed chin -> V jaw -> soft cheek -> temple -> crown
  loft(headGroup, [
    [-0.008, 0.014, 0.018, 0.020], [0.018, 0.032, 0.036, 0.014],
    [0.048, 0.048, 0.050, 0.008], [0.082, 0.060, 0.062, 0.002],
    [0.118, 0.066, 0.070, -0.002], [0.155, 0.064, 0.072, -0.007],
    [0.190, 0.052, 0.062, -0.012], [0.216, 0.028, 0.040, -0.016],
    [0.230, 0.006, 0.012, -0.018]], skin, 56);
  for (const sd of [-1, 1]) ellipsoid(headGroup, skin, 0.011, 0.022, 0.009, sd * 0.068, 0.100, -0.002); // ears
  // face features ON the face surface
  const eyeWhite = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, clearcoat: 0.8 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: 0x7a3cff, emissive: 0x3a1080, emissiveIntensity: 0.7, roughness: 0.15, clearcoat: 1 });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x140e1e });
  const eyes = [];
  for (const sd of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sd * 0.029, 0.112, 0.066); eye.rotation.y = sd * 0.18; headGroup.add(eye); eyes.push(eye);
    ellipsoid(eye, eyeWhite, 0.020, 0.0105, 0.007, 0, 0, 0);      // almond: wide, low
    ellipsoid(eye, irisMat, 0.0095, 0.0105, 0.005, 0, -0.0005, 0.004);
    ellipsoid(eye, darkMat, 0.0042, 0.0058, 0.003, 0, -0.0005, 0.008);
    ellipsoid(eye, eyeWhite, 0.0028, 0.0028, 0.002, 0.0035, 0.004, 0.010);
    // upper lash: almond arc + wing flick at outer corner; fine lower lash; eyelid crease
    tube(headGroup, [[sd * 0.011, 0.116, 0.070], [sd * 0.028, 0.126, 0.070],
      [sd * 0.046, 0.121, 0.062], [sd * 0.056, 0.126, 0.052]], 0.0028, darkMat, 1);
    tube(headGroup, [[sd * 0.016, 0.103, 0.068], [sd * 0.032, 0.100, 0.066],
      [sd * 0.046, 0.105, 0.058]], 0.0013, darkMat, 1);
    tube(headGroup, [[sd * 0.014, 0.133, 0.066], [sd * 0.030, 0.138, 0.064],
      [sd * 0.046, 0.132, 0.056]], 0.0012,
      new THREE.MeshStandardMaterial({ color: 0xb98a72, roughness: 0.7 }), 1);
    tube(headGroup, [[sd * 0.012, 0.148, 0.064], [sd * 0.032, 0.155, 0.062], [sd * 0.052, 0.148, 0.052]], 0.0026,
      new THREE.MeshStandardMaterial({ color: 0x2a1c30, roughness: 0.6 }), 1); // soft arched brow
    const blush = add(headGroup, new THREE.Mesh(new THREE.CircleGeometry(0.014, 20),
      new THREE.MeshBasicMaterial({ color: 0xf28aa8, transparent: true, opacity: 0.13, depthWrite: false })),
      sd * 0.046, 0.086, 0.058);
    blush.rotation.y = sd * 0.55; blush.scale.set(1, 0.62, 1);
    const drop = add(headGroup, new THREE.Mesh(new THREE.OctahedronGeometry(0.013), gemMat), sd * 0.072, 0.052, 0.000);
    drop.scale.set(0.7, 1.7, 0.7); // earring attached at ear
  }
  tube(headGroup, [[0, 0.112, 0.066], [0, 0.094, 0.072], [0, 0.082, 0.074]], 0.0035, skin, 1); // slim bridge
  ellipsoid(headGroup, skin, 0.006, 0.007, 0.007, 0, 0.078, 0.072); // small tip
  for (const sd of [-1, 1]) ellipsoid(headGroup, darkMat, 0.0016, 0.0012, 0.0012, sd * 0.004, 0.073, 0.072);
  const lips = ellipsoid(headGroup, new THREE.MeshPhysicalMaterial({ color: 0xc94f6a, roughness: 0.3, clearcoat: 0.7 }),
    0.0145, 0.0055, 0.0055, 0, 0.052, 0.060);

  // ---- hair: thick shell + back mass + side locks, all rooted on the head ----
  const hairGroup = new THREE.Group(); headGroup.add(hairGroup);
  ellipsoid(hairGroup, hairMat, 0.079, 0.100, 0.076, 0, 0.142, -0.046); // scalp shell set back: forehead shows
  const wispMat = new THREE.MeshPhysicalMaterial({ color: 0x241640, roughness: 0.38,
    sheen: 0.9, sheenColor: new THREE.Color(0x6a4ac9), transparent: true, opacity: 0.92 });
  // centre-part swept fringe: layered strands from parting to temples, no hard cap edge
  for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) {
    const f = i / 6;
    tube(hairGroup, [[sd * (0.003 + f * 0.008), 0.220 - f * 0.010, 0.034 - f * 0.008],
      [sd * (0.026 + f * 0.018), 0.206 - f * 0.014, 0.052 - f * 0.006],
      [sd * (0.054 + f * 0.014), 0.188 - f * 0.016, 0.048 - f * 0.008],
      [sd * (0.072 + f * 0.006), 0.162 - f * 0.018, 0.034 - f * 0.006]],
      0.0042 - f * 0.0014, i % 2 ? hairMat2 : hairMat, 1);
  }
  // fine wispy baby hairs along the hairline arc (uneven lengths, reference fineness)
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.0062, drop = 0.008 + ((i * 37) % 5) * 0.0028, top = 0.200 - Math.abs(i) * 0.0032;
    tube(hairGroup, [[x * 0.82, top + 0.018, 0.040], [x, top, 0.058],
      [x * 1.06, top - drop, 0.060]], 0.0016, wispMat, 1);
  }
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) // sideburn wisps before the ears
    tube(hairGroup, [[sd * 0.066, 0.150 - i * 0.008, 0.030], [sd * 0.070, 0.110 - i * 0.010, 0.034],
      [sd * 0.068, 0.072 - i * 0.012, 0.030]], 0.0026, wispMat, 1);
  for (const sd of [-1, 1]) {
    tube(hairGroup, [[sd * 0.046, 0.204, 0.034], [sd * 0.072, 0.172, 0.040], [sd * 0.078, 0.122, 0.034]], 0.010, hairMat, 1);
    // long side lock: temple -> chest -> waist, thick and attached
    tube(hairGroup, [[sd * 0.082, 0.150, 0.020], [sd * 0.108, 0.020, 0.030],
      [sd * 0.118, -0.18, 0.018], [sd * 0.112, -0.38, -0.005]], 0.023, hairMat, 0.58);
    tube(hairGroup, [[sd * 0.070, 0.160, -0.030], [sd * 0.112, -0.02, -0.045],
      [sd * 0.126, -0.28, -0.060], [sd * 0.118, -0.52, -0.070]], 0.030, hairMat2, 0.6);
  }
  // back hair mass: one thick tapered volume head -> below waist
  loft(hairGroup, [
    [-0.78, 0.055, 0.030, -0.115], [-0.58, 0.128, 0.052, -0.118],
    [-0.34, 0.152, 0.060, -0.112], [-0.10, 0.140, 0.062, -0.098],
    [0.10, 0.112, 0.070, -0.070], [0.20, 0.070, 0.058, -0.040]], hairMat, 48);
  for (let i = -2; i <= 2; i++) // violet highlight strands ON the back mass
    tube(hairGroup, [[i * 0.038, 0.16, -0.105], [i * 0.052, -0.16, -0.168],
      [i * 0.048, -0.48, -0.162], [i * 0.030, -0.74, -0.138]], 0.009, hairMat2, 0.55);
  // flower ornament rooted in hair (right side, reference)
  const ornament = new THREE.Group(); ornament.position.set(0.082, 0.185, 0.045); hairGroup.add(ornament);
  for (let f = 0; f < 5; f++) for (let pt = 0; pt < 5; pt++) {
    const petal = ellipsoid(ornament, violet, 0.013, 0.009, 0.006,
      Math.cos(f * 1.26) * 0.020 + Math.cos(pt * 1.26) * 0.011,
      Math.sin(f * 1.26) * 0.020 + Math.sin(pt * 1.26) * 0.011, 0.012);
    petal.rotation.z = pt * 1.26;
  }
  ellipsoid(ornament, gold, 0.008, 0.008, 0.008, 0, 0, 0.020);
  tube(ornament, [[0, -0.01, 0.005], [0.012, -0.09, 0.010], [0.006, -0.16, 0.012]], 0.0035, gold, 0.8);
  const tassel = add(ornament, new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.055, 12), violet), 0.006, -0.19, 0.012);
  tassel.rotation.x = Math.PI;

  // ---- arms: sleeve = arm profile + 6 mm, pivots at shoulder/elbow ----
  function buildArm(sd) {
    const shoulder = new THREE.Group(); shoulder.position.set(sd * 0.148, 1.366, 0.002); group.add(shoulder);
    const shoulderCap = ellipsoid(shoulder, cloth, 0.046, 0.050, 0.047, sd * 0.006, -0.012, 0);
    shoulderCap.rotation.z = sd * -0.38; // rounded deltoid following shoulder slope
    const upperSkin = loft(shoulder, [[0.01, 0.044, 0.046, 0], [-0.14, 0.040, 0.042, 0], [-0.29, 0.033, 0.035, 0]], skin, 36);
    ellipsoid(shoulder, cloth, 0.044, 0.046, 0.046, sd * 0.002, 0.002, 0); // deltoid ball: arm grows out of shoulder
    const upperSleeve = loft(shoulder, [[-0.01, 0.045, 0.047, 0], [-0.14, 0.040, 0.042, 0], [-0.30, 0.034, 0.036, 0]], cloth, 36);
    const elbow = new THREE.Group(); elbow.position.set(0, -0.30, 0); shoulder.add(elbow);
    const elbowCap = ellipsoid(elbow, cloth, 0.040, 0.040, 0.040, 0, 0, 0);
    const foreSkin = loft(elbow, [[0.01, 0.032, 0.034, 0], [-0.13, 0.029, 0.031, 0], [-0.26, 0.023, 0.025, 0]], skin, 32);
    const foreSleeve = loft(elbow, [[0.02, 0.037, 0.039, 0], [-0.13, 0.033, 0.035, 0], [-0.24, 0.029, 0.031, 0]], cloth, 32);
    const cuff = loft(elbow, [[-0.20, 0.034, 0.036, 0], [-0.27, 0.047, 0.049, 0]], clothDark, 32); // bell cuff
    ellipsoid(elbow, skin, 0.024, 0.028, 0.025, 0, -0.272, 0.003); // wrist bridge cuff->hand
    const hand = new THREE.Group(); hand.position.set(0, -0.285, 0.004); elbow.add(hand);
    ellipsoid(hand, skin, 0.022, 0.048, 0.014, 0, -0.034, 0.004);
    const nailMat = new THREE.MeshPhysicalMaterial({ color: 0xe8a8b8, roughness: 0.25, clearcoat: 0.8 });
    for (let f = 0; f < 4; f++) {
      const fx = -0.0145 + f * 0.0097, fl = [0.034, 0.042, 0.040, 0.030][f];
      ellipsoid(hand, skin, 0.0052, 0.0052, 0.0052, fx, -0.074, 0.008); // knuckle
      tube(hand, [[fx, -0.072, 0.008], [fx * 1.04, -0.072 - fl * 0.55, 0.011],
        [fx * 1.07, -0.072 - fl, 0.009]], 0.0044, skin, 1);
      ellipsoid(hand, nailMat, 0.0034, 0.0046, 0.0018, fx * 1.07, -0.070 - fl, 0.0135);
    }
    tube(hand, [[sd * 0.024, -0.035, 0.010], [sd * 0.034, -0.075, 0.016]], 0.006, skin, 0.8); // thumb
    return { shoulder, elbow, hand, sleeves: [upperSleeve, foreSleeve, cuff, shoulderCap, elbowCap] };
  }
  const armL = buildArm(-1), armR = buildArm(1);

  // ---- legs: stocking thigh/calf + boot built ON the shin/foot ----
  function buildLeg(sd) {
    const hip = new THREE.Group(); hip.position.set(sd * 0.076, 0.94, 0); group.add(hip);
    ellipsoid(hip, stocking, 0.072, 0.090, 0.080, 0, -0.015, -0.002); // hip ball inside pelvis, no seam
    loft(hip, [[0.02, 0.071, 0.078, -0.002], [-0.16, 0.064, 0.070, 0],
      [-0.32, 0.054, 0.058, 0.002], [-0.45, 0.045, 0.048, 0.004]], stocking, 40);
    const knee = new THREE.Group(); knee.position.set(0, -0.46, 0.004); hip.add(knee);
    ellipsoid(knee, stocking, 0.042, 0.040, 0.040, 0, 0, -0.002);
    loft(knee, [[0.01, 0.046, 0.049, 0], [-0.14, 0.048, 0.050, -0.004], // calf belly
      [-0.28, 0.036, 0.038, -0.002], [-0.40, 0.027, 0.029, 0]], stocking, 36);
    // boot shaft wrapped on shin, foot + heel under the ankle: cannot detach
    loft(knee, [[-0.16, 0.054, 0.056, -0.004], [-0.28, 0.045, 0.047, -0.002],
      [-0.40, 0.038, 0.040, 0], [-0.445, 0.036, 0.038, 0.004]], leather, 36);
    const cuff = add(knee, new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.006, 10, 32), violet), 0, -0.165, -0.004);
    cuff.rotation.x = Math.PI / 2; cuff.scale.set(1, 1.04, 1);
    ellipsoid(knee, leather, 0.037, 0.040, 0.039, 0, -0.425, 0.004); // ankle ball shaft->shoe
    const foot = new THREE.Group(); foot.position.set(0, -0.42, 0.004); knee.add(foot); // ankle y=0.06 world
    ellipsoid(foot, leather, 0.036, 0.030, 0.075, 0, -0.018, 0.045);       // shoe body over foot
    const toe = add(foot, new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 20), leather), 0, -0.032, 0.135);
    toe.rotation.x = Math.PI / 2; toe.scale.set(0.92, 1, 0.58);
    const sole = add(foot, new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.012, 0.20), leather), 0, -0.048, 0.055);
    const heel = add(foot, new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.052, 12), leather), 0, -0.034, -0.032);
    for (let i = 0; i < 3; i++) { // chains around shaft
      const chain = add(knee, new THREE.Mesh(new THREE.TorusGeometry(0.047 - i * 0.004, 0.003, 8, 30), gold),
        0, -0.24 - i * 0.055, -0.003);
      chain.rotation.x = Math.PI / 2;
    }
    const bootGem = add(knee, new THREE.Mesh(new THREE.OctahedronGeometry(0.016), gemMat), 0, -0.30, 0.046);
    bootGem.scale.set(0.7, 1.35, 0.5);
    return { hip, knee, foot };
  }
  const legL = buildLeg(-1), legR = buildLeg(1);

  hairGroup.traverse(m => { m.castShadow = false; });
  headGroup.traverse(m => { if (m !== headGroup) m.castShadow = false; });
  const sleeves = [...armL.sleeves, ...armR.sleeves];
  function setAnatomy(on) {
    clothGroup.visible = !on; bodysuit.visible = !!on;
    sleeves.forEach(s => s.visible = !on);
  }
  let _texSrc = opts.clothTexture || null;
  function setOutfitTexture(tex) { if (tex === _texSrc) return; _texSrc = tex;
    const t = tex ? tex.clone() : null;
    if (t) { t.repeat.set(0.34, 0.30); t.needsUpdate = true; } cloth.map = t; cloth.needsUpdate = true; }
  function setSkinColor(hex) { skin.color.setHex(hex); }
  function setHairColor(hex) {
    const c = new THREE.Color(hex);
    hairMat.color.copy(c).multiplyScalar(0.55);
    hairMat2.color.copy(c).multiplyScalar(0.85);
  }
  // pose: correct joint directions (knee heel-back only), no punch-through
  function update(o = {}) {
    const pose = o.pose || 'idle', t = o.elapsed || 0, ph = o.walkPhase || 0;
    const p = o.params || {};
    const hScale = (p.height || 1.02) / 1.02;
    group.scale.set(hScale * (0.92 + 0.08 * (p.weight || 0.84) / 0.84), hScale, hScale);
    setAnatomy(!!o.anatomy);
    const breathe = Math.sin(t * 1.8) * 0.008;
    bodyGroup.position.y = breathe; clothGroup.position.y = breathe; bodysuit.position.y = breathe;
    neckGroup.rotation.set(Math.sin(t * 0.9) * 0.02, Math.sin(t * 0.6) * 0.08, 0);
    hairGroup.rotation.x = Math.sin(t * 1.7) * 0.015 + (pose === 'walk' ? Math.sin(ph) * 0.02 : 0);
    const blink = (t % 3.7) < 0.16 ? Math.sin((t % 3.7) / 0.16 * Math.PI) : 0;
    eyes.forEach(e => e.scale.y = 1 - blink * 0.85);
    let lHip = 0, rHip = 0, lKnee = 0.03, rKnee = 0.03;
    let lSh = [Math.sin(t * 1.8) * 0.05, 0, -0.11], rSh = [-Math.sin(t * 1.8) * 0.05, 0, 0.11];
    let lEl = -0.22, rEl = -0.22;
    if (pose === 'walk') {
      const s = Math.sin(ph);
      lHip = -0.52 * s; rHip = 0.52 * s; // forward swing = negative x
      lKnee = 0.08 + Math.pow(Math.max(0, Math.cos(ph - 0.4)), 1.4) * 0.85;
      rKnee = 0.08 + Math.pow(Math.max(0, Math.cos(ph + Math.PI - 0.4)), 1.4) * 0.85;
      lSh = [0.42 * s, 0, -0.16]; rSh = [-0.42 * s, 0, 0.16]; lEl = rEl = -0.35;
    } else if (pose === 'cast' || pose === 'barrage') {
      lHip = -0.10; rHip = 0.14; lKnee = 0.14; rKnee = 0.22;
      lSh = [-0.85, 0, -0.45]; rSh = [-2.45, 0, 0.30]; lEl = -0.7; rEl = -0.3;
      neckGroup.rotation.x = -0.10;
    } else if (pose === 'fight' || pose === 'combo' || pose === 'fan') {
      const sw = Math.sin(t * (pose === 'fan' ? 5.2 : 4.2));
      lHip = -0.36; rHip = 0.34; lKnee = 0.42; rKnee = 0.55;
      lSh = [-0.85, 0, -0.55]; rSh = [-1.15 + sw * 0.55, 0, 0.40 - sw * 0.45];
      lEl = -0.9; rEl = -0.35;
    } else if (pose === 'air') {
      lHip = -0.45; rHip = 0.28; lKnee = 0.85; rKnee = 0.5;
      lSh = [-0.3, 0, -1.85]; rSh = [-0.5, 0, 2.3]; lEl = rEl = -0.35;
    } else if (pose === 'wave') { rSh = [0, 0, 2.75]; rEl = -0.3 + Math.sin(t * 7) * 0.4; }
    else if (pose === 'point') { rSh = [-1.5, 0, 0.12]; rEl = -0.05; }
    else if (pose === 'bow') {
      neckGroup.rotation.x = 0.35; bodyGroup.rotation.x = clothGroup.rotation.x = 0.22;
      lSh = [0.2, 0, -0.14]; rSh = [0.2, 0, 0.14];
    }
    if (pose !== 'bow') bodyGroup.rotation.x = clothGroup.rotation.x = 0;
    legL.hip.rotation.set(lHip, 0, 0.015); legR.hip.rotation.set(rHip, 0, -0.015);
    legL.knee.rotation.x = Math.max(0, Math.min(1.15, lKnee)); // heel back only
    legR.knee.rotation.x = Math.max(0, Math.min(1.15, rKnee));
    legL.foot.rotation.x = -(lHip + legL.knee.rotation.x) * 0.55;
    legR.foot.rotation.x = -(rHip + legR.knee.rotation.x) * 0.55;
    armL.shoulder.rotation.set(lSh[0], lSh[1], lSh[2]);
    armR.shoulder.rotation.set(rSh[0], rSh[1], rSh[2]);
    armL.elbow.rotation.x = lEl; armR.elbow.rotation.x = rEl;
  }
  update({});
  return { group, handR: armR.hand, handL: armL.hand, update, setAnatomy,
    setOutfitTexture, setSkinColor, setHairColor, measurements: HEROINE_MEASUREMENTS,
    parts: { armL, armR, legL, legR, headGroup, hairGroup, clothGroup } };
}
