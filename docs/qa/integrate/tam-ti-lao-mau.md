# Integrate tam-ti-lao-mau (hero_splus_tam_ti_lao_mau) — FAIL

- pack: `C:\lt\packs\_batch720\tam-ti-lao-mau\out\tam-ti-lao-mau-6state-20261120-185900`
- bundle: `C:\lt\packs\_batch720\tam-ti-lao-mau\bundle.json`
- date: 2026-11-20T12:09:06.260Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 548s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 3s | idle parity: tam-ti-lao-mau-6state-20261120-185900  vs  idle.mp4  (30 loop frames, scale 0.632801)<br>  left edge    video   36.7px (max 3.8)  atlas   31.0px (max 5.0)  x0.8  ok<br>  right edge   video   34.2px (max 7.6)  atlas   32.0px (max 5.0)  x0.9  ok<br>  body centre  video   26.6px (max 3.2)  atlas   20.5px (max 3.0)  x0.8  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.72, worst 2.21<br>  seam (last -> first): 1.97 = 1.15x median<br>  window: frames 10..64, silhouette IoU 0.9843<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 19s | {"slug":"tam-ti-lao-mau","body":166,"foot":191.4,"pivot":120,"clips":{"idle":"idle-0-154ffdad.webp","run":"run-0-d748edd0.webp","basic":"basic-0-10f244ec.webp","ultimate":"ultimate-0-fe713d78.webp","hit":"hit-0-4f866f69.webp","fall-die":"fall-die-0-099ab2a9.webp"},"detail":"detail-a15e8ec8.webp"} |
| vfx | OK | 19s | vfx-basic: vfx-basic-2962f985.webp 300x184 x16 265764B<br>vfx-ultimate: vfx-ultimate-5fd72fdc.webp 360x202 x24 580558B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\tam-ti-lao-mau |
| sfx | OK | 2s | tam-ti-lao-mau-basic            atk.mp4 3.44s +0.25s<br>tam-ti-lao-mau-basic-hit     vfxatk.mp4 2.48s +0.54s<br>tam-ti-lao-mau-ultimate-vfx  vfxulti.mp4 3.38s +0.65s<br>tam-ti-lao-mau-hit              hit.mp4 0.59s +0.52s<br>WARN ultimate: no sound event in ulti.mp4<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 4 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\tam-ti-la |
| sfx-source | OK | 3s | tam-ti-lao-mau-basic       giữ tiếng clip<br>tam-ti-lao-mau-basic-hit   giữ tiếng clip<br>tam-ti-lao-mau-ultimate    sb013  ← kho Kiếm Thế<br>tam-ti-lao-mau-ultimate-vfx giữ tiếng clip<br>tam-ti-lao-mau-ultimate-hit sb014  ← kho Kiếm Thế<br>tam-ti-lao-mau-hit         giữ tiếng clip<br>tam-ti-lao-mau-passive     sb015  ← kho Kiếm Thế<br>sfx-source: 7 cue (4 từ clip, 3 kho, 0 pixabay, 0 thiếu)<br>SF |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | tam-ti-lao-mau -> assets/characters/tam-ti-lao-mau/portrait-0de61c69.webp 110308 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/tam-ti-lao-mau/portrait-0de61c69.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\tam-ti-lao-mau-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-por |

Fix the failing step and re-run the same command.
