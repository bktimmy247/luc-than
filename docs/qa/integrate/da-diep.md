# Integrate da-diep (hero_splus_da_diep) — FAIL

- pack: `C:\lt\packs\da-diep\out\da-diep-6state-20261202-225020`
- bundle: `C:\lt\packs\da-diep\bundle.json`
- date: 2026-12-02T16:06:59.695Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 360s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: da-diep-6state-20261202-225020  vs  idle.mp4  (30 loop frames, scale 0.566234)<br>  left edge    video   45.3px (max 3.4)  atlas   44.0px (max 3.0)  x1.0  ok<br>  right edge   video   22.6px (max 1.1)  atlas   22.0px (max 2.0)  x1.0  ok<br>  body centre  video   13.6px (max 1.1)  atlas   12.0px (max 1.0)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 2.10, worst 2.75<br>  seam (last -> first): 0.70 = 0.33x median<br>  window: frames 13..100, silhouette IoU 0.9831<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 10s | {"slug":"da-diep","body":193,"foot":204.1,"pivot":120,"clips":{"idle":"idle-0-a64fbdc2.webp","run":"run-0-dea03ab1.webp","basic":"basic-0-06e92fca.webp","ultimate":"ultimate-0-0df91255.webp","hit":"hit-0-84b1421d.webp","fall-die":"fall-die-0-195a543b.webp"},"detail":"detail-e322321d.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-7a9710ad.webp 300x173 x16 137582B<br>vfx-ultimate: vfx-ultimate-c5569f9e.webp 360x203 x24 425100B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-da-diep\assets\vfx\da-diep |
| sfx | OK | 1s | da-diep-basic                   atk.mp4 2.14s +1.48s<br>da-diep-basic-hit          vfxsfx-atk.mp4 2.07s +1.22s<br>da-diep-ultimate               ulti.mp4 3.63s +1.30s<br>da-diep-ultimate-vfx       vfxsfx-ulti.mp4 1.23s +1.32s<br>da-diep-ultimate-hit       vfxsfx-ulti.mp4 3.68s +1.10s<br>da-diep-hit                     hit.mp4 1.26s +0.43s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-da-diep\assets\audi |
| sfx-source | OK | 0s | da-diep-basic              giữ tiếng clip<br>da-diep-basic-hit          giữ tiếng clip<br>da-diep-ultimate           giữ tiếng clip<br>da-diep-ultimate-vfx       giữ tiếng clip<br>da-diep-ultimate-hit       giữ tiếng clip<br>da-diep-hit                giữ tiếng clip<br>da-diep-passive            sb013  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE PASS |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   none declared<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | da-diep -> assets/characters/da-diep/portrait-09899746.webp 202376 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/da-diep/portrait-09899746.webp -> [51,27,9] |
| build | OK | 238s | [Luc Anh local speed] skip VFX duration |
| test | **FAIL** | 372s | baseline 2912/20 (names 20) -> candidate 2925/21 (names 21); new 1, fixed 0<br>  NEW FAIL: tests/hero-portrait-frame.test.mjs:23:1#1 :: every authored hero avatar is the same 569x446 frame, lossless and hash-named<br>TEST GATE FAIL |

Fix the failing step and re-run the same command.


## 2026-12-03 — vì sao "không thấy Dạ Diệp trong game"

**Nguyên nhân (bằng chứng):** video/QA trước chạy server tĩnh ở `:18091` nhưng server đó
đang phục vụ `C:\lt\luc-than-main\dist` (bản main, 2.505.905 byte, không có `da_diep`),
không phải `C:\lt\wt-da-diep\dist`. Vì vậy đơn vị `p-da_diep` rơi vào nhánh tướng legacy
(`sourceId` không khớp `hero_splus_da_diep`), bị vẽ bằng token chung và
`__hvPerformAction3qAdapter` ném `ReferenceError: commonVfxPhase is not defined`.

**Sau khi trỏ đúng dist của nhánh:**
- Đội hình có `p-da_diep` → `sourceId: hero_splus_da_diep`, slot 0, y 340, HP 980.
- `__HV_AUTHORED_WARM = { heroes: ['da_diep','hoa_tinh_lan'] }`; atlas
  `authored:assets/characters/da-diep/idle-0-a64fbdc2.webp` load OK (6,7 MiB).
- Không còn lỗi console/404 (chỉ favicon.ico).

**Bằng chứng quay lại (x1, 1280×720, 26 s):**
`projects/luc-than-vfx-timing/proof/da-diep/da-diep-battle-x1.mp4`
- 3,7 s: lao tới hàng trước (x 535 → 1008) rồi quay về 535.
- 16,8 s: `Vạn Nhãn Huyết Điệp` (energy 100 → 40), cánh bung + bướm máu xoáy, AoE đỏ-hồng.
- Ảnh: `da-diep-at-target.png`, `da-diep-vs-htl-size.png` (Dạ Diệp + Hoả Tinh Lân cùng
  hàng trước, idle, không crop).

Script `scripts/qa-da-diep-proof.mjs` nay tự kiểm tra `battle.html` được phục vụ có
`hero_splus_da_diep` trước khi quay (chặn tái diễn việc quay nhầm build).

**Gate:** build sạch; `node --test` 2946 test, 20 fail — đúng baseline của main.
