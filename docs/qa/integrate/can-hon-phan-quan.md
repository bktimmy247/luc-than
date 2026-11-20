# Integrate can-hon-phan-quan (hero_splus_can_hon_phan_quan) — FAIL

- pack: `C:\lt\packs\_batch720\can-hon-phan-quan\out\can-hon-phan-quan-6state-20261120-155723`
- bundle: `C:\lt\packs\_batch720\can-hon-phan-quan\bundle.json`
- date: 2026-11-20T09:08:43.223Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 598s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 5s |   ]<br>} |
| parity | OK | 11s | idle parity: can-hon-phan-quan-6state-20261120-155723  vs  idle.mp4  (30 loop frames, scale 0.680187)<br>  left edge    video   74.8px (max 6.8)  atlas   99.0px (max 19.0)  x1.3  ok<br>  right edge   video   62.6px (max 5.4)  atlas    8.0px (max 1.0)  x0.1  ok<br>  body centre  video   40.1px (max 4.8)  atlas   49.5px (max 9.5)  x1.2  ok<br>IDLE PARITY PASS |
| seam | OK | 6s |   step between packed frames: median 3.09, worst 4.60<br>  seam (last -> first): 2.05 = 0.66x median<br>  window: frames 4..96, silhouette IoU 0.9559<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 29s | {"slug":"can-hon-phan-quan","body":179,"foot":203,"pivot":136,"clips":{"idle":"idle-0-5ed8ee8f.webp","run":"run-0-226c4cc5.webp","basic":"basic-0-b2e469b0.webp","ultimate":"ultimate-0-9e600cbf.webp","hit":"hit-0-344e577d.webp","fall-die":"fall-die-0-d3d4c2cd.webp"},"detail":"detail-b26b70fa.webp"} |
| vfx | OK | 22s | vfx-basic: vfx-basic-7092225c.webp 300x174 x16 277750B<br>vfx-ultimate: vfx-ultimate-9dd1eb1d.webp 360x256 x24 644288B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\can-hon-phan-quan |
| sfx | OK | 2s | can-hon-phan-quan-basic         atk.mp4 2.40s +0.87s<br>can-hon-phan-quan-basic-hit   vfxatk.mp4 2.97s +0.97s<br>can-hon-phan-quan-ultimate     ulti.mp4 2.44s +0.67s<br>can-hon-phan-quan-ultimate-vfx  vfxulti.mp4 2.25s +0.96s<br>can-hon-phan-quan-ultimate-hit  vfxulti.mp4 3.10s +0.93s<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\can |
| sfx-source | OK | 3s | can-hon-phan-quan-basic    giữ tiếng clip<br>can-hon-phan-quan-basic-hit giữ tiếng clip<br>can-hon-phan-quan-ultimate giữ tiếng clip<br>can-hon-phan-quan-ultimate-vfx giữ tiếng clip<br>can-hon-phan-quan-ultimate-hit giữ tiếng clip<br>can-hon-phan-quan-hit      tr_bsqf_c  ← kho Kiếm Thế<br>can-hon-phan-quan-passive  tr_cyrx_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiế |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | can-hon-phan-quan -> assets/characters/can-hon-phan-quan/portrait-6a6672c1.webp 150210 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/can-hon-phan-quan/portrait-6a6672c1.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\can-hon-phan-quan-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/can-hon-pha |

Fix the failing step and re-run the same command.
