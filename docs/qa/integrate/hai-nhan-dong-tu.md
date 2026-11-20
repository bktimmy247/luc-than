# Integrate hai-nhan-dong-tu (hero_splus_hai_nhan_dong_tu) — FAIL

- pack: `C:\lt\packs\_batch720\hai-nhan-dong-tu\out\hai-nhan-dong-tu-6state-20261120-175914`
- bundle: `C:\lt\packs\_batch720\hai-nhan-dong-tu\bundle.json`
- date: 2026-11-20T11:06:22.262Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 421s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | **FAIL** | 6s | idle parity: hai-nhan-dong-tu-6state-20261120-175914  vs  idle.mp4  (30 loop frames, scale 0.711256)<br>  left edge    video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  right edge   video    0.0px (max 0.0)  atlas   38.0px (max 18.0)  x3800.0  SHAKE<br>  body centre  video    0.0px (max 0.0)  atlas   19.0px (max 9.0)  x1900.0  SHAKE<br>IDLE PARITY FAIL — packing adds motion the vid |

Fix the failing step and re-run the same command.
