// KL swarm lane 3/7 — monorail guideway + landmarks (own procedural code,
// own canvas textures, no external assets). Units are metres, Y up, every
// builder returns a THREE.Group whose origin sits on the ground at its
// centre. Monorail pieces run along local +Z (width across X), so
// `group.rotation.y = Math.atan2(tangent.x, tangent.z)` aligns them to a
// curve tangent. Petronas pair spreads along local X.
//
// Preferred use (shares materials/textures across every builder):
//   import { createLandmarks } from './kl-swarm-landmarks.js';
//   const L = createLandmarks(THREE);
//   scene.add(L.petronasPair());            // or position towers singly
//   const t1 = L.petronasTower(); t1.position.set(438, 0, -468);
//   const t2 = L.petronasTower(); t2.position.set(492, 0, -436);
//   scene.add(L.skybridgeBetween(t1.position, t2.position));
//   const kt = L.klTower(); kt.position.set(-410, 0, 133);
//   scene.add(L.monorailGuideway({ curve: monoCurve })); // piers+beams+ads
// Standalone wrappers (petronasTower(THREE, opts), klTower(THREE), …) also
// exist; each call builds fresh materials, so prefer the factory in a city.

export function createLandmarks(THREE, { seed = 7 } = {}) {
  let s = seed * 9301 + 49297;
  const rnd = (a = 1, b) => { s = (s * 9301 + 49297) % 233280; const r = s / 233280; return b === undefined ? r * a : a + r * (b - a); };
  const pick = arr => arr[Math.floor(rnd(arr.length)) % arr.length];

  // ---------- own canvas textures (null-safe outside a browser) ----------
  function canvasTex(w, h, draw, rx = 1, ry = 1) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  const speckle = (g, w, h, n, cols, aMax = .12, sz = 2.5) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = pick(cols); g.globalAlpha = rnd(aMax);
      g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1);
    }
    g.globalAlpha = 1;
  };

  // Weathered grey concrete: formwork joints, tie holes, vertical rain
  // streaks, splash-darkened foot, faint algae. The diagonal stain that
  // runs across guideway segment junctions is a separate decal texture.
  function concreteTexture(rx = 1, ry = 1, base = '#9aa0a3') {
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 5200, ['#6f7579', '#c3c8ca', '#7d8387', '#e2e5e6'], .16, 3);
      for (let i = 0; i < 46; i++) { // rain streaks running down
        const x = rnd(w), len = rnd(70, 420), wd = rnd(3, 15);
        const gr = g.createLinearGradient(0, 0, 0, len);
        gr.addColorStop(0, 'rgba(52,56,58,.34)'); gr.addColorStop(1, 'rgba(52,56,58,0)');
        g.fillStyle = gr; g.save(); g.translate(x, rnd(h * .35)); g.fillRect(-wd / 2, 0, wd, len); g.restore();
      }
      for (let i = 0; i < 14; i++) { // pale lime leach trails
        g.fillStyle = 'rgba(226,228,220,.20)';
        g.fillRect(rnd(w), rnd(h * .5), rnd(2, 6), rnd(60, 260));
      }
      g.strokeStyle = 'rgba(40,44,46,.4)'; g.lineWidth = 2; // formwork joints
      for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (let x = 0; x <= w; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      g.fillStyle = 'rgba(35,38,40,.55)'; // tie holes
      for (let y = 64; y < h; y += 128) for (let x = 64; x < w; x += 128) {
        g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
      }
      const foot = g.createLinearGradient(0, h * .78, 0, h); // road splash zone
      foot.addColorStop(0, 'rgba(38,40,38,0)'); foot.addColorStop(1, 'rgba(38,40,38,.5)');
      g.fillStyle = foot; g.fillRect(0, h * .78, w, h * .22);
      for (let i = 0; i < 18; i++) { // algae at the foot
        g.fillStyle = 'rgba(86,110,64,.28)';
        g.beginPath(); g.arc(rnd(w), h - rnd(46), rnd(8, 30), 0, 7); g.fill();
      }
    }, rx, ry);
  }
  // Transparent diagonal water-stain decal for a beam junction face.
  function diagonalStainTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const off = rnd(-30, 90), wd = rnd(4, 26);
        const gr = g.createLinearGradient(0, 0, w * .55, h);
        gr.addColorStop(0, 'rgba(45,48,47,.42)'); gr.addColorStop(1, 'rgba(45,48,47,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(off, 0); g.lineTo(off + wd, 0);
        g.lineTo(off + wd + w * .55, h); g.lineTo(off + w * .55, h);
        g.closePath(); g.fill();
      }
      g.fillStyle = 'rgba(30,32,31,.5)'; g.fillRect(0, 0, 7, h); // joint shadow
    });
  }
  // Petronas skin: stainless vertical fins over dark glass, floor bands.
  function stainlessFacadeTexture(rx = 18, ry = 6) {
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#33434e'; g.fillRect(0, 0, w, h); // glass behind fins
      const floors = 8, fh = h / floors;
      for (let f = 0; f < floors; f++) {
        const y = f * fh;
        const grad = g.createLinearGradient(0, y, w, y + fh);
        grad.addColorStop(0, '#5d7d8f'); grad.addColorStop(.5, '#2e414d'); grad.addColorStop(1, '#6d8fa3');
        g.fillStyle = grad; g.fillRect(0, y + 5, w, fh - 10);
        if (rnd() < .8) { g.fillStyle = 'rgba(255,214,150,.30)'; g.fillRect(rnd(w), y + 9, rnd(18, 60), fh - 18); }
        g.fillStyle = '#c9d4da'; g.fillRect(0, y, w, 5); // spandrel band
        g.fillStyle = 'rgba(20,28,34,.65)'; g.fillRect(0, y + fh - 4, w, 4);
      }
      for (let x = 0; x < w; x += 32) { // the fins themselves
        const grad = g.createLinearGradient(x, 0, x + 32, 0);
        grad.addColorStop(0, '#7e8b92'); grad.addColorStop(.38, '#eef3f6');
        grad.addColorStop(.62, '#aebac1'); grad.addColorStop(1, '#626e75');
        g.fillStyle = grad; g.fillRect(x + 3, 0, 15, h);
        g.fillStyle = 'rgba(18,26,32,.8)'; g.fillRect(x + 18, 0, 3, h);
      }
    }, rx, ry);
  }
  // WOLO: near-black tower skin, slit windows, sparse warm lit rooms.
  function darkTowerTexture(rx = 3, ry = 10) {
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#17191c'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 900, ['#23262b', '#0e1013'], .2, 3);
      for (let y = 14; y < h; y += 42) for (let x = 16; x < w; x += 42) {
        const lit = rnd() < .10;
        g.fillStyle = lit ? pick(['#ffd9a0', '#f7c873', '#ffe9c4']) : pick(['#2c343c', '#232a31', '#39434d']);
        g.fillRect(x, y, 24, 26);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y, 24, 3);
      }
      g.fillStyle = 'rgba(0,0,0,.5)';
      for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 4, h);
    }, rx, ry);
  }
  function signTexture(lines, bg, fg = '#ffffff', accent = '#f2b705') {
    return canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = accent; g.fillRect(0, h - 18, w, 18);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `800 ${lines.length > 1 ? 92 : 118}px Arial, sans-serif`;
      g.fillText(lines[0], w / 2, lines.length > 1 ? h * .38 : h * .46, w - 60);
      if (lines[1]) { g.font = '700 58px Arial, sans-serif'; g.globalAlpha = .92; g.fillText(lines[1], w / 2, h * .74, w - 80); }
    });
  }
  // Guideway parapet ad-wrap, own artwork.
  function adWrapTexture(text = 'KL MONORAIL', sub = 'Kuala Lumpur', c1 = '#6e1d5a', c2 = '#db2777') {
    return canvasTex(1024, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.globalAlpha = .22; g.fillStyle = '#ffffff'; // skyline silhouette
      let x = 0;
      while (x < w) { const bw = rnd(38, 90), bh = rnd(46, 150); g.fillRect(x, h - bh, bw, bh); x += bw + rnd(4, 18); }
      g.globalAlpha = 1;
      g.beginPath(); g.arc(w * .86, h * .3, 34, 0, 7); g.fillStyle = '#fde68a'; g.fill();
      g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = '900 104px Arial, sans-serif'; g.fillText(text, 44, h * .42, w - 220);
      g.font = '700 56px Arial, sans-serif'; g.globalAlpha = .94; g.fillText(sub, 48, h * .76, w - 200);
      speckle(g, w, h, 500, ['#3a3a3a'], .10, 2); // road grime over the wrap
    });
  }
  // Jalur Gemilang, drawn properly: 14 stripes, blue canton over the top
  // eight, yellow crescent + 14-point federal star.
  function flagTexture() {
    return canvasTex(512, 256, (g, w, h) => {
      const sh = h / 14;
      for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#cc0001'; g.fillRect(0, i * sh, w, sh + 1); }
      g.fillStyle = '#010066'; g.fillRect(0, 0, w / 2, sh * 8);
      const cy = sh * 4;
      g.fillStyle = '#fc0';
      g.beginPath(); g.arc(w * .155, cy, sh * 2.55, 0, 7); g.fill();
      g.fillStyle = '#010066';
      g.beginPath(); g.arc(w * .195, cy, sh * 2.3, 0, 7); g.fill();
      const cx = w * .365, R = sh * 2.5, r = R * .46; // 14-point star
      g.fillStyle = '#fc0'; g.beginPath();
      for (let i = 0; i < 28; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 14, rad = i % 2 ? r : R;
        const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath(); g.fill();
      const shade = g.createLinearGradient(0, 0, w, 0); // cloth shading
      shade.addColorStop(0, 'rgba(0,0,0,.14)'); shade.addColorStop(.3, 'rgba(255,255,255,.10)');
      shade.addColorStop(.62, 'rgba(0,0,0,.12)'); shade.addColorStop(1, 'rgba(255,255,255,.06)');
      g.fillStyle = shade; g.fillRect(0, 0, w, h);
    });
  }
  // Red vertical street banner, gold trim, hibiscus motif, vertical text.
  function bannerTexture(text = 'KUALA LUMPUR', bg = '#b91c1c') {
    return canvasTex(256, 1024, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#7f1d1d'); grad.addColorStop(.5, bg); grad.addColorStop(1, '#7f1d1d');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f2b705'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
      // hibiscus: five petals + stamen
      g.save(); g.translate(w / 2, 150);
      for (let i = 0; i < 5; i++) {
        g.rotate(Math.PI * 2 / 5);
        g.fillStyle = '#fda4af';
        g.beginPath(); g.ellipse(0, -44, 30, 52, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(190,24,60,.55)';
        g.beginPath(); g.ellipse(0, -30, 15, 30, 0, 0, 7); g.fill();
      }
      g.strokeStyle = '#fde68a'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(34, 44, 58, 86); g.stroke();
      g.fillStyle = '#fde68a';
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(58 + rnd(-9, 9), 86 + rnd(-9, 9), 6, 0, 7); g.fill(); }
      g.restore();
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(w / 2, h * .60); g.rotate(Math.PI / 2);
      g.font = '900 92px Arial, sans-serif';
      g.fillText(text, 0, 0, h * .62);
      g.restore();
      g.fillStyle = '#f2b705'; g.font = '800 44px Arial, sans-serif';
      g.fillText('KL', w / 2, h - 78);
    });
  }
  function featherTexture(text = 'VISIT KL', c1 = '#1d6fb8', c2 = '#0ea5e9') {
    return canvasTex(256, 1024, (g, w, h) => {
      const grad = g.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.globalAlpha = .25; g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 1.1, h * .55, 0, h * .18); g.lineTo(0, h); g.fill();
      g.globalAlpha = 1;
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(w * .44, h * .52); g.rotate(Math.PI / 2);
      g.font = '900 96px Arial, sans-serif'; g.fillText(text, 0, 0, h * .8);
      g.restore();
    });
  }
  function trainSideTexture() {
    return canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#eef0f1'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2e9e6b'; g.fillRect(0, h * .62, w, h * .20);
      g.fillStyle = '#6e1d5a'; g.fillRect(0, h * .82, w, h * .07);
      g.fillStyle = '#16232e'; g.fillRect(0, h * .16, w, h * .34); // window band
      g.fillStyle = 'rgba(160,205,230,.5)';
      for (let x = 18; x < w; x += 92) g.fillRect(x, h * .19, 62, h * .28);
      g.strokeStyle = 'rgba(30,40,48,.75)'; g.lineWidth = 5; // doors
      for (const x of [w * .30, w * .68]) { g.strokeRect(x, h * .14, 96, h * .74); g.beginPath(); g.moveTo(x + 48, h * .14); g.lineTo(x + 48, h * .88); g.stroke(); }
      g.fillStyle = '#334155'; g.font = '800 40px Arial, sans-serif'; g.textAlign = 'left';
      g.fillText('KL MONORAIL', 26, h * .955);
    });
  }

  // ---------- shared materials ----------
  const M = {
    concrete: new THREE.MeshStandardMaterial({ map: concreteTexture(1, 1), roughness: .94 }),
    concreteBeam: new THREE.MeshStandardMaterial({ map: concreteTexture(6, 1, '#969ca0'), roughness: .94 }),
    concreteDark: new THREE.MeshStandardMaterial({ color: 0x6b7176, roughness: .97 }),
    stain: new THREE.MeshStandardMaterial({ map: diagonalStainTexture(), transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc7d2d9, roughness: .32, metalness: .82 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x4b565e, roughness: .45, metalness: .7 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x39586b, roughness: .16, metalness: .55 }),
    roofGreen: new THREE.MeshStandardMaterial({ color: 0x1f6f5c, roughness: .55, metalness: .35, side: THREE.DoubleSide }),
    cream: new THREE.MeshStandardMaterial({ color: 0xd9d0bf, roughness: .85 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: .7 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: .9 }),
    beacon: new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xaa0000, emissiveIntensity: .9 }),
  };
  const petronasSkin = h => new THREE.MeshStandardMaterial({
    map: stainlessFacadeTexture(20, Math.max(2, Math.round(h / 26))),
    roughness: .3, metalness: .72,
  });

  // ---------- small helpers ----------
  function box(parent, w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function cyl(parent, rTop, rBot, h, mat, x = 0, y = 0, z = 0, seg = 20) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  // Beam/box spanning two points (skybridge legs, trusses, struts).
  function strut(parent, a, b, thick, mat) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.BoxGeometry(thick, len, thick), mat);
    m.position.copy(a).addScaledVector(dir, .5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true; parent.add(m); return m;
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ================= Petronas =================
  // Tapered, stepped stainless shaft (real height 452 m incl. pinnacle),
  // 3D fin ribs over a fin/glass skin, ring cornices at every setback,
  // faceted crown cone + needle spire. Recognisable from silhouette alone.
  function petronasTower({ height = 452, baseRadius = 23 } = {}) {
    const g = new THREE.Group(); g.name = 'petronas-tower';
    const k = height / 452, r0 = baseRadius;
    // [radius, topY] profile — steps are the visible setbacks.
    const prof = [
      [1.00, 0], [.965, 62], [.915, 122], [.855, 168],
      [.795, 176], [.725, 232], [.645, 280],
      [.565, 288], [.475, 332], [.385, 366],
    ].map(([r, y]) => [r * r0, y * k]);
    const finMats = [];
    for (let i = 0; i < prof.length - 1; i++) {
      const [rB, yB] = prof[i], [rT, yT] = prof[i + 1], h = yT - yB;
      if (h < 1) { // setback ledge ring
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rB * .99, .8 * k + .25, 8, 40), M.steel);
        ring.rotation.x = Math.PI / 2; ring.position.y = yB; ring.castShadow = true; g.add(ring);
        cyl(g, rT, rB, 2.2 * k, M.steel, 0, yB + 1.1 * k, 0, 40);
        continue;
      }
      const seg = cyl(g, rT, rB, h, petronasSkin(h), 0, yB + h / 2, 0, 40);
      seg.name = 'petronas-shaft';
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rT * 1.005, .42 * k + .16, 8, 44), M.steel);
      ring.rotation.x = Math.PI / 2; ring.position.y = yT; g.add(ring);
      // collect fin instances: 36 ribs following this tier's taper
      const tilt = Math.atan2(rB - rT, h), rMid = (rB + rT) / 2 + .22;
      for (let f = 0; f < 36; f++) {
        const a = f / 36 * Math.PI * 2;
        finMats.push({ a, tilt, x: Math.sin(a) * rMid, y: yB + h / 2, z: Math.cos(a) * rMid, h });
      }
    }
    const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, 1, .62), M.steel, finMats.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), qx = new THREE.Quaternion();
    const AXIS_Y = V3(0, 1, 0), AXIS_X = V3(1, 0, 0);
    finMats.forEach((f, i) => {
      qy.setFromAxisAngle(AXIS_Y, f.a); qx.setFromAxisAngle(AXIS_X, f.tilt);
      q.copy(qy).multiply(qx);
      m4.compose(V3(f.x, f.y, f.z), q, V3(1, f.h, 1));
      fins.setMatrixAt(i, m4);
    });
    fins.castShadow = true; fins.name = 'petronas-fins'; g.add(fins);
    // crown: faceted cone, collar, needle pinnacle, beacon
    const crownY = 366 * k;
    cyl(g, r0 * .20, r0 * .385, 30 * k, petronasSkin(30 * k), 0, crownY + 15 * k, 0, 24);
    cyl(g, r0 * .21, r0 * .23, 3.4 * k, M.steel, 0, crownY + 31.5 * k, 0, 24);
    cyl(g, .12, r0 * .13, 56 * k, M.steel, 0, crownY + 33 * k + 28 * k, 0, 12);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), M.beacon);
    tip.position.y = height - .4; g.add(tip);
    // flared podium skirt + entrance canopy
    cyl(g, r0 * 1.02, r0 * 1.34, 9 * k + 2, M.cream, 0, (9 * k + 2) / 2, 0, 40);
    const canopy = box(g, r0 * 1.1, .7, 7, M.steelDark, 0, 6.4, r0 * 1.28);
    canopy.rotation.x = .1;
    g.userData.height = height; g.userData.bridgeY = 170 * k;
    return g;
  }
  // Double-deck skybridge between two tower positions (world-ish points at
  // ground level), with the signature inverted-V legs meeting below centre.
  function skybridgeBetween(a, b, { y = 170 } = {}) {
    const g = new THREE.Group(); g.name = 'petronas-skybridge';
    const mid = V3((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    g.position.copy(mid);
    g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
    const skin = new THREE.MeshStandardMaterial({ map: stainlessFacadeTexture(10, 1), roughness: .3, metalness: .7 });
    box(g, len, 4.6, 5.6, skin, 0, y, 0);                 // lower deck
    box(g, len, 3.4, 4.6, skin, 0, y + 4.2, 0);           // upper deck
    box(g, len + 1.5, .8, 6.4, M.steel, 0, y - 2.7, 0);   // deck slab
    box(g, len + 1, .6, 5.4, M.steel, 0, y + 6.2, 0);     // roof slab
    const foot = V3(0, y - 52, 0);                        // inverted-V apex
    strut(g, V3(-len * .30, y - 2.6, 0), foot, 1.5, M.steel);
    strut(g, V3(len * .30, y - 2.6, 0), foot, 1.5, M.steel);
    strut(g, V3(-len * .30, y - 2.6, 1.9), V3(0, y - 52, 1.9), .8, M.steel);
    strut(g, V3(len * .30, y - 2.6, -1.9), V3(0, y - 52, -1.9), .8, M.steel);
    cyl(g, 1.1, 1.5, 7, M.steel, 0, y - 55, 0, 12);
    return g;
  }
  function petronasPair({ spacing = 63, height = 452 } = {}) {
    const g = new THREE.Group(); g.name = 'petronas-pair';
    const a = petronasTower({ height }); a.position.x = -spacing / 2;
    const b = petronasTower({ height }); b.position.x = spacing / 2;
    g.add(a, b, skybridgeBetween(a.position, b.position, { y: 170 * height / 452 }));
    return g;
  }

  // ================= KL Tower =================
  // Fluted concrete shaft, buttressed flare, bulbous pod with glass
  // observation band + ring decks, tapered antenna mast. 421 m real.
  function klTower({ height = 421 } = {}) {
    const g = new THREE.Group(); g.name = 'kl-tower';
    const k = height / 421;
    const shaftTex = canvasTex(512, 512, (gg, w, h) => {
      gg.fillStyle = '#cfc6b4'; gg.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { // vertical flutes
        const gr = gg.createLinearGradient(x, 0, x + 32, 0);
        gr.addColorStop(0, 'rgba(90,80,64,.55)'); gr.addColorStop(.5, 'rgba(255,252,244,.5)');
        gr.addColorStop(1, 'rgba(90,80,64,.55)');
        gg.fillStyle = gr; gg.fillRect(x, 0, 32, h);
      }
      speckle(gg, w, h, 1600, ['#8a7f6a', '#efe9da'], .12, 3);
      gg.fillStyle = 'rgba(70,62,50,.35)';
      for (let y = 0; y < h; y += 64) gg.fillRect(0, y, w, 2);
    }, 6, 8);
    const shaftM = new THREE.MeshStandardMaterial({ map: shaftTex, roughness: .85 });
    cyl(g, 6.4 * k + 1, 12.5 * k + 2, 252 * k, shaftM, 0, 126 * k, 0, 28);
    cyl(g, 13 * k + 2, 19 * k + 3, 26 * k, shaftM, 0, 13 * k, 0, 28); // base flare
    for (let i = 0; i < 8; i++) { // buttress fins around the flare
      const a = i / 8 * Math.PI * 2;
      const fin = box(g, 1.4, 40 * k, 9 * k, shaftM, Math.sin(a) * 13.5 * k, 23.5 * k, Math.cos(a) * 13.5 * k, a);
      fin.rotation.x = 0; fin.rotateX(-.30);
    }
    // pod: lathe profile — narrow neck, wide bulb, domed roof
    const podPts = [
      [6.5, 248], [10, 256], [16.5, 263], [20.5, 270], [21.5, 278],
      [20, 287], [16, 294], [10.5, 300], [5.5, 304],
    ].map(([r, y]) => new THREE.Vector2(r * k + .6, y * k));
    const pod = new THREE.Mesh(new THREE.LatheGeometry(podPts, 36),
      new THREE.MeshStandardMaterial({ map: stainlessFacadeTexture(16, 2), roughness: .34, metalness: .65 }));
    pod.castShadow = true; pod.name = 'kl-tower-pod'; g.add(pod);
    const band = cyl(g, 21.7 * k + .6, 21.7 * k + .6, 7.5 * k, M.glass, 0, 276 * k, 0, 36);
    band.name = 'kl-tower-observation-band';
    for (const [r, y, t] of [[20.8, 262, 1.3], [19.2, 290, 1.1], [12.5, 299, .9]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * k + .6, t, 8, 44), M.steel);
      ring.rotation.x = Math.PI / 2; ring.position.y = y * k; g.add(ring);
    }
    cyl(g, .35, 2.6 * k + .5, 116 * k, M.steel, 0, 304 * k + 58 * k, 0, 12); // mast
    for (const [y, wdt] of [[330, 9], [356, 7], [382, 5]]) // antenna cross-arms
      box(g, wdt * k, .45, .45, M.steelDark, 0, y * k, 0, rnd(Math.PI));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.6, 10, 8), M.beacon);
    tip.position.y = height - .4; g.add(tip);
    g.userData.height = height;
    return g;
  }

  // ================= WOLO tower =================
  // Dark Bukit Bintang slab: near-black skin, recessed centre slot, gold
  // crown band + WOLO sign, lit entrance podium. Height ~110 m default.
  function woloTower({ height = 110, width = 34, depth = 26 } = {}) {
    const g = new THREE.Group(); g.name = 'wolo-tower';
    const skin = new THREE.MeshStandardMaterial({ map: darkTowerTexture(2, Math.max(2, Math.round(height / 38))), roughness: .6, metalness: .3 });
    const skinSide = new THREE.MeshStandardMaterial({ map: darkTowerTexture(2, Math.max(2, Math.round(height / 38))), roughness: .6, metalness: .3 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth),
      [skinSide, skinSide, M.black, M.black, skin, skin]);
    tower.position.y = height / 2 + 7; tower.castShadow = true; tower.receiveShadow = true;
    tower.name = 'wolo-slab'; g.add(tower);
    box(g, 5.5, height, 1.2, M.black, 0, height / 2 + 7, depth / 2 + .3);      // recessed slot (front)
    box(g, .8, height, .8, M.yellow, -3.4, height / 2 + 7, depth / 2 + .5);   // gold slot edges
    box(g, .8, height, .8, M.yellow, 3.4, height / 2 + 7, depth / 2 + .5);
    box(g, width + 1.6, 3.2, depth + 1.6, M.yellow, 0, height + 8.2, 0);      // gold crown band
    box(g, width * .55, 5, depth * .6, M.black, 0, height + 12, 0);           // roof plant
    const signM = new THREE.MeshStandardMaterial({ map: signTexture(['WOLO'], '#101214', '#f5c542', '#f5c542'), roughness: .5 });
    const sign = box(g, 17, 4.6, .5, signM, 0, height + 3.4, depth / 2 + .4);
    sign.name = 'wolo-sign';
    const sign2 = box(g, 17, 4.6, .5, signM, 0, height + 3.4, -depth / 2 - .4);
    sign2.rotation.y = Math.PI;
    // podium: dark base, glowing lobby glass, canopy
    box(g, width + 7, 7, depth + 7, M.black, 0, 3.5, 0);
    const lobbyM = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xcf8a3a, emissiveIntensity: .55, roughness: .3 });
    box(g, width * .8, 4.6, .4, lobbyM, 0, 2.8, (depth + 7) / 2 + .1);
    box(g, width * .62, .5, 5.5, M.steelDark, 0, 6.1, (depth + 7) / 2 + 2.4);
    g.userData.height = height + 14.5;
    return g;
  }

  // ================= Monorail =================
  // Heavy grey concrete throughout: thick pier + hammerhead crossbeam,
  // twin straddle beams, parapet with ad-wrap, diagonal junction staining.
  const BEAM = { depth: 1.55, width: .88, gauge: 1.95 }; // beam centres ±gauge
  function monorailPier({ soffit = 7, median = true } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-pier';
    const crossH = 1.5, colH = Math.max(2.5, soffit - crossH);
    box(g, 3.4, .8, 3.4, M.concreteDark, 0, .4, 0);                       // footing plinth
    const col = box(g, 1.75, colH, 1.75, M.concrete, 0, .8 + colH / 2, 0); // thick column
    col.name = 'pier-column';
    box(g, 2.15, .7, 2.15, M.concrete, 0, .8 + colH - .35, 0);            // capital flare
    const cross = box(g, 6.4, crossH, 1.9, M.concrete, 0, soffit - crossH / 2, 0); // hammerhead
    cross.name = 'pier-crossbeam';
    for (const sx of [-1, 1]) { // chamfered crossbeam ends + bearing plinths
      const wedge = box(g, 1.1, crossH * .92, 1.86, M.concrete, sx * 3.35, soffit - crossH / 2 - .18, 0);
      wedge.rotation.z = sx * .5;
      box(g, 1.3, .42, 1.5, M.concreteDark, sx * BEAM.gauge, soffit + .21, 0);
    }
    // diagonal stain decal running down the column face from the junction
    const stain = new THREE.Mesh(new THREE.PlaneGeometry(1.74, Math.min(4.6, colH)), M.stain);
    stain.position.set(0, soffit - crossH - Math.min(4.6, colH) / 2 + .1, .885);
    g.add(stain);
    const stain2 = stain.clone(); stain2.rotation.y = Math.PI; stain2.position.z = -.885; g.add(stain2);
    if (median) { // kerbed road-median the pier stands in
      box(g, 3.1, .34, 13, M.concreteDark, 0, .17, 0);
      box(g, 2.7, .4, 12.6, M.concrete, 0, .2, 0);
      box(g, .28, .42, 12.6, M.yellow, -1.42, .21, 0);
      box(g, .28, .42, 12.6, M.yellow, 1.42, .21, 0);
    }
    g.userData.soffit = soffit;
    return g;
  }
  // One guideway span (default 22.5 m pier spacing). Origin at ground under
  // span centre; beams sit with soffit at `soffit`, top at soffit+depth.
  function monorailSegment({
    length = 22.5, soffit = 7, ad = true, adText, adSub, adColors,
    parapet = true, stain = true,
  } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-segment';
    const topY = soffit + BEAM.depth;
    for (const sx of [-1, 1]) {
      const beam = box(g, BEAM.width, BEAM.depth, length, M.concreteBeam, sx * BEAM.gauge, soffit + BEAM.depth / 2, 0);
      beam.name = 'guideway-beam';
      box(g, BEAM.width * .72, .1, length, M.concreteDark, sx * BEAM.gauge, topY + .05, 0); // running surface
      box(g, .09, .34, length, M.steelDark, sx * (BEAM.gauge + BEAM.width / 2 + .03), soffit + .62, 0); // guide strip
      box(g, .16, BEAM.depth * .96, .16, M.black, sx * BEAM.gauge, soffit + BEAM.depth / 2, length / 2 - .08); // expansion joint
      if (stain) { // diagonal water staining across the junction, outer face
        const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, BEAM.depth), M.stain);
        d.position.set(sx * (BEAM.gauge + BEAM.width / 2 + .012), soffit + BEAM.depth / 2, length / 2 - 1.7);
        d.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        d.name = 'junction-stain'; g.add(d);
      }
    }
    // central emergency walkway + cross ties between the beams
    box(g, BEAM.gauge * 2 - BEAM.width, .16, length, M.concreteDark, 0, soffit + .55, 0);
    const ties = Math.max(2, Math.round(length / 5.6));
    for (let i = 0; i <= ties; i++)
      box(g, BEAM.gauge * 2 + BEAM.width, .5, .55, M.concrete, 0, soffit + .3, -length / 2 + i * length / ties);
    // drainage pipe + cable tray slung underneath
    const pipe = cyl(g, .13, .13, length, M.steelDark, 0, soffit - .28, 0, 10);
    pipe.rotation.x = Math.PI / 2;
    box(g, .5, .14, length, M.steelDark, BEAM.gauge + .75, soffit - .12, 0);
    if (parapet) {
      for (const sx of [-1, 1]) {
        const px = sx * (BEAM.gauge + BEAM.width / 2 + .34);
        box(g, .22, 1.05, length, M.concrete, px, topY + .28, 0);          // parapet wall
        box(g, .34, .14, length, M.concreteDark, px, topY + .87, 0);       // coping
        if (ad) { // ad-wrap panel bolted to the parapet outer face
          const cols = adColors || pick([['#6e1d5a', '#db2777'], ['#7c2d12', '#f59e0b'], ['#14532d', '#2e9e6b'], ['#1e3a8a', '#0ea5e9']]);
          const adM = new THREE.MeshStandardMaterial({
            map: adWrapTexture(adText || pick(['KL MONORAIL', 'VISIT KL', 'BUKIT BINTANG', 'KLCC']),
              adSub || 'Kuala Lumpur', cols[0], cols[1]), roughness: .55,
          });
          const panel = box(g, .07, .95, Math.min(length - 1.2, 15), adM, px + sx * .16, topY + .3, 0);
          panel.name = 'parapet-ad-wrap';
        }
      }
    }
    g.userData = { length, soffit, topY };
    return g;
  }
  // Whole guideway along a curve: segments + piers every `spacing` metres
  // (20–25). Curve points are read as guideway TOP level (beam top), so a
  // curve at y≈8.6 gives the usual ~7 m soffit over the road.
  function monorailGuideway({ curve, spacing = 22.5, groundY = 0, adEvery = 2, median = true } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-guideway';
    const total = curve.getLength(), n = Math.max(1, Math.round(total / spacing));
    const step = total / n;
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
      const soffit = Math.max(4.5, p.y - BEAM.depth - groundY);
      const seg = monorailSegment({ length: step + .06, soffit, ad: i % adEvery === 0 });
      seg.position.set(p.x, groundY, p.z);
      seg.rotation.y = Math.atan2(tan.x, tan.z);
      g.add(seg);
    }
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
      const pier = monorailPier({ soffit: Math.max(4.5, p.y - BEAM.depth - groundY), median });
      pier.position.set(p.x, groundY, p.z);
      pier.rotation.y = Math.atan2(tan.x, tan.z);
      g.add(pier);
    }
    g.userData = { spans: n, spacing: step, length: total };
    return g;
  }
  // Elevated station: side platforms either side of the twin beams, curved
  // green roof on trusses, purple name band, concourse + stairs below.
  function monorailStation({ name = 'BUKIT BINTANG', length = 62, soffit = 7 } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-station';
    const deckY = soffit + BEAM.depth; // beam top / train floor datum
    const platY = deckY + .55;
    for (const sx of [-1, 1]) { // beams run through, platforms flank them
      box(g, BEAM.width, BEAM.depth, length + 14, M.concreteBeam, sx * BEAM.gauge, soffit + BEAM.depth / 2, 0);
      box(g, 3.6, .5, length, M.concrete, sx * (BEAM.gauge + 2.35), platY - .25, 0);
      box(g, .45, .06, length, M.yellow, sx * (BEAM.gauge + .85), platY + .03, 0); // platform edge line
      // glass balustrade on the outer platform edge
      const bal = box(g, .08, 1.15, length, M.glass, sx * (BEAM.gauge + 4.05), platY + .58, 0);
      bal.castShadow = false;
      box(g, .16, .1, length, M.steel, sx * (BEAM.gauge + 4.05), platY + 1.2, 0);
    }
    box(g, (BEAM.gauge + 4.2) * 2, .45, length, M.concreteDark, 0, platY - .75, 0); // deck slab
    // curved roof: open cylinder segment, axis along Z
    const roofR = 9.5, roofArc = 1.855; // spans x ±7.6, crown at platY+8.6
    const roof = new THREE.Mesh(
      new THREE.CylinderGeometry(roofR, roofR, length + 4, 24, 1, true, Math.PI - roofArc / 2, roofArc),
      M.roofGreen);
    roof.rotation.x = Math.PI / 2; // cylinder axis Y -> station axis Z
    roof.position.y = platY + 8.6 - roofR; roof.castShadow = true;
    roof.name = 'station-roof'; g.add(roof);
    const signM = new THREE.MeshStandardMaterial({
      map: signTexture([name, 'KL MONORAIL'], '#6e1d5a'), roughness: .5, side: THREE.DoubleSide,
    });
    for (const sx of [-1, 1]) {
      const band = box(g, .3, 2.1, length * .72, signM, sx * (BEAM.gauge + 4.35), platY + 4.35, 0);
      band.name = 'station-name-band';
      for (let i = 0; i < 7; i++) { // roof columns + truss diagonals
        const z = -length / 2 + 4 + i * (length - 8) / 6;
        cyl(g, .17, .17, 4.6, M.steelDark, sx * (BEAM.gauge + 3.8), platY + 2.3, z, 10);
        strut(g, V3(sx * (BEAM.gauge + 3.8), platY + 4.4, z), V3(sx * 1.2, platY + 5.9, z), .16, M.steelDark);
      }
      // hanging platform sign
      const hang = box(g, .12, 1.1, 7.5, signM, sx * (BEAM.gauge + 2.4), platY + 3.3, 0);
      hang.name = 'station-hanging-sign';
    }
    // concourse box under the deck + support piers + stair flight
    box(g, 11, 4.4, length * .55, M.concrete, 0, soffit - 2.6, 0);
    const concSign = box(g, .3, 1.7, 15, signM, 5.65, soffit - 1.7, 0);
    concSign.name = 'station-concourse-sign';
    for (const z of [-length / 2 + 6, 0, length / 2 - 6]) {
      const pier = monorailPier({ soffit: soffit - .5, median: false });
      pier.position.z = z; g.add(pier);
    }
    const stair = new THREE.Group(); stair.position.set(7.6, 0, length * .30); g.add(stair);
    for (let i = 0; i < 16; i++)
      box(stair, 2.6, .32, .95, M.concrete, 0, .3 + i * (platY / 16), -i * .92);
    strut(stair, V3(1.35, 1.2, .4), V3(1.35, platY + 1.1, -14.2), .09, M.steel);
    strut(stair, V3(-1.35, 1.2, .4), V3(-1.35, platY + 1.1, -14.2), .09, M.steel);
    g.userData = { name, length, deckY, platformY: platY };
    return g;
  }
  // 4-car straddle train, origin at beam-top level under car 1 centre,
  // running along +Z. Side texture carries windows/doors/stripe.
  function monorailTrain({ cars = 4 } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-train';
    const sideM = new THREE.MeshStandardMaterial({ map: trainSideTexture(), roughness: .35, metalness: .25 });
    const roofM = new THREE.MeshStandardMaterial({ color: 0xd8dcde, roughness: .5 });
    const cabM = new THREE.MeshStandardMaterial({
      map: signTexture(['KL MONORAIL'], '#eef0f1', '#6e1d5a', '#2e9e6b'), roughness: .4,
    });
    for (let i = 0; i < cars; i++) {
      const car = new THREE.Group(); car.position.z = i * 11.6; g.add(car);
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.95, 2.75, 11),
        [sideM, sideM, roofM, M.black, i === cars - 1 ? cabM : sideM, i === 0 ? cabM : sideM]);
      body.position.y = 1.95; body.castShadow = true; car.add(body);
      const roofArc = cyl(car, 1.48, 1.48, 10.6, roofM, 0, 3.32, 0, 18);
      roofArc.rotation.x = Math.PI / 2; roofArc.scale.y = 1; roofArc.scale.x = 1;
      roofArc.scale.set(1, 1, .34); // flatten into a shallow roof arc
      box(car, 1.7, .32, 3.4, M.steelDark, 0, 3.78, -2.4); // roof AC pods
      box(car, 1.7, .32, 3.4, M.steelDark, 0, 3.78, 2.4);
      for (const sx of [-1, 1]) // skirts straddling the beam
        box(car, .5, 1.15, 10.4, M.black, sx * 1.18, .05, 0);
      box(car, 2.5, .5, 10.6, M.black, 0, .62, 0); // underframe
      if (i === 0) for (const sx of [-1, 1]) { // headlights on the cab face
        const lamp = new THREE.Mesh(new THREE.CircleGeometry(.17, 12),
          new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffdf8a, emissiveIntensity: 1.2 }));
        lamp.position.set(sx * .95, 1.35, -5.52); lamp.rotation.y = Math.PI; car.add(lamp);
      }
    }
    g.userData = { cars, length: cars * 11.6 };
    return g;
  }

  // ================= Flags & banners =================
  // Jalur Gemilang on a divider pole, cloth given a frozen wave.
  function malaysianFlag({ poleH = 6.4, flagW = 1.9 } = {}) {
    const g = new THREE.Group(); g.name = 'jalur-gemilang';
    cyl(g, .035, .05, poleH, M.steel, 0, poleH / 2, 0, 8);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), M.yellow);
    finial.position.y = poleH + .08; g.add(finial);
    const fh = flagW / 2;
    const geo = new THREE.PlaneGeometry(flagW, fh, 14, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), u = (x + flagW / 2) / flagW;
      pos.setZ(i, Math.sin(u * 5.2) * .13 * u);
      pos.setY(i, pos.getY(i) - u * u * .12); // droop toward the fly end
    }
    geo.computeVertexNormals();
    const flag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: flagTexture(), side: THREE.DoubleSide, roughness: .9,
    }));
    flag.position.set(flagW / 2 + .04, poleH - fh / 2 - .18, 0);
    flag.castShadow = true; flag.name = 'flag-cloth'; g.add(flag);
    return g;
  }
  // Red vertical banner on a lamp-post style arm (double-sided print).
  function verticalBanner({ text = 'KUALA LUMPUR', poleH = 6.8, bannerH = 3.6 } = {}) {
    const g = new THREE.Group(); g.name = 'vertical-banner';
    cyl(g, .05, .07, poleH, M.steelDark, 0, poleH / 2, 0, 10);
    const arm = cyl(g, .035, .035, 1.15, M.steelDark, .55, poleH - .25, 0, 8);
    arm.rotation.z = Math.PI / 2;
    const bw = bannerH / 4;
    const geo = new THREE.PlaneGeometry(bw, bannerH, 4, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), v = (bannerH / 2 - y) / bannerH;
      pos.setZ(i, Math.sin(v * 4.4) * .07 * v);
    }
    geo.computeVertexNormals();
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: bannerTexture(text), side: THREE.DoubleSide, roughness: .9,
    }));
    cloth.position.set(.58, poleH - .32 - bannerH / 2, 0);
    cloth.castShadow = true; cloth.name = 'banner-cloth'; g.add(cloth);
    box(g, bw + .06, .07, .07, M.steelDark, .58, poleH - .3, 0); // top bar
    return g;
  }
  // Feather / teardrop flag: curved blade profile on a flex pole + base.
  function featherFlag({ text = 'VISIT KL', colors, height = 3.9 } = {}) {
    const g = new THREE.Group(); g.name = 'feather-flag';
    const cols = colors || pick([['#b91c1c', '#ef4444'], ['#1d6fb8', '#0ea5e9'], ['#b45309', '#f2b705'], ['#14532d', '#2e9e6b'], ['#9d2468', '#e77fa2']]);
    cyl(g, .3, .36, .14, M.black, 0, .07, 0, 14); // weighted base
    const pole = cyl(g, .022, .03, height, M.steelDark, 0, height / 2, 0, 8);
    pole.rotation.z = .045; // flex lean
    const bladeH = height - .55, segY = 18, segX = 6;
    const geo = new THREE.PlaneGeometry(1, 1, segX, segY);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i), v = uv.getY(i); // v: 0 bottom → 1 top
      // teardrop width profile: full low, sweeping to a point at the top
      const width = .68 * Math.sin(Math.min(1, .18 + v * .95) * Math.PI * .62) * (1 - Math.pow(Math.max(0, v - .72) / .28, 2) * .92);
      const lean = Math.pow(v, 2.2) * .34; // top curves over
      pos.setXYZ(i, u * width + lean, .5 + v * bladeH, Math.sin(v * 5 + u * 2) * .045 * u);
    }
    geo.computeVertexNormals();
    const blade = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: featherTexture(text, cols[0], cols[1]), side: THREE.DoubleSide, roughness: .9,
    }));
    blade.castShadow = true; blade.name = 'feather-blade'; g.add(blade);
    return g;
  }

  function dispose(root) {
    const seen = new Set();
    root.traverse(o => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (seen.has(m)) continue; seen.add(m);
        if (m.map) m.map.dispose();
        m.dispose();
      }
    });
  }

  return {
    petronasTower, petronasPair, skybridgeBetween, klTower, woloTower,
    monorailPier, monorailSegment, monorailGuideway, monorailStation, monorailTrain,
    malaysianFlag, verticalBanner, featherFlag,
    flagTexture, bannerTexture, featherTexture, adWrapTexture,
    concreteTexture, diagonalStainTexture, stainlessFacadeTexture, darkTowerTexture,
    materials: M, beam: BEAM, dispose,
  };
}

