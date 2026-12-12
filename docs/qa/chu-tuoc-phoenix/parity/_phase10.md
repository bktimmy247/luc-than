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
