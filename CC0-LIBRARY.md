# CC0 library, open world, REBORN cast/props/zones

## Licence verification (2026-12-25 MYT)
- Kenney packs below: each official pack page at `https://kenney.nl/assets/<pack>`
  states **CC0 License** and "Download this package (N assets) for free, CC0 licensed!"
  Verified by fetching every page used: mini-characters (40), blocky-characters (20),
  animated-characters-protagonists (10), cube-pets (45), city-kit-commercial (50),
  city-kit-suburban (40), city-kit-industrial (40), castle-kit (75), fantasy-town-kit (160),
  hexagon-kit (70), car-kit (45), watercraft-kit (45), train-kit (100), space-kit (150),
  nature-kit (330), furniture-kit (140), food-kit (200), pirate-kit (70), graveyard-kit (90),
  survival-kit (80), blaster-kit (40), mini-dungeon (30), city-kit-roads (90),
  building-kit (80), holiday-kit (100), tower-defense-kit (160).
- CC0 = use, modify, redistribute, commercial, no credit required.
- Models stream on demand (nothing loads until used) from a public mirror of the Kenney
  GLBs: `raw.githubusercontent.com/Hidencod/tge-assets/main/packs/<pack>/<model>.glb`
  (CORS `*`), with jsDelivr fallback + retry. Full catalogue = 50 packs / 4,764 models
  (`catalog.json`); curated selector = 265 models (incl. KayKit Adventurers Knight/Mage/Rogue/Rogue Hooded/Barbarian, CC0 in repo LICENSE.txt, + modular dungeon/cave set pieces) in Characters / Animals / Buildings /
  Structures / Vehicles / Nature / Objects (`cc0-library.js`).
- VRoid cast models: see `CC0-MODELS.md` (CC0 inside each file).

## Open world
- 560m ground, 520m populated map: city, suburb, fantasy, nature, harbour/river, plaza,
  cross roads with markings/sidewalks, mountain ring with snow caps, sky + clouds.
- Detailed canvas textures (grass blades, asphalt, stone tiles, sand, water) with bump,
  anisotropy 16, PBR env reflections, reflective water, fog, ACES + bloom, shadows.
- View-range slider 15–800m (default Full): far entities culled (LOD), counts shown.
- REBORN zones inside the world: dungeon boss gate, bedroom/city, academy, harbour portal,
  ranking crystal, subway, lighthouse + hidden gate (`reborn-library.js`).

## REBORN cast (no overlay bodies)
- Kael = Hair Sample Male CC0, Lilith = Shibu Darkness CC0, Serena = Shino CC0 (blonde tint),
  Dorian = Sakurada Fumiriya CC0 (silver). Recolour + props only, authored hair/outfit/body.
- Props: black key, system window, awakened sword, ranking crystal, golden egg, baby
  phoenix, boss core, sealing stone door, portals, lighthouse, subway arch.
- Movement: idle / walk / run / cast / fight / dodge / hit / talk + expressions, blink,
  hair sway; stride-matched root motion (no foot slide), joint limits (knee heel-back only).
- Approval build only — no episode shooting/recording yet.

## Water world (`water-library.js`, built with the open world)
- Terrain ring heightfield (flat city bowl, ridged mountains, snow, south sea opening)
  + 5 hero snow peaks; vertex-colour grass/dry/rock/snow/sand, rock texture + bump.
- River: flowing UV ribbon lake -> harbour, sandy banks, reeds, stepping rocks, ripples.
- Lake with sandy shore + waterfall (two scrolling streak sheets over cliff rocks,
  plunge-pool foam, mist sprites, stream into lake).
- Plaza pond: true planar reflection (Reflector, distance-gated for performance),
  animated water skin, lily pads/flowers, 5 swimming koi, ripples.
- Fountain: stone basin/tiers, 8 arcing jets, falling sheet, foam ring, ripples.
- Sea: animated vertex waves, scrolling water texture, clearcoat + HDRI reflections;
  sloping beach, animated foam shoreline; harbour pier with planks/posts/bollards/lamps.
- 21 animated ripple rings; water zones in the zone selector (lake/fountain/harbour/river).
- Camera shots (CatmullRom, no shake/zoom): establishing/crane/dolly/tracking/orbit90/
  lowHero/closeEyes/overShoulder/aerial. NPC crowd: 24 profession NPCs, waypoint wander.

## Extras world (`extras-library.js`, 2026-12-25)
- Curated selector expanded 265 -> 600 CC0 models (Interiors/Vehicles/Weapons/
  Vegetation/Animals/Structures/Characters/Objects). Every added Kenney pack page
  fetched 2026-12-25 states CC0 (kenney.nl/assets/<pack>).
