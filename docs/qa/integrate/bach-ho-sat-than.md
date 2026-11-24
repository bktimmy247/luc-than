# Integrate bach-ho-sat-than (hero_splus_bach_ho_sat_than) — PASS

- pack: `C:\lt\packs\_batch720\bach-ho-sat-than\out\bach-ho-sat-than-6state-20261124-184914`
- bundle: `C:\lt\packs\_batch720\bach-ho-sat-than\bundle.json`
- date: 2026-11-24T11:55:01.071Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 315s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: bach-ho-sat-than-6state-20261124-184914  vs  idle.mp4  (30 loop frames, scale 0.577483)<br>  left edge    video   27.7px (max 2.3)  atlas   29.0px (max 2.0)  x1.0  ok<br>  right edge   video    8.1px (max 1.2)  atlas    7.0px (max 1.0)  x0.9  ok<br>  body centre  video   11.0px (max 1.2)  atlas   12.0px (max 1.0)  x1.1  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 2.60, worst 4.25<br>  seam (last -> first): 3.75 = 1.44x median<br>  window: frames 45..135, silhouette IoU 0.9516<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 11s | {"slug":"bach-ho-sat-than","body":202,"foot":203.9,"pivot":120,"clips":{"idle":"idle-0-a02c33cd.webp","run":"run-0-d87df804.webp","basic":"basic-0-a690fbcd.webp","ultimate":"ultimate-0-cc2fc2d8.webp","hit":"hit-0-a7d819b8.webp","fall-die":"fall-die-0-19ddcd52.webp"},"detail":"detail-bf7f63c2.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-288faad6.webp 300x169 x16 345818B<br>vfx-ultimate: vfx-ultimate-7912c6a8.webp 360x202 x24 805768B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\bach-ho-sat-than |
| sfx | OK | 1s | bach-ho-sat-than-basic          atk.mp4 2.23s +1.38s<br>bach-ho-sat-than-basic-hit   vfxatk.mp4 1.68s +1.18s<br>bach-ho-sat-than-ultimate      ulti.mp4 1.33s +1.60s<br>bach-ho-sat-than-ultimate-vfx  vfxulti.mp4 1.20s +1.27s<br>bach-ho-sat-than-ultimate-hit  vfxulti.mp4 3.32s +1.02s<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\bach-h |
| sfx-source | OK | 1s | bach-ho-sat-than-basic     giữ tiếng clip<br>bach-ho-sat-than-basic-hit giữ tiếng clip<br>bach-ho-sat-than-ultimate  giữ tiếng clip<br>bach-ho-sat-than-ultimate-vfx giữ tiếng clip<br>bach-ho-sat-than-ultimate-hit giữ tiếng clip<br>bach-ho-sat-than-hit       sl_bdmw_c  ← kho Kiếm Thế<br>bach-ho-sat-than-passive   sl_dmdj_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)< |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | bach-ho-sat-than -> assets/characters/bach-ho-sat-than/portrait-4d477702.webp 195926 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/bach-ho-sat-than/portrait-4d477702.webp -> [60,22,8] |
| stop-before-build | OK | 0s | per-hero gates done; build/test/battle run once for the batch |

Evidence: `docs/qa/idle-anchor/detail-bach_ho_sat_than.gif` and `docs/qa/bach-ho-sat-than/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
