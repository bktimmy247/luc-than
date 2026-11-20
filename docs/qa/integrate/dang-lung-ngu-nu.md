# Integrate dang-lung-ngu-nu (hero_splus_dang_lung_ngu_nu) — FAIL

- pack: `C:\lt\packs\_batch720\dang-lung-ngu-nu\out\dang-lung-ngu-nu-6state-20261121-054958`
- bundle: `C:\lt\packs\_batch720\dang-lung-ngu-nu\bundle.json`
- date: 2026-11-20T22:53:23.925Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 179s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: dang-lung-ngu-nu-6state-20261121-054958  vs  idle.mp4  (30 loop frames, scale 0.559692)<br>  left edge    video   19.0px (max 3.4)  atlas   11.0px (max 1.0)  x0.6  ok<br>  right edge   video   16.8px (max 2.2)  atlas   17.0px (max 2.0)  x1.0  ok<br>  body centre  video   14.6px (max 2.2)  atlas   13.0px (max 1.0)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 0.69, worst 0.93<br>  seam (last -> first): 0.70 = 1.01x median<br>  window: frames 20..78, silhouette IoU 0.9688<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 7s | {"slug":"dang-lung-ngu-nu","body":148,"foot":192,"pivot":120,"clips":{"idle":"idle-0-5608e609.webp","run":"run-0-64de2dc5.webp","basic":"basic-0-b800a7a9.webp","ultimate":"ultimate-0-9833c6d3.webp","hit":"hit-0-acd3ede0.webp","fall-die":"fall-die-0-659fdd1e.webp"},"detail":"detail-124d6e2a.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-e35cc34e.webp 300x157 x16 226432B<br>vfx-ultimate: vfx-ultimate-e451ca34.webp 360x202 x24 677898B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\dang-lung-ngu-nu |
| sfx | OK | 1s | dang-lung-ngu-nu-basic          atk.mp4 2.10s +0.37s<br>dang-lung-ngu-nu-basic-hit   vfxatk.mp4 2.01s +1.01s<br>dang-lung-ngu-nu-ultimate-vfx  vfxulti.mp4 1.18s +1.09s<br>dang-lung-ngu-nu-ultimate-hit  vfxulti.mp4 2.25s +0.77s<br>dang-lung-ngu-nu-hit            hit.mp4 0.57s +0.43s<br>WARN ultimate: no sound event in ulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\ |
| sfx-source | OK | 1s | dang-lung-ngu-nu-basic     giữ tiếng clip<br>dang-lung-ngu-nu-basic-hit giữ tiếng clip<br>dang-lung-ngu-nu-ultimate  cy_fjcx_c  ← kho Kiếm Thế<br>dang-lung-ngu-nu-ultimate-vfx giữ tiếng clip<br>dang-lung-ngu-nu-ultimate-hit giữ tiếng clip<br>dang-lung-ngu-nu-hit       giữ tiếng clip<br>dang-lung-ngu-nu-passive   em_chpd_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)< |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | dang-lung-ngu-nu -> assets/characters/dang-lung-ngu-nu/portrait-90ce56c7.webp 79646 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/dang-lung-ngu-nu/portrait-90ce56c7.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\dang-lung-ngu-nu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/dang-lung-ngu |

Fix the failing step and re-run the same command.
