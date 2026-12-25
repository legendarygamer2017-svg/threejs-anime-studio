# Free BGM + SFX library (commercial, GitHub-safe)

For video shooting. Rule: **only CC0 / public-domain / own original audio goes
into this public repo as raw files.** Anything else is catalogue-only (link +
licence + credit text), downloaded per production, never committed raw.

## A. Included in repo now — 396 original synth tracks
134 BGM loops/stings + 262 SFX. Generated in-house
(own code, no samples), free for commercial/monetised video,
modify/redistribute, no credit required. Files in `assets/audio/`,
manifest `audio-manifest.json` (every track: id, category, name, file, loop,
seconds, bpm for BGM, mood, **tags, useCase**, licence, source),
catalogue `audio-catalogue.js`, player `bgm-library.js`.

Naming: `bgm-<category>-<mood>-<variant>-loop.ogg` (variants a main /
b alt-melody / c soft / d intense) and `sfx-<category>-<sound>-01..04.ogg`.
Original core 16 keep their first names (`bgm-epic-battle-loop.ogg` etc).

| Category | Tracks |
|---|---|
| action | 4 |
| battle | 24 |
| combat | 40 |
| comedy | 8 |
| creature | 12 |
| emotion | 24 |
| emotion-sfx | 16 |
| magic | 68 |
| movement | 40 |
| nature | 32 |
| object | 32 |
| original-core | 16 |
| tension | 16 |
| ui | 32 |
| world | 32 |

Use in shooting (player):
```js
import {createBGM,searchAudio,byCategory,pickAudio} from './bgm-library.js';
const audio=createBGM();
searchAudio('boss');        // by tag / use-case / mood
byCategory('battle');       // by category
await audio.playBGM('bgm-battle-epic-battle-a-main');
audio.duck(true);           // under narration
await audio.playSFX('sfx-combat-sword-slash-01');
```
Mixing: BGM under narration −18 to −24 dB, duck −6 dB more on dialogue;
SFX on impact frame only; silence 100–200 ms before big hit (cinema action
SOP). BGM loops are 4 bars; crossfade 0.5 s at loop point in edit if needed.
Honest quality: clean synth loops/SFX for shooting, not orchestra recordings;
external CC0 packs below are the upgrade path for recorded sounds.

### action
- `bgm-action-training-montage-a-main` — training montage effort growth (tags: training, montage, effort, growth, action, main)
- `bgm-action-training-montage-b-alt-melody` — training montage effort growth (tags: training, montage, effort, growth, action, alt-melody)
- `bgm-action-training-montage-c-soft` — training montage effort growth (tags: training, montage, effort, growth, action, soft)
- `bgm-action-training-montage-d-intense` — training montage effort growth (tags: training, montage, effort, growth, action, intense)

### battle
- `bgm-battle-army-march-a-main` — army guild war march banner (tags: army, guild, war, march, banner, battle, main)
- `bgm-battle-army-march-b-alt-melody` — army guild war march banner (tags: army, guild, war, march, banner, battle, alt-melody)
- `bgm-battle-army-march-c-soft` — army guild war march banner (tags: army, guild, war, march, banner, battle, soft)
- `bgm-battle-army-march-d-intense` — army guild war march banner (tags: army, guild, war, march, banner, battle, intense)

### combat
- `sfx-combat-arrow-hit-01` — arrow hit target thunk (tags: arrow, hit, target, thunk, combat)
- `sfx-combat-arrow-hit-02` — arrow hit target thunk (tags: arrow, hit, target, thunk, combat)
- `sfx-combat-arrow-hit-03` — arrow hit target thunk (tags: arrow, hit, target, thunk, combat)
- `sfx-combat-arrow-hit-04` — arrow hit target thunk (tags: arrow, hit, target, thunk, combat)

