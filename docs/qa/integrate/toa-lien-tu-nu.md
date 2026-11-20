# Integrate toa-lien-tu-nu (hero_splus_toa_lien_tu_nu) — FAIL

- pack: `C:\lt\packs\_batch720\toa-lien-tu-nu\out\toa-lien-tu-nu-6state-20261120-195830`
- bundle: `C:\lt\packs\_batch720\toa-lien-tu-nu\bundle.json`
- date: 2026-11-20T13:08:55.145Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 531s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 4s |   ]<br>} |
| parity | OK | 6s | idle parity: toa-lien-tu-nu-6state-20261120-195830  vs  idle.mp4  (30 loop frames, scale 0.59808)<br>  left edge    video  114.8px (max 19.1)  atlas   69.0px (max 14.0)  x0.6  ok<br>  right edge   video   62.2px (max 7.2)  atlas   61.0px (max 7.0)  x1.0  ok<br>  body centre  video   67.0px (max 10.2)  atlas   47.0px (max 6.0)  x0.7  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.64, worst 2.37<br>  seam (last -> first): 1.86 = 1.13x median<br>  window: frames 13..96, silhouette IoU 0.9469<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 25s | {"slug":"toa-lien-tu-nu","body":127,"foot":179.7,"pivot":156,"clips":{"idle":"idle-0-1671eb00.webp","run":"run-0-1b3b75c0.webp","basic":"basic-0-4f6524ff.webp","ultimate":"ultimate-0-03a1aea4.webp","hit":"hit-0-bcaeda25.webp","fall-die":"fall-die-0-5c3c64eb.webp"},"detail":"detail-a088252a.webp"} |
| vfx | OK | 48s | vfx-basic: vfx-basic-a943f9fd.webp 300x169 x16 210790B<br>vfx-ultimate: vfx-ultimate-b38b25b8.webp 360x202 x24 886580B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\toa-lien-tu-nu |
| sfx | OK | 1s | toa-lien-tu-nu-basic            atk.mp4 1.15s +0.54s<br>toa-lien-tu-nu-basic-hit     vfxatk.mp4 3.17s +0.86s<br>toa-lien-tu-nu-ultimate        ulti.mp4 1.26s +1.60s<br>toa-lien-tu-nu-ultimate-vfx  vfxulti.mp4 2.41s +0.88s<br>toa-lien-tu-nu-ultimate-hit  vfxulti.mp4 3.40s +0.63s<br>toa-lien-tu-nu-hit              hit.mp4 0.47s +0.63s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\aud |
| sfx-source | OK | 1s | toa-lien-tu-nu-basic       giữ tiếng clip<br>toa-lien-tu-nu-basic-hit   giữ tiếng clip<br>toa-lien-tu-nu-ultimate    giữ tiếng clip<br>toa-lien-tu-nu-ultimate-vfx giữ tiếng clip<br>toa-lien-tu-nu-ultimate-hit giữ tiếng clip<br>toa-lien-tu-nu-hit         giữ tiếng clip<br>toa-lien-tu-nu-passive     sl_bdmw_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE P |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 2s | toa-lien-tu-nu -> assets/characters/toa-lien-tu-nu/portrait-f21cdad7.webp 71548 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/toa-lien-tu-nu/portrait-f21cdad7.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\toa-lien-tu-nu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-por |

Fix the failing step and re-run the same command.
