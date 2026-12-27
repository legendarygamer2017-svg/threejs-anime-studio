// kl-swarm-facades.js — richer KL facade / shopfront kit (swarm lane 1/7).
// Reference mood: Jalan Sultan Ismail / Bukit Bintang / KLCC / Pavilion street
// level — weathered cream shophouses with louvres + AC rows, charcoal glass
// with red banners, beige punched-window offices over a five-foot-way,
// Pavilion grey stone + champagne-gold bays, KLCC stainless fins over dark
// glass, luxury-mall glass/stone, trilingual fascia signs, LED screen art.
// All procedural canvas textures, no external assets, no trademarks beyond
// generic place names already used by the city library.
//
// ROUND 3 (repeat-reduction pass, same contract/count/sizes/APIs):
//   - per-texture sub-seeds derived from helpers.seed, so every texture's
//     random layout is independent (no shared-stream correlation between
//     e.g. the four shophouse colours) and stable if detail is added.
//   - wider pools everywhere: 12 curtain / 9 frame / blind colours, more
//     lit/blind/sheer states, curtain plans incl. blinds + bare glass,
//     per-bay colour washes + window height jitter, banner text/position,
//     awning stripe widths, fascia badge/stripe/sheen variants.
//   - shopfronts: sign triple drawn from a 5-6 sign theme pool per texture
//     (was the same fixed 3 in the same order), shop-kind pools larger
//     than the 3 bays, counter/people/poster/palette variation inside.
//   - denser fine detail in the same canvases: grain counts ~2x, shelf
//     goods smaller/denser, cables/plaques/vents via wallDetail().
// ROUND 2 (variation / depth pass, same contract, same texture count/sizes):
//   - every bay in a tile is a different window type: balcony door, casement
//     with louvre transom, wide slider, recessed loggia / projecting bay —
//     so the 12 m repeat reads as a row of different units, not clones.
//   - window depth: stepped reveals (head/jamb shadow), frame profiles in
//     varied colours, sill shadow cast on the wall, handles, open vents.
//   - curtains/blinds in 6 treatments (sheer, drapes, cafe, roller, roman,
//     venetian at varied heights) and lit windows in warm/cool/TV tones with
//     lamp glow + person/plant silhouettes — never a flat gold slab.
//   - AC units varied in size/age/grille/pipe side, brackets, rust drip;
//     balconies with railings, plants, laundry; setback loggias.
//   - shopfronts: 3 different fascia signs per 15 m tile (was one name
//     repeating), interiors with ceiling-light rows receding, back/side
//     walls, shelves of goods, posters, counters, fridges, people, glow.
//   - random weathering is wrap-aware (drawn at x-w/x+w near edges) so
//     tiles seam cleanly left/right.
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
  const shuffled = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const makeCanvas = helpers.createCanvas || ((w, h) => {
    if (typeof document === 'undefined') throw new Error('kl-swarm-facades: pass helpers.createCanvas outside the browser');
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  });

  const owned = []; // textures/materials for dispose()
  let texSeq = 0;
  function tex(w, h, draw, { repeat = true } = {}) {
    // independent deterministic sub-seed per texture (round 3): layouts do
    // not correlate across textures and do not shift when detail is added
    // to an earlier texture. Same kit seed + same call order = same art.
    s = (((seed | 0) * 9301 + 49297) ^ Math.imul(++texSeq, 2654435761)) >>> 0;
    if (!s) s = 1;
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
  function shade(hex, amt) { // hex -> shifted hex
    const n = parseInt(hex.slice(1), 16);
    const c = v => Math.max(0, Math.min(255, v + amt));
    return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  // Draw fn(x) also at x-w / x+w when near a tile edge, so random decor seams.
  const wrapX = (w, x, fn) => { fn(x); if (x < 110) fn(x + w); if (x > w - 110) fn(x - w); };
  function grain(g, w, h, n, cols, aMax = .12, sz = 3) {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = rnd(aMax); g.fillStyle = pick(cols);
      g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1);
    }
    g.globalAlpha = 1;
  }
  function streaks(g, w, h, n, col = 'rgba(64,52,36,', yMax = .45) {
    for (let i = 0; i < n; i++) {
      const x = rnd(w), y = rnd(h * yMax), len = rnd(40, h * .75), wd = rnd(2, 9), a = rnd(.18, .4);
      wrapX(w, x, xx => {
        g.fillStyle = grad(g, 0, y, 0, y + len, [[0, col + a + ')'], [1, col + '0)']]);
        g.fillRect(xx, y, wd, len);
      });
    }
  }
  function peeling(g, w, h, n, under = ['rgba(150,118,84,.55)', 'rgba(122,84,58,.5)', 'rgba(176,152,116,.5)']) {
    for (let i = 0; i < n; i++) { // irregular exposed-plaster patches + curled edge
      const x = rnd(w), y = rnd(h), rw = rnd(16, 74), rh = rnd(8, 34), col = pick(under);
      const pts = [];
      for (let k = 0; k <= 6; k++) pts.push([rw * k / 6, rnd(-rh * .4, rh * .4)]);
      for (let k = 6; k >= 0; k--) pts.push([rw * k / 6, rh + rnd(-rh * .4, rh * .4)]);
      wrapX(w, x, xx => {
        g.fillStyle = col; g.beginPath();
        pts.forEach(([dx, dy], k) => k ? g.lineTo(xx + dx, y + dy) : g.moveTo(xx + dx, y + dy));
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,250,235,.5)'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
      });
    }
  }
  function mossAndGrime(g, w, h) {
    for (let i = 0; i < 18; i++) {
      const x = rnd(w), y = h - rnd(44), rx = rnd(10, 42), ry = rnd(5, 16), a = rnd(.12, .34);
      wrapX(w, x, xx => {
        g.fillStyle = `rgba(84,104,56,${a})`; g.beginPath();
        g.ellipse(xx, y, rx, ry, 0, 0, 7); g.fill();
      });
    }
    g.fillStyle = grad(g, 0, h - 52, 0, h, [[0, 'rgba(24,18,10,0)'], [1, 'rgba(24,18,10,.38)']]);
    g.fillRect(0, h - 52, w, 52);
  }
  function cracks(g, w, h, n) {
    g.strokeStyle = 'rgba(70,58,42,.55)'; g.lineWidth = 1.4;
    for (let i = 0; i < n; i++) {
      const x0 = rnd(w), y0 = rnd(h * .5), pts = [[0, 0]]; let dx = 0, dy = 0;
      for (let k = 0; k < 6; k++) { dx += rnd(-16, 16); dy += rnd(10, 30); pts.push([dx, dy]); }
      wrapX(w, x0, xx => {
        g.beginPath(); pts.forEach(([px, py], k) => k ? g.lineTo(xx + px, y0 + py) : g.moveTo(xx + px, y0 + py)); g.stroke();
      });
    }
    g.lineWidth = 1;
  }
  function fitText(g, text, x, y, maxW, px, weight = 900, family = 'sans-serif') {
    let size = px;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = `${weight} ${size}px ${family}`; size -= 2; } while (g.measureText(text).width > maxW && size > 10);
    g.fillText(text, x, y);
  }

  // Curtain / blind treatments. type: sheer|drapes|cafe|roller|roman
  function curtains(g, x, y, w, h, type, col = '#f0e6d2', cover = .55) {
    const fold = (fx, fw, a) => { // vertical fold shading across a fabric span
      for (let cx = fx; cx < fx + fw; cx += 7) {
        g.fillStyle = `rgba(90,76,54,${a})`; g.fillRect(cx, y, 3, h);
        g.fillStyle = `rgba(255,252,244,${a * .8})`; g.fillRect(cx + 3, y, 2, h);
      }
    };
    if (type === 'sheer') {
      g.globalAlpha = .82; R(g, x, y, w, h, col); g.globalAlpha = 1; fold(x, w, .16);
      R(g, x, y, w, 5, 'rgba(120,104,78,.6)'); // curtain rod shadow line
    } else if (type === 'drapes') {
      const dw = w * cover / 2 + 8;
      for (const [dx, dir] of [[x, 1], [x + w - dw, -1]]) {
        g.fillStyle = col; g.beginPath(); // gathered panel, tieback pinch
        g.moveTo(dx, y); g.lineTo(dx + dw, y);
        g.quadraticCurveTo(dx + dw * (dir > 0 ? .45 : .55), y + h * .58, dx + dw * .82, y + h);
        g.lineTo(dx, y + h); g.closePath(); g.fill();
        g.save(); g.beginPath(); g.rect(dx, y, dw, h); g.clip(); fold(dx, dw, .3); g.restore();
        R(g, dx, y + h * .56, dw, 5, 'rgba(70,54,34,.45)'); // tieback band
      }
      R(g, x, y, w, 7, shade(col.startsWith('#') ? col : '#f0e6d2', -34)); // pelmet
    } else if (type === 'cafe') { // lower-half cafe curtain on a rod
      const cy = y + h * .48;
      g.globalAlpha = .94; R(g, x, cy, w, h * .52, col); g.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(x, cy, w, h * .52); g.clip();
      for (let cx = x; cx < x + w; cx += 7) { g.fillStyle = 'rgba(90,76,54,.28)'; g.fillRect(cx, cy, 3, h); }
      g.restore();
      R(g, x - 2, cy - 3, w + 4, 4, '#6d5c40');
      for (let cx = x + 6; cx < x + w; cx += 16) R(g, cx, cy, 3, 7, '#6d5c40'); // rings
    } else if (type === 'roller') { // roller blind pulled to `cover` of height
      const bh = h * cover;
      R(g, x, y, w, bh, col);
      g.fillStyle = grad(g, x, y, x + w, y, [[0, 'rgba(70,58,40,.28)'], [.5, 'rgba(255,255,255,.12)'], [1, 'rgba(70,58,40,.28)']]);
      g.fillRect(x, y, w, bh);
      R(g, x, y + bh - 6, w, 6, shade(col.startsWith('#') ? col : '#e8e2d2', -40)); // bottom bar
      R(g, x + w - 12, y + bh, 3, 26, 'rgba(60,50,36,.7)'); // pull cord
      g.fillStyle = 'rgba(60,50,36,.8)'; g.beginPath(); g.arc(x + w - 10, y + bh + 30, 4, 0, 7); g.fill();
    } else if (type === 'roman') { // stacked horizontal folds at the head
      const bh = h * cover;
      R(g, x, y, w, bh, col);
      for (let fy = y + 12; fy < y + bh; fy += 17) {
        R(g, x, fy, w, 4, 'rgba(90,76,54,.4)'); R(g, x, fy + 4, w, 3, 'rgba(255,252,244,.5)');
      }
      g.fillStyle = grad(g, 0, y + bh, 0, y + bh + 16, [[0, 'rgba(40,32,20,.35)'], [1, 'rgba(40,32,20,0)']]);
      g.fillRect(x, y + bh, w, 16); // shadow under the stack
    }
  }
  function blindsPaint(g, x, y, w, h, frac = .7, col = '#e3ded0') { // venetian, varied drop
    const bh = h * frac;
    R(g, x, y, w, bh, 'rgba(52,48,40,.55)'); // dark behind slats
    for (let by = y + 3; by < y + bh - 3; by += 8) {
      g.fillStyle = grad(g, 0, by, 0, by + 6, [[0, col], [1, shade(col, -52)]]);
      g.fillRect(x, by, w, 5);
    }
    R(g, x + w * .16, y, 2, bh, 'rgba(90,84,70,.8)'); R(g, x + w * .82, y, 2, bh, 'rgba(90,84,70,.8)');
    R(g, x, y + bh - 5, w, 5, shade(col, -64)); // bottom rail
  }
  function personSil(g, x, y, s = 1, col = 'rgba(38,28,20,.78)', seated = false) {
    g.fillStyle = col;
    g.beginPath(); g.arc(x, y, 9 * s, 0, 7); g.fill(); // head
    g.beginPath(); // shoulders / torso
    g.moveTo(x - 15 * s, y + (seated ? 34 : 52) * s);
    g.quadraticCurveTo(x - 14 * s, y + 12 * s, x, y + 10 * s);
    g.quadraticCurveTo(x + 14 * s, y + 12 * s, x + 15 * s, y + (seated ? 34 : 52) * s);
    g.closePath(); g.fill();
  }
  function plantPot(g, x, y, s = 1, pot = '#a85f3c') { // y = pot base
    g.fillStyle = pot; g.beginPath();
    g.moveTo(x - 11 * s, y - 16 * s); g.lineTo(x + 11 * s, y - 16 * s);
    g.lineTo(x + 8 * s, y); g.lineTo(x - 8 * s, y); g.closePath(); g.fill();
    R(g, x - 12 * s, y - 20 * s, 24 * s, 5 * s, shade(pot, -26));
    for (let i = 0; i < 9; i++) { // leaves
      const a = -Math.PI / 2 + rnd(-.95, .95), len = rnd(20, 40) * s;
      g.strokeStyle = pick(['#3e6b34', '#54824a', '#2f5527']); g.lineWidth = 3.4 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y - 18 * s);
      g.quadraticCurveTo(x + Math.cos(a) * len * .6, y - 18 * s + Math.sin(a) * len * .7,
        x + Math.cos(a) * len, y - 18 * s + Math.sin(a) * len); g.stroke();
    }
    g.lineWidth = 1;
  }

  // Glass pane v2: lit levels/tones with interior hints, per-pane reflection,
  // curtain/blind treatments, open-vent wedge, inner reveal shadow.
  // opts.lit: 0..1 (true = .85). opts.curtain: legacy 0..1 drapes coverage.
  function glass(g, x, y, w, h, opts = {}) {
    const lit = opts.lit === true ? .85 : (opts.lit || 0);
    const tone = opts.tone || 'warm', reflect = opts.reflect ?? 1;
    if (lit > 0) {
      const pal = { warm: ['#ffedb8', '#eebd72', '#a8742f'], cool: ['#eef6f2', '#bcd4cc', '#6d8a84'], tv: ['#cfe0f4', '#7d9cc4', '#3c5878'] }[tone];
      g.fillStyle = grad(g, x, y, x, y + h, [[0, pal[0]], [.55, pal[1]], [1, pal[2]]]);
      g.fillRect(x, y, w, h);
      g.globalAlpha = .25 + lit * .5; // back-wall picture / shelf line
      R(g, x + w * .12, y + h * .16, w * .3, h * .24, 'rgba(90,64,36,.8)');
      R(g, x + w * .12, y + h * .16, w * .3, 4, 'rgba(255,244,214,.9)');
      R(g, x + w * .58, y + h * .62, w * .36, h * .38, 'rgba(70,50,30,.85)'); // sofa/counter block
      g.globalAlpha = 1;
      const lx = x + w * rnd(.3, .7), ly = y + h * .3; // lamp glow
      const rg = g.createRadialGradient(lx, ly, 2, lx, ly, w * .55);
      rg.addColorStop(0, `rgba(255,246,214,${.75 * lit})`); rg.addColorStop(1, 'rgba(255,246,214,0)');
      g.fillStyle = rg; g.fillRect(x, y, w, h);
      R(g, lx - 7, ly - 12, 14, 12, 'rgba(255,250,230,.95)'); // shade
      R(g, lx - 1, ly, 3, h * .4, 'rgba(70,54,34,.8)');
      if (opts.silhouette === 'person') personSil(g, x + w * rnd(.3, .68), y + h * .52, Math.min(1.15, h / 150), 'rgba(52,36,22,.72)');
      if (opts.silhouette === 'plant') plantPot(g, x + w * .78, y + h * .96, Math.min(1.1, h / 140));
    } else {
      g.fillStyle = grad(g, x, y, x + w, y + h, opts.dark
        ? [[0, '#435c6c'], [.4, '#1b2a34'], [1, '#0d161d']]
        : [[0, '#d4eaf4'], [.38, '#84aabd'], [.72, '#4a6e84'], [1, '#2c4658']]);
      g.fillRect(x, y, w, h);
      if (opts.silhouette === 'plant') plantPot(g, x + w * .8, y + h * .97, Math.min(1, h / 150), '#7a4a30');
    }
    if (reflect > 0) { // reflected opposite rooftops + sky slash, per-pane strength
      g.globalAlpha = reflect * (lit > 0 ? .16 : 1);
      g.fillStyle = 'rgba(18,30,40,.35)';
      let bx = x; const base = y + h;
      while (bx < x + w) { const bw = rnd(12, 34), bh = rnd(h * .12, h * .4); g.fillRect(bx, base - bh, bw, bh); bx += bw + 2; }
      const sx = x + w * rnd(.02, .2);
      g.fillStyle = 'rgba(255,255,255,.32)'; g.beginPath();
      g.moveTo(sx, y + h); g.lineTo(sx + w * .44, y); g.lineTo(sx + w * .68, y); g.lineTo(sx + w * .24, y + h);
      g.closePath(); g.fill();
      g.globalAlpha = 1;
    }
    if (opts.curtainType) curtains(g, x, y, w, h, opts.curtainType, opts.curtainCol, opts.curtainCover ?? .55);
    else if (opts.curtain > 0) curtains(g, x, y, w, h, 'drapes', opts.curtainCol || '#f0e6d2', opts.curtain);
    if (opts.blinds) blindsPaint(g, x, y, w, h, opts.blinds === true ? .72 : opts.blinds, opts.blindCol);
    if (opts.open) { // top-hung vent swung open: dark gap + tilted sash highlight
      R(g, x, y, w, h * .2, 'rgba(14,18,22,.88)');
      g.fillStyle = 'rgba(200,224,238,.55)'; g.beginPath();
      g.moveTo(x, y + h * .2); g.lineTo(x + w, y + h * .2); g.lineTo(x + w * .94, y + h * .3); g.lineTo(x + w * .06, y + h * .3);
      g.closePath(); g.fill();
    }
    // inner reveal shadow: head + left jamb dark, sill bounce light (depth)
    g.fillStyle = grad(g, 0, y, 0, y + Math.min(26, h * .22), [[0, 'rgba(10,14,18,.5)'], [1, 'rgba(10,14,18,0)']]);
    g.fillRect(x, y, w, Math.min(26, h * .22));
    g.fillStyle = grad(g, x, 0, x + Math.min(20, w * .18), 0, [[0, 'rgba(10,14,18,.42)'], [1, 'rgba(10,14,18,0)']]);
    g.fillRect(x, y, Math.min(20, w * .18), h);
    g.fillStyle = grad(g, 0, y + h - 14, 0, y + h, [[0, 'rgba(255,252,240,0)'], [1, 'rgba(255,252,240,.28)']]);
    g.fillRect(x, y + h - 14, w, 14);
    g.strokeStyle = 'rgba(16,20,24,.65)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.lineWidth = 1;
  }

  // Full window unit: architrave, stepped reveal, frame profile, glass,
  // mullion pattern, sill + cast shadow. (x,y,w,h) = outer trim box.
  function windowUnit(g, x, y, w, h, { trim = '#f4ecd8', frame = '#4a3b28', mullions = '2x2', glassOpts = {}, sill = true } = {}) {
    R(g, x - 3, y - 3, w + 6, h + 6, 'rgba(52,40,24,.45)'); // wall shadow gap
    g.fillStyle = grad(g, x, y, x + w, y, [[0, shade(trim, -30)], [.14, trim], [.86, trim], [1, shade(trim, -38)]]);
    g.fillRect(x, y, w, h); // architrave with side shading
    R(g, x + 8, y + 8, w - 16, h - 16, shade(frame, -42)); // reveal depth
    g.fillStyle = grad(g, 0, y + 8, 0, y + 30, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]);
    g.fillRect(x + 8, y + 8, w - 16, 22); // head shadow inside reveal
    R(g, x + 13, y + 13, w - 26, h - 26, frame); // frame profile
    R(g, x + 13, y + 13, w - 26, 4, shade(frame, 44)); // frame top highlight
    const gx = x + 19, gy = y + 19, gw = w - 38, gh = h - 38;
    glass(g, gx, gy, gw, gh, glassOpts);
    g.strokeStyle = frame; g.lineWidth = 5; g.beginPath();
    if (mullions === '2x2') {
      g.moveTo(gx + gw / 2, gy); g.lineTo(gx + gw / 2, gy + gh);
      g.moveTo(gx, gy + gh / 2); g.lineTo(gx + gw, gy + gh / 2);
    } else if (mullions === 'vertical') { g.moveTo(gx + gw / 2, gy); g.lineTo(gx + gw / 2, gy + gh); }
    else if (mullions === '3light') { g.moveTo(gx + gw / 3, gy); g.lineTo(gx + gw / 3, gy + gh); g.moveTo(gx + gw * 2 / 3, gy); g.lineTo(gx + gw * 2 / 3, gy + gh); }
    else if (mullions === 'slider') { // overlapping sliding sashes
      g.moveTo(gx + gw * .52, gy); g.lineTo(gx + gw * .52, gy + gh);
      g.moveTo(gx, gy + gh * .24); g.lineTo(gx + gw, gy + gh * .24);
    } else if (mullions === 'transom') { g.moveTo(gx, gy + gh * .3); g.lineTo(gx + gw, gy + gh * .3); g.moveTo(gx + gw / 2, gy + gh * .3); g.lineTo(gx + gw / 2, gy + gh); }
    g.stroke(); g.lineWidth = 1;
    R(g, gx + gw / 2 - 3, gy + gh * .52, 6, 16, 'rgba(24,20,16,.85)'); // handle
    if (sill) {
      g.fillStyle = grad(g, 0, y + h, 0, y + h + 10, [[0, shade(trim, 10)], [1, shade(trim, -46)]]);
      g.fillRect(x - 8, y + h, w + 16, 10); // projecting sill
      g.fillStyle = grad(g, 0, y + h + 10, 0, y + h + 34, [[0, 'rgba(46,36,22,.42)'], [1, 'rgba(46,36,22,0)']]);
      g.fillRect(x - 4, y + h + 10, w + 8, 24); // sill cast shadow on wall
    }
  }

  function acUnit(g, x, y, w = 52, h = 34, { age = .3, pipeSide = 1, grille = 'fan' } = {}) {
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 4, y + 5, w, h); // wall shadow
    const body = age > .66 ? '#c9c2b2' : age > .33 ? '#dddacf' : '#eceade';
    g.fillStyle = grad(g, x, y, x, y + h, [[0, shade(body, 14)], [1, shade(body, -30)]]);
    g.fillRect(x, y, w, h);
    R(g, x, y, w, 4, shade(body, 30)); // top face highlight
    R(g, x + w - 6, y, 6, h, shade(body, -44)); // side face shade (box depth)
    g.strokeStyle = '#8d8a7e'; g.strokeRect(x, y, w, h);
    if (grille === 'fan') {
      g.strokeStyle = 'rgba(90,90,84,.8)';
      for (let r = 4; r < h * .42; r += 4) { g.beginPath(); g.arc(x + w * .34, y + h / 2, r, 0, 7); g.stroke(); }
      g.fillStyle = '#6d6a60'; g.beginPath(); g.arc(x + w * .34, y + h / 2, 3.5, 0, 7); g.fill();
      g.fillStyle = 'rgba(90,90,84,.75)';
      for (let k = 0; k < 4; k++) g.fillRect(x + w * .62, y + 6 + k * 7, w * .3, 3);
    } else { // full louvre grille
      for (let ly = y + 5; ly < y + h - 4; ly += 6) { R(g, x + 5, ly, w - 16, 3, 'rgba(96,96,90,.8)'); R(g, x + 5, ly + 3, w - 16, 2, 'rgba(255,255,255,.35)'); }
    }
    R(g, x + 5, y + h - 8, 20, 4, pick(['#7d9bb5', '#b56a4a', '#5d8a6a'])); // brand strip
    g.strokeStyle = 'rgba(70,68,60,.9)'; g.lineWidth = 3; // mounting brackets
    g.beginPath(); g.moveTo(x + 7, y + h); g.lineTo(x + 7, y + h + 9); g.lineTo(x + 16, y + h);
    g.moveTo(x + w - 16, y + h); g.lineTo(x + w - 16, y + h + 9); g.lineTo(x + w - 7, y + h); g.stroke(); g.lineWidth = 1;
    const drip = 16 + age * 34;
    g.fillStyle = grad(g, 0, y + h, 0, y + h + drip, [[0, `rgba(146,84,40,${.25 + age * .4})`], [1, 'rgba(146,84,40,0)']]);
    g.fillRect(x + w * .2, y + h, 7, drip); // condensate/rust streak
    if (age > .5) { g.fillStyle = 'rgba(146,84,40,.35)'; g.fillRect(x + 3, y + h - 7, w - 10, 5); } // rusty base
    g.strokeStyle = 'rgba(60,58,52,.85)'; g.lineWidth = 2.4; g.beginPath(); // refrigerant pipe
    const px = pipeSide > 0 ? x + w : x;
    g.moveTo(px, y + h * .7); g.lineTo(px + pipeSide * 13, y + h * .7); g.lineTo(px + pipeSide * 13, y + h + 15); g.stroke(); g.lineWidth = 1;
  }
  function louvres(g, x, y, w, h, col = '#4a3b28') {
    R(g, x, y, w, h, '#241b10');
    for (let ly = y + 3; ly < y + h - 2; ly += 7) {
      g.fillStyle = grad(g, 0, ly, 0, ly + 6, [[0, col], [1, '#171008']]);
      g.fillRect(x + 2, ly, w - 4, 5);
    }
    R(g, x, y, w, 4, 'rgba(255,244,220,.35)');
  }
  // Balcony front over a door/window: railing + slab + underside shadow.
  // (x, slabY, w) = slab top edge; railH = railing height above slab.
  function balcony(g, x, slabY, w, { style = 'bars', railH = 62, trim = '#e9dcbc', laundry = false, plants = 1 } = {}) {
    const ry = slabY - railH;
    if (style === 'glass') {
      g.fillStyle = 'rgba(150,190,205,.42)'; g.fillRect(x + 4, ry + 8, w - 8, railH - 8);
      g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath();
      g.moveTo(x + 14, slabY); g.lineTo(x + w * .42, ry + 8); g.lineTo(x + w * .58, ry + 8); g.lineTo(x + w * .3, slabY);
      g.closePath(); g.fill();
      R(g, x, ry, w, 8, '#3c444a'); R(g, x, ry + 8, 6, railH - 8, '#3c444a'); R(g, x + w - 6, ry + 8, 6, railH - 8, '#3c444a');
    } else if (style === 'balustrade') {
      R(g, x, ry, w, 9, trim);
      for (let bx = x + 8; bx < x + w - 8; bx += 17) {
        g.fillStyle = grad(g, bx, 0, bx + 9, 0, [[0, shade(trim, -44)], [.5, trim], [1, shade(trim, -52)]]);
        g.fillRect(bx, ry + 9, 9, railH - 17);
      }
      R(g, x, slabY - 8, w, 8, shade(trim, -30));
    } else { // steel bars
      R(g, x, ry, w, 6, '#333a40');
      g.fillStyle = '#3c444a';
      for (let bx = x + 5; bx < x + w - 4; bx += 13) g.fillRect(bx, ry + 6, 4, railH - 6);
      R(g, x, slabY - 6, w, 6, '#333a40');
    }
    for (let i = 0; i < plants; i++) plantPot(g, x + w * (0.18 + i * .6) + rnd(-8, 8), slabY - 2, rnd(.75, 1));
    if (laundry) { // clothes line across the railing
      g.strokeStyle = 'rgba(60,54,44,.8)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + 6, ry - 16); g.quadraticCurveTo(x + w / 2, ry - 6, x + w - 6, ry - 16); g.stroke(); g.lineWidth = 1;
      const cols = ['#e8e2d2', '#9db8c4', '#d8b8c0', '#e2d2a8'];
      for (let i = 0; i < 4; i++) {
        const cx = x + 18 + i * (w - 50) / 4, cw = (w - 60) / 4;
        R(g, cx, ry - 13 + (i % 2) * 3, cw, 24 + (i % 3) * 6, cols[i % 4]);
        R(g, cx, ry - 13 + (i % 2) * 3, cw, 4, 'rgba(0,0,0,.18)');
      }
    }
    g.fillStyle = grad(g, 0, slabY, 0, slabY + 13, [[0, shade(trim, 6)], [1, shade(trim, -52)]]);
    g.fillRect(x - 7, slabY, w + 14, 13); // slab fascia
    g.fillStyle = grad(g, 0, slabY + 13, 0, slabY + 42, [[0, 'rgba(40,32,20,.45)'], [1, 'rgba(40,32,20,0)']]);
    g.fillRect(x - 3, slabY + 13, w + 6, 29); // underside shadow
  }
  function shutter(g, x, y, w, h, { open = 0, col = '#9aa0a4', age = .4 } = {}) { // roller shutter
    const sh = h * (1 - open);
    g.fillStyle = grad(g, x, y, x + w, y, [[0, shade(col, -34)], [.5, col], [1, shade(col, -44)]]);
    g.fillRect(x, y, w, sh);
    for (let sy = y + 4; sy < y + sh; sy += 11) {
      R(g, x, sy, w, 2, 'rgba(40,44,48,.55)'); R(g, x, sy + 2, w, 2, 'rgba(255,255,255,.28)');
    }
    if (open > 0) { // rolled drum shadow at the head of the opening
      g.fillStyle = grad(g, 0, y + sh, 0, y + sh + 20, [[0, 'rgba(20,16,12,.55)'], [1, 'rgba(20,16,12,0)']]);
      g.fillRect(x, y + sh, w, 20);
    }
    R(g, x, y + sh - 12, w, 12, '#565c61'); // bottom bar
    R(g, x + w / 2 - 16, y + sh - 26, 32, 15, '#3c4146'); // lock plate
    g.fillStyle = '#c9ced2'; g.beginPath(); g.arc(x + w / 2, y + sh - 18, 4, 0, 7); g.fill(); // padlock
    for (let i = 0; i < 200; i++) { g.globalAlpha = rnd(.1 + age * .18); g.fillStyle = pick(['#5a4a34', '#2e3236', '#8a5a34']); g.fillRect(x + rnd(w), y + rnd(sh), 3, 3); } g.globalAlpha = 1;
    g.strokeStyle = 'rgba(50,42,30,.4)';
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(x + rnd(w), y + sh - rnd(50)); g.lineTo(x + rnd(w), y + sh - rnd(8)); g.stroke(); }
  }
  function fascia(g, x, y, w, h, [main, sub, bg, fg, accent]) {
    R(g, x, y, w, h, bg);
    g.fillStyle = grad(g, x, y, x + w, y, [[0, 'rgba(0,0,0,.34)'], [.12, 'rgba(0,0,0,0)'], [.88, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.34)']]);
    g.fillRect(x, y, w, h); // side shading: sign box depth
    const stripeTop = rnd() < .3; // accent stripe top or bottom, per sign
    R(g, x, stripeTop ? y : y + h - 5, w, 5, accent);
    if (rnd() < .4) { g.strokeStyle = accent; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.lineWidth = 1; }
    g.fillStyle = `rgba(255,255,255,${rnd(.07, .2).toFixed(2)})`; g.fillRect(x, y, w, h * rnd(.22, .42)); // sun sheen
    const badge = rnd() < .75 ? (rnd() < .5 ? -1 : 1) : 0; // round logo badge, either end
    const tx = x + w / 2 - badge * 16;
    if (badge) {
      const bx2 = x + (badge < 0 ? 27 : w - 27);
      g.fillStyle = accent; g.beginPath(); g.arc(bx2, y + h / 2, 15, 0, 7); g.fill();
      g.strokeStyle = fg; g.lineWidth = 2; g.beginPath(); g.arc(bx2, y + h / 2, 11, 0, 7); g.stroke(); g.lineWidth = 1;
      g.fillStyle = fg; fitText(g, main[0], bx2, y + h / 2, 18, 17);
    }
    g.fillStyle = fg; fitText(g, main, tx, y + h * .38, w - (badge ? 88 : 28), h * .52);
    g.globalAlpha = .92; fitText(g, sub, tx, y + h * .76, w - (badge ? 88 : 28), h * .3, 700); g.globalAlpha = 1;
    g.fillStyle = grad(g, 0, y + h, 0, y + h + 14, [[0, 'rgba(20,14,8,.4)'], [1, 'rgba(20,14,8,0)']]);
    g.fillRect(x, y + h, w, 14); // shadow cast below sign box
  }
  // Poster / notice / menu board with simple graphic + text lines.
  function poster(g, x, y, w, h, kind = 'sale') {
    g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x + 3, y + 4, w, h);
    const pal = { sale: ['#c22e2e', '#fff6e0', '#f2c230'], food: ['#f3e5c8', '#7a2c2c', '#e87a2c'], drink: ['#20506e', '#ffffff', '#7fd4c1'], notice: ['#f6f1e2', '#4a4034', '#c8452c'], menu: ['#2e4a3a', '#fff6e0', '#f2c230'] }[kind];
    R(g, x, y, w, h, pal[0]);
    g.strokeStyle = pal[2]; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, w - 8, h - 8); g.lineWidth = 1;
    g.fillStyle = pal[1];
    if (kind === 'sale') { fitText(g, 'SALE', x + w / 2, y + h * .26, w - 14, h * .3); fitText(g, '70%', x + w / 2, y + h * .58, w - 14, h * .36); }
    else if (kind === 'food') { // bowl graphic
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + w / 2, y + h * .42, w * .3, 0, Math.PI); g.fill();
      R(g, x + w * .14, y + h * .42 - 5, w * .72, 6, pal[1]);
      g.strokeStyle = pal[2]; g.lineWidth = 4; g.lineCap = 'round';
      for (const dx of [-.14, .14]) { g.beginPath(); g.moveTo(x + w * (.5 + dx), y + h * .3); g.quadraticCurveTo(x + w * (.44 + dx), y + h * .2, x + w * (.52 + dx), y + h * .12); g.stroke(); }
      g.lineWidth = 1; g.fillStyle = pal[1]; fitText(g, 'SEDAP!', x + w / 2, y + h * .74, w - 14, h * .24);
    } else if (kind === 'drink') {
      R(g, x + w * .38, y + h * .14, w * .24, h * .5, pal[2]); // cup
      R(g, x + w * .38, y + h * .3, w * .24, h * .12, '#fff');
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + w * .56, y + h * .16); g.lineTo(x + w * .68, y + h * .04); g.stroke(); g.lineWidth = 1;
      g.fillStyle = pal[1]; fitText(g, 'TEH AIS', x + w / 2, y + h * .8, w - 12, h * .22);
    } else {
      fitText(g, kind === 'menu' ? 'MENU' : 'NOTIS', x + w / 2, y + h * .18, w - 14, h * .24);
      g.fillStyle = pal[1]; g.globalAlpha = .85;
      for (let r2 = 0; r2 < 5; r2++) g.fillRect(x + 12, y + h * .34 + r2 * h * .12, (w - 24) * (1 - (r2 % 3) * .22), 4);
      g.globalAlpha = 1;
    }
    R(g, x + 4, y - 2, 16, 7, 'rgba(240,230,200,.75)'); R(g, x + w - 20, y - 2, 16, 7, 'rgba(240,230,200,.75)'); // tape
  }
  function shelfUnit(g, x, y, w, h, { rows = 4, palette = ['#e8452c', '#f2c230', '#2e8c5a', '#2c6ee8', '#e87ab0', '#ff8c42'], dark = false } = {}) {
    R(g, x, y, w, h, dark ? 'rgba(52,40,28,.92)' : 'rgba(238,242,240,.95)'); // carcass
    const rh = h / rows;
    for (let r2 = 0; r2 < rows; r2++) {
      const sy = y + r2 * rh;
      let px = x + 8;
      while (px < x + w - 22) { // goods: varied packs, occasional gap
        const pw = rnd(10, 20), ph = rh * rnd(.52, .8);
        if (rnd() > .12) {
          R(g, px, sy + rh - 8 - ph, pw, ph, pick(palette));
          R(g, px, sy + rh - 8 - ph, pw, 5, 'rgba(255,255,255,.55)'); // label band
          R(g, px + 3, sy + rh - 8 - ph + 10, pw - 6, 4, 'rgba(0,0,0,.22)');
        }
        px += pw + rnd(1, 5);
      }
      R(g, x + 4, sy + rh - 8, w - 8, 5, dark ? '#6d5c40' : '#8d979c'); // shelf board
      R(g, x + 4, sy + rh - 3, w - 8, 3, '#f2c230'); // price strip
    }
    R(g, x, y, 6, h, dark ? '#3a2c1c' : '#6d767c'); R(g, x + w - 6, y, 6, h, dark ? '#3a2c1c' : '#6d767c');
  }
  function hangingLamp(g, x, y, s = 1, col = '#ffe9a8') { // y = cord top
    R(g, x - 1, y, 3, 24 * s, '#3a2c1c');
    g.fillStyle = 'rgba(255,220,140,.32)'; g.beginPath(); g.arc(x, y + 36 * s, 32 * s, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(x, y + 36 * s, 13 * s, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - 4 * s, y + 31 * s, 5 * s, 0, 7); g.fill();
  }
  function crates(g, x, y, n = 3) { // stacked delivery crates, y = ground
    const cols = ['#c8452c', '#2c6ee8', '#2e8c5a', '#e8a02c'];
    for (let i = 0; i < n; i++) {
      const cx = x + (i % 2) * 6 - 3, cy = y - (i + 1) * 30;
      R(g, cx, cy, 52, 30, cols[i % 4]);
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.strokeRect(cx + 3, cy + 3, 46, 24);
      for (let k = 1; k < 4; k++) R(g, cx + k * 13, cy + 4, 4, 22, 'rgba(0,0,0,.3)');
    }
  }

  // ---------- upper facades: 1024x288 = 12 m x 3.2 m, 4 bays ----------
  const FW = 1024, FH = 288, BAY = FW / 4;
  const CURTAIN_COLS = ['#f0e6d2', '#dfe4d2', '#e8d2cc', '#cfe0e2', '#ead9ae', '#e2d8ea',
    '#f2d8b8', '#d2e2d8', '#e6c8c8', '#c8d4e8', '#efe2c8', '#dccfe0'];
  const FRAME_COLS = ['#4a3b28', '#e8e4da', '#2e4a4a', '#26282c', '#6b4438',
    '#3c4a3a', '#7a5c38', '#54504a', '#2c3e50'];
  const BLIND_COLS = ['#e3ded0', '#cfd4d2', '#b7b0a0', '#d8d4c8', '#aebac0', '#e8e0cc'];
  // translucent per-bay colour wash: neighbouring units read as separately
  // repainted (the cheapest repeat-breaker there is)
  const bayTint = (g, x, w, h) => {
    g.fillStyle = pick(['rgba(255,244,214,.08)', 'rgba(120,96,64,.09)', 'rgba(96,120,110,.08)',
      'rgba(168,110,90,.07)', 'rgba(90,104,140,.07)', 'rgba(255,255,255,.05)']);
    g.fillRect(x, 0, w, h);
  };
  // fine wall detail: sagging cable, junction boxes, small plaques/vents.
  // Drawn before bays so windows paint over it where they overlap.
  function wallDetail(g, w, h) {
    const cy = rnd(18, 44);
    g.strokeStyle = 'rgba(40,34,26,.55)'; g.lineWidth = 2; g.beginPath();
    g.moveTo(-6, cy); g.quadraticCurveTo(w / 2, cy + rnd(14, 30), w + 6, cy); g.stroke(); g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const x = rnd(w), y = rnd(h * .25, h * .8);
      wrapX(w, x, xx => {
        if (i === 0) { R(g, xx, y, 20, 26, '#6d6455'); R(g, xx + 3, y + 4, 14, 4, 'rgba(20,16,12,.6)'); } // junction box
        else if (i === 1) { R(g, xx, y, 26, 17, pick(['#274b5c', '#5b2d1e', '#14532d'])); // unit plaque
          g.fillStyle = '#ffe9c4'; fitText(g, String(1 + Math.floor(rnd(48))), xx + 13, y + 9, 22, 12); }
        else for (let v = 0; v < 3; v++) R(g, xx, y + v * 7, 30, 4, 'rgba(70,60,44,.65)'); // vent slots
      });
    }
  }
  // Guaranteed lit mix per tile (never all-lit / all-dark), tones varied.
  const litPlan = levels => shuffled(levels).map(l => ({ lit: l, tone: pick(['warm', 'warm', 'cool', 'cool', 'tv']) }));

  function shophouseTex(base, trim, shutterCol) {
    return tex(FW, FH, (g, w, h) => {
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, base], [1, shade(base, -26)]]); g.fillRect(0, 0, w, h);
      grain(g, w, h, 2800, ['#8a7350', '#fff6e0', '#5e4c32'], .1, 3);
      for (let i = 0; i < 4; i++) bayTint(g, i * BAY, BAY, h);
      // repair patches + panel mouldings between bays (breaks flat wall)
      for (let i = 0; i < 4; i++) {
        const bx = i * BAY;
        g.strokeStyle = 'rgba(90,72,46,.4)'; g.lineWidth = 3;
        g.strokeRect(bx + 26, 30, BAY - 52, h - 74); g.lineWidth = 1;
        if (rnd() < .7) R(g, bx + rnd(20, 120), rnd(180, 230), rnd(50, 90), rnd(24, 40), shade(base, pick([-18, 12, -8])));
      }
      R(g, 0, 0, w, 16, trim); R(g, 0, 16, w, 5, 'rgba(70,54,34,.55)');       // cornice
      R(g, 0, h - 20, w, 8, trim); R(g, 0, h - 12, w, 12, 'rgba(60,46,28,.5)'); // string course
      for (let i = 0; i <= 4; i++) { // pilasters between bays (wrap-safe at edges)
        const x = i * BAY - 13;
        g.fillStyle = grad(g, x, 0, x + 26, 0, [[0, shade(base, -34)], [.5, shade(base, 14)], [1, shade(base, -34)]]);
        g.fillRect(x, 0, 26, h); R(g, x, 20, 26, 10, trim); R(g, x, h - 34, 26, 10, trim);
      }
      // downpipe on one internal pilaster + stain (single strong vertical)
      const dpx = BAY * (1 + Math.floor(rnd(3))) + 16;
      R(g, dpx, 16, 9, h - 28, '#7d7668'); R(g, dpx, 16, 3, h - 28, '#a39a88');
      for (let y = 60; y < h - 40; y += 74) R(g, dpx - 2, y, 13, 6, '#5d574c');
      streaks(g, w, h, 4, 'rgba(70,80,52,', .1);
      wallDetail(g, w, h);

      const kinds = shuffled(['balcony', 'casement', 'slider', 'loggia']);
      const lits = litPlan(pick([[.9, 0, .45, 0], [.7, .3, 0, 0], [0, .85, 0, .5], [.4, 0, .9, .25]]));
      const frames = shuffled(FRAME_COLS);
      const curtainsPlan = shuffled(['drapes', 'sheer', 'cafe', 'roman', 'blinds', 'none', 'drapes', 'sheer']).slice(0, 4);
      for (let i = 0; i < 4; i++) {
        const bx = i * BAY, kind = kinds[i], frame = frames[i], dy = pick([-4, 0, 0, 4]);
        const ct = curtainsPlan[i];
        const go = { ...lits[i],
          curtainType: ct === 'blinds' || ct === 'none' ? null : ct,
          blinds: ct === 'blinds' ? rnd(.3, .9) : 0, blindCol: pick(BLIND_COLS),
          curtainCol: pick(CURTAIN_COLS),
          curtainCover: rnd(.42, .72), reflect: rnd(.55, 1),
          silhouette: pick(['person', 'plant', null, null]) };
        if (kind === 'balcony') { // sliding door behind railing, plants/laundry
          const x = bx + 46 + pick([-6, 0, 6]), y = 34 + dy, ww = 164, wh = 208;
          windowUnit(g, x, y, ww, wh, { trim, frame, mullions: 'slider', sill: false, glassOpts: go });
          balcony(g, x - 12, y + wh + 4, ww + 24, {
            style: pick(['bars', 'balustrade', 'glass']), railH: 66, trim,
            laundry: rnd() < .55, plants: 1 + Math.floor(rnd(2)),
          });
          if (rnd() < .6) acUnit(g, bx + 14, 196, 44, 30, { age: rnd(.2, .9), pipeSide: -1, grille: pick(['fan', 'louvre']) });
        } else if (kind === 'loggia') { // recessed setback bay: deep shadow box
          const x = bx + 34, y = 28 + dy, ww = 188, wh = 222;
          R(g, x, y, ww, wh, shade(base, -58)); // recess back wall
          g.fillStyle = grad(g, x, 0, x + 30, 0, [[0, 'rgba(30,22,14,.65)'], [1, 'rgba(30,22,14,0)']]);
          g.fillRect(x, y, 30, wh); // left cheek shadow
          g.fillStyle = grad(g, x + ww - 26, 0, x + ww, 0, [[0, 'rgba(255,246,224,0)'], [1, 'rgba(255,246,224,.34)']]);
          g.fillRect(x + ww - 26, y, 26, wh); // right cheek light
          g.fillStyle = grad(g, 0, y, 0, y + 34, [[0, 'rgba(24,18,10,.72)'], [1, 'rgba(24,18,10,0)']]);
          g.fillRect(x, y, ww, 34); // soffit shadow
          R(g, x - 6, y - 6, ww + 12, 10, trim); // lintel
          windowUnit(g, x + 34, y + 26, ww - 68, wh - 78, { trim: shade(trim, -16), frame, mullions: 'vertical', glassOpts: go });
          acUnit(g, x + ww - 62, y + wh - 44, 50, 32, { age: rnd(.4, 1), pipeSide: 1 });
          plantPot(g, x + 30, y + wh - 4, .95);
          R(g, x, y + wh - 6, ww, 6, shade(trim, -34)); // loggia floor edge
        } else if (kind === 'slider') { // projecting bay window (oriel cheeks)
          const x = bx + 50, y = 40 + dy, ww = 156, wh = 186;
          g.fillStyle = grad(g, x - 20, 0, x, 0, [[0, shade(base, -52)], [1, shade(base, -14)]]);
          g.fillRect(x - 20, y + 8, 20, wh - 8); // left cheek
          glass(g, x - 18, y + 26, 16, wh - 62, { dark: true, reflect: .7 }); // cheek light
          g.fillStyle = grad(g, x + ww, 0, x + ww + 20, 0, [[0, shade(base, -8)], [1, shade(base, -58)]]);
          g.fillRect(x + ww, y + 8, 20, wh - 8);
          glass(g, x + ww + 2, y + 26, 16, wh - 62, { dark: true, reflect: .5 });
          R(g, x - 24, y - 8, ww + 48, 14, trim); // bay cap
          g.fillStyle = grad(g, 0, y + 6, 0, y + 26, [[0, 'rgba(46,36,22,.5)'], [1, 'rgba(46,36,22,0)']]);
          g.fillRect(x - 24, y + 6, ww + 48, 20);
          windowUnit(g, x, y + 8, ww, wh - 8, { trim, frame, mullions: '3light', glassOpts: go });
          // side shutters: one closed louvre, one swung open (lighter, angled)
          louvres(g, bx + 12, y + 14, 24, wh - 40, shutterCol);
          g.fillStyle = grad(g, bx + BAY - 36, 0, bx + BAY - 12, 0, [[0, shade(shutterCol, 38)], [1, shade(shutterCol, -6)]]);
          g.fillRect(bx + BAY - 36, y + 14, 24, wh - 40);
          for (let ly = y + 20; ly < y + wh - 30; ly += 9) R(g, bx + BAY - 34, ly, 20, 3, 'rgba(30,22,14,.5)');
          if (rnd() < .8) acUnit(g, bx + rnd(56, 120), y + wh + 16, 52, 30, { age: rnd(), grille: pick(['fan', 'louvre']) });
        } else { // casement + timber louvre transom (classic shophouse)
          const x = bx + 52, y = 38 + dy, ww = 152, wh = 196;
          R(g, x - 12, y - 12, ww + 24, wh + 24, trim);
          R(g, x - 6, y - 6, ww + 12, wh + 12, 'rgba(52,40,24,.85)');
          louvres(g, x, y, ww, 44, shutterCol);
          R(g, x - 2, y + 44, ww + 4, 7, frame); // transom rail
          glass(g, x, y + 51, ww, wh - 51, { ...go, open: rnd() < .4 });
          g.strokeStyle = frame; g.lineWidth = 5; g.beginPath();
          g.moveTo(x + ww / 2, y + 51); g.lineTo(x + ww / 2, y + wh);
          g.moveTo(x, y + 51 + (wh - 51) / 2); g.lineTo(x + ww, y + 51 + (wh - 51) / 2); g.stroke(); g.lineWidth = 1;
          R(g, x + ww / 2 - 3, y + wh * .58, 6, 16, 'rgba(24,20,16,.85)');
          for (const sx of [bx + 18, bx + BAY - 44]) louvres(g, sx, y + 6, 26, wh - 12, shutterCol);
          R(g, x - 16, y + wh + 12, ww + 32, 9, trim);
          g.fillStyle = grad(g, 0, y + wh + 21, 0, y + wh + 42, [[0, 'rgba(46,36,22,.4)'], [1, 'rgba(46,36,22,0)']]);
          g.fillRect(x - 12, y + wh + 21, ww + 24, 21);
          // AC pair stacked beside window, ages differ (very KL)
          acUnit(g, bx + 16, y + wh - 66, 46, 30, { age: rnd(.5, 1), pipeSide: -1 });
          if (rnd() < .65) acUnit(g, bx + BAY - 66, y + wh - 30, 48, 30, { age: rnd(0, .5), grille: 'louvre' });
        }
      }
      peeling(g, w, h, 16); cracks(g, w, h, 6); streaks(g, w, h, 24);
      const px = rnd(w - 120), py = rnd(h * .5); // one exposed-brick patch
      wrapX(w, px, xx => {
        for (let ry = 0; ry < 5; ry++) for (let rx = 0; rx < 6; rx++)
          R(g, xx + rx * 19 + (ry % 2) * 9, py + ry * 11, 17, 9, pick(['#9a5b47', '#8a4f3c', '#a86a50']));
      });
      mossAndGrime(g, w, h);
    });
  }
  const charcoalTex = tex(FW, FH, (g, w, h) => {
    R(g, 0, 0, w, h, '#2e3237');
    const states = shuffled(['dark', 'blinds', 'lit', 'dark', 'sheer', 'vent', 'dark', 'blinds',
      'lit', 'dark', 'spandrel', 'sheer', 'dark', 'blinds', 'vent', 'dark', 'lit', 'sheer', 'blinds', 'dark']);
    for (let i = 0, x = 0; x < w; x += 64, i++) { // glass panels between mullions
      const st = states[i % states.length];
      if (st === 'vent') louvres(g, x + 5, 14, 54, h - 34, '#565e66');
      else if (st === 'spandrel') { // solid panel + vent slots
        g.fillStyle = grad(g, x, 0, x + 64, 0, [[0, '#3a4046'], [.5, '#4c545c'], [1, '#2c3136']]);
        g.fillRect(x + 5, 14, 54, h - 34);
        for (let vy = 40; vy < h - 60; vy += 16) R(g, x + 14, vy, 36, 5, 'rgba(16,20,24,.75)');
      } else {
        glass(g, x + 5, 14, 54, h - 34, {
          dark: true, reflect: rnd(.4, 1),
          lit: st === 'lit' ? rnd(.5, .95) : 0, tone: pick(['warm', 'cool']),
          blinds: st === 'blinds' ? rnd(.35, .9) : 0, blindCol: pick(['#d8d4c8', '#b9c0c4', '#8d979c']),
          curtainType: st === 'sheer' ? 'sheer' : null, curtainCol: '#dfe4e2',
          silhouette: st === 'lit' ? pick(['person', null]) : null,
        });
      }
      if (rnd() < .3) R(g, x + 5, 14, 54, h - 34, pick(['rgba(140,170,190,.1)', 'rgba(200,160,110,.08)', 'rgba(0,0,0,.14)']));
      R(g, x + 5, 14 + (h - 34) * .34, 54, 5, 'rgba(20,24,28,.8)'); // transom line
      g.fillStyle = grad(g, x, 0, x + 8, 0, [[0, '#14171a'], [.5, '#8f979e'], [1, '#22262a']]);
      g.fillRect(x, 0, 8, h); // mullion fin highlight
      g.fillStyle = grad(g, x + 8, 0, x + 22, 0, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]);
      g.fillRect(x + 8, 0, 14, h); // fin cast shadow on glass
    }
    R(g, 0, 0, w, 12, '#454b52'); R(g, 0, h - 18, w, 18, '#1d2024'); // slab bands
    R(g, 0, h - 20, w, 3, 'rgba(255,255,255,.22)');
    for (let x = 30; x < w; x += 128) R(g, x, h - 13, 44, 5, 'rgba(120,130,138,.6)'); // slab vents
    // red vertical banner (narrower) + smaller teal sign opposite: 2 motifs
    const bx = BAY * Math.floor(rnd(4)) + pick([70, 86, 102]);
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(bx + 5, 10, 60, h - 16);
    g.fillStyle = grad(g, bx, 0, bx + 60, 0, [[0, '#8f1414'], [.5, '#c22e2e'], [1, '#7d1010']]);
    g.fillRect(bx, 6, 60, h - 12);
    g.strokeStyle = '#f2c230'; g.lineWidth = 3; g.strokeRect(bx + 5, 11, 50, h - 22); g.lineWidth = 1;
    g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    pick(['武吉免登', '吉隆坡城', '购物中心', '美食广场']).split('')
      .forEach((ch, i) => { g.font = '900 34px sans-serif'; g.fillText(ch, bx + 30, 46 + i * 48); });
    g.fillStyle = '#fff6e0'; fitText(g, pick(['SALE', 'PROMO', 'OPEN', '大促销']), bx + 30, h - 32, 52, 19);
    const sx2 = bx > BAY ? 92 : BAY * 3 + 92;
    g.fillStyle = grad(g, sx2, 0, sx2 + 44, 0, [[0, '#0e4a56'], [.5, '#14707e'], [1, '#0a3a44']]);
    g.fillRect(sx2, 30, 44, 168);
    g.strokeStyle = '#7fd4c1'; g.lineWidth = 2; g.strokeRect(sx2 + 4, 34, 36, 160); g.lineWidth = 1;
    g.fillStyle = '#eafff8';
    pick(['咖啡', '茶室', '酒店', '药房']).split('')
      .forEach((ch, i) => { g.font = '900 28px sans-serif'; g.fillText(ch, sx2 + 22, 66 + i * 40); });
    g.fillStyle = '#eafff8'; fitText(g, pick(['KOPI', 'TEH', 'HOTEL', '24H']), sx2 + 22, 168, 40, 15);
    grain(g, w, h, 1300, ['#000', '#aeb8bf'], .08, 2);
  });
  const beigeOfficeTex = tex(FW, FH, (g, w, h) => {
    g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#d8c9a8'], [1, '#b7a37e']]); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,102,72,.45)'; // stone panel joints, staggered
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 72) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    grain(g, w, h, 2000, ['#8a7350', '#fff2d8'], .09, 3);
    for (let i = 0; i < 4; i++) bayTint(g, i * BAY, BAY, h);
    wallDetail(g, w, h);
    const kinds = shuffled(['paired', 'wide', 'balcony', 'loggia']);
    const lits = litPlan(pick([[.85, 0, .4, 0], [.6, .3, 0, 0], [0, .8, .45, 0]]));
    const frames = shuffled(FRAME_COLS);
    for (let i = 0; i < 4; i++) {
      const bx = i * BAY, kind = kinds[i], frame = frames[i];
      const go = { ...lits[i], reflect: rnd(.5, 1),
        blinds: rnd() < .55 ? rnd(.3, .92) : 0, blindCol: pick(BLIND_COLS),
        curtainType: rnd() < .4 ? pick(['sheer', 'roller', 'roman']) : null,
        curtainCol: pick(CURTAIN_COLS), curtainCover: rnd(.35, .7),
        silhouette: pick(['person', 'plant', null]) };
      if (kind === 'paired') { // two narrow punched windows + spandrel vent
        for (const dx of [36, 140]) windowUnit(g, bx + dx, 42, 80, 172, { trim: '#e9dcbc', frame, mullions: 'none', glassOpts: { ...go, lit: dx === 36 ? go.lit : (go.lit ? 0 : .55) } });
        for (let vy = 0; vy < 3; vy++) R(g, bx + 92, 232 + vy * 11, 72, 5, 'rgba(90,76,52,.65)');
        if (rnd() < .7) acUnit(g, bx + 168, 226, 50, 32, { age: rnd(), pipeSide: 1 });
      } else if (kind === 'balcony') {
        windowUnit(g, bx + 52, 36, 152, 202, { trim: '#e9dcbc', frame, mullions: 'slider', sill: false, glassOpts: go });
        balcony(g, bx + 40, 242, 176, { style: pick(['glass', 'bars']), railH: 60, trim: '#d9c9a2', plants: 2 });
      } else if (kind === 'loggia') { // setback bay with planter + AC inside
        const x = bx + 30, y = 26, ww = 196, wh = 224;
        R(g, x, y, ww, wh, '#a8926c');
        g.fillStyle = grad(g, x, 0, x + 34, 0, [[0, 'rgba(40,32,20,.6)'], [1, 'rgba(40,32,20,0)']]);
        g.fillRect(x, y, 34, wh);
        g.fillStyle = grad(g, 0, y, 0, y + 36, [[0, 'rgba(40,32,20,.66)'], [1, 'rgba(40,32,20,0)']]);
        g.fillRect(x, y, ww, 36);
        R(g, x - 6, y - 6, ww + 12, 10, '#e9dcbc');
        windowUnit(g, x + 30, y + 24, ww - 60, wh - 84, { trim: '#d9c9a2', frame, mullions: 'vertical', glassOpts: go });
        R(g, x + 14, y + wh - 34, ww - 28, 26, '#8a7350'); // planter box
        for (let px = x + 34; px < x + ww - 20; px += 34) plantPot(g, px, y + wh - 30, .8, '#6d5c40');
        acUnit(g, x + ww - 58, y + 30, 46, 30, { age: rnd(.3, 1) });
      } else { // wide punched window, deep reveal, AC + planter sill
        windowUnit(g, bx + 44, 40, 168, 178, { trim: '#e9dcbc', frame, mullions: pick(['vertical', '3light', 'transom']), glassOpts: go });
        if (rnd() < .75) acUnit(g, bx + 150, 234, 54, 34, { age: rnd(), grille: pick(['fan', 'louvre']) });
        plantPot(g, bx + 66, 232, .85);
      }
    }
    R(g, 0, h - 16, w, 16, 'rgba(70,56,36,.55)');
    peeling(g, w, h, 7); streaks(g, w, h, 14); mossAndGrime(g, w, h);
  });
  const pavilionTex = tex(FW, FH, (g, w, h) => {
    g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#8d8d90'], [1, '#66666a']]); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(38,38,42,.6)'; g.lineWidth = 2; // grey stone joints
    for (let x = 0; x <= w; x += 86) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 58) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.lineWidth = 1; grain(g, w, h, 2200, ['#55555a', '#b8b8bc', '#7a7a7e'], .14, 2);
    const kinds = shuffled(['mannequin', 'poster', 'shelves', 'backlit']);
    for (let i = 0; i < 4; i++) { // champagne-gold framed bays, tall dark glass
      const bx = i * BAY, x = bx + 52, ww = BAY - 104, y = 22, wh = h - 44;
      bayTint(g, bx, BAY, h);
      if (i % 2) { // alternating recessed stone pier (setback rhythm)
        g.fillStyle = grad(g, bx, 0, bx + 52, 0, [[0, 'rgba(20,20,24,.42)'], [1, 'rgba(20,20,24,0)']]);
        g.fillRect(bx, 0, 52, h);
      }
      g.fillStyle = grad(g, x - 10, 0, x + ww + 10, 0,
        [[0, '#8a6d34'], [.18, '#e6c887'], [.5, '#b08d4a'], [.82, '#f0d9a0'], [1, '#8a6d34']]);
      g.fillRect(x - 10, y - 10, ww + 20, wh + 20); // gold bay frame
      R(g, x - 4, y - 4, ww + 8, wh + 8, '#2c2418'); // frame reveal shadow
      const kind = kinds[i];
      if (kind === 'backlit') { // glowing brand panel behind glass
        g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#f6e3b4'], [.6, '#d9b96e'], [1, '#9a7a3c']]);
        g.fillRect(x, y, ww, wh);
        g.fillStyle = '#3a2f1c'; fitText(g, pick(['LUXE', 'MAISON', 'ORO', 'VELA', 'AURELE', 'NOIR', 'PERLE', 'SOVRA']), x + ww / 2, y + wh * .42, ww - 24, 44, 700, 'Georgia, serif');
        R(g, x + 22, y + wh * .56, ww - 44, 3, '#8a6d34');
        fitText(g, 'KUALA LUMPUR', x + ww / 2, y + wh * .66, ww - 30, 19, 700);
      } else {
        g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#1e2831'], [.55, '#3e362c'], [1, '#6d5636']]);
        g.fillRect(x, y, ww, wh); // warm interior behind glass
        for (let k = 0; k < 4; k++) R(g, x + 16 + k * (ww - 32) / 4, y + 14, 24, 5, 'rgba(255,226,160,.95)');
        if (kind === 'mannequin') {
          const mx = x + ww / 2 + pick([-18, 0, 18]);
          g.fillStyle = pick(['rgba(14,12,10,.88)', 'rgba(60,24,32,.88)', 'rgba(24,36,52,.88)']);
          g.beginPath(); g.arc(mx, y + wh * .3, 13, 0, 7); g.fill();
          g.beginPath(); g.moveTo(mx - 19, y + wh * .8); g.lineTo(mx - 8, y + wh * .38);
          g.lineTo(mx + 8, y + wh * .38); g.lineTo(mx + 19, y + wh * .8); g.closePath(); g.fill();
          R(g, mx - 42, y + wh * .82, 84, 9, '#e6c887');
          plantPot(g, x + 26, y + wh * .94, .9, '#3c3c40');
        } else if (kind === 'poster') {
          poster(g, x + 18, y + 34, ww - 36, wh * .62, pick(['sale', 'food', 'drink']));
          R(g, x + 14, y + wh * .84, ww - 28, 8, 'rgba(240,220,180,.8)');
        } else {
          shelfUnit(g, x + 14, y + 36, ww - 28, wh * .66, { rows: 3, dark: true, palette: ['#c9a44a', '#8c1d40', '#e8e2d2', '#274b5c'] });
        }
        g.fillStyle = 'rgba(255,214,140,.12)'; g.fillRect(x, y + wh * .72, ww, wh * .28); // mall glow
        g.fillStyle = 'rgba(190,220,240,.2)'; g.beginPath(); // glass reflection
        g.moveTo(x + 12, y + wh); g.lineTo(x + ww * .5, y); g.lineTo(x + ww * .7, y); g.lineTo(x + ww * .32, y + wh);
        g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(230,200,135,.85)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + ww / 2, y); g.lineTo(x + ww / 2, y + wh); g.stroke(); g.lineWidth = 1;
      R(g, bx + 6, 0, 5, h, 'rgba(230,200,135,.55)'); // gold pinstripe on stone pier
    }
    R(g, 0, 0, w, 8, '#4c4c50'); R(g, 0, h - 10, w, 10, '#3c3c40');
  });
  const klccTex = tex(FW, FH, (g, w, h) => {
    R(g, 0, 0, w, h, '#101a22');
    const states = shuffled(['dark', 'dark', 'lit', 'blinds', 'dark', 'sheer', 'dark', 'lit',
      'dark', 'blinds', 'dark', 'dark', 'sheer', 'lit', 'dark', 'blinds', 'dark', 'dark',
      'sheer', 'lit', 'blinds', 'dark', 'sheer', 'dark']);
    for (let i = 0, x = 0; x < w; x += 56, i++) { // dark glass cells
      const st = states[i % states.length];
      glass(g, x + 8, 16, 42, h - 32, {
        dark: true, reflect: rnd(.35, .95),
        lit: st === 'lit' ? rnd(.45, .9) : 0, tone: pick(['warm', 'cool', 'tv']),
        blinds: st === 'blinds' ? rnd(.3, .9) : 0, blindCol: '#aebac0',
        curtainType: st === 'sheer' ? 'sheer' : null, curtainCol: '#cfd8da',
        silhouette: st === 'lit' ? pick(['person', 'plant', null]) : null,
      });
      if (i % 5 === 3) for (let vy = 0; vy < 3; vy++) R(g, x + 14, h - 44 + vy * 8, 30, 4, 'rgba(140,160,172,.55)'); // cell vent
    }
    for (let x = 0; x <= w; x += 56) { // curved stainless fins: bright spine, shaded flanks
      g.fillStyle = grad(g, x - 8, 0, x + 9, 0,
        [[0, 'rgba(70,84,94,0)'], [.32, '#5d6d78'], [.5, '#e8f0f4'], [.68, '#93a5b1'], [1, 'rgba(70,84,94,0)']]);
      g.fillRect(x - 8, 0, 17, h);
      g.fillStyle = grad(g, x + 9, 0, x + 24, 0, [[0, 'rgba(6,12,18,.42)'], [1, 'rgba(6,12,18,0)']]);
      g.fillRect(x + 9, 0, 15, h); // fin cast shadow
    }
    R(g, 0, 0, w, 14, grad(g, 0, 0, 0, 14, [[0, '#d7e2e8'], [1, '#7d8f9b']])); // floor band
    R(g, 0, h - 14, w, 14, grad(g, 0, h - 14, 0, h, [[0, '#93a5b1'], [1, '#54656f']]));
    g.fillStyle = 'rgba(255,255,255,.11)'; g.beginPath(); // broad sky reflection
    g.moveTo(w * .12, h); g.lineTo(w * .42, 0); g.lineTo(w * .6, 0); g.lineTo(w * .3, h); g.closePath(); g.fill();
  });
  const luxuryMallTex = tex(FW, FH, (g, w, h) => {
    g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#cfc8ba'], [1, '#a89f8d']]); g.fillRect(0, 0, w, h);
    grain(g, w, h, 1600, ['#8d8471', '#efe9da'], .1, 2);
    const kinds = shuffled(['mannequins', 'shelves', 'poster']).slice(0, 2);
    for (let i = 0; i < 2; i++) { // two wide storefront-height bays per tile
      const x = i * 512 + 30, ww = 452, y = 26, wh = h - 52;
      R(g, x - 12, y - 12, ww + 24, wh + 24, '#3a352c');
      R(g, x - 6, y - 6, ww + 12, wh + 12, '#c9a44a'); // gold trim
      // interior depth: back wall, side walls, ceiling, floor sheen
      g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#2a2118'], [.55, '#57493a'], [1, '#8a6d44']]);
      g.fillRect(x, y, ww, wh);
      g.fillStyle = 'rgba(20,16,12,.55)'; g.beginPath(); // left side wall
      g.moveTo(x, y); g.lineTo(x + 54, y + 30); g.lineTo(x + 54, y + wh - 34); g.lineTo(x, y + wh); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,230,190,.14)'; g.beginPath(); // right side wall light
      g.moveTo(x + ww, y); g.lineTo(x + ww - 54, y + 30); g.lineTo(x + ww - 54, y + wh - 34); g.lineTo(x + ww, y + wh); g.closePath(); g.fill();
      g.fillStyle = grad(g, 0, y + wh - 40, 0, y + wh, [[0, 'rgba(255,226,170,.06)'], [1, 'rgba(255,226,170,.4)']]);
      g.fillRect(x, y + wh - 40, ww, 40); // polished floor reflection band
      for (let k = 0; k < 7; k++) { // ceiling spots, two receding rows
        R(g, x + 34 + k * 62, y + 14, 32, 5, 'rgba(255,226,160,.95)');
        R(g, x + 62 + k * 56, y + 34, 22, 4, 'rgba(255,226,160,.55)');
      }
      if (kinds[i] === 'mannequins') {
        for (let k = 0; k < 5; k++) {
          const mx = x + 70 + k * 82, sc = k % 2 ? .88 : 1;
          g.fillStyle = 'rgba(20,16,12,.78)';
          g.beginPath(); g.arc(mx, y + wh * .34, 11 * sc, 0, 7); g.fill();
          g.beginPath(); g.moveTo(mx - 15 * sc, y + wh * .76); g.lineTo(mx - 7 * sc, y + wh * .42);
          g.lineTo(mx + 7 * sc, y + wh * .42); g.lineTo(mx + 15 * sc, y + wh * .76); g.closePath(); g.fill();
          R(g, mx - 24, y + wh * .78, 48, 8, 'rgba(240,220,180,.85)');
          R(g, mx - 18, y + wh * .86, 36, 4, 'rgba(240,220,180,.3)'); // floor reflection
        }
        poster(g, x + ww - 96, y + 48, 66, 92, 'sale');
      } else if (kinds[i] === 'poster') {
        poster(g, x + ww * .3, y + 36, ww * .4, wh * .6, pick(['sale', 'drink']));
        plantPot(g, x + 52, y + wh * .96, 1, '#3c3c40');
        personSil(g, x + ww * .78, y + wh * .56, 1.05, 'rgba(24,18,14,.8)');
      } else {
        shelfUnit(g, x + 64, y + 52, 196, wh * .62, { rows: 3, dark: true, palette: ['#c9a44a', '#e8e2d2', '#8c1d40', '#274b5c', '#54406e'] });
        shelfUnit(g, x + 292, y + 52, 120, wh * .62, { rows: 4, dark: true, palette: ['#e6c887', '#3a352c', '#a85f3c'] });
        personSil(g, x + ww * .52, y + wh * .58, 1.05, 'rgba(24,18,14,.8)');
      }
      g.fillStyle = 'rgba(190,220,240,.18)'; g.beginPath();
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
    const states = shuffled(['dark', 'lit', 'blinds', 'dark', 'sheer', 'open', 'dark', 'lit',
      'spandrel', 'blinds', 'dark', 'roman', 'sheer', 'lit', 'blinds', 'dark']);
    for (let i = 0, x = 0; x < w; x += 86, i++) {
      const st = states[i % states.length];
      if (st === 'spandrel') { // solid spandrel panel + small vision strip
        g.fillStyle = grad(g, x, 0, x + 86, 0, [[0, '#46545e'], [.5, '#5d707c'], [1, '#38464f']]);
        g.fillRect(x + 4, 12, 78, h - 24);
        glass(g, x + 4, 12, 78, 62, { dark: true, reflect: .8 });
        for (let vy = 0; vy < 4; vy++) R(g, x + 16, 110 + vy * 18, 54, 6, 'rgba(18,26,32,.7)');
      } else {
        glass(g, x + 4, 12, 78, h - 24, {
          reflect: rnd(.45, 1),
          lit: st === 'lit' ? rnd(.5, .95) : 0, tone: pick(['warm', 'warm', 'cool', 'tv']),
          blinds: st === 'blinds' ? rnd(.3, .92) : 0, blindCol: pick(['#e3ded0', '#c8d2d6']),
          curtainType: st === 'sheer' ? 'sheer' : st === 'roman' ? 'roman' : null,
          curtainCol: pick(CURTAIN_COLS), curtainCover: rnd(.3, .55),
          open: st === 'open', silhouette: pick(['person', 'plant', null]),
        });
      }
      if (rnd() < .3) R(g, x + 4, 12, 78, h - 24, pick(['rgba(150,190,210,.1)', 'rgba(220,190,140,.08)', 'rgba(0,0,0,.13)']));
      R(g, x + 4, 12 + (h - 24) * .62, 78, 5, 'rgba(24,34,42,.75)'); // transom
      g.fillStyle = grad(g, x, 0, x + 6, 0, [[0, '#5d707c'], [.5, '#c3d2db'], [1, '#46545e']]);
      g.fillRect(x, 0, 6, h); // mullion with highlight spine
      g.fillStyle = grad(g, x + 6, 0, x + 18, 0, [[0, 'rgba(0,0,0,.36)'], [1, 'rgba(0,0,0,0)']]);
      g.fillRect(x + 6, 0, 12, h);
    }
    R(g, 0, 0, w, 10, '#c3d2db'); R(g, 0, h - 12, w, 12, '#5d707c');
    R(g, 0, h - 14, w, 3, 'rgba(255,255,255,.3)');
  });

  // ---------- ground / shopfronts: 1024x320 = 15 m x 4.6 m, 3 bays ----------
  const GW = 1024, GH = 320, GB = GW / 3;
  // Shop interior with depth: ceiling light rows receding, side walls,
  // back-wall shelves/posters, counter, people, floor sheen, glass reflection.
  // kind: cafe | mart | retail | lobby | generic
  function shopInterior(g, x, y, w, h, kind = 'generic') {
    const warm = kind !== 'lobby' && kind !== 'mart';
    g.fillStyle = grad(g, x, y, x, y + h, warm
      ? [[0, '#ffedb8'], [.5, '#d9a45c'], [1, '#7a5527']]
      : [[0, '#f2f7f5'], [.55, '#b9cdc9'], [1, '#5d7076']]);
    g.fillRect(x, y, w, h);
    // side walls (perspective cheeks) + ceiling plane
    g.fillStyle = 'rgba(46,32,18,.34)'; g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w * .16, y + h * .14); g.lineTo(x + w * .16, y + h * .86); g.lineTo(x, y + h);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,246,224,.2)'; g.beginPath();
    g.moveTo(x + w, y); g.lineTo(x + w * .84, y + h * .14); g.lineTo(x + w * .84, y + h * .86); g.lineTo(x + w, y + h);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(60,44,26,.3)'; g.beginPath(); // ceiling
    g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * .84, y + h * .14); g.lineTo(x + w * .16, y + h * .14);
    g.closePath(); g.fill();
    for (let k = 0; k < 5; k++) { // ceiling lights, front row + receding row
      R(g, x + 16 + k * (w - 32) / 5, y + 10, 26, 5, 'rgba(255,248,220,.95)');
      R(g, x + w * .2 + k * (w * .6) / 5, y + h * .11, 17, 4, 'rgba(255,248,220,.6)');
    }
    const bx = x + w * .16, bw = w * .68, by = y + h * .14, bh = h * .72; // back wall
    const shelfPal = pick([undefined,
      ['#e8452c', '#f2c230', '#2e8c5a', '#2c6ee8', '#e87ab0', '#ff8c42'],
      ['#c8452c', '#e8a02c', '#7a4a2c', '#2e6d64', '#f3e5c8'],
      ['#274b5c', '#7fd4c1', '#f2c230', '#e87ab0', '#ffffff']]);
    if (kind === 'mart') {
      shelfUnit(g, bx + 6, by + 8, bw * .58, bh * .78, { rows: 4, palette: shelfPal });
      // glowing drinks fridge
      const fx = bx + bw * .68, fw2 = bw * .28;
      R(g, fx, by + 8, fw2, bh * .78, '#dff2f4');
      for (let r2 = 0; r2 < 4; r2++) for (let c2 = 0; c2 < 4; c2++)
        R(g, fx + 7 + c2 * (fw2 - 14) / 4, by + 16 + r2 * bh * .19, 11, bh * .13, pick(['#e8452c', '#2c6ee8', '#2e8c5a', '#f2c230', '#e87ab0']));
      g.strokeStyle = '#33383c'; g.lineWidth = 4; g.strokeRect(fx, by + 8, fw2, bh * .78); g.lineWidth = 1;
      R(g, fx + fw2 / 2 - 2, by + 8, 4, bh * .78, '#33383c');
    } else if (kind === 'cafe') {
      shelfUnit(g, bx + 6, by + 10, bw * .44, bh * .52, { rows: 3, dark: true, palette: ['#e8dcc0', '#c8452c', '#7a4a2c', '#f2c230'] });
      poster(g, bx + bw * .56, by + 12, bw * .3, bh * .46, pick(['food', 'drink', 'menu']));
      hangingLamp(g, x + w * .3, y + 16, .9); hangingLamp(g, x + w * .68, y + 16, .8);
      personSil(g, x + w * .42, y + h * .56, .95, 'rgba(46,32,20,.8)', true);
      personSil(g, x + w * .74, y + h * .5, 1, 'rgba(46,32,20,.72)');
    } else if (kind === 'retail') {
      shelfUnit(g, bx + 6, by + 8, bw * .5, bh * .8, { rows: 3, dark: true, palette: ['#c9a44a', '#e8e2d2', '#8c1d40', '#274b5c'] });
      poster(g, bx + bw * .62, by + 10, bw * .32, bh * .58, 'sale');
      personSil(g, x + w * .6, y + h * .54, 1, 'rgba(30,24,18,.78)');
    } else if (kind === 'lobby') {
      R(g, bx + bw * .3, by + 14, bw * .4, bh * .4, 'rgba(39,75,92,.85)'); // back panel
      g.fillStyle = '#ffe9c4'; fitText(g, 'LOBI · 大堂', bx + bw * .5, by + 14 + bh * .2, bw * .36, 22, 700);
      plantPot(g, x + w * .24, y + h * .92, 1.15, '#4a4034');
      plantPot(g, x + w * .8, y + h * .92, 1, '#4a4034');
      personSil(g, x + w * .52, y + h * .56, 1, 'rgba(30,36,40,.7)');
    } else {
      shelfUnit(g, bx + 6, by + 10, bw * .56, bh * .66, { rows: 3, dark: warm, palette: shelfPal });
      poster(g, bx + bw * .68, by + 12, bw * .26, bh * .5, pick(['notice', 'sale', 'food', 'drink', 'menu']));
      personSil(g, x + w * rnd(.3, .5), y + h * .56, .95, 'rgba(46,32,20,.75)');
      if (rnd() < .5) personSil(g, x + w * rnd(.6, .8), y + h * .54, .9, 'rgba(36,28,22,.65)');
    }
    // counter with display case + till, foreground silhouette layer
    const cy = y + h * .78, cx0 = x + w * rnd(.04, .1), cw0 = w * rnd(.78, .88);
    R(g, cx0, cy, cw0, h * .22, warm ? 'rgba(58,40,24,.92)' : 'rgba(44,54,58,.92)');
    R(g, cx0, cy, cw0, 7, 'rgba(255,240,210,.75)');
    R(g, x + w * .16, cy - h * .13, w * .34, h * .13, 'rgba(200,228,240,.5)'); // glass case
    for (let k = 0; k < 5; k++) R(g, x + w * .19 + k * w * .062, cy - h * .08, 14, h * .06, pick(['#e8a02c', '#c8452c', '#f3e5c8', '#7a4a2c']));
    R(g, x + w * .68, cy - h * .16, 30, h * .16, 'rgba(30,26,22,.9)'); // till
    R(g, x + w * .68 + 5, cy - h * .15, 20, 12, 'rgba(160,220,190,.85)');
    g.fillStyle = grad(g, 0, y + h - 18, 0, y + h, [[0, 'rgba(255,240,210,0)'], [1, 'rgba(255,240,210,.32)']]);
    g.fillRect(x, y + h - 18, w, 18); // floor sheen / threshold glow
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); // glass reflection
    g.moveTo(x + 8, y + h); g.lineTo(x + w * .42, y); g.lineTo(x + w * .6, y); g.lineTo(x + w * .27, y + h);
    g.closePath(); g.fill();
    g.strokeStyle = '#26221c'; g.lineWidth = 6; g.strokeRect(x, y, w, h); g.lineWidth = 1;
    R(g, x + w / 2 - 3, y, 6, h, 'rgba(38,34,28,.85)'); // centre mullion / door split
    R(g, x + w / 2 - 26, y + h * .52, 18, 5, '#c9ced2'); R(g, x + w / 2 + 8, y + h * .52, 18, 5, '#c9ced2'); // handles
  }
  // Fascia band: 3 different signs per tile (one per bay) unless split:false.
  // Round 3: `signs` is a theme POOL (5-6 entries); the triple + order are
  // drawn per texture, so shopfront textures no longer share one fixed trio.
  function groundTex(signIdx, paint, { split = true, signs = null } = {}) {
    return tex(GW, GH, (g, w, h) => {
      paint(g, w, h);
      if (split) {
        const pool = signs || [signIdx, signIdx + 5, signIdx + 9];
        const triple = shuffled(pool).slice(0, 3);
        for (let i = 0; i < 3; i++) {
          fascia(g, i * GB, 0, GB, 64, SIGN_CATALOG[triple[i] % SIGN_CATALOG.length]);
          if (i > 0) R(g, i * GB - 5, 0, 10, 64, 'rgba(30,24,18,.85)'); // sign divider
        }
      } else fascia(g, 0, 0, w, 64, SIGN_CATALOG[signIdx % SIGN_CATALOG.length]);
      R(g, 0, h - 14, w, 14, 'rgba(24,18,10,.5)');
    });
  }
  const shophouseGroundTex = groundTex(0, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#4a3d2c'); // shaded five-foot-way recess
    const kinds = shuffled(['cafe', 'shutter', 'generic', 'retail', 'mart']).slice(0, 3);
    const valCols = shuffled([['#c8452c', '#f3e5c8'], ['#1e6d64', '#eef3e4'], ['#c9a44a', '#54406e']]);
    for (let i = 0; i < 3; i++) {
      const bx = i * GB, kind = kinds[i];
      if (kind === 'shutter') { // half-open shutter, glow + crates beneath
        shutter(g, bx + 34, 92, GB - 68, h - 92, { open: .34, age: .7 });
        shopInterior(g, bx + 34, h - 96, GB - 68, 82, 'cafe');
        crates(g, bx + GB - 108, h - 8, 3);
      } else {
        shopInterior(g, bx + 34, 92, GB - 68, h - 92, kind);
        poster(g, bx + 46, 150, 52, 72, pick(['food', 'sale', 'drink'])); // poster on glass
        if (kind === 'cafe') { hangingLamp(g, bx + GB - 58, 96, .85, '#ffb340'); plantPot(g, bx + 52, h - 6, 1); }
      }
      const [c1, c2] = valCols[i]; // scalloped striped valance, colour per bay
      for (let x = bx + 22; x < bx + GB - 22; x += 26) {
        R(g, x, 64, 13, 30, c1); R(g, x + 13, 64, 13, 30, c2);
        g.fillStyle = c1; g.beginPath(); g.arc(x + 13, 94, 13, 0, Math.PI); g.fill();
        g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.arc(x + 13, 97, 13, 0, Math.PI); g.fill();
      }
      R(g, bx + 30, h - 20, GB - 60, 8, 'rgba(220,204,168,.7)'); // step / threshold
    }
    for (let i = 0; i <= 3; i++) { // five-foot-way columns (wrap-safe)
      const x = i * GB - 17;
      g.fillStyle = grad(g, x, 0, x + 34, 0, [[0, '#8a7350'], [.5, '#e6d9bd'], [1, '#77603f']]);
      g.fillRect(x, 64, 34, h - 64);
      R(g, x - 4, 64, 42, 16, '#d9c9a2'); R(g, x - 4, h - 30, 42, 16, '#b7a37e');
      if (i > 0 && i < 3) poster(g, x + 3, 150, 28, 40, 'notice'); // pasted notice on column
    }
    streaks(g, w, h, 10); mossAndGrime(g, w, h);
  }, { signs: [0, 4, 8, 1, 5, 9] });
  const fiveFootWayTex = groundTex(6, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#3d362b'); // deep arcade shade
    g.fillStyle = grad(g, 0, 64, 0, 96, [[0, 'rgba(16,12,8,.72)'], [1, 'rgba(16,12,8,0)']]);
    g.fillRect(0, 64, w, 32); // arcade soffit shadow
    for (let x = 70; x < w; x += 150) hangingLamp(g, x, 66, .62, '#ffe9c4'); // arcade lights
    g.fillStyle = grad(g, 0, h - 58, 0, h, [[0, '#6d6455'], [1, '#453e33']]); // tiled walkway hint
    g.fillRect(0, h - 58, w, 58);
    g.strokeStyle = 'rgba(30,26,20,.6)';
    for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 90, h - 58); g.stroke(); }
    const kinds = shuffled(['lobby', 'cafe', 'retail', 'generic']).slice(0, 3);
    for (let i = 0; i < 3; i++) { // glass set back between columns, use per bay
      const bx = i * GB;
      shopInterior(g, bx + 52, 96, GB - 104, h - 154, kinds[i]);
      R(g, bx + 52, 84, GB - 104, 12, '#c9a44a');
      if (kinds[i] !== 'lobby') poster(g, bx + GB - 96, 140, 40, 56, pick(['sale', 'food']));
      plantPot(g, bx + 66, h - 52, .95, '#5d4c34');
    }
    for (let i = 0; i <= 3; i++) { // square colonnade columns + capitals
      const x = i * GB - 24;
      g.fillStyle = grad(g, x, 0, x + 48, 0, [[0, '#9a8663'], [.45, '#e9dcbc'], [1, '#7d6c4c']]);
      g.fillRect(x, 64, 48, h - 64);
      R(g, x - 7, 64, 62, 18, '#d9c9a2'); R(g, x - 7, h - 26, 62, 18, '#a8926c');
      R(g, x + 6, 110, 36, 54, '#274b5c'); // small tenant plaque
      g.fillStyle = '#ffe9c4'; fitText(g, 'LOBI', x + 24, 130, 34, 17);
      fitText(g, '大堂', x + 24, 152, 34, 17);
    }
    streaks(g, w, h, 8);
  }, { signs: [6, 2, 9, 7, 10] });
  const kopitiamTex = groundTex(0, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#5d4630');
    const kinds = shuffled(['tables', 'counter', 'shelves']);
    for (let i = 0; i < 3; i++) {
      const bx = i * GB, kind = kinds[i];
      g.fillStyle = grad(g, bx, 64, bx, h, [[0, '#ffedb8'], [1, '#96683a']]);
      g.fillRect(bx + 16, 80, GB - 32, h - 80); // open front, warm interior
      g.fillStyle = 'rgba(46,32,18,.3)'; g.beginPath(); // side wall shade
      g.moveTo(bx + 16, 80); g.lineTo(bx + 58, 108); g.lineTo(bx + 58, h - 30); g.lineTo(bx + 16, h);
      g.closePath(); g.fill();
      shutter(g, bx + 16, 80, GB - 32, 54, { open: 0, age: .3 }); // rolled-up shutter header
      // ceiling fan
      const fx = bx + GB / 2;
      R(g, fx - 2, 134, 4, 18, '#3a2c1c');
      g.fillStyle = 'rgba(70,54,36,.85)';
      for (const dx of [-52, 52]) { g.beginPath(); g.ellipse(fx + dx, 156, 48, 7, dx < 0 ? .12 : -.12, 0, 7); g.fill(); }
      g.beginPath(); g.arc(fx, 156, 9, 0, 7); g.fill();
      for (let k = 0; k < 3; k++) hangingLamp(g, bx + 70 + k * 100, 140, .9);
      if (kind === 'tables') {
        for (let k = 0; k < 3; k++) { // marble tables + stools + seated diners
          const tx = bx + 44 + k * 104;
          if (k !== 1) personSil(g, tx + 6, h - 118, .92, 'rgba(46,32,20,.82)', true);
          R(g, tx, h - 74, 62, 8, '#efe6d2'); R(g, tx + 27, h - 66, 8, 52, '#4a3a28');
          R(g, tx - 16, h - 48, 24, 7, '#7a4a2c'); R(g, tx + 56, h - 48, 24, 7, '#7a4a2c');
          R(g, tx + 12, h - 88, 12, 14, '#c8452c'); R(g, tx + 38, h - 88, 12, 14, '#f3e5c8'); // cups
        }
        poster(g, bx + GB - 76, 176, 48, 66, 'menu');
      } else if (kind === 'counter') { // drinks counter, display case, queue
        R(g, bx + 34, h - 104, GB - 68, 92, 'rgba(58,40,24,.94)');
        R(g, bx + 34, h - 104, GB - 68, 8, 'rgba(255,240,210,.8)');
        R(g, bx + 48, h - 152, 150, 48, 'rgba(200,228,240,.5)');
        for (let k = 0; k < 6; k++) R(g, bx + 56 + k * 24, h - 128, 16, 20, pick(['#e8a02c', '#c8452c', '#f3e5c8', '#2e8c5a']));
        shelfUnit(g, bx + GB - 118, 176, 84, 76, { rows: 2, dark: true, palette: ['#e8dcc0', '#c8452c', '#f2c230'] });
        personSil(g, bx + 84, h - 176, 1, 'rgba(46,32,20,.85)'); // stall keeper
        personSil(g, bx + GB - 70, h - 120, 1.02, 'rgba(36,28,22,.8)'); // customer
      } else {
        shelfUnit(g, bx + 36, 172, 150, 104, { rows: 3, dark: true, palette: ['#e8dcc0', '#a85f3c', '#7a4a2c', '#c8452c'] });
        poster(g, bx + 206, 176, 56, 78, 'food');
        poster(g, bx + 206, 262, 56, 44, 'notice');
        crates(g, bx + 44, h - 6, 2);
        plantPot(g, bx + GB - 52, h - 6, 1);
      }
    }
    for (let i = 0; i <= 3; i++) { const x = i * GB - 14; R(g, x, 64, 28, h - 64, '#e0d0aa'); R(g, x, h - 26, 28, 12, '#a8926c'); }
  }, { signs: [0, 8, 4, 1, 5] });
  const martTex = groundTex(3, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#dfe6e4');
    const kinds = shuffled(['shelves', 'fridge', 'promo']);
    for (let i = 0; i < 3; i++) {
      const bx = i * GB, x = bx + 20, ww = GB - 40, y = 82, wh = h - 82, kind = kinds[i];
      g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#ffffff'], [1, '#c8d4d2']]); g.fillRect(x, y, ww, wh);
      for (let k = 0; k < 5; k++) R(g, x + 16 + k * (ww - 32) / 5, y + 10, 30, 6, 'rgba(255,255,240,.95)'); // ceiling strips
      if (kind === 'shelves') {
        shelfUnit(g, x + 14, y + 30, ww - 28, wh - 44, { rows: 4 });
      } else if (kind === 'fridge') { // drinks fridge wall + snack shelf
        for (let d = 0; d < 3; d++) {
          const fx = x + 14 + d * (ww - 28) / 3, fw2 = (ww - 28) / 3 - 8;
          R(g, fx, y + 30, fw2, wh - 52, '#dff2f4');
          for (let r2 = 0; r2 < 5; r2++) for (let c2 = 0; c2 < 3; c2++)
            R(g, fx + 7 + c2 * (fw2 - 14) / 3, y + 40 + r2 * (wh - 70) / 5, 13, 24, pick(['#e8452c', '#2c6ee8', '#2e8c5a', '#f2c230', '#e87ab0', '#ff8c42']));
          g.strokeStyle = '#33383c'; g.lineWidth = 4; g.strokeRect(fx, y + 30, fw2, wh - 52); g.lineWidth = 1;
        }
        R(g, x + 14, y + 22, ww - 28, 8, '#7fd4c1'); // fridge header glow strip
      } else { // promo stack + poster + counter
        shelfUnit(g, x + 14, y + 30, ww * .52, wh - 60, { rows: 3 });
        poster(g, x + ww * .62, y + 36, 76, 104, 'sale');
        for (let k = 0; k < 3; k++) { // promo cartons with labels
          const cx2 = x + ww * .62 + k * 6, cy2 = y + wh - 66 - k * 34;
          R(g, cx2, cy2, 84, 32, pick(['#e8c85a', '#d86a52', '#5d9a72']));
          R(g, cx2 + 8, cy2 + 8, 44, 7, 'rgba(255,250,238,.85)'); R(g, cx2 + 8, cy2 + 19, 30, 5, 'rgba(60,44,26,.5)');
        }
        personSil(g, x + ww * .34, y + wh * .52, 1, 'rgba(36,44,48,.78)');
      }
      g.fillStyle = 'rgba(190,220,240,.26)'; g.beginPath();
      g.moveTo(x + 10, y + wh); g.lineTo(x + ww * .45, y); g.lineTo(x + ww * .64, y); g.lineTo(x + ww * .3, y + wh);
      g.closePath(); g.fill();
      g.strokeStyle = '#33383c'; g.lineWidth = 6; g.strokeRect(x, y, ww, wh); g.lineWidth = 1;
      if (i === 1) { R(g, bx + GB / 2 - 3, y, 6, wh, '#33383c'); R(g, bx + GB / 2 - 34, y + wh * .48, 26, 6, '#c9ced2'); R(g, bx + GB / 2 + 8, y + wh * .48, 26, 6, '#c9ced2'); }
      poster(g, x + 18, y + 44, 44, 60, pick(['drink', 'sale', 'notice'])); // glass poster
    }
  }, { signs: [3, 2, 10, 5, 9] });
  const luxuryRetailTex = groundTex(11, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#3c3c40'); // Pavilion grey stone podium
    g.strokeStyle = 'rgba(20,20,24,.65)'; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 86) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x, h); g.stroke(); }
    g.lineWidth = 1; grain(g, w, h, 2000, ['#2c2c30', '#6a6a6e'], .16, 2);
    const kinds = shuffled(['mannequin', 'jewellery', 'poster', 'shelves']).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const bx = i * GB, x = bx + 36, ww = GB - 72, y = 92, wh = h - 92, kind = kinds[i];
      g.fillStyle = grad(g, x - 9, 0, x + ww + 9, 0, [[0, '#8a6d34'], [.5, '#f0d9a0'], [1, '#8a6d34']]);
      g.fillRect(x - 9, y - 9, ww + 18, wh + 9);
      g.fillStyle = grad(g, x, y, x, y + wh, [[0, '#241f18'], [.6, '#57493a'], [1, '#96754a']]);
      g.fillRect(x, y, ww, wh);
      g.fillStyle = 'rgba(16,12,10,.5)'; g.beginPath(); // side wall
      g.moveTo(x, y); g.lineTo(x + 36, y + 24); g.lineTo(x + 36, y + wh - 26); g.lineTo(x, y + wh); g.closePath(); g.fill();
      for (let k = 0; k < 4; k++) R(g, x + 26 + k * (ww - 52) / 4, y + 14, 30, 5, 'rgba(255,226,160,.95)');
      if (kind === 'mannequin') {
        const mx = bx + GB / 2;
        g.fillStyle = 'rgba(14,12,10,.88)';
        g.beginPath(); g.arc(mx, y + wh * .3, 14, 0, 7); g.fill();
        g.beginPath(); g.moveTo(mx - 20, y + wh * .82); g.lineTo(mx - 9, y + wh * .38);
        g.lineTo(mx + 9, y + wh * .38); g.lineTo(mx + 20, y + wh * .82); g.closePath(); g.fill();
        R(g, mx - 46, y + wh * .84, 92, 10, '#e6c887');
        plantPot(g, x + 34, y + wh * .96, .95, '#2c2c30');
      } else if (kind === 'jewellery') { // lit display cases in a row
        for (let k = 0; k < 3; k++) {
          const cx = x + 26 + k * (ww - 52) / 3, cw = (ww - 52) / 3 - 12;
          R(g, cx, y + wh * .52, cw, wh * .34, 'rgba(28,24,20,.94)');
          R(g, cx, y + wh * .44, cw, wh * .1, 'rgba(255,240,200,.92)'); // lit case top
          for (let j = 0; j < 3; j++) { g.fillStyle = '#f6d98a'; g.beginPath(); g.arc(cx + 14 + j * (cw - 28) / 2, y + wh * .49, 5, 0, 7); g.fill(); }
          R(g, cx + 6, y + wh * .62, cw - 12, 4, 'rgba(230,200,135,.6)');
        }
        poster(g, x + ww / 2 - 40, y + 36, 80, 66, 'sale');
      } else if (kind === 'shelves') {
        shelfUnit(g, x + 30, y + 40, ww - 60, wh * .62, { rows: 3, dark: true,
          palette: pick([['#c9a44a', '#e8e2d2', '#8c1d40'], ['#e6c887', '#274b5c', '#f3e5c8']]) });
        personSil(g, x + ww * .72, y + wh * .58, 1, 'rgba(24,18,14,.8)');
      } else {
        poster(g, x + ww * .22, y + 34, ww * .56, wh * .56, pick(['sale', 'drink']));
        shelfUnit(g, x + 34, y + wh * .72, ww - 68, wh * .22, { rows: 1, dark: true, palette: ['#c9a44a', '#e8e2d2'] });
      }
      g.fillStyle = 'rgba(190,220,240,.18)'; g.beginPath();
      g.moveTo(x + 16, y + wh); g.lineTo(x + ww * .5, y); g.lineTo(x + ww * .68, y); g.lineTo(x + ww * .34, y + wh);
      g.closePath(); g.fill();
    }
  }, { split: false }); // single PAVILION fascia across the podium
  const rollerShutterTex = groundTex(10, (g, w, h) => {
    R(g, 0, 64, w, h - 64, '#cbb98f');
    peeling(g, w, h, 12); streaks(g, w, h, 16);
    const kinds = shuffled(['closed', 'half', 'notice', 'open']).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const bx = i * GB, kind = kinds[i];
      shutter(g, bx + 30, 88, GB - 60, h - 88, {
        open: kind === 'half' ? .3 : kind === 'open' ? .58 : 0,
        col: pick(['#9aa0a4', '#8d9296', '#a8a29a', '#7d8a8c', '#b0a696', '#86939b']), age: rnd(.3, 1),
      });
      if (kind === 'half' || kind === 'open') {
        const ih = kind === 'open' ? 112 : 64;
        shopInterior(g, bx + 30, h - ih - 14, GB - 60, ih, pick(['generic', 'cafe', 'mart']));
        crates(g, bx + 44, h - 6, 2);
      }
      R(g, bx + 18, 80, 12, h - 80, '#8a7350'); R(g, bx + GB - 30, 80, 12, h - 80, '#8a7350'); // guide rails
      if (kind === 'notice') { // layered posters + faded notice
        poster(g, bx + 58, 128, 62, 86, 'notice');
        poster(g, bx + 150, 150, 56, 76, pick(['sale', 'food']));
        poster(g, bx + 96, 226, 70, 48, 'notice');
      } else {
        R(g, bx + GB / 2 - 44, 118, 88, 40, '#f3e5c8'); // faded notice
        const open2 = kind === 'half' || kind === 'open';
        g.fillStyle = '#7a2c2c'; fitText(g, open2 ? pick(['BUKA', 'OPEN']) : pick(['TUTUP', 'REHAT']), bx + GB / 2, 132, 80, 24);
        g.fillStyle = '#5d4c34'; fitText(g, open2 ? '营业' : '休息', bx + GB / 2, 150, 80, 18, 700);
      }
      if (rnd() < .7) acUnit(g, bx + GB - 84, 96, 46, 30, { age: rnd(.5, 1), pipeSide: 1 }); // AC above shutter
    }
    mossAndGrime(g, w, h);
  }, { signs: [10, 7, 1, 8, 2] });

  // ---------- awnings: 384x192 = 3 m tile, scalloped valance (alpha) ----------
  function awningTex(c1, c2) {
    return tex(384, 192, (g, w, h) => {
      const sw = pick([32, 48, 64]); // stripe pair width varies per awning (all divide 384)
      for (let x = 0; x < w; x += sw) { R(g, x, 0, sw / 2, h, c1); R(g, x + sw / 2, 0, sw / 2, h, c2); }
      for (let x = 0; x <= w; x += sw) { // seam stitching + fold shading
        R(g, x - 2, 0, 4, h, 'rgba(40,30,20,.4)');
        g.fillStyle = grad(g, x, 0, x + sw, 0, [[0, 'rgba(0,0,0,.2)'], [.5, 'rgba(255,255,255,.1)'], [1, 'rgba(0,0,0,.2)']]);
        g.fillRect(x, 0, sw, h);
      }
      g.fillStyle = grad(g, 0, 0, 0, h, [[0, 'rgba(255,255,255,.3)'], [.65, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.36)']]);
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) { // sun-fade patches, elongated + faint
        g.fillStyle = `rgba(255,246,224,${rnd(.04, .09)})`; g.beginPath();
        g.ellipse(rnd(w), rnd(h * .7), rnd(50, 110), rnd(7, 15), 0, 0, 7); g.fill();
      }
      grain(g, w, h, 900, ['#4a3a28', '#fff6e0'], .1, 2);
      R(g, 0, h - 34, w, 5, 'rgba(40,30,20,.55)'); // valance piping line
      g.globalCompositeOperation = 'destination-out'; // scallop cut-outs
      for (let x = 0; x <= w; x += sw) { g.beginPath(); g.arc(x + sw / 2, h, sw / 2, Math.PI, 0, true); g.fill(); }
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
      for (const dx of pick([[26, w - 26], [26], [w - 26]])) { // end-cap lamps
        g.fillStyle = 'rgba(255,226,160,.9)'; g.beginPath(); g.arc(dx, h / 2, 9, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,226,160,.3)'; g.beginPath(); g.arc(dx, h / 2, 20, 0, 7); g.fill();
      }
      grain(g, w, h, 600, ['#000', '#fff'], .06, 2);
    }, { repeat: false });
  }
  function signMaterial(main, sub, opts) {
    const t = signTexture(main, sub, opts);
    return mat(t, { roughness: .55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .32, bump: false });
  }
  // Backlit Pavilion-style lettering band (podium, one quad — never tiled)
  const pavilionSignTex = tex(1024, 192, (g, w, h) => {
    R(g, 0, 0, w, h, '#1c1c1e'); grain(g, w, h, 450, ['#3c3c40', '#0e0e10'], .2, 2);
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
      g.fillStyle = 'rgba(255,255,255,.05)'; // LED pixel columns
      for (let px = 0; px < w; px += 6) g.fillRect(px, 0, 2, h);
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
  // Shop glow: emissiveMap === map, slightly stronger than round 1 (.14 -> .2)
  // so interiors read lit at dusk without a second texture or draw call.
  const shopMat = (t, rough = .78, glow = .2) => mat(t, {
    roughness: rough, emissive: 0xffe2b0, emissiveMap: t, emissiveIntensity: glow, bump: false,
  });
  const materials = {
    shophouseCream: mat(textures.shophouseCream, { roughness: rnd(.8, .94) }),
    shophouseSage: mat(textures.shophouseSage, { roughness: rnd(.8, .94) }),
    shophouseRose: mat(textures.shophouseRose, { roughness: rnd(.8, .94) }),
    shophouseOchre: mat(textures.shophouseOchre, { roughness: rnd(.8, .94) }),
    charcoalGlass: mat(textures.charcoalGlass, { roughness: .34, metalness: .38, bumpScale: .25 }),
    beigeOffice: mat(textures.beigeOffice, { roughness: rnd(.82, .95) }),
    pavilionStone: mat(textures.pavilionStone, { roughness: .52, metalness: .18, bumpScale: .35 }),
    klccFins: mat(textures.klccFins, { roughness: .3, metalness: .42, bumpScale: .8 }),
    luxuryMall: mat(textures.luxuryMall, { roughness: .38, metalness: .22 }),
    glassCurtain: mat(textures.glassCurtain, { roughness: .26, metalness: .4, bumpScale: .2 }),
    shophouseGround: shopMat(textures.shophouseGround),
    fiveFootWay: shopMat(textures.fiveFootWay, .85, .16),
    kopitiam: shopMat(textures.kopitiam, .78, .24),
    mart24: shopMat(textures.mart24, .5, .22),
    luxuryRetail: shopMat(textures.luxuryRetail, .45, .2),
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
