# Integrate khiet-dan (hero_splus_khiet_dan) — PASS

- pack: `C:\lt\packs\khiet-dan\out\khiet-dan-6state-20261129-153120`
- bundle: `C:\lt\packs\khiet-dan\bundle.json`
- date: 2026-11-29T09:19:29.337Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 3s | idle parity: khiet-dan-6state-20261129-153120  vs  idle.mp4  (30 loop frames, scale 0.517815)<br>  left edge    video   37.3px (max 4.1)  atlas   25.0px (max 2.0)  x0.7  ok<br>  right edge   video   19.7px (max 1.0)  atlas   24.0px (max 2.0)  x1.2  ok<br>  body centre  video   24.3px (max 2.6)  atlas   21.5px (max 2.0)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 3.08, worst 4.11<br>  seam (last -> first): 2.23 = 0.72x median<br>  window: frames 32..139, silhouette IoU 0.9628<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"khiet-dan","body":174,"foot":208.4,"pivot":120,"clips":{"idle":"idle-0-abd64cc3.webp","run":"run-0-915ef703.webp","basic":"basic-0-dad63db7.webp","ultimate":"ultimate-0-908e4232.webp","hit":"hit-0-7ad5f62f.webp","fall-die":"fall-die-0-c959be15.webp"},"detail":"detail-dd355eb6.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-dd8fa5f4.webp 300x169 x16 225764B<br>vfx-ultimate: vfx-ultimate-d1526f10.webp 202x360 x24 634744B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-khiet-dan\assets\vfx\khiet-dan |
| sfx | OK | 1s | khiet-dan-basic            C:\lt\packs\khiet-dan\clips-final\atk.mp4 1.64s +0.36s<br>khiet-dan-basic-hit          clip-3.mp4 1.23s +1.60s<br>khiet-dan-ultimate-vfx       clip-1.mp4 0.28s +1.60s<br>khiet-dan-ultimate-hit       clip-1.mp4 3.05s +1.08s<br>khiet-dan-hit              C:\lt\packs\khiet-dan\clips-final\hit.mp4 1.75s +0.50s<br>WARN ultimate: C:\lt\packs\khiet-dan\clips-final\ultimate.mp4  |
| sfx-source | OK | 1s | khiet-dan-basic            giữ tiếng clip<br>khiet-dan-basic-hit        giữ tiếng clip<br>khiet-dan-ultimate         cy_fjcx_c  ← kho Kiếm Thế<br>khiet-dan-ultimate-vfx     giữ tiếng clip<br>khiet-dan-ultimate-hit     giữ tiếng clip<br>khiet-dan-hit              giữ tiếng clip<br>khiet-dan-passive          em_chpd_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)<br>SFX |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | khiet-dan -> assets/characters/khiet-dan/portrait-94a75abb.webp 183290 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/khiet-dan/portrait-94a75abb.webp -> [54,24,16] |
| build | OK | 247s | [Luc Anh local speed] skip VFX duration |
| test | OK | 354s | baseline 2791/1 (names 1) -> candidate 2817/1 (names 1); new 0, fixed 0<br>TEST GATE PASS |
| battle | OK | 83s | drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, fall-die-0, run-0, detail; no JS errors |
| detail | OK | 16s | {"id":"khiet_dan","card":true,"stageId":"khiet_dan","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"khiet-dan/portrait-94a75abb.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":743,"animating":true}]} |
| frames | OK | 18s | khiet_dan: 30 frames / 4500ms (150.0ms per frame, from the page)<br>captured 30/30 frames in 65 polls<br>saved 30 frames (1 per authored frame, 150.0ms each) -> docs/qa/idle-anchor/frames/khiet_dan |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-khiet_dan.gif (30 frames, 150ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-khiet_dan.gif` and `docs/qa/khiet-dan/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).

## Ghi chú tích hợp (owner duyệt 29/11/2026)

**Mapping chốt** (`C:\lt\packs\khiet-dan\MAPPING-PROPOSAL.md`):
idle=clip-7, run=clip-5, atk=clip-4, hit=clip-8, die=clip-6, ulti=clip-2; VFX atk=clip-3, VFX ulti=clip-1.

**Clip dọc duy nhất (clip-2, 720x1280)** đưa về khung chung bằng ffmpeg:
`scale=655:1165` (0,910) rồi overlay lên `color=0x00FF00 1280x840` tại `x=312:y=-88`
→ nhân vật cao 656 px (idle 661-674 px), đủ thân, không méo; hiệu ứng băng lên tới y≈18 vẫn trong khung.
Bản pack dùng: `C:\lt\packs\khiet-dan\clips-final\` (idle/run/atk/hit/die/ultimate).

**VFX**: `--no-vfx` KHÔNG dùng. `key_vfx.py` tách nền clip-3 (vfx-basic 300x169 x16)
và clip-1 dọc (vfx-ultimate 202x360 x24). SFX: 5 cue cắt từ clip + 2 cue kho Kiếm Thế
(`cy_fjcx_c` ultimate, `em_chpd_c` passive), 0 thiếu.

**Sửa tay bắt buộc (theo chuẩn)**:
- `hero.json` → `battle.drawOnTop: true` (chuẩn: tướng cận chiến có `lunge` phải khai; scaffold không tự thêm).
- `tests/legacy-skill-map.test.mjs`: thêm `khiet_dan` vào danh sách id chốt (sau `khaos`) — fixture baseline cũ không có tướng mới.
- `ROSTER_PORTRAIT_LANDMARKS['assets/characters/khiet-dan/portrait-*.webp'] = [54,24,16]`.

**Icon kỹ năng: owner hoãn** (yêu cầu làm lại cách khác) → không vẽ seal.
`node scripts/qa-hero-detail-frame.mjs --only khiet_dan` vì thế **FAIL đúng 1 lý do**:
`seal not loaded img: basic (letter "B"); ultimate ("K"); passive ("S")`.
Các số khác của khung chi tiết đạt: foot gap 0.01px, silhouette gap -3.45px, title 16.53px, idle canvas 480x440 animate.

**Kiểm tra**:
- hero-doctor: PASS (`khiet_dan: clips 8, peakPageMiB 6.7, cues 6`).
- build: `build-static.mjs` exit 0, dist ghi xong.
- test: `node --test --test-concurrency=1 tests/*.test.mjs` → 2817 pass / 1 fail, fail duy nhất là
  `EPERM hv-lossless-*` (file Temp bị khoá trên Windows, lỗi môi trường có sẵn).
- QA trận: battle-pipeline drew hit-0, basic-0, vfx-basic, ultimate-0, vfx-ultimate, fall-die-0, run-0, detail; 0 JS errors.
- Ảnh màn chi tiết: `tmp/khiet-dan-detail.png` (390x844). 8 clip soát: `tmp/khiet-dan-final-*.mp4` (H.264, <8MB).
