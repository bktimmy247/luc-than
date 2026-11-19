# Integrate kinh-ho-yeu (hero_splus_kinh_ho_yeu) — PASS

- pack: `C:\lt\packs\kinh-ho-yeu\out\kinh-ho-yeu-6state-20261119-190725`
- bundle: `C:\lt\packs\kinh-ho-yeu\bundle.json`
- date: 2026-11-19T13:21:32.906Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 3s |   ]<br>} |
| parity | OK | 11s | idle parity: kinh-ho-yeu-6state-20261119-190725  vs  idle.mp4  (30 loop frames, scale 0.387556)<br>  left edge    video   24.4px (max 2.3)  atlas   25.0px (max 2.0)  x1.0  ok<br>  right edge   video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  body centre  video   12.2px (max 1.2)  atlas   12.5px (max 1.0)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.17, worst 1.65<br>  seam (last -> first): 1.83 = 1.56x median<br>  window: frames 10..70, silhouette IoU 0.9785<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 17s | {"slug":"kinh-ho-yeu","body":155,"foot":200.2,"pivot":120,"clips":{"idle":"idle-0-0f3d190e.webp","run":"run-0-1b203d8c.webp","basic":"basic-0-e182487a.webp","ultimate":"ultimate-0-1de63a95.webp","hit":"hit-0-e3f6172e.webp","fall-die":"fall-die-0-fd625899.webp"},"detail":"detail-2fcc3635.webp"} |
| vfx | OK | 145s | vfx-basic: vfx-basic-b0ca5537.webp 300x169 x16 290344B<br>vfx-ultimate: vfx-ultimate-61d7eea6.webp 360x204 x24 474774B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes\assets\vfx\kinh-ho-yeu |
| sfx | OK | 2s | kinh-ho-yeu-basic               atk.mp4 0.74s +1.45s<br>kinh-ho-yeu-basic-hit        vfxatk.mp4 1.21s +1.03s<br>kinh-ho-yeu-ultimate           ulti.mp4 2.27s +0.75s<br>kinh-ho-yeu-ultimate-vfx    vfxulti.mp4 2.00s +1.02s<br>kinh-ho-yeu-hit                 hit.mp4 0.65s +0.67s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes\assets\audio\sfx\kinh- |
| sfx-source | OK | 2s | kinh-ho-yeu-basic          giữ tiếng clip<br>kinh-ho-yeu-basic-hit      giữ tiếng clip<br>kinh-ho-yeu-ultimate       giữ tiếng clip<br>kinh-ho-yeu-ultimate-vfx   giữ tiếng clip<br>kinh-ho-yeu-ultimate-hit   sb013  ← kho Kiếm Thế<br>kinh-ho-yeu-hit            giữ tiếng clip<br>kinh-ho-yeu-passive        sb014  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE  |
| portrait | OK | 1s | kinh-ho-yeu -> assets/characters/kinh-ho-yeu/portrait-b55325e3.webp 110126 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/kinh-ho-yeu/portrait-b55325e3.webp -> [50,20,10] |
| build | OK | 283s | [Luc Anh local speed] skip VFX duration |
| battle | OK | 92s | drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, run-0, detail; no JS errors |
| detail | OK | 19s | {"id":"kinh_ho_yeu","card":true,"stageId":"kinh_ho_yeu","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"kinh-ho-yeu/portrait-b55325e3.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":511,"animating":true}]} |
| frames | OK | 42s | kinh_ho_yeu: 30 frames / 2541.667ms (84.7ms per frame, from the page)<br>captured 30/30 frames in 63 polls<br>saved 30 frames (1 per authored frame, 84.7ms each) -> docs/qa/idle-anchor/frames/kinh_ho_yeu |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-kinh_ho_yeu.gif (30 frames, 85ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-kinh_ho_yeu.gif` and `docs/qa/kinh-ho-yeu/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
