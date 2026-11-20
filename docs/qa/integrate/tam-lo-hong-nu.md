# Integrate tam-lo-hong-nu (hero_splus_tam_lo_hong_nu) — FAIL

- pack: `C:\lt\packs\_batch720\tam-lo-hong-nu\out\tam-lo-hong-nu-6state-20261120-185143`
- bundle: `C:\lt\packs\_batch720\tam-lo-hong-nu\bundle.json`
- date: 2026-11-20T11:58:55.607Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 336s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 6s | idle parity: tam-lo-hong-nu-6state-20261120-185143  vs  idle.mp4  (30 loop frames, scale 0.706645)<br>  left edge    video   53.7px (max 8.5)  atlas   50.0px (max 9.0)  x0.9  ok<br>  right edge   video   29.7px (max 2.8)  atlas   28.0px (max 2.0)  x0.9  ok<br>  body centre  video   37.5px (max 4.2)  atlas   35.0px (max 4.5)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 0.85, worst 1.35<br>  seam (last -> first): 0.86 = 1.02x median<br>  window: frames 4..63, silhouette IoU 0.9579<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 10s | {"slug":"tam-lo-hong-nu","body":186,"foot":213.8,"pivot":120,"clips":{"idle":"idle-0-a0756bb6.webp","run":"run-0-2010bd24.webp","basic":"basic-0-ca385a8a.webp","ultimate":"ultimate-0-b8cbf7e8.webp","hit":"hit-0-645e8deb.webp","fall-die":"fall-die-0-d98633dc.webp"},"detail":"detail-adbfde8e.webp"} |
| vfx | OK | 64s | vfx-basic: vfx-basic-78c3ab27.webp 300x170 x16 222124B<br>vfx-ultimate: vfx-ultimate-002bb28f.webp 360x203 x24 579850B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\tam-lo-hong-nu |
| sfx | OK | 2s | tam-lo-hong-nu-basic            atk.mp4 1.63s +0.54s<br>tam-lo-hong-nu-basic-hit     vfxatk.mp4 1.95s +1.60s<br>tam-lo-hong-nu-ultimate        ulti.mp4 1.43s +0.41s<br>tam-lo-hong-nu-ultimate-vfx  vfxulti.mp4 2.26s +1.03s<br>tam-lo-hong-nu-ultimate-hit  vfxulti.mp4 2.88s +1.14s<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\tam-lo-hon |
| sfx-source | OK | 5s | tam-lo-hong-nu-basic       giữ tiếng clip<br>tam-lo-hong-nu-basic-hit   giữ tiếng clip<br>tam-lo-hong-nu-ultimate    giữ tiếng clip<br>tam-lo-hong-nu-ultimate-vfx giữ tiếng clip<br>tam-lo-hong-nu-ultimate-hit giữ tiếng clip<br>tam-lo-hong-nu-hit         tr_bsqf_c  ← kho Kiếm Thế<br>tam-lo-hong-nu-passive     tr_cyrx_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)<br>S |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | tam-lo-hong-nu -> assets/characters/tam-lo-hong-nu/portrait-267f20d2.webp 97296 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/tam-lo-hong-nu/portrait-267f20d2.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\tam-lo-hong-nu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/tam-lo-hong-nu/po |

Fix the failing step and re-run the same command.
