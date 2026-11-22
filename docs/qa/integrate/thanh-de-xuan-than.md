# Integrate thanh-de-xuan-than (hero_splus_thanh_de_xuan_than) — PASS

- pack: `C:\lt\packs\_batch720\thanh-de-xuan-than\out\thanh-de-xuan-than-6state-20261122-223258`
- bundle: `C:\lt\packs\_batch720\thanh-de-xuan-than\bundle.json`
- date: 2026-11-22T16:29:13.306Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: thanh-de-xuan-than-6state-20261122-223258  vs  idle.mp4  (30 loop frames, scale 0.57672)<br>  left edge    video   64.6px (max 8.1)  atlas    7.0px (max 1.0)  x0.1  ok<br>  right edge   video   72.7px (max 15.0)  atlas   58.0px (max 5.0)  x0.8  ok<br>  body centre  video   47.9px (max 7.5)  atlas   29.5px (max 2.5)  x0.6  ok<br>IDLE PARITY PASS |
| seam-override | OK | 0s | max x1.65: Owner 22/11 23:03 "dung tam ban dang dung": best idle (v3b) packs at seam 1.60x after 5 Flow idles; temporary until a stiller idle exists. |
| seam | OK | 5s |   step between packed frames: median 2.44, worst 3.53<br>  seam (last -> first): 3.92 = 1.60x median<br>  window: frames 9..88, silhouette IoU 0.9499<br>LOOP SEAM PASS (seam <= 1.65x median) |
| import | OK | 10s | {"slug":"thanh-de-xuan-than","body":202,"foot":205.3,"pivot":120,"clips":{"idle":"idle-0-711ad577.webp","run":"run-0-8b44fbc2.webp","basic":"basic-0-b3650af4.webp","ultimate":"ultimate-0-4396526f.webp","hit":"hit-0-7ebe45e1.webp","fall-die":"fall-die-0-240e9657.webp"},"detail":"detail-a60b7411.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-c3813744.webp 300x169 x16 335836B<br>vfx-ultimate: vfx-ultimate-79ed1cae.webp 360x245 x24 982722B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\thanh-de-xuan-than |
| sfx | OK | 1s | thanh-de-xuan-than-basic        atk.mp4 2.98s +0.85s<br>thanh-de-xuan-than-basic-hit   vfxatk.mp4 3.29s +0.74s<br>thanh-de-xuan-than-ultimate     ulti.mp4 1.45s +1.13s<br>thanh-de-xuan-than-ultimate-vfx  vfxulti.mp4 0.22s +0.98s<br>thanh-de-xuan-than-ultimate-hit  vfxulti.mp4 1.46s +1.00s<br>thanh-de-xuan-than-hit          hit.mp4 1.27s +0.53s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa |
| sfx-source | OK | 0s | thanh-de-xuan-than-basic   giữ tiếng clip<br>thanh-de-xuan-than-basic-hit giữ tiếng clip<br>thanh-de-xuan-than-ultimate giữ tiếng clip<br>thanh-de-xuan-than-ultimate-vfx giữ tiếng clip<br>thanh-de-xuan-than-ultimate-hit giữ tiếng clip<br>thanh-de-xuan-than-hit     giữ tiếng clip<br>thanh-de-xuan-than-passive sb013  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX S |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | thanh-de-xuan-than -> assets/characters/thanh-de-xuan-than/portrait-4bc11b40.webp 141690 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/thanh-de-xuan-than/portrait-4bc11b40.webp -> [60,24,10] |
| build | OK | 234s | [Luc Anh local speed] skip VFX duration |
| test | OK | 340s |   fixed:    tests/tieu-phong-runtime.test.mjs:10:1#1 :: basic and ultimate tornado passes are larger, broader triplets anchored at ground<br>  fixed:    tests/versioned-basic-dispatch.test.mjs:33:1#1 :: other versioned Basic uses its configured multiplier; legacy Basic remains 1<br>TEST GATE PASS |
| battle | OK | 83s | drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, fall-die-0, run-0, detail; no JS errors |
| detail | OK | 16s | {"id":"thanh_de_xuan_than","card":true,"stageId":"thanh_de_xuan_than","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"thanh-de-xuan-than/portrait-4bc11b40.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":687,"animating":true}]} |
| frames | OK | 17s | thanh_de_xuan_than: 30 frames / 3333.334ms (111.1ms per frame, from the page)<br>captured 30/30 frames in 51 polls<br>saved 30 frames (1 per authored frame, 111.1ms each) -> docs/qa/idle-anchor/frames/thanh_de_xuan_than |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-thanh_de_xuan_than.gif (30 frames, 111ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-thanh_de_xuan_than.gif` and `docs/qa/thanh-de-xuan-than/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
