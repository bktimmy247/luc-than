# Integrate tho-a (hero_splus_tho_a) — PASS

- pack: `C:\lt\packs\tho-a\out\tho-a-6state-20261129-153844`
- bundle: `C:\lt\packs\tho-a\bundle.json`
- date: 2026-11-29T09:09:55.029Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: tho-a-6state-20261129-153844  vs  idle.mp4  (30 loop frames, scale 0.59726)<br>  left edge    video   33.4px (max 2.4)  atlas   33.0px (max 3.0)  x1.0  ok<br>  right edge   video   34.6px (max 2.4)  atlas   35.0px (max 3.0)  x1.0  ok<br>  body centre  video   23.3px (max 1.8)  atlas   25.0px (max 2.0)  x1.1  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 3.58, worst 5.50<br>  seam (last -> first): 2.00 = 0.56x median<br>  window: frames 67..143, silhouette IoU 0.9555<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"tho-a","body":193,"foot":201,"pivot":120,"clips":{"idle":"idle-0-a3138f2a.webp","run":"run-0-e9358b1b.webp","basic":"basic-0-c64b1921.webp","ultimate":"ultimate-0-68d5098e.webp","hit":"hit-0-23020436.webp","fall-die":"fall-die-0-c249ad95.webp"},"detail":"detail-fdef8aae.webp"} |
| vfx | OK | 15s | vfx-basic: vfx-basic-8ff01800.webp 300x230 x16 483182B<br>vfx-ultimate: vfx-ultimate-92ec8927.webp 360x202 x24 549718B<br>vfx-passive: vfx-passive-ef38fcc4.webp 276x300 x16 465060B<br>KEY VFX PASS: 3 atlas -> C:\lt\wt-tho-a\assets\vfx\tho-a |
| sfx | OK | 1s | tho-a-basic                     atk.mp4 4.64s +0.58s<br>tho-a-ultimate             ultimate.mp4 0.87s +0.42s<br>tho-a-ultimate-vfx          vfxulti.mp4 1.07s +0.88s<br>tho-a-ultimate-hit          vfxulti.mp4 2.50s +0.74s<br>tho-a-passive              vfxpassive.mp4 2.54s +1.11s<br>WARN basic-hit: vfxatk.mp4 has no audio track<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 5 cues -> C: |
| sfx-source | OK | 1s | tho-a-basic                giữ tiếng clip<br>tho-a-basic-hit            kl_axxf_f  ← kho Kiếm Thế<br>tho-a-ultimate             giữ tiếng clip<br>tho-a-ultimate-vfx         giữ tiếng clip<br>tho-a-ultimate-hit         giữ tiếng clip<br>tho-a-hit                  kl_axxf_c  ← kho Kiếm Thế<br>tho-a-passive              giữ tiếng clip<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)<br>SFX |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | tho-a -> assets/characters/tho-a/portrait-53be85a2.webp 181982 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/tho-a/portrait-53be85a2.webp -> [66,32,16] |
| build | OK | 244s | [Luc Anh local speed] skip VFX duration |
| test | OK | 352s | baseline 2791/1 (names 1) -> candidate 2814/1 (names 1); new 0, fixed 0<br>TEST GATE PASS |
| battle | OK | 83s | drew hit-0, basic-0, ultimate-0, fall-die-0; no JS errors |
| detail | OK | 16s | {"id":"tho_a","card":true,"stageId":"tho_a","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"tho-a/portrait-53be85a2.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":754,"animating":true}]} |
| frames | OK | 16s | tho_a: 30 frames / 3208.333ms (106.9ms per frame, from the page)<br>captured 30/30 frames in 46 polls<br>saved 30 frames (1 per authored frame, 106.9ms each) -> docs/qa/idle-anchor/frames/tho_a |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-tho_a.gif (30 frames, 107ms each = one full loop) |

Evidence: `docs/qa/idle-anchor/detail-tho_a.gif` and `docs/qa/tho-a/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).

## Owner chốt mapping (29/11/2026 15:27) — dùng cho pack này

| state | nguồn | xử lý |
|---|---|---|
| idle | clip-4 | nguyên clip (loop 67..143, seam 0.56x) |
| run | clip-3 | nguyên clip |
| hit | clip-5 | nguyên clip |
| fall-die | clip-1 | cắt bỏ mọi frame trước cú ngã: giữ từ 2.750s (frame 66) → hết clip, 30 frame |
| atk | clip-10 | nguyên clip: nhảy lên ném 3 mũi giáo (3 hit) |
| ultimate | clip-8 | cắt bỏ phần có vật bắn tới: giữ 0 → 1.300s (đến lúc khuỵu gối), 32 frame |
| vfx-basic | clip-10 @1.05s +0.70s | 3 mũi giáo găm vào mục tiêu |
| vfx-ultimate | clip-9 | mưa giáo đâm chéo xuống hàng trước địch |
| vfx-passive | clip-6, LẬT NGANG (hflip) | khiên tròn bung sáng (hướng khiên ngược lại) |

- Bỏ clip-2 và clip-7 (không dùng).
- File giao cho owner: `workspace-main/tmp/tho-a-final-<name>.mp4` (6 state + 3 VFX, 1280x720, ≤1.9 MB mỗi file).

## Cơ chế (brief `C:\lt\briefs\tho-a.json`, đã cập nhật theo lệnh owner)

- Đánh thường: **3 mũi giáo** (3 hit, 0.3 công mỗi mũi = 90%), kèm khiên 8% máu tối đa bản thân 2 lượt (effect khai báo).
- Tuyệt kỹ: **chỉ hàng trước địch**, sát thương **chuẩn** (bỏ giáp) = **12% máu tối đa từng mục tiêu** → địch nhiều máu ăn nhiều; sau đó **khiên 12% máu tối đa cho hàng trước phe mình**, 2 lượt.
- Engine đã có: `pctMaxHp` (sát thương theo % máu người nhận) và `type:'true'` (bỏ giáp) — dùng đúng key, không thêm cơ chế mới.
- **Hàng trước**: brief chỉ cho `target` = `enemy | aoe_enemy` (không có khoá "hàng"), nên hàng do
  `AUTHORED_HIT.tho_a` + 1 dòng `if(k==='tho_a')return enemyFront;` trong `authoredTargets` chọn, dùng chính
  helper `front()`/`slot 0..5` của engine (đúng chỗ các tướng khác: tich_dao, co_nuong, tam_nuong...).
  **Cần owner xác nhận** nếu muốn giữ nguyên một dòng này.
- Test riêng: `tests/tho-a.test.mjs` (3 hit, hàng trước, 12% maxHP, bỏ giáp, khiên hàng trước) — 6/6 PASS.

## Icon kỹ năng

Owner 15:21 29/11: **không vẽ icon** (sẽ làm lại cách khác) → không có `assets/ui/skill-seals/tho_a/`,
không có `assets/ui/skills/tho-a-*.webp`, không đăng ký `VC_HERO_PROFILES`.
`qa-hero-detail-frame.mjs --only tho_a`: khung đo PASS (foot gap 0.02px, silhouette gap -3.09px, title text 16.53px,
height 36.667%); **FAIL duy nhất** ở 3 seal đang dùng chữ cái dự phòng (basic "T", ultimate "S", passive "T") —
đúng như lệnh bỏ icon, sẽ hết khi owner chốt cách vẽ icon mới.

## Gate

- hero-doctor: **PASS** (tho_a: 6 clip state + 3 VFX, 6 cue).
- build-static: **PASS** (244s, HERO DOCTOR PASS trong build).
- test: **2814 pass / 1 fail** — đúng 1 fail cũ của baseline (`EPERM loading-lossless`), new 0/fixed 0.
  `tests/legacy-skill-map.test.mjs` được thêm `tho_a` vào danh sách hero-id hard-code.
- battle QA: basic-0, ultimate-0, hit-0, fall-die-0 được vẽ, 0 lỗi JS.
- Ảnh màn chi tiết: `workspace-main/tmp/tho-a-detail.png` (840x1800).
