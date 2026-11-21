# Integrate nam-doc-tieu-vu (hero_splus_nam_doc_tieu_vu) — FAIL

- pack: `C:\lt\packs\_batch720\nam-doc-tieu-vu\out\nam-doc-tieu-vu-6state-20261121-222542`
- bundle: `C:\lt\packs\_batch720\nam-doc-tieu-vu\bundle.json`
- date: 2026-11-21T15:29:56.687Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 228s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: nam-doc-tieu-vu-6state-20261121-222542  vs  idle.mp4  (30 loop frames, scale 0.546366)<br>  left edge    video    8.7px (max 1.1)  atlas   10.0px (max 1.0)  x1.1  ok<br>  right edge   video  102.7px (max 45.9)  atlas  108.0px (max 47.0)  x1.1  ok<br>  body centre  video   50.3px (max 22.4)  atlas   54.0px (max 23.0)  x1.1  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 0.94, worst 1.49<br>  seam (last -> first): 1.18 = 1.26x median<br>  window: frames 15..80, silhouette IoU 0.9701<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 7s | {"slug":"nam-doc-tieu-vu","body":145,"foot":197,"pivot":120,"clips":{"idle":"idle-0-5af5162c.webp","run":"run-0-ba968e63.webp","basic":"basic-0-0840ee48.webp","ultimate":"ultimate-0-be456bb8.webp","hit":"hit-0-e09e20ea.webp","fall-die":"fall-die-0-4676bba9.webp"},"detail":"detail-ced54676.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-1862fe6c.webp 300x154 x16 126246B<br>vfx-ultimate: vfx-ultimate-5aad60e8.webp 360x192 x24 735046B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\nam-doc-tieu-vu |
| sfx | OK | 1s | nam-doc-tieu-vu-basic           atk.mp4 1.84s +0.99s<br>nam-doc-tieu-vu-basic-hit    vfxatk.mp4 0.22s +1.03s<br>nam-doc-tieu-vu-ultimate       ulti.mp4 2.28s +0.94s<br>nam-doc-tieu-vu-ultimate-vfx  vfxulti.mp4 0.98s +1.05s<br>nam-doc-tieu-vu-hit             hit.mp4 0.73s +0.78s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audio\s |
| sfx-source | OK | 1s | nam-doc-tieu-vu-basic      giữ tiếng clip<br>nam-doc-tieu-vu-basic-hit  giữ tiếng clip<br>nam-doc-tieu-vu-ultimate   giữ tiếng clip<br>nam-doc-tieu-vu-ultimate-vfx giữ tiếng clip<br>nam-doc-tieu-vu-ultimate-hit sb013  ← kho Kiếm Thế<br>nam-doc-tieu-vu-hit        giữ tiếng clip<br>nam-doc-tieu-vu-passive    sb014  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)<br>SFX SOU |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | nam-doc-tieu-vu -> assets/characters/nam-doc-tieu-vu/portrait-46dec1bf.webp 78360 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/nam-doc-tieu-vu/portrait-46dec1bf.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\nam-doc-tieu-vu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-p |

Fix the failing step and re-run the same command.
