# Integrate thach-thai-mau (hero_splus_thach_thai_mau) — FAIL

- pack: `C:\lt\packs\_batch720\thach-thai-mau\out\thach-thai-mau-6state-20261120-193903`
- bundle: `C:\lt\packs\_batch720\thach-thai-mau\bundle.json`
- date: 2026-11-20T12:49:37.497Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 568s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 9s | idle parity: thach-thai-mau-6state-20261120-193903  vs  idle.mp4  (30 loop frames, scale 0.647845)<br>  left edge    video   38.9px (max 2.6)  atlas   42.0px (max 3.0)  x1.1  ok<br>  right edge   video   20.7px (max 2.6)  atlas   26.0px (max 2.0)  x1.3  ok<br>  body centre  video   25.9px (max 2.6)  atlas   27.0px (max 2.5)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 6s |   step between packed frames: median 2.53, worst 3.24<br>  seam (last -> first): 0.65 = 0.26x median<br>  window: frames 6..91, silhouette IoU 0.9952<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 19s | {"slug":"thach-thai-mau","body":172,"foot":193.4,"pivot":120,"clips":{"idle":"idle-0-024f6d87.webp","run":"run-0-9eb2c159.webp","basic":"basic-0-4e655b9e.webp","ultimate":"ultimate-0-e4ab3e12.webp","hit":"hit-0-50744146.webp","fall-die":"fall-die-0-53eb0d44.webp"},"detail":"detail-1446990d.webp"} |
| vfx | OK | 24s | vfx-basic: vfx-basic-2ef1d0e6.webp 300x158 x16 203708B<br>vfx-ultimate: vfx-ultimate-484c9462.webp 360x199 x24 513132B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\thach-thai-mau |
| sfx | OK | 2s | thach-thai-mau-basic            atk.mp4 1.86s +1.59s<br>thach-thai-mau-basic-hit     vfxatk.mp4 1.53s +1.46s<br>thach-thai-mau-ultimate        ulti.mp4 2.39s +1.60s<br>thach-thai-mau-ultimate-vfx  vfxulti.mp4 1.03s +0.25s<br>thach-thai-mau-ultimate-hit  vfxulti.mp4 2.12s +1.60s<br>thach-thai-mau-hit              hit.mp4 0.63s +0.52s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\aud |
| sfx-source | OK | 1s | thach-thai-mau-basic       giữ tiếng clip<br>thach-thai-mau-basic-hit   giữ tiếng clip<br>thach-thai-mau-ultimate    giữ tiếng clip<br>thach-thai-mau-ultimate-vfx giữ tiếng clip<br>thach-thai-mau-ultimate-hit giữ tiếng clip<br>thach-thai-mau-hit         giữ tiếng clip<br>thach-thai-mau-passive     kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE P |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | thach-thai-mau -> assets/characters/thach-thai-mau/portrait-af011cdc.webp 146228 bytes |
| landmark | **FAIL** | 1s | LANDMARK FAIL: no reviewed face landmark for assets/characters/thach-thai-mau/portrait-af011cdc.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\thach-thai-mau-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/thach-thai-mau/po |

Fix the failing step and re-run the same command.