### comedy
- `bgm-comedy-comedy-light-a-main` — comedy funny awkward daily (tags: comedy, funny, awkward, daily, comedy, main)
- `bgm-comedy-comedy-light-b-alt-melody` — comedy funny awkward daily (tags: comedy, funny, awkward, daily, comedy, alt-melody)
- `bgm-comedy-comedy-light-c-soft` — comedy funny awkward daily (tags: comedy, funny, awkward, daily, comedy, soft)
- `bgm-comedy-comedy-light-d-intense` — comedy funny awkward daily (tags: comedy, funny, awkward, daily, comedy, intense)

### creature
- `sfx-creature-dragon-roar-01` — dragon roar boss monster (tags: dragon, roar, boss, monster, creature)
- `sfx-creature-dragon-roar-02` — dragon roar boss monster (tags: dragon, roar, boss, monster, creature)
- `sfx-creature-dragon-roar-03` — dragon roar boss monster (tags: dragon, roar, boss, monster, creature)
- `sfx-creature-dragon-roar-04` — dragon roar boss monster (tags: dragon, roar, boss, monster, creature)

### emotion
- `bgm-emotion-family-warm-a-main` — family home warm meal reunion (tags: family, home, warm, meal, reunion, emotion, main)
- `bgm-emotion-family-warm-b-alt-melody` — family home warm meal reunion (tags: family, home, warm, meal, reunion, emotion, alt-melody)
- `bgm-emotion-family-warm-c-soft` — family home warm meal reunion (tags: family, home, warm, meal, reunion, emotion, soft)
- `bgm-emotion-family-warm-d-intense` — family home warm meal reunion (tags: family, home, warm, meal, reunion, emotion, intense)

### emotion-sfx
- `sfx-emotion-sfx-crowd-cheer-01` — crowd cheer public proof applause (tags: crowd, cheer, public, proof, applause, emotion-sfx)
- `sfx-emotion-sfx-crowd-cheer-02` — crowd cheer public proof applause (tags: crowd, cheer, public, proof, applause, emotion-sfx)
- `sfx-emotion-sfx-crowd-cheer-03` — crowd cheer public proof applause (tags: crowd, cheer, public, proof, applause, emotion-sfx)
- `sfx-emotion-sfx-crowd-cheer-04` — crowd cheer public proof applause (tags: crowd, cheer, public, proof, applause, emotion-sfx)

### magic
- `bgm-magic-cultivation-a-main` — cultivation meditation breakthrough qi (tags: cultivation, meditation, breakthrough, qi, magic, main)
- `bgm-magic-cultivation-b-alt-melody` — cultivation meditation breakthrough qi (tags: cultivation, meditation, breakthrough, qi, magic, alt-melody)
- `bgm-magic-cultivation-c-soft` — cultivation meditation breakthrough qi (tags: cultivation, meditation, breakthrough, qi, magic, soft)
- `bgm-magic-cultivation-d-intense` — cultivation meditation breakthrough qi (tags: cultivation, meditation, breakthrough, qi, magic, intense)

### movement
- `sfx-movement-cloth-swoosh-01` — cloth coat dress movement (tags: cloth, coat, dress, movement, movement)
- `sfx-movement-cloth-swoosh-02` — cloth coat dress movement (tags: cloth, coat, dress, movement, movement)
- `sfx-movement-cloth-swoosh-03` — cloth coat dress movement (tags: cloth, coat, dress, movement, movement)
- `sfx-movement-cloth-swoosh-04` — cloth coat dress movement (tags: cloth, coat, dress, movement, movement)

### nature
- `sfx-nature-bird-chirp-01` — bird morning forest chirp (tags: bird, morning, forest, chirp, nature)
- `sfx-nature-bird-chirp-02` — bird morning forest chirp (tags: bird, morning, forest, chirp, nature)
- `sfx-nature-bird-chirp-03` — bird morning forest chirp (tags: bird, morning, forest, chirp, nature)
- `sfx-nature-bird-chirp-04` — bird morning forest chirp (tags: bird, morning, forest, chirp, nature)

