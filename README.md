# Anime Effects Pilot — Three.js 3D Rig & Scene Library

Reusable programmatic 3D animation toolkit for original anime-style episodes.
No copyrighted characters/assets; all geometry and textures are generated in code.

## Structure
- `scene.js` — 30s prototype episode (walk -> cast -> sunset walk), gait IK, cloth/braid physics, post-processing
- `rig-library.js` — anthropometric bone ratios, pose library (idle/walk/run/cast/fight/kneel/sit/wave/bow/point), facial expressions + auto-blink
- `character-library.js` — parametric hairstyles, eyes, muscle, skin tones, clothing, weapons, shoes, accessories, character presets
- `scene-library.js` — modular forest/village/castle/house/props (lantern, barrel, crate, fence, signpost, bridge)
- `render.mjs` — headless Chromium frame renderer (playwright-core + swiftshader)
- `index.html` — import map entry

## Skeleton convention
Character faces +X, up +Y, left +Z. Limb joints point -Y at rest.
rotation.z positive = limb forward; knee/elbow flexion negative (correct joint direction).
Bone lengths are anthropometric fractions of height H (see BONE_RATIOS).
Gait: stance foot planted with zero slip (step length = speed x stance time),
swing foot parabolic lift, 2-bone IK hip-knee-ankle, COM bob, pelvis/torso counter-rotation.

## Render
```
npm install
node render.mjs            # full 30s, 24fps, frames/
node render.mjs 0-2        # seconds range
node render.mjs 2,15,25    # single times
ffmpeg -framerate 24 -i frames/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 19 prototype.mp4
```

## Quality notes / limits
Detailed stylized 3D: subdivided smooth geometry, procedural canvas PBR textures
(grass/bark/leaf/path/cloth), instanced grass, sky shader + clouds, fog, shadows,
MSAA + bloom + vignette/grade post-processing. True photoreal/anime-film quality
needs sculpted meshes, painted textures and a GPU renderer (Blender/Unreal);
this library is the scalable programmatic base those assets can plug into.
- `asset-library.js` — trees/flowers/glass/rock/soil/sand, brick/stone walls, houses/castle,
  bird/bear/cow/cat/dog/dragon/goblin/monster, sword/axe/spear/shield (parametric)
- `world-library.js` — wizard/knight/dwarf/swordsman/elf/wolfman/priest, car/cart/boat,
  pond/sea/river/beach/underground/sky/ground, coconut/sakura/oak/bamboo/willow/dead trees,
  18 professions with outfits+tools (farmer..guard), tool builders
- `effects-library.js` — wind field, rain, puddle ripples, explosion (flash/shockwave/debris
  gravity+ground collision), heat/melt glow, material-interaction table
  (rain+ground, fire+wood, heat+ice, blade+cloth tearing, water+fire steam...)
