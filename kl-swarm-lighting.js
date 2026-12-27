// KL swarm lane 6 — lighting rig + perf presets for the OSM city (round 2).
// Drop-in replacement for the sky/sun/hemi/fog/env/cloud/LED block inside
// kl-osm-city-library.js. Owns nothing else; the coordinator wires it in
// and deletes the duplicated block there (exact values in the QA report).
//
// Look target: bright hazy KL daylight — warm sun that models the forms,
// blue-grey haze at the horizon, soft shadows with a real contact feel,
// glass that reflects a structured sky/city, cumulus drifting overhead,
// LED screens that glow without blowing out. No flat colours, no
// overexposure: highlights roll off through ACES, they never clip.
//
// Round-2 changes vs round 1:
//  - Rebalanced rig: sun 2.85 does the modelling, hemi dropped 0.8→0.65
//    (deeper, bluer shadows = contact feel), env up 0.42→0.5, plus a
//    shadowless cool bounce light from the anti-sun azimuth so shadow
//    sides read as sky-lit instead of flat grey. Exposure 1.02→1.00.
//    Sun-facing white facade ≈1.9 pre-tonemap → ACES ≈0.83 display:
//    bright, texture still visible. Roof ≈2.3 → ≈0.87. Nothing clips.
//  - Procedural cumulus IN the sky shader (fbm value noise, sun-lit
//    silver lining, horizon fade, slow drift). Replaces main's 26 cloud
//    groups / 78 transparent standard-material puffs: −78 draw calls,
//    −78 transparent overdraw, clouds now lit from the real sun dir.
//    Capped ≈1.05 pre-tonemap so cloud tops don't blow out.
//  - Env canvas now has structure: tower-silhouette streaks at the
//    horizon band + cloud streaks + sun blob, so glass/steel reflect a
//    city instead of a smooth gradient. 1024×512 on high, 512 balanced.
//  - Fog 150–820 → 130–700: streamed tiles pop at ~460 m where fog is
//    now ~58% (was ~46%), so the pop hides in haze; KLCC still reads.
//  - Contact-shadow blob factory (klContactShadow): one shared radial
//    texture, grounds rider/cars/NPCs where the shadow box ends or the
//    PCFSoft edge is too diffuse to anchor them.
//  - Shadow-caster LOD registry (light.shadowLOD): register tile/prop
//    groups once; castShadow toggles off beyond the shadow box (with
//    hysteresis, checked 4×/s) instead of submitting 2,444 casters.
//  - Adaptive perf governor: measures real frame interval (not the
//    clamped dt), steps pixel ratio then shadow-map size down under
//    sustained load and back up when there's headroom. Hysteresis +
//    cooldown, never above the chosen preset, floor PR 1 / shadow 1024.
//  - setQuality() at runtime; detectKLQuality() for a sane default;
//    'low' preset for weak phones. Balanced shadow 2048→1536 (box 72 m
//    → 9.4 cm texels; PCFSoft hides the step, −44% shadow texels).
//
// Usage (unchanged API; additions are optional):
//   import { createKLLighting, applyKLRenderer, detectKLQuality }
//     from './kl-swarm-lighting.js';
//   applyKLRenderer(THREE, renderer, quality);
//   const light = createKLLighting(THREE, { scene, renderer, quality });
//   light.registerLED(screenMaterial);            // per LED billboard
//   light.shadowLOD.register(tileGroup);          // per streamed tile
//   // per frame: light.update(dt, playerPos);    // sun follow + texel
//                                                 // snap + clouds + LEDs
//                                                 // + shadow LOD + governor

export const KL_QUALITY = {
  // Real GPU (Steven's PC): full look.
  high:     { pixelRatio: 1.75, shadowMap: 2048, shadowBox: 84, anisotropy: 8, envSize: 1024, cloudOctaves: 4 },
  // Default ship setting: same look, cheaper fill + shadow pass.
  balanced: { pixelRatio: 1.5,  shadowMap: 1536, shadowBox: 72, anisotropy: 4, envSize: 512,  cloudOctaves: 3 },
  // Weak phones: still the same colours, softer shadows, PR 1.25.
  low:      { pixelRatio: 1.25, shadowMap: 1024, shadowBox: 60, anisotropy: 2, envSize: 256,  cloudOctaves: 2 },
  // Headless SwiftShader QA only: finish frames, don't judge the look.
  qa:       { pixelRatio: 1,    shadowMap: 1024, shadowBox: 56, anisotropy: 1, envSize: 256,  cloudOctaves: 0 },
};

