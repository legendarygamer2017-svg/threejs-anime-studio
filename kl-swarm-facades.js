// kl-swarm-facades.js — richer KL facade / shopfront kit (swarm lane 1/7).
// Reference mood: Jalan Sultan Ismail / Bukit Bintang / KLCC / Pavilion street
// level — weathered cream shophouses with louvres + AC rows, charcoal glass
// with red banners, beige punched-window offices over a five-foot-way,
// Pavilion grey stone + champagne-gold bays, KLCC stainless fins over dark
// glass, luxury-mall glass/stone, trilingual fascia signs, LED screen art.
// All procedural canvas textures, no external assets, no trademarks beyond
// generic place names already used by the city library.
//
// DROP-IN CONTRACT (matches kl-osm-city-library.js UVs exactly):
//   upper facades : tile = 12 m wide x 3.2 m tall  -> uv u=len/12, v=y/3.2
//   shopfronts    : tile = 15 m wide x 4.6 m tall  -> uv u=len/15, v=0..1
//   awnings       : tile = 3 m wide                -> uv u=len/3,  v=0..1
//   signs / LED   : non-repeating, uv 0..1 (one quad per sign/screen)
// Repeat lives in the UVs, never in texture.repeat, so one shared material
// serves every merged bucket. uvScale(kind,len,h) returns [u,v] if needed.
//
// Usage:
//   import { createFacadeKit } from './kl-swarm-facades.js';
//   const kit = createFacadeKit(THREE, { seed: 26 });
//   facadeMats = kit.materials.facades;        // 10 drop-in bucket materials
//   shopsMats  = kit.materials.shopfronts;     // 6 drop-in shopfront buckets
//   awningMat  = kit.materials.awningRed;      // + uv u=len/3 on awning quads
//   signMat    = kit.signMaterial(3);          // or kit.materials.signs[i]
//   ledMat     = kit.ledMaterial('skyline');   // emissive, map===emissiveMap

export const FACADE_TILE_METRES = Object.freeze({
  shophouseCream: [12, 3.2], shophouseSage: [12, 3.2], shophouseRose: [12, 3.2],
  shophouseOchre: [12, 3.2], charcoalGlass: [12, 3.2], beigeOffice: [12, 3.2],
  pavilionStone: [12, 3.2], klccFins: [12, 3.2], luxuryMall: [12, 3.2],
  glassCurtain: [12, 3.2],
  shophouseGround: [15, 4.6], fiveFootWay: [15, 4.6], kopitiam: [15, 4.6],
  mart24: [15, 4.6], luxuryRetail: [15, 4.6], rollerShutter: [15, 4.6],
  awningRed: [3, 1.6], awningTeal: [3, 1.6], awningGold: [3, 1.6],
});

// Generic trilingual fascia catalogue: [main, sub, bg, fg, accent]
export const SIGN_CATALOG = Object.freeze([
  ['KEDAI KOPI', '咖啡店 · COFFEE SHOP', '#5b2d1e', '#ffe9c4', '#c8452c'],
  ['NASI KANDAR', '槟城扁担饭 · 24 JAM', '#14532d', '#ffffff', '#f2c230'],
  ['FARMASI', '药房 · PHARMACY', '#0e5a6d', '#ffffff', '#7fd4c1'],
  ['MART 24', '便利店 · KEDAI SERBANEKA', '#8c1d40', '#ffffff', '#ffb340'],
  ['MEE TARIK', '兰州拉面 · HAND-PULLED NOODLES', '#7a1f1f', '#ffe9c4', '#f2c230'],
  ['BAKERI & KAFE', '面包咖啡 · BAKERY CAFE', '#54406e', '#fff3d6', '#e8a2c0'],
  ['HOTEL SERI', '酒店 · BILIK SEWA', '#274b5c', '#ffe9c4', '#c9a44a'],
  ['KEDAI EMAS', '金店 · GOLD & JEWELLERY', '#2b2118', '#f6d98a', '#c9a44a'],
  ['RESTORAN', '茶餐室 · MAKANAN TEMPATAN', '#20506e', '#ffffff', '#ff8c42'],
  ['SALON & SPA', '美容院 · KECANTIKAN', '#6e2f4e', '#ffe4f0', '#e8a2c0'],
  ['BUKU & ALAT TULIS', '书店文具 · BOOKS', '#33526e', '#ffffff', '#7fb3d5'],
  ['PAVILION', '柏威年广场 · KUALA LUMPUR', '#232323', '#f6e3b4', '#c9a44a'],
]);

export const LED_THEMES = Object.freeze(['skyline', 'towers', 'sale', 'food', 'monorail']);

