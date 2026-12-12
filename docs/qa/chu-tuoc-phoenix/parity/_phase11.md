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
