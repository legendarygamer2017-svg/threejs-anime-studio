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
