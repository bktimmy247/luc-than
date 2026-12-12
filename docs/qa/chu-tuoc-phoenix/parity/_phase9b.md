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
