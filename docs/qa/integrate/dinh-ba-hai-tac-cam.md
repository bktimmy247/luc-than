# Integrate dinh-ba-hai-tac-cam (hero_splus_dinh_ba_hai_tac_cam) — FAIL

- pack: `C:\lt\packs\_batch720\dinh-ba-hai-tac-cam\out\dinh-ba-hai-tac-cam-6state-20261120-175211`
- bundle: `C:\lt\packs\_batch720\dinh-ba-hai-tac-cam\bundle.json`
- date: 2026-11-20T10:59:08.585Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 408s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 2s |   ]<br>} |
| parity | **FAIL** | 7s | idle parity: dinh-ba-hai-tac-cam-6state-20261120-175211  vs  idle.mp4  (30 loop frames, scale 0.6976)<br>  left edge    video   68.4px (max 5.6)  atlas  161.0px (max 20.0)  x2.4  SHAKE<br>  right edge   video   22.3px (max 1.4)  atlas   21.0px (max 2.0)  x0.9  ok<br>  body centre  video   43.3px (max 3.5)  atlas   81.0px (max 10.0)  x1.9  SHAKE<br>IDLE PARITY FAIL — packing adds motion the video d |

Fix the failing step and re-run the same command.