export function createFacadeKit(THREE, helpers = {}) {
  const seed = helpers.seed ?? 26;
  const anisotropy = helpers.anisotropy ?? 8;
  let s = (seed * 9301 + 49297) >>> 0;
  const rnd = (a = 1, b) => { // mulberry-ish, deterministic per kit
    s = (s + 0x6D2B79F5) >>> 0; let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return b === undefined ? r * a : a + r * (b - a);
  };
  const pick = arr => arr[Math.floor(rnd(arr.length)) % arr.length];
  const makeCanvas = helpers.createCanvas || ((w, h) => {
    if (typeof document === 'undefined') throw new Error('kl-swarm-facades: pass helpers.createCanvas outside the browser');
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  });

  const owned = []; // textures/materials for dispose()
  function tex(w, h, draw, { repeat = true } = {}) {
    const c = makeCanvas(w, h); draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy;
    owned.push(t); return t;
  }
  function mat(map, opts = {}) {
    const { bump, bumpScale, ...rest } = opts;
    const m = new THREE.MeshStandardMaterial({ map, roughness: .88, metalness: .02, ...rest });
    if (bump !== false && !rest.emissiveMap) { // cheap relief from luminance
      const b = map.clone(); b.colorSpace = THREE.NoColorSpace; b.needsUpdate = true;
      m.bumpMap = b; m.bumpScale = bumpScale ?? .6; owned.push(b);
    }
    owned.push(m); return m;
  }

  // ---------- shared paint primitives ----------
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const grad = (g, x0, y0, x1, y1, stops) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    for (const [o, c] of stops) gr.addColorStop(o, c); return gr;
  };
  function grain(g, w, h, n, cols, aMax = .12, sz = 3) {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = rnd(aMax); g.fillStyle = pick(cols);
      g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1);
    }
    g.globalAlpha = 1;
  }
  function streaks(g, w, h, n, col = 'rgba(64,52,36,', yMax = .45) {
    for (let i = 0; i < n; i++) {
      const x = rnd(w), y = rnd(h * yMax), len = rnd(40, h * .75), wd = rnd(2, 9);
      g.fillStyle = grad(g, 0, y, 0, y + len, [[0, col + rnd(.18, .4) + ')'], [1, col + '0)']]);
      g.fillRect(x, y, wd, len);
    }
  }
  function peeling(g, w, h, n, under = ['rgba(150,118,84,.55)', 'rgba(122,84,58,.5)', 'rgba(176,152,116,.5)']) {
    for (let i = 0; i < n; i++) { // irregular exposed-plaster patches + curled edge
      const x = rnd(w), y = rnd(h), rw = rnd(16, 74), rh = rnd(8, 34);
      g.fillStyle = pick(under); g.beginPath();
      g.moveTo(x, y);
      for (let k = 1; k <= 6; k++) g.lineTo(x + rw * k / 6, y + rnd(-rh * .4, rh * .4));
      for (let k = 6; k >= 0; k--) g.lineTo(x + rw * k / 6, y + rh + rnd(-rh * .4, rh * .4));
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,250,235,.5)'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
    }
  }
  function mossAndGrime(g, w, h) {
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(84,104,56,${rnd(.12, .34)})`; g.beginPath();
      g.ellipse(rnd(w), h - rnd(44), rnd(10, 42), rnd(5, 16), 0, 0, 7); g.fill();
    }
    g.fillStyle = grad(g, 0, h - 52, 0, h, [[0, 'rgba(24,18,10,0)'], [1, 'rgba(24,18,10,.38)']]);
    g.fillRect(0, h - 52, w, 52);
  }
  function cracks(g, w, h, n) {
    g.strokeStyle = 'rgba(70,58,42,.55)'; g.lineWidth = 1.4;
    for (let i = 0; i < n; i++) {
      let x = rnd(w), y = rnd(h * .5); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += rnd(-16, 16); y += rnd(10, 30); g.lineTo(x, y); }
      g.stroke();
    }
    g.lineWidth = 1;
  }
  // Glass pane: sky gradient, diagonal skyline reflection, optional curtain/blinds/lit
  function glass(g, x, y, w, h, { lit = false, curtain = 0, blinds = false, dark = false } = {}) {
    g.fillStyle = lit
      ? grad(g, x, y, x, y + h, [[0, '#ffe3a1'], [.55, '#eebd72'], [1, '#b9833f']])
      : grad(g, x, y, x + w, y + h, dark
        ? [[0, '#3d5566'], [.4, '#18262f'], [1, '#0d161d']]
        : [[0, '#cfe6f2'], [.38, '#7fa6ba'], [.72, '#46687e'], [1, '#2c4658']]);
    g.fillRect(x, y, w, h);
    if (!lit) { // reflected opposite rooftops, low in the pane
      g.fillStyle = 'rgba(18,30,40,.35)';
      let bx = x; while (bx < x + w) { const bw = rnd(12, 34); g.fillRect(bx, y + h - rnd(h * .12, h * .4), bw, h); bx += bw + 2; }
      g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); // sky slash
      g.moveTo(x + w * .08, y + h); g.lineTo(x + w * .52, y); g.lineTo(x + w * .78, y); g.lineTo(x + w * .34, y + h);
      g.closePath(); g.fill();
    }
    if (curtain > 0) {
      g.fillStyle = 'rgba(244,238,222,.92)'; g.fillRect(x, y, w * curtain, h);
      g.fillStyle = 'rgba(160,148,124,.5)';
      for (let cx = x + 5; cx < x + w * curtain; cx += 9) g.fillRect(cx, y, 3, h);
    }
    if (blinds) {
      g.fillStyle = 'rgba(226,222,210,.85)';
      for (let by = y + 4; by < y + h * .72; by += 8) g.fillRect(x, by, w, 4);
    }
    g.strokeStyle = 'rgba(16,20,24,.65)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.lineWidth = 1;
  }
  function acUnit(g, x, y, w = 52, h = 34) { // wall split unit: fan grille, vents, rust drip
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 3, y + 4, w, h);
    g.fillStyle = grad(g, x, y, x, y + h, [[0, '#e6e4da'], [1, '#b9b6aa']]); g.fillRect(x, y, w, h);
    g.strokeStyle = '#8d8a7e'; g.strokeRect(x, y, w, h);
    g.strokeStyle = 'rgba(90,90,84,.8)';
    for (let r = 4; r < h * .42; r += 4) { g.beginPath(); g.arc(x + w * .34, y + h / 2, r, 0, 7); g.stroke(); }
    g.fillStyle = '#6d6a60'; g.beginPath(); g.arc(x + w * .34, y + h / 2, 3.5, 0, 7); g.fill();
    g.fillStyle = 'rgba(90,90,84,.75)';
    for (let k = 0; k < 4; k++) g.fillRect(x + w * .62, y + 6 + k * 7, w * .3, 3);
    g.fillStyle = grad(g, 0, y + h, 0, y + h + 34, [[0, 'rgba(146,84,40,.5)'], [1, 'rgba(146,84,40,0)']]);
    g.fillRect(x + w * .2, y + h, 7, 34); // condensate/rust streak
    g.strokeStyle = 'rgba(60,58,52,.8)'; g.beginPath(); // refrigerant pipe
    g.moveTo(x + w, y + h * .7); g.lineTo(x + w + 14, y + h * .7); g.lineTo(x + w + 14, y + h + 16); g.stroke();
  }
  function louvres(g, x, y, w, h, col = '#4a3b28') {
    R(g, x, y, w, h, '#241b10');
    for (let ly = y + 3; ly < y + h - 2; ly += 7) {
      g.fillStyle = grad(g, 0, ly, 0, ly + 6, [[0, col], [1, '#171008']]);
      g.fillRect(x + 2, ly, w - 4, 5);
    }
  }
  function shutter(g, x, y, w, h, { open = 0, col = '#9aa0a4' } = {}) { // roller shutter
    const sh = h * (1 - open);
    g.fillStyle = grad(g, x, y, x + w, y, [[0, '#7c8287'], [.5, col], [1, '#6d7378']]);
    g.fillRect(x, y, w, sh);
    for (let sy = y + 4; sy < y + sh; sy += 11) {
      R(g, x, sy, w, 2, 'rgba(40,44,48,.55)'); R(g, x, sy + 2, w, 2, 'rgba(255,255,255,.28)');
    }
    R(g, x, y + sh - 12, w, 12, '#565c61'); // bottom bar
    R(g, x + w / 2 - 16, y + sh - 26, 32, 15, '#3c4146'); // lock plate
    for (let i = 0; i < 260; i++) { g.globalAlpha = rnd(.2); g.fillStyle = pick(['#5a4a34', '#2e3236']); g.fillRect(x + rnd(w), y + rnd(sh), 3, 3); } g.globalAlpha = 1;
    g.save(); g.translate(x, y); // scuffs local to shutter
    g.strokeStyle = 'rgba(50,42,30,.4)';
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(rnd(w), sh - rnd(50)); g.lineTo(rnd(w), sh - rnd(8)); g.stroke(); }
    g.restore();
  }
  function fitText(g, text, x, y, maxW, px, weight = 900, family = 'sans-serif') {
    let size = px;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = `${weight} ${size}px ${family}`; size -= 2; } while (g.measureText(text).width > maxW && size > 10);
    g.fillText(text, x, y);
  }
  function fascia(g, x, y, w, h, [main, sub, bg, fg, accent]) {
    R(g, x, y, w, h, bg);
    R(g, x, y + h - 5, w, 5, accent);
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, w, h * .32); // sun sheen
    g.fillStyle = fg; fitText(g, main, x + w / 2, y + h * .38, w - 28, h * .52);
    g.globalAlpha = .92; fitText(g, sub, x + w / 2, y + h * .76, w - 28, h * .3, 700); g.globalAlpha = 1;
  }

  // ---------- upper facades: 1024x288 = 12 m x 3.2 m, 4 bays ----------
  const FW = 1024, FH = 288, BAY = FW / 4;
  function shophouseTex(base, trim, shutterCol) {
    return tex(FW, FH, (g, w, h) => {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, base], [1, shade(base, -26)]]); g.fillRect(0, 0, w, h);
      grain(g, w, h, 2600, ['#8a7350', '#fff6e0', '#5e4c32'], .1, 3);
      R(g, 0, 0, w, 16, trim); R(g, 0, 16, w, 5, 'rgba(70,54,34,.55)');       // cornice
      R(g, 0, h - 20, w, 8, trim); R(g, 0, h - 12, w, 12, 'rgba(60,46,28,.5)'); // string course
      for (let i = 0; i <= 4; i++) { // pilasters between bays (wrap-safe at edges)
        const x = i * BAY - 13;
        g.fillStyle = grad(g, x, 0, x + 26, 0, [[0, shade(base, -34)], [.5, shade(base, 14)], [1, shade(base, -34)]]);
        g.fillRect(x, 0, 26, h); R(g, x, 20, 26, 10, trim); R(g, x, h - 34, 26, 10, trim);
      }
      for (let i = 0; i < 4; i++) {
        const bx = i * BAY, x = bx + 52, ww = 152, y = 38, wh = 196;
        R(g, x - 12, y - 12, ww + 24, wh + 24, trim);                        // architrave
        R(g, x - 6, y - 6, ww + 12, wh + 12, 'rgba(52,40,24,.85)');          // reveal shadow
        louvres(g, x, y, ww, 44, shutterCol);                                // timber louvre transom
        glass(g, x, y + 48, ww, wh - 48, { lit: rnd() < .16, curtain: rnd() < .55 ? rnd(.3, .62) : 0 });
        g.strokeStyle = 'rgba(40,30,18,.9)'; g.lineWidth = 4;                // casement mullions
        g.beginPath(); g.moveTo(x + ww / 2, y + 48); g.lineTo(x + ww / 2, y + wh);
        g.moveTo(x, y + 48 + (wh - 48) / 2); g.lineTo(x + ww, y + 48 + (wh - 48) / 2); g.stroke(); g.lineWidth = 1;
        for (const sx of [bx + 18, bx + BAY - 44]) louvres(g, sx, y + 6, 26, wh - 12, shutterCol); // side shutters
        R(g, x - 16, y + wh + 12, ww + 32, 9, trim);                         // sill
        streaks(g, w, h, 3); // (global rain streaks layered below too)
        if (rnd() < .85) acUnit(g, bx + rnd(24, 60), y + wh + 26, 54, 36);   // AC row under sills
        if (rnd() < .5) acUnit(g, bx + BAY - 92, y + wh + 26, 46, 32);
      }
      peeling(g, w, h, 20); cracks(g, w, h, 7); streaks(g, w, h, 30);
      // one exposed-brick patch
      const px = rnd(w - 120), py = rnd(h * .55);
      for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 6; rx++)
        R(g, px + rx * 19 + (ry % 2) * 9, py + ry * 11, 17, 9, pick(['#9a5b47', '#8a4f3c', '#a86a50']));
      mossAndGrime(g, w, h);
    });
  }
  function shade(hex, amt) { // hex -> shifted hex
    const n = parseInt(hex.slice(1), 16);
    const c = v => Math.max(0, Math.min(255, v + amt));
    return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const charcoalTex = tex(FW, FH, (g, w, h) => {
    R(g, 0, 0, w, h, '#2e3237');
    for (let x = 0; x < w; x += 64) { // glass panels between vertical mullions
      glass(g, x + 5, 14, 54, h - 34, { dark: true, lit: rnd() < .06, blinds: rnd() < .3 });
      g.fillStyle = grad(g, x, 0, x + 8, 0, [[0, '#14171a'], [.5, '#8f979e'], [1, '#22262a']]);
      g.fillRect(x, 0, 8, h); // mullion fin highlight
    }
    R(g, 0, 0, w, 12, '#454b52'); R(g, 0, h - 18, w, 18, '#1d2024'); // slab bands
    R(g, 0, h - 20, w, 3, 'rgba(255,255,255,.22)');
    // red vertical banner, one per 12 m tile (Bukit Bintang mall frontage)
    const bx = BAY * 2 + 78;
    g.fillStyle = grad(g, bx, 0, bx + 74, 0, [[0, '#8f1414'], [.5, '#c22e2e'], [1, '#7d1010']]);
    g.fillRect(bx, 6, 74, h - 12);
    g.strokeStyle = '#f2c230'; g.lineWidth = 3; g.strokeRect(bx + 5, 11, 64, h - 22); g.lineWidth = 1;
    g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    '武吉免登'.split('').forEach((ch, i) => { g.font = '900 40px sans-serif'; g.fillText(ch, bx + 37, 48 + i * 52); });
    g.font = '900 21px sans-serif'; g.fillText('SALE', bx + 37, h - 34);
    grain(g, w, h, 700, ['#000', '#aeb8bf'], .08, 2);
  });
  const beigeOfficeTex = tex(FW, FH, (g, w, h) => {
    g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#d8c9a8'], [1, '#b7a37e']]); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,102,72,.45)'; // stone panel joints
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 72) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    grain(g, w, h, 1800, ['#8a7350', '#fff2d8'], .09, 3);
    for (let i = 0; i < 4; i++) { // punched windows, deep reveals
      const x = i * BAY + 58, y = 44, ww = 140, wh = 168;
      R(g, x - 14, y - 14, ww + 28, wh + 28, '#e9dcbc');
      R(g, x - 8, y - 8, ww + 16, 14, 'rgba(50,40,24,.75)');   // head shadow
      R(g, x - 8, y - 8, 12, wh + 16, 'rgba(50,40,24,.5)');    // jamb shadow
      glass(g, x, y, ww, wh, { lit: rnd() < .2, blinds: rnd() < .55, curtain: rnd() < .3 ? .4 : 0 });
      g.strokeStyle = '#3a3428'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke(); g.lineWidth = 1;
      R(g, x - 18, y + wh + 14, ww + 36, 10, '#cbb98f'); // sill
      if (rnd() < .7) acUnit(g, x + ww - 58, y + wh + 30, 52, 34);
      streaks(g, w, h, 2);
    }
    R(g, 0, h - 16, w, 16, 'rgba(70,56,36,.55)');
    peeling(g, w, h, 8); streaks(g, w, h, 16); mossAndGrime(g, w, h);
  });
  const pavilionTex = tex(FW, FH, (g, w, h) => {
    g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#8d8d90'], [1, '#66666a']]); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(38,38,42,.6)'; g.lineWidth = 2; // grey stone joints
    for (let x = 0; x <= w; x += 86) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 58) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.lineWidth = 1; grain(g, w, h, 2200, ['#55555a', '#b8b8bc', '#7a7a7e'], .14, 2);
    for (let i = 0; i < 4; i++) { // champagne-gold framed bays, tall dark glass
      const bx = i * BAY, x = bx + 52, ww = BAY - 104, y = 22, wh = h - 44;
      g.fillStyle = grad(g, x - 10, 0, x + ww + 10, 0,
        [[0, '#8a6d34'], [.18, '#e6c887'], [.5, '#b08d4a'], [.82, '#f0d9a0'], [1, '#8a6d34']]);
      g.fillRect(x - 10, y - 10, ww + 20, wh + 20); // gold bay frame
      glass(g, x, y, ww, wh, { dark: true, lit: rnd() < .12 });
      g.fillStyle = 'rgba(255,214,140,.10)'; g.fillRect(x, y + wh * .7, ww, wh * .3); // mall glow
      g.strokeStyle = 'rgba(230,200,135,.85)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke(); g.lineWidth = 1;
      R(g, bx + 6, 0, 5, h, 'rgba(230,200,135,.55)'); // gold pinstripe on stone pier
    }
    R(g, 0, 0, w, 8, '#4c4c50'); R(g, 0, h - 10, w, 10, '#3c3c40');
  });
  const klccTex = tex(FW, FH, (g, w, h) => {
    R(g, 0, 0, w, h, '#101a22');
    for (let x = 0; x < w; x += 56) { // dark glass cells
      glass(g, x + 8, 16, 42, h - 32, { dark: true, lit: rnd() < .08 });
    }
    for (let x = 0; x <= w; x += 56) { // curved stainless fins: bright spine, shaded flanks
      g.fillStyle = grad(g, x - 8, 0, x + 9, 0,
        [[0, 'rgba(70,84,94,0)'], [.32, '#5d6d78'], [.5, '#e8f0f4'], [.68, '#93a5b1'], [1, 'rgba(70,84,94,0)']]);
      g.fillRect(x - 8, 0, 17, h);
    }
    R(g, 0, 0, w, 14, grad(g, 0, 0, 0, 14, [[0, '#d7e2e8'], [1, '#7d8f9b']])); // floor band
    R(g, 0, h - 14, w, 14, grad(g, 0, h - 14, 0, h, [[0, '#93a5b1'], [1, '#54656f']]));
    g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); // broad sky reflection
    g.moveTo(w * .12, h); g.lineTo(w * .42, 0); g.lineTo(w * .6, 0); g.lineTo(w * .3, h); g.closePath(); g.fill();
  });
  const luxuryMallTex = tex(FW, FH, (g, w, h) => {
    g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#cfc8ba'], [1, '#a89f8d']]); g.fillRect(0, 0, w, h);
    grain(g, w, h, 1400, ['#8d8471', '#efe9da'], .1, 2);
    for (let i = 0; i < 2; i++) { // two wide storefront-height bays per tile
      const x = i * 512 + 30, ww = 452, y = 26, wh = h - 52;
      R(g, x - 12, y - 12, ww + 24, wh + 24, '#3a352c');
      R(g, x - 6, y - 6, ww + 12, wh + 12, '#c9a44a'); // gold trim
      g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#232f3a'], [.5, '#3e362c'], [1, '#66522f']]);
      g.fillRect(x, y, ww, wh); // warm interior behind glass
      for (let k = 0; k < 5; k++) { // display plinths / mannequin silhouettes
        const mx = x + 46 + k * 86;
        g.fillStyle = 'rgba(20,16,12,.72)';
        g.beginPath(); g.arc(mx, y + wh * .34, 11, 0, 7); g.fill();
        g.fillRect(mx - 8, y + wh * .4, 16, wh * .34);
        R(g, mx - 24, y + wh * .78, 48, 8, 'rgba(240,220,180,.8)');
      }
      for (let k = 0; k < 7; k++) R(g, x + 30 + k * 62, y + 16, 34, 5, 'rgba(255,226,160,.95)'); // ceiling spots
      g.fillStyle = 'rgba(190,220,240,.2)'; g.beginPath();
      g.moveTo(x + 30, y + wh); g.lineTo(x + ww * .45, y); g.lineTo(x + ww * .66, y); g.lineTo(x + ww * .24, y + wh);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(20,18,14,.8)'; g.lineWidth = 4;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + ww * k / 4, y); g.lineTo(x + ww * k / 4, y + wh); g.stroke(); }
      g.lineWidth = 1;
    }
    R(g, 0, 0, w, 10, '#8d8471'); R(g, 0, h - 12, w, 12, '#6d6455');
  });
  const glassCurtainTex = tex(FW, FH, (g, w, h) => {
    R(g, 0, 0, w, h, '#22333f');
    for (let x = 0; x < w; x += 86) {
      glass(g, x + 4, 12, 78, h - 24, { lit: rnd() < .18, blinds: rnd() < .35 });
      R(g, x, 0, 6, h, '#9fb4c0');
    }
    R(g, 0, 0, w, 10, '#c3d2db'); R(g, 0, h - 12, w, 12, '#5d707c');
  });

  // ---------- ground / shopfronts: 1024x320 = 15 m x 4.6 m, 3 bays ----------
  const GW = 1024, GH = 320, GB = GW / 3;
  function shopInterior(g, x, y, w, h, warm = true) {
    g.fillStyle = grad(g, x, y, x, y + h, warm
      ? [[0, '#ffe9b8'], [.55, '#d9a45c'], [1, '#7a5527']]
      : [[0, '#e8f2f4'], [.6, '#a9bfc4'], [1, '#5d7076']]);
    g.fillRect(x, y, w, h);
    for (let k = 0; k < 6; k++) R(g, x + 14 + k * (w - 28) / 6, y + 12, 26, 5, 'rgba(255,248,220,.95)');
    g.fillStyle = 'rgba(46,32,18,.78)'; // counter / shelving silhouettes
    g.fillRect(x + 10, y + h * .62, w - 20, h * .38);
    for (let k = 0; k < 8; k++) R(g, x + 18 + k * (w - 36) / 8, y + h * .34 + (k % 2) * 14, 18, h * .28, 'rgba(60,42,24,.66)');
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath();
    g.moveTo(x + 8, y + h); g.lineTo(x + w * .42, y); g.lineTo(x + w * .62, y); g.lineTo(x + w * .28, y + h);
    g.closePath(); g.fill();
    g.strokeStyle = '#26221c'; g.lineWidth = 6; g.strokeRect(x, y, w, h); g.lineWidth = 1;
  }
  function groundTex(signIdx, paint) {
    return tex(GW, GH, (g, w, h) => {
      paint(g, w, h);
      fascia(g, 0, 0, w, 64, SIGN_CATALOG[signIdx % SIGN_CATALOG.length]);
      R(g, 0, h - 14, w, 14, 'rgba(24,18,10,.5)');
    });
  }
  const shophouseGroundTex = groundTex(0, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#4a3d2c'); // shaded five-foot-way recess
    for (let i = 0; i < 3; i++) {
      const bx = i * GB;
      if (i === 1) { shutter(g, bx + 34, 92, GB - 68, h - 92, { open: .32 }); shopInterior(g, bx + 34, h - 92, GB - 68, 78); }
      else shopInterior(g, bx + 34, 92, GB - 68, h - 92, i === 0);
      // scalloped striped valance under the fascia
      for (let x = bx + 22; x < bx + GB - 22; x += 26) {
        R(g, x, 64, 13, 30, i % 2 ? '#c8452c' : '#f3e5c8');
        R(g, x + 13, 64, 13, 30, i % 2 ? '#f3e5c8' : '#c8452c');
        g.fillStyle = '#c8452c'; g.beginPath(); g.arc(x + 13, 94, 13, 0, Math.PI); g.fill();
      }
    }
    for (let i = 0; i <= 3; i++) { // five-foot-way columns (wrap-safe)
      const x = i * GB - 17;
      g.fillStyle = grad(g, x, 0, x + 34, 0, [[0, '#8a7350'], [.5, '#e6d9bd'], [1, '#77603f']]);
      g.fillRect(x, 64, 34, h - 64);
      R(g, x - 4, 64, 42, 16, '#d9c9a2'); R(g, x - 4, h - 30, 42, 16, '#b7a37e');
    }
    streaks(g, w, h, 12); mossAndGrime(g, w, h);
  });
  const fiveFootWayTex = groundTex(6, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#3d362b'); // deep arcade shade
    g.fillStyle = grad(g, 0, h - 58, 0, h, [[0, '#6d6455'], [1, '#453e33']]); // tiled walkway hint
    g.fillRect(0, h - 58, w, 58);
    g.strokeStyle = 'rgba(30,26,20,.6)';
    for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 90, h - 58); g.stroke(); }
    for (let i = 0; i < 3; i++) { // lobby glass set back between columns
      const bx = i * GB;
      shopInterior(g, bx + 52, 96, GB - 104, h - 154, false);
      R(g, bx + GB / 2 - 3, 96, 6, h - 154, '#26221c'); // double doors
      R(g, bx + 52, 84, GB - 104, 12, '#c9a44a');
    }
    for (let i = 0; i <= 3; i++) { // square colonnade columns + capitals
      const x = i * GB - 24;
      g.fillStyle = grad(g, x, 0, x + 48, 0, [[0, '#9a8663'], [.45, '#e9dcbc'], [1, '#7d6c4c']]);
      g.fillRect(x, 64, 48, h - 64);
      R(g, x - 7, 64, 62, 18, '#d9c9a2'); R(g, x - 7, h - 26, 62, 18, '#a8926c');
      R(g, x + 6, 96, 36, 54, '#274b5c'); // small tenant plaque
      g.fillStyle = '#ffe9c4'; fitText(g, 'LOBI', x + 24, 116, 34, 17);
      fitText(g, '大堂', x + 24, 138, 34, 17);
    }
    streaks(g, w, h, 10);
  });
  const kopitiamTex = groundTex(0, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#5d4630');
    for (let i = 0; i < 3; i++) {
      const bx = i * GB;
      g.fillStyle = grad(g, bx, 64, bx, h, [[0, '#ffedb8'], [1, '#96683a']]);
      g.fillRect(bx + 16, 80, GB - 32, h - 80); // open front, warm interior
      shutter(g, bx + 16, 80, GB - 32, 54, { open: 0 }); // rolled-up shutter header
      for (let k = 0; k < 3; k++) { // hanging lamps
        const lx = bx + 70 + k * 100;
        R(g, lx, 134, 3, 26, '#3a2c1c');
        g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(lx + 1, 170, 13, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,220,140,.35)'; g.beginPath(); g.arc(lx + 1, 170, 30, 0, 7); g.fill();
      }
      for (let k = 0; k < 3; k++) { // marble tables + stools silhouettes
        const tx = bx + 44 + k * 104;
        R(g, tx, h - 74, 62, 8, '#efe6d2'); R(g, tx + 27, h - 66, 8, 52, '#4a3a28');
        R(g, tx - 16, h - 48, 24, 7, '#7a4a2c'); R(g, tx + 56, h - 48, 24, 7, '#7a4a2c');
        R(g, tx + 12, h - 88, 12, 14, '#c8452c'); R(g, tx + 38, h - 88, 12, 14, '#f3e5c8'); // cups
      }
      R(g, bx + GB - 74, 150, 52, 92, '#2e4a3a'); // menu board
      g.fillStyle = '#fff6e0';
      for (let r2 = 0; r2 < 5; r2++) g.fillRect(bx + GB - 66, 164 + r2 * 15, 36 - (r2 % 3) * 8, 5);
    }
    for (let i = 0; i <= 3; i++) { const x = i * GB - 14; R(g, x, 64, 28, h - 64, '#e0d0aa'); R(g, x, h - 26, 28, 12, '#a8926c'); }
  });
  const martTex = groundTex(3, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#dfe6e4');
    for (let i = 0; i < 3; i++) {
      const bx = i * GB, x = bx + 20, ww = GB - 40, y = 82, wh = h - 82;
      g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#ffffff'], [1, '#c8d4d2']]); g.fillRect(x, y, ww, wh);
      for (let shelf = 0; shelf < 4; shelf++) { // stocked shelves, bright packs
        const sy = y + 34 + shelf * 48;
        R(g, x + 12, sy + 34, ww - 24, 6, '#8d979c');
        for (let px = x + 16; px < x + ww - 34; px += 24)
          R(g, px, sy + rnd(2, 10), 18, 32, pick(['#e8452c', '#f2c230', '#2e8c5a', '#2c6ee8', '#e87ab0', '#ff8c42']));
      }
      g.fillStyle = 'rgba(190,220,240,.28)'; g.beginPath();
      g.moveTo(x + 10, y + wh); g.lineTo(x + ww * .45, y); g.lineTo(x + ww * .64, y); g.lineTo(x + ww * .3, y + wh);
      g.closePath(); g.fill();
      g.strokeStyle = '#33383c'; g.lineWidth = 6; g.strokeRect(x, y, ww, wh); g.lineWidth = 1;
      if (i === 1) { R(g, bx + GB / 2 - 3, y, 6, wh, '#33383c'); R(g, bx + GB / 2 - 34, y + wh * .48, 26, 6, '#c9ced2'); R(g, bx + GB / 2 + 8, y + wh * .48, 26, 6, '#c9ced2'); }
    }
  });
  const luxuryRetailTex = groundTex(11, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#3c3c40'); // Pavilion grey stone podium
    g.strokeStyle = 'rgba(20,20,24,.65)'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 86) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x, h); g.stroke(); }
    g.lineWidth = 1; grain(g, w, h, 1200, ['#2c2c30', '#6a6a6e'], .16, 2);
    for (let i = 0; i < 3; i++) {
      const bx = i * GB, x = bx + 36, ww = GB - 72, y = 92, wh = h - 92;
      g.fillStyle = grad(g, x - 9, 0, x + ww + 9, 0, [[0, '#8a6d34'], [.5, '#f0d9a0'], [1, '#8a6d34']]);
      g.fillRect(x - 9, y - 9, ww + 18, wh + 9);
      g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#241f18'], [.6, '#57493a'], [1, '#96754a']]);
      g.fillRect(x, y, ww, wh);
      const mx = bx + GB / 2; // mannequin + plinth
      g.fillStyle = 'rgba(14,12,10,.85)';
      g.beginPath(); g.arc(mx, y + wh * .3, 14, 0, 7); g.fill();
      g.beginPath(); g.moveTo(mx - 20, y + wh * .82); g.lineTo(mx - 9, y + wh * .38);
      g.lineTo(mx + 9, y + wh * .38); g.lineTo(mx + 20, y + wh * .82); g.closePath(); g.fill();
      R(g, mx - 46, y + wh * .84, 92, 10, '#e6c887');
      for (let k = 0; k < 4; k++) R(g, x + 26 + k * (ww - 52) / 4, y + 14, 30, 5, 'rgba(255,226,160,.95)');
      g.fillStyle = 'rgba(190,220,240,.18)'; g.beginPath();
      g.moveTo(x + 16, y + wh); g.lineTo(x + ww * .5, y); g.lineTo(x + ww * .68, y); g.lineTo(x + ww * .34, y + wh);
      g.closePath(); g.fill();
    }
  });
  const rollerShutterTex = groundTex(10, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#cbb98f');
    peeling(g, w, h, 14); streaks(g, w, h, 18);
    for (let i = 0; i < 3; i++) {
      const bx = i * GB;
      shutter(g, bx + 30, 88, GB - 60, h - 88, { open: i === 2 ? .18 : 0, col: pick(['#9aa0a4', '#8d9296', '#a8a29a']) });
      if (i === 2) shopInterior(g, bx + 30, h - 52, GB - 60, 52);
      R(g, bx + 18, 80, 12, h - 80, '#8a7350'); R(g, bx + GB - 30, 80, 12, h - 80, '#8a7350'); // guide rails
      R(g, bx + GB / 2 - 44, 118, 88, 40, '#f3e5c8'); // faded notice
      g.fillStyle = '#7a2c2c'; fitText(g, i === 1 ? 'TUTUP' : 'SEWA', bx + GB / 2, 132, 80, 24);
      g.fillStyle = '#5d4c34'; fitText(g, i === 1 ? '休息' : '出租', bx + GB / 2, 150, 80, 18, 700);
    }
    mossAndGrime(g, w, h);
  });

  // ---------- awnings: 384x192 = 3 m tile, scalloped valance (alpha) ----------
  function awningTex(c1, c2) {
    return tex(384, 192, (g, w, h) => {
      for (let x = 0; x < w; x += 48) { R(g, x, 0, 24, h, c1); R(g, x + 24, 0, 24, h, c2); }
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, 'rgba(255,255,255,.28)'], [.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.34)']]);
      g.fillRect(0, 0, w, h);
      grain(g, w, h, 500, ['#4a3a28', '#fff6e0'], .1, 2); // sun-fade / dust
      g.globalCompositeOperation = 'destination-out'; // scallop cut-outs
      for (let x = 0; x <= w; x += 48) { g.beginPath(); g.arc(x + 24, h, 24, Math.PI, 0, true); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    });
  }

  // ---------- signs & LED (non-repeating) ----------
  function signTexture(main, sub = '', opts = {}) {
    const entry = typeof main === 'number' ? SIGN_CATALOG[main % SIGN_CATALOG.length]
      : [main, sub, opts.bg || '#274b5c', opts.fg || '#fff8e6', opts.accent || '#c9a44a'];
    return tex(768, 192, (g, w, h) => {
      fascia(g, 0, 0, w, h, entry);
      g.strokeStyle = entry[4]; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 1;
      grain(g, w, h, 350, ['#000', '#fff'], .06, 2);
    }, { repeat: false });
  }
  function signMaterial(main, sub, opts) {
    const t = signTexture(main, sub, opts);
    return mat(t, { roughness: .55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .32, bump: false });
  }
  // Backlit Pavilion-style lettering band (podium, one quad — never tiled)
  const pavilionSignTex = tex(1024, 192, (g, w, h) => {
    R(g, 0, 0, w, h, '#1c1c1e'); grain(g, w, h, 500, ['#3c3c40', '#0e0e10'], .2, 2);
    g.shadowColor = '#f0d9a0'; g.shadowBlur = 26; g.fillStyle = '#f6e3b4';
    fitText(g, 'P A V I L I O N', w / 2, h * .42, w - 90, 92, 700, 'Georgia, serif');
    g.shadowBlur = 12; fitText(g, '柏 威 年 广 场 · K U A L A   L U M P U R', w / 2, h * .78, w - 160, 34, 700);
    g.shadowBlur = 0; R(g, 60, h * .62, w - 120, 3, '#c9a44a');
  }, { repeat: false });

  function ledTexture(title = 'BUKIT BINTANG', sub = 'Kuala Lumpur', theme = 'skyline', palette) {
    const pal = palette || {
      skyline: ['#1e3a8a', '#db2777'], towers: ['#082f3a', '#0891b2'],
      sale: ['#7f1d1d', '#f59e0b'], food: ['#14532d', '#e8452c'], monorail: ['#312e81', '#0ea5e9'],
    }[theme] || ['#1e3a8a', '#db2777'];
    return tex(768, 480, (g, w, h) => {
      g.fillStyle = grad(g, 0, 0, w, h, [[0, pal[0]], [1, pal[1]]]); g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.14)';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rnd(w), rnd(h * .6), rnd(30, 120), 0, 7); g.fill(); }
      g.fillStyle = 'rgba(8,10,24,.82)'; // skyline silhouette
      let x = -10;
      while (x < w) { const bw = rnd(46, 110), bh = rnd(h * .16, h * .42); g.fillRect(x, h - bh, bw, bh); x += bw + rnd(4, 18); }
      g.fillStyle = 'rgba(255,226,160,.95)';
      for (let i = 0; i < 220; i++) g.fillRect(rnd(w), h - rnd(h * .4), 4, 5); // lit windows
      if (theme === 'towers' || theme === 'skyline') { // twin-tower motif
        for (const cx of [w * .68, w * .8]) {
          g.fillStyle = 'rgba(10,16,28,.92)'; g.beginPath();
          g.moveTo(cx - 34, h); g.lineTo(cx - 20, h * .3); g.lineTo(cx, h * .1); g.lineTo(cx + 20, h * .3); g.lineTo(cx + 34, h);
          g.closePath(); g.fill();
          R(g, cx - 2, h * .02, 4, h * .1, 'rgba(10,16,28,.92)');
        }
        R(g, w * .68, h * .52, w * .12, 12, 'rgba(10,16,28,.92)'); // skybridge
      }
      if (theme === 'food') { // steaming bowl
        g.fillStyle = '#fff6e0'; g.beginPath(); g.arc(w * .76, h * .58, 110, 0, Math.PI); g.fill();
        R(g, w * .76 - 128, h * .58 - 14, 256, 16, '#c8452c');
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 9; g.lineCap = 'round';
        for (const dx of [-56, 0, 56]) {
          g.beginPath(); g.moveTo(w * .76 + dx, h * .44);
          g.bezierCurveTo(w * .76 + dx - 26, h * .36, w * .76 + dx + 26, h * .3, w * .76 + dx, h * .2); g.stroke();
        }
        g.lineWidth = 1;
      }
      if (theme === 'monorail') { // elevated beam + train
        R(g, 0, h * .62, w, 16, 'rgba(10,14,28,.9)');
        for (let px = 60; px < w; px += 190) R(g, px, h * .62, 22, h * .38, 'rgba(10,14,28,.9)');
        g.fillStyle = '#f3f6f8'; g.beginPath(); g.roundRect(w * .52, h * .47, 300, 72, 22); g.fill();
        R(g, w * .52, h * .47 + 46, 300, 13, '#e8452c');
        for (let k = 0; k < 6; k++) R(g, w * .52 + 20 + k * 46, h * .47 + 14, 34, 24, '#22333f');
      }
      if (theme === 'sale') {
        g.save(); g.translate(w * .78, h * .4); g.rotate(-.22);
        g.fillStyle = '#f2c230'; g.beginPath();
        for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r2 = k % 2 ? 92 : 128; g.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); }
        g.closePath(); g.fill();
        g.fillStyle = '#7f1d1d'; fitText(g, '70%', 0, -16, 150, 74); fitText(g, 'OFF', 0, 42, 130, 44);
        g.restore();
      }
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.fillStyle = '#ffffff';
      fitText(g, title, w * .38, h * .3, w * .68, 92);
      g.fillStyle = '#ffe9c4'; fitText(g, sub, w * .38, h * .47, w * .62, 40, 700);
      g.shadowBlur = 0;
      g.fillStyle = 'rgba(0,0,0,.16)'; // LED scanlines + vignette
      for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 2);
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, 'rgba(0,0,0,.22)'], [.25, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]);
      g.fillRect(0, 0, w, h);
    }, { repeat: false });
  }
  function ledMaterial(title, sub, theme, palette) {
    const t = ledTexture(title, sub, theme, palette);
    return mat(t, { roughness: .35, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .85, bump: false });
  }

  // ---------- assemble ----------
  const textures = {
    shophouseCream: shophouseTex('#e8dcc0', '#f4ecd8', '#5d4a30'),
    shophouseSage: shophouseTex('#cfd4b8', '#eef0dc', '#44503a'),
    shophouseRose: shophouseTex('#e4c4b2', '#f6e4d4', '#6b4438'),
    shophouseOchre: shophouseTex('#e2c184', '#f4e2ba', '#6b5228'),
    charcoalGlass: charcoalTex, beigeOffice: beigeOfficeTex, pavilionStone: pavilionTex,
    klccFins: klccTex, luxuryMall: luxuryMallTex, glassCurtain: glassCurtainTex,
    shophouseGround: shophouseGroundTex, fiveFootWay: fiveFootWayTex, kopitiam: kopitiamTex,
    mart24: martTex, luxuryRetail: luxuryRetailTex, rollerShutter: rollerShutterTex,
    awningRed: awningTex('#b03a2e', '#f3e5c8'), awningTeal: awningTex('#1e6d64', '#eef3e4'),
    awningGold: awningTex('#c9a44a', '#2c3550'),
    pavilionSign: pavilionSignTex,
  };
  const shopMat = (t, rough = .78) => mat(t, {
    roughness: rough, emissive: 0xffe2b0, emissiveMap: t, emissiveIntensity: .14, bump: false,
  });
  const materials = {
    shophouseCream: mat(textures.shophouseCream),
    shophouseSage: mat(textures.shophouseSage),
    shophouseRose: mat(textures.shophouseRose),
    shophouseOchre: mat(textures.shophouseOchre),
    charcoalGlass: mat(textures.charcoalGlass, { roughness: .34, metalness: .38, bumpScale: .25 }),
    beigeOffice: mat(textures.beigeOffice),
    pavilionStone: mat(textures.pavilionStone, { roughness: .52, metalness: .18, bumpScale: .35 }),
    klccFins: mat(textures.klccFins, { roughness: .3, metalness: .42, bumpScale: .8 }),
    luxuryMall: mat(textures.luxuryMall, { roughness: .38, metalness: .22 }),
    glassCurtain: mat(textures.glassCurtain, { roughness: .26, metalness: .4, bumpScale: .2 }),
    shophouseGround: shopMat(textures.shophouseGround),
    fiveFootWay: shopMat(textures.fiveFootWay, .85),
    kopitiam: shopMat(textures.kopitiam),
    mart24: shopMat(textures.mart24, .5),
    luxuryRetail: shopMat(textures.luxuryRetail, .45),
    rollerShutter: mat(textures.rollerShutter, { roughness: .62, metalness: .35 }),
    awningRed: mat(textures.awningRed, { roughness: .92, side: THREE.DoubleSide, transparent: true, alphaTest: .45, bump: false }),
    awningTeal: mat(textures.awningTeal, { roughness: .92, side: THREE.DoubleSide, transparent: true, alphaTest: .45, bump: false }),
    awningGold: mat(textures.awningGold, { roughness: .92, side: THREE.DoubleSide, transparent: true, alphaTest: .45, bump: false }),
    pavilionSign: mat(textures.pavilionSign, {
      roughness: .5, emissive: 0xffffff, emissiveMap: textures.pavilionSign, emissiveIntensity: .7, bump: false,
    }),
  };
  // Drop-in bucket arrays, same lengths/order spirit as the city library:
  // facades[2] & facades[6] are the tall-tower glass slots it already prefers.
  materials.facades = [
    materials.shophouseCream, materials.beigeOffice, materials.klccFins,
    materials.charcoalGlass, materials.shophouseSage, materials.shophouseRose,
    materials.glassCurtain, materials.shophouseOchre, materials.pavilionStone,
    materials.luxuryMall,
  ];
  materials.shopfronts = [
    materials.shophouseGround, materials.kopitiam, materials.mart24,
    materials.luxuryRetail, materials.fiveFootWay, materials.rollerShutter,
  ];
  materials.awnings = [materials.awningRed, materials.awningTeal, materials.awningGold];
  materials.signs = SIGN_CATALOG.map((_, i) => signMaterial(i));
  textures.signs = materials.signs.map(m => m.map);
  materials.led = [
    ledMaterial('BUKIT BINTANG', 'Pavilion · Lot 10 · Fahrenheit 88', 'skyline'),
    ledMaterial('KLCC', 'Petronas Twin Towers', 'towers'),
    ledMaterial('JUALAN BESAR', '大促销 · Big Sale', 'sale'),
    ledMaterial('MAKANAN KL', '美食 · Street Food', 'food'),
    ledMaterial('KL MONORAIL', '单轨列车 · Bukit Bintang', 'monorail'),
  ];
  textures.led = materials.led.map(m => m.map);

  return {
    materials, textures,
    tileMetres: FACADE_TILE_METRES,
    signCatalog: SIGN_CATALOG, ledThemes: LED_THEMES,
    signTexture, signMaterial, ledTexture, ledMaterial,
    awningTexture: (c1 = '#b03a2e', c2 = '#f3e5c8') => awningTex(c1, c2),
    // [u,v] UV extents for a wall of len x height metres in this kind
    uvScale(kind, len, height) {
      const t = FACADE_TILE_METRES[kind]; if (!t) throw new Error('unknown facade kind: ' + kind);
      return [len / t[0], height / t[1]];
    },
    // tinted clone sharing the texture (per-building variation, same bucket art)
    facadeMaterial(kind, tint = 0xffffff) {
      const base = materials[kind]; if (!base) throw new Error('unknown facade kind: ' + kind);
      const m = base.clone(); m.color = new THREE.Color(tint); owned.push(m); return m;
    },
    dispose() { for (const o of owned.splice(0)) o.dispose?.(); },
  };
}
export default createFacadeKit;
