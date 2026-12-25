# AI Knowledge Pack — Three.js Anime Studio

For any AI agent / Muse picking up this repo. Read this first and
`SOP-QUALITY-CHECKLIST.md` (mandatory quality/consistency gates for every
workflow), then only the module you need. Live site: https://legendarygamer2017-svg.github.io/threejs-anime-studio/
Repo: `legendarygamer2017-svg/threejs-anime-studio`, branch `main`, Pages = main/root.
Owner Steven (Malaysia, MYT). Plain layman reporting. Looks first.

## Hard rules (Steven)
- **No episode shooting/recording/publishing until Steven approves the world/scenes.**
  Screenshot scenes for his review first.
- Push each ready piece separately so he can check and give quick feedback.
- CC0 authored models direct-import (original hair/outfit/body). Do NOT overlay
  code hair/clothes on them — he rejected that as cheap. Old hybrid code = backup only.
- No vibration/camera shake, no constant zoom. Smooth dolly/pan/tracking only.
- Clean bright professional style, PG-13, original content only, no copied IP,
  no real brand logos, no real politicians. Fictional systems (bank/tax/voting/stock/crypto).
- Memory managed: instancing, LOD tiers, capped particles, dispose/evict far
  chunks, texture caps. Never load everything at once.
- Licence-safe only for public repo + commercial video. Verify before adding.
  Traps: Mixamo raw, Quaternius raw (many packs no-redistribution), Sketchfab/
  BOOTH per-model, Open-Meteo free tier (non-commercial), TeleGeography (NC),
  IPTV/radio streams in recorded video, Freesound mixed licences.
- Screenshot gate: render, look at it yourself, fix faults, re-shoot before
  showing Steven. State honest gaps (stylized low-poly, not photoreal).

## Entry point
- `index.html` — whole studio: controllers panel, timeline, record WebM, PNG,
  save/open project JSON, minimap, asset browser, navigation. Imports all
  libraries below. `window.studio` exposes everything for QA/agents;
  `window.ready` true when hero loaded. Useful hooks: `__buildWorld()`,
  `__buildLively()`, `__buildDetail()`, `__buildEnv()`, `__buildCity(key)`,
  `__teleport(zone)`, `__cc0Preview()`, `__applyCast(name)`, `__nav`, `__detail`,
  `__env`, `__city`, `__earth`, `__lively`, `__living`, `__extras`, `__cc0`.

## Modules (small files, read only what you need)
| File | Export | What |
|---|---|---|
| `cc0-library.js` | `CC0_LIBRARY, CC0_CATEGORIES, createCC0` | 600 curated CC0 models (Kenney/KayKit), full catalogue 4,764 streamed, huge open world 520m, `place(entry,parent,x,z,rot,scale,animate)`, view-range LOD |
| `reborn-library.js` | `REBORN_CAST, REBORN_ZONES, createReborn` | Kael/Lilith/Serena/Dorian cast presets, props (black key, system window, sword, crystal, egg, phoenix), zones |
| `water-library.js` | `createWaterWorld, WATER_ZONES` | terrain ring, river, lake+waterfall, pond reflection+koi, fountain, sea, harbour |
| `extras-library.js` | `createExtras, EXTRAS_ZONES` | sky/day-night/seasons, magic bursts, topography+infrastructure, port/shipyard/cruise, showroom, synth audio, mini physics |
| `living-library.js` | `createLiving, LIVING_ZONES` | MRT/LRT/HSR, helicopter, traffic, collision, 40 NPC life sim (home/job/food/money/health/bank/tax/voting/stock/crypto/crime), real-time clock |
| `earth-library.js` | `createEarth, EARTH_CITIES` | true-scale Earth, planet→street zoom, LOD chunk streaming + dispose, day/night terminator, FPS/memory meter |
| `lively-library.js` | `createLively, LIVELY_ZONES` | real KL OSM (815 buildings/2,572 roads, `assets/kl-osm.json`), soundscape, vegetation, Rapier crates, NPC quest, festival, animals, USGS ticker |
| `detail-library.js` | `createDetail, DETAIL_ZONES` | A procedural detail district (facades/signs/vehicles/NPCs) + B CC0 imports + weather/broadcast TV-radio/5G-internet sim + C live data `fetchLive()` |
| `env-library.js` | `createEnv, ENV_ZONES` | rainforest/jungle/desert/snow/mountain/beach/sea, species trees, understory, light shafts/fog/stream, wildlife, sea physics `updateSea()`, tides/moon/sun, lighthouse rotating beams, creatures |
| `city-library.js` | `createCity, CITY_LIST, CITY_ZONE` | 12 real cities streamed from OSM Overpass, one at a time + dispose, fallback skyline |
| `nav-library.js` | `createNav, NAV_ZONES` | minimap, teleport zones, WASD fly/walk, drag look, wheel zoom, bookmarks (localStorage) |
| `heroine-body.js` | `createIntegratedHeroine` | backup integrated/hybrid body (not default) |
| `character-generator.js` | `PRESETS, applyCharacterParams` | parametric body sliders/presets |
| `buildings-library.js` | `BUILDINGS, buildBuilding` | 14 parametric building types + interiors |
| `collision-library.js` | `bodyCapsules, collidePoint` | cloth/prop collision, no punch-through |
| `damage-system.js` | `createDamageState, applyDamage` | PG-13 damage/recovery |
| `summon-library.js` | `SUMMONS, buildPortal` | shadow summons |
| `bgm-library.js` | `BGM_TRACKS, createBGM` | 396 original BGM/SFX in `assets/audio/` (134 BGM + 262 SFX, category/tags/useCase in `audio-manifest.json`/`audio-catalogue.js`), searchAudio/byCategory, duck under narration; external CC0 catalogue in `BGM-LIBRARY.md` |
| `camera-library.js` / `movement-library.js` | shot/movement presets | camera paths, poses |
| `scene.js`, `scene-char.js`, `scene-env.js` | older scene code | backup/reference |

