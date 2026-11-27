# Integrate hoa-tinh-lan (hero_splus_hoa_tinh_lan) — FAIL

- pack: `C:\lt\packs\hoa-tinh-lan\out\hoa-tinh-lan-6state-20261127-080611`
- bundle: `C:\lt\packs\hoa-tinh-lan\bundle.json`
- date: 2026-11-27T02:34:29.919Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: hoa-tinh-lan-6state-20261127-080611  vs  idle.mp4  (30 loop frames, scale 0.554707)<br>  left edge    video   20.0px (max 2.2)  atlas   14.0px (max 2.0)  x0.7  ok<br>  right edge   video   33.3px (max 2.2)  atlas   43.0px (max 6.0)  x1.3  ok<br>  body centre  video   15.5px (max 1.7)  atlas   22.5px (max 3.5)  x1.4  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 3.03, worst 4.28<br>  seam (last -> first): 1.86 = 0.61x median<br>  window: frames 17..96, silhouette IoU 0.9666<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 10s | {"slug":"hoa-tinh-lan","body":171,"foot":200,"pivot":120,"clips":{"idle":"idle-0-ac999964.webp","run":"run-0-a7906488.webp","basic":"basic-0-69009757.webp","ultimate":"ultimate-0-a6a4db5b.webp","hit":"hit-0-e8035b52.webp","fall-die":"fall-die-0-bd5727f3.webp"},"detail":"detail-c3195899.webp"} |
| vfx | OK | 0s | skipped (--no-vfx): attack VFX is baked into the state clips |
| sfx | OK | 1s | hoa-tinh-lan-basic              atk.mp4 2.44s +1.59s<br>hoa-tinh-lan-ultimate      ultimate.mp4 4.19s +1.20s<br>WARN basic-hit: no vfx-basic clip<br>WARN ultimate-vfx: no vfx-ultimate clip<br>WARN ultimate-hit: no vfx-ultimate clip<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 2 cues -> C:\lt\luc-than-main\assets\audio\sfx\hoa-tinh-lan |
| sfx-source | OK | 2s | hoa-tinh-lan-basic         giữ tiếng clip<br>hoa-tinh-lan-basic-hit     tr_tsth_f  ← kho Kiếm Thế<br>hoa-tinh-lan-ultimate      giữ tiếng clip<br>hoa-tinh-lan-ultimate-vfx  tr_twlx_f  ← kho Kiếm Thế<br>hoa-tinh-lan-ultimate-hit  tr_tzly_f  ← kho Kiếm Thế<br>hoa-tinh-lan-hit           tr_bsqf_c  ← kho Kiếm Thế<br>hoa-tinh-lan-passive       tr_cyrx_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (2 từ clip,  |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | hoa-tinh-lan -> assets/characters/hoa-tinh-lan/portrait-cb7cc18e.webp 153046 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/hoa-tinh-lan/portrait-cb7cc18e.webp -> [50,27,22] |
| build | OK | 242s | [Luc Anh local speed] skip VFX duration |
| test | OK | 346s | baseline 2791/1 (names 1) -> candidate 2791/1 (names 1); new 0, fixed 0<br>TEST GATE PASS |
| battle | OK | 83s | drew hit-0, basic-0, ultimate-0, fall-die-0, run-0, detail; no JS errors |
| detail | OK | 16s | {"id":"hoa_tinh_lan","card":true,"stageId":"hoa_tinh_lan","canvases":[{"id":"authoredDetailIdle","w":480,"h":440,"vis":true}],"imgs":[{"src":"hoa-tinh-lan/portrait-cb7cc18e.webp","vis":false}],"live":[{"id":"authoredDetailIdle","opaque":641,"animating":true}]} |
| frames | OK | 17s | hoa_tinh_lan: 30 frames / 3333.333ms (111.1ms per frame, from the page)<br>captured 30/30 frames in 52 polls<br>saved 30 frames (1 per authored frame, 111.1ms each) -> docs/qa/idle-anchor/frames/hoa_tinh_lan |
| evidence | OK | 0s | docs/qa/idle-anchor/detail-hoa_tinh_lan.gif (30 frames, 111ms each = one full loop) |
| deliver | OK | 8s | To https://github.com/bktimmy247/luc-than.git<br> * [new branch]        HEAD -> feat/hoa-tinh-lan |
| pr | **FAIL** | 1s | failed to run git: 'merge' is not recognized as an internal or external command,<br>operable program or batch file. |

Fix the failing step and re-run the same command.

PR #452 opened 27/11 -- https://github.com/bktimmy247/luc-than/pull/452 (gh pr create succeeded after fixing PATH so gh invokes real git.exe instead of depot_tools git.bat; commit ddc01227 already pushed to feat/hoa-tinh-lan)

PR #452 merged 10:13 27/11 (2792/2792 tests pass; job fail duy nhất do artifact quota). Squash commit 456de5af on main.
