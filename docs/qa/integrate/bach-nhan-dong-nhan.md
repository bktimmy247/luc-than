# Integrate bach-nhan-dong-nhan (hero_splus_bach_nhan_dong_nhan) — FAIL

- pack: `C:\lt\packs\_batch720\bach-nhan-dong-nhan\out\bach-nhan-dong-nhan-6state-20261120-153754`
- bundle: `C:\lt\packs\_batch720\bach-nhan-dong-nhan\bundle.json`
- date: 2026-11-20T08:44:57.818Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 317s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 2s |   ]<br>} |
| parity | OK | 5s | idle parity: bach-nhan-dong-nhan-6state-20261120-153754  vs  idle.mp4  (30 loop frames, scale 0.745299)<br>  left edge    video   85.0px (max 6.0)  atlas   79.0px (max 6.0)  x0.9  ok<br>  right edge   video   26.8px (max 3.0)  atlas   31.0px (max 3.0)  x1.2  ok<br>  body centre  video   46.2px (max 3.7)  atlas   45.0px (max 3.5)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.48, worst 1.86<br>  seam (last -> first): 2.10 = 1.42x median<br>  window: frames 11..67, silhouette IoU 0.9323<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 10s | {"slug":"bach-nhan-dong-nhan","body":201,"foot":203.1,"pivot":120,"clips":{"idle":"idle-0-f5d9aec5.webp","run":"run-0-b2fdc333.webp","basic":"basic-0-edae92ff.webp","ultimate":"ultimate-0-fdcfd620.webp","hit":"hit-0-244c84be.webp","fall-die":"fall-die-0-039264cb.webp"},"detail":"detail-e34146a8.webp"} |
| vfx | OK | 78s | vfx-basic: vfx-basic-062d6d54.webp 300x169 x16 344974B<br>vfx-ultimate: vfx-ultimate-4fe469dc.webp 360x254 x24 682930B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\bach-nhan-dong-nhan |
| sfx | OK | 2s | bach-nhan-dong-nhan-basic       atk.mp4 1.06s +0.69s<br>bach-nhan-dong-nhan-basic-hit   vfxatk.mp4 1.47s +1.60s<br>bach-nhan-dong-nhan-ultimate     ulti.mp4 2.29s +0.51s<br>bach-nhan-dong-nhan-ultimate-vfx  vfxulti.mp4 2.26s +1.38s<br>bach-nhan-dong-nhan-hit         hit.mp4 0.18s +0.63s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\asset |
| sfx-source | OK | 2s | bach-nhan-dong-nhan-basic  giữ tiếng clip<br>bach-nhan-dong-nhan-basic-hit giữ tiếng clip<br>bach-nhan-dong-nhan-ultimate giữ tiếng clip<br>bach-nhan-dong-nhan-ultimate-vfx giữ tiếng clip<br>bach-nhan-dong-nhan-ultimate-hit sl_fmdf_f  ← kho Kiếm Thế<br>bach-nhan-dong-nhan-hit    giữ tiếng clip<br>bach-nhan-dong-nhan-passive sl_bdmw_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixaba |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | bach-nhan-dong-nhan -> assets/characters/bach-nhan-dong-nhan/portrait-855df185.webp 135712 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/bach-nhan-dong-nhan/portrait-855df185.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\bach-nhan-dong-nhan-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/bach-nh |

Fix the failing step and re-run the same command.
