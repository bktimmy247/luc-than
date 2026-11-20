# Integrate khac-an-lao-tuong (hero_splus_khac_an_lao_tuong) — FAIL

- pack: `C:\lt\packs\_batch720\khac-an-lao-tuong\out\khac-an-lao-tuong-6state-20261120-180627`
- bundle: `C:\lt\packs\_batch720\khac-an-lao-tuong\bundle.json`
- date: 2026-11-20T11:17:46.049Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 587s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 4s | idle parity: khac-an-lao-tuong-6state-20261120-180627  vs  idle.mp4  (30 loop frames, scale 0.641176)<br>  left edge    video   43.6px (max 2.6)  atlas   44.0px (max 3.0)  x1.0  ok<br>  right edge   video   91.0px (max 11.5)  atlas   48.0px (max 7.0)  x0.5  ok<br>  body centre  video   51.9px (max 7.1)  atlas   33.0px (max 4.0)  x0.6  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 2.24, worst 2.90<br>  seam (last -> first): 1.61 = 0.72x median<br>  window: frames 5..86, silhouette IoU 0.9722<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 10s | {"slug":"khac-an-lao-tuong","body":166,"foot":197.5,"pivot":120,"clips":{"idle":"idle-0-c446a0a8.webp","run":"run-0-a5beafe3.webp","basic":"basic-0-828e092b.webp","ultimate":"ultimate-0-0c75e5eb.webp","hit":"hit-0-bf36f9e0.webp","fall-die":"fall-die-0-34dbdce1.webp"},"detail":"detail-0bf5dcbb.webp"} |
| vfx | OK | 62s | vfx-basic: vfx-basic-bb646258.webp 300x186 x16 278898B<br>vfx-ultimate: vfx-ultimate-66573cb9.webp 360x202 x24 650430B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\khac-an-lao-tuong |
| sfx | OK | 2s | khac-an-lao-tuong-basic         atk.mp4 2.14s +1.00s<br>khac-an-lao-tuong-basic-hit   vfxatk.mp4 1.64s +1.44s<br>khac-an-lao-tuong-ultimate     ulti.mp4 3.17s +0.86s<br>khac-an-lao-tuong-ultimate-vfx  vfxulti.mp4 2.17s +1.53s<br>khac-an-lao-tuong-hit           hit.mp4 0.51s +0.59s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audi |
| sfx-source | OK | 2s | khac-an-lao-tuong-basic    giữ tiếng clip<br>khac-an-lao-tuong-basic-hit giữ tiếng clip<br>khac-an-lao-tuong-ultimate giữ tiếng clip<br>khac-an-lao-tuong-ultimate-vfx giữ tiếng clip<br>khac-an-lao-tuong-ultimate-hit kl_axxf_f  ← kho Kiếm Thế<br>khac-an-lao-tuong-hit      giữ tiếng clip<br>khac-an-lao-tuong-passive  kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiế |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | khac-an-lao-tuong -> assets/characters/khac-an-lao-tuong/portrait-3258c96e.webp 151112 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/khac-an-lao-tuong/portrait-3258c96e.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\khac-an-lao-tuong-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/khac-an-lao |

Fix the failing step and re-run the same command.
