# AGENTS.md — instructions for AI agents in this repo

Read `AI-KNOWLEDGE.md` and `SOP-QUALITY-CHECKLIST.md` first. The SOP gates
(reasoning discipline, character/environment/lighting/camera, channel,
GitHub/Pages, reporting, regression list, gate record) are mandatory:
nothing is shown, pushed or published until its gate passes on evidence
looked at directly. Then only the module you need (`INDEX.md`).

- Owner Steven approves before any episode shooting/recording/publishing.
  Screenshot scenes for review first. Push each ready piece separately.
- Looks first. CC0 authored models direct-import, original hair/outfit/body.
  No code overlays on them. Old hybrid = backup only.
- No camera shake/vibration, no constant zoom. Clean bright PG-13 original.
- Licence-safe only (commercial + public repo). Verify each asset/data source.
  Credit OSM (ODbL), GDELT, MET Norway (CC BY 4.0) where used. No token/
  account sources without Steven's approval.
- Memory: instancing, LOD, capped particles, dispose/evict, texture caps.
- Small modular files. Ripple sweep: check sibling paths, save/load, guide,
  tests when changing shared code. Verify edit landed (grep marker).
- Screenshot gate before showing Steven: render, look, fix, re-shoot.
  Honest gaps, plain layman language, no robotic progress labels.
- Push: changed files to root (keep `assets/`), verify GitHub Pages live
  renders 3D + controls, report commit + link + what to tap.
- QA: `node --check` modules; headless Chromium with local Three.js route;
  sandbox offline = labelled fallbacks expected, verify live on Pages.
