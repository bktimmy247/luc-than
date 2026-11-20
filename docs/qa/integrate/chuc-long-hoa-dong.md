# Integrate chuc-long-hoa-dong (hero_splus_chuc_long_hoa_dong) — FAIL

- pack: `C:\lt\packs\_batch720\chuc-long-hoa-dong\out\chuc-long-hoa-dong-6state-20261120-230158`
- bundle: `C:\lt\packs\_batch720\chuc-long-hoa-dong\bundle.json`
- date: 2026-11-20T16:04:56.273Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 169s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 3s | idle parity: chuc-long-hoa-dong-6state-20261120-230158  vs  idle.mp4  (30 loop frames, scale 0.730318)<br>  left edge    video   19.0px (max 1.5)  atlas   15.0px (max 2.0)  x0.8  ok<br>  right edge   video  119.8px (max 20.4)  atlas  116.0px (max 20.0)  x1.0  ok<br>  body centre  video   63.5px (max 9.5)  atlas   61.5px (max 10.0)  x1.0  ok<br>IDLE PARITY PASS |
| seam | **FAIL** | 5s |   step between packed frames: median 2.74, worst 3.82<br>  seam (last -> first): 5.05 = 1.84x median<br>  window: frames 5..64, silhouette IoU 0.877<br>LOOP SEAM FAIL: seam 1.84x median > 1.6x — the wrap shows a hitch |

Fix the failing step and re-run the same command.