// One sun direction shared by the sky shader, the env canvas and the
// directional light, so the visible sun, reflections and shadows agree.
// KL late morning: ~50° elevation, slightly south-east, warm.
export const KL_SUN_DIR = { x: 0.52, y: 0.74, z: 0.34 }; // normalised in use

export const KL_EXPOSURE = 1.0;

const PALETTE = {
  sun: 0xfff0d8,          // warm white, not orange (midday KL)
  skyFill: 0xc7def2,      // hemi sky: hazy blue
  groundFill: 0x8f7d63,   // hemi ground: warm concrete bounce
  bounce: 0xb9d2e8,       // anti-sun sky bounce
  fog: 0xd4e2ec,          // = sky horizon colour, so distance melts into sky
};

// Conservative auto-pick: balanced unless clearly a desktop GPU machine
// or clearly a weak phone. Never returns 'qa'.
export function detectKLQuality() {
  if (typeof navigator === 'undefined') return 'balanced';
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4; // GB, Chrome only
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  if (touch && (cores <= 4 || mem <= 3)) return 'low';
  if (!touch && cores >= 8 && mem >= 8) return 'high';
  return 'balanced';
}

export function applyKLRenderer(THREE, renderer, quality = 'balanced') {
  const q = KL_QUALITY[quality] || KL_QUALITY.balanced;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // soft edges; radius is ignored by PCFSoft
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = KL_EXPOSURE;
  const maxAniso = renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : q.anisotropy;
  return { ...q, anisotropy: Math.min(q.anisotropy, maxAniso) };
}

