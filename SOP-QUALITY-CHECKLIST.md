# SOP — Quality, Consistency and QA Gates

Owner: Steven. Applies to every workflow: YouTube channel, Three.js studio,
video production, GitHub/Pages, research, reporting. Read with
`AI-KNOWLEDGE.md`. This SOP exists because faults Steven spotted (backwards
walking, wrong knee, floating hair, overexposure, fake structures, missing
controllers, black page) should have been caught by us first.

**Core rule: never show, push, publish or call something done until its gate
below passes on evidence we looked at ourselves. If a gate fails, fix and
re-check. Do not explain a known fault away.**

## 1. Reasoning discipline (every task, before touching anything)

- [ ] Restate the task in one plain line: what Steven wants, what "good"
      looks like, what is NOT authorised (publish / push / spend / delete).
- [ ] Find the reference/standard first: Steven's sample, approved image,
      previous approved episode, character bible, live page. No reference =
      say so, do not invent a standard.
- [ ] List likely failure modes before building (facing? scale? licence?
      schedule clash? memory? duplicate?). Check the cheap fatal ones first.
- [ ] Check current state by direct evidence (read file / live page / Studio),
      never from memory of an earlier session. IDs, dates, times, counts are
      copied exactly from source, never typed from memory.
- [ ] Smallest useful piece first, gate it, then expand. Hero scenes first;
      background/world breadth second. Detail where the camera looks.
- [ ] One change, one check. After any edit, grep/verify the change landed.
- [ ] Ripple sweep: sibling paths, shared helpers, save/load, sync, guide,
      tests, schedule, manifest. State swept vs deliberately left alone.
- [ ] If stuck or quality ceiling hit, say so plainly with what was tried and
      the honest ceiling. Never claim 80/90/100% likeness — Steven's eye is
      the verdict.

## 2. Universal gate (nothing leaves without this)

- [ ] Output viewed as a viewer/user, not as code: screenshot, video frames,
      live page, or Studio screen actually looked at.
- [ ] Compared side-by-side with the reference/approved version.
- [ ] No placeholder, NaN, black screen, missing controller, clipped text,
      floating part, or broken link visible.
- [ ] Honest gaps written in the report (what is still stylized/weak/missing).
- [ ] Rollback/backup exists before replacing anything approved.
- [ ] Report in layman human style: what changed, what to look at, link/file.
      No robotic "Before:/Progress:" labels. No routine views/subscribers.

## 3. Character gate (Three.js / any character work)

Facing, scale, joints — check by render test, never guess signs:

- [ ] Facing test: render front/side/back; character faces camera/eyeline
      target; walking direction matches facing (no backwards walking).
- [ ] Scale: heights measured in metres vs cast and props (door, chair, bed,
      key, crystal, system window). Cast heights consistent (~1.7m adults).
- [ ] Ground contact: feet on floor in every pose; kneel/sit/lie contact
      points correct; head actually on pillow when lying.
- [ ] Joints: knee bends heel-back only, elbow/wrist/shoulder/neck/ankle
      within human limits, checked in side view. No hyperextension.
- [ ] Poses natural: standing (weight shift, arms relaxed), walking (stride,
      arm swing opposite legs, no foot slide), kneeling, waking
      (lie → sit on bed edge → stand), sitting (thigh forward, shin down).
- [ ] Living motion: slow breathing, head turns, gaze shifts, weight shift.
      Never a frozen "stop graphic". Blink cycle on.
- [ ] Face: expression per shot (sorrow/angry/shock/smile/fear), brows, eyes
      clear — nothing hanging into eyes (hair streaks, accessories).
      Handsome/cute per brief; male and female distinct models, not re-tints.
- [ ] Skin: warm human tone, not washed white, not too dark; texture/sheen
      reads as skin under scene light. Check close-up frame.
- [ ] Hair: authored/original hair kept on CC0 models; volume, hairline,
      no floating strands/clumps, no tube look, male hairstyle styled
      (e.g. Kael black messy + white streak, clear of face).
- [ ] Body/cloth: fitted, follows curvature + gravity, no floating, no
      punch-through in any pose (capsule clearance > 0), bust/waist/hips/
      belly/legs proportions vs reference, shoes attached to feet.
- [ ] Interaction seamless: hands touch props, characters look at each
      other, spacing believable, no interpenetration.

## 4. Environment / structure gate

- [ ] Not empty: foreground/midground/background layers, props with purpose,
      ground detail, distant skyline/terrain. Hero zone detailed first.
- [ ] Structures not fake: real proportions, wall thickness, windows with
      frames/glass, doors, roof, signs, awnings, AC, balconies, materials
      with texture (brick/stone/wood/metal), bevels/edges, contact shadow.
- [ ] Materials varied and consistent: no flat single-colour boxes in hero
      view; wet/dry, roughness, reflection where believable.
- [ ] Nature: species-varied trees, understory, grass, rocks, water edge;
      no identical clones in a row; no blobby canopy in close-up.
- [ ] Scale props vs people: lamps, benches, cars, doors, stairs believable.

## 5. Lighting / exposure / camera gate

- [ ] Lighting present and directional: key + fill + rim, shadows on ground
      and contact areas, ambient occlusion feel, reflections on wet/glass/
      metal. Flat lighting = fail.
- [ ] No overexposure: measure frames (target mean ~70–115/255, p99 ≤ ~225,
      clipped pixels ~0%). Sky/windows/glow must not blow out faces.
