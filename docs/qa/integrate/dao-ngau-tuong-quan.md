# Integrate dao-ngau-tuong-quan (hero_splus_dao_ngau_tuong_quan) — FAIL

- pack: `C:\lt\packs\_batch720\dao-ngau-tuong-quan\out\dao-ngau-tuong-quan-6state-20261121-060148`
- bundle: `C:\lt\packs\_batch720\dao-ngau-tuong-quan\bundle.json`
- date: 2026-11-20T23:05:36.984Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 200s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity-override | OK | 0s | alpha 120: Vat pham mo (dau/chuong) o vien tao vien nhieu frame; alpha 120 cho 0.9-1.0x tren ca 3 metric. |
| parity | OK | 2s | idle parity: dao-ngau-tuong-quan-6state-20261121-060148  vs  idle.mp4  (30 loop frames, scale 0.641176)<br>  left edge    video   56.4px (max 5.1)  atlas   49.0px (max 5.0)  x0.9  ok<br>  right edge   video   15.4px (max 1.3)  atlas   14.0px (max 1.0)  x0.9  ok<br>  body centre  video   30.8px (max 2.6)  atlas   26.5px (max 2.5)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.06, worst 1.94<br>  seam (last -> first): 1.11 = 1.05x median<br>  window: frames 19..88, silhouette IoU 0.9291<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"dao-ngau-tuong-quan","body":169,"foot":201.3,"pivot":120,"clips":{"idle":"idle-0-61edf651.webp","run":"run-0-e61e9a4d.webp","basic":"basic-0-dfe783fd.webp","ultimate":"ultimate-0-28d9943a.webp","hit":"hit-0-483dfa57.webp","fall-die":"fall-die-0-3c4829c9.webp"},"detail":"detail-bbe780f3.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-b36b3a5f.webp 300x169 x16 241540B<br>vfx-ultimate: vfx-ultimate-ec4b64cb.webp 360x233 x24 642860B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\dao-ngau-tuong-quan |
| sfx | OK | 1s | dao-ngau-tuong-quan-basic       atk.mp4 2.37s +0.43s<br>dao-ngau-tuong-quan-basic-hit   vfxatk.mp4 1.97s +1.37s<br>dao-ngau-tuong-quan-ultimate     ulti.mp4 3.14s +0.73s<br>dao-ngau-tuong-quan-ultimate-vfx  vfxulti.mp4 1.01s +1.43s<br>dao-ngau-tuong-quan-ultimate-hit  vfxulti.mp4 3.20s +0.83s<br>dao-ngau-tuong-quan-hit         hit.mp4 0.39s +0.48s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-7 |
| sfx-source | OK | 0s | dao-ngau-tuong-quan-basic  giữ tiếng clip<br>dao-ngau-tuong-quan-basic-hit giữ tiếng clip<br>dao-ngau-tuong-quan-ultimate giữ tiếng clip<br>dao-ngau-tuong-quan-ultimate-vfx giữ tiếng clip<br>dao-ngau-tuong-quan-ultimate-hit giữ tiếng clip<br>dao-ngau-tuong-quan-hit    giữ tiếng clip<br>dao-ngau-tuong-quan-passive kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu) |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | dao-ngau-tuong-quan -> assets/characters/dao-ngau-tuong-quan/portrait-08f9e743.webp 114464 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/dao-ngau-tuong-quan/portrait-08f9e743.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\dao-ngau-tuong-quan-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/ |

Fix the failing step and re-run the same command.
