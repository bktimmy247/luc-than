# Integrate hai-nhan-dong-tu (hero_splus_hai_nhan_dong_tu) — FAIL

- pack: `C:\lt\packs\_batch720\hai-nhan-dong-tu\out\hai-nhan-dong-tu-6state-20261121-055326`
- bundle: `C:\lt\packs\_batch720\hai-nhan-dong-tu\bundle.json`
- date: 2026-11-20T22:57:44.571Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 228s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity-override | OK | 0s | alpha 150: Nhan vat dung yen, vien mo; alpha 150 cho 0.0px ca hai phia, khong them rung. |
| parity | OK | 3s | idle parity: hai-nhan-dong-tu-6state-20261121-055326  vs  idle.mp4  (30 loop frames, scale 0.711256)<br>  left edge    video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  right edge   video    8.5px (max 1.4)  atlas    0.0px (max 0.0)  x0.0  ok<br>  body centre  video    4.3px (max 0.7)  atlas    0.0px (max 0.0)  x0.0  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.44, worst 1.79<br>  seam (last -> first): 1.93 = 1.34x median<br>  window: frames 15..72, silhouette IoU 0.9163<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"hai-nhan-dong-tu","body":192,"foot":192.4,"pivot":120,"clips":{"idle":"idle-0-23aa19f5.webp","run":"run-0-17d7e581.webp","basic":"basic-0-8b914c61.webp","ultimate":"ultimate-0-10ccd4c7.webp","hit":"hit-0-fd5d3443.webp","fall-die":"fall-die-0-69877b81.webp"},"detail":"detail-8d0a7418.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-9082b630.webp 300x137 x16 234428B<br>vfx-ultimate: vfx-ultimate-8efd3647.webp 360x245 x24 721634B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\hai-nhan-dong-tu |
| sfx | OK | 1s | hai-nhan-dong-tu-basic          atk.mp4 2.25s +0.34s<br>hai-nhan-dong-tu-basic-hit   vfxatk.mp4 1.82s +1.56s<br>hai-nhan-dong-tu-ultimate-vfx  vfxulti.mp4 1.46s +1.01s<br>hai-nhan-dong-tu-ultimate-hit  vfxulti.mp4 2.56s +1.32s<br>WARN ultimate: no sound event in ulti.mp4<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 4 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\hai-nhan-dong-tu |
| sfx-source | OK | 1s | hai-nhan-dong-tu-basic     giữ tiếng clip<br>hai-nhan-dong-tu-basic-hit giữ tiếng clip<br>hai-nhan-dong-tu-ultimate  cy_fjcx_c  ← kho Kiếm Thế<br>hai-nhan-dong-tu-ultimate-vfx giữ tiếng clip<br>hai-nhan-dong-tu-ultimate-hit giữ tiếng clip<br>hai-nhan-dong-tu-hit       em_chpd_c  ← kho Kiếm Thế<br>hai-nhan-dong-tu-passive   em_fxsy_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (4 từ clip, 3 kho, 0 pixabay |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | hai-nhan-dong-tu -> assets/characters/hai-nhan-dong-tu/portrait-64ada7cb.webp 152620 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/hai-nhan-dong-tu/portrait-64ada7cb.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\hai-nhan-dong-tu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster |

Fix the failing step and re-run the same command.
