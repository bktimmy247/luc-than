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