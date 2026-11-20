# Integrate thiet-phien-ke-nu (hero_splus_thiet_phien_ke_nu) — FAIL

- pack: `C:\lt\packs\_batch720\thiet-phien-ke-nu\out\thiet-phien-ke-nu-6state-20261120-194942`
- bundle: `C:\lt\packs\_batch720\thiet-phien-ke-nu\bundle.json`
- date: 2026-11-20T12:58:24.065Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 412s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 6s | idle parity: thiet-phien-ke-nu-6state-20261120-194942  vs  idle.mp4  (30 loop frames, scale 0.706645)<br>  left edge    video   36.7px (max 2.8)  atlas   45.0px (max 3.0)  x1.2  ok<br>  right edge   video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  body centre  video   18.4px (max 1.4)  atlas   22.5px (max 1.5)  x1.2  ok<br>IDLE PARITY PASS |
| seam | OK | 8s |   step between packed frames: median 3.38, worst 5.32<br>  seam (last -> first): 0.78 = 0.23x median<br>  window: frames 4..89, silhouette IoU 0.9861<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 22s | {"slug":"thiet-phien-ke-nu","body":188,"foot":205.3,"pivot":128,"clips":{"idle":"idle-0-340a6f46.webp","run":"run-0-da5c77db.webp","basic":"basic-0-0c656531.webp","ultimate":"ultimate-0-a514146a.webp","hit":"hit-0-d3471405.webp","fall-die":"fall-die-0-4ffbeeba.webp"},"detail":"detail-2b6a06f3.webp"} |
| vfx | OK | 64s | vfx-basic: vfx-basic-520ac2e5.webp 300x172 x16 234338B<br>vfx-ultimate: vfx-ultimate-2db8e3e4.webp 360x257 x24 539752B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\thiet-phien-ke-nu |
| sfx | OK | 2s | thiet-phien-ke-nu-basic         atk.mp4 1.77s +1.03s<br>thiet-phien-ke-nu-basic-hit   vfxatk.mp4 3.19s +0.84s<br>thiet-phien-ke-nu-ultimate     ulti.mp4 2.24s +0.25s<br>thiet-phien-ke-nu-ultimate-vfx  vfxulti.mp4 2.23s +0.57s<br>thiet-phien-ke-nu-ultimate-hit  vfxulti.mp4 3.14s +0.89s<br>thiet-phien-ke-nu-hit           hit.mp4 0.91s +0.36s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\ass |
| sfx-source | OK | 2s | thiet-phien-ke-nu-basic    giữ tiếng clip<br>thiet-phien-ke-nu-basic-hit giữ tiếng clip<br>thiet-phien-ke-nu-ultimate giữ tiếng clip<br>thiet-phien-ke-nu-ultimate-vfx giữ tiếng clip<br>thiet-phien-ke-nu-ultimate-hit giữ tiếng clip<br>thiet-phien-ke-nu-hit      giữ tiếng clip<br>thiet-phien-ke-nu-passive  sl_bdmw_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX S |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | thiet-phien-ke-nu -> assets/characters/thiet-phien-ke-nu/portrait-f35fbfe2.webp 166266 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/thiet-phien-ke-nu/portrait-f35fbfe2.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\thiet-phien-ke-nu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/rost |

Fix the failing step and re-run the same command.
