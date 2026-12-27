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
//
// Round 3 — dusk light pools (opt-in, day look untouched at t = 0):
//   const pools = light.addDuskPools(lampPositions); // [{x, z, ...}, ...]
//   light.setDusk(1);            // 0 = day, 1 = full dusk; tween t for a
//                                // transition. Lerps sun/hemi/bounce/fog/
//                                // env/exposure + sky shader + LED boost,
//                                // and syncs pool strength. setDusk(0)
//                                // restores the exact day rig.
// Standalone equivalents (no light rig needed):
//   import { klDuskPools, applyDusk } from './kl-swarm-lighting.js';
//   const pools = klDuskPools(THREE, { scene, positions, quality });
//   applyDusk(light, t, { renderer, pools, materials }); // materials =
//                                // extra emissive mats to boost at dusk
// Pools are fake: ONE InstancedMesh of additive radial-gradient ground
// planes + ONE of billboard lamp halos = 2 draw calls total, hard-capped
// instance count, shader distance fade, no post-processing, no real
// point lights. See klDuskPools below for the full option list.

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
    uniforms: { sunDir: { value: sunDir }, uTime: { value: 0 }, uDusk: { value: 0 } },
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
    // uDusk 0→1 cross-fades the whole palette to dusk (amber horizon,
    // mauve mid, deep-blue zenith, warmer/wider sun glow, clouds gone
    // blue-grey with an amber rim). At uDusk = 0 every term is exactly
    // the round-2 daylight value — no day-look regression.
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir; uniform float uTime; uniform float uDusk;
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
        vec3 horizon = mix(vec3(0.831, 0.886, 0.925),   // #d4e2ec, matches fog
                           vec3(0.93, 0.54, 0.33), uDusk); // amber dusk band
        vec3 mid     = mix(vec3(0.545, 0.702, 0.851),
                           vec3(0.42, 0.36, 0.55), uDusk); // mauve
        vec3 zenith  = mix(vec3(0.271, 0.498, 0.769),
                           vec3(0.09, 0.15, 0.34), uDusk); // deep blue
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, y));
        col = mix(col, zenith, smoothstep(0.18, 0.75, y));
        float az = max(dot(normalize(vec3(vD.x, 0., vD.z)),
                           normalize(vec3(sunDir.x, 0., sunDir.z))), 0.);
        vec3 glowCol = mix(vec3(0.985, 0.914, 0.769), vec3(1.0, 0.52, 0.24), uDusk);
        col = mix(col, glowCol, pow(az, 3.) * (1. - smoothstep(0., .45, y)) * mix(.42, .72, uDusk));
        float s = max(dot(vD, sunDir), 0.);
        vec3 sunCol = mix(vec3(1., .93, .78), vec3(1., .55, .28), uDusk);
        col += sunCol * (pow(s, 1400.) * mix(2.0, 1.5, uDusk)
                       + pow(s, 90.) * mix(.32, .55, uDusk)
                       + pow(s, 8.) * mix(.11, .30, uDusk));
        ${octaves > 0 ? `
        if (y > 0.015) {
          vec2 cuv = vD.xz / (vD.y + 0.22) * 1.35 + vec2(uTime * 0.006, uTime * 0.0022);
          float n = fbm(cuv);
          float cover = smoothstep(0.50, 0.74, n);
          float shade = smoothstep(0.50, 0.95, n);          // thick core = darker base
          vec3 cloud = mix(vec3(0.98, 0.99, 1.02), vec3(0.62, 0.68, 0.76), shade * 0.75);
          cloud = mix(cloud, mix(vec3(0.55, 0.42, 0.48), vec3(0.20, 0.22, 0.34), shade), uDusk);
          cloud += mix(vec3(1., .90, .72), vec3(1., .55, .30), uDusk)
                 * pow(s, 6.) * (1. - shade) * mix(0.22, 0.38, uDusk); // silver/amber lining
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

// --- round 3: dusk light pools + warm grade ------------------------------
// Fake street-light pools for dusk: additive radial-gradient ground
// planes under each lamp + a soft billboard halo at the lamp head. No
// real point lights (hundreds would kill the shader), no post chain.
// Perf contract: exactly 2 draw calls however many lamps, instance
// count hard-capped per quality, 2 triangles per pool/halo, one tiny
// shader (radial falloff + distance fade, no texture), zero per-frame
// CPU beyond an optional strength fade. Peak pool alpha ~0.34 and halo
// ~0.20 (additive, ACES-tonemapped) so pools warm the asphalt without
// blowing out to white discs — SOP exposure gate.
export const KL_DUSK = {
  sunColor: 0xff8f4a, sunIntensity: 1.05,       // low warm sun, still modelling
  hemiSky: 0x5a6fae, hemiGround: 0x3d2f28, hemiIntensity: 0.34,
  bounceColor: 0x7d94c8, bounceIntensity: 0.22, // cool sky/moon bounce
  fogColor: 0x8d7480, fogNear: 95, fogFar: 560, // dusky mauve haze, closer
  envIntensity: 0.26, exposure: 0.95,           // warm grade, no crush
  ledBoost: 1.5, ledCap: 1.35,                  // registered LED screens
  emissiveBoost: 1.6, emissiveCap: 2.2,         // caller-passed materials
  poolCaps: { high: 320, balanced: 224, low: 128, qa: 64 },
  poolHardCap: 512,
};

const _clamp01 = v => Math.min(1, Math.max(0, v));
const _lerp = (a, b, t) => a + (b - a) * t;

// Shared pool/halo shader. Per-instance colour carries lamp tint +
// intensity; uStrength is the global dusk amount; distance fade hides
// far pools in the haze instead of popping at the stream radius.
function _poolMaterial(THREE, uniforms, billboard) {
  return new THREE.ShaderMaterial({
    uniforms,
    transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.AdditiveBlending, fog: false,
    polygonOffset: !billboard, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `
      varying vec2 vUv; varying vec3 vCol; varying float vDist;
      void main(){
        vUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #else
          vCol = vec3(1.0);
        #endif
        ${billboard ? `
        vec3 centre = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        float sc = length(instanceMatrix[0].xyz);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 wp = centre + (right * position.x + up * position.y) * sc;`
        : `
        vec3 wp = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;`}
        vDist = distance(wp, cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
      }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vCol; varying float vDist;
      uniform float uStrength; uniform float uOpacity;
      uniform float uFadeNear; uniform float uFadeFar;
      void main(){
        float r = length(vUv - 0.5) * 2.0;
        // Hot core + wide soft skirt: reads as light falloff on asphalt,
        // not a hard-edged disc. Fully 0 at r = 1 (no visible rim).
        float fall = pow(smoothstep(1.0, 0.0, r), 1.6)
                   + 0.55 * pow(smoothstep(0.45, 0.0, r), 2.0);
        float fade = 1.0 - smoothstep(uFadeNear, uFadeFar, vDist);
        float a = fall * uOpacity * uStrength * fade;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vCol * a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// klDuskPools(THREE, opts) → controller
//   opts.scene      scene to add to (or add controller.group yourself)
//   opts.positions  lamp spots: {x, z, y?, height?, radius?, stretch?,
//                   angle?, color?, intensity?} or [x, z] / [x, y, z].
//                   y = ground height (default 0), height = lamp-head
//                   height for the halo (default 5.2), radius = pool
//                   radius m (default 6.5, clamped 2–14), stretch =
//                   ellipse minor/major (default 0.78), angle = ellipse
//                   rotation rad, intensity clamped 0–1.6. No colour =
//                   deterministic sodium↔LED warm mix per lamp.
//   opts.quality    caps instances (KL_DUSK.poolCaps); opts.maxPools
//                   overrides, still hard-capped at 512. Overflow lamps
//                   are stride-sampled across the list (even coverage),
//                   or nearest-first if opts.center = {x, z} is given.
//   opts.strength   initial dusk amount 0–1 (default 1: you asked for
//                   pools, you see pools; light.addDuskPools syncs it
//                   to the rig's dusk t instead).
//   opts.halos      false = ground pools only (1 draw call).
//   opts.opacity / haloOpacity / fadeNear / fadeFar: look tuning.
// Controller: { group, add(positions)→added, clear(), setStrength(t),
//   fadeTo(t), update(dt) (drives fadeTo), dispose(), count, cap,
//   strength }. setStrength is immediate — tween t yourself or fadeTo.
export function klDuskPools(THREE, {
  scene = null, positions = [], quality = 'balanced', maxPools = null,
  strength = 1, radius = 6.5, height = 5.2, color = null,
  opacity = 0.34, haloOpacity = 0.20, halos = true,
  fadeNear = 140, fadeFar = 320, center = null,
} = {}) {
  const cap = Math.max(1, Math.min(KL_DUSK.poolHardCap,
    maxPools !== null ? maxPools : (KL_DUSK.poolCaps[quality] || KL_DUSK.poolCaps.balanced)));
  const uStrength = { value: 0 };
  const uFadeNear = { value: fadeNear }, uFadeFar = { value: Math.max(fadeFar, fadeNear + 1) };
  const poolGeo = new THREE.PlaneGeometry(2, 2); poolGeo.rotateX(-Math.PI / 2);
  const poolMesh = new THREE.InstancedMesh(poolGeo,
    _poolMaterial(THREE, { uStrength, uFadeNear, uFadeFar, uOpacity: { value: opacity } }, false), cap);
  poolMesh.name = 'kl-dusk-pools'; poolMesh.renderOrder = 2;
  let haloMesh = null, haloGeo = null;
  if (halos) {
    haloGeo = new THREE.PlaneGeometry(2, 2);
    haloMesh = new THREE.InstancedMesh(haloGeo,
      _poolMaterial(THREE, { uStrength, uFadeNear, uFadeFar, uOpacity: { value: haloOpacity } }, true), cap);
    haloMesh.name = 'kl-dusk-halos'; haloMesh.renderOrder = 3;
  }
  const group = new THREE.Group(); group.name = 'kl-dusk';
  group.add(poolMesh); if (haloMesh) group.add(haloMesh);
  // Instances span the city: a bounding-sphere cull would blink the
  // whole set. Vertex cost is ≤512 quads; the shader fades by distance.
  poolMesh.frustumCulled = false; if (haloMesh) haloMesh.frustumCulled = false;
  poolMesh.count = 0; if (haloMesh) haloMesh.count = 0;
  // Pre-create instanceColor so USE_INSTANCING_COLOR is set from the
  // first compile, even if the first add() happens after a render.
  const white = new THREE.Color(1, 1, 1);
  for (let i = 0; i < cap; i++) {
    poolMesh.setColorAt(i, white);
    if (haloMesh) haloMesh.setColorAt(i, white);
  }
  if (scene) scene.add(group);

  const sodium = new THREE.Color(0xffa64d), ledWarm = new THREE.Color(0xffd9a0);
  const tmpColor = new THREE.Color(), dummy = new THREE.Object3D();
  let count = 0, cur = 0, target = 0;

  function refresh() {
    uStrength.value = cur;
    group.visible = cur > 0.005 && count > 0;
  }
  function add(list) {
    if (!list || !list.length) return 0;
    let items = list;
    const room = cap - count;
    if (items.length > room && count === 0 && room > 0) {
      // First fill overflow: keep even coverage, not just the first
      // cluster in list order (or nearest lamps if a centre is known).
      if (center) {
        items = [...list].sort((a, b) => {
          const pa = Array.isArray(a) ? a : [a.x, a.z], pb = Array.isArray(b) ? b : [b.x, b.z];
          const za = pa.length > 2 ? pa[2] : pa[1], zb = pb.length > 2 ? pb[2] : pb[1];
          return ((pa[0] - center.x) ** 2 + (za - center.z) ** 2)
               - ((pb[0] - center.x) ** 2 + (zb - center.z) ** 2);
        }).slice(0, room);
      } else {
        const step = list.length / room, picked = [];
        for (let i = 0; i < room; i++) picked.push(list[Math.floor(i * step)]);
        items = picked;
      }
    }
    let added = 0;
    for (const p of items) {
      if (count >= cap) break;
      const isArr = Array.isArray(p);
      const x = isArr ? p[0] : p.x;
      const z = isArr ? (p.length > 2 ? p[2] : p[1]) : p.z;
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      const y = isArr ? (p.length > 2 ? p[1] : 0) : (p.y || 0);
      const r = Math.min(14, Math.max(2, (!isArr && p.radius) || radius));
      const stretch = Math.min(1, Math.max(0.45, (!isArr && p.stretch) || 0.78));
      const headY = y + ((!isArr && p.height) || height);
      // Deterministic per-lamp tint/intensity jitter: a street of
      // identical orange discs reads fake; sodium/LED mix reads KL.
      const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
      const c = (!isArr && p.color !== undefined) ? p.color : color;
      if (c !== null && c !== undefined) tmpColor.set(c);
      else tmpColor.copy(sodium).lerp(ledWarm, h);
      const inten = Math.min(1.6, Math.max(0, (!isArr && p.intensity !== undefined)
        ? p.intensity : 0.85 + h * 0.3));
      tmpColor.multiplyScalar(inten);
      dummy.position.set(x, y + 0.03, z);
      dummy.rotation.set(0, (!isArr && p.angle) || 0, 0);
      dummy.scale.set(r, 1, r * stretch);
      dummy.updateMatrix();
      poolMesh.setMatrixAt(count, dummy.matrix);
      poolMesh.setColorAt(count, tmpColor);
      if (haloMesh) {
        const hr = Math.min(2.6, Math.max(1.1, r * 0.34));
        dummy.position.set(x, headY, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(hr, hr, hr);
        dummy.updateMatrix();
        haloMesh.setMatrixAt(count, dummy.matrix);
        haloMesh.setColorAt(count, tmpColor);
      }
      count++; added++;
    }
    if (added) {
      poolMesh.count = count; poolMesh.instanceMatrix.needsUpdate = true;
      if (poolMesh.instanceColor) poolMesh.instanceColor.needsUpdate = true;
      if (haloMesh) {
        haloMesh.count = count; haloMesh.instanceMatrix.needsUpdate = true;
        if (haloMesh.instanceColor) haloMesh.instanceColor.needsUpdate = true;
      }
      refresh();
    }
    return added;
  }
  add(positions);

  const api = {
    group, add,
    clear() { count = 0; poolMesh.count = 0; if (haloMesh) haloMesh.count = 0; refresh(); },
    setStrength(t) { cur = target = _clamp01(t); refresh(); return cur; },
    fadeTo(t) { target = _clamp01(t); return target; },
    update(dt) {
      if (cur === target) return cur;
      const step = 1.6 * Math.min(Math.max(dt || 0, 0), 0.1); // ~0.6 s fade
      cur += Math.sign(target - cur) * Math.min(step, Math.abs(target - cur));
      refresh();
      return cur;
    },
    dispose() {
      if (group.parent) group.parent.remove(group);
      poolGeo.dispose(); poolMesh.material.dispose();
      if (haloMesh) { haloGeo.dispose(); haloMesh.material.dispose(); }
      count = 0;
    },
    get count() { return count; },
    get cap() { return cap; },
    get strength() { return cur; },
  };
  api.setStrength(strength);
  return api;
}

// Rig cross-fade shared by light.setDusk() and standalone applyDusk().
// Day values are captured on first call; t = 0 restores them exactly.
const _rigDay = new WeakMap();       // light → captured day values
const _matDay = new WeakMap();       // material → day emissiveIntensity
function _applyDuskRig(light, scene, renderer, t, materials) {
  let day = _rigDay.get(light);
  if (!day) {
    const duskCol = (c, hex) => (c ? c.clone().setHex(hex) : null);
    day = {
      sunColor: light.sun?.color.clone(), sunI: light.sun?.intensity,
      sunColorDusk: duskCol(light.sun?.color, KL_DUSK.sunColor),
      hemiSky: light.hemi?.color.clone(), hemiGround: light.hemi?.groundColor.clone(),
      hemiI: light.hemi?.intensity,
      hemiSkyDusk: duskCol(light.hemi?.color, KL_DUSK.hemiSky),
      hemiGroundDusk: duskCol(light.hemi?.groundColor, KL_DUSK.hemiGround),
      bounceColor: light.bounce?.color.clone(), bounceI: light.bounce?.intensity,
      bounceColorDusk: duskCol(light.bounce?.color, KL_DUSK.bounceColor),
      fogColor: scene?.fog?.color.clone(), fogNear: scene?.fog?.near, fogFar: scene?.fog?.far,
      fogColorDusk: duskCol(scene?.fog?.color, KL_DUSK.fogColor),
      bg: scene?.background?.isColor ? scene.background.clone() : null,
      envI: scene ? scene.environmentIntensity : undefined,
      exposure: renderer ? renderer.toneMappingExposure : undefined,
    };
    _rigDay.set(light, day);
  }
  if (light.sun) {
    light.sun.color.copy(day.sunColor).lerp(day.sunColorDusk, t);
    light.sun.intensity = _lerp(day.sunI, KL_DUSK.sunIntensity, t);
  }
  if (light.hemi) {
    light.hemi.color.copy(day.hemiSky).lerp(day.hemiSkyDusk, t);
    light.hemi.groundColor.copy(day.hemiGround).lerp(day.hemiGroundDusk, t);
    light.hemi.intensity = _lerp(day.hemiI, KL_DUSK.hemiIntensity, t);
  }
  if (light.bounce) {
    light.bounce.color.copy(day.bounceColor).lerp(day.bounceColorDusk, t);
    light.bounce.intensity = _lerp(day.bounceI, KL_DUSK.bounceIntensity, t);
  }
  if (scene?.fog && day.fogColor) {
    scene.fog.color.copy(day.fogColor).lerp(day.fogColorDusk, t);
    scene.fog.near = _lerp(day.fogNear, KL_DUSK.fogNear, t);
    scene.fog.far = _lerp(day.fogFar, KL_DUSK.fogFar, t);
    if (day.bg) scene.background.copy(scene.fog.color);
  }
  if (scene && day.envI !== undefined && day.envI !== null) {
    scene.environmentIntensity = _lerp(day.envI, KL_DUSK.envIntensity, t);
  }
  if (renderer && day.exposure !== undefined) {
    renderer.toneMappingExposure = _lerp(day.exposure, KL_DUSK.exposure, t);
  }
  if (materials) for (const m of materials) {
    if (!m || m.emissiveIntensity === undefined) continue;
    if (!_matDay.has(m)) _matDay.set(m, m.emissiveIntensity);
    m.emissiveIntensity = Math.min(KL_DUSK.emissiveCap,
      _matDay.get(m) * (1 + KL_DUSK.emissiveBoost * t));
  }
  return t;
}

// applyDusk(light, t, { renderer, scene, pools, materials }) → t
// t 0 = day, 1 = full dusk; call per frame with a tweened t for a
// transition. Warm grade only (sun/hemi/bounce/fog/env/exposure +
// sky shader + LED/emissive boost + pool strength) — no post chain.
// Sun direction deliberately unchanged: shadows, env sun blob and sky
// disc stay in agreement; only colour/intensity go dusk.
export function applyDusk(light, t, opts = {}) {
  const tt = _clamp01(t);
  if (light && typeof light.setDusk === 'function') return light.setDusk(tt, opts);
  const scene = opts.scene || light?.group?.parent || null;
  _applyDuskRig(light || {}, scene, opts.renderer || null, tt, opts.materials);
  if (opts.pools) opts.pools.setStrength(tt);
  return tt;
}
export const applyKLDusk = applyDusk;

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

  // --- dusk (round 3, opt-in; duskT = 0 is exactly the day rig) -------
  let duskT = 0, duskPools = null;
  const rigRef = { sun, hemi, bounce }; // stable key for captured day values
  // light.setDusk(t, { pools, materials }) — see applyDusk. Also drives
  // the sky shader palette and the LED pulse boost in update().
  function setDusk(t, opts = {}) {
    duskT = _clamp01(t);
    skyMat.uniforms.uDusk.value = duskT;
    _applyDuskRig(rigRef, scene, renderer, duskT, opts.materials);
    const pools = opts.pools || duskPools;
    if (pools) pools.setStrength(duskT);
    return duskT;
  }
  // light.addDuskPools(lampPositions, opts) → klDuskPools controller,
  // attached to the scene, quality-capped, strength synced to duskT.
  // Call once with every lamp spot you have; overflow is sampled/capped
  // inside klDuskPools. Re-calling adds more lamps to the same pools.
  function addDuskPools(positions, opts = {}) {
    if (!duskPools) {
      duskPools = klDuskPools(THREE, {
        scene, quality: qualityName, strength: duskT, ...opts, positions: [],
      });
    }
    duskPools.add(positions);
    duskPools.setStrength(duskT);
    return duskPools;
  }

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
    // LED pulse; at dusk screens become light sources, so boost toward
    // KL_DUSK.ledCap (day cap ~0.73 would look dead against dusk sky).
    const ledMul = 1 + duskT * KL_DUSK.ledBoost;
    for (let i = 0; i < leds.length; i++) {
      const l = leds[i];
      l.material.emissiveIntensity = Math.min(KL_DUSK.ledCap,
        (l.base + Math.sin(time * 1.6 + l.phase) * l.amp) * ledMul);
    }
    if (duskPools) duskPools.update(dt); // strength fade only; ~free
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
    if (duskPools) { duskPools.dispose(); duskPools = null; }
  }

  return {
    group, sun, hemi, bounce, sky, sunDir,
    get quality() { return q; },
    get qualityName() { return qualityName; },
    get dusk() { return duskT; },
    get duskPools() { return duskPools; },
    perf, shadowLOD, registerLED, update, setQuality, dispose,
    setDusk, addDuskPools,
  };
}
