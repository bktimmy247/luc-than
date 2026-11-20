# Integrate chi-dien-hon-su (hero_splus_chi_dien_hon_su) — FAIL

- pack: `C:\lt\packs\_batch720\chi-dien-hon-su\out\chi-dien-hon-su-6state-20261120-163754`
- bundle: `C:\lt\packs\_batch720\chi-dien-hon-su\bundle.json`
- date: 2026-11-20T09:47:58.309Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 595s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | **FAIL** | 7s | idle parity: chi-dien-hon-su-6state-20261120-163754  vs  idle.mp4  (30 loop frames, scale 0.75043)<br>  left edge    video    6.0px (max 1.5)  atlas   62.0px (max 16.0)  x10.3  SHAKE<br>  right edge   video   58.5px (max 28.5)  atlas   86.0px (max 25.0)  x1.5  ok<br>  body centre  video   30.8px (max 13.9)  atlas   65.0px (max 14.0)  x2.1  SHAKE<br>IDLE PARITY FAIL — packing adds motion the video  |

Fix the failing step and re-run the same command.
