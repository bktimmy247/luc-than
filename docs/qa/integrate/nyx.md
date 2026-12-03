# Integrate nyx (hero_splus_nyx) — PASS

- pack: `C:\lt\packs\nyx\out\nyx-6state-20261202-223249`
- bundle: `C:\lt\packs\nyx\bundle.json`
- date: 2026-12-02T15:38:07.460Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 300s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: nyx-6state-20261202-223249  vs  idle.mp4  (30 loop frames, scale 0.566234)<br>  left edge    video   74.7px (max 9.1)  atlas   76.0px (max 9.0)  x1.0  ok<br>  right edge   video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  body centre  video   37.4px (max 4.5)  atlas   38.0px (max 4.5)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 2.94, worst 7.61<br>  seam (last -> first): 3.13 = 1.07x median<br>  window: frames 37..134, silhouette IoU 0.9416<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 8s | {"slug":"nyx","body":185,"foot":204.1,"pivot":120,"clips":{"idle":"idle-0-cf308076.webp","run":"run-0-19e88fa9.webp","basic":"basic-0-c5c2ad47.webp","ultimate":"ultimate-0-73a581d0.webp","hit":"hit-0-ef118052.webp","fall-die":"fall-die-0-dc1e1db5.webp"},"detail":"detail-62a530f4.webp"} |
| vfx | OK | 0s | skipped (--no-vfx): attack VFX is baked into the state clips |
| sfx | OK | 1s | nyx-basic                       atk.mp4 2.29s +0.52s<br>nyx-ultimate                   ulti.mp4 3.98s +1.19s<br>nyx-hit                         hit.mp4 1.14s +0.53s<br>WARN basic-hit: no vfx-basic clip<br>WARN ultimate-vfx: no vfx-ultimate clip<br>WARN ultimate-hit: no vfx-ultimate clip<br>EXTRACT SFX PASS: 3 cues -> C:\lt\wt-nyx\assets\audio\sfx\nyx |
| sfx-source | OK | 1s | nyx-basic                  giữ tiếng clip<br>nyx-basic-hit              cy_bhcs_f  ← kho Kiếm Thế<br>nyx-ultimate               giữ tiếng clip<br>nyx-ultimate-vfx           cy_bxxz_f  ← kho Kiếm Thế<br>nyx-ultimate-hit           cy_bzwy_f  ← kho Kiếm Thế<br>nyx-hit                    giữ tiếng clip<br>nyx-passive                cy_bhcs_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (3 từ clip, 4 kho, 0 pi |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | nyx -> assets/characters/nyx/portrait-b3446a9d.webp 129530 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/nyx/portrait-b3446a9d.webp -> [64,27,16] |
| stop-before-build | OK | 0s | per-hero gates done; build/test/battle run once for the batch |

Evidence: `docs/qa/idle-anchor/detail-nyx.gif` and `docs/qa/nyx/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
