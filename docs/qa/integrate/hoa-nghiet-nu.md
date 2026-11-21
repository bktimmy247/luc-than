# Integrate hoa-nghiet-nu (hero_splus_hoa_nghiet_nu) — FAIL

- pack: `C:\lt\packs\_batch720\hoa-nghiet-nu\out\hoa-nghiet-nu-6state-20261121-141151`
- bundle: `C:\lt\packs\_batch720\hoa-nghiet-nu\bundle.json`
- date: 2026-11-21T07:16:52.862Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 272s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: hoa-nghiet-nu-6state-20261121-141151  vs  idle.mp4  (30 loop frames, scale 0.594005)<br>  left edge    video   21.4px (max 2.4)  atlas    5.0px (max 1.0)  x0.2  ok<br>  right edge   video    9.5px (max 1.2)  atlas   12.0px (max 1.0)  x1.3  ok<br>  body centre  video   14.3px (max 1.2)  atlas    8.5px (max 1.0)  x0.6  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.18, worst 1.63<br>  seam (last -> first): 1.41 = 1.20x median<br>  window: frames 19..76, silhouette IoU 0.9203<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"hoa-nghiet-nu","body":154,"foot":186.8,"pivot":120,"clips":{"idle":"idle-0-d4ff6338.webp","run":"run-0-147930a8.webp","basic":"basic-0-864863ca.webp","ultimate":"ultimate-0-0597bdf8.webp","hit":"hit-0-b6379b54.webp","fall-die":"fall-die-0-dcdbb8a5.webp"},"detail":"detail-0ab01b3a.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-68f50f0f.webp 300x169 x16 273630B<br>vfx-ultimate: vfx-ultimate-d973abc0.webp 360x223 x24 521422B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\hoa-nghiet-nu |
| sfx | OK | 1s | hoa-nghiet-nu-basic             atk.mp4 2.20s +1.37s<br>hoa-nghiet-nu-basic-hit      vfxatk.mp4 3.19s +1.37s<br>hoa-nghiet-nu-ultimate         ulti.mp4 1.93s +1.04s<br>hoa-nghiet-nu-ultimate-vfx  vfxulti.mp4 0.10s +0.78s<br>hoa-nghiet-nu-ultimate-hit  vfxulti.mp4 3.42s +0.61s<br>hoa-nghiet-nu-hit               hit.mp4 0.99s +1.18s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\audio |
| sfx-source | OK | 0s | hoa-nghiet-nu-basic        giữ tiếng clip<br>hoa-nghiet-nu-basic-hit    giữ tiếng clip<br>hoa-nghiet-nu-ultimate     giữ tiếng clip<br>hoa-nghiet-nu-ultimate-vfx giữ tiếng clip<br>hoa-nghiet-nu-ultimate-hit giữ tiếng clip<br>hoa-nghiet-nu-hit          giữ tiếng clip<br>hoa-nghiet-nu-passive      sb013  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE PASS |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | hoa-nghiet-nu -> assets/characters/hoa-nghiet-nu/portrait-f8b8dab7.webp 138768 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/hoa-nghiet-nu/portrait-f8b8dab7.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\hoa-nghiet-nu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/hoa-nghiet-nu/portr |

Fix the failing step and re-run the same command.
