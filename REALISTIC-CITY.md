# Realistic City — Bike-NYC level: how, and our route

Researched 2026-12-26 (bikenyc.netlify.app / bikearoundnyc.com).
Sources: ai.satyajit.si/articles/bike-around-nyc (decoded its map packs),
neongamewall.com/game/bike-around-nyc, webiswild.com credits summary.

## Why their world/NPCs look real — it is data, not photogrammetry
- Engine: three.js (+ WebGPU where available), earcut triangulation,
  meshoptimizer + fflate compression. NPC base: MakeHuman.
- Manhattan = 94 data packs (~1 km squares, 13.8 MB total); only packs
  within ~420 m of the rider load. Each building is a row of facts
  (footprint, height, type) from OpenStreetMap + Overture Maps + NYC Open
  Data; the browser procedurally dresses it (facade, windows, shopfront,
  roof). Streets/trees/hydrants/docks stand where public records put them;
  shop names are invented. Road graph: 7,293 nodes / 11,301 edges.
- Realism carriers, in order: (1) real footprints/heights/street layout,
  (2) facade detail at eye level (windows, frames, signs, awnings, AC),
  (3) sun shadows + fog + ACES tone mapping, (4) street props at real
  positions, (5) moving NPCs/cars, (6) tile streaming so density is high
  near the camera and cheap far away.
- Licence note: their map tables are ODbL (OSM/Overture derived); their
  game code has no open licence found — we copy the technique, not code.

## What we built now (this piece)
- `realistic-city-library.js` — `createRealisticCity(THREE,{scene,seed})`:
  seeded KL-style blocks streamed/recycled 3×3 around the player
  (deterministic per tile), facade atlas (brick/concrete/glass/shophouse:
  framed windows, curtains, AC units, slab lines, lit shopfront + sign,
  grime), parapets/roof plant/awnings, asphalt + lane/edge markings
  (instanced dashes), sidewalks, street trees, lamps, traffic lights
  cycling, hydrants/bins/benches, parked + moving cars, 26 articulated
  NPC pedestrians (varied skin/shirt/pants/hair, arm/leg swing, bags),
  gradient sky + sun disc + clouds, fog, PCFSoft shadows following player.
- `bike-kl.html` — rideable demo: W/S/A/D + Shift, V camera (behind /
  far / front), drag look, speed + street-name HUD, live minimap,
  pedalling rider. Linked from studio panel (Lively Earth section).
- QA gate: `qa-bike-kl.png` headless Chromium (local Three.js route,
  SwiftShader) looked at directly; fixed dark road, oversized windows,
  shopfront repeating up towers, 1,000+ dash draw calls (now instanced).
  `node --check` clean. Honest gap: still stylized-clean, not photoreal;
  trees/NPCs are low-poly; blocks are procedural KL-style, not yet the
  real KL footprints at street level.

## Done 2026-12-27: real KL street tiles (step 1)
- `kl-osm-city-library.js` — `createKLOsmCity(THREE,{scene,data})`: real
  `assets/kl-osm.json` footprints/heights (815 buildings) + road ribbons
  (2,572 roads) baked into 250 m tiles, streamed ~520 m around rider,
  merged per tile; facade floor-tile texture (framed windows, curtains,
  AC, slab lines), eye-level lit shopfronts + awnings, parapets, real
  footprint roofs; trees/lamps instanced at road edges; 34 NPCs walk road
  edges; 16 cars + parked cars drive/stand on real road polylines, cars
  stop at 11 cycling traffic lights at real intersections; sun shadows,
  fog, ACES, clouds. Spawn Jalan Sultan Ismail heading SE.
- `bike-kl.html` now loads OSM city (procedural fallback labelled if map
  fetch fails), real-road minimap with building footprints, live nearest
  street name, touch buttons, © OpenStreetMap contributors (ODbL) credit.
- QA: `qa-bike-osm-desktop.png` / `qa-bike-osm-mobile.png` headless
  Chromium looked at directly; fixed spawn under tree/awning shadow,
  oversized trees, mobile HUD overlap, empty street (NPC/cars now seeded
  near spawn). No console errors. Honest gap: trees/NPCs/rider still
  low-poly, facades repeat, no Overture heights/props yet — clean
  stylized-real layout, not yet BikeNYC density/photoreal.
- Push: NOT live yet. GitHub connector account StevenTrimble has no write
  to legendarygamer2017-svg/threejs-anime-studio (403 known); live tip
  fd555ea has no bike-kl.html. Upload pack `bike-kl-osm-upload.zip`
  ready for browser upload / PC Git GUI, then verify Pages cache-busted.

## Route to their level (next pieces, in order)
1. Overture heights + more OSM props (bus stops, MRT entrances) at real
   positions; invented shop names (no real brands).
2. NPC upgrade: CC0/MakeHuman-style authored bodies with walk cycles
   (licence-checked), instanced crowds far, detailed near.
3. Props from OSM nodes: trees, lamps, bus stops, MRT entrances at real
   positions; invented shop names (no real brands).
4. WebGPU renderer path with WebGL fallback; LOD: facade texture near,
   flat colour + window shader far; merged geometry per tile.
5. Finds/quests layer (their 467 finds) + photo mode for episodes.
Ceiling honesty: browser Three.js can reach their level (they prove it);
photoreal donghua faces are a different problem (Wan/Blender lane).

