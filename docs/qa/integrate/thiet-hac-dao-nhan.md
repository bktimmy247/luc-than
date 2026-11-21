# Integrate thiet-hac-dao-nhan (hero_splus_thiet_hac_dao_nhan) — FAIL

- pack: `C:\lt\packs\_batch720\thiet-hac-dao-nhan\out\thiet-hac-dao-nhan-6state-20261121-124904`
- bundle: `C:\lt\packs\_batch720\thiet-hac-dao-nhan\bundle.json`
- date: 2026-11-21T05:53:30.134Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 239s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: thiet-hac-dao-nhan-6state-20261121-124904  vs  idle.mp4  (30 loop frames, scale 0.578249)<br>  left edge    video  624.5px (max 38.2)  atlas  621.0px (max 38.0)  x1.0  ok<br>  right edge   video  607.2px (max 41.6)  atlas  594.0px (max 41.0)  x1.0  ok<br>  body centre  video   42.2px (max 4.6)  atlas   45.5px (max 5.5)  x1.1  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 10.12, worst 12.52<br>  seam (last -> first): 0.67 = 0.07x median<br>  window: frames 4..103, silhouette IoU 0.9725<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 8s | {"slug":"thiet-hac-dao-nhan","body":134,"foot":185.3,"pivot":124,"clips":{"idle":"idle-0-dd3b49f3.webp","run":"run-0-160fa4d8.webp","basic":"basic-0-98661875.webp","ultimate":"ultimate-0-2cd03dc4.webp","hit":"hit-0-e345c653.webp","fall-die":"fall-die-0-a015b5c8.webp"},"detail":"detail-3c35caea.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-9bd75ef8.webp 300x169 x16 311398B<br>vfx-ultimate: vfx-ultimate-ae512ea6.webp 360x209 x24 723440B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\thiet-hac-dao-nhan |
| sfx | OK | 1s | thiet-hac-dao-nhan-basic        atk.mp4 2.52s +1.02s<br>thiet-hac-dao-nhan-basic-hit   vfxatk.mp4 3.02s +1.50s<br>thiet-hac-dao-nhan-ultimate-vfx  vfxulti.mp4 2.06s +0.57s<br>thiet-hac-dao-nhan-ultimate-hit  vfxulti.mp4 3.11s +1.30s<br>thiet-hac-dao-nhan-hit          hit.mp4 1.27s +1.05s<br>WARN ultimate: no sound event in ulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audi |
| sfx-source | OK | 1s | thiet-hac-dao-nhan-basic   giữ tiếng clip<br>thiet-hac-dao-nhan-basic-hit giữ tiếng clip<br>thiet-hac-dao-nhan-ultimate sl_bdmw_c  ← kho Kiếm Thế<br>thiet-hac-dao-nhan-ultimate-vfx giữ tiếng clip<br>thiet-hac-dao-nhan-ultimate-hit giữ tiếng clip<br>thiet-hac-dao-nhan-hit     giữ tiếng clip<br>thiet-hac-dao-nhan-passive sl_dmdj_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0  |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | thiet-hac-dao-nhan -> assets/characters/thiet-hac-dao-nhan/portrait-b829e15b.webp 78850 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/thiet-hac-dao-nhan/portrait-b829e15b.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\thiet-hac-dao-nhan-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/ro |

Fix the failing step and re-run the same command.
