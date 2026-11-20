# Integrate ho-lo-thon-thien-dong (hero_splus_ho_lo_thon_thien_dong) — FAIL

- pack: `C:\lt\packs\_batch720\ho-lo-thon-thien-dong\out\ho-lo-thon-thien-dong-6state-20261121-005519`
- bundle: `C:\lt\packs\_batch720\ho-lo-thon-thien-dong\bundle.json`
- date: 2026-11-20T17:59:37.567Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 3s | idle parity: ho-lo-thon-thien-dong-6state-20261121-005519  vs  idle.mp4  (30 loop frames, scale 0.688784)<br>  left edge    video   33.1px (max 2.8)  atlas   26.0px (max 3.0)  x0.8  ok<br>  right edge   video   68.9px (max 5.5)  atlas   80.0px (max 7.0)  x1.2  ok<br>  body centre  video   34.4px (max 3.4)  atlas   41.0px (max 3.5)  x1.2  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 2.80, worst 4.38<br>  seam (last -> first): 4.06 = 1.45x median<br>  window: frames 1..96, silhouette IoU 0.9125<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 10s | {"slug":"ho-lo-thon-thien-dong","body":183,"foot":198.7,"pivot":140,"clips":{"idle":"idle-0-d9662f98.webp","run":"run-0-2b7db60a.webp","basic":"basic-0-2752050f.webp","ultimate":"ultimate-0-813b8a8a.webp","hit":"hit-0-daea8fde.webp","fall-die":"fall-die-0-d7e4e366.webp"},"detail":"detail-eab97b62.webp"} |
| vfx | OK | 11s | vfx-basic: vfx-basic-9a02c5f9.webp 300x169 x16 315414B<br>vfx-ultimate: vfx-ultimate-440404c1.webp 360x259 x24 667708B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\ho-lo-thon-thien-dong |
| sfx | OK | 1s | ho-lo-thon-thien-dong-basic      atk.mp4 2.32s +0.39s<br>ho-lo-thon-thien-dong-basic-hit   vfxatk.mp4 2.27s +0.80s<br>ho-lo-thon-thien-dong-ultimate     ulti.mp4 3.27s +0.37s<br>ho-lo-thon-thien-dong-ultimate-vfx  vfxulti.mp4 1.11s +0.82s<br>ho-lo-thon-thien-dong-ultimate-hit  vfxulti.mp4 2.77s +0.87s<br>ho-lo-thon-thien-dong-hit       hit.mp4 0.51s +0.42s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-3 |
| sfx-source | OK | 0s | ho-lo-thon-thien-dong-basic giữ tiếng clip<br>ho-lo-thon-thien-dong-basic-hit giữ tiếng clip<br>ho-lo-thon-thien-dong-ultimate giữ tiếng clip<br>ho-lo-thon-thien-dong-ultimate-vfx giữ tiếng clip<br>ho-lo-thon-thien-dong-ultimate-hit giữ tiếng clip<br>ho-lo-thon-thien-dong-hit  giữ tiếng clip<br>ho-lo-thon-thien-dong-passive kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixaba |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | ho-lo-thon-thien-dong -> assets/characters/ho-lo-thon-thien-dong/portrait-46b2c2f1.webp 110186 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/ho-lo-thon-thien-dong/portrait-46b2c2f1.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\ho-lo-thon-thien-dong-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/h |

Fix the failing step and re-run the same command.