## Assets
- `assets/*.vrm` — 11 VRoid CC0 models (Victoria Rubin default, Shibu/Shino/
  Vivi/Vita/Hair Sample/Base Female+Male/Sakurada Fumiriya). CC0 inside each
  file. AvatarSample A/B/C are NOT CC0 — do not add to CC0 list.
- `assets/earth-*.jpg/png` — NASA Blue Marble, public domain.
- `assets/kl-osm.json` — © OpenStreetMap contributors, ODbL. Credit required.
- `assets/audio/*.ogg` — 396 original synth BGM/SFX, commercial, no credit.
  External audio: CC0 only for raw commit; Pixabay/YouTube Audio Library/
  CC BY packs are catalogue-only (standalone redistribution limits).
- `assets/ref-*.jpg` — cropped reference textures (fan/coat/bodice).
- CC0 GLBs stream on demand from public mirror (CORS *), jsDelivr fallback.
  Nothing loads until used. See `CC0-LIBRARY.md` + `CC0-MODELS.md`.

## Live data (C, selective, NO token/account)
- OSM Overpass (buildings/roads/rail/water/POI/tags) — ODbL, credit
  "© OpenStreetMap contributors". One city at a time, dispose previous.
- GDELT headlines — free commercial with citation. Fictional channel graphics.
- MET Norway weather — CC BY 4.0, credit "Data from MET Norway", no key.
  Browser cannot set User-Agent; fallback simulated on failure.
- USGS earthquakes — public domain.
- Every fetch: timeout + labelled simulated/fallback. Never fake live.
- Token-required sources (OpenCelliD etc.) only if Steven approves account/token.

## Workflows
1. **Build piece**: edit small module → `node --check` → headless Chromium QA
   screenshot gate (serve `github-pages/`, route Three.js CDN to local
   `node_modules/three`, abort other external) → look at screenshots, fix,
   re-shoot → bundle zip of changed files only → push → verify Pages live →
   show Steven screenshot + link, plain language, honest gaps.
2. **Push**: upload changed files to repo root (keep `assets/`), commit,
   wait Pages deployment, open live site, verify new section renders (not
   black/text). Report commit + what to tap.
3. **QA**: check controls exist, `window.ready`, stats objects, no page errors
   (ignore errors after `page.setContent` replaces DOM — old animate loop).
   Sandbox has no internet: CC0/live fetches fail there — stub `cc0.place`,
   expect labelled fallbacks; verify real loads on Pages after push.
4. **Recording** (only after Steven approves): timeline scrub, camera shots,
   Record WebM / PNG in panel, render range + frame cache. Landscape master
   first, vertical cut after. AI disclosure on upload, original ambient only.
5. **Reborn shooting**: see `REBORN-SHOOTING-PLAN.md`. Pilot Ep1 only,
   Steven approves look/camera before batch. No publishing without his word.

## Coordinates / zones
Hero/dungeon near origin. Open world 520m. Real KL at origin (lively).
Detail district z≈86. Environments z≈205 (forest x-78 … sea x108).
Real city z≈-165. Earth is separate globe mode. Teleport via nav zones /
minimap tap / `__teleport(key)`.

## Known honest gaps
Stylized low-poly/procedural, not photoreal/donghua-reference. City chunks
procedural except OSM extracts. Transit/weather simulated where licence
blocks live. NPC crowd simple; hero/cast authored CC0. Physics mini-engine
+ Rapier crates. No true ray tracing/DLSS/DOF in WebGL.
