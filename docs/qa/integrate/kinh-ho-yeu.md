# Integrate kinh-ho-yeu (hero_splus_kinh_ho_yeu) — PASS

- pack: `C:\lt\packs\_qa\native720\kinh-ho-yeu\out\kinh-ho-yeu-6state-20261120-145040`
- bundle: `C:\lt\packs\_qa\native720\kinh-ho-yeu\bundle.json`
- date: 2026-11-20T08:27:43.131Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 7s |   ]<br>} |
| parity | OK | 10s | idle parity: kinh-ho-yeu-6state-20261120-145040  vs  idle.mp4  (30 loop frames, scale 0.608089)<br>  left edge    video   25.5px (max 2.4)  atlas   27.0px (max 2.0)  x1.1  ok<br>  right edge   video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  body centre  video   12.8px (max 1.2)  atlas   13.5px (max 1.0)  x1.1  ok<br>IDLE PARITY PASS |
| seam | OK | 9s |   step between packed frames: median 1.28, worst 1.71<br>  seam (last -> first): 1.97 = 1.54x median<br>  window: frames 12..72, silhouette IoU 0.9623<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 14s | {"slug":"kinh-ho-yeu","body":162,"foot":198.5,"pivot":120,"clips":{"idle":"idle-0-8fb606b9.webp","run":"run-0-e8db4d2e.webp","basic":"basic-0-e58b0edd.webp","ultimate":"ultimate-0-f003baff.webp","hit":"hit-0-d4e287d8.webp","fall-die":"fall-die-0-47c64080.webp"},"detail":"detail-f0bc4129.webp"} |
| vfx | OK | 106s | vfx-basic: vfx-basic-40869138.webp 300x169 x16 286970B<br>vfx-ultimate: vfx-ultimate-b7413931.webp 360x207 x24 484626B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\kinh-ho-yeu |
| sfx | OK | 2s | kinh-ho-yeu-basic               atk.mp4 0.74s +1.45s<br>kinh-ho-yeu-basic-hit        vfxatk.mp4 1.21s +1.03s<br>kinh-ho-yeu-ultimate           ulti.mp4 2.27s +0.75s<br>kinh-ho-yeu-ultimate-vfx    vfxulti.mp4 2.00s +1.02s<br>kinh-ho-yeu-hit                 hit.mp4 0.65s +0.67s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx |
| sfx-source | OK | 5s | kinh-ho-yeu-basic          giữ tiếng clip<br>kinh-ho-yeu-basic-hit      giữ tiếng clip<br>kinh-ho-yeu-ultimate       giữ tiếng clip<br>kinh-ho-yeu-ultimate-vfx   giữ tiếng clip<br>kinh-ho-yeu-ultimate-hit   sb013  ← kho Kiếm Thế<br>kinh-ho-yeu-hit            giữ tiếng clip<br>kinh-ho-yeu-passive        sb014  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE  |
| portrait | OK | 1s | kinh-ho-yeu -> assets/characters/kinh-ho-yeu/portrait-4b882a6e.webp 119984 bytes |
| landmark | OK | 1s | LANDMARK PASS assets/characters/kinh-ho-yeu/portrait-4b882a6e.webp -> [50,20,10] |
| build | OK | 715s | [Luc Anh local speed] skip VFX duration |
| test | OK | 727s |   fixed:    tests/tieu-phong-runtime.test.mjs:10:1#1 :: basic and ultimate tornado passes are larger, broader triplets anchored at ground<br>  fixed:    tests/versioned-basic-dispatch.test.mjs:33:1#1 :: other versioned Basic uses its configured multiplier; legacy Basic remains 1<br>TEST GATE PASS |
| battle | OK | 87s | drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, run-0, detail; no JS errors |
| detail | OK | 24s | {"id":"kinh_ho_yeu","card":true,"stageId":"kinh_ho_yeu","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"kinh-ho-yeu/portrait-4b882a6e.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":550,"animating":true}]} |
| frames | OK | 23s | kinh_ho_yeu: 30 frames / 2571ms (85.7ms per frame, from the page)<br>captured 30/30 frames in 77 polls<br>saved 30 frames (1 per authored frame, 85.7ms each) -> docs/qa/idle-anchor/frames/kinh_ho_yeu |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-kinh_ho_yeu.gif (30 frames, 86ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-kinh_ho_yeu.gif` and `docs/qa/kinh-ho-yeu/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
