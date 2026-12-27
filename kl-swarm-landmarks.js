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
//   const svc = L.monorailService({ curve: monoCurve, stopAt: [420, 980] });
//   scene.add(svc.group); // per frame: svc.update(dt) — articulated cars,
//   // braking into stops, dwell, ping-pong reversal, head/tail light swap.
//   // Curve Y = beam TOP (same datum as monorailGuideway); pass yOffset if
//   // your curve sits elsewhere. stopAt = metres along the curve.
// Standalone wrappers (petronasTower(THREE, opts), klTower(THREE), …) also
// exist; each call builds fresh materials, so prefer the factory in a city.
//
// Round 2: static pieces are merged by material before return (guideway in
// 6-span chunks for frustum culling), so the full 1.43 km real-curve
// guideway drops from ~2,380 meshes to a few dozen. Pass { merge:false }
// to any builder to get the unmerged named sub-meshes back. Joint/stain
// detail is baked into beam/parapet side textures — zero extra meshes.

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
  // Guideway beam SIDE face, one texture per span: expansion-joint shadow
  // + diagonal water stain fanning from each end joint, drip streaks under
  // the top edge, algae-dark foot, tie holes. Baked = no decal meshes.
  function beamSideTexture() {
    return canvasTex(1024, 160, (g, w, h) => {
      g.fillStyle = '#969ca0'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 2600, ['#6f7579', '#c3c8ca', '#7d8387'], .15, 3);
      g.fillStyle = 'rgba(40,44,46,.35)'; g.fillRect(0, h * .52, w, 2); // formwork line
      for (let i = 0; i < 34; i++) { // drips from the top edge
        const x = rnd(w), len = rnd(24, 110), wd = rnd(2, 9);
        const gr = g.createLinearGradient(0, 0, 0, len);
        gr.addColorStop(0, 'rgba(50,54,55,.4)'); gr.addColorStop(1, 'rgba(50,54,55,0)');
        g.fillStyle = gr; g.fillRect(x, 0, wd, len);
      }
      const foot = g.createLinearGradient(0, h * .72, 0, h);
      foot.addColorStop(0, 'rgba(52,64,46,0)'); foot.addColorStop(1, 'rgba(52,64,46,.45)');
      g.fillStyle = foot; g.fillRect(0, h * .72, w, h * .28);
      g.fillStyle = 'rgba(35,38,40,.5)';
      for (let x = 85; x < w; x += 170) { g.beginPath(); g.arc(x, h * .3, 4, 0, 7); g.fill(); }
      for (const endX of [0, w]) { // joint + diagonal stain at BOTH ends
        const dir = endX === 0 ? 1 : -1;
        for (let i = 0; i < 16; i++) {
          const off = rnd(0, 46), wd = rnd(5, 30), run = rnd(120, 300);
          const gr = g.createLinearGradient(endX, 0, endX + dir * run, h);
          gr.addColorStop(0, 'rgba(43,46,45,.46)'); gr.addColorStop(1, 'rgba(43,46,45,0)');
          g.fillStyle = gr; g.beginPath();
          g.moveTo(endX + dir * off, 0); g.lineTo(endX + dir * (off + wd), 0);
          g.lineTo(endX + dir * (off + wd + run), h); g.lineTo(endX + dir * (off + run), h);
          g.closePath(); g.fill();
        }
        g.fillStyle = 'rgba(24,26,27,.72)'; // the joint shadow itself
        g.fillRect(endX === 0 ? 0 : w - 9, 0, 9, h);
        g.fillStyle = 'rgba(230,233,234,.35)';
        g.fillRect(endX === 0 ? 9 : w - 13, 0, 4, h);
      }
    });
  }
  // Parapet outer face: precast panel joints, bolt dots, streaks bleeding
  // from under the coping, traffic grime at the foot.
  function parapetTexture() {
    return canvasTex(1024, 160, (g, w, h) => {
      g.fillStyle = '#9aa0a3'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 2200, ['#6f7579', '#c3c8ca', '#7d8387'], .14, 3);
      for (let x = 0; x <= w; x += 256) {
        g.fillStyle = 'rgba(30,33,34,.55)'; g.fillRect(x - 2, 0, 4, h);
        for (let i = 0; i < 7; i++) { // stain fan below each panel joint
          const wd = rnd(3, 14), len = rnd(50, 150);
          const gr = g.createLinearGradient(0, 0, 0, len);
          gr.addColorStop(0, 'rgba(48,52,50,.42)'); gr.addColorStop(1, 'rgba(48,52,50,0)');
          g.fillStyle = gr; g.fillRect(x + rnd(-16, 16), 0, wd, len);
        }
      }
      g.fillStyle = 'rgba(35,38,40,.55)';
      for (let x = 42; x < w; x += 85) for (const y of [26, h - 26]) {
        g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
      }
      const foot = g.createLinearGradient(0, h * .62, 0, h);
      foot.addColorStop(0, 'rgba(36,38,36,0)'); foot.addColorStop(1, 'rgba(36,38,36,.52)');
      g.fillStyle = foot; g.fillRect(0, h * .62, w, h * .38);
    }, 2, 1);
  }
  // Yellow tactile paving strip (truncated domes) for platform edges.
  function tactileTexture() {
    return canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#d9a80c'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 500, ['#8a6a08', '#f2c94c'], .2, 2);
      for (let x = 16; x < w; x += 32) for (let y = 12; y < h; y += 20) {
        g.fillStyle = 'rgba(90,64,4,.65)'; g.beginPath(); g.arc(x + 2, y + 2, 6, 0, 7); g.fill();
        g.fillStyle = '#f6cf4e'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
      }
    }, 30, 1);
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
  // Cached skins: one material/texture per repeat bucket, shared by every
  // tier/tower/span (and what lets mergeStatic collapse them to one mesh).
  const skinCache = new Map();
  const cachedSkin = (key, make) => {
    if (!skinCache.has(key)) skinCache.set(key, make());
    return skinCache.get(key);
  };
  const petronasSkin = h => cachedSkin('pet' + Math.max(2, Math.round(h / 26)), () =>
    new THREE.MeshStandardMaterial({
      map: stainlessFacadeTexture(20, Math.max(2, Math.round(h / 26))),
      roughness: .3, metalness: .72,
    }));
  // Beam with baked joint/stain side faces; top/bottom/ends plain concrete.
  const beamMats = length => cachedSkin('beam' + Math.round(length), () => {
    const side = new THREE.MeshStandardMaterial({ map: beamSideTexture(), roughness: .94 });
    return [side, side, M.concreteDark, M.concreteDark, M.concrete, M.concrete];
  });
  const parapetMats = () => cachedSkin('parapet', () => {
    const side = new THREE.MeshStandardMaterial({ map: parapetTexture(), roughness: .94 });
    return [side, side, M.concrete, M.concrete, M.concrete, M.concrete];
  });
  const adMaterial = (text, sub, c1, c2) => cachedSkin(`ad|${text}|${c1}`, () =>
    new THREE.MeshStandardMaterial({ map: adWrapTexture(text, sub, c1, c2), roughness: .55 }));
  const signMaterial = (lines, bg, fg, accent) => cachedSkin(`sign|${lines.join('/')}|${bg}`, () =>
    new THREE.MeshStandardMaterial({ map: signTexture(lines, bg, fg, accent), roughness: .5, side: THREE.DoubleSide }));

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

  // Collapse every static mesh under `root` into one mesh per material
  // (transforms baked in; multi-material geometry split by group).
  // Instanced meshes and meshes named `keep-*` are left alone.
  // This is what makes the full guideway/station cheap enough to use.
  function mergeStatic(root) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const byMat = new Map(), consumed = [];
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return;
      if (o.name.startsWith('keep-')) return;
      let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      const push = (mat, g) => {
        if (!byMat.has(mat)) byMat.set(mat, { geos: [], names: [], shadow: false });
        const slot = byMat.get(mat);
        slot.geos.push(g); if (o.name) slot.names.push(o.name);
        slot.shadow = slot.shadow || o.castShadow;
      };
      if (Array.isArray(o.material) && geo.groups.length) {
        // split multi-material geometry (beam/parapet/wolo slab) by group
        for (const grp of geo.groups) {
          const sub = new THREE.BufferGeometry();
          for (const [attr, itemSize] of [['position', 3], ['normal', 3], ['uv', 2]]) {
            const src = geo.attributes[attr];
            if (!src) continue;
            sub.setAttribute(attr, new THREE.BufferAttribute(
              src.array.slice(grp.start * itemSize, (grp.start + grp.count) * itemSize), itemSize));
          }
          push(o.material[grp.materialIndex], sub);
        }
        geo.dispose();
      } else push(o.material, geo);
      consumed.push(o);
    });
    for (const o of consumed) { o.parent.remove(o); o.geometry.dispose(); }
    for (const [mat, slot] of byMat) {
      let total = 0;
      for (const g of slot.geos) total += g.attributes.position.count;
      const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
      let off = 0;
      for (const g of slot.geos) {
        pos.set(g.attributes.position.array, off * 3);
        if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
        off += g.attributes.position.count;
        g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = slot.shadow; mesh.receiveShadow = true;
      mesh.name = 'merged:' + [...new Set(slot.names)].slice(0, 4).join(',');
      if (mat.transparent) mesh.renderOrder = 2; // stain decals over concrete
      root.add(mesh);
    }
    return root;
  }

  // ================= Petronas =================
  // Tapered, stepped stainless shaft (real height 452 m incl. pinnacle),
  // 3D fin ribs over a fin/glass skin, ring cornices at every setback,
  // faceted crown cone + needle spire. Recognisable from silhouette alone.
  function petronasTower({ height = 452, baseRadius = 23, merge = true } = {}) {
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
    // pinnacle segment rings + crown floodlight ring (reads at dusk/night)
    for (const [ry, rr] of [[392, .30], [412, .20], [432, .12]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r0 * rr * .62 + .3, .22, 6, 20), M.steel);
      ring.rotation.x = Math.PI / 2; ring.position.y = ry * k; g.add(ring);
    }
    const flood = new THREE.Mesh(new THREE.TorusGeometry(r0 * .40, .34, 6, 36),
      cachedSkin('floodring', () => new THREE.MeshStandardMaterial({
        color: 0xfff3d0, emissive: 0xffdf9e, emissiveIntensity: .85, roughness: .4 })));
    flood.rotation.x = Math.PI / 2; flood.position.y = crownY + 2 * k;
    flood.name = 'keep-crown-floodlight'; g.add(flood);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.55, 10, 8), M.beacon);
    tip.position.y = height - .4; tip.name = 'keep-beacon'; g.add(tip);
    // flared podium skirt, glowing lobby glass band, entrance canopy
    cyl(g, r0 * 1.02, r0 * 1.34, 9 * k + 2, M.cream, 0, (9 * k + 2) / 2, 0, 40);
    const lobby = cyl(g, r0 * 1.30, r0 * 1.36, 4.6, cachedSkin('petlobby', () =>
      new THREE.MeshStandardMaterial({ color: 0x9fc4d8, emissive: 0x8a6a34, emissiveIntensity: .38, roughness: .18, metalness: .4 })),
      0, 3.1, 0, 40);
    lobby.name = 'petronas-lobby-glass';
    for (let i = 0; i < 16; i++) { // podium buttress fins
      const a = i / 16 * Math.PI * 2;
      box(g, .8, 8.5 * k + 2, 3.2, M.steel, Math.sin(a) * r0 * 1.24, (8.5 * k + 2) / 2, Math.cos(a) * r0 * 1.24, a);
    }
    const canopy = box(g, r0 * 1.1, .7, 7, M.steelDark, 0, 6.4, r0 * 1.28);
    canopy.rotation.x = .1;
    for (const sx of [-1, 1]) cyl(g, .22, .22, 6.1, M.steel, sx * r0 * .48, 3.05, r0 * 1.52, 8);
    g.userData.height = height; g.userData.bridgeY = 170 * k;
    return merge ? mergeStatic(g) : g;
  }
  // Double-deck skybridge between two tower positions (world-ish points at
  // ground level), with the signature inverted-V legs meeting below centre.
  function skybridgeBetween(a, b, { y = 170, merge = true } = {}) {
    const g = new THREE.Group(); g.name = 'petronas-skybridge';
    const mid = V3((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    g.position.copy(mid);
    g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
    const skin = cachedSkin('bridge', () => new THREE.MeshStandardMaterial({
      map: stainlessFacadeTexture(10, 1), roughness: .3, metalness: .7 }));
    box(g, len, 4.6, 5.6, skin, 0, y, 0);                 // lower deck
    box(g, len, 3.4, 4.6, skin, 0, y + 4.2, 0);           // upper deck
    box(g, len + 1.5, .8, 6.4, M.steel, 0, y - 2.7, 0);   // deck slab
    box(g, len + 1, .6, 5.4, M.steel, 0, y + 6.2, 0);     // roof slab
    // glowing window strips both decks (the bridge reads lit at dusk)
    const glow = cachedSkin('bridgeglow', () => new THREE.MeshStandardMaterial({
      color: 0xcfe4ee, emissive: 0xa87c3c, emissiveIntensity: .5, roughness: .2 }));
    for (const sz of [-1, 1]) {
      box(g, len * .96, 1.5, .14, glow, 0, y + .4, sz * 2.84);
      box(g, len * .96, 1.1, .14, glow, 0, y + 4.4, sz * 2.34);
      box(g, len, .12, .12, M.steel, 0, y + 7.15, sz * 2.55); // roof railing
    }
    for (const sx of [-1, 1]) // end collars where decks meet the towers
      box(g, 2.6, 9.6, 6.8, M.steel, sx * (len / 2 - 1.2), y + 1.8, 0);
    // cross-braces tying the offset V legs back to the main legs
    for (const t of [.35, .65]) {
      const lx = len * .30 * (1 - t), ly = y - 2.6 - t * 49.4;
      strut(g, V3(-lx, ly, 0), V3(-lx, ly, 1.9 * (1 - t)), .4, M.steel);
      strut(g, V3(lx, ly, 0), V3(lx, ly, -1.9 * (1 - t)), .4, M.steel);
    }
    const foot = V3(0, y - 52, 0);                        // inverted-V apex
    strut(g, V3(-len * .30, y - 2.6, 0), foot, 1.5, M.steel);
    strut(g, V3(len * .30, y - 2.6, 0), foot, 1.5, M.steel);
    strut(g, V3(-len * .30, y - 2.6, 1.9), V3(0, y - 52, 1.9), .8, M.steel);
    strut(g, V3(len * .30, y - 2.6, -1.9), V3(0, y - 52, -1.9), .8, M.steel);
    cyl(g, 1.1, 1.5, 7, M.steel, 0, y - 55, 0, 12);
    return merge ? mergeStatic(g) : g;
  }
  function petronasPair({ spacing = 63, height = 452 } = {}) {
    const g = new THREE.Group(); g.name = 'petronas-pair';
    const a = petronasTower({ height }); a.position.x = -spacing / 2;
    const b = petronasTower({ height }); b.position.x = spacing / 2;
    g.add(a, b, skybridgeBetween(a.position, b.position, { y: 170 * height / 452 }));
    // Suria KLCC-style linking podium + entrance steps between the towers
    const pod = new THREE.Group(); pod.name = 'klcc-podium'; g.add(pod);
    box(pod, spacing * .92, 13, 30, M.cream, 0, 6.5, 4);
    box(pod, spacing * .92, 4.4, .4, cachedSkin('petlobby', () =>
      new THREE.MeshStandardMaterial({ color: 0x9fc4d8, emissive: 0x8a6a34, emissiveIntensity: .38, roughness: .18, metalness: .4 })),
      0, 3.4, 19.2);
    box(pod, spacing * .7, 1.1, 34, M.steelDark, 0, 13.5, 4);
    for (let i = 0; i < 4; i++) box(pod, 22 - i * 2, .45, 2.2, M.concrete, 0, .22 + i * .45, 25 - i * 1.6);
    mergeStatic(pod);
    return g;
  }

  // ================= KL Tower =================
  // Fluted concrete shaft, buttressed flare, bulbous pod with glass
  // observation band + ring decks, tapered antenna mast. 421 m real.
  function klTower({ height = 421, merge = true } = {}) {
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
    // observation-deck window mullions (one instanced mesh) + lit interior
    const mullions = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, 7.5 * k, .34), M.steel, 36);
    { const m4 = new THREE.Matrix4();
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * Math.PI * 2, r = 21.85 * k + .6;
        m4.makeRotationY(a); m4.setPosition(Math.sin(a) * r, 276 * k, Math.cos(a) * r);
        mullions.setMatrixAt(i, m4);
      } }
    mullions.name = 'kl-tower-mullions'; g.add(mullions);
    const deckGlow = cyl(g, 21.55 * k + .6, 21.55 * k + .6, 2.2 * k,
      cachedSkin('deckglow', () => new THREE.MeshStandardMaterial({
        color: 0xffd9a0, emissive: 0xc98a3e, emissiveIntensity: .55, roughness: .4 })),
      0, 274.2 * k, 0, 36);
    deckGlow.name = 'kl-tower-deck-glow';
    // radial ribs under the pod bulb
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      strut(g, V3(Math.sin(a) * 7 * k, 252 * k, Math.cos(a) * 7 * k),
        V3(Math.sin(a) * 19 * k, 266 * k, Math.cos(a) * 19 * k), .7, M.steelDark);
    }
    for (const [r, y, t] of [[20.8, 262, 1.3], [19.2, 290, 1.1], [12.5, 299, .9]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * k + .6, t, 8, 44), M.steel);
      ring.rotation.x = Math.PI / 2; ring.position.y = y * k; g.add(ring);
    }
    cyl(g, .35, 2.6 * k + .5, 116 * k, M.steel, 0, 304 * k + 58 * k, 0, 12); // mast
    for (const [y, wdt] of [[330, 9], [356, 7], [382, 5]]) // antenna cross-arms
      box(g, wdt * k, .45, .45, M.steelDark, 0, y * k, 0, rnd(Math.PI));
    for (const y of [318, 344, 370, 396]) // mast service platforms + dishes
      cyl(g, 2.1 * k + .4, 2.1 * k + .4, .5, M.steelDark, 0, y * k, 0, 16);
    for (const [y, a] of [[336, .7], [362, 2.4], [388, 4.4]]) {
      const dish = cyl(g, 1.5, .3, .8, M.cream, Math.sin(a) * 2.6, y * k, Math.cos(a) * 2.6, 14);
      dish.rotation.set(Math.cos(a) * .9, 0, -Math.sin(a) * .9);
    }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.6, 10, 8), M.beacon);
    tip.position.y = height - .4; tip.name = 'keep-beacon'; g.add(tip);
    // entrance: canopy on columns, glass lobby, MENARA KL sign board
    box(g, 20, .8, 9, M.steelDark, 0, 7.2, 17.5);
    for (const sx of [-8.5, -3, 3, 8.5]) cyl(g, .3, .3, 7.2, M.steel, sx, 3.6, 21, 10);
    box(g, 16, 5.6, .4, cachedSkin('petlobby', () =>
      new THREE.MeshStandardMaterial({ color: 0x9fc4d8, emissive: 0x8a6a34, emissiveIntensity: .38, roughness: .18, metalness: .4 })),
      0, 3.2, 14.6);
    const sign = box(g, 13, 2.6, .4, signMaterial(['MENARA KL'], '#123c33', '#ffffff', '#f2b705'), 0, 9.6, 15.2);
    sign.name = 'kl-tower-sign';
    g.userData.height = height;
    return merge ? mergeStatic(g) : g;
  }

  // ================= WOLO tower =================
  // Dark Bukit Bintang slab: near-black skin, recessed centre slot, gold
  // crown band + WOLO sign, lit entrance podium. Height ~110 m default.
  function woloTower({ height = 110, width = 34, depth = 26, merge = true } = {}) {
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
    // vertical gold fins flanking the slot + corner blades (instanced)
    const finGeo = new THREE.BoxGeometry(.34, height, .9);
    const fins = new THREE.InstancedMesh(finGeo, M.yellow, 10);
    { const m4 = new THREE.Matrix4(); let fi = 0;
      for (const fx of [-width / 2 + .4, -6.2, 6.2, width / 2 - .4])
        for (const fz of [depth / 2 + .3, -depth / 2 - .3]) {
          m4.makeTranslation(fx, height / 2 + 7, fz); fins.setMatrixAt(fi++, m4);
        }
      for (const sx of [-1, 1]) { // side corner blades
        m4.makeRotationY(Math.PI / 2);
        m4.setPosition(sx * (width / 2 + .3), height / 2 + 7, 0);
        fins.setMatrixAt(fi++, m4);
      } }
    fins.castShadow = true; fins.name = 'wolo-gold-fins'; g.add(fins);
    // rooftop pool glow strip + sky-bar glass under the crown
    box(g, width * .8, .35, depth * .8, cachedSkin('poolglow', () =>
      new THREE.MeshStandardMaterial({ color: 0x7fd4e8, emissive: 0x2e8aa8, emissiveIntensity: .8, roughness: .2 })),
      0, height + 10.1, 0);
    box(g, width * .96, 2.6, depth * .96, cachedSkin('petlobby', () =>
      new THREE.MeshStandardMaterial({ color: 0x9fc4d8, emissive: 0x8a6a34, emissiveIntensity: .38, roughness: .18, metalness: .4 })),
      0, height + 5.6, 0);
    // podium: dark base, glowing lobby glass, porte-cochère on columns
    box(g, width + 7, 7, depth + 7, M.black, 0, 3.5, 0);
    const lobbyM = cachedSkin('wololobby', () =>
      new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xcf8a3a, emissiveIntensity: .55, roughness: .3 }));
    box(g, width * .8, 4.6, .4, lobbyM, 0, 2.8, (depth + 7) / 2 + .1);
    box(g, width * .62, .5, 6.5, M.steelDark, 0, 6.1, (depth + 7) / 2 + 3);
    box(g, width * .62, .28, .3, M.yellow, 0, 5.8, (depth + 7) / 2 + 6.2); // canopy gold edge
    for (const sx of [-.28, -.1, .1, .28])
      cyl(g, .26, .26, 5.9, M.steel, sx * width, 2.95, (depth + 7) / 2 + 5.6, 10);
    // ground-floor retail glass + awning strip along the podium sides
    for (const sx of [-1, 1]) {
      box(g, .4, 4.2, depth * .8, lobbyM, sx * ((width + 7) / 2 + .1), 2.6, 0);
      const awn = box(g, 2.4, .18, depth * .84, M.roofGreen, sx * ((width + 7) / 2 + 1.1), 5.1, 0);
      awn.rotation.z = sx * -.32;
    }
    g.userData.height = height + 14.5;
    return merge ? mergeStatic(g) : g;
  }

  // ================= Monorail =================
  // Heavy grey concrete throughout: thick pier + hammerhead crossbeam,
  // twin straddle beams, parapet with ad-wrap, diagonal junction staining.
  const BEAM = { depth: 1.55, width: .88, gauge: 1.95 }; // beam centres ±gauge
  function monorailPier({ soffit = 7, median = true, merge = true, number } = {}) {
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
    // crossbeam-end stain decals + bearing-pad shadow gaps
    for (const sx of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.7, crossH), M.stain);
      d.position.set(sx * 3.62, soffit - crossH / 2, 0);
      d.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      d.name = 'crossbeam-stain'; g.add(d);
      box(g, 1.36, .1, 1.56, M.black, sx * BEAM.gauge, soffit + .05, 0);
    }
    // drainage downpipe + cable conduit clipped down the column face
    const down = cyl(g, .09, .09, Math.max(2, soffit - .6), M.steelDark, .98, soffit / 2 + .2, .55, 8);
    down.name = 'pier-downpipe';
    box(g, .16, Math.max(2, soffit - .8), .1, M.steelDark, -.95, soffit / 2 + .2, -.4);
    // pier number plate (asset-tag style, both road faces). One shared
    // 8x8 number atlas + per-plate UVs, so 65 piers = 1 material/texture.
    if (number !== undefined) {
      const plateM = cachedSkin('pierplates', () => new THREE.MeshStandardMaterial({
        map: canvasTex(1024, 1024, (gg, w, h) => {
          const cw = w / 8, ch = h / 8;
          for (let i = 0; i < 64; i++) {
            const cx = (i % 8) * cw, cy = Math.floor(i / 8) * ch;
            gg.fillStyle = '#26303a'; gg.fillRect(cx, cy, cw, ch);
            gg.fillStyle = '#f2b705'; gg.fillRect(cx, cy + ch - 10, cw, 10);
            gg.fillStyle = '#ffffff'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
            gg.font = '800 52px Arial, sans-serif';
            gg.fillText('P' + (i + 1), cx + cw / 2, cy + ch * .38);
            gg.font = '700 25px Arial, sans-serif'; gg.globalAlpha = .9;
            gg.fillText('KL MONORAIL', cx + cw / 2, cy + ch * .72); gg.globalAlpha = 1;
          }
        }), roughness: .5,
      }));
      const idx = ((number - 1) % 64 + 64) % 64;
      const u0 = (idx % 8) / 8, v0 = 1 - (Math.floor(idx / 8) + 1) / 8;
      for (const sz of [-1, 1]) {
        const plate = box(g, 1.15, .62, .06, plateM, 0, 2.6, sz * .92);
        const uv = plate.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++)
          uv.setXY(i, u0 + uv.getX(i) / 8, v0 + uv.getY(i) / 8);
        plate.name = 'pier-number-plate';
      }
    }
    if (median) { // kerbed road-median the pier stands in
      box(g, 3.1, .34, 13, M.concreteDark, 0, .17, 0);
      box(g, 2.7, .4, 12.6, M.concrete, 0, .2, 0);
      box(g, .28, .42, 12.6, M.yellow, -1.42, .21, 0);
      box(g, .28, .42, 12.6, M.yellow, 1.42, .21, 0);
      const refl = cachedSkin('reflector', () => new THREE.MeshStandardMaterial({
        color: 0xffd34d, emissive: 0xcc8a00, emissiveIntensity: .7, roughness: .4 }));
      for (const sz of [-4.6, 0, 4.6]) for (const sx of [-1, 1])
        box(g, .1, .16, .3, refl, sx * 1.58, .3, sz); // median reflectors
    }
    g.userData.soffit = soffit;
    return merge ? mergeStatic(g) : g;
  }
  // One guideway span (default 22.5 m pier spacing). Origin at ground under
  // span centre; beams sit with soffit at `soffit`, top at soffit+depth.
  function monorailSegment({
    length = 22.5, soffit = 7, ad = true, adText, adSub, adColors,
    parapet = true, stain = true, merge = true,
  } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-segment';
    const topY = soffit + BEAM.depth;
    for (const sx of [-1, 1]) {
      // side faces carry baked joint shadows + diagonal junction staining
      const beam = box(g, BEAM.width, BEAM.depth, length, beamMats(length), sx * BEAM.gauge, soffit + BEAM.depth / 2, 0);
      beam.name = 'guideway-beam';
      box(g, BEAM.width * .72, .1, length, M.concreteDark, sx * BEAM.gauge, topY + .05, 0); // running surface
      box(g, .09, .34, length, M.steelDark, sx * (BEAM.gauge + BEAM.width / 2 + .03), soffit + .62, 0); // guide strip
      box(g, .09, .3, length, M.steelDark, sx * (BEAM.gauge - BEAM.width / 2 - .03), soffit + .62, 0); // inner guide strip
      // expansion-joint shadow gap wrapping the beam at the span end
      box(g, BEAM.width + .05, BEAM.depth + .04, .14, M.black, sx * BEAM.gauge, soffit + BEAM.depth / 2, length / 2 - .07);
      if (stain) { // extra diagonal stain decal, outer AND inner junction faces
        for (const face of [1, -1]) {
          const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, BEAM.depth), M.stain);
          d.position.set(sx * BEAM.gauge + face * (BEAM.width / 2 + .012), soffit + BEAM.depth / 2, length / 2 - 1.7);
          d.rotation.y = face > 0 ? Math.PI / 2 : -Math.PI / 2;
          d.name = 'junction-stain'; g.add(d);
        }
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
        box(g, .22, 1.05, length, parapetMats(), px, topY + .28, 0);       // parapet wall (panel joints + streaks baked in)
        box(g, .34, .14, length, M.concreteDark, px, topY + .87, 0);       // coping
        box(g, .3, .09, length, M.concreteDark, px, topY - .24, 0);        // drip ledge under parapet
        if (ad) { // ad-wrap panel bolted to the parapet outer face
          // text/colour paired by index: only 4 ad materials ever exist
          const ai = Math.floor(rnd(4)) % 4;
          const cols = adColors || [['#6e1d5a', '#db2777'], ['#7c2d12', '#f59e0b'], ['#14532d', '#2e9e6b'], ['#1e3a8a', '#0ea5e9']][ai];
          const adM = adMaterial(adText || ['KL MONORAIL', 'VISIT KL', 'BUKIT BINTANG', 'KLCC'][ai],
            adSub || 'Kuala Lumpur', cols[0], cols[1]);
          const panel = box(g, .07, .95, Math.min(length - 1.2, 15), adM, px + sx * .16, topY + .3, 0);
          panel.name = 'parapet-ad-wrap';
        }
      }
    }
    g.userData = { length, soffit, topY };
    return merge ? mergeStatic(g) : g;
  }
  // Whole guideway along a curve: segments + piers every `spacing` metres
  // (20–25). Curve points are read as guideway TOP level (beam top), so a
  // curve at y≈8.6 gives the usual ~7 m soffit over the road.
  function monorailGuideway({ curve, spacing = 22.5, groundY = 0, adEvery = 2, median = true, merge = true, chunkSpans = 6 } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-guideway';
    const total = curve.getLength(), n = Math.max(1, Math.round(total / spacing));
    const step = total / n;
    // Build into 6-span chunks, each merged by material: the whole 1.43 km
    // real-curve guideway is a few dozen meshes, still frustum-culled
    // per chunk. Pier positions are reported for collision registration.
    const chunks = [], pierPoints = [];
    const chunkFor = i => {
      const ci = Math.floor(i / chunkSpans);
      if (!chunks[ci]) {
        chunks[ci] = new THREE.Group();
        chunks[ci].name = 'guideway-chunk-' + ci;
        g.add(chunks[ci]);
      }
      return chunks[ci];
    };
    for (let i = 0; i < Math.ceil(n / chunkSpans); i++) chunkFor(i * chunkSpans);
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
      const soffit = Math.max(4.5, p.y - BEAM.depth - groundY);
      const seg = monorailSegment({ length: step + .06, soffit, ad: i % adEvery === 0, merge: false });
      seg.position.set(p.x, groundY, p.z);
      seg.rotation.y = Math.atan2(tan.x, tan.z);
      chunkFor(i).add(seg);
    }
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = curve.getPointAt(u), tan = curve.getTangentAt(u);
      const pier = monorailPier({
        soffit: Math.max(4.5, p.y - BEAM.depth - groundY), median, merge: false, number: i + 1,
      });
      pier.position.set(p.x, groundY, p.z);
      pier.rotation.y = Math.atan2(tan.x, tan.z);
      chunkFor(Math.min(i, n - 1)).add(pier);
      pierPoints.push({ x: p.x, z: p.z, rot: pier.rotation.y, at: i * step });
    }
    if (merge) for (const c of chunks) mergeStatic(c);
    g.userData = { spans: n, spacing: step, length: total, pierPoints, chunks: chunks.length };
    return g;
  }
  // Elevated station: side platforms either side of the twin beams, curved
  // green roof on trusses, purple name band, concourse + stairs below.
  function monorailStation({ name = 'BUKIT BINTANG', code = 'MR6', length = 62, soffit = 7, merge = true } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-station';
    const deckY = soffit + BEAM.depth; // beam top / train floor datum
    const platY = deckY + .55;
    const tactileM = cachedSkin('tactile', () =>
      new THREE.MeshStandardMaterial({ map: tactileTexture(), roughness: .85 }));
    const benchM = cachedSkin('benchwood', () =>
      new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: .8 }));
    for (const sx of [-1, 1]) { // beams run through, platforms flank them
      box(g, BEAM.width, BEAM.depth, length + 14, beamMats(length + 14), sx * BEAM.gauge, soffit + BEAM.depth / 2, 0);
      box(g, 3.6, .5, length, M.concrete, sx * (BEAM.gauge + 2.35), platY - .25, 0);
      box(g, .45, .06, length, M.yellow, sx * (BEAM.gauge + .85), platY + .03, 0); // platform edge line
      box(g, .5, .05, length, tactileM, sx * (BEAM.gauge + 1.45), platY + .025, 0); // tactile paving
      // queue markings at the train door positions
      for (const dz of [-17.4, -5.8, 5.8, 17.4]) for (const q of [-.55, .55])
        box(g, .85, .04, .14, M.cream, sx * (BEAM.gauge + 1.05), platY + .04, dz + q);
      // glass balustrade on the outer platform edge
      const bal = box(g, .08, 1.15, length, M.glass, sx * (BEAM.gauge + 4.05), platY + .58, 0);
      bal.castShadow = false;
      box(g, .16, .1, length, M.steel, sx * (BEAM.gauge + 4.05), platY + 1.2, 0);
      // benches + ad lightboxes along the balustrade
      for (let i = 0; i < 4; i++) {
        const bz = -length / 2 + 9 + i * (length - 18) / 3;
        box(g, .62, .12, 2.6, benchM, sx * (BEAM.gauge + 3.55), platY + .48, bz);
        box(g, .12, .55, 2.6, benchM, sx * (BEAM.gauge + 3.85), platY + .82, bz);
        for (const lz of [-1.05, 1.05])
          box(g, .5, .44, .12, M.steelDark, sx * (BEAM.gauge + 3.55), platY + .22, bz + lz);
      }
      for (let i = 0; i < 3; i++) {
        const az = -length / 4 + i * length / 4;
        box(g, .22, 1.9, 3.4, M.steelDark, sx * (BEAM.gauge + 3.92), platY + 1.15, az);
        const cols = [['#6e1d5a', '#db2777'], ['#1e3a8a', '#0ea5e9'], ['#14532d', '#2e9e6b']][i];
        const lb = box(g, .1, 1.7, 3.15, adMaterial(['VISIT KL', 'BUKIT BINTANG', 'KLCC'][i], 'Kuala Lumpur', cols[0], cols[1]),
          sx * (BEAM.gauge + 3.78), platY + 1.15, az);
        lb.name = 'platform-lightbox';
      }
      // platform-end fencing + no-entry gate
      for (const ez of [-1, 1]) {
        const z = ez * (length / 2 - .3);
        for (const fx of [1.1, 2.3, 3.5, 4.05])
          cyl(g, .05, .05, 1.25, M.steelDark, sx * (BEAM.gauge + fx), platY + .62, z, 8);
        box(g, 3.1, .09, .09, M.steel, sx * (BEAM.gauge + 2.55), platY + 1.22, z);
        box(g, 3.1, .07, .07, M.steel, sx * (BEAM.gauge + 2.55), platY + .65, z);
        const gate = box(g, 1.7, .62, .08,
          signMaterial(['DILARANG MASUK', 'NO ENTRY'], '#b91c1c', '#ffffff', '#ffffff'),
          sx * (BEAM.gauge + 2.55), platY + .95, z + ez * .08);
        gate.name = 'platform-end-gate';
      }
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
    // roof ribs + end fascia bands (thin arc segments proud of the skin)
    for (let i = 0; i <= 8; i++) {
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(roofR + .07, roofR + .07, i % 8 === 0 ? .55 : .2, 24, 1, true,
          Math.PI - roofArc / 2, roofArc), M.steelDark);
      rib.rotation.x = Math.PI / 2;
      rib.position.set(0, platY + 8.6 - roofR, -length / 2 - 1.8 + i * (length + 3.6) / 8);
      rib.name = i % 8 === 0 ? 'station-roof-fascia' : 'station-roof-rib';
      g.add(rib);
    }
    const lightM = cachedSkin('stationlight', () => new THREE.MeshStandardMaterial({
      color: 0xfff6e0, emissive: 0xffe2a8, emissiveIntensity: 1.1, roughness: .4 }));
    for (const sx of [-1, 1]) {
      box(g, .34, .22, length + 3.6, M.steelDark, sx * 7.55, platY + 3.32, 0); // gutter
      for (const dz of [-length / 2 + 3, 0, length / 2 - 3]) // downpipes
        cyl(g, .09, .09, 3.6, M.steelDark, sx * 7.55, platY + 1.55, dz, 8);
      box(g, .3, .1, length * .9, lightM, sx * 3.3, platY + 5.55, 0); // ceiling light strip
      for (let i = 0; i < 5; i++) // hanger rods + CCTV domes
        strut(g, V3(sx * 3.3, platY + 5.6, -length / 2 + 7 + i * (length - 14) / 4),
          V3(sx * 3.3, platY + 7.3, -length / 2 + 7 + i * (length - 14) / 4), .05, M.steelDark);
      for (const dz of [-length / 4, length / 4]) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.cream);
        dome.position.set(sx * (BEAM.gauge + 3.4), platY + 4.5, dz);
        dome.name = 'station-cctv'; g.add(dome);
      }
    }
    const signM = signMaterial([name, 'KL MONORAIL'], '#6e1d5a');
    for (const sx of [-1, 1]) {
      const band = box(g, .3, 2.1, length * .72, signM, sx * (BEAM.gauge + 4.35), platY + 4.35, 0);
      band.name = 'station-name-band';
      for (let i = 0; i < 7; i++) { // roof columns + truss diagonals
        const z = -length / 2 + 4 + i * (length - 8) / 6;
        cyl(g, .17, .17, 4.6, M.steelDark, sx * (BEAM.gauge + 3.8), platY + 2.3, z, 10);
        strut(g, V3(sx * (BEAM.gauge + 3.8), platY + 4.4, z), V3(sx * 1.2, platY + 5.9, z), .16, M.steelDark);
      }
      // hanging platform sign + wayfinding (exit / direction / code lozenge)
      const hang = box(g, .12, 1.1, 7.5, signM, sx * (BEAM.gauge + 2.4), platY + 3.3, 0);
      hang.name = 'station-hanging-sign';
      const exit = box(g, .12, .95, 4.6,
        signMaterial(['KELUAR · EXIT'], '#14532d', '#ffffff', '#f2b705'),
        sx * (BEAM.gauge + 2.4), platY + 3.3, length * .30);
      exit.name = 'station-exit-sign';
      const dir = box(g, .12, .95, 6.4,
        signMaterial(sx > 0 ? ['→ TITIWANGSA'] : ['→ KL SENTRAL'], '#26303a', '#ffffff', '#6e1d5a'),
        sx * (BEAM.gauge + 2.4), platY + 3.3, -length * .30);
      dir.name = 'station-direction-sign';
      for (const dz of [0, length * .30, -length * .30]) // sign hanger rods
        strut(g, V3(sx * (BEAM.gauge + 2.4), platY + 3.9, dz), V3(sx * (BEAM.gauge + 2.4), platY + 5.2, dz), .05, M.steelDark);
      for (const ez of [-1, 1]) { // station-code lozenge at each platform end
        const loz = box(g, .18, 1.5, 1.9,
          signMaterial([code], '#6e1d5a', '#ffffff', '#f2b705'),
          sx * (BEAM.gauge + 4.3), platY + 2.6, ez * (length / 2 - 2.2));
        loz.name = 'station-code-lozenge';
      }
    }
    // concourse box under the deck + support piers + stair flight
    box(g, 11, 4.4, length * .55, M.concrete, 0, soffit - 2.6, 0);
    for (const sx of [-1, 1]) {
      const concSign = box(g, .3, 1.7, 15, signM, sx * 5.65, soffit - 1.7, 0);
      concSign.name = 'station-concourse-sign';
      // concourse glass front with mullion bars, glowing interior
      box(g, .16, 3.1, length * .5, cachedSkin('petlobby', () =>
        new THREE.MeshStandardMaterial({ color: 0x9fc4d8, emissive: 0x8a6a34, emissiveIntensity: .38, roughness: .18, metalness: .4 })),
        sx * 5.56, soffit - 3.1, 0);
      for (let i = 0; i < 9; i++)
        box(g, .1, 3.1, .14, M.steelDark, sx * 5.66, soffit - 3.1, -length * .25 + i * length * .0625);
      // ticket machines against the concourse wall
      for (const mz of [-9.5, -7.6, 7.6, 9.5]) {
        box(g, .7, 1.7, 1.1, M.steel, sx * 6.05, .95, mz);
        box(g, .1, .7, .8, M.glass, sx * 6.42, 1.3, mz);
      }
    }
    // fare-gate row at the main entrance (+X side, under the deck)
    for (let i = 0; i < 5; i++) {
      const gz = -4.4 + i * 2.2;
      box(g, 1.9, 1.02, .42, M.steel, 6.9, .51, gz);
      box(g, .5, .1, .3, M.roofGreen, 6.35, 1.06, gz); // reader pad
      if (i < 4) box(g, 1.1, .78, .06, M.glass, 6.9, .55, gz + 1.1); // flap
    }
    for (const z of [-length / 2 + 6, 0, length / 2 - 6]) {
      const pier = monorailPier({ soffit: soffit - .5, median: false, merge: false });
      pier.position.z = z; g.add(pier);
    }
    const stair = new THREE.Group(); stair.position.set(7.6, 0, length * .30); g.add(stair);
    for (let i = 0; i < 16; i++)
      box(stair, 2.6, .32, .95, M.concrete, 0, .3 + i * (platY / 16), -i * .92);
    strut(stair, V3(1.35, 1.2, .4), V3(1.35, platY + 1.1, -14.2), .09, M.steel);
    strut(stair, V3(-1.35, 1.2, .4), V3(-1.35, platY + 1.1, -14.2), .09, M.steel);
    // escalator mirroring the stair on the -X side
    const esc = new THREE.Group(); esc.position.set(-7.6, 0, -length * .30); g.add(esc);
    const escLen = Math.hypot(platY, 14.2), escAng = Math.atan2(platY, 14.2);
    const escBody = box(esc, 1.7, .8, escLen, M.steelDark, 0, platY / 2, 7.1);
    escBody.rotation.x = escAng; escBody.name = 'station-escalator';
    for (const ex of [-.92, .92]) {
      const bal = box(esc, .1, 1.0, escLen, M.glass, ex, platY / 2 + .75, 7.1);
      bal.rotation.x = escAng; bal.castShadow = false;
      strut(esc, V3(ex, 1.15, 14.4), V3(ex, platY + 1.15, -.2), .09, M.black); // handrail
    }
    box(esc, 2.2, .18, 1.6, M.steel, 0, .09, 14.9); // comb plates
    box(esc, 2.2, .18, 1.6, M.steel, 0, platY + .02, -.7);
    // glass lift shaft at the far end (+X side)
    const lift = new THREE.Group(); lift.position.set(7.4, 0, -length * .38); g.add(lift);
    const shaft = box(lift, 2.7, platY + 2.2, 2.7, cachedSkin('liftglass', () =>
      new THREE.MeshStandardMaterial({ color: 0xa8cddd, transparent: true, opacity: .42, roughness: .15, metalness: .3 })),
      0, (platY + 2.2) / 2, 0);
    shaft.castShadow = false; shaft.name = 'station-lift-shaft';
    for (const cx of [-1.35, 1.35]) for (const cz of [-1.35, 1.35])
      box(lift, .22, platY + 2.2, .22, M.steelDark, cx, (platY + 2.2) / 2, cz);
    box(lift, 3.1, .4, 3.1, M.roofGreen, 0, platY + 2.4, 0);
    box(lift, 1.5, 2.3, .12, M.steelDark, 0, 1.15, 1.38); // lift doors
    box(lift, 2.0, 2.4, 2.0, M.cream, 0, platY - 1.4, 0); // car visible in shaft
    const liftSign = box(lift, 1.6, .8, .1,
      signMaterial(['LIF · LIFT'], '#26303a', '#ffffff', '#f2b705'), 0, 3.1, 1.42);
    liftSign.name = 'station-lift-sign';
    g.userData = { name, code, length, deckY, platformY: platY };
    return merge ? mergeStatic(g) : g;
  }
  // 4-car straddle train, origin at beam-top level under car 1 centre,
  // running along +Z. Side texture carries windows/doors/stripe.
  function monorailTrain({ cars = 4, merge = true } = {}) {
    const g = new THREE.Group(); g.name = 'monorail-train';
    const sideM = cachedSkin('trainside', () =>
      new THREE.MeshStandardMaterial({ map: trainSideTexture(), roughness: .35, metalness: .25 }));
    const roofM = cachedSkin('trainroof', () =>
      new THREE.MeshStandardMaterial({ color: 0xd8dcde, roughness: .5 }));
    const cabM = signMaterial(['KL MONORAIL'], '#eef0f1', '#6e1d5a', '#2e9e6b');
    const headM = cachedSkin('headlamp', () => new THREE.MeshStandardMaterial({
      color: 0xfff2c4, emissive: 0xffdf8a, emissiveIntensity: 1.6 }));
    const tailM = cachedSkin('taillamp', () => new THREE.MeshStandardMaterial({
      color: 0xff4a3c, emissive: 0xcc1100, emissiveIntensity: 1.3 }));
    const destM = signMaterial(['TITIWANGSA'], '#14181c', '#ffb340', '#14181c');
    const carGroups = [], endLamps = [[], []];
    for (let i = 0; i < cars; i++) {
      const car = new THREE.Group(); car.position.z = i * 11.6;
      car.name = 'monorail-car-' + i; car.rotation.order = 'YZX';
      g.add(car); carGroups.push(car);
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.95, 2.75, 11),
        [sideM, sideM, roofM, M.black, i === cars - 1 ? cabM : sideM, i === 0 ? cabM : sideM]);
      body.position.y = 1.95; body.castShadow = true; car.add(body);
      const roofArc = cyl(car, 1.48, 1.48, 10.6, roofM, 0, 3.32, 0, 18);
      roofArc.rotation.x = Math.PI / 2;
      roofArc.scale.set(1, 1, .34); // flatten into a shallow roof arc
      box(car, 1.7, .32, 3.4, M.steelDark, 0, 3.78, -2.4); // roof AC pods
      box(car, 1.7, .32, 3.4, M.steelDark, 0, 3.78, 2.4);
      for (const sx of [-1, 1]) { // skirts straddling the beam + green skirt stripe
        box(car, .5, 1.15, 10.4, M.black, sx * 1.18, .05, 0);
        box(car, .06, .3, 10.4, M.roofGreen, sx * 1.45, .32, 0);
        for (const wz of [-3.6, 3.6]) { // guide wheels peeking under the skirt
          const wheel = cyl(car, .3, .3, .16, M.steelDark, sx * 1.18, -.42, wz, 12);
          wheel.rotation.z = Math.PI / 2;
        }
      }
      box(car, 2.5, .5, 10.6, M.black, 0, .62, 0); // underframe
      if (i > 0) box(car, 2.3, 2.3, .62, M.black, 0, 1.95, -5.8); // gangway bellows
      // cab ends: windshield, destination display, wiper, lamps (both ends,
      // head/tail swapped by setLights when the service reverses)
      const ends = [];
      if (i === 0) ends.push({ end: 0, z: -5.5, ry: Math.PI });
      if (i === cars - 1) ends.push({ end: 1, z: 5.5, ry: 0 });
      for (const { end, z, ry } of ends) {
        const out = Math.sign(z);
        const shield = box(car, 2.3, 1.05, .1, M.glass, 0, 2.62, z + out * .04);
        shield.name = 'cab-windshield';
        box(car, 1.7, .42, .1, destM, 0, 3.32, z + out * .04); // destination box
        const wiper = box(car, .06, .95, .05, M.black, .45, 2.5, z + out * .12);
        wiper.rotation.z = .5;
        for (const sx of [-1, 1]) {
          const lamp = new THREE.Mesh(new THREE.CircleGeometry(.17, 12), end === 0 ? headM : tailM);
          lamp.position.set(sx * .95, 1.35, z + out * .06); lamp.rotation.y = ry;
          lamp.name = 'keep-train-lamp'; car.add(lamp); endLamps[end].push(lamp);
          const marker = new THREE.Mesh(new THREE.CircleGeometry(.09, 10), end === 0 ? tailM : headM);
          marker.position.set(sx * 1.28, 3.05, z + out * .06); marker.rotation.y = ry;
          marker.name = 'train-marker-lamp'; car.add(marker); // merged (static colour)
        }
      }
      if (merge) mergeStatic(car); // per car: cars stay articulated
    }
    const setLights = dir => { // dir>0: car 0 leads; dir<0: last car leads
      for (const l of endLamps[0]) l.material = dir >= 0 ? headM : tailM;
      for (const l of endLamps[1]) l.material = dir >= 0 ? tailM : headM;
    };
    g.userData = { cars, length: cars * 11.6, carGroups, carSpacing: 11.6, setLights };
    return g;
  }

  // Motion-ready service: articulated cars following a curve by arc length,
  // accelerating/braking into stops, dwelling, ping-pong reversing at the
  // line ends (head/tail lamps swap), gentle curve banking. The caller
  // owns the clock: svc.update(dt) once per frame. Curve Y = beam top
  // (guideway datum); yOffset shifts the train if your curve differs.
  // stopAt = stop positions in metres along the curve (consist centre).
  function monorailService({
    curve, cars = 4, maxSpeed = 11, accel = 0.85, dwell = 7, endDwell = 12,
    stopAt = [], startAt, direction = 1, yOffset = 0, loop = false,
  } = {}) {
    const total = curve.getLength();
    const train = monorailTrain({ cars });
    const group = new THREE.Group(); group.name = 'monorail-service';
    const carGroups = train.userData.carGroups;
    for (const car of carGroups) group.add(car); // reparent: cars articulate
    const half = (cars - 1) * train.userData.carSpacing / 2;
    const stops = [...stopAt].filter(d => d > half + 2 && d < total - half - 2).sort((a, b) => a - b);
    let dist = startAt !== undefined ? startAt : total * .32;
    let dir = direction >= 0 ? 1 : -1, speed = 0, dwellT = 0, state = 'run';
    let servedStop = null, paused = false;
    const place = () => {
      carGroups.forEach((car, i) => {
        const d = dist + (half - i * train.userData.carSpacing);
        const u = loop ? ((d % total) + total) % total / total
          : Math.min(1, Math.max(0, d / total));
        const p = curve.getPointAt(u), tan = curve.getTangentAt(u);
        car.position.set(p.x, p.y + yOffset, p.z);
        car.rotation.y = Math.atan2(tan.x, tan.z) + (dir > 0 ? Math.PI : 0);
        // banking from curvature ahead/behind, scaled by speed
        const u2 = Math.min(1, Math.max(0, u + dir * 14 / total));
        const tan2 = curve.getTangentAt(u2);
        let dAng = Math.atan2(tan2.x, tan2.z) - Math.atan2(tan.x, tan.z);
        dAng = Math.atan2(Math.sin(dAng), Math.cos(dAng));
        car.rotation.z = THREE.MathUtils.clamp(-dAng * speed * speed * .004, -.05, .05);
      });
    };
    const nextStopAhead = () => {
      let best = null, bestGap = Infinity;
      const candidates = loop ? stops : [half + 1, ...stops, total - half - 1];
      for (const s of candidates) {
        let gap = (s - dist) * dir;
        if (loop && gap < -1) gap += total;
        if (gap > .4 && gap < bestGap) { bestGap = gap; best = s; }
      }
      return best === null ? null : { at: best, gap: bestGap, terminus: !loop && !stops.includes(best) };
    };
    function update(dt) {
      if (paused || dt <= 0) return { distance: dist, speed, direction: dir, state };
      if (state === 'dwell') {
        dwellT -= dt;
        if (dwellT <= 0) {
          if (servedStop && servedStop.terminus) { dir = -dir; train.userData.setLights(dir); }
          servedStop = null; state = 'run';
        }
      } else {
        const nxt = nextStopAhead();
        const brakeDist = speed * speed / (2 * accel) + 1.2;
        if (nxt && nxt.gap <= Math.max(brakeDist, .5)) {
          // ease into the stop: speed capped by remaining distance
          speed = Math.min(speed, Math.sqrt(2 * accel * Math.max(0, nxt.gap - .3)));
          speed = Math.max(nxt.gap > .5 ? .35 : 0, speed - accel * dt); // creep, never stall short
          state = 'brake';
          if (nxt.gap < .45 || (speed < .12 && nxt.gap < 2.5)) {
            dist = nxt.at; speed = 0; state = 'dwell';
            dwellT = nxt.terminus ? endDwell : dwell;
            servedStop = nxt;
          }
        } else {
          speed = Math.min(maxSpeed, speed + accel * dt);
          state = 'run';
        }
        if (state !== 'dwell') {
          dist += dir * speed * dt;
          if (loop) dist = ((dist % total) + total) % total;
          else dist = Math.min(total - half - .5, Math.max(half + .5, dist));
        }
      }
      place();
      return { distance: dist, speed, direction: dir, state, nextStop: nextStopAhead() };
    }
    train.userData.setLights(dir);
    place();
    return {
      group, train, update, curve, length: total, stops,
      get state() { return state; },
      get distance() { return dist; },
      get speed() { return speed; },
      get direction() { return dir; },
      setPaused(v) { paused = !!v; },
      setMaxSpeed(v) { maxSpeed = Math.max(0, v); },
      jumpTo(d, direction) { dist = d; speed = 0; state = 'run'; servedStop = null;
        if (direction) { dir = direction >= 0 ? 1 : -1; train.userData.setLights(dir); } place(); },
    };
  }

  // ================= Flags & banners =================
  // Jalur Gemilang on a divider pole, cloth given a frozen wave.
  function malaysianFlag({ poleH = 6.4, flagW = 1.9 } = {}) {
    const g = new THREE.Group(); g.name = 'jalur-gemilang';
    cyl(g, .035, .05, poleH, M.steel, 0, poleH / 2, 0, 8);
    cyl(g, .16, .2, .5, M.concreteDark, 0, .25, 0, 12); // base collar
    cyl(g, .07, .07, .18, M.steelDark, 0, 1.05, 0, 10); // cleat band
    const finial = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), M.yellow);
    finial.position.y = poleH + .08; g.add(finial);
    // halyard rope down the pole face
    strut(g, V3(.055, poleH - .1, 0), V3(.055, 1.1, 0), .018, M.cream);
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
    // two printed faces back to back, so the text reads correctly from
    // BOTH sides of the road (a single DoubleSide plane mirrors it)
    const clothM = cachedSkin('banner|' + text, () => new THREE.MeshStandardMaterial({
      map: bannerTexture(text), roughness: .9,
    }));
    for (const sz of [-1, 1]) {
      const cloth = new THREE.Mesh(geo, clothM);
      cloth.position.set(.58, poleH - .32 - bannerH / 2, sz * .012);
      if (sz < 0) cloth.rotation.y = Math.PI;
      cloth.castShadow = true; cloth.name = 'banner-cloth'; g.add(cloth);
    }
    box(g, bw + .06, .07, .07, M.steelDark, .58, poleH - .3, 0); // top bar
    box(g, bw + .06, .06, .06, M.steelDark, .58, poleH - .34 - bannerH, 0); // bottom bar
    for (const bx of [.58 - bw / 2, .58 + bw / 2]) { // bracket finials
      const ball = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), M.yellow);
      ball.position.set(bx, poleH - .22, 0); g.add(ball);
    }
    cyl(g, .17, .21, .45, M.concreteDark, 0, .22, 0, 12); // base collar
    return g;
  }
  // Feather / teardrop flag: curved blade profile on a flex pole + base.
  function featherFlag({ text = 'VISIT KL', colors, height = 3.9 } = {}) {
    const g = new THREE.Group(); g.name = 'feather-flag';
    const cols = colors || pick([['#b91c1c', '#ef4444'], ['#1d6fb8', '#0ea5e9'], ['#b45309', '#f2b705'], ['#14532d', '#2e9e6b'], ['#9d2468', '#e77fa2']]);
    cyl(g, .3, .36, .14, M.black, 0, .07, 0, 14); // weighted base
    cyl(g, .09, .11, .3, M.steelDark, 0, .26, 0, 10); // pole socket
    box(g, .5, .05, .5, M.black, 0, .025, 0); // cross-foot plate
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
    monorailService, mergeStatic,
    malaysianFlag, verticalBanner, featherFlag,
    flagTexture, bannerTexture, featherTexture, adWrapTexture,
    concreteTexture, diagonalStainTexture, stainlessFacadeTexture, darkTowerTexture,
    beamSideTexture, parapetTexture, tactileTexture,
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
export const monorailService = (THREE, opts) => createLandmarks(THREE).monorailService(opts);
export const malaysianFlag = (THREE, opts) => createLandmarks(THREE).malaysianFlag(opts);
export const verticalBanner = (THREE, opts) => createLandmarks(THREE).verticalBanner(opts);
export const featherFlag = (THREE, opts) => createLandmarks(THREE).featherFlag(opts);
export const flagTexture = THREE => createLandmarks(THREE).flagTexture();
export const bannerTexture = (THREE, text) => createLandmarks(THREE).bannerTexture(text);
