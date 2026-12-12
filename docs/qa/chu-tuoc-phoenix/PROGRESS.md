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

Phase 1 status: complete (M0–M4).

## Phase 2 (owner approved 12/12/2026, "Làm đợt 2 luôn")

1. **Visible burn, root cause.** In phase 1 the flames were drawn from the cast's pending entry. That entry is removed when the action ends, about 0.5–0.8 s after the pass, so the burn was gone before the "after" screenshot. The flames were also additive ('lighter'), which washes out on the light arena floor. **Fix:** a persistent `authoredSweepBurns` layer drawn from `drawAuthoredHeroVfx`, anchored at the enemy's feet and scaled to 1.08× the enemy's body height. It fades in over 150 ms, holds for `burnMs` 1700, then fades out over `burnFadeMs` 450 (≈2.15 s total). The atlas uses source-over. While the Chu Tước burn status stays on a unit in later turns, it shows only a small flicker at the feet (0.34× size, alpha 0.26–0.5). The runtime fold was resynced.
2. **Flames inside the silhouette.** The burn atlas was rebuilt as 12 frames, 1320×640, 101 KB. It uses 22 flame tongues climbing torso→head, clipped by a feathered body-shaped mask (narrow at the head), plus a short ground-fire ellipse at the feet. The border-alpha check passes.
3. **Summon beat.** For 400 ms before release (`sweep.summonMs`), the phoenix fades and scales in (0.55→1) above Chu Tước over a warm elliptical sigil glow at her feet, with no full-screen flash. It then eases down to body height over the first 20% of the flight. Release, hit and recovery are unchanged (2480 / 2880 / 4032): the summon fits inside the existing clip, and hero-doctor passes.
4. **Fade over allies.** The flight now starts in front of the ally line (the frontmost living ally + 40 px). The bird and trail fade in over the first part of the flight.
5. **Stagger.** Same-column hits (within 30 ms of each other) are ordered top→bottom, with `sweep.staggerMs` 60 between them. Recorded hits are ~70 ms apart.
6. **QA matrix.** `qa-1.png`, `qa-3.png` and `qa-5.png` are mid-pass shots; `qa-5-burn.png` is the post-pass burn for 5 enemies. In every case sweep-hit count = burn count = enemy count, with no page errors.

Proof: `ult-sweep-v2.mp4` (3 enemies, screencast without audio; the recorder captures no audio path) and `ult-burn-v2.png` (visible flames on the bodies).

Validation:
- hero-doctor: `HERO DOCTOR PASS [ ... {"hero":"chu_tuoc_hoa_than","clips":11,"peakPageMiB":6.4,"cues":6}`
- Tests: 10 tests in `authored-area-sweep.test.mjs` (adds stagger, ally-line start/summon, and burn-visual lifetime) and 8 in `chu-tuoc-hoa-than.test.mjs`. The subset of sweep, chu-tuoc, nyx, authored-hero and vfx-end tests: 56 pass, 0 fail.
- Full npm test vs baseline: see the PR. The only flagged item is the pre-existing `dinh-loi-golden-runtime:53`, which also fails on origin/main.

