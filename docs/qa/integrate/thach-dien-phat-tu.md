# Integrate thach-dien-phat-tu (hero_splus_thach_dien_phat_tu) — FAIL

- pack: `C:\lt\packs\_batch720\thach-dien-phat-tu\out\thach-dien-phat-tu-6state-20261121-021531`
- bundle: `C:\lt\packs\_batch720\thach-dien-phat-tu\bundle.json`
- date: 2026-11-20T19:19:16.783Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 198s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: thach-dien-phat-tu-6state-20261121-021531  vs  idle.mp4  (30 loop frames, scale 0.533007)<br>  left edge    video   59.7px (max 4.3)  atlas   63.0px (max 5.0)  x1.1  ok<br>  right edge   video   30.9px (max 2.1)  atlas   31.0px (max 2.0)  x1.0  ok<br>  body centre  video   15.5px (max 1.6)  atlas   18.0px (max 1.5)  x1.2  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.46, worst 2.19<br>  seam (last -> first): 1.31 = 0.89x median<br>  window: frames 11..92, silhouette IoU 0.9396<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 7s | {"slug":"thach-dien-phat-tu","body":149,"foot":192.1,"pivot":120,"clips":{"idle":"idle-0-e6b5f21c.webp","run":"run-0-c0ca560a.webp","basic":"basic-0-fba67461.webp","ultimate":"ultimate-0-a51a7664.webp","hit":"hit-0-90aa0f7a.webp","fall-die":"fall-die-0-58c9880c.webp"},"detail":"detail-c338a6ef.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-4ff5c2f7.webp 300x169 x16 254324B<br>vfx-ultimate: vfx-ultimate-338ebbed.webp 360x202 x24 738616B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\thach-dien-phat-tu |
| sfx | OK | 1s | thach-dien-phat-tu-basic        atk.mp4 1.21s +1.24s<br>thach-dien-phat-tu-basic-hit   vfxatk.mp4 1.58s +1.02s<br>thach-dien-phat-tu-ultimate     ulti.mp4 1.79s +0.91s<br>thach-dien-phat-tu-ultimate-vfx  vfxulti.mp4 0.86s +1.35s<br>thach-dien-phat-tu-ultimate-hit  vfxulti.mp4 1.81s +0.75s<br>thach-dien-phat-tu-hit          hit.mp4 0.30s +0.43s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa |
| sfx-source | OK | 0s | thach-dien-phat-tu-basic   giữ tiếng clip<br>thach-dien-phat-tu-basic-hit giữ tiếng clip<br>thach-dien-phat-tu-ultimate giữ tiếng clip<br>thach-dien-phat-tu-ultimate-vfx giữ tiếng clip<br>thach-dien-phat-tu-ultimate-hit giữ tiếng clip<br>thach-dien-phat-tu-hit     giữ tiếng clip<br>thach-dien-phat-tu-passive kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>S |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | thach-dien-phat-tu -> assets/characters/thach-dien-phat-tu/portrait-1be0b13e.webp 95426 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/thach-dien-phat-tu/portrait-1be0b13e.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\thach-dien-phat-tu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/ro |

Fix the failing step and re-run the same command.
