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