### object
- `sfx-object-car-engine-01` — car engine modern street (tags: car, engine, modern, street, object)
- `sfx-object-car-engine-02` — car engine modern street (tags: car, engine, modern, street, object)
- `sfx-object-car-engine-03` — car engine modern street (tags: car, engine, modern, street, object)
- `sfx-object-car-engine-04` — car engine modern street (tags: car, engine, modern, street, object)

### original-core
- `city-calm` — city academy daily (tags: city, academy, daily)
- `dungeon-ambient` — dungeon cave night (tags: dungeon, cave, night)
- `emotional-piano` — betrayal wake romance sad (tags: betrayal, wake, romance, sad)
- `epic-battle` — fight boss payoff (tags: fight, boss, payoff)

### tension
- `bgm-tension-betrayal-reveal-a-main` — betrayal reveal truth shock (tags: betrayal, reveal, truth, shock, tension, main)
- `bgm-tension-betrayal-reveal-b-alt-melody` — betrayal reveal truth shock (tags: betrayal, reveal, truth, shock, tension, alt-melody)
- `bgm-tension-betrayal-reveal-c-soft` — betrayal reveal truth shock (tags: betrayal, reveal, truth, shock, tension, soft)
- `bgm-tension-betrayal-reveal-d-intense` — betrayal reveal truth shock (tags: betrayal, reveal, truth, shock, tension, intense)

### ui
- `sfx-ui-alarm-beep-01` — alarm warning beep danger (tags: alarm, warning, beep, danger, ui)
- `sfx-ui-alarm-beep-02` — alarm warning beep danger (tags: alarm, warning, beep, danger, ui)
- `sfx-ui-alarm-beep-03` — alarm warning beep danger (tags: alarm, warning, beep, danger, ui)
- `sfx-ui-alarm-beep-04` — alarm warning beep danger (tags: alarm, warning, beep, danger, ui)

### world
- `bgm-world-academy-a-main` — academy school youth training (tags: academy, school, youth, training, world, main)
- `bgm-world-academy-b-alt-melody` — academy school youth training (tags: academy, school, youth, training, world, alt-melody)
- `bgm-world-academy-c-soft` — academy school youth training (tags: academy, school, youth, training, world, soft)
- `bgm-world-academy-d-intense` — academy school youth training (tags: academy, school, youth, training, world, intense)

## B. External CC0 sources — safe to download + commit raw (verify per file)
- **Kenney audio packs — CC0**: Music Jingles (85 stingers), Impact Sounds
  (130), Interface Sounds (100), RPG Audio, UI Audio, Sci-fi Sounds, Digital
  Audio. https://kenney.nl/assets/music-jingles — direct download returned
  403 from the sandbox on 2026-12-25, so these are catalogue-only until
  fetched through the browser and each pack License.txt is verified.
- **OpenGameArt CC0 music/SFX** — per-track licence, filter CC0 only:
  Boss Battle Music, Fantasy Orchestral Theme, Emotional piano loop,
  Dark Cavern Ambient, Battle Theme A. https://opengameart.org
- **FreePD archive — CC0** (~1,046 tracks): https://en.freepd.cn/music —
  verify track page before committing raw.
- **Freesound — CC0 filter only.** CC BY-NC / Sampling+ are NOT
  commercial-safe. https://freesound.org

## C. Catalogue-only — commercial with credit, do NOT commit raw pack
- **Incompetech / Kevin MacLeod — CC BY 4.0**, credit in description.
- **Pixabay** — commercial video OK, standalone redistribution banned.
- **YouTube Audio Library** — YouTube use only, no redistribution.
- **Bensound / Mixkit / ZapSplat free tiers** — per-production only.

## Traps (never)
Trending/copyrighted music (channel has 1 active strike), CC BY-NC,
Sampling+, game/film rips mislabelled CC0, claiming others' work as own.

## Adding a track (gate)
1. Licence proof (CC0/PD for raw commit) + author + URL.
2. Manifest row with category/tags/useCase + catalogue regenerate.
3. Normalise, trim, loop-check. 4. Test in a shot, listen as viewer.
No manifest row = do not use.
