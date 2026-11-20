# Integrate chi-dien-hon-su (hero_splus_chi_dien_hon_su) — FAIL

- pack: `C:\lt\packs\_batch720\chi-dien-hon-su\out\chi-dien-hon-su-6state-20261121-055747`
- bundle: `C:\lt\packs\_batch720\chi-dien-hon-su\bundle.json`
- date: 2026-11-20T23:01:45.701Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 208s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity-override | OK | 0s | alpha 120: Idle mang chuoi chim giay mo (alpha thap) nen mask alpha 200 do moi vien chim thay vi than; do lai o alpha 120 ca 3 metric 0.7x. |
| parity | OK | 2s | idle parity: chi-dien-hon-su-6state-20261121-055747  vs  idle.mp4  (30 loop frames, scale 0.75043)<br>  left edge    video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  right edge   video  181.6px (max 63.0)  atlas  172.0px (max 65.0)  x0.9  ok<br>  body centre  video   90.8px (max 31.5)  atlas   86.0px (max 32.5)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 2.23, worst 3.99<br>  seam (last -> first): 2.75 = 1.23x median<br>  window: frames 3..67, silhouette IoU 0.9454<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"chi-dien-hon-su","body":191,"foot":201.5,"pivot":120,"clips":{"idle":"idle-0-b8f08bd1.webp","run":"run-0-184e80fd.webp","basic":"basic-0-530f2d39.webp","ultimate":"ultimate-0-df1e10d3.webp","hit":"hit-0-32c97d41.webp","fall-die":"fall-die-0-f9df92fe.webp"},"detail":"detail-98d1b36f.webp"} |
| vfx | OK | 11s | vfx-basic: vfx-basic-d52533d0.webp 300x169 x16 196752B<br>vfx-ultimate: vfx-ultimate-fd369d0f.webp 360x252 x24 698200B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\chi-dien-hon-su |
| sfx | OK | 1s | chi-dien-hon-su-basic           atk.mp4 1.65s +0.25s<br>chi-dien-hon-su-basic-hit    vfxatk.mp4 1.86s +0.82s<br>chi-dien-hon-su-ultimate       ulti.mp4 1.20s +0.70s<br>chi-dien-hon-su-ultimate-vfx  vfxulti.mp4 2.71s +0.83s<br>chi-dien-hon-su-ultimate-hit  vfxulti.mp4 3.26s +0.77s<br>chi-dien-hon-su-hit             hit.mp4 0.45s +0.75s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\a |
| sfx-source | OK | 0s | chi-dien-hon-su-basic      giữ tiếng clip<br>chi-dien-hon-su-basic-hit  giữ tiếng clip<br>chi-dien-hon-su-ultimate   giữ tiếng clip<br>chi-dien-hon-su-ultimate-vfx giữ tiếng clip<br>chi-dien-hon-su-ultimate-hit giữ tiếng clip<br>chi-dien-hon-su-hit        giữ tiếng clip<br>chi-dien-hon-su-passive    tr_bsqf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | chi-dien-hon-su -> assets/characters/chi-dien-hon-su/portrait-6d435380.webp 145890 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/chi-dien-hon-su/portrait-6d435380.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\chi-dien-hon-su-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/chi-dien-hon-su |

Fix the failing step and re-run the same command.
