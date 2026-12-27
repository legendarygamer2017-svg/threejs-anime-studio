// kl-swarm-roads.js — SWARM LANE 2/7 ROADS, ROUND 3 (standalone kit).
// Round 3: wet blotches were reading as dark stains — every damp/puddle/oil
// feature is smaller, lighter and lower-alpha, with the read carried by
// pale sky-sheen highlights + low roughness (reflection) instead of darkness.
// Decal defaults shrunk (wet 3.6x2.8 -> 2.6x2.0 m, puddle 2.6x1.9 -> 2.0x1.5),
// scatter density/size down. Finer aggregate speckle density up (same canvas
// sizes). No API/signature/UV change; defaults only.
// Round 2: paired colour+roughness maps (oil/puddles/polished tracks actually
// catch sky reflection, dry asphalt stays matte), irregular tar-seamed
// patches + utility trenches, alligator cracking + tar snakes, elongated oil
// drips, subtle damp/puddle patches baked into asphalt/bus-lane/sidewalk,
// per-slab sidewalk replacement + gum/moss/lifted edges, worn/missing tactile
// studs, silted drains with standing-water glints, 4-block kerb tile (block
// size unchanged, per-block repaint/fade/chips), segmented kerb heights,
// faded markings with worn chunks/gaps (zebra, stop, double-yellow, edge,
// box hatch). Additive only: makePuddle/makeWetPatch/addWetPatches +
// tactileBar. All pre-round-2 exports, signatures and UV scales unchanged
// EXCEPT KERB_UV_PER_M (1/1.2 -> 1/2.4: tile now holds 4 blocks, still
// .6 m/block — always read the constant, never hardcode it).
// KL Street-View road dressing: black/white kerb blocks, worn YELLOW zebra,
// yellow box junction, double yellow, red bus/no-waiting lane with yellow
// Malay lettering, faded arrows/dashes/stop lines, patched desaturated
// asphalt + oil stains, drains/manholes/cracks, narrow uneven sidewalks
// with tactile + covered drains, Pavilion/KLCC stone pavers, painted names.
//
// INTEGRATION (coordinator, kl-osm-city-library.js — not edited by this lane):
//   import { createKLRoadKit } from './kl-swarm-roads.js';
//   const RK = createKLRoadKit(THREE, { seed: 27 });
//   // 1) Drop-in material swaps (same names/shapes as v1 M.*):
//   M.asphalt = RK.materials.asphalt;      // roadB  (UV already len/9, w*2/9)
//   M.paving  = RK.materials.paving;       // paveB  (UV len/4, sw/4 ok)
//   M.kerbBW  = RK.materials.kerbBW;       // kerbB  — CHANGE u: len/.55 -> len*RK.KERB_UV_PER_M
//   M.busLane = RK.materials.busLane;      // busB   (UV len/8, 1 ok)
//   M.yellowPaint = RK.materials.yellowPaintWorn; // zebra bucket, uv 0..1/stripe
//   M.white   = RK.materials.whitePaintWorn;      // lineB (set u=len/3)
//   M.yellow  = RK.materials.yellowPaintWorn;      // dashB (uv 0..1/dash)
//   M.dark    = RK.materials.patch;               // wearB (uv 0..1/patch)
//   // 2) Extra buckets per tile (same {pos,nor,uv,idx,n} shape as v1 bucket()):
//   const boxB = RK.bucket(), dyB = RK.bucket(), tactB = RK.bucket(), drainB = RK.bucket();
//   RK.addBoxJunction(boxB, { cx, cz, w: 13, d: 13, rot });            // at lights[]
//   RK.addDoubleYellow(dyB, { x1, z1, x2, z2, halfW: w, side: 1 });    // kerb edge
//   RK.addSidewalkRun({ pave: paveB, kerb: kerbB, tactile: tactB, drain: drainB },
//                     { x1, z1, x2, z2, halfW: w, side: -1, width: 2.2 }); // narrow/uneven
//   RK.addDashes(dashB, { x1, z1, x2, z2 }); RK.addStopLine(zb, { cx, cz, rot, width: 11 });
//   // 3) Decal meshes (few, hero spots only — not per tile): arrows, lettering,
//   //    painted names, manholes, grates, oil/patch/crack decals.
//   group.add(RK.makeArrow({ kind: 'straightLeft', x, z, rot }));
//   group.add(RK.makeBusLaneLettering({ x, z, rot }));       // LALUAN BAS / DILARANG MENUNGGU
//   group.add(RK.makeRoadNamePaint('Jln Bukit Bintang', { x, z, rot }));
//   // ROUND 2 optional: wet sheen buckets (sparse, merged per tile) —
//   //   const wetB = RK.bucket(), pudB = RK.bucket();
//   //   RK.dressSegment({ wet: wetB, puddle: pudB }, seg, { wet: true, puddles: true });
//   //   mesh(wetB, RK.materials.wet); mesh(pudB, RK.materials.puddle);
//   //   hero spots: group.add(RK.makePuddle({ x, z, rot })); RK.makeWetPatch(...)
//   //   sidewalk tactile now opt-in per run + drain grate mix:
//   //   RK.addSidewalkRun({ pave, kerb, tactile, drain, grate }, { ..., tactile: true });
//   // rot convention everywhere: rot = Math.atan2(dx, dz) of travel direction;
//   // local +Z = direction of travel, local +X = RIGHT of travel (n = (-dz, dx)/len;
//   MY left-hand traffic: approach lane / bus lane sit at local -X).
//   // Y layers: road .02 < bus .035 < wear .04 < paint .055 < lettering .065
//   //           < sidewalk .07 < kerb top .12  (RK.LAYERS).

