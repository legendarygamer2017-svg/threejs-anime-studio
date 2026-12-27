// kl-swarm-roads.js — SWARM LANE 2/7 ROADS (standalone kit, coordinator wires it).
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
  const KERB_UV_PER_M = 1 / 1.2; // one texture tile = 1 black + 1 white block, .6 m each

  // ---------- canvas texture plumbing ----------
  function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropy;
    return t;
  }
  const speckle = (g, w, h, n, cols, aMax = .5, sz = 2) => {
    for (let i = 0; i < n; i++) { g.globalAlpha = rnd(aMax); g.fillStyle = pick(cols); g.fillRect(rnd(w), rnd(h), rnd(sz) + 1, rnd(sz) + 1); }
    g.globalAlpha = 1;
  };
  // soft blotch, drawn at 9 wrap offsets so tiles stay seamless
  const blotch = (g, w, h, x, y, r, col, a) => {
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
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
  // patches, oil stains, cracks, polished wheel tracks. Tile = 9 m (v1 UV).
  function makeAsphaltTexture() {
    return canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#666965'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(50, 170),
        pick(['rgba(112,110,102,A)', 'rgba(66,68,66,A)', 'rgba(92,88,78,A)', 'rgba(48,50,50,A)']), rnd(.12, .3).toFixed(2));
      speckle(g, w, h, 15000, ['#4a4d4b', '#6e716c', '#83867e', '#353837', '#97998f'], .55, 2);
      // polished wheel tracks (two soft dark bands along V = travel dir)
      for (const fx of [.27, .73]) blotch(g, w, h, w * fx, h / 2, w * .16, 'rgba(38,40,40,A)', .20);
      // repair patches: darker rectangle, tar seam, slight sheen difference
      for (let i = 0; i < 2; i++) {
        const pw = rnd(70, 140), ph = rnd(55, 110), px = rnd(30, w - pw - 30), py = rnd(30, h - ph - 30);
        g.fillStyle = pick(['rgba(56,58,58,.38)', 'rgba(70,69,64,.38)', 'rgba(82,80,74,.34)']);
        g.fillRect(px, py, pw, ph);
        speckle(g, pw, ph, 0, []); // (keeps rnd stream stable if edited)
        g.save(); g.beginPath(); g.rect(px, py, pw, ph); g.clip();
        g.translate(px, py); speckle(g, pw, ph, 1600, ['#333', '#5c5e5a', '#777a72'], .5, 2); g.restore();
        g.strokeStyle = 'rgba(22,22,22,.6)'; g.lineWidth = 4; g.strokeRect(px, py, pw, ph); g.lineWidth = 1;
      }
      // oil stains
      for (let i = 0; i < 5; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(14, 40), 'rgba(14,14,16,A)', rnd(.22, .42).toFixed(2));
      for (let i = 0; i < 6; i++) crack(g, rnd(w), rnd(h), rnd(60, 190), rnd(6.3));
      // faded old paint ghost
      g.fillStyle = 'rgba(220,215,190,.10)'; g.fillRect(w * .48, 0, 7, h);
    });
  }
  // Narrow KL sidewalk concrete: 2 slabs/tile (tile = 4 m in v1 pave UV),
  // per-slab tint shift, joints, moss, stains, cracks, kerb grime at foot.
  function makePavingTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#a89f8f'; g.fillRect(0, 0, w, h);
      for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) {
        g.fillStyle = pick(['rgba(255,250,235,.10)', 'rgba(70,64,52,.12)', 'rgba(120,110,92,.14)', 'rgba(0,0,0,0)']);
        g.fillRect(ix * 128, iy * 128, 128, 128);
      }
      for (let i = 0; i < 14; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(24, 80),
        pick(['rgba(84,78,64,A)', 'rgba(140,132,112,A)', 'rgba(70,84,54,A)']), rnd(.1, .26).toFixed(2));
      speckle(g, w, h, 6500, ['#8f8674', '#beb4a0', '#7a7260', '#cfc6b2'], .5, 2);
      g.strokeStyle = 'rgba(62,58,48,.9)'; g.lineWidth = 4;
      for (let i = 0; i <= 2; i++) {
        g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke();
      }
      g.lineWidth = 1;
      for (let i = 0; i < 4; i++) crack(g, rnd(w), rnd(h), rnd(40, 120), rnd(6.3), 'rgba(50,46,38,.5)', 1.3);
      const gr = g.createLinearGradient(0, h - 34, 0, h); // grime/moss at kerb foot
      gr.addColorStop(0, 'rgba(40,44,32,0)'); gr.addColorStop(1, 'rgba(40,44,32,.5)');
      g.fillStyle = gr; g.fillRect(0, h - 34, w, 34);
    });
  }
  // Pavilion / KLCC stone pavers: big granite tiles, subtle warm/cool checker.
  function makeStonePaverTexture() {
    return canvasTex(512, 512, (g, w, h) => {
      const tones = ['#b6b0a2', '#aca596', '#bcb6a8', '#a8a294'];
      for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) {
        g.fillStyle = tones[(ix + iy * 2 + ((ix + iy) % 2)) % 4];
        g.fillRect(ix * 256, iy * 256, 256, 256);
      }
      speckle(g, w, h, 22000, ['#8b8474', '#d6cfbe', '#6f6a5e', '#e8e2d2', '#57534a'], .5, 2);
      for (let i = 0; i < 10; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(40, 120), 'rgba(90,84,70,A)', .12);
      g.strokeStyle = 'rgba(66,62,54,.95)'; g.lineWidth = 5;
      for (let i = 0; i <= 2; i++) {
        g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * 256); g.lineTo(w, i * 256); g.stroke();
      }
      g.lineWidth = 1;
    });
  }
  // Black/white kerb blocks: tile = 1 white + 1 black block (1.2 m), chipped
  // paint, black scuffs on white, white scrape on black, grime at foot.
  function makeKerbTexture() {
    return canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#e9e7de'; g.fillRect(0, 0, w / 2, h);
      g.fillStyle = '#23252a'; g.fillRect(w / 2, 0, w / 2, h);
      speckle(g, w, h, 1400, ['#8a877c', '#55534c', '#c9c5b8'], .45, 2);
      for (let i = 0; i < 16; i++) { // tyre scuffs / scrapes
        g.fillStyle = i % 2 ? 'rgba(20,20,22,.5)' : 'rgba(215,212,200,.4)';
        g.fillRect(rnd(w), rnd(h * .35, h * .8), rnd(10, 46), rnd(2, 6));
      }
      g.fillStyle = 'rgba(30,30,28,.55)'; g.fillRect(w / 2 - 2, 0, 4, h); // block joint
      const gr = g.createLinearGradient(0, h - 18, 0, h);
      gr.addColorStop(0, 'rgba(35,34,28,0)'); gr.addColorStop(1, 'rgba(35,34,28,.65)');
      g.fillStyle = gr; g.fillRect(0, h - 18, w, 18);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, w, 4); // worn top edge
    });
  }
  // Tactile paving (yellow, dot grid), worn + dirty between studs.
  function makeTactileTexture() {
    return canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#bb9a48'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 1600, ['#a8842e', '#dec06a', '#6e5c34'], .5, 2);
      for (let ix = 0; ix < 5; ix++) for (let iy = 0; iy < 5; iy++) {
        const x = 14 + ix * 25, y = 14 + iy * 25;
        g.fillStyle = 'rgba(70,54,18,.55)'; g.beginPath(); g.arc(x + 2, y + 3, 8, 0, 7); g.fill();
        const gr = g.createRadialGradient(x - 3, y - 3, 1, x, y, 8);
        gr.addColorStop(0, '#f0d078'); gr.addColorStop(1, '#b28c2c');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      }
      g.strokeStyle = 'rgba(80,64,24,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.lineWidth = 1;
    });
  }
  // Open steel drain grate: dark slot recess, bars, rust, trapped leaves.
  function makeDrainGrateTexture() {
    return canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#3d4046'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
      for (let x = 8; x < w; x += 26) {
        const gr = g.createLinearGradient(x, 0, x + 13, 0);
        gr.addColorStop(0, '#5a5f66'); gr.addColorStop(.5, '#83898f'); gr.addColorStop(1, '#43474d');
        g.fillStyle = gr; g.fillRect(x, 8, 13, h - 16);
      }
      speckle(g, w, h, 900, ['#7a4a28', '#93582e', '#2c2e30'], .55, 3); // rust
      for (let i = 0; i < 12; i++) { g.fillStyle = pick(['rgba(96,110,52,.8)', 'rgba(122,96,44,.8)']); g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(4, 10), rnd(2, 5), rnd(3), 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.lineWidth = 1;
    });
  }
  // Covered monsoon-drain slab (sidewalk edge): concrete slab, slot holes.
  function makeDrainCoverTexture() {
    return canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#96907f'; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 3200, ['#7d7766', '#b0aa98', '#655f4f'], .5, 2);
      for (let i = 0; i < 8; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(20, 60), 'rgba(60,66,44,A)', .22);
      for (let x = 26; x < w; x += 52) for (const y of [h * .3, h * .7]) {
        g.fillStyle = '#141517'; g.beginPath(); g.ellipse(x, y, 17, 8, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(220,216,200,.35)'; g.stroke();
      }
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
  // Red bus / no-waiting lane surface: desaturated worn red, faded yellow
  // boundary line baked at v=1 edge, tyre polish, patches showing through.
  function makeBusLaneTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#8e3a32'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(36, 120),
        pick(['rgba(120,52,44,A)', 'rgba(92,84,76,A)', 'rgba(64,60,56,A)']), rnd(.15, .35).toFixed(2));
      speckle(g, w, h, 9000, ['#74302a', '#a5503f', '#5c564e', '#3c3a36'], .5, 2);
      for (const fx of [.3, .7]) blotch(g, w, h, w * fx, h / 2, w * .15, 'rgba(34,32,30,A)', .22);
      g.fillStyle = 'rgba(226,184,64,.85)'; g.fillRect(0, 0, w, 11); // boundary line
      erode(g, w, 14, .5, '#5c564e');
    });
  }
  // Worn road paint (opaque): zebra stripes / box hatch / dashes / stop line.
  // UV 0..1 per stripe/dash, or u = len/3 for continuous lines.
  function makePaintTexture(base, fleck) {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) blotch(g, w, h, rnd(w), rnd(h), rnd(30, 100), fleck, rnd(.1, .3).toFixed(2));
      speckle(g, w, h, 2600, ['#5b5e5c', '#3f4240', '#777a72'], .5, 3);
      erode(g, w, h, 1.6, '#4c4f4d');
      for (let i = 0; i < 5; i++) crack(g, rnd(w), rnd(h), rnd(40, 110), rnd(6.3), 'rgba(60,58,50,.45)', 1.2);
    });
  }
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
  // Feathered repair-patch / oil-stain decals (transparent).
  function makePatchTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(50,52,53,.8)'; g.fillRect(18, 18, w - 36, h - 36);
      g.save(); g.beginPath(); g.rect(18, 18, w - 36, h - 36); g.clip();
      speckle(g, w, h, 4200, ['#2c2e2f', '#4c4f4c', '#62655e'], .55, 2); g.restore();
      g.strokeStyle = 'rgba(18,18,18,.8)'; g.lineWidth = 7; g.strokeRect(18, 18, w - 36, h - 36);
      g.lineWidth = 1;
    }, { repeat: false });
  }
  function makeOilTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) blotch(g, w, h, w / 2 + rnd(-46, 46), h / 2 + rnd(-46, 46),
        rnd(26, 72), 'rgba(12,12,15,A)', rnd(.2, .4).toFixed(2));
    }, { repeat: false });
  }
  function makeCrackTexture() {
    return canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      crack(g, 8, h / 2, 240, 0, 'rgba(16,16,16,.8)', 3);
      crack(g, w * .45, h / 2, 110, 1.1, 'rgba(16,16,16,.6)', 2);
      crack(g, w * .7, h / 2, 90, -1.2, 'rgba(16,16,16,.6)', 2);
      // tar snake seal over part of it
      g.strokeStyle = 'rgba(22,22,24,.85)'; g.lineWidth = 7; g.beginPath();
      g.moveTo(20, h / 2 + 26); g.bezierCurveTo(w * .35, h / 2 - 22, w * .6, h / 2 + 30, w - 26, h / 2 - 12); g.stroke();
      g.lineWidth = 1;
    }, { repeat: false });
  }

  const textures = {
    asphalt: makeAsphaltTexture(), paving: makePavingTexture(),
    stonePaver: makeStonePaverTexture(), kerbBW: makeKerbTexture(),
    tactile: makeTactileTexture(), drainGrate: makeDrainGrateTexture(),
    drainCover: makeDrainCoverTexture(), manhole: makeManholeTexture(),
    busLane: makeBusLaneTexture(),
    yellowPaint: makePaintTexture('#d9ae35', 'rgba(150,118,40,A)'),
    whitePaint: makePaintTexture('#e6e2d2', 'rgba(150,146,128,A)'),
    patch: makePatchTexture(), oil: makeOilTexture(), crack: makeCrackTexture(),
  };
  const std = o => new THREE.MeshStandardMaterial(o);
  const decalMat = map => std({ map, transparent: true, roughness: .95, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2 });
  const materials = {
    asphalt: std({ map: textures.asphalt, roughness: .97 }),
    paving: std({ map: textures.paving, roughness: .96 }),
    stonePaver: std({ map: textures.stonePaver, roughness: .55 }), // polished granite
    kerbBW: std({ map: textures.kerbBW, roughness: .9 }),
    tactile: std({ map: textures.tactile, roughness: .92 }),
    drainGrate: std({ map: textures.drainGrate, roughness: .6, metalness: .55 }),
    drainCover: std({ map: textures.drainCover, roughness: .95 }),
    manhole: decalMat(textures.manhole),
    busLane: std({ map: textures.busLane, roughness: .96, transparent: true, opacity: .94 }),
    yellowPaintWorn: std({ map: textures.yellowPaint, roughness: .92 }),
    whitePaintWorn: std({ map: textures.whitePaint, roughness: .92 }),
    patch: decalMat(textures.patch),
    oil: decalMat(textures.oil),
    crack: decalMat(textures.crack),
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
      const lxA = Math.max(-iw, c - id), lxB = Math.min(iw, c + id);
      if (lxB - lxA < .4) continue;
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
      if (hsh > .78) { // split bar with a worn gap
        localQuad(b, f, lx - barW / 2, -length / 2, lx + barW / 2, -length * .08, y, u0, 0, u0 + .5, 1);
        localQuad(b, f, lx - barW / 2, length * .14, lx + barW / 2, length / 2, y, u0 + .6, 0, u0 + 1.1, 1);
      } else {
        localQuad(b, f, lx - barW / 2, -length / 2, lx + barW / 2, length / 2, y, u0, 0, u0 + 1, 1);
      }
    }
    return b;
  }
  function addStopLine(b, { cx, cz, rot = 0, width = 6, y = LAYERS.paint, lineW = .45 } = {}) {
    const f = frame(cx, cz, rot);
    // stop line spans approach half only: MY left-hand traffic = local -X
    // half when rot = travel dir; width = full road width.
    localQuad(b, f, -width / 2, -lineW / 2, 0, lineW / 2, y, hash(cx, cz) * 2, 0, hash(cx, cz) * 2 + width / 6, 1);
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
      const dl = dashLen * (hsh > .8 ? .55 : 1);
      strip(b, x1 + ux * d, z1 + uz * d, x1 + ux * (d + dl), z1 + uz * (d + dl),
        off, lineW / 2, y, dl, hsh * 2); // u 0..1 across dash = full wear tile
    }
    return b;
  }
  // Double yellow at kerb edge (no waiting). side: +1 = right kerb (n side),
  // -1 = left kerb (MY bus-lane side). Lines inset from kerb face.
  function addDoubleYellow(b, { x1, z1, x2, z2, halfW, side = 1, y = LAYERS.paint } = {}) {
    for (const inset of [.26, .56])
      strip(b, x1, z1, x2, z2, side * (halfW - inset), .055, y, 3, hash(x1, z1) * 2);
    return b;
  }
  function addEdgeLine(b, { x1, z1, x2, z2, halfW, side = 1, y = LAYERS.paint, inset = .45 } = {}) {
    strip(b, x1, z1, x2, z2, side * (halfW - inset), .09, y, 3, hash(x2, z2) * 2);
    return b;
  }
  // Black/white kerb face + optional top, along segment at road edge.
  function addKerbRun(b, { x1, z1, x2, z2, halfW, side = 1, topBucket = null,
                           y0 = LAYERS.road, y1 = LAYERS.kerbTop } = {}) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len * side, nz = dx / len * side;
    const ex1 = x1 + nx * halfW, ez1 = z1 + nz * halfW;
    const ex2 = x2 + nx * halfW, ez2 = z2 + nz * halfW;
    quadFacing(b, P(ex1, y0, ez1), P(ex2, y0, ez2), P(ex2, y1, ez2), P(ex1, y1, ez1),
      P(-nx, 0, -nz), hash(x1, z1), 0, hash(x1, z1) + len * KERB_UV_PER_M, 1);
    if (topBucket) // .16 m kerb top, same B/W rhythm
      strip(topBucket, x1, z1, x2, z2, side * (halfW + .08), .08, y1, 1 / KERB_UV_PER_M, hash(x1, z1));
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
      quadFacing(buckets.pave,
        P(ax + nx * halfW, yA, az + nz * halfW),
        P(bx + nx * halfW, yB, bz + nz * halfW),
        P(bx + nx * (halfW + width), yB + tilt, bz + nz * (halfW + width)),
        P(ax + nx * (halfW + width), yA + tilt, az + nz * (halfW + width)),
        UP, t0 * len / 4, 0, t1 * len / 4, width / 4);
    }
    if (buckets.kerb) addKerbRun(buckets.kerb, { x1, z1, x2, z2, halfW, side });
    if (tactile && buckets.tactile) // .4 m tactile strip, .35 m from kerb face
      strip(buckets.tactile, x1, z1, x2, z2, side * (halfW + .5), .15, yBase + .012, .3);
    if (drain && buckets.drain) // covered monsoon drain at sidewalk outer edge
      strip(buckets.drain, x1, z1, x2, z2, side * (halfW + width - .3), .3, yBase + .006, 1.2);
    return buckets;
  }
  // Open drain-grate run (road edge / junction corners): repeating grates.
  function addDrainRun(b, { x1, z1, x2, z2, off = 0, width = .55, y = LAYERS.wear } = {}) {
    strip(b, x1, z1, x2, z2, off, width / 2, y, 1.1);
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
      addSidewalkRun(buckets, { x1, z1, x2, z2, halfW, side, width: opts.sidewalkWidth || 2.2 });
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
  // Stone-paver plaza patch (Pavilion/KLCC forecourt) as a single mesh.
  function makeStonePaverPatch({ w = 16, d = 10, ...at } = {}) {
    const tex = textures.stonePaver.clone(); tex.needsUpdate = true;
    tex.repeat.set(w / 2, d / 2); // 1 m pavers
    const m = flatMesh(tex, w, d, std({ map: tex, roughness: .55 }));
    return place(m, { y: LAYERS.sidewalk, ...at });
  }

  return {
    LAYERS, KERB_UV_PER_M, textures, materials,
    bucket, quad, quadFacing, bucketMesh, strip, frame, localQuad,
    addBoxJunction, addZebra, addStopLine, addDashes, addDoubleYellow,
    addEdgeLine, addKerbRun, addSidewalkRun, addDrainRun, dressSegment,
    makeArrow, makeBusLaneLettering, makeRoadNamePaint, makePaintedText,
    makeManhole, makeDrainGrate, makePatchDecal, makeOilStain, makeCrackDecal,
    makeStonePaverPatch,
    // texture factories for coordinator variants (fresh canvas each call)
    makeAsphaltTexture, makePavingTexture, makeStonePaverTexture, makeKerbTexture,
    makeTactileTexture, makeDrainGrateTexture, makeDrainCoverTexture,
    makeManholeTexture, makeBusLaneTexture, makePaintTexture,
    makeArrowTexture, makeBusLetteringTexture, makePaintedTextTexture,
    dispose() {
      Object.values(textures).forEach(t => t.dispose());
      Object.values(materials).forEach(m => m.dispose());
    },
  };
}
export default createKLRoadKit;
