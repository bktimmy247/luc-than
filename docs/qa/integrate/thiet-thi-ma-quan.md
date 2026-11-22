# Integrate thiet-thi-ma-quan (hero_splus_thiet_thi_ma_quan) — PASS

- pack: `C:\lt\packs\_batch720\thiet-thi-ma-quan\out\thiet-thi-ma-quan-6state-20261122-191155`
- bundle: `C:\lt\packs\_batch720\thiet-thi-ma-quan\bundle.json`
- date: 2026-11-22T12:30:02.408Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: thiet-thi-ma-quan-6state-20261122-191155  vs  idle.mp4  (30 loop frames, scale 0.575958)<br>  left edge    video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  right edge   video   11.5px (max 1.2)  atlas   14.0px (max 2.0)  x1.2  ok<br>  body centre  video    5.8px (max 0.6)  atlas    7.0px (max 1.0)  x1.2  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 0.84, worst 1.14<br>  seam (last -> first): 1.12 = 1.32x median<br>  window: frames 11..90, silhouette IoU 0.975<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 11s | {"slug":"thiet-thi-ma-quan","body":185,"foot":198.1,"pivot":120,"clips":{"idle":"idle-0-cd004e55.webp","run":"run-0-6cf2048e.webp","basic":"basic-0-8f79a5e0.webp","ultimate":"ultimate-0-dcb87539.webp","hit":"hit-0-0a7c8501.webp","fall-die":"fall-die-0-c826fcf7.webp"},"detail":"detail-1123038c.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-ebf8d6f3.webp 300x134 x16 243102B<br>vfx-ultimate: vfx-ultimate-2b67eb9d.webp 360x204 x24 530120B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\thiet-thi-ma-quan |
| sfx | OK | 1s | thiet-thi-ma-quan-basic         atk.mp4 2.98s +1.05s<br>thiet-thi-ma-quan-basic-hit   vfxatk.mp4 2.06s +1.36s<br>thiet-thi-ma-quan-ultimate     ulti.mp4 1.96s +1.53s<br>thiet-thi-ma-quan-ultimate-vfx  vfxulti.mp4 1.11s +0.82s<br>thiet-thi-ma-quan-ultimate-hit  vfxulti.mp4 3.24s +0.79s<br>thiet-thi-ma-quan-hit           hit.mp4 1.09s +1.20s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\ass |
| sfx-source | OK | 0s | thiet-thi-ma-quan-basic    giữ tiếng clip<br>thiet-thi-ma-quan-basic-hit giữ tiếng clip<br>thiet-thi-ma-quan-ultimate giữ tiếng clip<br>thiet-thi-ma-quan-ultimate-vfx giữ tiếng clip<br>thiet-thi-ma-quan-ultimate-hit giữ tiếng clip<br>thiet-thi-ma-quan-hit      giữ tiếng clip<br>thiet-thi-ma-quan-passive  sl_bdmw_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX S |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | thiet-thi-ma-quan -> assets/characters/thiet-thi-ma-quan/portrait-d3b4b2b3.webp 158614 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/thiet-thi-ma-quan/portrait-d3b4b2b3.webp -> [72,26,13] |
| build | OK | 234s | [Luc Anh local speed] skip VFX duration |
| test | OK | 339s |   fixed:    tests/tieu-phong-runtime.test.mjs:10:1#1 :: basic and ultimate tornado passes are larger, broader triplets anchored at ground<br>  fixed:    tests/versioned-basic-dispatch.test.mjs:33:1#1 :: other versioned Basic uses its configured multiplier; legacy Basic remains 1<br>TEST GATE PASS |
| battle | OK | 83s | drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, fall-die-0; no JS errors |
| detail | OK | 16s | {"id":"thiet_thi_ma_quan","card":true,"stageId":"thiet_thi_ma_quan","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"thiet-thi-ma-quan/portrait-d3b4b2b3.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":787,"animating":true}]} |
| frames | OK | 17s | thiet_thi_ma_quan: 30 frames / 3333.333ms (111.1ms per frame, from the page)<br>captured 30/30 frames in 47 polls<br>saved 30 frames (1 per authored frame, 111.1ms each) -> docs/qa/idle-anchor/frames/thiet_thi_ma_quan |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-thiet_thi_ma_quan.gif (30 frames, 111ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-thiet_thi_ma_quan.gif` and `docs/qa/thiet-thi-ma-quan/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