- Own procedural code: sky/day-night/seasons/fog/lightning/rainbow/aurora,
  magic particle bursts, topography (mountains/valley/canyon/plateau/erosion)
  + road/bridge/tunnel/terraces/retaining/drainage/dam/aqueduct/cable car/
  lookout/mountain castle/valley village, port (cranes/containers/cargo ship/
  breakwater/warehouses), cruise ship + terminal, shipyard dry dock,
  interiors/clothing/weapons/vehicles showroom (CC0 models placed),
  WebAudio synth ambience/music/SFX, mini physics/destruction.
- Fonts Cinzel + Noto Sans SC (Google Fonts, OFL), Lucide icons (MIT).
- Approval build only — no episode shooting/recording yet.

## Living world (`living-library.js`, 2026-12-25, fictional systems)
- MRT/LRT elevated + HSR, stations/stairs/tunnel portals, moving trains;
  helicopter + helipads flying circuit; traffic + traffic lights; collision
  registry (circle/box, terrain height, water surface — no punch-through).
- 40 NPC agents: homes/jobs/food/water/sleep/money/health/weather/schedules/
  needs, bank accounts/salary/tax/spending/saving/investing, HP/MP/level/XP/
  skill points/stats/skills, life cycle newborn->old + generations (PG).
- Bank/ATM/vault, market/restaurants/shops/cooking, hospital/clinic/pharmacy,
  school/university, companies/offices, fictional stock + crypto/free-trade
  boards, cinema, theme park (ferris/coaster/carousel), town hall fictional
  tax/government/voting/public services/budget/laws, police/thieves/crime/
  justice/reputation, real-time clock + speed control driving day-night/seasons.

## Full Earth (earth-library.js)
- NASA Blue Marble day / night-lights / topology / water-mask imagery (public
  domain), local copies `assets/earth-day.jpg`, `earth-night.jpg`,
  `earth-topology.png`, `earth-water.png`. Texture cap 2048px desktop /
  1024px low-memory (~28MB GPU), anisotropy <=4.
- True scale globe radius 6,371km; planet/continent/region/city/district
  zoom with pooled instanced LOD chunks (dispose + evict far chunks, hard
  cap 64 live), street level hands over to the detailed local open world.
- FPS/memory meter in panel: FPS, draw calls, triangles, geometries,
  textures, JS heap, chunks live/pooled/disposed.

## Lively Earth (2026-12-25)
- Real KL buildings/roads: © OpenStreetMap contributors, ODbL (assets/kl-osm.json, 815 buildings / 2,572 roads, KLCC–Bukit Bintang extract). Credit required in page/video.
- Rapier physics Apache-2.0 via CDN, mini-physics fallback offline.
- USGS earthquake feed: US public domain.
- Soundscape/vegetation/animals/festival/quests: own procedural code. Transit + KL weather simulated (live GTFS/Open-Meteo licence limits).

## Detail / environments / cities / navigation (2026-12-25)
- A procedural detail district + B CC0 imports (Kenney CC0 crowd/props/vehicles)
  + weather/broadcast TV-radio/5G-internet own simulation (`detail-library.js`).
- C live data, NO token/account: OSM Overpass tags (© OpenStreetMap contributors,
  ODbL), GDELT headlines (citation), MET Norway weather (CC BY 4.0, credit
  "Data from MET Norway"), USGS (public domain). Timeout + labelled fallback.
- Environments (`env-library.js`): procedural species rainforest/jungle + CC0
  hero trees, understory instancing, light shafts/fog/stream/wildlife/synth
  sound; desert/snow/mountain/river/lake/beach/sea; sea pressure/temperature/
  wind/depth → waves/currents/density/buoyancy/ice/evaporation/storm/colour;
  moon/sun tides; lighthouse rotating beams; fish school/shark/whale/dolphin/
  turtle/coral/jellyfish. Own code + Kenney CC0.
- Real cities (`city-library.js`): 12 cities streamed from OSM Overpass
  (buildings/roads/rail/water/POI/heights/roofs/colours/signs/lamps/traffic),
  one at a time, previous disposed, fallback skyline labelled. ODbL credit.
- Navigation (`nav-library.js`): minimap, teleport, WASD fly/walk, bookmarks.
- AI knowledge pack: `AI-KNOWLEDGE.md`, `AGENTS.md`, `REBORN-SHOOTING-PLAN.md`.
