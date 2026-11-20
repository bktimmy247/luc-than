# Integrate cot-luan-thiet-nu (hero_splus_cot_luan_thiet_nu) — FAIL

- pack: `C:\lt\packs\_batch720\cot-luan-thiet-nu\out\cot-luan-thiet-nu-6state-20261120-172400`
- bundle: `C:\lt\packs\_batch720\cot-luan-thiet-nu\bundle.json`
- date: 2026-11-20T10:35:15.154Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 603s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 3s | idle parity: cot-luan-thiet-nu-6state-20261120-172400  vs  idle.mp4  (30 loop frames, scale 0.702093)<br>  left edge    video    5.6px (max 1.4)  atlas    4.0px (max 1.0)  x0.7  ok<br>  right edge   video   11.2px (max 1.4)  atlas    7.0px (max 1.0)  x0.6  ok<br>  body centre  video    8.4px (max 0.7)  atlas    5.5px (max 0.5)  x0.7  ok<br>IDLE PARITY PASS |
| seam | OK | 8s |   step between packed frames: median 2.59, worst 4.29<br>  seam (last -> first): 2.15 = 0.83x median<br>  window: frames 3..72, silhouette IoU 0.9157<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 29s | {"slug":"cot-luan-thiet-nu","body":151,"foot":181.5,"pivot":120,"clips":{"idle":"idle-0-3f4b91f5.webp","run":"run-0-2f00933c.webp","basic":"basic-0-069b859b.webp","ultimate":"ultimate-0-071e1d7f.webp","hit":"hit-0-6899ccde.webp","fall-die":"fall-die-0-ac88a23e.webp"},"detail":"detail-2f40a171.webp"} |
| vfx | OK | 19s | vfx-basic: vfx-basic-93c9a6c5.webp 300x166 x16 199438B<br>vfx-ultimate: vfx-ultimate-d604f359.webp 360x202 x24 583116B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\cot-luan-thiet-nu |
| sfx | OK | 2s | cot-luan-thiet-nu-basic         atk.mp4 1.47s +0.94s<br>cot-luan-thiet-nu-basic-hit   vfxatk.mp4 1.97s +1.53s<br>cot-luan-thiet-nu-ultimate     ulti.mp4 1.30s +0.76s<br>cot-luan-thiet-nu-ultimate-vfx  vfxulti.mp4 1.96s +1.40s<br>cot-luan-thiet-nu-hit           hit.mp4 0.31s +0.46s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audi |
| sfx-source | OK | 3s | cot-luan-thiet-nu-basic    giữ tiếng clip<br>cot-luan-thiet-nu-basic-hit giữ tiếng clip<br>cot-luan-thiet-nu-ultimate giữ tiếng clip<br>cot-luan-thiet-nu-ultimate-vfx giữ tiếng clip<br>cot-luan-thiet-nu-ultimate-hit sl_fmdf_f  ← kho Kiếm Thế<br>cot-luan-thiet-nu-hit      giữ tiếng clip<br>cot-luan-thiet-nu-passive  sl_bdmw_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiế |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | cot-luan-thiet-nu -> assets/characters/cot-luan-thiet-nu/portrait-79a0fca2.webp 138424 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/cot-luan-thiet-nu/portrait-79a0fca2.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\cot-luan-thiet-nu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/cot-luan-th |

Fix the failing step and re-run the same command.
