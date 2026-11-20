# Integrate dinh-ba-hai-tac-cam (hero_splus_dinh_ba_hai_tac_cam) — FAIL

- pack: `C:\lt\packs\_batch720\dinh-ba-hai-tac-cam\out\dinh-ba-hai-tac-cam-6state-20261121-060539`
- bundle: `C:\lt\packs\_batch720\dinh-ba-hai-tac-cam\bundle.json`
- date: 2026-11-20T23:10:22.376Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 252s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity-override | OK | 0s | alpha 120: Khan/ao choang mo lam vien alpha 200 nhay; alpha 120 cho 1.0-1.1x. |
| parity | OK | 3s | idle parity: dinh-ba-hai-tac-cam-6state-20261121-060539  vs  idle.mp4  (30 loop frames, scale 0.6976)<br>  left edge    video   64.2px (max 4.2)  atlas   59.0px (max 4.0)  x0.9  ok<br>  right edge   video   25.1px (max 1.4)  atlas   26.0px (max 3.0)  x1.0  ok<br>  body centre  video   40.5px (max 2.8)  atlas   36.5px (max 2.5)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.91, worst 2.61<br>  seam (last -> first): 1.37 = 0.72x median<br>  window: frames 4..86, silhouette IoU 0.9755<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"dinh-ba-hai-tac-cam","body":186,"foot":205.4,"pivot":120,"clips":{"idle":"idle-0-910140a4.webp","run":"run-0-fdc133e2.webp","basic":"basic-0-0f65b75b.webp","ultimate":"ultimate-0-6b481e92.webp","hit":"hit-0-5e87f7c5.webp","fall-die":"fall-die-0-7954719c.webp"},"detail":"detail-a19c6247.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-464308b1.webp 300x169 x16 356178B<br>vfx-ultimate: vfx-ultimate-101ce4ad.webp 360x202 x24 618858B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\dinh-ba-hai-tac-cam |
| sfx | OK | 1s | dinh-ba-hai-tac-cam-basic       atk.mp4 1.34s +1.20s<br>dinh-ba-hai-tac-cam-basic-hit   vfxatk.mp4 1.84s +1.23s<br>dinh-ba-hai-tac-cam-ultimate     ulti.mp4 0.24s +0.25s<br>dinh-ba-hai-tac-cam-ultimate-vfx  vfxulti.mp4 2.06s +1.53s<br>dinh-ba-hai-tac-cam-hit         hit.mp4 0.68s +0.34s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\asset |
| sfx-source | OK | 1s | dinh-ba-hai-tac-cam-basic  giữ tiếng clip<br>dinh-ba-hai-tac-cam-basic-hit giữ tiếng clip<br>dinh-ba-hai-tac-cam-ultimate giữ tiếng clip<br>dinh-ba-hai-tac-cam-ultimate-vfx giữ tiếng clip<br>dinh-ba-hai-tac-cam-ultimate-hit em_fxsy_f  ← kho Kiếm Thế<br>dinh-ba-hai-tac-cam-hit    giữ tiếng clip<br>dinh-ba-hai-tac-cam-passive cy_fjcx_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixaba |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | dinh-ba-hai-tac-cam -> assets/characters/dinh-ba-hai-tac-cam/portrait-21870000.webp 146418 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/dinh-ba-hai-tac-cam/portrait-21870000.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\dinh-ba-hai-tac-cam-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/dinh-ba |

Fix the failing step and re-run the same command.
