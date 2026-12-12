# Chu Tước Hoả Thần — phoenix "sweep & burn" ultimate (phase 1)

Owner decisions 12/12/2026: approach B (code-flown phoenix via opt-in `area.sweep`, Chu Tước only), burn 8% ATK/turn × 2 turns (existing `burn` status), old `vfx-ultimate` removed, branch from origin/main, draft PR only.

- M0: Chu Tước is already on origin/main (hero.json, assets, `src/domain/hero/chu-tuoc-hoa-than.mjs`, tests).
- M1 assets (`assets/vfx/chu-tuoc-hoa-than/`, builder `scripts/hero/build-chu-tuoc-phoenix-vfx.py`):
  - `vfx-phoenix-fly` 3×560×347 (1680×347) 124 KB. Our own AI-generated art in the owner's style (v3-side up/key/down)
  - `vfx-phoenix-trail` 8 frames, 1920×240, 40 KB, additive
  - `vfx-phoenix-burn` 12 frames, 1200×560, 78 KB, additive loop
  - `vfx-phoenix-impact` 3 frames, 600×200, 11 KB, additive cream flash
  - The border-alpha check (≤8/255 in the outer 4 px) runs for every frame at build time. `vfx-ultimate-a880208a.webp` is removed, and provenance.json is updated.
- M2 runtime: `authoredSweepPlan` plus a guarded `area.sweep` draw/hit branch in `src/runtime/authored-hero.js`, re-folded into source `battle.html` with `scripts/hero/resync-authored-runtime.mjs` (only the Chu Tước descriptor changed). Each target is hit when the bird passes its x. Shake is limited to 2 px. Hit tint, a cream flash and the burn loop on the body run until vfxEnd. Burn is added to the registry, the domain kit and the folded S+ runtime head (`src/ui/folded/splus-runtime-v1-head.html`). The Vietnamese description is updated.
- Timing: release 2480 / hit marker 2880 / vfxEnd = recovery 4032 (within the 18-frame clip of 4032 ms, so hero-doctor passes). The flight is 1070 ms (v3 beats 128–159), and the per-target hits are computed from the flight.
- M3: new tests `tests/authored-area-sweep.test.mjs` (5) and `tests/chu-tuoc-hoa-than.test.mjs` (+2). Hero-doctor passes. Full npm test compared with `C:/lt/qa-baseline/tests.log`: the only "new" fail is dinh-loi-golden-runtime:53, which also fails on untouched origin/main (verified), so it is pre-existing.
- M4 proof: `docs/qa/chu-tuoc-phoenix/ult-sweep.png`, `ult-after-burn.png`, `ult-sweep.mp4` (screencast of the real dist battle, no audio) and `report.json` (sweep-hit markers per target, burn status on enemies). Recorder: `record.mjs`.

Left for phase 2: owner visual review; a summon/hover beat before the sweep (the bird currently enters from behind the caster at release); fading the bird alpha over allies (demo fix #2); masking the burn to the enemy silhouette (fix #3); a dedicated burn SFX cue; QA with 1/3/5 enemies and narrow/iPhone screens; an audio-muxed video; balance review.

STATUS: phase 1 complete (M0–M4), draft PR opened, awaiting owner review.