// Standalone wrappers matching the brief's signatures. Each builds a fresh
// factory (fresh textures) — fine for one-offs, use createLandmarks() when
// placing many pieces so materials/textures are shared.
export const petronasTower = (THREE, opts) => createLandmarks(THREE).petronasTower(opts);
export const petronasPair = (THREE, opts) => createLandmarks(THREE).petronasPair(opts);
export const skybridgeBetween = (THREE, a, b, opts) => createLandmarks(THREE).skybridgeBetween(a, b, opts);
export const klTower = (THREE, opts) => createLandmarks(THREE).klTower(opts);
export const woloTower = (THREE, opts) => createLandmarks(THREE).woloTower(opts);
export const monorailPier = (THREE, opts) => createLandmarks(THREE).monorailPier(opts);
export const monorailSegment = (THREE, opts) => createLandmarks(THREE).monorailSegment(opts);
export const monorailGuideway = (THREE, opts) => createLandmarks(THREE).monorailGuideway(opts);
export const monorailStation = (THREE, opts) => createLandmarks(THREE).monorailStation(opts);
export const monorailTrain = (THREE, opts) => createLandmarks(THREE).monorailTrain(opts);
export const malaysianFlag = (THREE, opts) => createLandmarks(THREE).malaysianFlag(opts);
export const verticalBanner = (THREE, opts) => createLandmarks(THREE).verticalBanner(opts);
export const featherFlag = (THREE, opts) => createLandmarks(THREE).featherFlag(opts);
export const flagTexture = THREE => createLandmarks(THREE).flagTexture();
export const bannerTexture = (THREE, text) => createLandmarks(THREE).bannerTexture(text);
