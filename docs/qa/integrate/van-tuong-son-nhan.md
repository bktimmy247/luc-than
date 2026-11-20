# Integrate van-tuong-son-nhan (hero_splus_van_tuong_son_nhan) — FAIL

- pack: `C:\lt\packs\_batch720\van-tuong-son-nhan\out\van-tuong-son-nhan-6state-20261120-202742`
- bundle: `C:\lt\packs\_batch720\van-tuong-son-nhan\bundle.json`
- date: 2026-11-20T13:39:28.734Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 633s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 4s |   ]<br>} |
| parity | OK | 7s | idle parity: van-tuong-son-nhan-6state-20261120-202742  vs  idle.mp4  (30 loop frames, scale 0.75043)<br>  left edge    video    7.5px (max 1.5)  atlas    6.0px (max 1.0)  x0.8  ok<br>  right edge   video  295.7px (max 61.5)  atlas  160.0px (max 65.0)  x0.5  ok<br>  body centre  video  148.6px (max 30.8)  atlas   81.0px (max 32.5)  x0.5  ok<br>IDLE PARITY PASS |
| seam | OK | 9s |   step between packed frames: median 1.96, worst 3.33<br>  seam (last -> first): 2.29 = 1.17x median<br>  window: frames 6..68, silhouette IoU 0.9078<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 26s | {"slug":"van-tuong-son-nhan","body":201,"foot":212,"pivot":120,"clips":{"idle":"idle-0-dfd863ed.webp","run":"run-0-cca462b1.webp","basic":"basic-0-0632d2cf.webp","ultimate":"ultimate-0-9fa39b02.webp","hit":"hit-0-7d049e7b.webp","fall-die":"fall-die-0-6e93395c.webp"},"detail":"detail-74f5906c.webp"} |
| vfx | OK | 18s | vfx-basic: vfx-basic-267a52bc.webp 300x169 x16 303100B<br>vfx-ultimate: vfx-ultimate-b7ac03a6.webp 360x211 x24 427430B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\van-tuong-son-nhan |
| sfx | OK | 2s | van-tuong-son-nhan-basic        atk.mp4 2.28s +1.03s<br>van-tuong-son-nhan-basic-hit   vfxatk.mp4 2.19s +1.60s<br>van-tuong-son-nhan-ultimate-vfx  vfxulti.mp4 2.00s +1.60s<br>van-tuong-son-nhan-hit          hit.mp4 0.78s +0.41s<br>WARN ultimate: no sound event in ulti.mp4<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 4 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\van |
| sfx-source | OK | 4s | van-tuong-son-nhan-basic   giữ tiếng clip<br>van-tuong-son-nhan-basic-hit giữ tiếng clip<br>van-tuong-son-nhan-ultimate kl_axxf_c  ← kho Kiếm Thế<br>van-tuong-son-nhan-ultimate-vfx giữ tiếng clip<br>van-tuong-son-nhan-ultimate-hit kl_axxf_f  ← kho Kiếm Thế<br>van-tuong-son-nhan-hit     giữ tiếng clip<br>van-tuong-son-nhan-passive kl_bdbq_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (4 từ clip, 3 kho, 0  |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | van-tuong-son-nhan -> assets/characters/van-tuong-son-nhan/portrait-b109bffc.webp 134744 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/van-tuong-son-nhan/portrait-b109bffc.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\van-tuong-son-nhan-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/van-tuong |

Fix the failing step and re-run the same command.
