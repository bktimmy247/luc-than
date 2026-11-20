# Integrate trieu-cot-ba-bong (hero_splus_trieu_cot_ba_bong) — FAIL

- pack: `C:\lt\packs\_batch720\trieu-cot-ba-bong\out\trieu-cot-ba-bong-6state-20261120-201730`
- bundle: `C:\lt\packs\_batch720\trieu-cot-ba-bong\bundle.json`
- date: 2026-11-20T13:27:36.390Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 516s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 6s | idle parity: trieu-cot-ba-bong-6state-20261120-201730  vs  idle.mp4  (30 loop frames, scale 0.59808)<br>  left edge    video   13.2px (max 1.2)  atlas   13.0px (max 1.0)  x1.0  ok<br>  right edge   video   26.3px (max 2.4)  atlas   27.0px (max 2.0)  x1.0  ok<br>  body centre  video   16.1px (max 1.2)  atlas   15.0px (max 1.5)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 6s |   step between packed frames: median 1.40, worst 1.89<br>  seam (last -> first): 1.05 = 0.75x median<br>  window: frames 19..76, silhouette IoU 0.9623<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 18s | {"slug":"trieu-cot-ba-bong","body":160,"foot":189,"pivot":120,"clips":{"idle":"idle-0-d24d0003.webp","run":"run-0-cab4f6b2.webp","basic":"basic-0-0adf3187.webp","ultimate":"ultimate-0-22516a7a.webp","hit":"hit-0-44e4ab6a.webp","fall-die":"fall-die-0-dff73182.webp"},"detail":"detail-d2038fbb.webp"} |
| vfx | OK | 51s | vfx-basic: vfx-basic-6f07b4db.webp 300x164 x16 191172B<br>vfx-ultimate: vfx-ultimate-8ac544ee.webp 360x202 x24 479018B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\trieu-cot-ba-bong |
| sfx | OK | 2s | trieu-cot-ba-bong-basic         atk.mp4 2.27s +0.89s<br>trieu-cot-ba-bong-basic-hit   vfxatk.mp4 3.14s +0.87s<br>trieu-cot-ba-bong-ultimate     ulti.mp4 2.01s +0.65s<br>trieu-cot-ba-bong-ultimate-vfx  vfxulti.mp4 0.34s +1.60s<br>trieu-cot-ba-bong-ultimate-hit  vfxulti.mp4 2.09s +1.45s<br>trieu-cot-ba-bong-hit           hit.mp4 0.81s +1.50s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\ass |
| sfx-source | OK | 1s | trieu-cot-ba-bong-basic    giữ tiếng clip<br>trieu-cot-ba-bong-basic-hit giữ tiếng clip<br>trieu-cot-ba-bong-ultimate giữ tiếng clip<br>trieu-cot-ba-bong-ultimate-vfx giữ tiếng clip<br>trieu-cot-ba-bong-ultimate-hit giữ tiếng clip<br>trieu-cot-ba-bong-hit      giữ tiếng clip<br>trieu-cot-ba-bong-passive  cy_fjcx_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX S |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | trieu-cot-ba-bong -> assets/characters/trieu-cot-ba-bong/portrait-60242e62.webp 136562 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/trieu-cot-ba-bong/portrait-60242e62.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\trieu-cot-ba-bong-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/rost |

Fix the failing step and re-run the same command.