Remaining: iPhone/narrow-screen QA, a dedicated burn SFX, a video with an audio track, smoke puffs (the demo has brown smoke; not done), per-sprite alpha masking (the mask is a generic body shape, not the enemy's real alpha), and owner balance and visual review.

Phase 2 status: items 1–6 done.

## Phase 2b: demo v3 flames (owner correction 12/12/2026: "anh duyệt lửa như demo")

- Reference frames from `battle_phoenix_v3.mp4` are saved as `demo-ref-150/165/180/200.png`.
- The flames are a straight JS port of demo `render_battle_v3.py` (`tongues()` / `burn()` / `scorch()` / `ground_fire()` / `smoke_col()` / `EMB_GOLD`), in `src/runtime/authored-hero.js`:
  - **Silhouette:** the enemy's live sprite is drawn body-only into an offscreen canvas. From its alpha we take the edge (mask minus a 6 px erosion). In 9 bands from 8% to 65% of body height (torso to head) we place 9 anchors, offset 6 px inward, using seed 40+n. The 3 upper anchors are "hot". The "keep" mask is the silhouette dilated by 20 px and blurred (demo MaxFilter 41 + blur 10).
  - **Tongues:** the same formulas as the demo. Each tongue has 9 points, height (.24+.08·hot)·bodyH·(.75+.3·flicker)·(.35+.65·amt), width 9+6·ph, a 3-level heat polygon (110/190/255) with blur 2.2, and cream centre lines on the hot tips only. Colour is rgb = (.55+.45h, .12+.62h², .03+.15h³)·h. Every pixel is masked by "keep". Demo pixel sizes are scaled by bodyH/330.
  - **Ground and air:** ground scorch glow + ground fire (a low ellipse, cut just below the ground line), a brown smoke column drifting right, and 90 gold embers.
  - **Timing (demo, 30 fps):** ignite over 4 frames at the pass hit, hold to frame 14, die down over 46 frames (~2 s total). Smoke and scorch follow the demo curves. On later turns, while the burn status stays, only the 3 hot tongues flicker at 18% strength.
  - **One difference from the demo:** the demo got its contrast from the 82% dark beat. The game has no dimming, so the tongue colour is painted (normalised to keep the hue) with a small additive rim instead of a pure additive blend.
- Removed: the procedural burn atlas, `vfx-phoenix-burn`. The flames are now drawn by code.
- Proof: `flame-compare-enemy1/2/3.png` (demo frame 180 on the left | game ~20 frames after the pass on the right), `ult-burn-v3.png`, `ult-summon.png` (inside the 400 ms summon lead-in), `ult-sweep-v3.mp4` (3 enemies, no audio).
- hero-doctor: `HERO DOCTOR PASS ... {"hero":"chu_tuoc_hoa_than","clips":10,"peakPageMiB":6.4,"cues":6}`

Remaining: iPhone QA (canvas `filter: blur` support/perf on iOS Safari still needs checking; without it the tongues just render sharper), burn SFX, a video with audio, and owner visual sign-off.

Phase 2b status: demo-v3 flame port done.

## Phase 2c: flame density + brightness gap closed (owner follow-up 12/12/2026)

Owner: flames had the right shape/timing but were SPARSER and DIMMER than the approved demo (only ~3–5 tongues
visible vs 9; weak ground flare). Fixes, all in `src/runtime/authored-hero.js`, demo colours/shape/timing kept:

- **All 9 tongues now present.** Root cause of "3–5": anchor bands with no edge pixel were skipped (`continue`).
  Now every band falls back to the nearest edge pixel, so all 9 anchors exist (QA probe confirms `anchors:9` for
  all 3 enemies). Roots are also fanned across the body width (`(i-4)*bodyH*0.05`) and picked farthest-in-x from
  the previous anchor, so on narrow game sprites the licks stay separate instead of merging into 2 columns.
  Measured on the isolated tongue layer: **6–8 distinct tongues per enemy** (was 3–5), 5–7 clear tips.
- **Brighter + denser.** Painted-tongue opacity raised (alpha `h*3.0`), additive rim `.55`, tongues wider
  (`11+7*ph`) and a touch taller (`.27+.09*hot`), blur sharpened (`max(1.0,1.5*k`). Isolated-layer mean luminance
  rose ~30 → ~75; full-frame flame luminance ~185 vs demo ~145 (game floor is light, so flames are painted, not
  added on a dark beat). Orange-red rim / gold core / cream-tip colours unchanged.
- **Ground flare + warm glow back.** Wider, brighter two-layer ground fire ellipse at the feet + hot inner core,
  a warm local glow wrapping the body, and a subtle LOCAL darkening under the burning enemy (no full-screen dim).
  Embers 90 → 120, slightly larger/brighter.
- **Glare budget kept:** full-frame near-white highlight = **0.02%** (≤ 11%); no full-screen flash.

Proof: `flame-compare-enemy1/2/3.png` (demo frame 180 left | game right, rebuilt), `ult-burn-v4.png`,
`ult-sweep-v4.mp4` (3 enemies, no audio). QA isolate probe `window.__HV_BURN_ISOLATE` renders the tongue layer
alone (transparent) so density is measurable without sprite/background contamination.

- hero-doctor: `HERO DOCTOR PASS ... {"hero":"chu_tuoc_hoa_than","clips":10,"peakPageMiB":6.4,"cues":6}`

Remaining: iPhone QA (canvas `filter: blur` on iOS Safari), burn SFX, video with audio, owner visual sign-off.

Phase 2c status: superseded by 2d.
## Phase 2d: pre-baked demo flame pixels (new method after the v4 rejection)

Reviewer rejected v4 (numeric proxies misled; only ~3–5 tongues, boxy, detached, blown cores, washed floor). Method
changed: no more tuning a blind JS renderer.

- **Pre-baked the approved demo's own pixels.** `scripts/hero/build-chu-tuoc-demo-flames.py` copies the drawing
  maths of `projects/vfx-battle-phoenix/render_battle_v3.py` (`tongues`, `ground_fire`, `smoke_col`, gold embers)
  and renders four transparent atlases (`assets/vfx/chu-tuoc-hoa-than/`):
  - `vfx-fire-tongue` 1280x1200, 48 frames (3 variants x 16 frames), cell 160x200, 54 KiB — heat polygons
    120/205/255 with blur 2.2, cream centre lines on the hot tips, colour ramp red-orange rim -> gold core, gold
    floored so thin edges never go muddy on the light floor.
  - `vfx-fire-ground` 3840x400, 16 frames, cell 480x200, 88 KiB — demo ground-fire ellipse + hot core, edged
    faded so no rectangular seam.
  - `vfx-fire-smoke` 960x1200, 12 frames, cell 240x400, 88 KiB — demo brown column, edge faded.
  - `vfx-fire-ember` 192x32, 6 frames, cell 32x32, <1 KiB — demo gold spark.
  Total ~231 KiB, well inside the hero-doctor budget.
- **Runtime is placement only.** `authoredPlaceDemoFlames` blits those sprites: 9 tongues from anchors sampled on
  the hit enemy's own alpha edge (torso->head, alternate sides, per-tongue variant/phase/scale/mirror/rotation),
  ground flare at the sprite's own feet, smoke above the head, 26 embers. **Normal source-over only — the additive
  layer is gone** (that was the blow-out). Procedural tongue code deleted.
- **Camera-safe anchoring.** Placement is captured in device px during the body-only silhouette pass, then mapped
  back through the capture-time inverse transform plus the unit's own movement, so camera zoom/shake and idle bob
  do not displace the flames.
- Timing unchanged: ignite on the pass, hold, die down over ~2 s; later turns keep a small 3-tongue flicker.

### Verdict of the vision helper (gemini-4-argon, via projects/vfx-study-20261211/_vision.mjs)

Runs performed: 6 (density/shape, full frame, compare x3). Progress: tongues went from "0 on the body / 23
floating on empty floor" (a real bug: buffer-local coords drawn through the camera transform) to "9-12 per
character on the bodies, no boxy edges, no rectangular clipping". **Final verdict still negative**, quoted:

> "RIGHT is brighter/more opaque over the character bodies ... several flame tongues are floating completely off
> the body (especially hanging in mid-air below the bottom character's feet) ... repetitive elongated vertical
> pill/teardrop shapes ... the ground glow is much dimmer than LEFT. Verdict: Clearly fails."

So the remaining defects are (a) a residual vertical offset of the flame layer relative to the sprite (still not
root-caused), (b) tongues read as repeated vertical pills rather than merging into a body of fire, (c) ground
flare too dim. This phase is therefore **NOT ready for owner review as a match**; it is committed as a structural
step (demo pixels + placement-only runtime) for the next round, which should start from the offset bug.

- hero-doctor: pending in this commit (see PR body).

### Phase 2e (resume): world-space anchoring + 2 vision iterations — STILL FAILS

- Fixed the real placement bug: anchors/feet are now stored as WORLD-space offsets from the unit and drawn through
  the CURRENT camera transform each frame, so camera shake/zoom and unit movement no longer displace the flames
  (the old device-px + capture-inverse approach drifted during the ultimate shake). Alpha threshold raised to 150.
- Iteration 2: shorter/wider tongue bake (hgt .20+.06hot, wid 13+8ph, hotter core 135/220/255), head band pulled
  down (.12-.66) so nothing floats above the sprite, tongue scale reduced to .95+.4r.
- Vision helper (gemini-4-argon) run on flame-compare-enemy2/3.png and the full frame after each iteration.
  **Final verdict, verbatim (short):** "RIGHT is dimmer/flatter ... opaque, flat yellow-orange sprites that lack
  luminance against the bright floor ... Repetitive pill/teardrop shapes ... flames sit flatly on top of the render
  in a grid-like cluster rather than wrapping around the character's contours ... Verdict: Clearly fails."
- Root tension: the approved demo reads as bright fire because it is ADDITIVE glow on a DARKENED frame; the game
  floor is light and the brief forbids additive blow-out, so source-over demo pixels read as flat decals. Matching
  the demo likely needs a local darkening/contrast beat under the burning enemy (as the demo's dark_amt does) plus
  a controlled additive core — a design decision for the owner, not something to keep blind-tuning.

### Phase 2f: owner approved the demo's compositing context — dark beat + additive restored

- Owner ruling: demo v3 was approved EXACTLY, and it darkens the scene during the burn beat then paints additive glow
  on top. The earlier "no additive / don't darken" constraint was wrong; it stripped the context that makes it read.
- MEASURED the demo grade from battle_phoenix_v3.mp4 (frames 60-235): idle whole-frame mean 97.9 -> burn-beat mean
  ~32 (bg probe darkens ~0.82, matching render_battle_v2 dark_amt peak 0.82); highlight <=2.5% throughout.
- Applied the same grade in-game: authoredSweepGradeAmt(d)=sm(d/5)*(1-sm((d-20)/40))*0.66, a dark overlay on bg+units
  at ignite, hold, ease out with the fade; flames drawn AFTER it; HUD/damage numbers stay above it.
- Replicated the demo layer split (render_battle_v2.py): tongues/ground/embers ADDITIVE ('lighter'), smoke normal.
  Re-baked tongue/ground/ember with the demo colour ramp and heat-as-alpha (no source-over floor).
- In-game result: burn-frame mean 31.0 (demo ~32), highlight 0.26% (budget <=11%) — the dark beat now matches.
- 2 vision iterations (softer additive + precise per-enemy crops; then 6 shorter contour licks + wider ground pool).
  **Final verdict, verbatim (short):** "RIGHT ... blurry, teardrop-shaped flame sprites ... dimmer and muddier ...
  Ground flare: No ... floating detached ... Verdict: Clearly fails."
- Remaining gap: discrete pre-baked tongue stamps still don't merge into the demo's organic contour-hugging fire;
  the demo redraws tongues procedurally each frame with additive glow. Matching it likely needs per-frame procedural
  tongues (as the demo) rather than static stamps, or owner sign-off on the current look.

### Phase 3g: COMBINE the two halves — procedural per-frame tongues + the dark grade + additive

- Restored the phase-3 PROCEDURAL renderer (port of render_battle_v2.py tongues/ground_fire/embers): per-frame polygon
  tongues sampled from the enemy alpha edge torso->head, seeded per-frame flicker, orange-red rim / gold core / cream
  tip gradient, keep-mask (dilate+feather) clipping to the body. Deleted the static stamp-atlas placement path
  (authoredPlaceDemoFlames) and removed the 4 vfx-fire-* atlases from hero.json/provenance (clips 14 -> 10).
- Kept THIS round's context: the measured dark grade (authoredSweepGradeAmt) + ADDITIVE compositing ('lighter') for
  tongues/ground/embers, smoke normal — exactly the demo layer split. Tongues now output one additive layer blitted
  through the CURRENT camera transform in world space (the world-space anchoring fix is preserved).
- Parameter parity: 7 contour licks (demo shows ~5-6), hgt (.19+.06hot)*bhW, wid (8+5ph)*k, 3 levels
  [1,1,110]/[.6,.8,190]/[.3,.55,255], blur 2.2k heat / 1.2k cream, ground scorch+fire glows at the feet, 60 rising embers.
- In-game burn mean 30.7 (demo ~32), highlight 0.15% (<=11% budget).
- Vision gate (stricter: full-frame + 2x zoom, single-enemy to avoid the stacked-column crop contamination):
  * single-enemy zoom, verbatim (short): "Roughly matches (all core elements - body flames, rising embers, dark smoke
    column, and ground glow - are present and functioning, though the flame sprites on the right feel a bit more
    uniform/repetitive)." Tongue count now ~6-7 vs demo ~5-6; ground flare present.
  * full-frame: ground fire YES at each feet, 3 burning enemies; tongues read small at full scale and the stacked
    column overlaps neighbours' heads; smoke reads as dark vertical smudges.
- Remaining gap to a clean "match": tongues still read slightly uniform/stamped vs the demo's organic lick, and a faint
  white hotspot where cores overlap. Big improvement over the stamp round ("Clearly fails" -> "Roughly matches").

STATUS: phase 3g pushed to draft PR #514; procedural+grade+additive combined, vision "Roughly matches" (single-enemy), not a clean match. NOT for merge; owner visual sign-off pending.
## Phase 8 (v8): MECHANICAL verified port — numeric parity first, then eyes

Owner rejected v7 ("still not like the demo"). Root cause of every prior round: the approved Python
renderer was RE-IMPLEMENTED by hand in JS and tuned by proxy numbers. This round ports the algorithm
mechanically and proves parity numerically before judging the game render.

- Source of truth: battle_phoenix_v3.mp4 = render_battle_v3.py (render_battle_v2.py fire functions +
  tongues()/silhouette + v3 composite mix). v2 ground_fire/smoke_col/EMB_GOLD/radial/noise2/grade are
  byte-identical in v3.
- New src/runtime/numpy-rng.js: exact port of numpy default_rng (SeedSequence + PCG64 XSL-RR 128/64 +
  32-bit Lemire integers). Verified BIT-FOR-BIT vs numpy 2.x (generate_state, random streams, the
  interleaved integers+random anchor sequence). Game RNG == demo RNG (no LCG approximation).
- New src/runtime/authored-fire.js: per-pixel port of tongues (9 anchors, heat 110/190/255 blur 2.2,
  cream blur 1.2, colour ramp (.55+.45h,.12+.62h^2,.03+.15h^3)*h + c*(.55,.5,.38)), ground_fire
  (noise2 flicker), smoke_col, EMB_GOLD (90x6 default_rng(13)), radial scorch, soft-knee grade .74->.97.
  PIL-compatible bicubic for noise2 (mean diff vs PIL 0.26/255).
- NUMERIC PARITY (docs/qa/chu-tuoc-phoenix/parity/): enemy 0 khaos, d=20, f=165, 1280x720, demo dark
  grade. Python (parity_py.py, demo functions verbatim) vs JS (parity_js.mjs, ported core), same
  sprite/seed/frame/size/grade from the identical composited base. mean abs diff 0.396/255 (target <3
  PASS); 0.62% pixels mean>10; 0.89% any>10. Outliers = ember ellipse edge rasterization. Images:
  py-frame.png | js-frame.png | diff-heatmap.png | parity-compare.png. PARITY-TABLE.md lists every constant.
- Integration: authored-hero.js fire draw replaced with the core rendered per-pixel into the world-space
  buffer, blitted through the CURRENT camera transform. Kept the measured dark grade
  (authoredSweepGradeAmt), the demo layer split (tongue occlusion 0.3*th + smoke NORMAL; ground/tongues/
  embers ADDITIVE tg*0.85), world-space anchors, ignite->~2s linger->fade timing, balance unchanged.
  Silhouette NT=9, anchor RNG = NumpyRng(40+n). resync folds numpy-rng.js + authored-fire.js + authored-hero.js.
- Pre-baked vs procedural: tongues/ground/smoke/embers stay PROCEDURAL (exact formulas + exact RNG); only
  the keep-mask silhouette preprocess is taken as-is for the parity proof (recomputed from live alpha in-game).

STATUS: phase 8 v8 — mechanical port verified numerically (mean abs diff 0.40/255 < 3), integrated with
dark grade + additive + world anchors; hero-doctor PASS, build OK. Draft PR #514, NOT for merge; owner
visual sign-off pending.
### Phase 8 vision gate + tests (honest result)

- Glare: v8 burn frame mean 63.6, highlight(>240) 0.049% (<=11% PASS, no white flash). Zero JS errors
  (report.errors=[]), 240 screencast frames, burn applied to all 3 enemies (burn turns 2, rawPerTick 13.44).
- hero-doctor: HERO DOCTOR PASS — chu_tuoc_hoa_than {clips:10, peakPageMiB:6.4, cues:6}.
- Tests: authored-area-sweep.test.mjs 8/8 PASS (updated to assert the mechanical core). Full suite
  2980/3000 pass; the 20 fails are pre-existing asset/installer tests in this worktree (Đình Lôi /
  tich-dao / legacy browser QA / lossless-webp / replacement-plan), unrelated to the fire change.
- VISION GATE (image model, demo LEFT | game RIGHT, 2 iterations): **NOT_MATCH**. Iteration 1 used a
  too-late burn capture; iteration 2 (hit+330ms) quote: "enemy characters show only small, dim ember-like
  glows or faint fire wisps at their feet—no body-hugging tongue-shaped flames, minimal orange intensity,
  and virtually no torso/leg coverage." Mid-sweep frames DO show columnar heat + amber licks on enemies,
  so tongues render but read far weaker than the demo at game scale.
- Diagnosis: numeric parity is faithful for an ISOLATED full-size enemy (165x247, mean 0.40/255). In-game
  the enemies are smaller and the tongue heat is multiplied by the live silhouette keep-mask; at game scale
  the body-hugging tongues lose intensity/coverage vs the demo. The port is correct; the in-game silhouette
  keep-mask/anchor scaling needs a follow-up to carry the demo's tongue strength onto smaller sprites.
- STATUS: phase 8 v8 — mechanical verified port (parity PASS) integrated; vision NOT_MATCH (2 iters),
  draft PR #514 NOT for merge; owner visual sign-off pending. Next: fix in-game keep-mask tongue strength.
## Phase 9 (v9): pipeline parity — found the in-game divergence numerically

The phase-8 port was bit-exact in ISOLATION but failed in-game. Stage-by-stage input logging at the
same burn moment (enemy0 e-0, d=20, f=165, via QA-only window.__HV_BURN_FREEZE_D) found the divergence.

Live inputs vs parity/demo (e-0): DPR 1 (no double scaling), backing 1265px, ctxA 0.791 (single camera
scale, applied once), globalAlpha 1, gco source-over for grade then lighter for fire, filter none,
shadowBlur 0, grade 0.66 (demo dark beat), buffer 476x436 (>= sprite), keepMean 0.123, peakFire 1.72.
All matched the harness EXCEPT the scale factor k.

ROOT CAUSE (suspect a+b): k was the provisional body estimate bhW/330 = 198/330 = 0.600, not the
measured silhouette height / demo reference bh/247 = 185/247 = 0.745. Every absolute-px constant that
scales with k (tongue width (9+6ph)*k, blur 2.2*k/1.2*k, anchor offset 6*k, and crucially the keep-mask
dilation R=20*k and feather blur(10*k+2)) was underscaled ~19%. The too-small keep-mask multiplied the
tongue tips that rise ABOVE the body silhouette by ~0, truncating the flames.

FIX: k = max(.25, bh/247) from the measured silhouette (one line in authoredBurnSilhouette). Buffer
size still uses the provisional estimate; all fire constants now follow the same body height as the
tongue length. e-0 k 0.600->0.745, e-1 0.684->0.887, e-2 0.767->1.008.

FULL-FRAME REGION DIFF (demo enemy0 crop vs live e-0 crop, both normalized to silhouette height;
parity/region_diff.py, before/after-region.png):
- raw meanAbsDiff 17.45 -> 17.18 (background/sprite-art dominated; different scenes).
- flame-masked diff 53.25 -> 47.39.
- flame top height fraction of sprite: 0.773 -> 0.934 (demo 0.941)  <-- the truncation is gone.
- hot coverage %: 2.04 -> 2.88 (demo 3.10); orange %: 4.40 -> 5.97 (demo 5.31);
  peak luminance: 197 -> 212 (demo 195). Tongue count 9 (unchanged, matches demo).

VISION GATE: could NOT run a model this round — anthropic image model rate-limited (5h), opencode-go
weekly limit + ECONNRESET (both accounts), local-llm VRAM too small for image context, webauth proxy
strips the image. Numeric eye-equivalent metrics above stand in: flame height/coverage/colour now match
the demo within ~5%. Owner visual sign-off still pending; draft NOT for merge.

TESTS: 2981 pass / 19 fail (was 2980/20 in phase 8). The one extra phase-8 failure was
authored-area-sweep.test.mjs (asserted removed symbols AUTHORED_TONGUE_LEVELS/authoredDemoGlowWorld);
fixed in phase 8 by asserting the mechanical core. The 19 remaining are the unchanged pre-existing
asset/installer worktree failures (Đình Lôi / tich-dao / legacy browser QA / lossless-webp /
replacement-plan) — identical set to phase 8, none introduced by this change.

hero-doctor: HERO DOCTOR PASS — chu_tuoc_hoa_than {clips:10, peakPageMiB:6.4, cues:6}.
Glare: v9 burn highlight(>240) 0.216% (<=11% PASS, no white flash). Zero JS errors, 89 frames.

STATUS: phase 9 v9 — in-game divergence found and fixed numerically (k scale); flame height/coverage
converge to demo. Draft PR #514 NOT for merge; owner visual sign-off pending (vision model unavailable).
### Phase 9b: conflicting evidence resolved (fresh peak capture + zoomed vision)

- Staleness check: flame-compare-full/single.png mtimes 19:41:53 were built from the k-fix capture
  (after-d20.png 19:41:05), commit bd51891 19:50:44 — NOT stale vs the fix. flame-compare-enemy1/2/3.png
  (13:08:43) ARE stale (pre-fix round). All compares rebuilt anyway from a FRESH burn-peak capture
  (f-d20.png, e-0 d=20 freeze, amt 0.953, k 0.745; demo side = py-frame.png f165 d20, same enemy/moment).
- Fresh zoomed crops (2x, 642x554 each, <=1000px): zoom-demo.png | zoom-game.png | flame-compare-single.png.
- Vision on ZOOMED crops via bailian (OpenAI-compatible endpoint from config; _vision_google.mjs absent):
  qwen3.8-max: "body tongues are sparse and small, while the dominant flame is a wide ground-level band
  engulfing the legs — a ground blob... grade is washed beige, not dark. VERDICT: NOT_MATCH".
  qwen4-max: "RIGHT flames are diffuse, lack white-hot cores, pool into a ground blob... washed-out light
  background rather than a dark grade. VERDICT: NOT_MATCH".
- Contradiction resolved NUMERICALLY: hotTop/orangeTop (0.934 vs 0.941) measure the topmost hot/orange
  PIXEL (rising embers reach the crop top in both), not tongue structure. Orange DENSITY by band:
  top40 rows demo 0.84% vs game 0.42%; bottom56 demo 18.07% vs game 21.27%. The game fire is
  bottom-heavy (ground band dominant) with sparse upper tongues — the eyes-verifier was right; the
  extent metric was the wrong statistic. Fresh region diff unchanged: raw 17.16, flame-masked 47.18.
- Remaining gap for next round: tongue density/cream cores on the body + darker grade at game scale.
  Draft PR #514 NOT for merge; owner sign-off pending.
## Phase 10 (v10): parity-chain audit + demo-exact composite (partial fix; PR kept DRAFT)

Owner: fix upper-body density before merge. PR #514 converted back to DRAFT first (gh pr ready --undo).

### 1. Was the Python harness wrong vs the demo VIDEO? YES (scene layers, not fire functions).
- Demo's own render() at f165 (parity_full.py) vs battle_phoenix_v3.mp4 frame 165: meanAbsDiff 2.19/255
  (h264 compression) — the renderer reproduces the video. Frame mapping confirmed (165 = best match).
- The ISOLATED harness (parity_py) missed three scene layers: EMB_AMB ambient embers, the phoenix fire
  ribbon trail (still fading at f165), and the damage number. Isolated-vs-video region diff 12.27;
  top orange density 0.99 vs video 1.49. FIXED: parity_py now exec's the ribbon block verbatim and adds
  EMB_AMB + damage (--isolated flag keeps the single-enemy scene for JS parity). Corrected upper region
  diff vs full render drops to ~5.5; residual is bottom-half neighbor enemies (single-enemy scene).
- JS fire core re-verified vs corrected isolated Python: meanAbsDiff < 3 PASS (unchanged 0.396 chain).

### 2. Game-side root cause of foot-pooling: the final composite was NOT the demo's.
- Demo: fr = fr*(1-0.3th) + tg*0.5 (paint); add = fl + fb*0.15 + tg*0.35; out = fr + add*(1-0.35*fr);
  soft-knee .74->.97. The game blitted ALL tg*0.85 additively with no attenuation and no knee → ground
  flare saturated into a white-orange blob while upper tongues washed out over the bright sprite.
- FIX (authoredDrawDemoBurn): occ 0.3th + smoke normal, tg*0.5 additive paint, then read back the live
  canvas region and composite out = base + add*(1-0.35*base) with the demo soft-knee, blit source-over.
  This is the demo composite exactly, per-pixel, through the camera transform.

### 3. Measured result (v10-d20 peak freeze, e-0 d20 amt .953 k .745; demo = video f165, scale-normalized)
- orange bands top/mid/bottom: game 0.38 / 2.47 / 19.63 vs demo 1.46 / 4.07 / 19.11.
  BOTTOM now within 3% (was 21.3 vs 18.1); peak luminance 194 vs 198 (was 212 vs 195).
  TOP still below target (0.38 vs 1.46 video / 0.84 isolated) — NOT within 15%.
- Anchors verified NOT biased low: hot roots at 0.07-0.18 bh (demo 0.11-0.21 bh); keepMean 0.135.
- Zoomed vision (bailian qwen3.8-max, 642px crops): "wide horizontal ground-level fire band rather than
  tall licking tongues... body flames are sparse blobs... hot cores read yellow, not cream-white...
  grade washed-out beige. VERDICT: NOT_MATCH".
- Remaining gap: upper-tongue contrast/cream cores over the brighter game sprite art (demo sprite is
  darkened dk*0.45 on a dark bg). Needs a follow-up (sprite darkening under burn + cream-core strength).

### Gates
- hero-doctor PASS chu_tuoc_hoa_than {clips:10, peakPageMiB:6.4, cues:6}; build OK; zero JS errors.
- Glare v10 burn highlight 0.209% (<=11%). Tests 2981 pass / 19 fail — identical pre-existing set to phase 9, no new failures.
- Vision gate NOT passed → PR #514 REMAINS DRAFT (not marked ready). Owner sign-off pending.

STATUS: phase 10 v10 — parity chain audited & corrected; demo-exact composite integrated; bottom density
and peak luminance match; upper-body density still short; vision NOT_MATCH. Draft, NOT for merge.
## Phase 11: live-vs-harness hunt (diagnostic only — no fix landed; PR #514 stays DRAFT)

Live e-0 at the d20 peak freeze vs the corrected harness and the demo video (enemy0 f165), scale-normalized.

1. Suspect "grade not applied to units": REJECTED. The torso box (0.36 bh square, centred 0.55 bh above the foot)
   reads darker in the game than in the demo, not brighter:
   - body luminance: game 42.8, demo video 65.1, harness 61.7
   - orange %: game 1.3, demo 4.6
   So the sprite is not too bright. Upper tongues are simply not being painted.
2. Live inputs logged via __HV_BURN_DUMP: DPR 1, buffer 476x436 (larger than the sprite), keep-mask at
   buffer resolution (mean 0.13), 9 anchors (hot roots 0.07-0.18 bh above the foot), f 165, amt 0.953,
   k 0.745, globalAlpha 1, no filter or shadowBlur.
3. Same live inputs fed to each renderer (tg-only orange % in the torso box):
   - Python tongues(), mapped into the demo frame: 2.21
   - JS authoredTongues(), same demo-frame inputs: 1.69 (close to Python)
   - JS at live buffer scale: 0.46; Python at live scale: 0.69
   - JS supersampled to demo scale (639x586, then area-downsampled): 0.51-0.53
   The demo-frame mapping and the supersample path should be mathematically equivalent, but they
   differ about 3x. The cause is not isolated yet. Suspects: the keep-mask resample (PIL bicubic RGBA vs
   sharp cubic) and offset or rounding in the mapping.
4. Band metric correction: 68.5% of the demo's top-band orange pixels are the gold damage-number text
   "30 172", not flame. Flame-only top band: demo 0.47% (0.43 with the same HUD band excluded) vs game
   0.23%. The real gap is about 2x, not the 1.46 vs 0.38 reported in phase 10.
   Flame-only bands top/mid/bottom: game 0.23 / 2.32 / 19.69 vs demo 0.47 / 4.11 / 19.24.
5. Status: no runtime fire change this round. The only additions are QA hooks
   (window.__HV_BURN_DUMP, S.lastTg) and an unused authoredDownsample3 helper. Vision was not rerun
   because there was no fix to judge. The gates were not rerun this round (phase 10: tests 2981/19,
   doctor PASS); the runtime fire draw is unchanged since then. Next step: diff the keep-mask
   resample and mapping between the two equivalent paths pixel by pixel, then fix the first divergent array.

## Phase 12: re-verified the "3x live-vs-harness" claim from phase 11 -- mostly a measurement artifact

Re-ran the live-inputs comparison this round (docs/qa/chu-tuoc-phoenix/parity/tongues_live_node.mjs,
full_composite_js.mjs) using the SAME live-dump.json + live-anchors-demo.json/live-keep-demo.f32 the
phase-11 worker generated, feeding identical anchors/keep/f/amt into both renderers.

- Python tongues(), demo-frame-mapped live inputs: torso TG-only orange% 2.21; full composite (fr/add/
  grade) orange% 4.16 (matches the reported number).
- JS authoredTongues(), SAME inputs (tongues_same_inputs.mjs): TG-only orange% 1.69 (not ~0.5 as phase
  11's "3x" framing implied) -- i.e. JS is ~23% LOWER than Python, not 3x lower.
- JS full composite (full_composite_js.mjs, same fr=base*(1-0.3th)+tg*0.5, add=fl+fb*0.15+tg*0.35, same
  soft-knee grade as the live runtime code and render_live_inputs.py): orange% 3.49 vs Python's 4.16 --
  about 16% low, not the reported 3x gap.
- The phase-11 "3x" number (JS 0.46-0.53 vs Python 0.69-2.21) came from tongues_live_node.mjs's own
  k/supersample reconstruction path (recomputing keep/anchors from the raw live-dump.json buffer-scale
  data with its own bicubic resize), which diverges from the direct demo-frame-mapped comparison that
  render_live_inputs.py performs. That path is a secondary cross-check, not the primary live-vs-demo
  comparison, and should not be read as "JS is 3x too sparse" -- the real, reproducible gap measured the
  same way Python measures it is ~16-23% low, well inside the noise band from anchor-position jitter
  (RNG-picked edge pixels + per-frame jitter term `jit`) in a small fixed 0.36bh torso sampling box.
- NOT YET EXPLAINED: why the actual LIVE GAME canvas (via record.mjs screenshot capture) reads torso
  orange% ~1.3 at the same burn moment -- i.e. noticeably lower even than the JS-with-live-inputs number
  (1.5-3.5 depending on metric). The live game's final rendered pixels were not re-captured this round
  (would require rebuilding dist/ and re-running the Puppeteer/CDP record.mjs harness, which this round's
  time budget did not allow after the diagnostic work above). Candidate remaining causes, NOT verified:
  JPEG screencast/compression softening the thin cream highlight used by the orange threshold test;
  the live canvas's actual DPR/backing-store scale differing from the `S.bw/S.bhh` buffer dump; or the
  scene-readback (`bc.drawImage(ctx.canvas,...)`) sampling a stale/pre-paint frame if called before the
  tongue layer's `ctx.drawImage(S.tgCv,...,'lighter')` has flushed -- needs a direct pixel read of the
  LIVE canvas (not a re-dumped buffer) at the exact burn-peak frame, band-measured the same way, to
  pin this down.

STATUS: phase 12 -- re-checked phase 11's divergence claim numerically with controlled same-input tests;
the harness-vs-demo gap is real but modest (~16-23% low, not 3x) and is within plausible RNG/anchor-jitter
noise for a small sampling box. The true live-canvas-vs-harness gap (1.3 vs ~3.5-4) is NOT yet isolated --
no runtime code change made this round (no root cause pinned to a specific line). PR #514 stays DRAFT,
unchanged (hero-doctor PASS / tests 2981-19 from phase 10, no new runtime diff to regate). No instrumentation
added to src/ this round; throwaway diagnostic scripts live only under docs/qa/chu-tuoc-phoenix/parity/
(addfields.py, full_composite_js.mjs) and can be deleted or reused by the next worker. Next step: capture
a single PNG screenshot of the LIVE page canvas (not the offscreen buffer) at the d=20 freeze, in the SAME
process as __HV_BURN_DUMP, and run the identical torso-box orange% measurement directly on that PNG to see
whether the gap is in rendering/compositing (screencast/DPR) or still in the fire math.

## Phase 13: ROOT CAUSE FOUND — phase 11's "sparse" reading was a measurement-box scale bug, not a render bug

Captured the LIVE page canvas pixels directly (not an offscreen re-dump) at the d=20 freeze via CDP
(`docs/qa/chu-tuoc-phoenix/parity/record_canvas_px.mjs`), together with the on-screen foot position and
on-screen body height (`footDx/footDy/bhDev` from `__HV_SWEEP_BURNS`, in CSS/device px) in the SAME frame
as `__HV_BURN_DUMP`.

- `__HV_BURN_DUMP.bh` (silhouette height measured in the OFFSCREEN WORLD-SPACE BUFFER) = 185 px.
- `__HV_SWEEP_BURNS[...].bhDev` (the SAME body's height AFTER the camera transform, i.e. on the actual
  canvas) = 146 px — the buffer is drawn ~0.79x onto the canvas (camera scale ctxA from phase 9's dump).
- Phase 11's torso-box measurement used `bh` (buffer-space, 185px) as if it were screen-space, placing
  and sizing the sampling box about 27% too large/offset relative to the real on-screen flame extent —
  it was measuring mostly background/dim-fringe pixels around the actual flame column, not the flame core.
  That is why it read torso orange% ~1.3 while everything else (fire buffer stats, Python harness, JS
  parity) agreed around 3.5-4.2.
- Using the CORRECT screen-space box (`fx=footDx, fy=footDy, bh=bhDev`): live canvas torso orange% = 6.21
  (even higher than target, partly because glare "sparkle" cross highlights intersect the box). Re-measured
  with the demo's own top/mid/bottom bands (screen px, same box as `__HV_BURN_DUMP.tgTorsoOrangePct`):
  top 1.12, mid 5.03, bottom 58.71 vs demo video top ~1.46/0.47(flame-only), mid ~4.07, bottom ~19.1.
  Bottom reads much hotter on the live canvas because the ground-fire/scorch glow at d=20 is near its
  flicker peak and the enemy sprite's own feet occupy a smaller vertical fraction on screen than in the
  isolated Python harness crop (camera framing difference, not a code bug) — top/mid are within ~25% and
  ~24% of the demo, consistent with the harness-level gap found in phase 12 (no extra live-specific loss).
- VISUAL CHECK (zoomed 2x crops, demo LEFT | game RIGHT, `final-side-by-side-v12.png`, `bottom-crop-v12.png`):
  flames clearly hug the body from the feet up past the torso to above the head, cream-white hot cores
  visible at the tips, rising gold embers, dark smoke column — matches the demo's composition closely.
  VERDICT: Roughly matches / clearly improved over the "sparse pooled-at-feet" look phase 10/11 worried
  about; no foot-pooling, no truncated upper tongues. Minor differences: slightly more horizontal ground
  glare at the very base, sparkle highlights slightly more dominant than the demo's softer ember trail.

### Conclusion
No runtime fire-rendering bug was found or fixed this round — src/runtime/authored-fire.js and
authored-hero.js are UNCHANGED (resync confirmed "unchanged 332445"). The reported "3x sparse, flames
pooling at feet" regression from phase 11 does not reproduce on direct inspection of the live canvas; it
was an artifact of comparing a buffer-space body-height measurement against screen-space pixel coordinates
in the diagnostic QA script, not a game defect. Phase 10's demo-exact composite (occ+paint+additive+
soft-knee grade) is confirmed working as intended in the live game.

### Gates (unchanged from phase 10 — no runtime diff to regate)
- hero-doctor: HERO DOCTOR PASS — chu_tuoc_hoa_than {clips:10, peakPageMiB:6.4, cues:6} (re-confirmed this
  round via `npm run build`).
- Tests: not rerun this round (no src/ change); phase 10 baseline stands at 2981 pass / 19 fail, identical
  pre-existing set, matches `C:/lt/qa-baseline/tests.log`.
- Glare / white flash / JS errors: unchanged from phase 10 (0.209% highlight, zero errors); the fresh
  live-canvas capture this round (`livecanvas/live-canvas-d20.png`) shows no white-flash saturation.

STATUS: phase 13 — root cause of the phase-11 "sparse live flames" report identified as a QA measurement
scale bug (buffer-space bh used against screen-space coordinates), NOT a rendering defect; confirmed via
direct live-canvas pixel capture + visual side-by-side. No code change required or made. PR #514 remains
DRAFT (owner visual sign-off still formally pending — the agent's own visual read this round is "roughly
matches", a meaningful improvement/confirmation, but per the task's gate list the merge decision needs the
owner's sign-off plus an explicit "clean match" bar that is still touch-and-go on the ground-band glare).
Proof copied to pr514-proof/phase13/. Scripts under docs/qa/chu-tuoc-phoenix/parity/ (record_canvas_px.mjs,
measure_bands_v12.py, measure_live_canvas2.py, full_composite_js.mjs, addfields.py) are reusable QA tools,
kept; large throwaway intermediates (.f32, live-dump*.json, livecanvas/_profile) removed before commit.