export function createKLRoadKit(THREE, { seed = 27, anisotropy = 8 } = {}) {
  let s = seed * 9301 + 49297;
  const rnd = (a = 1, b) => { s = (s * 9301 + 49297) % 233280; const r = s / 233280; return b === undefined ? r * a : a + r * (b - a); };
  const pick = arr => arr[Math.floor(rnd(arr.length)) % arr.length];
  const hash = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
  const LAYERS = { road: .02, bus: .035, wear: .04, paint: .055, lettering: .065, sidewalk: .07, kerbTop: .12 };
  const KERB_UV_PER_M = 1 / 2.4; // one texture tile = 2 black + 2 white blocks, .6 m each

  // ---------- canvas texture plumbing ----------
  function texFromCanvas(c, { repeat = true, srgb = true } = {}) {
    const t = new THREE.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropy;
    return t;
  }
  function canvasTex(w, h, draw, opts = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    return texFromCanvas(c, opts);
  }
  // Paired colour + roughness canvases drawn in one pass so wet/oil/polished
  // features line up: draw(g, r, w, h), r starts at baseRough grey (white =
  // rough). Roughness texture is linear (no sRGB), same UVs as colour.
  function pairedTex(w, h, draw, { baseRough = 232 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const rc = document.createElement('canvas'); rc.width = w; rc.height = h;
    const r = rc.getContext('2d');
    r.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`; r.fillRect(0, 0, w, h);
    draw(c.getContext('2d'), r, w, h);
    return { map: texFromCanvas(c), rough: texFromCanvas(rc, { srgb: false }) };
  }
  const roughFill = (r, v, a = 1) => { r.globalAlpha = a; r.fillStyle = `rgb(${v},${v},${v})`; };
  // irregular closed blob path (puddle / oil / damp outline), pts precomputed
  const blobPts = (cx, cy, rx, ry, wobble = .35) => {
    const pts = [], n = 11;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, k = 1 - wobble / 2 + rnd(wobble);
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return pts;
  };
  const blobPath = (g, pts, ox = 0, oy = 0) => {
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length];
      const mx = (x + nx) / 2 + ox, my = (y + ny) / 2 + oy;
      if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(x + ox, y + oy, mx, my);
    });
    g.closePath();
  };
  // fill a blob on colour (+ optionally roughness) at 9 wrap offsets = seamless
  const blobFill = (g, r, w, h, pts, col, roughV = null, roughA = 1) => {
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const oxs = [0, ...(Math.min(...xs) < 0 ? [w] : []), ...(Math.max(...xs) > w ? [-w] : [])];
    const oys = [0, ...(Math.min(...ys) < 0 ? [h] : []), ...(Math.max(...ys) > h ? [-h] : [])];
    for (const ox of oxs) for (const oy of oys) {
      g.fillStyle = col; blobPath(g, pts, ox, oy); g.fill();
      if (r && roughV !== null) { roughFill(r, roughV, roughA); blobPath(r, pts, ox, oy); r.fill(); r.globalAlpha = 1; }
    }
  };
  const speckle = (g, w, h, n, cols, aMax = .5, sz = 2) => {
    for (let i = 0; i < n; i++) { g.globalAlpha = rnd(aMax); g.fillStyle = pick(cols); g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1); }
    g.globalAlpha = 1;
  };
  // soft blotch, wrap-drawn only where it crosses an edge (seamless tiles
  // without paying 9 gradient fills for every interior blotch)
  const blotch = (g, w, h, x, y, r, col, a) => {
    const oxs = [0, ...(x - r < 0 ? [w] : []), ...(x + r > w ? [-w] : [])];
    const oys = [0, ...(y - r < 0 ? [h] : []), ...(y + r > h ? [-h] : [])];
    for (const ox of oxs) for (const oy of oys) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0));
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  };
  const crack = (g, x, y, len, ang, col = 'rgba(18,18,18,.55)', lw = 1.6) => {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y);
    let px = x, py = y, a = ang;
    for (let d = 0; d < len; d += 9) { a += rnd(-.55, .55); px += Math.cos(a) * 9; py += Math.sin(a) * 9; g.lineTo(px, py); }
    g.stroke(); g.lineWidth = 1;
    if (len > 110 && rnd() < .75) crack(g, px, py, len * .38, a + rnd(.7, 1.5) * (rnd() < .5 ? -1 : 1), col, lw * .7);
  };
  // alligator (fatigue) cracking: jittered polygonal cell network in a patch
  const alligator = (g, cx, cy, rad, col = 'rgba(20,20,20,.5)') => {
    g.strokeStyle = col; g.lineWidth = 1.4;
    const cell = rad / 3.2, pts = [];
    for (let ix = -3; ix <= 3; ix++) { pts.push([]);
      for (let iy = -3; iy <= 3; iy++)
        pts[ix + 3].push([cx + ix * cell + rnd(-cell * .3, cell * .3), cy + iy * cell + rnd(-cell * .3, cell * .3)]);
    }
    for (let ix = 0; ix < 7; ix++) for (let iy = 0; iy < 7; iy++) {
      const d = Math.hypot(pts[ix][iy][0] - cx, pts[ix][iy][1] - cy);
      if (d > rad) continue;
      if (ix < 6) { g.beginPath(); g.moveTo(...pts[ix][iy]); g.lineTo(...pts[ix + 1][iy]); g.stroke(); }
      if (iy < 6) { g.beginPath(); g.moveTo(...pts[ix][iy]); g.lineTo(...pts[ix][iy + 1]); g.stroke(); }
    }
    g.lineWidth = 1;
  };
  // tar-snake crack seal: glossy black wavy ribbon (low roughness)
  const tarSnake = (g, r, w, h, x, y, len, ang) => {
    // one shared point list drawn to colour + roughness (margins keep it in-tile)
    const pts = [[x, y]]; let px = x, py = y, a = ang;
    for (let d = 0; d < len; d += 16) { a += rnd(-.5, .5); px += Math.cos(a) * 16; py += Math.sin(a) * 16; pts.push([px, py]); }
    for (const [ctx, style] of [[g, 'rgba(16,16,18,.88)'], ...(r ? [[r, 'rgb(70,70,70)']] : [])]) {
      ctx.strokeStyle = style; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); pts.forEach(([qx, qy], i) => i ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy)); ctx.stroke();
      ctx.lineWidth = 1;
    }
  };
  // erode painted canvas: asphalt-coloured chips + tyre scuffs (destination-out
  // only works on transparent decals; for opaque paint use chip colour instead)
  const erode = (g, w, h, amount = 1, chip = null) => {
    const n = Math.floor(900 * amount);
    for (let i = 0; i < n; i++) {
      if (chip) { g.fillStyle = chip; g.globalAlpha = rnd(.25, .85); }
      else { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = rnd(.3, .95); g.fillStyle = '#000'; }
      g.fillRect(rnd(w), rnd(h), rnd(1, 7), rnd(1, 4));
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.strokeStyle = chip ? 'rgba(40,40,40,.35)' : 'rgba(0,0,0,0)';
    for (let i = 0; i < 7 * amount; i++) { // scuff arcs
      g.beginPath(); g.arc(rnd(w), rnd(h), rnd(18, 70), rnd(6.3), rnd(6.3) + rnd(.4, 1.4)); g.stroke();
    }
  };

  // ---------- textures ----------
  // Patched, desaturated KL asphalt: grey-brown, aggregate, tar-seamed repair
  // patches + utility trench, oil drips, alligator cracks, tar snakes,
  // polished wheel tracks, subtle damp/puddle patches. Tile = 9 m (v1 UV).
  // Colour + roughness in one pass: puddle ~.12, oil ~.35, polished ~.62,
  // tar ~.3, dry asphalt ~.93 (roughnessMap green channel, material rough=1).
  function makeAsphaltMaps() {
    return pairedTex(1024, 1024, (g, r, w, h) => {
      g.fillStyle = '#666965'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(60, 220),
        pick(['rgba(116,114,106,A)', 'rgba(76,78,76,A)', 'rgba(98,94,84,A)', 'rgba(62,64,64,A)']), rnd(.06, .16).toFixed(2));
      speckle(g, w, h, 44000, ['#4a4d4b', '#6e716c', '#83867e', '#353837', '#97998f'], .5, 2);
      speckle(g, w, h, 3400, ['#a8aa9e', '#2e3030'], .55, 3); // coarse exposed aggregate
      // polished wheel tracks (two soft dark bands along V = travel dir)
      for (const fx of [.27, .73]) {
        blotch(g, w, h, w * fx, h / 2, w * .16, 'rgba(48,50,50,A)', .11);
        blotch(r, w, h, w * fx, h / 2, w * .15, 'rgba(158,158,158,A)', .6);
      }
      // damp patches first (under patches/oil): dark halo + still puddle core
      // with a pale sky rim on one side — subtle, post-rain KL, not a flood.
      for (let i = 0; i < 2; i++) {
        const cx = rnd(w * .18, w * .82), cy = rnd(h * .18, h * .82);
        const rx = rnd(36, 76), ry = rx * rnd(.45, .7);
        blobFill(g, r, w, h, blobPts(cx, cy, rx * 1.3, ry * 1.35, .4), 'rgba(64,70,72,.15)', 150, .35);
        const core = blobPts(cx, cy, rx, ry, .38);
        blobFill(g, r, w, h, core, 'rgba(92,106,116,.24)', 56, .7);
        g.strokeStyle = 'rgba(200,216,228,.24)'; g.lineWidth = 3; // sky rim
        blobPath(g, core.map(([x, y]) => [x - 3, y - 4])); g.stroke(); g.lineWidth = 1;
        blotch(g, w, h, cx - rx * .3, cy - ry * .3, rx * .7, 'rgba(175,194,208,A)', .2);
        blotch(g, w, h, cx + rx * .25, cy + ry * .2, rx * .45, 'rgba(200,216,228,A)', .13);
      }
      // repair patches: irregular quad, tar seam, own aggregate + age tint.
      // One newer (near-black), one older (grey, alligator-cracked), plus a
      // long utility trench strip across the tile.
      const patch = (px, py, pw, ph, tint, roughV, cracked, flat = false) => {
        const j = () => flat ? 0 : rnd(-14, 14); // flat = trench, seams wrap cleanly
        const pts = [[px + j(), py + j()], [px + pw + j(), py + j()],
                     [px + pw + j(), py + ph + j()], [px + j(), py + ph + j()]];
        const path = ctx => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
        g.fillStyle = tint; path(g); g.fill();
        roughFill(r, roughV); path(r); r.fill(); r.globalAlpha = 1;
        g.save(); path(g); g.clip();
        g.translate(px, py); speckle(g, pw, ph, 3200, ['#2c2e2e', '#5c5e5a', '#777a72'], .5, 2); g.restore();
        g.strokeStyle = 'rgba(20,20,20,.72)'; g.lineWidth = 7; path(g); g.stroke(); // tar seam
        g.strokeStyle = 'rgba(150,148,138,.28)'; g.lineWidth = 2; // seam highlight / squeeze-out
        g.save(); g.translate(3, 3); path(g); g.stroke(); g.restore(); g.lineWidth = 1;
        if (cracked) alligator(g, px + pw / 2, py + ph / 2, Math.min(pw, ph) * .42);
        crack(g, px + rnd(pw), py, ph * .8, Math.PI / 2 + rnd(-.3, .3), 'rgba(18,18,18,.5)', 2);
      };
      patch(rnd(60, 300), rnd(60, 300), rnd(170, 280), rnd(120, 210), 'rgba(44,46,47,.62)', 218, false);
      patch(rnd(560, 760), rnd(540, 760), rnd(180, 260), rnd(130, 200), 'rgba(84,82,75,.5)', 238, true);
      patch(-20, rnd(430, 560), w + 40, rnd(64, 92), 'rgba(52,54,53,.55)', 226, false, true); // trench
      // oil: elongated drip trails along travel + blot core + faint sheen edge
      for (let i = 0; i < 6; i++) {
        const cx = rnd(w * .1, w * .9), cy = rnd(h * .1, h * .9);
        blobFill(g, r, w, h, blobPts(cx, cy, rnd(14, 32), rnd(34, 80), .45), 'rgba(24,24,28,.34)', 92, .7);
        blotch(g, w, h, cx, cy, rnd(14, 32), 'rgba(20,20,24,A)', rnd(.14, .26).toFixed(2));
        g.strokeStyle = 'rgba(140,130,175,.28)'; g.lineWidth = 3; // iridescent edge, barely there
        g.beginPath(); g.ellipse(cx, cy, rnd(26, 48), rnd(40, 70), 0, rnd(6.3), rnd(6.3) + 1.6); g.stroke(); g.lineWidth = 1;
      }
      for (let i = 0; i < 7; i++) crack(g, rnd(80, w - 80), rnd(80, h - 80), rnd(110, 340), rnd(6.3), 'rgba(18,18,18,.55)', 2.4);
      alligator(g, rnd(200, 820), rnd(200, 820), rnd(70, 120));
      tarSnake(g, r, w, h, rnd(120, 400), rnd(650, 900), rnd(220, 380), rnd(-.5, .5));
      tarSnake(g, r, w, h, rnd(600, 880), rnd(120, 320), rnd(180, 300), rnd(2.6, 3.6));
      // faded old paint ghost + a second, offset ghost (re-marked lane)
      g.fillStyle = 'rgba(220,215,190,.10)'; g.fillRect(w * .48, 0, 12, h);
      g.fillStyle = 'rgba(220,215,190,.06)'; g.fillRect(w * .48 + 34, 0, 12, h);
      // kerb-side grit / leaf litter speckle bands at tile V edges
      for (const fy of [.02, .98]) for (let i = 0; i < 500; i++) {
        g.globalAlpha = rnd(.15, .5); g.fillStyle = pick(['#6e5c3a', '#55663c', '#8a7a52', '#3c3a34']);
        g.fillRect(rnd(w), h * fy + rnd(-16, 16), rnd(2, 6), rnd(1, 3));
      }
      g.globalAlpha = 1;
    }, { baseRough: 238 });
  }
  const makeAsphaltTexture = () => makeAsphaltMaps().map;
  // Narrow KL sidewalk concrete: 2x2 slabs/tile (tile = 4 m in v1 pave UV),
  // per-slab tint incl. one newer replacement slab + one sunken/stained slab,
  // lifted-edge shadow, joints with moss, gum spots, leaf stains, damp patch
  // (low roughness), cracks, kerb grime at foot.
  function makePavingMaps() {
    return pairedTex(512, 512, (g, r, w, h) => {
      g.fillStyle = '#a89f8f'; g.fillRect(0, 0, w, h);
      const slabTints = ['rgba(255,250,235,.13)', 'rgba(70,64,52,.16)', // newer / sunken
                         'rgba(120,110,92,.14)', 'rgba(96,92,80,.10)'];
      for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) {
        g.fillStyle = slabTints[ix + iy * 2];
        g.fillRect(ix * 256, iy * 256, 256, 256);
        roughFill(r, [226, 244, 236, 232][ix + iy * 2]); r.fillRect(ix * 256, iy * 256, 256, 256); r.globalAlpha = 1;
      }
      // replacement slab reads newer: cleaner speckle + sharper edge highlight
      g.save(); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
      speckle(g, 256, 256, 2600, ['#c9c0aa', '#9a927c'], .45, 2); g.restore();
      g.strokeStyle = 'rgba(255,252,240,.5)'; g.lineWidth = 3; g.strokeRect(2, 2, 252, 252); g.lineWidth = 1;
      // sunken slab: pooled damp sheen in its low corner
      blobFill(g, r, w, h, blobPts(384, 150, 76, 50, .4), 'rgba(86,92,88,.2)', 130, .45);
      blotch(g, w, h, 362, 132, 54, 'rgba(185,202,214,A)', .2);
      for (let i = 0; i < 20; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(34, 120),
        pick(['rgba(92,86,72,A)', 'rgba(140,132,112,A)', 'rgba(80,94,64,A)']), rnd(.08, .2).toFixed(2));
      speckle(g, w, h, 21000, ['#8f8674', '#beb4a0', '#7a7260', '#cfc6b2'], .5, 2);
      // chewing-gum spots + leaf stains (the KL sidewalk signature)
      for (let i = 0; i < 46; i++) {
        g.fillStyle = pick(['rgba(52,50,48,.75)', 'rgba(70,68,64,.7)', 'rgba(38,38,38,.8)']);
        g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(2.5, 6), rnd(2, 4.5), rnd(3), 0, 7); g.fill();
      }
      for (let i = 0; i < 12; i++) { // brown leaf-print stains
        g.fillStyle = pick(['rgba(110,84,44,.35)', 'rgba(88,96,52,.32)']);
        g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(7, 15), rnd(3, 6), rnd(3), 0, 7); g.fill();
      }
      // joints: dark groove + moss creeping along it + lifted-edge shadow
      g.strokeStyle = 'rgba(62,58,48,.92)'; g.lineWidth = 7;
      for (let i = 0; i <= 2; i++) {
        g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke();
      }
      g.lineWidth = 1;
      for (let i = 0; i < 260; i++) { // moss in joints
        const onV = rnd() < .5, at = pick([0, 256, 512]) + rnd(-7, 7), along = rnd(w);
        g.globalAlpha = rnd(.25, .7); g.fillStyle = pick(['#4c6038', '#5f7442', '#3c4c2e']);
        g.fillRect(onV ? at : along, onV ? along : at, rnd(2, 7), rnd(2, 5));
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(40,38,32,.4)'; g.fillRect(256, 256, 256, 9); // lifted slab shadow lip
      g.fillStyle = 'rgba(255,252,240,.35)'; g.fillRect(256, 247, 256, 5);
      for (let i = 0; i < 6; i++) crack(g, rnd(40, w - 40), rnd(40, h - 40), rnd(70, 220), rnd(6.3), 'rgba(50,46,38,.55)', 2);
      // corner chip on one slab
      g.fillStyle = 'rgba(88,82,70,.9)'; g.beginPath();
      g.moveTo(512, 470); g.lineTo(512, 512); g.lineTo(466, 512); g.closePath(); g.fill();
      speckle(g, w, h, 0, []); // (keeps rnd stream stable if edited)
      const gr = g.createLinearGradient(0, h - 64, 0, h); // grime/moss at kerb foot
      gr.addColorStop(0, 'rgba(40,44,32,0)'); gr.addColorStop(1, 'rgba(40,44,32,.52)');
      g.fillStyle = gr; g.fillRect(0, h - 64, w, 64);
      const rr = r.createLinearGradient(0, h - 64, 0, h); // damp foot = smoother
      rr.addColorStop(0, 'rgba(150,150,150,0)'); rr.addColorStop(1, 'rgba(150,150,150,.55)');
      r.fillStyle = rr; r.fillRect(0, h - 64, w, 64);
    }, { baseRough: 236 });
  }
  const makePavingTexture = () => makePavingMaps().map;
  // Pavilion / KLCC stone pavers: big granite tiles, subtle warm/cool checker,
  // damp streaks + gum + polished traffic sheen (roughness variation).
  function makeStonePaverMaps() {
    return pairedTex(512, 512, (g, r, w, h) => {
      const tones = ['#b6b0a2', '#aca596', '#bcb6a8', '#a8a294'];
      for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) {
        g.fillStyle = tones[(ix + iy * 2 + ((ix + iy) % 2)) % 4];
        g.fillRect(ix * 256, iy * 256, 256, 256);
        roughFill(r, 128 + ((ix + iy) % 2) * 26); r.fillRect(ix * 256, iy * 256, 256, 256); r.globalAlpha = 1;
      }
      speckle(g, w, h, 30000, ['#8b8474', '#d6cfbe', '#6f6a5e', '#e8e2d2', '#57534a'], .5, 2);
      for (let i = 0; i < 10; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(40, 120), 'rgba(90,84,70,A)', .12);
      for (let i = 0; i < 4; i++) { // damp streaks running to a joint
        const x = rnd(w), yy = rnd(h);
        blobFill(g, r, w, h, blobPts(x, yy, rnd(16, 34), rnd(56, 110), .3),
          'rgba(92,98,94,.18)', 96, .45);
        blotch(g, w, h, x - 8, yy - 30, 44, 'rgba(190,206,218,A)', .16); // sheen
      }
      for (let i = 0; i < 22; i++) {
        g.fillStyle = 'rgba(50,48,46,.7)';
        g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(2.5, 5.5), rnd(2, 4), rnd(3), 0, 7); g.fill();
      }
      g.strokeStyle = 'rgba(66,62,54,.95)'; g.lineWidth = 5;
      for (let i = 0; i <= 2; i++) {
        g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke();
      }
      g.lineWidth = 1;
    }, { baseRough: 140 });
  }
  const makeStonePaverTexture = () => makeStonePaverMaps().map;
  // Black/white kerb blocks: tile = 2 white + 2 black blocks (2.4 m, .6 m
  // each) so repaint/fade/chips vary block to block instead of every repeat:
  // one fresh white, one faded white, one deep black, one greyed black;
  // concrete chips, vertical cracks, moss + grime at foot, worn top edge.
  function makeKerbMaps() {
    return pairedTex(512, 128, (g, r, w, h) => {
      const blocks = [ // [colour, roughV] white, black, white, black
        ['#efede4', 178], ['#22242a', 196], ['#d9d5c6', 224], ['#3a3d42', 232]];
      blocks.forEach(([col, rv], i) => {
        g.fillStyle = col; g.fillRect(i * 128, 0, 128, h);
        roughFill(r, rv); r.fillRect(i * 128, 0, 128, h); r.globalAlpha = 1;
      });
      speckle(g, w, h, 4600, ['#8a877c', '#55534c', '#c9c5b8'], .45, 2);
      for (let i = 0; i < 34; i++) { // tyre scuffs / scrapes
        g.fillStyle = i % 2 ? 'rgba(20,20,22,.34)' : 'rgba(215,212,200,.3)';
        g.fillRect(rnd(w), rnd(h * .3, h * .82), rnd(12, 54), rnd(2, 6));
      }
      for (let i = 0; i < 26; i++) { // paint chips exposing grey concrete
        const x = rnd(w), y = rnd(h * .15, h * .9);
        g.fillStyle = pick(['rgba(140,136,124,.95)', 'rgba(116,112,100,.95)']);
        g.beginPath(); g.ellipse(x, y, rnd(2.5, 8), rnd(1.8, 4.5), rnd(3), 0, 7); g.fill();
        roughFill(r, 246); r.beginPath(); r.ellipse(x, y, 7, 4, 0, 0, 7); r.fill(); r.globalAlpha = 1;
      }
      for (let i = 0; i < 4; i++) // vertical hairline cracks
        crack(g, rnd(w), 4, h * rnd(.5, .95), Math.PI / 2 + rnd(-.16, .16), 'rgba(34,34,32,.6)', 2);
      for (let i = 0; i < 4; i++) { // block joints
        g.fillStyle = 'rgba(28,28,26,.6)'; g.fillRect(i * 128 - 3, 0, 6, h);
        g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(i * 128 + 3, 0, 2, h);
      }
      for (let i = 0; i < 90; i++) { // moss at foot
        g.globalAlpha = rnd(.2, .65); g.fillStyle = pick(['#4c6038', '#3c4c2e', '#5f7442']);
        g.fillRect(rnd(w), h - rnd(4, 26), rnd(3, 10), rnd(2, 5));
      }
      g.globalAlpha = 1;
      const gr = g.createLinearGradient(0, h - 36, 0, h);
      gr.addColorStop(0, 'rgba(35,34,28,0)'); gr.addColorStop(1, 'rgba(35,34,28,.68)');
      g.fillStyle = gr; g.fillRect(0, h - 36, w, 36);
      const rr = r.createLinearGradient(0, h - 36, 0, h); // damp foot
      rr.addColorStop(0, 'rgba(140,140,140,0)'); rr.addColorStop(1, 'rgba(140,140,140,.5)');
      r.fillStyle = rr; r.fillRect(0, h - 36, w, 36);
      g.fillStyle = 'rgba(255,255,255,.32)'; g.fillRect(0, 0, w, 6); // worn top edge
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 6, w, 4);
    }, { baseRough: 210 });
  }
  const makeKerbTexture = () => makeKerbMaps().map;
  // Tactile paving (yellow, dot grid), worn + dirty between studs: a few
  // studs flattened/missing (dark socket), some polished bright by shoes,
  // cracked tile corner, grime wash. One tile repeats along the strip, so
  // wear is kept sparse — it must not read as a pattern at distance.
  function makeTactileTexture() {
    return canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#bb9a48'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 1600, ['#a8842e', '#dec06a', '#6e5c34'], .5, 2);
      for (let i = 0; i < 7; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(18, 46), 'rgba(84,70,38,A)', .3);
      for (let ix = 0; ix < 5; ix++) for (let iy = 0; iy < 5; iy++) {
        const x = 14 + ix * 25, y = 14 + iy * 25, hsh = hash(ix * 7.3, iy * 3.1);
        if (hsh < .1) { // missing stud: dark socket ring
          g.fillStyle = 'rgba(58,46,20,.9)'; g.beginPath(); g.arc(x, y, 7.5, 0, 7); g.fill();
          g.fillStyle = 'rgba(30,24,12,.9)'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill();
          continue;
        }
        const flat = hsh > .82; // shoe-polished / flattened
        g.fillStyle = 'rgba(70,54,18,.55)'; g.beginPath(); g.arc(x + 2, y + 3, 8, 0, 7); g.fill();
        const gr = g.createRadialGradient(x - 3, y - 3, 1, x, y, 8);
        gr.addColorStop(0, flat ? '#f6dc8e' : '#f0d078'); gr.addColorStop(1, flat ? '#c39c3c' : '#b28c2c');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, flat ? 8.6 : 8, 0, 7); g.fill();
        if (flat) { g.fillStyle = 'rgba(255,244,200,.55)'; g.beginPath(); g.arc(x - 1, y - 1, 3.4, 0, 7); g.fill(); }
      }
      crack(g, 6, h - 8, 74, -.7, 'rgba(80,64,24,.65)', 2); // cracked corner
      g.strokeStyle = 'rgba(80,64,24,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.lineWidth = 1;
    });
  }
  // Directional tactile bars (guiding path variant, additive round 2).
  function makeTactileBarTexture() {
    return canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#b79544'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 1500, ['#a8842e', '#dec06a', '#6e5c34'], .5, 2);
      for (let i = 0; i < 6; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(16, 42), 'rgba(84,70,38,A)', .3);
      for (let ix = 0; ix < 4; ix++) {
        const x = 18 + ix * 32;
        g.fillStyle = 'rgba(70,54,18,.55)'; g.fillRect(x - 5, 8, 15, h - 12);
        const gr = g.createLinearGradient(x - 7, 0, x + 7, 0);
        gr.addColorStop(0, '#a8842e'); gr.addColorStop(.45, '#f0d078'); gr.addColorStop(1, '#9a7828');
        g.fillStyle = gr; g.fillRect(x - 7, 6, 14, h - 12);
        if (ix === 2) { g.fillStyle = 'rgba(90,72,30,.85)'; g.fillRect(x - 7, 52, 14, 26); } // worn-through bar
      }
      g.strokeStyle = 'rgba(80,64,24,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.lineWidth = 1;
    });
  }
  // Open steel drain grate: dark slot recess with standing-water glints,
  // silt banked at one end, bars (one bent/missing), rust, trapped leaves.
  function makeDrainGrateTexture() {
    return canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#141517'; g.fillRect(0, 0, w, h);
      // standing water in the channel: blue-grey sheen streaks between bars
      for (let i = 0; i < 9; i++) {
        g.fillStyle = `rgba(120,145,160,${rnd(.14, .34).toFixed(2)})`;
        g.fillRect(rnd(w * .7), rnd(16, h - 30), rnd(30, 90), rnd(3, 8));
      }
      g.fillStyle = '#3d4046'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
      let bar = 0;
      for (let x = 8; x < w; x += 26, bar++) {
        if (bar === 6) continue; // missing bar — dark gap
        const bend = bar === 3 ? 5 : 0;
        const gr = g.createLinearGradient(x, 0, x + 13, 0);
        gr.addColorStop(0, '#5a5f66'); gr.addColorStop(.5, '#8b9198'); gr.addColorStop(1, '#43474d');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 13, 8);
        g.lineTo(x + 13 + bend, h - 8); g.lineTo(x + bend, h - 8); g.closePath(); g.fill();
      }
      // silt / sand banked against the downstream end
      blobFill(g, null, w, h, blobPts(w - 26, h / 2, 44, h * .44, .4), 'rgba(112,96,70,.66)');
      speckle(g, w, h, 1100, ['#7a4a28', '#93582e', '#2c2e30', '#8a7a58'], .55, 3); // rust + grit
      for (let i = 0; i < 14; i++) { g.fillStyle = pick(['rgba(96,110,52,.8)', 'rgba(122,96,44,.8)', 'rgba(70,84,44,.8)']); g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(4, 10), rnd(2, 5), rnd(3), 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.lineWidth = 1;
    });
  }
  // Covered monsoon-drain slab (sidewalk edge): concrete slab, slot holes
  // with water glint, one slot choked with leaves, lifting-eye, broken
  // corner, moss, hairline crack. Repeats every 1.2 m along the run.
  function makeDrainCoverTexture() {
    return canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#96907f'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,250,235,.08)'; g.fillRect(0, 0, w / 2, h); // half newer
      speckle(g, w, h, 3400, ['#7d7766', '#b0aa98', '#655f4f'], .5, 2);
      for (let i = 0; i < 9; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(20, 60), 'rgba(60,66,44,A)', .24);
      blobFill(g, null, w, h, blobPts(rnd(60, 190), rnd(34, 94), rnd(36, 62), rnd(18, 30), .4),
        'rgba(86,94,92,.22)'); // damp sheen patch
      let slot = 0;
      for (let x = 26; x < w; x += 52) for (const y of [h * .3, h * .7]) {
        slot++;
        g.fillStyle = '#101112'; g.beginPath(); g.ellipse(x, y, 17, 8, 0, 0, 7); g.fill();
        if (slot === 5) { // leaf-choked slot
          for (let i = 0; i < 7; i++) { g.fillStyle = pick(['rgba(96,110,52,.9)', 'rgba(122,96,44,.9)']);
            g.beginPath(); g.ellipse(x + rnd(-11, 11), y + rnd(-4, 4), rnd(4, 8), rnd(2, 4), rnd(3), 0, 7); g.fill(); }
        } else { // water glint along slot floor
          g.strokeStyle = 'rgba(150,175,190,.55)'; g.lineWidth = 2.4;
          g.beginPath(); g.moveTo(x - 11, y + 2.5); g.lineTo(x + rnd(2, 12), y + 2.5); g.stroke(); g.lineWidth = 1;
        }
        g.strokeStyle = 'rgba(220,216,200,.35)'; g.beginPath(); g.ellipse(x, y, 17, 8, 0, 0, 7); g.stroke();
      }
      g.fillStyle = '#3c3a34'; g.beginPath(); g.arc(w / 2, h / 2, 6, 0, 7); g.fill(); // lifting eye
      g.strokeStyle = 'rgba(220,216,200,.4)'; g.beginPath(); g.arc(w / 2, h / 2, 6, 0, 7); g.stroke();
      g.fillStyle = 'rgba(84,80,68,.95)'; g.beginPath(); // broken corner
      g.moveTo(0, h); g.lineTo(0, h - 26); g.lineTo(34, h); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(52,50,42,.95)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.lineWidth = 1;
      crack(g, rnd(w), 0, 90, 1.4, 'rgba(46,44,38,.55)', 1.4);
    });
  }
  // Round manhole / utility cover.
  function makeManholeTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      g.fillStyle = '#2e3033'; g.beginPath(); g.arc(cx, cy, 124, 0, 7); g.fill();
      g.strokeStyle = '#565b60'; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 116, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(140,146,150,.5)'; g.lineWidth = 3;
      for (const r of [92, 66]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      for (let i = 0; i < 24; i++) { // radial grip ribs
        const a = i / 24 * Math.PI * 2;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
        g.lineTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); g.stroke();
      }
      speckle(g, w, h, 1800, ['#1c1e20', '#6a6f74', '#7a4a28'], .5, 2);
      g.fillStyle = 'rgba(190,196,200,.75)'; g.font = '900 34px sans-serif'; g.textAlign = 'center';
      g.fillText('DBKL', cx, cy + 2);
      g.font = '700 19px sans-serif'; g.fillText('KUALA LUMPUR', cx, cy + 30);
      g.lineWidth = 1;
    }, { repeat: false });
  }
  // Red bus / no-waiting lane surface: desaturated worn red, asphalt patches
  // showing through, tyre polish, oil + damp sheen, faded yellow boundary
  // line baked at v=1 edge with a ghost of its previous position.
  function makeBusLaneMaps() {
    return pairedTex(512, 512, (g, r, w, h) => {
      g.fillStyle = '#8e3a32'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(60, 220),
        pick(['rgba(120,52,44,A)', 'rgba(92,84,76,A)', 'rgba(64,60,56,A)']), rnd(.15, .35).toFixed(2));
      speckle(g, w, h, 27000, ['#74302a', '#a5503f', '#5c564e', '#3c3a36'], .5, 2);
      for (const fx of [.3, .7]) {
        blotch(g, w, h, w * fx, h / 2, w * .15, 'rgba(46,44,42,A)', .14);
        blotch(r, w, h, w * fx, h / 2, w * .14, 'rgba(150,150,150,A)', .7);
      }
      // repair patch where red coat has gone entirely
      const px = rnd(60, 300), py = rnd(120, 340), pw = rnd(130, 210), ph = rnd(90, 150);
      g.fillStyle = 'rgba(58,59,58,.72)'; g.fillRect(px, py, pw, ph);
      roughFill(r, 232); r.fillRect(px, py, pw, ph); r.globalAlpha = 1;
      g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
      g.translate(px, py); speckle(g, pw, ph, 2400, ['#333', '#5c5e5a', '#777a72'], .5, 2); g.restore();
      g.strokeStyle = 'rgba(22,22,22,.6)'; g.lineWidth = 6; g.strokeRect(px, py, pw, ph); g.lineWidth = 1;
      // damp patch + oil near the kerb side (v low = kerb in v1 bus UV)
      blobFill(g, r, w, h, blobPts(rnd(120, 390), h * .16, rnd(48, 84), rnd(24, 40), .4),
        'rgba(84,96,106,.24)', 64, .6);
      blobFill(g, r, w, h, blobPts(rnd(80, 430), rnd(180, 430), rnd(15, 30), rnd(32, 66), .45),
        'rgba(26,25,27,.34)', 92, .7);
      for (let i = 0; i < 4; i++) crack(g, rnd(50, w - 50), rnd(50, h - 50), rnd(80, 220), rnd(6.3), 'rgba(40,34,30,.5)', 2);
      g.fillStyle = 'rgba(226,184,64,.28)'; g.fillRect(0, 30, w, 9); // ghost boundary line
      g.fillStyle = 'rgba(226,184,64,.85)'; g.fillRect(0, 0, w, 20); // boundary line
      erode(g, w, 26, .9, '#5c564e');
    }, { baseRough: 234 });
  }
  const makeBusLaneTexture = () => makeBusLaneMaps().map;
  // Worn road paint (opaque): zebra stripes / box hatch / dashes / stop line.
  // UV 0..1 per stripe/dash, or u = len/3 for continuous lines. Round 2:
  // longitudinal tyre-wear bands, dirt film, edge-concentrated chipping and a
  // faint offset ghost layer; intact paint slightly glossy, chips matte.
  function makePaintMaps(base, fleck) {
    return pairedTex(256, 256, (g, r, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      roughFill(r, 196); r.fillRect(0, 0, w, h); r.globalAlpha = 1;
      for (let i = 0; i < 12; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(30, 100), fleck, rnd(.1, .3).toFixed(2));
      // dirt film settling in the low spots
      for (let i = 0; i < 9; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(36, 96), 'rgba(74,70,58,A)', rnd(.12, .26).toFixed(2));
      speckle(g, w, h, 2600, ['#5b5e5c', '#3f4240', '#777a72'], .5, 3);
      // tyre-polish bands along U (travel for dashes/zebra bars): darker +
      // smoother where tyres run, paint surviving brighter between them
      for (const fy of [.3, .7]) {
        blotch(g, w, h, w / 2, h * fy, w * .34, 'rgba(48,48,46,A)', .2);
        blotch(r, w, h, w / 2, h * fy, w * .3, 'rgba(150,150,150,A)', .55);
      }
      erode(g, w, h, 1.6, '#4c4f4d');
      // chipping concentrated at the long edges (paint fails at edges first)
      for (let i = 0; i < 700; i++) {
        const edge = rnd() < .5 ? rnd(16) : h - rnd(16);
        g.globalAlpha = rnd(.3, .9); g.fillStyle = pick(['#4c4f4d', '#3c3f3d', '#5e615c']);
        g.fillRect(rnd(w), edge, rnd(2, 9), rnd(1, 4));
        roughFill(r, 246, .8); r.fillRect(rnd(w), edge, 5, 3); r.globalAlpha = 1;
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 5; i++) crack(g, rnd(w), rnd(h), rnd(40, 110), rnd(6.3), 'rgba(60,58,50,.45)', 1.2);
      // scuffed black tyre arcs over the paint
      g.strokeStyle = 'rgba(30,30,30,.34)'; g.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.arc(rnd(w), rnd(h), rnd(50, 130), rnd(6.3), rnd(6.3) + rnd(.5, 1.2)); g.stroke();
      }
      g.lineWidth = 1;
    }, { baseRough: 210 });
  }
  const makePaintTexture = (base, fleck) => makePaintMaps(base, fleck).map;
  // Transparent worn-paint decal canvas (arrows / lettering / names): paint
  // drawn by callback, then chipped away so asphalt shows through.
  function paintDecalTex(w, h, draw, wear = 1) {
    return canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h); draw(g, w, h); erode(g, w, h, wear); },
      { repeat: false });
  }
  function makeArrowTexture(kind = 'straight', color = 'rgba(238,234,218,.92)') {
    return paintDecalTex(256, 512, (g, w, h) => {
      g.fillStyle = color;
      const cx = w / 2, shaft = 44;
      const head = (hx, hy, ang) => { // arrow head centred hx,hy pointing ang (canvas)
        g.save(); g.translate(hx, hy); g.rotate(ang);
        g.beginPath(); g.moveTo(0, -86); g.lineTo(66, 26); g.lineTo(24, 26); g.lineTo(24, 70);
        g.lineTo(-24, 70); g.lineTo(-24, 26); g.lineTo(-66, 26); g.closePath(); g.fill(); g.restore();
      };
      const straight = () => { g.fillRect(cx - shaft / 2, 150, shaft, h - 150); head(cx, 96, 0); };
      const turn = dir => { // dir -1 left, +1 right (canvas x)
        g.fillRect(cx - shaft / 2, 210, shaft, h - 210);
        g.fillRect(dir < 0 ? 58 : cx, 168, Math.abs(cx - 58) + shaft / 2, shaft);
        head(dir < 0 ? 66 : w - 66, 190, dir * Math.PI / 2);
      };
      if (kind === 'left') turn(-1);
      else if (kind === 'right') turn(1);
      else if (kind === 'straightLeft') { straight(); g.fillRect(58, 168, cx - 58, shaft); head(66, 190, -Math.PI / 2); }
      else if (kind === 'straightRight') { straight(); g.fillRect(cx, 168, w - 58 - cx, shaft); head(w - 66, 190, Math.PI / 2); }
      else if (kind === 'uturn') {
        g.fillRect(cx + 18, 190, shaft, h - 190); g.fillRect(cx - 62, 146, 124, shaft);
        g.fillRect(cx - 62, 146, shaft, 130); head(cx - 40, 196, Math.PI);
      } else straight();
    }, 1.15);
  }
  // Yellow Malay bus-lane lettering, elongated along travel like real paint.
  function makeBusLetteringTexture(lines = ['LALUAN', 'BAS'], sub = 'DILARANG MENUNGGU') {
    return paintDecalTex(384, 768, (g, w, h) => {
      g.fillStyle = 'rgba(240,196,52,.94)'; g.textAlign = 'center';
      lines.forEach((t, i) => {
        g.save(); g.translate(w / 2, 150 + i * 235); g.scale(1, 1.9);
        g.font = '900 92px sans-serif'; g.fillText(t, 0, 0); g.restore();
      });
      if (sub) {
        g.save(); g.translate(w / 2, h - 74); g.scale(.78, 1.7);
        g.font = '900 44px sans-serif'; g.fillText(sub, 0, 0); g.restore();
      }
    }, .9);
  }
  function makePaintedTextTexture(text, { color = 'rgba(245,240,220,.9)', sub = '' } = {}) {
    return paintDecalTex(1024, sub ? 320 : 192, (g, w, h) => {
      g.fillStyle = color; g.textAlign = 'center';
      g.save(); g.translate(w / 2, sub ? 128 : 118); g.scale(1, 1.55);
      g.font = '900 84px sans-serif'; g.fillText(text, 0, 0); g.restore();
      if (sub) { g.font = '800 52px sans-serif'; g.fillText(sub, w / 2, 268); }
    }, .8);
  }
  // Feathered repair-patch / oil-stain / crack / puddle decals (transparent).
  function makePatchTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const j = () => rnd(-9, 9); // irregular cut, not a perfect rectangle
      const pts = [[18 + j(), 18 + j()], [w - 18 + j(), 18 + j()],
                   [w - 18 + j(), h - 18 + j()], [18 + j(), h - 18 + j()]];
      const path = () => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
      g.fillStyle = 'rgba(52,54,54,.68)'; path(); g.fill();
      g.save(); path(); g.clip();
      speckle(g, w, h, 4600, ['#2c2e2f', '#4c4f4c', '#62655e'], .55, 2);
      blotch(g, w, h, w * .3, h * .35, 80, 'rgba(30,32,34,A)', .35); // newer tar bleed
      blotch(g, w, h, w * .75, h * .8, 70, 'rgba(96,94,86,A)', .3);  // older corner
      g.restore();
      g.strokeStyle = 'rgba(18,18,18,.72)'; g.lineWidth = 6; path(); g.stroke(); // tar seam
      g.strokeStyle = 'rgba(150,148,138,.3)'; g.lineWidth = 2;
      g.save(); g.translate(3, 3); path(); g.stroke(); g.restore();
      crack(g, 40, 30, 150, 1.2, 'rgba(18,18,18,.55)', 2); // seam-edge cracking
      g.lineWidth = 1;
    }, { repeat: false });
  }
  function makeOilTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // elongated drip trail (canvas Y = travel) + pooled core
      blobFill(g, null, w, h, blobPts(w / 2, h / 2, 42, 84, .42), 'rgba(26,26,30,.2)');
      for (let i = 0; i < 9; i++) blotch(g, w, h, w / 2 + rnd(-32, 32), h / 2 + rnd(-56, 56),
        rnd(16, 44), 'rgba(22,22,26,A)', rnd(.12, .24).toFixed(2));
      g.strokeStyle = 'rgba(150,138,185,.32)'; g.lineWidth = 3; // sheen rim carries the read
      g.beginPath(); g.ellipse(w / 2, h / 2, 48, 80, 0, rnd(6.3), rnd(6.3) + 1.8); g.stroke();
      g.strokeStyle = 'rgba(190,205,220,.2)'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(w / 2 - 8, h / 2 - 14, 30, 54, 0, rnd(6.3), rnd(6.3) + 1.4); g.stroke();
      g.lineWidth = 1;
    }, { repeat: false });
  }
  function makeCrackTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      alligator(g, w * .3, h * .34, 62, 'rgba(16,16,16,.55)');
      crack(g, 8, h / 2, 240, 0, 'rgba(16,16,16,.82)', 3.4);
      crack(g, w * .45, h / 2, 110, 1.1, 'rgba(16,16,16,.62)', 2.2);
      crack(g, w * .7, h / 2, 90, -1.2, 'rgba(16,16,16,.62)', 2.2);
      // tar snake seal over part of it
      g.strokeStyle = 'rgba(20,20,22,.88)'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath();
      g.moveTo(20, h / 2 + 30); g.bezierCurveTo(w * .35, h / 2 - 24, w * .6, h / 2 + 34, w - 26, h / 2 - 14); g.stroke();
      g.strokeStyle = 'rgba(190,200,210,.16)'; g.lineWidth = 2; g.beginPath(); // glossy top edge
      g.moveTo(20, h / 2 + 26); g.bezierCurveTo(w * .35, h / 2 - 28, w * .6, h / 2 + 30, w - 26, h / 2 - 18); g.stroke();
      g.lineWidth = 1;
    }, { repeat: false });
  }
  // Still puddle decal (additive round 2): irregular alpha blob, dark
  // blue-grey with sky-bright offset core. Material does the reflecting
  // (roughness ~.06 + envMapIntensity) — keep it subtle and sparse.
  function makePuddleTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const pts = blobPts(w / 2, h / 2, 88, 64, .36);
      g.fillStyle = 'rgba(74,88,98,.34)'; blobPath(g, pts); g.fill();
      const inner = pts.map(([x, y]) => [w / 2 + (x - w / 2) * .78 - 8, h / 2 + (y - h / 2) * .74 - 10]);
      g.fillStyle = 'rgba(150,174,190,.42)'; blobPath(g, inner); g.fill(); // sky reflection
      blotch(g, w, h, w * .4, h * .38, 62, 'rgba(205,222,234,A)', .22); // bright sky pool
      g.strokeStyle = 'rgba(210,226,238,.32)'; g.lineWidth = 3;
      blobPath(g, pts.map(([x, y]) => [x - 2, y - 3])); g.stroke(); g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { // rain rings / drip ripples
        g.strokeStyle = `rgba(210,226,238,${rnd(.14, .3).toFixed(2)})`; g.lineWidth = 1.6;
        g.beginPath(); g.ellipse(w / 2 + rnd(-56, 56), h / 2 + rnd(-36, 36), rnd(5, 15), rnd(3, 8), 0, 0, 7); g.stroke();
      }
      g.lineWidth = 1;
    }, { repeat: false });
  }
  // Damp wet-patch decal: feathered dark halo, no hard puddle core.
  function makeWetTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) blotch(g, w, h, w / 2 + rnd(-40, 40), h / 2 + rnd(-36, 36),
        rnd(34, 68), 'rgba(60,70,76,A)', rnd(.07, .15).toFixed(2));
      // sheen carries it: pale sky pools offset from the damp centre
      blotch(g, w, h, w * .42, h * .4, 58, 'rgba(172,192,206,A)', .2);
      blotch(g, w, h, w * .58, h * .56, 42, 'rgba(198,216,228,A)', .16);
      blotch(g, w, h, w * .36, h * .62, 30, 'rgba(215,230,240,A)', .13);
    }, { repeat: false });
  }
  // Paired maps built once; factories above still return fresh colour maps.
  const asphaltMaps = makeAsphaltMaps(), pavingMaps = makePavingMaps(),
        stoneMaps = makeStonePaverMaps(), kerbMaps = makeKerbMaps(),
        busMaps = makeBusLaneMaps(),
        yellowMaps = makePaintMaps('#d9ae35', 'rgba(150,118,40,A)'),
        whiteMaps = makePaintMaps('#e6e2d2', 'rgba(150,146,128,A)');
  const textures = {
    asphalt: asphaltMaps.map, asphaltRough: asphaltMaps.rough,
    paving: pavingMaps.map, pavingRough: pavingMaps.rough,
    stonePaver: stoneMaps.map, stonePaverRough: stoneMaps.rough,
    kerbBW: kerbMaps.map, kerbBWRough: kerbMaps.rough,
    tactile: makeTactileTexture(), tactileBar: makeTactileBarTexture(),
    drainGrate: makeDrainGrateTexture(),
    drainCover: makeDrainCoverTexture(), manhole: makeManholeTexture(),
    busLane: busMaps.map, busLaneRough: busMaps.rough,
    yellowPaint: yellowMaps.map, yellowPaintRough: yellowMaps.rough,
    whitePaint: whiteMaps.map, whitePaintRough: whiteMaps.rough,
    patch: makePatchTexture(), oil: makeOilTexture(), crack: makeCrackTexture(),
    puddle: makePuddleTexture(), wet: makeWetTexture(),
  };
  const std = o => new THREE.MeshStandardMaterial(o);
  const decalMat = map => std({ map, transparent: true, roughness: .95, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2 });
  // roughnessMap carries the value (material roughness = 1 multiplier);
  // same canvas reused as a whisper of bump so patches/joints catch light.
  const materials = {
    asphalt: std({ map: textures.asphalt, roughnessMap: textures.asphaltRough, roughness: 1,
      bumpMap: textures.asphaltRough, bumpScale: .6, envMapIntensity: .55 }),
    paving: std({ map: textures.paving, roughnessMap: textures.pavingRough, roughness: 1,
      bumpMap: textures.pavingRough, bumpScale: .8, envMapIntensity: .35 }),
    stonePaver: std({ map: textures.stonePaver, roughnessMap: textures.stonePaverRough, roughness: 1,
      envMapIntensity: .5 }), // polished granite
    kerbBW: std({ map: textures.kerbBW, roughnessMap: textures.kerbBWRough, roughness: 1,
      bumpMap: textures.kerbBWRough, bumpScale: .5, envMapIntensity: .4 }),
    tactile: std({ map: textures.tactile, roughness: .92, bumpMap: textures.tactile, bumpScale: 1.2 }),
    tactileBar: std({ map: textures.tactileBar, roughness: .92, bumpMap: textures.tactileBar, bumpScale: 1.2 }),
    drainGrate: std({ map: textures.drainGrate, roughness: .55, metalness: .55, envMapIntensity: .8 }),
    drainCover: std({ map: textures.drainCover, roughness: .95, bumpMap: textures.drainCover, bumpScale: .7 }),
    manhole: decalMat(textures.manhole),
    busLane: std({ map: textures.busLane, roughnessMap: textures.busLaneRough, roughness: 1,
      transparent: true, opacity: .94, envMapIntensity: .5 }),
    yellowPaintWorn: std({ map: textures.yellowPaint, roughnessMap: textures.yellowPaintRough,
      roughness: 1, envMapIntensity: .4 }),
    whitePaintWorn: std({ map: textures.whitePaint, roughnessMap: textures.whitePaintRough,
      roughness: 1, envMapIntensity: .4 }),
    patch: decalMat(textures.patch),
    oil: std({ map: textures.oil, transparent: true, roughness: .32, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: .9 }),
    crack: decalMat(textures.crack),
    puddle: std({ map: textures.puddle, transparent: true, opacity: .9, roughness: .06, metalness: 0,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, envMapIntensity: 1.7 }),
    wet: std({ map: textures.wet, transparent: true, opacity: .85, roughness: .16, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.35 }),
  };

  // ---------- bucket geometry (identical shape to coordinator v1) ----------
  const bucket = () => ({ pos: [], nor: [], uv: [], idx: [], n: 0 });
  function quad(b, a, c, d, e, nrm, u0, v0, u1, v1) {
    b.pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z, e.x, e.y, e.z);
    for (let i = 0; i < 4; i++) b.nor.push(nrm.x, nrm.y, nrm.z);
    b.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    b.idx.push(b.n, b.n + 1, b.n + 2, b.n, b.n + 2, b.n + 3); b.n += 4;
  }
  // quad with winding auto-flipped so the face actually points along nrm
  // (side/dir-dependent builders: kerb face, sidewalk slabs — v1 culls one side)
  function quadFacing(b, a, c, d, e, nrm, u0, v0, u1, v1) {
    const ab = [c.x - a.x, c.y - a.y, c.z - a.z], bc = [d.x - c.x, d.y - c.y, d.z - c.z];
    const cr = [ab[1] * bc[2] - ab[2] * bc[1], ab[2] * bc[0] - ab[0] * bc[2], ab[0] * bc[1] - ab[1] * bc[0]];
    if (cr[0] * nrm.x + cr[1] * nrm.y + cr[2] * nrm.z < 0) quad(b, a, e, d, c, nrm, u0, v0, u1, v1);
    else quad(b, a, c, d, e, nrm, u0, v0, u1, v1);
  }
  function bucketMesh(b, mat, shadow = false) {
    if (!b.n) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setIndex(b.idx);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = true; return m;
  }
  const UP = { x: 0, y: 1, z: 0 };
  const P = (x, y, z) => ({ x, y, z });
  // Flat strip along segment (x1,z1)->(x2,z2), centre offset `off` toward
  // n=(-dz,dx)/len (right of travel), half-width hw. u: u0..u0+len/uScale.
  function strip(b, x1, z1, x2, z2, off, hw, y, uScale = 3, u0 = 0, v0 = 0, v1 = 1) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len;
    quad(b,
      P(x1 + nx * (off + hw), y, z1 + nz * (off + hw)),
      P(x2 + nx * (off + hw), y, z2 + nz * (off + hw)),
      P(x2 + nx * (off - hw), y, z2 + nz * (off - hw)),
      P(x1 + nx * (off - hw), y, z1 + nz * (off - hw)),
      UP, u0, v0, u0 + len / uScale, v1);
    return len;
  }
  // Local frame: centre + rot (travel dir). Local (lx = left, lz = travel).
  const frame = (cx, cz, rot) => {
    const dx = Math.sin(rot), dz = Math.cos(rot), nx = -dz, nz = dx;
    return { at: (lx, lz, y) => P(cx + nx * lx + dx * lz, y, cz + nz * lx + dz * lz), dx, dz, nx, nz };
  };
  function localQuad(b, f, lx0, lz0, lx1, lz1, y, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    // CCW seen from above for any rot (lx = right of travel, lz = travel)
    const pts = [f.at(lx0, lz0, y), f.at(lx1, lz0, y), f.at(lx1, lz1, y), f.at(lx0, lz1, y)];
    // verify winding: if cross(b-a, c-b).y < 0, flip order
    const ab = [pts[1].x - pts[0].x, pts[1].z - pts[0].z], bc = [pts[2].x - pts[1].x, pts[2].z - pts[1].z];
    const order = (ab[1] * bc[0] - ab[0] * bc[1]) < 0 ? [0, 3, 2, 1] : [0, 1, 2, 3]; // cross.y>0 = facing up
    const uvs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const i of order) { b.pos.push(pts[i].x, pts[i].y, pts[i].z); b.nor.push(0, 1, 0); b.uv.push(uvs[i][0], uvs[i][1]); }
    b.idx.push(b.n, b.n + 1, b.n + 2, b.n, b.n + 2, b.n + 3); b.n += 4;
  }

  // ---------- junction / marking builders (bucket in, coordinator merges) ----------
  // Yellow box junction: border + 45° cross-hatch clipped to the box.
  function addBoxJunction(b, { cx, cz, w = 13, d = 13, rot = 0, y = LAYERS.paint,
                               spacing = 1.7, lineW = .28, borderW = .35 } = {}) {
    const f = frame(cx, cz, rot), hw = w / 2, hd = d / 2;
    // border (4 strips, worn-paint UV along length)
    localQuad(b, f, -hw, hd - borderW, hw, hd, y, 0, 0, w / 3, 1);
    localQuad(b, f, -hw, -hd, hw, -hd + borderW, y, 0, 0, w / 3, 1);
    localQuad(b, f, -hw, -hd, -hw + borderW, hd, y, 0, 0, d / 3, 1);
    localQuad(b, f, hw - borderW, -hd, hw, hd, y, 0, 0, d / 3, 1);
    // hatches: lines lx+lz = c (45°), clipped to inner rect, thin quads
    const iw = hw - borderW, id = hd - borderW;
    for (let c = -(iw + id); c <= iw + id; c += spacing) {
      // segment of lx+lz=c inside rect: lx in [max(-iw, c-id), min(iw, c+id)]
      let lxA = Math.max(-iw, c - id), lxB = Math.min(iw, c + id);
      if (lxB - lxA < .4) continue;
      const hh = hash(cx + c * 1.7, cz - c);
      if (hh < .1) continue; // hatch worn away entirely
      if (hh > .82) { const cut = (lxB - lxA) * .32; if (hh > .91) lxA += cut; else lxB -= cut; } // broken hatch
      const lzA = c - lxA, lzB = c - lxB, t = lineW / 2 / Math.SQRT1_2;
      // offset perpendicular to hatch dir (1,-1)/√2 is (1,1)/√2
      const o = t * Math.SQRT1_2;
      quad(b, f.at(lxA - o, lzA - o, y), f.at(lxB - o, lzB - o, y),
              f.at(lxB + o, lzB + o, y), f.at(lxA + o, lzA + o, y),
              UP, hash(cx + c, cz), 0, hash(cx + c, cz) + (lxB - lxA) * 1.42 / 3, 1);
    }
    return b;
  }
  // Worn YELLOW zebra: bars parallel to travel, per-bar wear offset, some
  // bars split/faded. width = across road, length = along travel.
  function addZebra(b, { cx, cz, rot = 0, width = 11, length = 3.4, y = LAYERS.paint,
                         barW = .62, gap = .55 } = {}) {
    const f = frame(cx, cz, rot);
    for (let lx = -width / 2 + barW / 2; lx < width / 2; lx += barW + gap) {
      const hsh = hash(cx + lx * 3.1, cz - lx);
      if (hsh < .06) continue; // bar worn away entirely
      const u0 = hsh * 3;
      const shrink = hsh > .6 ? length * .09 * hash(lx, cx) : 0; // eroded bar ends
      const z0 = -length / 2 + shrink, z1 = length / 2 - shrink * .6;
      if (hsh > .68) { // split bar: worn chunk missing where tyres cross
        const gz = (hash(lx * 2.3, cz) - .5) * length * .5, gw = length * (.14 + hash(cz, lx) * .16);
        localQuad(b, f, lx - barW / 2, z0, lx + barW / 2, gz - gw / 2, y, u0, 0, u0 + .5, 1);
        localQuad(b, f, lx - barW / 2, gz + gw / 2, lx + barW / 2, z1, y, u0 + .6, 0, u0 + 1.1, 1);
      } else {
        localQuad(b, f, lx - barW / 2, z0, lx + barW / 2, z1, y, u0, 0, u0 + 1, 1);
      }
    }
    return b;
  }
  function addStopLine(b, { cx, cz, rot = 0, width = 6, y = LAYERS.paint, lineW = .45 } = {}) {
    const f = frame(cx, cz, rot);
    // stop line spans approach half only: MY left-hand traffic = local -X
    // half when rot = travel dir; width = full road width.
    const u0 = hash(cx, cz) * 2, seg = width / 8;
    for (let i = 0; i < 4; i++) { // approach half in 4 chunks, one may be gone
      if (hash(cx + i * 3.7, cz - i) < .12) continue;
      const lx0 = -width / 2 + i * seg, lx1 = lx0 + seg * .96;
      localQuad(b, f, lx0, -lineW / 2, lx1, lineW / 2, y, u0 + i * seg / 3, 0, u0 + (i + 1) * seg / 3, 1);
    }
    return b;
  }
  // Faded centre dashes along a segment; some shortened/skipped by hash.
  function addDashes(b, { x1, z1, x2, z2, off = 0, y = LAYERS.paint,
                          dashLen = 3, gapLen = 4, lineW = .16 } = {}) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    if (len < dashLen) return b;
    const ux = dx / len, uz = dz / len;
    for (let d = 1; d + dashLen * .5 < len; d += dashLen + gapLen) {
      const hsh = hash(x1 + ux * d, z1 + uz * d);
      if (hsh < .1) continue;
      const dl = dashLen * (hsh > .8 ? .55 : hsh > .62 ? .82 : 1);
      strip(b, x1 + ux * d, z1 + uz * d, x1 + ux * (d + dl), z1 + uz * (d + dl),
        off + (hash(d, x1) - .5) * .05, lineW / 2 * (hsh > .9 ? .72 : 1), y, dl, hsh * 2);
    }
    return b;
  }
  // Double yellow at kerb edge (no waiting). side: +1 = right kerb (n side),
  // -1 = left kerb (MY bus-lane side). Lines inset from kerb face.
  // Continuous line as ~5 m chunks with occasional worn gaps/shortening, so
  // long runs don't read as freshly painted. Still one merged bucket.
  function wornLine(b, { x1, z1, x2, z2, off, hw, y, chunk = 5, gapP = .1 }) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    if (len < chunk) { strip(b, x1, z1, x2, z2, off, hw, y, 3, hash(x1 + off, z1) * 2); return; }
    const ux = dx / len, uz = dz / len;
    for (let d = 0; d < len; d += chunk) {
      const hsh = hash(x1 + ux * d + off * 3.1, z1 + uz * d);
      if (hsh < gapP) continue; // worn away / patched over
      const end = Math.min(len, d + chunk * (hsh > .86 ? .62 : .985));
      strip(b, x1 + ux * d, z1 + uz * d, x1 + ux * end, z1 + uz * end,
        off, hw, y, 3, hsh * 2);
    }
  }
  function addDoubleYellow(b, { x1, z1, x2, z2, halfW, side = 1, y = LAYERS.paint } = {}) {
    for (const inset of [.26, .56])
      wornLine(b, { x1, z1, x2, z2, off: side * (halfW - inset), hw: .055, y, gapP: .08 });
    return b;
  }
  function addEdgeLine(b, { x1, z1, x2, z2, halfW, side = 1, y = LAYERS.paint, inset = .45 } = {}) {
    wornLine(b, { x1, z1, x2, z2, off: side * (halfW - inset), hw: .09, y, gapP: .12 });
    return b;
  }
  // Black/white kerb face + optional top, along segment at road edge.
  // Round 2: built in 2.4 m tile-length pieces with tiny deterministic
  // height/inset jitter so the kerb line is not laser-straight (settled
  // blocks, one occasionally dropped ~2 cm). UV stays continuous in u.
  function addKerbRun(b, { x1, z1, x2, z2, halfW, side = 1, topBucket = null,
                           y0 = LAYERS.road, y1 = LAYERS.kerbTop } = {}) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    const ux = dx / len, uz = dz / len, nx = -uz * side, nz = ux * side;
    const u0 = hash(x1, z1);
    const nSeg = Math.max(1, Math.ceil(len / 2.4));
    let prevTop = y1, prevOff = halfW;
    for (let i = 0; i < nSeg; i++) {
      const d0 = i / nSeg * len, d1 = (i + 1) / nSeg * len;
      const ax = x1 + ux * d0, az = z1 + uz * d0, bx = x1 + ux * d1, bz = z1 + uz * d1;
      const hsh = hash(bx * 1.3, bz * 1.3);
      const top = i === nSeg - 1 ? y1 : y1 + (hsh - .5) * .016 - (hsh > .93 ? .022 : 0);
      const off = i === nSeg - 1 ? halfW : halfW + (hash(bz, bx) - .5) * .03;
      quadFacing(b, P(ax + nx * prevOff, y0, az + nz * prevOff),
        P(bx + nx * off, y0, bz + nz * off),
        P(bx + nx * off, top, bz + nz * off),
        P(ax + nx * prevOff, prevTop, az + nz * prevOff),
        P(-nx, 0, -nz), u0 + d0 * KERB_UV_PER_M, 0, u0 + d1 * KERB_UV_PER_M, 1);
      if (topBucket) // .16 m kerb top following the same jitter
        quadFacing(topBucket, P(ax + nx * prevOff, prevTop, az + nz * prevOff),
          P(bx + nx * off, top, bz + nz * off),
          P(bx + nx * (off + .16), top, bz + nz * (off + .16)),
          P(ax + nx * (prevOff + .16), prevTop, az + nz * (prevOff + .16)),
          UP, u0 + d0 * KERB_UV_PER_M, 0, u0 + d1 * KERB_UV_PER_M, 1);
      prevTop = top; prevOff = off;
    }
    return b;
  }
  // Narrow uneven sidewalk: segmented slabs with deterministic height jitter
  // + tilt, tactile strip near kerb, covered-drain strip at kerb foot.
  // buckets = { pave, kerb?, tactile?, drain? } — only pave required.
  function addSidewalkRun(buckets, { x1, z1, x2, z2, halfW, side = 1, width = 2.2,
                                     slabLen = 1.6, uneven = .014, tactile = false, // opt-in: crossings / Bintang Walk guide path
                                     drain = true } = {}) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    if (len < .5) return buckets;
    const ux = dx / len, uz = dz / len, nx = -uz * side, nz = ux * side;
    const yBase = LAYERS.sidewalk;
    const nSeg = Math.max(1, Math.round(len / slabLen));
    for (let i = 0; i < nSeg; i++) {
      const t0 = i / nSeg, t1 = (i + 1) / nSeg;
      const ax = x1 + dx * t0, az = z1 + dz * t0, bx = x1 + dx * t1, bz = z1 + dz * t1;
      const hsh = hash(ax * 1.7, az * 1.7);
      const yA = yBase + (hsh - .5) * 2 * uneven;
      const yB = yBase + (hash(bx * 1.7, bz * 1.7) - .5) * 2 * uneven;
      const tilt = (hsh - .5) * .03; // outer edge lifts/drops
      const sunken = hsh > .92 ? -.018 : 0; // occasional settled slab
      const wob = (hash(az * 2.1, ax * 2.1) - .5) * .14; // outer edge not ruler-straight
      quadFacing(buckets.pave,
        P(ax + nx * halfW, yA + sunken, az + nz * halfW),
        P(bx + nx * halfW, yB + sunken, bz + nz * halfW),
        P(bx + nx * (halfW + width + wob), yB + tilt + sunken, bz + nz * (halfW + width + wob)),
        P(ax + nx * (halfW + width + wob), yA + tilt + sunken, az + nz * (halfW + width + wob)),
        UP, t0 * len / 4, 0, t1 * len / 4, width / 4);
    }
    if (buckets.kerb) addKerbRun(buckets.kerb, { x1, z1, x2, z2, halfW, side });
    if (tactile && buckets.tactile) { // .3 m tactile strip, .35 m from kerb,
      // broken at driveway crossings / missing tiles (hash gaps per ~3 m)
      const ux2 = dx / len, uz2 = dz / len;
      for (let d = 0; d < len; d += 3) {
        if (hash(x1 + ux2 * d, z1 + uz2 * d) < .14) continue;
        const e = Math.min(len, d + 2.94);
        strip(buckets.tactile, x1 + ux2 * d, z1 + uz2 * d, x1 + ux2 * e, z1 + uz2 * e,
          side * (halfW + .5), .15, yBase + .012, .3);
      }
    }
    if (drain && buckets.drain) { // covered monsoon drain, slab by slab with
      // hairline gaps; an occasional open grate if buckets.grate is given
      const ux2 = dx / len, uz2 = dz / len;
      for (let d = 0; d < len; d += 1.2) {
        const e = Math.min(len, d + 1.16), hsh = hash(x1 + ux2 * d * 1.9, z1 + uz2 * d * 1.9);
        const target = (buckets.grate && hsh > .9) ? buckets.grate : buckets.drain;
        strip(target, x1 + ux2 * d, z1 + uz2 * d, x1 + ux2 * e, z1 + uz2 * e,
          side * (halfW + width - .3), .3, yBase + .006, 1.2, hsh);
      }
    }
    return buckets;
  }
  // Open drain-grate run (road edge / junction corners): repeating grates.
  function addDrainRun(b, { x1, z1, x2, z2, off = 0, width = .55, y = LAYERS.wear } = {}) {
    strip(b, x1, z1, x2, z2, off, width / 2, y, 1.1);
    return b;
  }
  // Subtle damp/puddle patches scattered along a segment (bucket form, so a
  // whole tile merges to one draw). Deterministic by position hash; sparse
  // by default — post-rain sheen, not a flood. Bucket material:
  // materials.wet (halos) or materials.puddle (cores); use two buckets for
  // both. offRange = lateral offsets from centreline to scatter within.
  function addWetPatches(b, { x1, z1, x2, z2, halfW = 5, density = .13,
                              y = LAYERS.wear + .001, size = [1.1, 2.4] } = {}) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    if (len < 6) return b;
    const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
    for (let d = 3; d < len - 2; d += 7) {
      const hsh = hash(x1 + ux * d * 2.7, z1 + uz * d * 2.7);
      if (hsh > density) continue;
      const off = (hash(d, x1 + z1) - .5) * 2 * Math.max(0, halfW - 1.2);
      const cx = x1 + ux * d + nx * off, cz = z1 + uz * d + nz * off;
      const wdt = size[0] + hsh / Math.max(density, .01) * (size[1] - size[0]) * .5;
      const rot = Math.atan2(ux, uz) + (hash(cz, cx) - .5) * .8;
      const f = frame(cx, cz, rot);
      localQuad(b, f, -wdt / 2, -wdt * .36, wdt / 2, wdt * .36, y);
    }
    return b;
  }
  // One-call segment dressing for coordinator tile loop (opt-in flags).
  function dressSegment(buckets, seg, opts = {}) {
    const { x1, z1, x2, z2, halfW } = seg;
    if (opts.dashes && buckets.dash) addDashes(buckets.dash, { x1, z1, x2, z2 });
    if (opts.doubleYellow && buckets.doubleYellow)
      for (const side of opts.doubleYellow === 'both' ? [-1, 1] : [opts.doubleYellow])
        addDoubleYellow(buckets.doubleYellow, { x1, z1, x2, z2, halfW, side });
    if (opts.edgeLines && buckets.line)
      for (const side of [-1, 1]) addEdgeLine(buckets.line, { x1, z1, x2, z2, halfW, side });
    if (opts.sidewalks) for (const side of [-1, 1])
      addSidewalkRun(buckets, { x1, z1, x2, z2, halfW, side, width: opts.sidewalkWidth || 2.2,
        tactile: !!opts.tactile });
    if (opts.wet && buckets.wet) addWetPatches(buckets.wet, { x1, z1, x2, z2, halfW });
    if (opts.puddles && buckets.puddle)
      addWetPatches(buckets.puddle, { x1, z1, x2, z2, halfW, density: .06, size: [.9, 1.8],
        y: LAYERS.wear + .003 });
    return buckets;
  }

  // ---------- decal meshes (hero spots; geometry baked flat, +Z = travel) ----------
  function flatMesh(tex, w, d, mat) {
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2); // canvas top -> -Z
    geo.rotateY(Math.PI);      // canvas top -> +Z (travel), text readable from behind
    const m = new THREE.Mesh(geo, mat || decalMat(tex));
    m.receiveShadow = true;
    return m;
  }
  function place(m, { x = 0, z = 0, rot = 0, y = LAYERS.lettering } = {}) {
    m.position.set(x, y, z); m.rotation.y = rot; return m;
  }
  const makeArrow = ({ kind = 'straight', w = 2.2, d = 5.2, ...at } = {}) =>
    place(flatMesh(makeArrowTexture(kind), w, d), { y: LAYERS.paint + .004, ...at });
  const makeBusLaneLettering = ({ lines, sub, w = 2.6, d = 8.5, ...at } = {}) =>
    place(flatMesh(makeBusLetteringTexture(lines, sub), w, d), at);
  const makeRoadNamePaint = (text, { sub = '', w = 13, d = 2.6, ...at } = {}) =>
    place(flatMesh(makePaintedTextTexture(text, { sub }), w, d), { y: LAYERS.paint + .004, ...at });
  const makePaintedText = (text, opts = {}) => makeRoadNamePaint(text, opts);
  const makeManhole = ({ r = .46, ...at } = {}) =>
    place(flatMesh(textures.manhole, r * 2, r * 2, materials.manhole), { y: LAYERS.wear + .004, ...at });
  const makeDrainGrate = ({ w = 1.1, d = .55, ...at } = {}) =>
    place(flatMesh(textures.drainGrate, w, d, materials.drainGrate), { y: LAYERS.wear + .004, ...at });
  const makePatchDecal = ({ w = 3.4, d = 2.4, ...at } = {}) =>
    place(flatMesh(textures.patch, w, d, materials.patch), { y: LAYERS.wear, ...at });
  const makeOilStain = ({ w = 2.2, d = 2.2, ...at } = {}) =>
    place(flatMesh(textures.oil, w, d, materials.oil), { y: LAYERS.wear + .002, ...at });
  const makeCrackDecal = ({ w = 4, d = 2, ...at } = {}) =>
    place(flatMesh(textures.crack, w, d, materials.crack), { y: LAYERS.wear + .002, ...at });
  const makePuddle = ({ w = 2.0, d = 1.5, ...at } = {}) =>
    place(flatMesh(textures.puddle, w, d, materials.puddle), { y: LAYERS.wear + .003, ...at });
  const makeWetPatch = ({ w = 2.6, d = 2.0, ...at } = {}) =>
    place(flatMesh(textures.wet, w, d, materials.wet), { y: LAYERS.wear + .001, ...at });
  // Stone-paver plaza patch (Pavilion/KLCC forecourt) as a single mesh.
  function makeStonePaverPatch({ w = 16, d = 10, ...at } = {}) {
    const tex = textures.stonePaver.clone(); tex.needsUpdate = true;
    tex.repeat.set(w / 2, d / 2); // 1 m pavers
    const rough = textures.stonePaverRough.clone(); rough.needsUpdate = true;
    rough.repeat.copy(tex.repeat);
    const m = flatMesh(tex, w, d, std({ map: tex, roughnessMap: rough, roughness: 1, envMapIntensity: .7 }));
    return place(m, { y: LAYERS.sidewalk, ...at });
  }

  return {
    LAYERS, KERB_UV_PER_M, textures, materials,
    bucket, quad, quadFacing, bucketMesh, strip, frame, localQuad,
    addBoxJunction, addZebra, addStopLine, addDashes, addDoubleYellow,
    addEdgeLine, addKerbRun, addSidewalkRun, addDrainRun, addWetPatches, dressSegment,
    makeArrow, makeBusLaneLettering, makeRoadNamePaint, makePaintedText,
    makeManhole, makeDrainGrate, makePatchDecal, makeOilStain, makeCrackDecal,
    makePuddle, makeWetPatch, makeStonePaverPatch,
    // texture factories for coordinator variants (fresh canvas each call)
    makeAsphaltTexture, makePavingTexture, makeStonePaverTexture, makeKerbTexture,
    makeTactileTexture, makeTactileBarTexture, makeDrainGrateTexture, makeDrainCoverTexture,
    makeManholeTexture, makeBusLaneTexture, makePaintTexture,
    makePatchTexture, makeOilTexture, makeCrackTexture, makePuddleTexture, makeWetTexture,
    makeArrowTexture, makeBusLetteringTexture, makePaintedTextTexture,
    dispose() {
      Object.values(textures).forEach(t => t.dispose());
      Object.values(materials).forEach(m => m.dispose());
    },
  };
}
export default createKLRoadKit;
