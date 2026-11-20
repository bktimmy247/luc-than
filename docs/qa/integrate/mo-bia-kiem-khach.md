# Integrate mo-bia-kiem-khach (hero_splus_mo_bia_kiem_khach) — FAIL

- pack: `C:\lt\packs\_batch720\mo-bia-kiem-khach\out\mo-bia-kiem-khach-6state-20261120-181751`
- bundle: `C:\lt\packs\_batch720\mo-bia-kiem-khach\bundle.json`
- date: 2026-11-20T11:25:20.000Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 400s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 3s | idle parity: mo-bia-kiem-khach-6state-20261120-181751  vs  idle.mp4  (30 loop frames, scale 0.6976)<br>  left edge    video   94.9px (max 9.8)  atlas  140.0px (max 18.0)  x1.5  ok<br>  right edge   video   15.3px (max 1.4)  atlas   16.0px (max 1.0)  x1.0  ok<br>  body centre  video   52.3px (max 5.6)  atlas   74.0px (max 9.0)  x1.4  ok<br>IDLE PARITY PASS |
| seam | OK | 6s |   step between packed frames: median 0.89, worst 1.39<br>  seam (last -> first): 1.08 = 1.21x median<br>  window: frames 3..64, silhouette IoU 0.9718<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 19s | {"slug":"mo-bia-kiem-khach","body":186,"foot":209.6,"pivot":120,"clips":{"idle":"idle-0-7515b5bf.webp","run":"run-0-7d061779.webp","basic":"basic-0-af4dd0f2.webp","ultimate":"ultimate-0-03e8d3d0.webp","hit":"hit-0-9c56efde.webp","fall-die":"fall-die-0-aa9d67fd.webp"},"detail":"detail-bcec04d7.webp"} |
| vfx | OK | 12s | vfx-basic: vfx-basic-fa2e06bd.webp 300x169 x16 240564B<br>vfx-ultimate: vfx-ultimate-32972fb4.webp 360x256 x24 714768B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\mo-bia-kiem-khach |
| sfx | OK | 1s | mo-bia-kiem-khach-basic         atk.mp4 2.85s +0.55s<br>mo-bia-kiem-khach-basic-hit   vfxatk.mp4 0.87s +1.45s<br>mo-bia-kiem-khach-ultimate     ulti.mp4 0.37s +0.73s<br>mo-bia-kiem-khach-ultimate-vfx  vfxulti.mp4 0.23s +1.33s<br>mo-bia-kiem-khach-ultimate-hit  vfxulti.mp4 3.21s +0.70s<br>mo-bia-kiem-khach-hit           hit.mp4 0.49s +0.63s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\ass |
| sfx-source | OK | 2s | mo-bia-kiem-khach-basic    giữ tiếng clip<br>mo-bia-kiem-khach-basic-hit giữ tiếng clip<br>mo-bia-kiem-khach-ultimate giữ tiếng clip<br>mo-bia-kiem-khach-ultimate-vfx giữ tiếng clip<br>mo-bia-kiem-khach-ultimate-hit giữ tiếng clip<br>mo-bia-kiem-khach-hit      giữ tiếng clip<br>mo-bia-kiem-khach-passive  sl_bdmw_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX S |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | mo-bia-kiem-khach -> assets/characters/mo-bia-kiem-khach/portrait-a48137fb.webp 93672 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/mo-bia-kiem-khach/portrait-a48137fb.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\mo-bia-kiem-khach-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/rost |

Fix the failing step and re-run the same command.
