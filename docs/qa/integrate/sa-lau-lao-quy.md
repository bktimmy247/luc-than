# Integrate sa-lau-lao-quy (hero_splus_sa_lau_lao_quy) — FAIL

- pack: `C:\lt\packs\_batch720\sa-lau-lao-quy\out\sa-lau-lao-quy-6state-20261121-010434`
- bundle: `C:\lt\packs\_batch720\sa-lau-lao-quy\bundle.json`
- date: 2026-11-20T18:08:21.362Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 198s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity-override | OK | 0s | alpha 120: Khoi lua mo quanh nhan vat; alpha 120 cho 0.9-1.1x. |
| parity | OK | 2s | idle parity: sa-lau-lao-quy-6state-20261121-010434  vs  idle.mp4  (30 loop frames, scale 0.555414)<br>  left edge    video   23.3px (max 2.2)  atlas   23.0px (max 3.0)  x1.0  ok<br>  right edge   video   10.0px (max 1.1)  atlas    7.0px (max 1.0)  x0.7  ok<br>  body centre  video   11.1px (max 1.7)  atlas   11.0px (max 1.0)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 0.89, worst 1.67<br>  seam (last -> first): 0.68 = 0.76x median<br>  window: frames 7..76, silhouette IoU 0.9772<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"sa-lau-lao-quy","body":148,"foot":192.5,"pivot":120,"clips":{"idle":"idle-0-ecff2b7c.webp","run":"run-0-bc2593ce.webp","basic":"basic-0-4007328a.webp","ultimate":"ultimate-0-bac1e4e1.webp","hit":"hit-0-6f5c786f.webp","fall-die":"fall-die-0-6593ce61.webp"},"detail":"detail-05d41fc2.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-a21e302b.webp 300x169 x16 232220B<br>vfx-ultimate: vfx-ultimate-c9c675ab.webp 360x202 x24 627070B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\sa-lau-lao-quy |
| sfx | OK | 1s | sa-lau-lao-quy-basic            atk.mp4 1.34s +0.85s<br>sa-lau-lao-quy-basic-hit     vfxatk.mp4 2.23s +0.79s<br>sa-lau-lao-quy-ultimate        ulti.mp4 1.27s +1.34s<br>sa-lau-lao-quy-ultimate-vfx  vfxulti.mp4 1.05s +0.98s<br>sa-lau-lao-quy-ultimate-hit  vfxulti.mp4 2.22s +0.80s<br>sa-lau-lao-quy-hit              hit.mp4 1.83s +0.41s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\aud |
| sfx-source | OK | 0s | sa-lau-lao-quy-basic       giữ tiếng clip<br>sa-lau-lao-quy-basic-hit   giữ tiếng clip<br>sa-lau-lao-quy-ultimate    giữ tiếng clip<br>sa-lau-lao-quy-ultimate-vfx giữ tiếng clip<br>sa-lau-lao-quy-ultimate-hit giữ tiếng clip<br>sa-lau-lao-quy-hit         giữ tiếng clip<br>sa-lau-lao-quy-passive     kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE P |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | sa-lau-lao-quy -> assets/characters/sa-lau-lao-quy/portrait-c5ddf3f8.webp 102842 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/sa-lau-lao-quy/portrait-c5ddf3f8.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\sa-lau-lao-quy-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/sa-lau-lao-quy/po |

Fix the failing step and re-run the same command.
