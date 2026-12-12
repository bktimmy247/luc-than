## Chu Tước Hoả Thần — phoenix sweep ultimate (DRAFT — NOT for merge)

### Phase 8 (v8): mechanical, numerically-verified port of the approved demo fire

Owner rejected prior rounds because the approved Python renderer was **re-implemented by hand** in JS and
tuned by proxy numbers. This round ports the algorithm **mechanically** and proves numeric parity before eyes.

**Source of truth:** `battle_phoenix_v3.mp4` = `render_battle_v3.py` (v2 fire functions + `tongues()`/silhouette
+ v3 composite mix). v2 `ground_fire`/`smoke_col`/`EMB_GOLD`/`radial`/`noise2`/grade are byte-identical in v3.

**What changed**
- `src/runtime/numpy-rng.js` — exact port of numpy `default_rng` (SeedSequence + PCG64 XSL-RR 128/64 + 32-bit
  Lemire `integers`). Verified **bit-for-bit** vs numpy 2.x: `generate_state`, `random()` streams, and the
  interleaved `integers()+random()` anchor sequence. Game RNG == demo RNG (no LCG approximation).
- `src/runtime/authored-fire.js` — per-pixel port of `tongues` (9 anchors, heat 110/190/255 blur 2.2, cream
  blur 1.2, ramp `(.55+.45h,.12+.62h²,.03+.15h³)*h + c*(.55,.5,.38)`), `ground_fire` (noise2 flicker),
  `smoke_col`, `EMB_GOLD` (90×6 `default_rng(13)`), radial scorch, soft-knee grade .74→.97. PIL-compatible
  bicubic for `noise2` (mean diff vs PIL 0.26/255).
- `authored-hero.js` — fire draw replaced with the core rendered per-pixel into the world-space buffer, blitted
  through the **current camera transform**. Kept the measured dark grade, the demo layer split (tongue
  occlusion 0.3·th + smoke NORMAL; ground/tongues/embers ADDITIVE tg·0.85), world-space anchors,
  ignite→~2s linger→fade timing. Balance unchanged. Silhouette NT=9, anchor RNG `NumpyRng(40+n)`.
- resync folds `numpy-rng.js` + `authored-fire.js` + `authored-hero.js`.

**Numeric parity** (`docs/qa/chu-tuoc-phoenix/parity/`): enemy 0 khaos, d=20, f=165, 1280×720, demo dark grade;
Python (demo functions verbatim) vs JS (ported core), same sprite/seed/frame/size/grade from the identical base.
**mean abs diff 0.396/255 (target <3 → PASS)**; 0.62% pixels mean>10; 0.89% any>10. Outliers = ember ellipse
edge rasterization. `PARITY-TABLE.md` lists every constant; `parity-compare.png` = py | js | diff.

**Pre-baked vs procedural:** tongues/ground/smoke/embers stay **procedural** (exact formulas + exact RNG); only
the keep-mask silhouette preprocess is taken as-is for the parity proof (recomputed from live alpha in-game).

**QA**
- hero-doctor: **PASS** — `chu_tuoc_hoa_than {clips:10, peakPageMiB:6.4, cues:6}`.
- Glare: burn frame highlight 0.049% (≤11% PASS, no white flash). Zero JS errors, 240 frames.
- Tests: `authored-area-sweep.test.mjs` 8/8 PASS. Full suite 2980/3000; the 20 fails are pre-existing
  asset/installer tests in this worktree (unrelated to fire).
- **Vision gate (2 iterations): NOT_MATCH.** Isolated port is faithful, but in-game the enemy tongues read
  dim/small at game scale — the live silhouette keep-mask multiplies tongue heat and loses the demo's
  body-hugging intensity/coverage on smaller sprites. Mid-sweep frames show columnar heat + amber licks on
  enemies, so tongues render but weaker than the demo.

**Status:** mechanical verified port integrated; **vision NOT_MATCH**, owner visual sign-off pending.
**NOT for merge.** Follow-up: carry the demo's tongue strength onto smaller in-game sprites via the keep-mask.

Proof: `projects/vfx-battle-phoenix/pr514-proof/phase8/` (parity images/table, ult-sweep-v8.mp4, ult-burn-v8.png,
flame compares, report.json).