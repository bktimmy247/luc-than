# Integrate kim-o-chien-than (hero_splus_kim_o_chien_than) — PASS

- pack: `C:\lt\packs\_batch720\kim-o-chien-than\out\kim-o-chien-than-6state-20261122-104247`
- bundle: `C:\lt\packs\_batch720\kim-o-chien-than\bundle.json`
- date: 2026-11-22T04:09:44.158Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity-override | OK | 0s | alpha 120: Hao quang long vu vang mo quanh dau/nach tao vien alpha 200 nhay theo nhip xoay; alpha 120 cho 1.0x ca 3 metric (left 1.0 / right 1.0 / centre 0.9). |
| parity | OK | 2s | idle parity: kim-o-chien-than-6state-20261122-104247  vs  idle.mp4  (30 loop frames, scale 0.527845)<br>  left edge    video   19.0px (max 5.3)  atlas   19.0px (max 5.0)  x1.0  ok<br>  right edge   video   66.5px (max 15.8)  atlas   66.0px (max 16.0)  x1.0  ok<br>  body centre  video   39.6px (max 7.9)  atlas   36.5px (max 8.0)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 3.21, worst 6.42<br>  seam (last -> first): 1.64 = 0.51x median<br>  window: frames 8..100, silhouette IoU 0.9623<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 11s | {"slug":"kim-o-chien-than","body":182,"foot":190.3,"pivot":120,"clips":{"idle":"idle-0-e812d910.webp","run":"run-0-80c06fff.webp","basic":"basic-0-9193eb1f.webp","ultimate":"ultimate-0-a71d7589.webp","hit":"hit-0-0a461e5c.webp","fall-die":"fall-die-0-b9a6b38b.webp"},"detail":"detail-bced1aa1.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-a7132be4.webp 300x169 x16 344612B<br>vfx-ultimate: vfx-ultimate-48c68159.webp 360x206 x24 724298B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\kim-o-chien-than |
| sfx | OK | 1s | kim-o-chien-than-basic          atk.mp4 2.10s +1.38s<br>kim-o-chien-than-basic-hit   vfxatk.mp4 3.18s +0.85s<br>kim-o-chien-than-ultimate      ulti.mp4 2.23s +1.60s<br>kim-o-chien-than-ultimate-vfx  vfxulti.mp4 2.52s +0.65s<br>kim-o-chien-than-ultimate-hit  vfxulti.mp4 4.48s +1.53s<br>kim-o-chien-than-hit            hit.mp4 0.95s +1.40s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets |
| sfx-source | OK | 0s | kim-o-chien-than-basic     giữ tiếng clip<br>kim-o-chien-than-basic-hit giữ tiếng clip<br>kim-o-chien-than-ultimate  giữ tiếng clip<br>kim-o-chien-than-ultimate-vfx giữ tiếng clip<br>kim-o-chien-than-ultimate-hit giữ tiếng clip<br>kim-o-chien-than-hit       giữ tiếng clip<br>kim-o-chien-than-passive   tr_bsqf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOUR |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | kim-o-chien-than -> assets/characters/kim-o-chien-than/portrait-91b85cdd.webp 154228 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/kim-o-chien-than/portrait-91b85cdd.webp -> [54,35,12] |
| build | OK | 243s | [Luc Anh local speed] skip VFX duration |
| test | OK | 343s |   fixed:    tests/tieu-phong-runtime.test.mjs:10:1#1 :: basic and ultimate tornado passes are larger, broader triplets anchored at ground<br>  fixed:    tests/versioned-basic-dispatch.test.mjs:33:1#1 :: other versioned Basic uses its configured multiplier; legacy Basic remains 1<br>TEST GATE PASS |
| battle | OK | 83s | drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, fall-die-0; no JS errors |
| detail | OK | 16s | {"id":"kim_o_chien_than","card":true,"stageId":"kim_o_chien_than","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"kim-o-chien-than/portrait-91b85cdd.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":698,"animating":true}]} |
| frames | OK | 17s | kim_o_chien_than: 30 frames / 3875ms (129.2ms per frame, from the page)<br>captured 30/30 frames in 58 polls<br>saved 30 frames (1 per authored frame, 129.2ms each) -> docs/qa/idle-anchor/frames/kim_o_chien_than |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-kim_o_chien_than.gif (30 frames, 129ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-kim_o_chien_than.gif` and `docs/qa/kim-o-chien-than/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
