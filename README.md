# Three.js Anime Studio (GitHub Pages)

AI agents: read `AI-KNOWLEDGE.md` and `SOP-QUALITY-CHECKLIST.md` first. Live: https://legendarygamer2017-svg.github.io/threejs-anime-studio/
World + detail district + environments + real OSM cities + navigation + Earth.
No episode shooting/recording until Steven approves scenes.

Authored donghua character in Three.js with full controllers. Upload these files
to the repo root (Pages = main / root), keeping the `assets/` folder:

- `index.html` — studio page (controllers, timeline, record, save/open)
- `character-generator.js` — parametric presets/sliders library
- `collision-library.js` — capsule SDF cloth/prop collision library
- `damage-system.js` — PG-13 component damage + recovery library
- `assets/donghua-hero.vrm` — authored character (8.1 MB)

## Character
- Base: VRoid Project AvatarSample_B VRM. Embedded license: everyone /
  commercial / redistribution / modification allowed, credit unnecessary.
- Repainted for the donghua reference look (`../bake-donghua-vrm.py`):
  glossy black-violet hair, black embroidered outfit, porcelain skin,
  vivid iris/lash/brow/mouth, thumbnail stripped, 15 MB -> 8.1 MB.
- Unlit VRM materials converted to lit physical materials: sheen hair/cloth,
  clearcoat skin, PMREM image-based lighting, teal fog + amber rim + violet
  magic light, ACES grade, bloom, vignette. No true ray tracing in WebGL.
- Overlay garments: embroidered bodice + long coat skirt, mandarin collar,
  gold frog buttons, sash, verlet cloak, earrings, hair ornament.
- Weapons: crystal staff, sword, spear, bow, wand, floating blades.

## Controllers
Camera shots + free orbit, pose/movement, expression (authored morphs + blink),
hairstyle add-ons (braid/ponytail/twin tails/bun, verlet + collision), hair
colour, outfit, weapon, scene (teal dungeon default, village, forest, castle,
beach, sunset, night), weather, 30s timeline scrub, record WebM, PNG frame,
save/open project JSON.

## Parametric generator
Presets: heroine, hero, young mage, elder sage/queen, muscular knight, slender
elf, dwarf smith, giant boss, young disciple. Sex/build select + sliders:
height, muscle, shoulders, hips, face width, chest, age (stoop + grey hair).
Proportions only — the authored face/hair mesh itself does not change.

## Collision (no punch-through)
Body capsules (SDF) from live bones every frame. Cloak particles, every
overskirt vertex and hair-rope beads are pushed outside capsules; weapon
geometry is sampled and pushed out until it clears the body; floating blades
keep clearance from body and scene obstacles. QA sweep covers all poses,
weapons and damaged states (`../qa-donghua-studio.mjs`).

## Damage & recovery (PG-13, no gore)
Per-part severity (arms, legs, torso, head): sling droop, limp, guard lean,
dizzy stars, bandages, slower walk. Heal part / heal all with sparkle recovery.
Injured limbs get fatter collision capsules (bandage bulk).

## Anti-flicker
MSAA composer, anisotropy + mipmaps, alphaToCoverage cards, polygon offsets,
texel-snapped shadow camera, soft round particles, smooth pose blending.
