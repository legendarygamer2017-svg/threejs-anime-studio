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
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xdfb894, roughness: 0.38,
    sheen: 1.0, sheenColor: new THREE.Color(0xffd9c9), clearcoat: 0.42, clearcoatRoughness: 0.42,
    emissive: 0x2a140c, emissiveIntensity: 0.10, envMapIntensity: 0.35 });
  const clothTex = opts.clothTexture ? opts.clothTexture.clone() : null;
  if (clothTex) { clothTex.repeat.set(0.34, 0.30); clothTex.needsUpdate = true; }
  const cloth = new THREE.MeshPhysicalMaterial({ map: clothTex,
    color: 0xffffff, roughness: 0.52, sheen: 0.28, sheenColor: new THREE.Color(0x4a3670),
    clearcoat: 0.28, clearcoatRoughness: 0.45, side: THREE.DoubleSide });
  const clothDark = new THREE.MeshPhysicalMaterial({ color: 0x0d0a14, roughness: 0.52,
    sheen: 0.35, sheenColor: new THREE.Color(0x5a3a8a), clearcoat: 0.3, side: THREE.DoubleSide });
  const violet = new THREE.MeshPhysicalMaterial({ color: 0x4a2380, roughness: 0.46,
    sheen: 0.9, sheenColor: new THREE.Color(0xb18cff), clearcoat: 0.35, side: THREE.DoubleSide });
  const hairMat = new THREE.MeshPhysicalMaterial({ color: 0x0c0916, roughness: 0.42,
    sheen: 0.55, sheenColor: new THREE.Color(0x3a2a5c), clearcoat: 0.25, clearcoatRoughness: 0.3 });
  const hairMat2 = new THREE.MeshPhysicalMaterial({ color: 0x1c1233, roughness: 0.44,
    sheen: 0.55, sheenColor: new THREE.Color(0x4a3670), clearcoat: 0.25 });
  // Fine-strand alpha texture for hair cards: hundreds of 1px strands with
  // gaps and uneven tapered tips, instead of solid tube locks.
  function makeHairStrandTexture() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, 256, 512);
    let seed = 1234567; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const palette = ['#05040a', '#080612', '#0d0a1c', '#141026', '#1c1433', '#2a1e4a', '#3a2a5c'];
    for (let i = 0; i < 520; i++) {
      const x = rnd() * 256, sway = (rnd() - 0.5) * 14, len = 512 * (0.72 + rnd() * 0.28);
      const grad = ctx.createLinearGradient(0, 0, 0, len);
      const col = palette[Math.floor(Math.pow(rnd(), 1.6) * palette.length)];
      grad.addColorStop(0, col); grad.addColorStop(0.78, col); grad.addColorStop(1, 'rgba(10,6,24,0)');
      ctx.strokeStyle = grad; ctx.globalAlpha = 0.55 + rnd() * 0.45;
      ctx.lineWidth = rnd() < 0.82 ? 1 : 1.8;
      ctx.beginPath(); ctx.moveTo(x, -4);
      ctx.quadraticCurveTo(x + sway * 0.4, len * 0.5, x + sway, len); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const hairStrandTex = makeHairStrandTexture();
  const hairCardMat = new THREE.MeshPhysicalMaterial({ map: hairStrandTex,
    color: 0x776c9e, roughness: 0.42, sheen: 0.9, sheenColor: new THREE.Color(0x6a4ac9),
    clearcoat: 0.22, side: THREE.DoubleSide, alphaTest: 0.14, transparent: false });
  const hairCardMat2 = hairCardMat.clone(); hairCardMat2.color.setHex(0x6f5fa3);
  const hairWispMat = new THREE.MeshPhysicalMaterial({ map: hairStrandTex,
    color: 0x7d6fb0, roughness: 0.38, sheen: 1.0, sheenColor: new THREE.Color(0x8a6ae0),
    side: THREE.DoubleSide, alphaTest: 0.05, transparent: true, opacity: 0.9, depthWrite: false });
  const stocking = new THREE.MeshPhysicalMaterial({ color: 0x1d1216, roughness: 0.34,
    sheen: 0.85, sheenColor: new THREE.Color(0xb98a92), clearcoat: 0.35 }); // sheer black tights (reference)
  const leather = new THREE.MeshPhysicalMaterial({ color: 0x07060a, roughness: 0.34,
    clearcoat: 0.5, sheen: 0.2, sheenColor: new THREE.Color(0x4a3670), envMapIntensity: 0.3 });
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
  // Hair card: a flat tapered ribbon following a curve, textured with fine
  // alpha strands. Width narrows to a point at the tip; `normalHint` sets the
  // ribbon's facing so layered cards read from front, side and back.
  let _cardSeed = 987654;
  const cardRnd = () => (_cardSeed = (_cardSeed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const hairCard = (parent, pts, width, mat, normalHint = [0, 0, 1], taper = 0.06) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const seg = 22, verts = [], uvs = [], idx = [];
    const hint = new THREE.Vector3(...normalHint).normalize();
    const uOff = cardRnd() * 3;
    for (let i = 0; i <= seg; i++) {
      const f = i / seg, p = curve.getPoint(f), tan = curve.getTangent(f).normalize();
      let side = new THREE.Vector3().crossVectors(tan, hint);
      if (side.lengthSq() < 0.001) side.set(1, 0, 0); else side.normalize();
      // width profile: full at root, gentle belly, pointed wispy tip
      const w = width * 0.5 * (1 - f * (1 - taper)) * (0.82 + 0.18 * Math.sin(Math.min(1, f * 3) * Math.PI * 0.5));
      verts.push(p.x - side.x * w, p.y - side.y * w, p.z - side.z * w,
                 p.x + side.x * w, p.y + side.y * w, p.z + side.z * w);
      uvs.push(uOff, 1 - f, uOff + 1, 1 - f);
    }
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = false; parent.add(m); return m;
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
  // Reference outfit: cropped embroidered top, exposed flat midriff.
  const clothProfile = torsoProfile.filter(([y]) => y >= 1.14)
    .map(([y, hw, hd, cz]) => [y, hw + 0.005, hd + 0.005, cz]);
  loft(clothGroup, clothProfile, cloth);
  // pointed centre hem of the crop top over the midriff
  const pointGeo = new THREE.BufferGeometry();
  pointGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.062, 1.165, 0.058, 0.062, 1.165, 0.058, 0.028, 1.095, 0.052,
    -0.062, 1.165, 0.058, 0.028, 1.095, 0.052, -0.028, 1.095, 0.052,
    -0.028, 1.095, 0.052, 0.028, 1.095, 0.052, 0, 1.045, 0.048], 3));
  pointGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0,1, 1,1, .7,.3, 0,1, .7,.3, .3,.3, .3,.3, .7,.3, .5,0], 2));
  pointGeo.computeVertexNormals();
  const pointHem = new THREE.Mesh(pointGeo, cloth); pointHem.castShadow = true; clothGroup.add(pointHem);
  tube(clothGroup, [[-0.062,1.165,0.060],[-0.028,1.095,0.054],[0,1.045,0.050],[0.028,1.095,0.054],[0.062,1.165,0.060]], 0.0022, gold, 1);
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
  const sash = add(clothGroup, new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.013, 14, 48), clothDark), 0, 1.035, -0.002);
  sash.rotation.x = Math.PI / 2; sash.scale.set(1, 0.66, 1);
  const buckle = add(clothGroup, new THREE.Mesh(new THREE.OctahedronGeometry(0.016), gemMat), 0, 1.035, 0.072);
  buckle.scale.set(0.8, 1.35, 0.55);
  for (let i = 0; i < 3; i++) { // frog buttons ON the bodice front surface
    const y = 1.345 - i * 0.082, z = [0.066, 0.082, 0.070][i];
    for (const sd of [-1, 1]) ellipsoid(clothGroup, gold, 0.013, 0.008, 0.006, sd * 0.027, y, z);
    const loop = add(clothGroup, new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0026, 8, 22), gold), 0, y, z + 0.004);
    loop.scale.set(1.5, 0.6, 0.6);
  }
  // long open-front coat: waist -> ankle, front slit widening, legs visible
  loft(clothGroup, [
    [0.07, 0.235, 0.148, -0.012, 1.02], [0.30, 0.195, 0.126, -0.009, 0.92],
    [0.56, 0.152, 0.100, -0.006, 0.80], [0.78, 0.143, 0.094, -0.005, 0.70],
    [0.96, 0.156, 0.101, -0.006, 0.60], [1.09, 0.116, 0.074, -0.002, 0.52]], cloth, 72);
  // violet inner lining strip following the slit edge
  const sheer = new THREE.MeshPhysicalMaterial({ color: 0x4a1e7a, roughness: 0.35,
    sheen: 1.0, sheenColor: new THREE.Color(0xb18cff), transparent: true, opacity: 0.42,
    side: THREE.DoubleSide, depthWrite: false });
  loft(clothGroup, [
    [0.14, 0.196, 0.126, -0.010, 0.86], [0.40, 0.170, 0.110, -0.008, 0.78],
    [0.70, 0.146, 0.096, -0.006, 0.68], [1.02, 0.150, 0.098, -0.006, 0.55]], sheer, 64);
  for (const sd of [-1, 1]) tube(clothGroup, [
    [sd * 0.088, 1.07, 0.052], [sd * 0.118, 0.78, 0.058],
    [sd * 0.140, 0.48, 0.058], [sd * 0.170, 0.18, 0.050]], 0.0035, gold, 1);
  // asymmetric wrap mini-skirt over pelvis (reference), fitted to hip curve
  loft(clothGroup, [
    [0.76, 0.148, 0.096, -0.004, 0.03], [0.90, 0.156, 0.102, -0.006, 0.03],
    [1.00, 0.132, 0.084, -0.004, 0.03], [1.06, 0.108, 0.068, -0.002, 0.03]], clothDark, 64);
  // diagonal wrap edge + gold hip chains + purple tassel
  tube(clothGroup, [[-0.105,1.045,0.055],[-0.03,0.93,0.092],[0.055,0.815,0.082],[0.105,0.775,0.045]], 0.003, gold, 1);
  tube(clothGroup, [[-0.115,1.02,0.045],[-0.02,0.965,0.088],[0.09,0.94,0.065]], 0.0022, gold, 1);
  tube(clothGroup, [[-0.11,0.985,0.055],[0.0,0.915,0.095],[0.105,0.885,0.055]], 0.0022, gold, 1);
  const hipGem = add(clothGroup, new THREE.Mesh(new THREE.OctahedronGeometry(0.014), gemMat), 0.098, 0.875, 0.062);
  hipGem.scale.set(0.7, 1.3, 0.5);
  tube(clothGroup, [[-0.115,0.99,0.05],[-0.125,0.86,0.055]], 0.0025, gold, 1);
  const hipTassel = add(clothGroup, new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.075, 12), violet), -0.125, 0.815, 0.055);
  hipTassel.rotation.x = Math.PI;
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
    [-0.010, 0.010, 0.015, 0.021], [0.010, 0.026, 0.032, 0.016],
    [0.038, 0.043, 0.047, 0.010], [0.072, 0.057, 0.060, 0.004],
    [0.108, 0.065, 0.069, -0.001], [0.145, 0.064, 0.071, -0.006],
    [0.182, 0.053, 0.062, -0.011], [0.212, 0.030, 0.041, -0.015],
    [0.228, 0.006, 0.012, -0.017]], skin, 56);
  for (const sd of [-1, 1]) {
    ellipsoid(headGroup, skin, 0.010, 0.021, 0.008, sd * 0.067, 0.098, -0.002); // ears
    // soft cheek mound + cheekbone, same skin so it reads as form not makeup
    const cheek = ellipsoid(headGroup, skin, 0.024, 0.018, 0.010, sd * 0.038, 0.082, 0.034);
    cheek.rotation.set(0.15, sd * 0.45, sd * -0.15);
  }
  ellipsoid(headGroup, skin, 0.016, 0.012, 0.012, 0, 0.002, 0.026); // small chin pad, pointed profile
  // face features ON the face surface
  const eyeWhite = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.16, clearcoat: 0.9 });
  const irisMat = new THREE.MeshPhysicalMaterial({ color: 0x8a4dff, emissive: 0x45149c, emissiveIntensity: 0.85, roughness: 0.12, clearcoat: 1 });
  const irisRing = new THREE.MeshBasicMaterial({ color: 0x2a0a52 });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x120b1c });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x9a6ac9, transparent: true, opacity: 0.20, depthWrite: false });
  const eyes = [];
  for (const sd of [-1, 1]) {
    // soft violet eyeshadow wash above the eye
    const shadow = add(headGroup, new THREE.Mesh(new THREE.CircleGeometry(0.024, 24), shadowMat),
      sd * 0.030, 0.124, 0.064);
    shadow.rotation.set(-0.18, sd * 0.28, sd * -0.12); shadow.scale.set(1.15, 0.62, 1);
    const eye = new THREE.Group(); eye.position.set(sd * 0.030, 0.110, 0.065); eye.rotation.y = sd * 0.16; headGroup.add(eye); eyes.push(eye);
    ellipsoid(eye, eyeWhite, 0.0215, 0.0120, 0.0075, 0, 0, 0);      // almond: wide, low
    ellipsoid(eye, irisRing, 0.0112, 0.0122, 0.005, 0, -0.0005, 0.0035);
    ellipsoid(eye, irisMat, 0.0098, 0.0112, 0.005, 0, -0.0005, 0.0045);
    ellipsoid(eye, darkMat, 0.0044, 0.0062, 0.003, 0, -0.0005, 0.0085);
    ellipsoid(eye, eyeWhite, 0.0032, 0.0032, 0.002, 0.004, 0.0045, 0.0105); // catchlight
    ellipsoid(eye, eyeWhite, 0.0016, 0.0016, 0.002, -0.004, -0.005, 0.010);
    ellipsoid(eye, new THREE.MeshBasicMaterial({ color: 0xe88aa0 }), 0.0026, 0.0032, 0.002, -sd * 0.019, -0.001, 0.004); // tear duct
    // upper lash line + wing, then individual fine lashes fanning out
    tube(headGroup, [[sd * 0.010, 0.114, 0.071], [sd * 0.028, 0.125, 0.071],
      [sd * 0.047, 0.120, 0.063], [sd * 0.058, 0.127, 0.052]], 0.0030, darkMat, 1);
    for (let li = 0; li < 7; li++) {
      const lf = li / 6, lx = sd * (0.014 + lf * 0.036), ly = 0.118 + Math.sin(lf * Math.PI) * 0.007 - lf * 0.002;
      tube(headGroup, [[lx, ly, 0.070 - lf * 0.010],
        [lx + sd * (0.001 + lf * 0.003), ly + 0.004 + lf * 0.003, 0.068 - lf * 0.011]],
        0.0007, darkMat, 1);
    }
    tube(headGroup, [[sd * 0.015, 0.101, 0.069], [sd * 0.032, 0.098, 0.067],
      [sd * 0.047, 0.103, 0.059]], 0.0012, darkMat, 1); // lower lash
    for (let li = 0; li < 5; li++) { // sparse lower lashes
      const lf = li / 4, lx = sd * (0.020 + lf * 0.024);
      tube(headGroup, [[lx, 0.100, 0.068 - lf * 0.007], [lx + sd * 0.001, 0.094, 0.066 - lf * 0.007]], 0.0007, darkMat, 1);
    }
    tube(headGroup, [[sd * 0.013, 0.132, 0.067], [sd * 0.030, 0.138, 0.065],
      [sd * 0.047, 0.131, 0.057]], 0.0011,
      new THREE.MeshStandardMaterial({ color: 0xc79a7e, roughness: 0.7 }), 1); // eyelid crease
    // brow: tapered strand card, soft arch, tail finer than head
    hairCard(headGroup, [[sd * 0.010, 0.146, 0.066], [sd * 0.028, 0.154, 0.064],
      [sd * 0.046, 0.152, 0.056], [sd * 0.058, 0.144, 0.046]],
      0.0075, hairCardMat2, [sd * 0.3, 0, 1], 0.18);
    const blush = add(headGroup, new THREE.Mesh(new THREE.CircleGeometry(0.016, 20),
      new THREE.MeshBasicMaterial({ color: 0xf28aa8, transparent: true, opacity: 0.10, depthWrite: false })),
      sd * 0.045, 0.082, 0.056);
    blush.rotation.set(0.1, sd * 0.55, sd * -0.2); blush.scale.set(1.15, 0.6, 1);
    const drop = add(headGroup, new THREE.Mesh(new THREE.OctahedronGeometry(0.012), gemMat), sd * 0.070, 0.050, 0.000);
    drop.scale.set(0.7, 1.7, 0.7); // earring attached at ear
  }
  // nose: slim bridge, small tip, nostril wings, shadow under tip
  tube(headGroup, [[0, 0.114, 0.065], [0, 0.096, 0.071], [0, 0.084, 0.073]], 0.0030, skin, 1);
  ellipsoid(headGroup, skin, 0.0055, 0.0065, 0.0065, 0, 0.079, 0.071);
  for (const sd of [-1, 1]) {
    ellipsoid(headGroup, skin, 0.0048, 0.0038, 0.0042, sd * 0.0062, 0.074, 0.068); // nostril wing
    ellipsoid(headGroup, darkMat, 0.0015, 0.0011, 0.0011, sd * 0.0038, 0.072, 0.071);
  }
  // lips: upper + fuller lower, centre line, gloss highlight
  const lipMat = new THREE.MeshPhysicalMaterial({ color: 0xd45a74, roughness: 0.24, clearcoat: 0.9, sheen: 0.6, sheenColor: new THREE.Color(0xffb0c0) });
  const upperLip = ellipsoid(headGroup, lipMat, 0.0135, 0.0042, 0.0050, 0, 0.055, 0.058);
  const lowerLip = ellipsoid(headGroup, lipMat, 0.0115, 0.0052, 0.0055, 0, 0.047, 0.059);
  tube(headGroup, [[-0.012, 0.0515, 0.062], [0, 0.0505, 0.064], [0.012, 0.0515, 0.062]], 0.0011,
    new THREE.MeshBasicMaterial({ color: 0x8a2f45 }), 1);
  ellipsoid(headGroup, new THREE.MeshBasicMaterial({ color: 0xffd9e2, transparent: true, opacity: 0.55 }),
    0.004, 0.0016, 0.0015, 0.002, 0.045, 0.064);

  // ---- hair: fine alpha-strand cards, layered; no tube locks ----
  // A slim dark core only stops see-through gaps; silhouette, edges and tips
  // are all strand cards (fringe / baby hairs / side locks / back layers).
  const hairGroup = new THREE.Group(); headGroup.add(hairGroup);
  ellipsoid(hairGroup, hairMat, 0.072, 0.094, 0.068, 0, 0.146, -0.050); // scalp core set back: forehead shows
  loft(hairGroup, [ // slim back core, narrower than the card layers around it
    [-0.72, 0.040, 0.022, -0.118], [-0.52, 0.098, 0.038, -0.118],
    [-0.30, 0.118, 0.044, -0.110], [-0.08, 0.108, 0.048, -0.094],
    [0.10, 0.086, 0.054, -0.068], [0.20, 0.056, 0.046, -0.040]], hairMat, 40);
  // centre-part swept fringe: many narrow strand cards, parting -> temples
  for (const sd of [-1, 1]) for (let i = 0; i < 16; i++) {
    const f = i / 15, j = (cardRnd() - 0.5) * 0.006;
    hairCard(hairGroup, [[sd * (0.002 + f * 0.010), 0.224 - f * 0.012, 0.030 - f * 0.010],
      [sd * (0.024 + f * 0.020) + j, 0.208 - f * 0.016, 0.052 - f * 0.008],
      [sd * (0.052 + f * 0.016), 0.190 - f * 0.018, 0.050 - f * 0.010],
      [sd * (0.070 + f * 0.008), 0.164 - f * 0.020 - cardRnd() * 0.014, 0.036 - f * 0.008]],
      0.011 - f * 0.003, i % 3 ? hairCardMat : hairCardMat2, [sd * 0.35, 0, 1], 0.10);
  }
  // crown sweep cards over the scalp core so the top reads as strands, not shell
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.0095;
    hairCard(hairGroup, [[x * 0.35, 0.228, 0.026], [x * 0.8, 0.238, -0.020],
      [x * 1.15, 0.205, -0.078], [x * 1.35, 0.120, -0.104]],
      0.017, i % 2 ? hairCardMat : hairCardMat2, [0, 0.4, -1], 0.35);
  }
  // fine wispy baby hairs along the hairline arc (uneven, near-invisible roots)
  for (let i = -22; i <= 22; i++) {
    const x = i * 0.0031, drop = 0.006 + cardRnd() * 0.016, top = 0.202 - Math.abs(i) * 0.0016;
    hairCard(hairGroup, [[x * 0.80, top + 0.020, 0.038], [x, top, 0.056],
      [x * 1.07, top - drop, 0.059]], 0.0042, hairWispMat, [0, 0, 1], 0.04);
  }
  for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) // sideburn wisps before the ears
    hairCard(hairGroup, [[sd * (0.062 + i * 0.0016), 0.154 - i * 0.005, 0.030],
      [sd * 0.069, 0.112 - i * 0.007, 0.035],
      [sd * 0.067, 0.078 - i * 0.009 - cardRnd() * 0.02, 0.030]],
      0.007, hairWispMat, [sd * 0.8, 0, 0.6], 0.05);
  // side locks: bundles of strand cards temple -> chest/waist, varied lengths
  for (const sd of [-1, 1]) for (let i = 0; i < 15; i++) {
    const f = i / 14, back = f > 0.55, len = back ? 0.50 + cardRnd() * 0.14 : 0.34 + cardRnd() * 0.16;
    const x0 = sd * (0.058 + f * 0.026), z0 = 0.038 - f * 0.082;
    hairCard(hairGroup, [[x0, 0.196 - f * 0.045, z0],
      [sd * (0.096 + f * 0.020), 0.030, z0 + 0.006],
      [sd * (0.106 + f * 0.018), -len * 0.55, z0 - 0.012],
      [sd * (0.100 + f * 0.016), -len, z0 - 0.026]],
      0.016 - Math.abs(f - 0.5) * 0.005, i % 3 ? hairCardMat : hairCardMat2,
      [sd * (0.45 + f * 0.5), 0, 1 - f * 0.9], 0.05);
  }
  // back hair: 3 layered rows of strand cards, uneven pointed tips to below waist
  for (let layer = 0; layer < 3; layer++) {
    const n = 17 - layer * 3, zBase = -0.098 - layer * 0.026, spread = 0.128 - layer * 0.016;
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0.5 : i / (n - 1), x = (f - 0.5) * 2 * spread;
      const len = 0.58 + cardRnd() * 0.24 - Math.abs(f - 0.5) * 0.16;
      hairCard(hairGroup, [[x * 0.55, 0.190 - Math.abs(f - 0.5) * 0.05, zBase + 0.030],
        [x * 0.92, 0.020, zBase - 0.018],
        [x, -len * 0.55, zBase - 0.030],
        [x * 0.88, -len, zBase - 0.020]],
        0.030 - layer * 0.004, (i + layer) % 3 ? hairCardMat : hairCardMat2,
        [(f - 0.5) * 0.9, 0, -1], 0.04);
    }
  }
  // flyaway wisps around silhouette for fineness
  for (let i = 0; i < 26; i++) {
    const sd = i % 2 ? 1 : -1, y0 = 0.16 - cardRnd() * 0.55;
    hairCard(hairGroup, [[sd * (0.10 + cardRnd() * 0.03), y0, -0.02 - cardRnd() * 0.09],
      [sd * (0.145 + cardRnd() * 0.035), y0 - 0.10, -0.03 - cardRnd() * 0.09],
      [sd * (0.150 + cardRnd() * 0.04), y0 - 0.22 - cardRnd() * 0.12, -0.04 - cardRnd() * 0.08]],
      0.006, hairWispMat, [sd, 0, 0.3], 0.03);
  }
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
    const shoulderCap = ellipsoid(shoulder, cloth, 0.036, 0.046, 0.040, sd * 0.002, -0.014, 0);
    shoulderCap.rotation.z = sd * -0.38; // rounded deltoid following shoulder slope
    const upperSkin = loft(shoulder, [[0.01, 0.044, 0.046, 0], [-0.14, 0.040, 0.042, 0], [-0.29, 0.033, 0.035, 0]], skin, 36);
    const upperSleeve = loft(shoulder, [[-0.01, 0.045, 0.047, 0], [-0.14, 0.040, 0.042, 0], [-0.30, 0.034, 0.036, 0]], cloth, 36);
    const elbow = new THREE.Group(); elbow.position.set(0, -0.30, 0); shoulder.add(elbow);
    const elbowCap = ellipsoid(elbow, cloth, 0.040, 0.040, 0.040, 0, 0, 0);
    const foreSkin = loft(elbow, [[0.01, 0.032, 0.034, 0], [-0.13, 0.029, 0.031, 0], [-0.26, 0.023, 0.025, 0]], skin, 32);
    const foreSleeve = loft(elbow, [[0.02, 0.037, 0.039, 0], [-0.13, 0.033, 0.035, 0], [-0.24, 0.029, 0.031, 0]], cloth, 32);
    const cuff = loft(elbow, [[-0.16, 0.036, 0.038, 0], [-0.24, 0.058, 0.060, 0], [-0.30, 0.078, 0.080, 0]], cloth, 36); // wide bell sleeve (reference)
    const cuffTrim = add(elbow, new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.0035, 8, 36), gold), 0, -0.30, 0);
    cuffTrim.rotation.x = Math.PI / 2;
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
    return { shoulder, elbow, hand, skinParts:[upperSkin,foreSkin,hand], sleeves: [upperSleeve, foreSleeve, cuff, cuffTrim, shoulderCap, elbowCap] };
  }
  const armL = buildArm(-1), armR = buildArm(1);

  // ---- legs: stocking thigh/calf + boot built ON the shin/foot ----
  function buildLeg(sd) {
    const hip = new THREE.Group(); hip.position.set(sd * 0.076, 0.94, 0); group.add(hip);
    ellipsoid(hip, stocking, 0.072, 0.090, 0.080, 0, -0.015, -0.002); // hip ball inside pelvis, no seam
    loft(hip, [[0.02, 0.071, 0.078, -0.002], [-0.16, 0.064, 0.070, 0],
      [-0.32, 0.052, 0.056, 0.002], [-0.41, 0.043, 0.046, 0.003],
      [-0.47, 0.039, 0.042, 0.003]], stocking, 40); // thigh narrows into the knee
    const knee = new THREE.Group(); knee.position.set(0, -0.46, 0.004); hip.add(knee);
    // No knee ball/circle: an elongated joint volume (taller than wide, hidden
    // inside thigh+calf) plus a flat natural kneecap on the front only.
    // No joint volume/oval: thigh and calf lofts overlap through the knee;
    // kneecap is only a 2mm front rise in the calf profile.
    loft(knee, [[0.03, 0.040, 0.043, 0], [-0.05, 0.042, 0.047, 0.001],
      [-0.14, 0.048, 0.050, -0.004], // calf belly below the knee
      [-0.28, 0.036, 0.038, -0.002], [-0.40, 0.027, 0.029, 0]], stocking, 36);
    // boot shaft wrapped on shin, foot + heel under the ankle: cannot detach
    loft(knee, [[-0.015, 0.052, 0.055, -0.002], [-0.14, 0.054, 0.056, -0.004],
      [-0.28, 0.045, 0.047, -0.002], [-0.40, 0.038, 0.040, 0],
      [-0.445, 0.036, 0.038, 0.004]], leather, 36); // knee-high boot (reference)
    const cuff = add(knee, new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.004, 10, 32), gold), 0, -0.02, -0.002);
    tube(knee, [[0,-0.03,0.052],[0.018,-0.16,0.052],[0,-0.30,0.045]], 0.0025, gold, 1); // gold dragon line
    const bootTassel = add(knee, new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.06, 12), violet), 0.045, -0.10, 0.03);
    bootTassel.rotation.x = Math.PI;
    cuff.rotation.x = Math.PI / 2; cuff.scale.set(1, 1.04, 1);
    ellipsoid(knee, leather, 0.037, 0.040, 0.039, 0, -0.425, 0.004); // ankle ball shaft->shoe
    const foot = new THREE.Group(); foot.position.set(0, -0.42, 0.004); knee.add(foot); // ankle y=0.06 world
    ellipsoid(foot, leather, 0.036, 0.030, 0.075, 0, -0.018, 0.045);       // shoe body over foot
    const toe = add(foot, new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 20), leather), 0, -0.032, 0.135);
    toe.rotation.x = Math.PI / 2; toe.scale.set(0.92, 1, 0.58);
    const sole = add(foot, new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.012, 0.20), leather), 0, -0.048, 0.055);
    const heel = add(foot, new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.010, 0.075, 12), leather), 0, -0.028, -0.034);
    for (let i = 0; i < 3; i++) { // chains around shaft
      const chain = add(knee, new THREE.Mesh(new THREE.TorusGeometry(0.047 - i * 0.004, 0.003, 8, 30), gold),
        0, -0.24 - i * 0.055, -0.003);
      chain.rotation.x = Math.PI / 2;
    }
    const bootGem = add(knee, new THREE.Mesh(new THREE.OctahedronGeometry(0.016), gemMat), 0, -0.30, 0.046);
    bootGem.scale.set(0.7, 1.35, 0.5);
    const legSkin=[];hip.traverse(m=>{if(m.isMesh&&m.material===stocking)legSkin.push(m);});
    return { hip, knee, foot, skinParts:legSkin };
  }
  const legL = buildLeg(-1), legR = buildLeg(1);

  hairGroup.traverse(m => { m.castShadow = false; });
  headGroup.traverse(m => { if (m !== headGroup) m.castShadow = false; });
  const sleeves = [...armL.sleeves, ...armR.sleeves];
  const skinParts=[];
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
    // strand texture is dark violet; tint toward chosen colour, keep strands readable
    hairCardMat.color.copy(c).lerp(new THREE.Color(0xffffff), 0.18);
    hairCardMat2.color.copy(c).lerp(new THREE.Color(0xffffff), 0.08);
    hairWispMat.color.copy(c).lerp(new THREE.Color(0xffffff), 0.12);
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
  function setHybridHead(on,keepHair=false){ headGroup.visible=true;
    for(const c of headGroup.children)c.visible=on?(keepHair&&c===hairGroup):true;
    if(on&&keepHair){hairGroup.scale.set(1.38,1.30,1.38);hairGroup.position.set(0,0.075,-0.010);ornament.scale.setScalar(0.55);}
    else{hairGroup.scale.set(1,1,1);hairGroup.position.set(0,0,0);ornament.scale.setScalar(1);} }
  function setHybridBody(on){
    for(const part of [...armL.skinParts,...armR.skinParts])
      part.visible=!on; // legs stay: sheer tights + knee boots (reference)
  }
  return { group, handR: armR.hand, handL: armL.hand, update, setAnatomy, setHybridHead, setHybridBody,
    setOutfitTexture, setSkinColor, setHairColor, measurements: HEROINE_MEASUREMENTS,
    parts: { armL, armR, legL, legR, headGroup, hairGroup, clothGroup } };
}
