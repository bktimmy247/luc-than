# Integrate huong-hoa-vo-dau-tang (hero_splus_huong_hoa_vo_dau_tang) — FAIL

- pack: `C:\lt\packs\_batch720\huong-hoa-vo-dau-tang\out\huong-hoa-vo-dau-tang-6state-20261120-220526`
- bundle: `C:\lt\packs\_batch720\huong-hoa-vo-dau-tang\bundle.json`
- date: 2026-11-20T15:08:30.981Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 178s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: huong-hoa-vo-dau-tang-6state-20261120-220526  vs  idle.mp4  (30 loop frames, scale 0.621969)<br>  left edge    video   22.4px (max 2.5)  atlas   21.0px (max 3.0)  x0.9  ok<br>  right edge   video   37.3px (max 3.7)  atlas   37.0px (max 4.0)  x1.0  ok<br>  body centre  video   12.4px (max 1.9)  atlas   14.0px (max 1.5)  x1.1  ok<br>IDLE PARITY PASS |
| seam | **FAIL** | 4s |   step between packed frames: median 1.32, worst 1.75<br>  seam (last -> first): 3.78 = 2.86x median<br>  window: frames 6..53, silhouette IoU 0.867<br>LOOP SEAM FAIL: seam 2.86x median > 1.6x — the wrap shows a hitch |

Fix the failing step and re-run the same command.
