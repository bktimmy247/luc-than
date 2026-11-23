# Integrate nghiep-hoa-tu-la (hero_splus_nghiep_hoa_tu_la) — PASS

- pack: `C:\lt\packs\_batch720\nghiep-hoa-tu-la\out\nghiep-hoa-tu-la-6state-20261123-123732`
- bundle: `C:\lt\packs\_batch720\nghiep-hoa-tu-la\bundle.json`
- date: 2026-11-23T07:41:25.731Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: nghiep-hoa-tu-la-6state-20261123-123732  vs  idle.mp4  (30 loop frames, scale 0.585235)<br>  left edge    video    9.4px (max 2.3)  atlas    8.0px (max 1.0)  x0.9  ok<br>  right edge   video    5.9px (max 1.2)  atlas    6.0px (max 1.0)  x1.0  ok<br>  body centre  video    4.1px (max 0.6)  atlas    7.0px (max 0.5)  x1.7  ok<br>IDLE PARITY PASS |
| seam-override | OK | 0s | max x1.7: Owner 23/11 14:27 "dung tam idle do di ko tao lai": best idle window (pack 20261123-123732) seam 1.68x; temporary until a stiller idle exists. |
| seam | OK | 5s |   step between packed frames: median 2.86, worst 3.56<br>  seam (last -> first): 4.81 = 1.68x median<br>  window: frames 16..96, silhouette IoU 0.9363<br>LOOP SEAM PASS (seam <= 1.7x median) |
| import | OK | 10s | {"slug":"nghiep-hoa-tu-la","body":209,"foot":209.5,"pivot":120,"clips":{"idle":"idle-0-59c92b5e.webp","run":"run-0-d9923295.webp","basic":"basic-0-a3d4097d.webp","ultimate":"ultimate-0-24c68413.webp","hit":"hit-0-dcce571e.webp","fall-die":"fall-die-0-e76790c4.webp"},"detail":"detail-e11bceb8.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-0aea9264.webp 300x168 x16 122256B<br>vfx-ultimate: vfx-ultimate-44956161.webp 360x202 x24 532926B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\nghiep-hoa-tu-la |
| sfx | OK | 1s | nghiep-hoa-tu-la-basic          atk.mp4 1.79s +1.60s<br>nghiep-hoa-tu-la-basic-hit   vfxatk.mp4 1.61s +0.86s<br>nghiep-hoa-tu-la-ultimate      ulti.mp4 2.48s +1.55s<br>nghiep-hoa-tu-la-ultimate-vfx  vfxulti.mp4 1.20s +0.94s<br>nghiep-hoa-tu-la-ultimate-hit  vfxulti.mp4 3.07s +0.88s<br>nghiep-hoa-tu-la-hit            hit.mp4 1.15s +0.61s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets |
| sfx-source | OK | 0s | nghiep-hoa-tu-la-basic     giữ tiếng clip<br>nghiep-hoa-tu-la-basic-hit giữ tiếng clip<br>nghiep-hoa-tu-la-ultimate  giữ tiếng clip<br>nghiep-hoa-tu-la-ultimate-vfx giữ tiếng clip<br>nghiep-hoa-tu-la-ultimate-hit giữ tiếng clip<br>nghiep-hoa-tu-la-hit       giữ tiếng clip<br>nghiep-hoa-tu-la-passive   tr_bsqf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOUR |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | nghiep-hoa-tu-la -> assets/characters/nghiep-hoa-tu-la/portrait-444c94e6.webp 207862 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/nghiep-hoa-tu-la/portrait-444c94e6.webp -> [55,32,9] |
| build | OK | 241s | [Luc Anh local speed] skip VFX duration |
| test | OK | 340s |   fixed:    tests/tieu-phong-runtime.test.mjs:10:1#1 :: basic and ultimate tornado passes are larger, broader triplets anchored at ground<br>  fixed:    tests/versioned-basic-dispatch.test.mjs:33:1#1 :: other versioned Basic uses its configured multiplier; legacy Basic remains 1<br>TEST GATE PASS |
| battle | OK | 83s | drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, fall-die-0; no JS errors |
| detail | OK | 17s | {"id":"nghiep_hoa_tu_la","card":true,"stageId":"nghiep_hoa_tu_la","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"nghiep-hoa-tu-la/portrait-444c94e6.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":943,"animating":true}]} |
| frames | OK | 17s | nghiep_hoa_tu_la: 30 frames / 3407ms (113.6ms per frame, from the page)<br>captured 30/30 frames in 47 polls<br>saved 30 frames (1 per authored frame, 113.6ms each) -> docs/qa/idle-anchor/frames/nghiep_hoa_tu_la |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-nghiep_hoa_tu_la.gif (30 frames, 114ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-nghiep_hoa_tu_la.gif` and `docs/qa/nghiep-hoa-tu-la/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