- [ ] Cinematic grade: teal/amber or scene-appropriate, bloom restrained,
      vignette/depth blur subtle, faces readable in every shot.
- [ ] Camera: eye-level hero framing, faces front/close for payoff, smooth
      dolly/pan/tracking/arc only. No shake/vibration, no constant zoom.
- [ ] Shot list: payoff frame 1, visual change ~every 2s, cliffhanger ~80%,
      end card 2s, binary question. Landscape master, vertical cut after.

## 6. Animation / production gate

- [ ] Timeline scrubbed start/middle/end; transitions seamless, no pops,
      no flicker (static-frame diff checked), no identity/outfit drift.
- [ ] Captions burned + SRT, readable, not clipped; narration present or
      gap stated; original ambient/music only (no copyrighted/trending).
- [ ] Render settings stated (resolution/fps/upscale). Motion smooth at
      final fps; re-record from timeline JSON, not manual redo.
- [ ] Nothing published/recorded as episode until Steven approves pilot
      look/camera. Pilot first, batch only after his word.

## 7. Performance / memory gate

- [ ] Instancing for repeats, LOD/view-range culling, capped particles,
      dispose/evict far chunks, texture caps (≤2048 desktop, ≤1024 mobile).
- [ ] FPS/draw calls/triangles/geometries/textures/heap read from meter and
      reported when relevant. One heavy zone/city at a time.
- [ ] Mobile check: panel bottom sheet, 40px+ targets, no overflow,
      controls recoverable after close/scroll.

## 8. Licence / free-stuff gate

- [ ] Every asset/tool/data source verified: commercial use + public-repo
      raw redistribution allowed, credit line recorded in manifest.
- [ ] Traps rejected: Mixamo raw, Quaternius raw no-redistribution packs,
      Sketchfab/BOOTH per-model, non-commercial tiers, IPTV/radio streams,
      mixed-licence collections without per-item proof, copied IP/names.
- [ ] Live data: no token/account source without Steven's approval;
      timeout + labelled simulated fallback; never fake "live".
- [ ] Original content only, PG-13, AI disclosure on uploads, no real
      politicians/brands. Copyright strike history = zero risk tolerance.

## 9. Channel workflow gate (YouTube)

Before acting:
- [ ] Exact video ID/title/schedule read from Studio/manifest, not memory.
      Duplicate check. Protected winners never retitled.
- [ ] Cadence/slot checked against current plan; no slot clashes, no
      duplicate pin jobs; unlisted series never pinned.

Upload/schedule:
- [ ] Title formula (humiliation + reversal + payoff + episode), description
      first line repeats keywords, tags, playlist order, thumbnail/frame 1.
- [ ] Not made for kids, paid promotion No, AI disclosure Yes.
- [ ] Schedule date/time MYT verified after save ("Changes saved" seen).

After release:
- [ ] Public + no notices verified; binary-question pinned comment with
      subscribe ask + correct next-episode date/time; previous episode
      related link set and verified after reload.
- [ ] Zero-view videos: never delete/reupload/retitle; monitor, feedback
      only with Steven told first.
- [ ] Translations/localisations verified Published per video; progress log
      updated; remaining count stated.
- [ ] Judge by median/engaged/stayed-to-watch/subscribers per 1,000, not one
      outlier. Stop rules honoured (flat series = no Season 2).

## 10. GitHub / Pages gate

- [ ] Backup before replacing approved code. Small modular files; read only
      the module needed (token diet).
- [ ] `node --check` every changed JS; headless QA screenshot gate locally.
- [ ] Push each ready piece separately; changed files only, root vs `assets/`
      correct; commit message names the piece.
- [ ] Pages deployment success seen; live site opened and verified: 3D
      renders (not black/text), controllers present and respond, new
      section works, remote assets actually load live (sandbox offline
      fallbacks do not prove live loads).
- [ ] Report commit + live link + what Steven should tap/check.

## 11. Reporting / decision gate

- [ ] Tell Steven before a material action and after finishing, layman style.
- [ ] No routine views/subscriber numbers unless he asks.
- [ ] Decision needed = decision page/options with samples, not a text dump
      (333 proposal, 444 pointed board when asked).
- [ ] Claims matched to evidence: "verified live" only if opened live;
      "fixed" only if re-rendered/re-checked; ceilings stated honestly.
- [ ] Mistake owned immediately and plainly, with correction, not softened.

## 12. Regression list — faults that must never repeat

Backwards walking · wrong knee sign · wake pose in mid-room · head off
pillow · hair in eyes · skin washed white · no facial expression · same
model re-tinted as two characters · oversized props · floating hair/cloth/
shoes · cloth punch-through · frozen standing pose · empty fake environment ·
flat fake structures · no lighting/shadows · overexposed screenshots ·
black Pages page · missing controllers · NaN sliders · clipped SYSTEM text ·
duplicate pin jobs · retitling winners · deleting zero-view videos ·
claiming sample-level likeness for stylized CC0.

## 13. Gate record (fill for every deliverable)

```
Task / piece:
Reference used:
Checks run (screenshots/frames/live/Studio):
Measurements (exposure, heights, clearances, FPS/memory, counts):
Faults found by us and fixed:
Honest gaps remaining:
Backup/rollback:
Pushed/published (commit/link) or held for Steven:
```

No gate record = not done.
