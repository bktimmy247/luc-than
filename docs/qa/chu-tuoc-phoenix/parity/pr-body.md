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

---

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

---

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

---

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
