# Integrate toan-ban-thuong-nhan (hero_splus_toan_ban_thuong_nhan) — FAIL

- pack: `C:\lt\packs\_batch720\toan-ban-thuong-nhan\out\toan-ban-thuong-nhan-6state-20261120-200859`
- bundle: `C:\lt\packs\_batch720\toan-ban-thuong-nhan\bundle.json`
- date: 2026-11-20T13:17:23.498Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 405s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 2s |   ]<br>} |
| parity | OK | 5s | idle parity: toan-ban-thuong-nhan-6state-20261120-200859  vs  idle.mp4  (30 loop frames, scale 0.535627)<br>  left edge    video   15.0px (max 2.1)  atlas   10.0px (max 1.0)  x0.7  ok<br>  right edge   video   82.5px (max 18.2)  atlas   34.0px (max 3.0)  x0.4  ok<br>  body centre  video   45.5px (max 9.1)  atlas   19.0px (max 2.0)  x0.4  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.41, worst 1.95<br>  seam (last -> first): 2.26 = 1.60x median<br>  window: frames 15..72, silhouette IoU 0.9565<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 16s | {"slug":"toan-ban-thuong-nhan","body":144,"foot":193.1,"pivot":120,"clips":{"idle":"idle-0-fcbb9954.webp","run":"run-0-7ab7d22d.webp","basic":"basic-0-1b4813b1.webp","ultimate":"ultimate-0-b3cd7ca8.webp","hit":"hit-0-882bd67f.webp","fall-die":"fall-die-0-58712146.webp"},"detail":"detail-fa878160.webp"} |
| vfx | OK | 64s | vfx-basic: vfx-basic-3e29761c.webp 300x169 x16 347262B<br>vfx-ultimate: vfx-ultimate-b6630e91.webp 360x202 x24 753178B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\toan-ban-thuong-nhan |
| sfx | OK | 1s | toan-ban-thuong-nhan-basic      atk.mp4 1.03s +1.55s<br>toan-ban-thuong-nhan-basic-hit   vfxatk.mp4 1.34s +1.04s<br>toan-ban-thuong-nhan-ultimate     ulti.mp4 2.28s +0.74s<br>toan-ban-thuong-nhan-ultimate-vfx  vfxulti.mp4 1.20s +1.01s<br>toan-ban-thuong-nhan-hit        hit.mp4 0.30s +0.76s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\as |
| sfx-source | OK | 3s | toan-ban-thuong-nhan-basic giữ tiếng clip<br>toan-ban-thuong-nhan-basic-hit giữ tiếng clip<br>toan-ban-thuong-nhan-ultimate giữ tiếng clip<br>toan-ban-thuong-nhan-ultimate-vfx giữ tiếng clip<br>toan-ban-thuong-nhan-ultimate-hit sl_fmdf_f  ← kho Kiếm Thế<br>toan-ban-thuong-nhan-hit   giữ tiếng clip<br>toan-ban-thuong-nhan-passive sl_bdmw_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 p |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | toan-ban-thuong-nhan -> assets/characters/toan-ban-thuong-nhan/portrait-c50fa3ad.webp 112562 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/toan-ban-thuong-nhan/portrait-c50fa3ad.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\toan-ban-thuong-nhan-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/her |

Fix the failing step and re-run the same command.