## 2026-12-27 swarm upgrade (collision + Street View realism)
- Collision: spatial hash, building polygons, prop circles (incl. elongated ghost ends), car OBB, NPC circles, swept substeps + wall slide, Blocked HUD, car braking, NPC step-aside. Automated suite kl-swarm-collision-test.mjs: 30/37 (critical rider tests pass; remaining fuzz/soak/car-corner/hedge-axis-test-assumption documented in kl-swarm-collision-report.md).
- Swarm modules: kl-swarm-facades.js, kl-swarm-roads.js, kl-swarm-landmarks.js, kl-swarm-props.js, kl-swarm-traffic.js (+ kl-swarm-lighting.js audit, values applied in main).
- Street View details: monorail guideway/piers/stations, Petronas/KL Tower/WOLO, shophouse/mall facades, trilingual signs, LED screens, black/white kerbs, yellow zebra/box junction, red bus lane + Malay lettering, feather flags/Jalur Gemilang, hedges/palms/rain trees, buses/lorry/motorcycles/crowds.
- QA: qa-ridekl-before.png vs qa-ridekl-after-desktop.png / after-ride / after-mobile, zero console errors headless.

## 2026-12-27 swarm round 2 integration (integrator)
- Lighting lane adopted: `createKLLighting` (sky-shader cumulus, fog 130–700,
  sun/hemi/bounce, structured env, LED pulse via `registerLED`, shadow-caster
  LOD registered for tiles + guideway chunks + stations + traffic, adaptive
  governor), `detectKLQuality`/`applyKLRenderer` in bike-kl (`?quality=qa|low|
  balanced|high`), ACES exposure 1.07 warm grade (sun 0xffe2b0, warm horizon
  fog), contact-shadow blobs under rider/cars/bikes. HOOKS for atmosphere/
  material richness: `city.lighting` + `city.quality` exposed; post chain
  would wrap renderer in bike-kl (none yet, heavy post skipped), water/veg
  richness slots into env/sky + tile prop/tree materials.
- Traffic: `cullByDistance` per frame, hold-aware `animateNPC`,
  `animateMotorcycle` (filter lean + wheel spin), player swapped to
  `makeBicycleRider` (same footprint; pedal/lean/steer via `R.animate`,
  camera/collision/controls unchanged), parked cars `detail:'low'`.
  Camera: low chase, FOV 45, back 8.6 / up 2.45.
- Monorail: merged `monorailGuideway` (twin beams, parapet ads, median
  piers), pier colliders from `pierPoints` (r 1.15, median slab low/no extra
  circle), stations MR6 Bukit Bintang / MR7 Raja Chulan ON the curve at
  430 m / 888 m arc, `rotation.y=atan2(tangent)`, +X fare-gate/stair entrance
  to the SE pavement side, concourse/stair colliders; `monorailService`
  arc-length braking/dwell/ping-pong replaces rigid `monoT`. Curve is
  stylised — stations sit on the guideway, not at exact real-world plots.
- Roads: sparse wet/puddle buckets (`dressSegment`) + tactile guide strips
  on secondary sidewalks, per-segment asphalt UV offset vs repeat. Mandi
  clean-room density: instanced grass tufts near trees/planters, animated
  drain-water shader (fresnel glint + foam streaks), drifting leaf particles,
  anisotropy 8, fake-AO facade bases + blob shadows. `?dusk=1` cheap dusk
  grade (orange sun, dim hemi, mauve fog; no streetlight pools yet).
- Collision P1–P5 applied exactly per kl-swarm-collision-report.md (suite 34/37, up from 32/37; fuzz 171/172, random 598/600, NPC/car-corner soaks 0 frames inside; remaining perf city.update 13.2 ms on sandbox CPU vs 8 ms threshold):
  candidate-exit inside buildings, buildings-only final pass, route `halfW`
  offsets (NPC/lane/parked-wide-only), car corner points from dims +
  `'static'` resolve, dyn pre-reject without allocation.

### Film-review / colour-logic gate (carl-design adapted, checklist verbatim)
Reference: Street View Bukit Bintang/Jln Sultan Ismail + Mandi Sungai
density/texture/lighting (clean-room only). QA shots `qa-ridekl-r2-*.png`
(headless SwiftShader, `quality=qa`, 800×450 / 360×640; sandbox FPS is not
representative — page-ready 49–94 s, fps EMA 8–26 under SwiftShader).

| View | First-eye | Palette / grade | Observed → impact / severity | Verdict |
|---|---|---|---|---|
| Desktop spawn | Rider centre, guideway second, sky quiet ✓ | Warm cream/terracotta + saturated green trees, red/yellow accents small, no clipping at 1.07 ✓ | Wet/puddle blotches read dark/oily in foreground (med); grass tufts still slightly cone-like (low); trees low-poly spheres vs Street View canopy (med, ceiling) | KEEP, fix puddle darkness next |
| Ride | Rider/street wins ✓ | Same grade, brake/LED accents small ✓ | SwiftShader dt clamp = barely moves in QA; real-PC ride unverified here (med) | KEEP, verify on PC |
| Mobile | Rider large centre, guideway framing top ✓ | Warm, no overexposure; HUD credit clipped by minimap (low) | FOV 45 portrait crops street sides (low) | KEEP |
| Monorail/station | Street/shopfront first, guideway right — station not clearly framed in QA shot (med) | Shopfront accents saturated but small ✓ | Station entrance side/rotation correct in code, visual proof weak in this crop (med) | FIX shot angle, keep build |

Honest ceiling: ~55–65% of Street View/BikeNYC feel — real layout + density
+ warm grade carry it; facades repeat, trees/NPCs low-poly, no authored
models/post. Golden-hour is warm late-morning, not true golden hour.
