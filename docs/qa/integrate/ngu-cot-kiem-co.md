# Integrate ngu-cot-kiem-co (hero_splus_ngu_cot_kiem_co) — FAIL

- pack: `C:\lt\packs\_batch720\ngu-cot-kiem-co\out\ngu-cot-kiem-co-6state-20261121-210037`
- bundle: `C:\lt\packs\_batch720\ngu-cot-kiem-co\bundle.json`
- date: 2026-11-21T14:05:36.811Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 269s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: ngu-cot-kiem-co-6state-20261121-210037  vs  idle.mp4  (30 loop frames, scale 0.538272)<br>  left edge    video    6.5px (max 1.1)  atlas    6.0px (max 1.0)  x0.9  ok<br>  right edge   video    4.3px (max 1.1)  atlas    6.0px (max 1.0)  x1.4  ok<br>  body centre  video    5.4px (max 0.5)  atlas    6.0px (max 0.5)  x1.1  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.16, worst 1.66<br>  seam (last -> first): 0.59 = 0.51x median<br>  window: frames 4..84, silhouette IoU 1<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 8s | {"slug":"ngu-cot-kiem-co","body":138,"foot":194,"pivot":120,"clips":{"idle":"idle-0-4c2881b4.webp","run":"run-0-cd1f3386.webp","basic":"basic-0-d43619f2.webp","ultimate":"ultimate-0-5f30befe.webp","hit":"hit-0-1d0cd988.webp","fall-die":"fall-die-0-cf46c13e.webp"},"detail":"detail-b6da6151.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-a0d218b4.webp 300x169 x16 341390B<br>vfx-ultimate: vfx-ultimate-d9006f00.webp 360x271 x24 770284B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\ngu-cot-kiem-co |
| sfx | OK | 1s | ngu-cot-kiem-co-basic           atk.mp4 1.99s +0.87s<br>ngu-cot-kiem-co-basic-hit    vfxatk.mp4 2.19s +1.09s<br>ngu-cot-kiem-co-ultimate       ulti.mp4 2.59s +0.73s<br>ngu-cot-kiem-co-ultimate-vfx  vfxulti.mp4 2.20s +1.24s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 4 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\ngu-cot-kiem-c |
| sfx-source | OK | 3s | ngu-cot-kiem-co-basic      giữ tiếng clip<br>ngu-cot-kiem-co-basic-hit  giữ tiếng clip<br>ngu-cot-kiem-co-ultimate   giữ tiếng clip<br>ngu-cot-kiem-co-ultimate-vfx giữ tiếng clip<br>ngu-cot-kiem-co-ultimate-hit em_fxsy_f  ← kho Kiếm Thế<br>ngu-cot-kiem-co-hit        cy_fjcx_c  ← kho Kiếm Thế<br>ngu-cot-kiem-co-passive    em_chpd_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (4 từ clip, 3 kho, 0 pixabay,  |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | ngu-cot-kiem-co -> assets/characters/ngu-cot-kiem-co/portrait-b0926d2b.webp 110066 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/ngu-cot-kiem-co/portrait-b0926d2b.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\ngu-cot-kiem-co-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/ngu-cot-kiem-co |

Fix the failing step and re-run the same command.
