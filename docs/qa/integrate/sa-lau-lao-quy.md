# Integrate sa-lau-lao-quy (hero_splus_sa_lau_lao_quy) — FAIL

- pack: `C:\lt\packs\_batch720\sa-lau-lao-quy\out\sa-lau-lao-quy-6state-20261120-184418`
- bundle: `C:\lt\packs\_batch720\sa-lau-lao-quy\bundle.json`
- date: 2026-11-20T11:51:38.598Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 435s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | **FAIL** | 3s | idle parity: sa-lau-lao-quy-6state-20261120-184418  vs  idle.mp4  (30 loop frames, scale 0.555414)<br>  left edge    video   32.2px (max 2.2)  atlas  116.0px (max 15.0)  x3.6  SHAKE<br>  right edge   video    6.7px (max 1.1)  atlas    7.0px (max 1.0)  x1.1  ok<br>  body centre  video   16.1px (max 1.1)  atlas   57.5px (max 7.5)  x3.6  SHAKE<br>IDLE PARITY FAIL — packing adds motion the video does  |

Fix the failing step and re-run the same command.
