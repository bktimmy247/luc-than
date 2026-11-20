# Integrate cham-tam-y-quy (hero_splus_cham_tam_y_quy) — FAIL

- pack: `C:\lt\packs\_batch720\cham-tam-y-quy\out\cham-tam-y-quy-6state-20261120-223813`
- bundle: `C:\lt\packs\_batch720\cham-tam-y-quy\bundle.json`
- date: 2026-11-20T15:41:24.268Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 184s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: cham-tam-y-quy-6state-20261120-223813  vs  idle.mp4  (30 loop frames, scale 0.640235)<br>  left edge    video   28.2px (max 7.7)  atlas   29.0px (max 8.0)  x1.0  ok<br>  right edge   video   32.0px (max 5.1)  atlas   30.0px (max 3.0)  x0.9  ok<br>  body centre  video   13.4px (max 3.2)  atlas   16.5px (max 3.5)  x1.2  ok<br>IDLE PARITY PASS |
| seam | **FAIL** | 4s |   step between packed frames: median 1.63, worst 2.21<br>  seam (last -> first): 2.76 = 1.69x median<br>  window: frames 7..66, silhouette IoU 0.9288<br>LOOP SEAM FAIL: seam 1.69x median > 1.6x — the wrap shows a hitch |

Fix the failing step and re-run the same command.
