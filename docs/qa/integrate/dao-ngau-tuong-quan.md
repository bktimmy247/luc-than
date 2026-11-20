# Integrate dao-ngau-tuong-quan (hero_splus_dao_ngau_tuong_quan) — FAIL

- pack: `C:\lt\packs\_batch720\dao-ngau-tuong-quan\out\dao-ngau-tuong-quan-6state-20261120-174301`
- bundle: `C:\lt\packs\_batch720\dao-ngau-tuong-quan\bundle.json`
- date: 2026-11-20T10:52:05.918Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 538s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | **FAIL** | 3s | idle parity: dao-ngau-tuong-quan-6state-20261120-174301  vs  idle.mp4  (30 loop frames, scale 0.641176)<br>  left edge    video   48.7px (max 11.5)  atlas   92.0px (max 23.0)  x1.9  SHAKE<br>  right edge   video   18.0px (max 1.3)  atlas   19.0px (max 1.0)  x1.1  ok<br>  body centre  video   26.9px (max 5.8)  atlas   46.5px (max 11.0)  x1.7  ok<br>IDLE PARITY FAIL — packing adds motion the video d |

Fix the failing step and re-run the same command.
