# Integrate thach-dien-phat-tu (hero_splus_thach_dien_phat_tu) — FAIL

- pack: `C:\lt\packs\_batch720\thach-dien-phat-tu\out\thach-dien-phat-tu-6state-20261120-232247`
- bundle: `C:\lt\packs\_batch720\thach-dien-phat-tu\bundle.json`
- date: 2026-11-20T16:25:56.937Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 183s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: thach-dien-phat-tu-6state-20261120-232247  vs  idle.mp4  (30 loop frames, scale 0.533007)<br>  left edge    video  117.3px (max 9.6)  atlas  119.0px (max 9.0)  x1.0  ok<br>  right edge   video  100.2px (max 10.7)  atlas   99.0px (max 10.0)  x1.0  ok<br>  body centre  video   41.6px (max 3.2)  atlas   41.0px (max 3.0)  x1.0  ok<br>IDLE PARITY PASS |
| seam | **FAIL** | 4s |   step between packed frames: median 2.44, worst 4.54<br>  seam (last -> first): 4.03 = 1.65x median<br>  window: frames 9..65, silhouette IoU 0.8949<br>LOOP SEAM FAIL: seam 1.65x median > 1.6x — the wrap shows a hitch |

Fix the failing step and re-run the same command.
