# Integrate bich-diep-thuyen-phu (hero_splus_bich_diep_thuyen_phu) — FAIL

- pack: `C:\lt\packs\_batch720\bich-diep-thuyen-phu\out\bich-diep-thuyen-phu-6state-20261120-154602`
- bundle: `C:\lt\packs\_batch720\bich-diep-thuyen-phu\bundle.json`
- date: 2026-11-20T08:57:16.509Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 621s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 6s | idle parity: bich-diep-thuyen-phu-6state-20261120-154602  vs  idle.mp4  (30 loop frames, scale 0.730318)<br>  left edge    video   92.0px (max 17.5)  atlas  116.0px (max 26.0)  x1.3  ok<br>  right edge   video   11.7px (max 1.5)  atlas   12.0px (max 2.0)  x1.0  ok<br>  body centre  video   50.4px (max 9.5)  atlas   62.0px (max 13.5)  x1.2  ok<br>IDLE PARITY PASS |
| seam | OK | 7s |   step between packed frames: median 3.05, worst 5.05<br>  seam (last -> first): 3.10 = 1.02x median<br>  window: frames 4..96, silhouette IoU 0.9375<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 13s | {"slug":"bich-diep-thuyen-phu","body":151,"foot":197.6,"pivot":124,"clips":{"idle":"idle-0-2fdf4426.webp","run":"run-0-21b0b1af.webp","basic":"basic-0-85e7d853.webp","ultimate":"ultimate-0-62c9fe61.webp","hit":"hit-0-169b80ac.webp","fall-die":"fall-die-0-edc68be1.webp"},"detail":"detail-963b9a34.webp"} |
| vfx | OK | 17s | vfx-basic: vfx-basic-0e957c51.webp 300x139 x16 280208B<br>vfx-ultimate: vfx-ultimate-2930d1b0.webp 360x202 x24 686258B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\bich-diep-thuyen-phu |
| sfx | OK | 2s | bich-diep-thuyen-phu-basic      atk.mp4 2.23s +1.21s<br>bich-diep-thuyen-phu-basic-hit   vfxatk.mp4 2.80s +0.80s<br>bich-diep-thuyen-phu-ultimate     ulti.mp4 1.18s +0.72s<br>bich-diep-thuyen-phu-ultimate-vfx  vfxulti.mp4 2.79s +1.06s<br>bich-diep-thuyen-phu-hit        hit.mp4 0.65s +0.43s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\as |
| sfx-source | OK | 3s | bich-diep-thuyen-phu-basic giữ tiếng clip<br>bich-diep-thuyen-phu-basic-hit giữ tiếng clip<br>bich-diep-thuyen-phu-ultimate giữ tiếng clip<br>bich-diep-thuyen-phu-ultimate-vfx giữ tiếng clip<br>bich-diep-thuyen-phu-ultimate-hit em_fxsy_f  ← kho Kiếm Thế<br>bich-diep-thuyen-phu-hit   giữ tiếng clip<br>bich-diep-thuyen-phu-passive cy_fjcx_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 p |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | bich-diep-thuyen-phu -> assets/characters/bich-diep-thuyen-phu/portrait-6526e1a1.webp 97666 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/bich-diep-thuyen-phu/portrait-6526e1a1.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\bich-diep-thuyen-phu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/her |

Fix the failing step and re-run the same command.
