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