# Free BGM + SFX library (commercial, GitHub-safe)

For video shooting. Rule: **only CC0 / public-domain / own original audio goes
into this public repo as raw files.** Anything else is catalogue-only (link +
licence + credit text), downloaded per production, never committed raw.

## A. Included in repo now — original synth, licence-clean (840 KB total)
Generated in-house (own code, no samples), free for commercial/monetised
video, modify/redistribute, no credit required. Files in `assets/audio/`,
manifest `audio-manifest.json`, player `bgm-library.js`.

| File | Use in shooting |
|---|---|
| `bgm-epic-battle-loop.ogg` 16s | fight / boss / public-proof payoff |
| `bgm-emotional-piano-loop.ogg` 16s | betrayal, wake-up, romance, sad |
| `bgm-dungeon-ambient-loop.ogg` 20s | dungeon / cave / night tension |
| `bgm-city-calm-loop.ogg` 16s | city street, academy, daily life |
| `bgm-suspense-loop.ogg` 12s | cliffhanger, danger approaching |
| `bgm-victory-sting.ogg` 3s | win / rank-up / end card |
| `sfx-whoosh.ogg` | camera move, dodge, transition |
| `sfx-sword-slash.ogg` | blade / fan attack |
| `sfx-impact.ogg` / `sfx-punch.ogg` | hit landing (cut on action) |
| `sfx-explosion.ogg` / `sfx-thunder.ogg` | spell blast, storm, boss |
| `sfx-magic-sparkle.ogg` / `sfx-portal.ogg` | system window, summon, heal |
| `sfx-system-ding.ogg` | SYSTEM notification / quest |
| `sfx-ui-click.ogg` | UI / menu in scene |

Mixing for shooting: BGM under narration −18 to −24 dB, duck −6 dB more on
dialogue; SFX on impact frame only; silence 100–200 ms before big hit
(cinema action SOP). Loops are seamless-length; crossfade 0.5 s at loop point
in edit if a click is heard.

## B. External CC0 sources — safe to download + commit raw (verify per file)
- **Kenney audio packs — CC0** (pack page + License.txt in zip; commercial,
  credit optional): Music Jingles (85 stingers), RPG Audio, Impact Sounds
  (130), Interface Sounds (100), UI Audio, Sci-fi Sounds, Digital Audio.
  https://kenney.nl/assets/music-jingles · /rpg-audio · /impact-sounds ·
  /interface-sounds · /ui-audio · /sci-fi-sounds · /digital-audio
- **OpenGameArt CC0 music/SFX** — per-track licence, filter CC0 only.
  Good donghua fits verified CC0 on their pages:
  Boss Battle Music (SubspaceAudio, epic orchestral seamless loop),
  Fantasy Orchestral Theme (Joth), Emotional piano loop (extenz),
  Dark Cavern Ambient (Paul Wortmann, dungeon loop), Battle Theme A
  (cynicmusic). Collections: "CC0 - Cinematic Music", "Good CC0 Music",
  "Audio - Commercial use OK". https://opengameart.org
- **FreePD archive — CC0** (original FreePD.com catalogue, ~1,046 tracks,
  epic/cinematic/ambient/suspense; commercial, no credit). Original site
  closed; archive at https://en.freepd.cn/music — verify track page before
  committing raw; Content ID false claims possible, dispute citing CC0.
- **Freesound — CC0 filter only.** Mixed CC0/CC BY/CC BY-NC per sound;
  CC BY-NC and legacy Sampling+ are NOT commercial-safe. Download needs
  account. https://freesound.org

## C. Catalogue-only — commercial with credit, do NOT commit raw pack
- **Incompetech / Kevin MacLeod — CC BY 4.0.** Monetised video OK with
  credit in description, exact format:
  `<Title> Kevin MacLeod (incompetech.com) / Licensed under Creative
  Commons: By Attribution 4.0 / https://creativecommons.org/licenses/by/4.0/`
  Content ID may claim; credit first, then dispute. Paid licence drops credit.
- **Pixabay music/SFX — Pixabay Content License.** Commercial video OK, no
  credit, BUT standalone redistribution banned → never commit raw files to
  this repo / never music-only upload. Some tracks in Content ID (shield
  icon); keep track URL + licence summary for disputes.
- **YouTube Audio Library** — use inside YouTube only, no redistribution.
- **Bensound / Mixkit / ZapSplat free tiers** — attribution + standalone
  redistribution limits; per-production use only, check current terms.

## Traps (never)
Trending/copyrighted music (channel has 1 active strike), CC BY-NC anything,
Sampling+, game/film rips mislabelled CC0, radio/IPTV streams in recordings,
claiming CC0/CC BY work as own composition, registering others' tracks in
Content ID.

## Adding a track (gate)
1. Licence proof on source page (CC0/PD for raw commit) + author + URL.
2. Add row to `audio-manifest.json` + this file. 3. Normalise loudness,
trim silence, loop-check. 4. Test in a shot, listen as viewer.
No manifest row = do not use.
