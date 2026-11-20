# Integrate kho-lau-cham-nu (hero_splus_kho_lau_cham_nu) — FAIL

- pack: `C:\lt\packs\_batch720\kho-lau-cham-nu\out\kho-lau-cham-nu-6state-20261121-061025`
- bundle: `C:\lt\packs\_batch720\kho-lau-cham-nu\bundle.json`
- date: 2026-11-20T23:14:19.905Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 207s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: kho-lau-cham-nu-6state-20261121-061025  vs  idle.mp4  (30 loop frames, scale 0.525301)<br>  left edge    video   27.3px (max 2.1)  atlas   16.0px (max 5.0)  x0.6  ok<br>  right edge   video   20.0px (max 3.2)  atlas   14.0px (max 1.0)  x0.7  ok<br>  body centre  video   17.3px (max 2.1)  atlas   12.0px (max 2.5)  x0.7  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 0.49, worst 0.77<br>  seam (last -> first): 0.54 = 1.10x median<br>  window: frames 3..71, silhouette IoU 0.9417<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 8s | {"slug":"kho-lau-cham-nu","body":132,"foot":189.4,"pivot":120,"clips":{"idle":"idle-0-903b5688.webp","run":"run-0-b614f8f9.webp","basic":"basic-0-00852c37.webp","ultimate":"ultimate-0-09576d85.webp","hit":"hit-0-d290fa59.webp","fall-die":"fall-die-0-24d6792c.webp"},"detail":"detail-b154a4d0.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-c4c1da41.webp 300x167 x16 245300B<br>vfx-ultimate: vfx-ultimate-6d99c4a8.webp 360x202 x24 619610B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\kho-lau-cham-nu |
| sfx | OK | 1s | kho-lau-cham-nu-basic           atk.mp4 1.27s +1.35s<br>kho-lau-cham-nu-basic-hit    vfxatk.mp4 1.52s +0.93s<br>kho-lau-cham-nu-ultimate       ulti.mp4 2.22s +0.80s<br>kho-lau-cham-nu-ultimate-vfx  vfxulti.mp4 1.06s +0.83s<br>kho-lau-cham-nu-ultimate-hit  vfxulti.mp4 1.47s +1.39s<br>kho-lau-cham-nu-hit             hit.mp4 0.63s +0.51s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\a |
| sfx-source | OK | 0s | kho-lau-cham-nu-basic      giữ tiếng clip<br>kho-lau-cham-nu-basic-hit  giữ tiếng clip<br>kho-lau-cham-nu-ultimate   giữ tiếng clip<br>kho-lau-cham-nu-ultimate-vfx giữ tiếng clip<br>kho-lau-cham-nu-ultimate-hit giữ tiếng clip<br>kho-lau-cham-nu-hit        giữ tiếng clip<br>kho-lau-cham-nu-passive    kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | kho-lau-cham-nu -> assets/characters/kho-lau-cham-nu/portrait-53a059c2.webp 97130 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/kho-lau-cham-nu/portrait-53a059c2.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\kho-lau-cham-nu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-p |

Fix the failing step and re-run the same command.