function skyMaterial(THREE, sunDir, octaves) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: sunDir }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vD;
      void main(){ vD = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    // Hazy daylight gradient + procedural cumulus. Horizon = fog colour,
    // blue-grey zenith, warm glow at the sun azimuth, soft sun disc with
    // a wide haze halo (disc peaks ~2.0 pre-tonemap, ACES rolls it off).
    // Clouds: fbm value noise on the view ray projected to a cloud plane,
    // coverage shaped for broken KL cumulus, bases shaded blue-grey,
    // tops near-white but capped ~1.05, warm silver lining toward the
    // sun, faded out at the horizon so they melt into the haze.
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir; uniform float uTime;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .55, s = 0.;
        for (int i = 0; i < ${Math.max(octaves, 1)}; i++){
          s += a * noise(p); p = p * 2.13 + vec2(17.3, 9.1); a *= .5; }
        return s; }
      void main(){
        float y = clamp(vD.y, -0.08, 1.0);
        vec3 horizon = vec3(0.831, 0.886, 0.925);   // #d4e2ec, matches fog
        vec3 mid     = vec3(0.545, 0.702, 0.851);
        vec3 zenith  = vec3(0.271, 0.498, 0.769);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, y));
        col = mix(col, zenith, smoothstep(0.18, 0.75, y));
        float az = max(dot(normalize(vec3(vD.x, 0., vD.z)),
                           normalize(vec3(sunDir.x, 0., sunDir.z))), 0.);
        col = mix(col, vec3(0.985, 0.914, 0.769), pow(az, 3.) * (1. - smoothstep(0., .45, y)) * .42);
        float s = max(dot(vD, sunDir), 0.);
        col += vec3(1., .93, .78) * (pow(s, 1400.) * 2.0 + pow(s, 90.) * .32 + pow(s, 8.) * .11);
        ${octaves > 0 ? `
        if (y > 0.015) {
          vec2 cuv = vD.xz / (vD.y + 0.22) * 1.35 + vec2(uTime * 0.006, uTime * 0.0022);
          float n = fbm(cuv);
          float cover = smoothstep(0.50, 0.74, n);
          float shade = smoothstep(0.50, 0.95, n);          // thick core = darker base
          vec3 cloud = mix(vec3(0.98, 0.99, 1.02), vec3(0.62, 0.68, 0.76), shade * 0.75);
          cloud += vec3(1., .90, .72) * pow(s, 6.) * (1. - shade) * 0.22; // silver lining
          float fade = smoothstep(0.015, 0.16, y);
          col = mix(col, cloud, cover * 0.88 * fade);
        }` : ''}
        gl_FragColor = vec4(col, 1.);
      }`,
  });
}

// Cheap equirect env (no HDR file) WITH structure: sky gradient, cloud
// streaks, a tower-silhouette band at the horizon, warm ground, and the
// sun blob at the real sun azimuth. Structure is what makes glass read
// as reflective — a smooth gradient reflects as flat grey.
function envTexture(THREE, sunDir, size) {
  const w = size, h = size / 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  let seed = 1234567;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#4578ad');    // zenith
  grad.addColorStop(0.40, '#9dbfdd');
  grad.addColorStop(0.505, '#d4e2ec'); // horizon haze
  grad.addColorStop(0.545, '#7d6f5a'); // street level
  grad.addColorStop(1, '#4f4538');     // ground bounce
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  // Cloud streaks in the upper sky (soft white ellipses).
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = rnd() * h * 0.42, rx = w * (0.03 + rnd() * 0.09), ry = rx * 0.22;
    const cg = g.createRadialGradient(x, y, 1, x, y, rx);
    cg.addColorStop(0, `rgba(255,255,255,${0.20 + rnd() * 0.30})`);
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
    g.fillStyle = cg; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore();
  }
  // Neighbouring-tower silhouettes straddling the horizon: vertical
  // streaks a glass facade can actually mirror. Two depths.
  for (const [alpha, maxH] of [[0.34, 0.20], [0.52, 0.13]]) {
    let x = 0;
    while (x < w) {
      const tw = w * (0.012 + rnd() * 0.035), th = h * (0.03 + rnd() * maxH);
      g.fillStyle = `rgba(52,72,92,${alpha})`;
      g.fillRect(x, h * 0.525 - th, tw, th + h * 0.03);
      g.fillStyle = `rgba(210,228,242,${alpha * 0.5})`; // lit edge
      g.fillRect(x, h * 0.525 - th, Math.max(1, tw * 0.14), th);
      x += tw + w * rnd() * 0.012;
    }
  }
  // Sun blob at the azimuth/elevation the directional light uses.
  const u = (Math.atan2(sunDir.x, sunDir.z) / (Math.PI * 2) + 0.5) * w;
  const v = (0.5 - Math.asin(Math.min(1, sunDir.y)) / Math.PI) * h;
  const R = w * 0.09;
  const blob = g.createRadialGradient(u, v, 2, u, v, R);
  blob.addColorStop(0, 'rgba(255,246,220,1)');
  blob.addColorStop(0.22, 'rgba(255,234,194,.8)');
  blob.addColorStop(1, 'rgba(255,234,194,0)');
  g.fillStyle = blob; g.fillRect(u - R, v - R, R * 2, R * 2);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Glass that reflects the sky/city without going black: near-zero
// metalness (metalness darkens tinted facades badly under ACES), the
// structured env does the work. `physical: true` = MeshPhysicalMaterial
// with clearcoat for hero towers only (Petronas etc.) — heavier shader,
// don't put it on every facade.
export function klGlassMaterial(THREE, { color = 0x8fb8cf, map = null, roughness = 0.12, physical = false } = {}) {
  if (physical) {
    return new THREE.MeshPhysicalMaterial({
      color, map, roughness, metalness: 0, envMapIntensity: 1.35,
      clearcoat: 0.55, clearcoatRoughness: 0.18, ior: 1.5, specularIntensity: 1.0,
    });
  }
  return new THREE.MeshStandardMaterial({
    color, map, roughness, metalness: 0.04, envMapIntensity: 1.3,
  });
}

// Soft contact-shadow blob: grounds rider/cars/NPCs/props where the
// shadow-map edge is too diffuse (or outside the shadow box) to anchor
// them. One shared texture for every blob; per-mesh opacity via material
// clone only if needed. Caller positions it at y≈0.02 and follows the
// owner; scale x/z independently for an elliptical footprint.
let _contactTex = null;
export function klContactShadow(THREE, { radius = 1, opacity = 0.34 } = {}) {
  if (!_contactTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(16,22,30,0.92)');
    grad.addColorStop(0.55, 'rgba(16,22,30,0.55)');
    grad.addColorStop(1, 'rgba(16,22,30,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    _contactTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({
      map: _contactTex, transparent: true, opacity, depthWrite: false,
      toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.scale.set(radius, radius, 1);
  m.renderOrder = 1;
  m.name = 'kl-contact-shadow';
  return m;
}

// Shadow-caster LOD: register a group (tile, prop cluster, parked cars)
// once; meshes that cast get toggled off when the group's centre is
// beyond the shadow box, on again inside it (hysteresis, 4 checks/s).
// The shadow pass then only submits casters that can actually land in
// the map — main currently submits ~2,444 regardless of distance.
export function createKLShadowLOD({ radius = 84, hysteresis = 14 } = {}) {
  const entries = []; // {x, z, meshes[], on}
  const byRoot = new Map(); // re-registering a re-streamed tile updates it
  let acc = 1;        // force a check on first update
  function register(root, x, z) {
    const meshes = [];
    root.traverse(o => { if (o.isMesh && o.castShadow) meshes.push(o); });
    // Meshes toggled off by a previous registration still belong here.
    const prev = byRoot.get(root);
    if (prev) for (const m of prev.meshes) if (!meshes.includes(m)) meshes.push(m);
    if (!meshes.length) return null;
    const e = prev || { meshes, on: true };
    e.x = x !== undefined ? x : root.position.x;
    e.z = z !== undefined ? z : root.position.z;
    e.meshes = meshes;
    if (!prev) { entries.push(e); byRoot.set(root, e); }
    acc = 1; // re-evaluate on next update
    return e;
  }
  function update(dt, player) {
    if (!player) return;
    acc += dt;
    if (acc < 0.25) return;
    acc = 0;
    for (const e of entries) {
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      const want = e.on ? d < radius + hysteresis : d < radius - hysteresis;
      if (want !== e.on) {
        e.on = want;
        for (const m of e.meshes) m.castShadow = want;
      }
    }
  }
  return {
    register, update,
    setRadius(r) { radius = r; acc = 1; },
    get count() { return entries.length; },
    get activeCount() { return entries.reduce((n, e) => n + (e.on ? 1 : 0), 0); },
    clear() { entries.length = 0; byRoot.clear(); },
  };
}

export function createKLLighting(THREE, { scene, renderer = null, quality = 'balanced', adaptive = true } = {}) {
  let qualityName = KL_QUALITY[quality] ? quality : 'balanced';
  let q = KL_QUALITY[qualityName];
  const sunDir = new THREE.Vector3(KL_SUN_DIR.x, KL_SUN_DIR.y, KL_SUN_DIR.z).normalize();
  const group = new THREE.Group(); group.name = 'kl-lighting'; scene.add(group);

  // Fog: tiles stream to ~460 m; at 460 m fog factor is (460-130)/570
  // ≈ 58%, so tile pop hides in haze, while mid-distance streets
  // (100–250 m, 0–21% fog) stay clear and KLCC reads through it.
  scene.fog = new THREE.Fog(PALETTE.fog, 130, 700);
  scene.background = new THREE.Color(PALETTE.fog); // safety if sky culled

  const skyMat = skyMaterial(THREE, sunDir, q.cloudOctaves);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), skyMat);
  sky.renderOrder = -1;
  sky.frustumCulled = false; // follows the player; never cull the sky
  group.add(sky);

  const sun = new THREE.DirectionalLight(PALETTE.sun, 2.85);
  sun.castShadow = true;
  function applyShadowPreset() {
    sun.shadow.mapSize.set(q.shadowMap, q.shadowMap);
    Object.assign(sun.shadow.camera, {
      left: -q.shadowBox, right: q.shadowBox, top: q.shadowBox, bottom: -q.shadowBox,
      near: 10, far: 430,
    });
    sun.shadow.camera.updateProjectionMatrix();
    const texel = (q.shadowBox * 2) / q.shadowMap;
    sun.shadow.bias = -0.00015;
    // Normal bias scaled to texel size: kills facade acne without
    // peter-panning (which is what destroys the contact feel).
    sun.shadow.normalBias = Math.min(0.06, Math.max(0.03, texel * 0.55));
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  applyShadowPreset();
  group.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(PALETTE.skyFill, PALETTE.groundFill, 0.65);
  group.add(hemi);

  // Shadowless cool bounce from the anti-sun azimuth, low elevation:
  // shadow sides get sky colour + a hint of form instead of flat grey.
  const bounce = new THREE.DirectionalLight(PALETTE.bounce, 0.38);
  bounce.position.set(-sunDir.x * 180, 70, -sunDir.z * 180);
  group.add(bounce, bounce.target);

  // Environment reflections. PMREM if a renderer is handy (correct
  // roughness blur for glass/steel), raw equirect otherwise.
  const envTex = envTexture(THREE, sunDir, q.envSize);
  let envRT = null;
  if (renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromEquirectangular(envTex);
    scene.environment = envRT.texture;
    pmrem.dispose();
  } else {
    scene.environment = envTex;
  }
  scene.environmentIntensity = 0.5; // fill + reflection, not a second sun

  // LED screens: gentle daylight pulse. Cap is deliberate — above ~0.9
  // emissive the screen clips to white under ACES and the artwork dies.
  const leds = [];
  function registerLED(material, base = 0.6, amp = 0.13) {
    material.emissiveIntensity = base;
    leds.push({ material, base, amp, phase: leds.length * 2.1 });
    return material;
  }

  const shadowLOD = createKLShadowLOD({ radius: q.shadowBox + 26 });

  // --- adaptive perf governor -------------------------------------------
  // Steps: pixel ratio −0.25 (floor 1) first (cheapest, invisible in
  // motion), then shadow map 2048→1536→1024. Steps back up only after
  // sustained headroom. Never exceeds the chosen preset.
  const perf = { emaMs: 16.7, level: 0, pixelRatio: null, shadowMap: q.shadowMap };
  let lastNow = 0, govAcc = 0, coolDown = 3, headroomRuns = 0;
  function govern(dt) {
    if (!adaptive || !renderer || typeof performance === 'undefined') return;
    const now = performance.now();
    if (lastNow) {
      const ms = now - lastNow;
      if (ms > 1 && ms < 250) perf.emaMs += (ms - perf.emaMs) * 0.05; // ignore tab-switch gaps
    }
    lastNow = now;
    govAcc += dt; coolDown -= dt;
    if (govAcc < 1.5 || coolDown > 0) return;
    govAcc = 0;
    const capPR = Math.min(window.devicePixelRatio || 1, q.pixelRatio);
    if (perf.pixelRatio === null) perf.pixelRatio = renderer.getPixelRatio();
    if (perf.emaMs > 24) { // sustained < ~42 fps: step down
      headroomRuns = 0;
      if (perf.pixelRatio > 1.01) {
        perf.pixelRatio = Math.max(1, perf.pixelRatio - 0.25);
        renderer.setPixelRatio(perf.pixelRatio);
        perf.level++; coolDown = 4;
      } else if (perf.shadowMap > 1024) {
        perf.shadowMap = perf.shadowMap > 1536 ? 1536 : 1024;
        q = { ...q, shadowMap: perf.shadowMap };
        applyShadowPreset();
        perf.level++; coolDown = 4;
      }
    } else if (perf.emaMs < 11.5 && perf.level > 0) { // sustained headroom
      if (++headroomRuns >= 3) {
        headroomRuns = 0;
        const preset = KL_QUALITY[qualityName];
        if (perf.shadowMap < preset.shadowMap) {
          perf.shadowMap = perf.shadowMap < 1536 ? 1536 : preset.shadowMap;
          q = { ...q, shadowMap: perf.shadowMap };
          applyShadowPreset();
        } else if (perf.pixelRatio < capPR) {
          perf.pixelRatio = Math.min(capPR, perf.pixelRatio + 0.25);
          renderer.setPixelRatio(perf.pixelRatio);
        }
        perf.level--; coolDown = 6;
      }
    } else {
      headroomRuns = 0;
    }
  }

  function setQuality(name) {
    if (!KL_QUALITY[name]) return q;
    qualityName = name;
    q = KL_QUALITY[name];
    perf.level = 0; perf.shadowMap = q.shadowMap; perf.pixelRatio = null;
    applyShadowPreset();
    shadowLOD.setRadius(q.shadowBox + 26);
    if (renderer) {
      perf.pixelRatio = Math.min(window.devicePixelRatio || 1, q.pixelRatio);
      renderer.setPixelRatio(perf.pixelRatio);
    }
    return q; // note: sky cloud octaves + env size are creation-time only
  }

  let time = 0;
  function update(dt, player) {
    time += dt;
    skyMat.uniforms.uTime.value = time;
    if (player) {
      sky.position.set(player.x, 0, player.z);
      // Snap the shadow camera to its own texel grid: without this the
      // shadow map re-rasterises at a sub-texel offset every frame and
      // edges crawl/shimmer while riding.
      const texel = (q.shadowBox * 2) / q.shadowMap;
      const sx = Math.round(player.x / texel) * texel;
      const sz = Math.round(player.z / texel) * texel;
      sun.target.position.set(sx, 0, sz);
      sun.position.set(sx + sunDir.x * 270, sunDir.y * 270, sz + sunDir.z * 270);
      bounce.target.position.set(player.x, 0, player.z);
      bounce.position.set(player.x - sunDir.x * 180, 70, player.z - sunDir.z * 180);
      shadowLOD.update(dt, player);
    }
    for (let i = 0; i < leds.length; i++) {
      const l = leds[i];
      l.material.emissiveIntensity = l.base + Math.sin(time * 1.6 + l.phase) * l.amp;
    }
    govern(dt);
  }
  update(0, { x: 0, z: 0 });

  function dispose() {
    scene.remove(group);
    sky.geometry.dispose(); sky.material.dispose();
    envTex.dispose(); if (envRT) envRT.dispose();
    if (scene.environment) scene.environment = null;
    scene.fog = null;
    scene.background = null;
    shadowLOD.clear();
    leds.length = 0;
  }

  return {
    group, sun, hemi, bounce, sky, sunDir,
    get quality() { return q; },
    get qualityName() { return qualityName; },
    perf, shadowLOD, registerLED, update, setQuality, dispose,
  };
}
