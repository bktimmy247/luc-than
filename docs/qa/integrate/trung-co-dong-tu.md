# Integrate trung-co-dong-tu (hero_splus_trung_co_dong_tu) — FAIL

- pack: `C:\lt\packs\_batch720\trung-co-dong-tu\out\trung-co-dong-tu-6state-20261121-174923`
- bundle: `C:\lt\packs\_batch720\trung-co-dong-tu\bundle.json`
- date: 2026-11-21T10:53:59.173Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 248s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: trung-co-dong-tu-6state-20261121-174923  vs  idle.mp4  (30 loop frames, scale 0.535627)<br>  left edge    video   15.0px (max 1.1)  atlas   16.0px (max 1.0)  x1.1  ok<br>  right edge   video   17.1px (max 1.1)  atlas   15.0px (max 1.0)  x0.9  ok<br>  body centre  video   15.0px (max 1.1)  atlas   11.5px (max 1.0)  x0.8  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.05, worst 1.32<br>  seam (last -> first): 1.09 = 1.04x median<br>  window: frames 9..66, silhouette IoU 0.9699<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 8s | {"slug":"trung-co-dong-tu","body":144,"foot":193.1,"pivot":120,"clips":{"idle":"idle-0-958f92e5.webp","run":"run-0-0d6eb1ba.webp","basic":"basic-0-20dd478c.webp","ultimate":"ultimate-0-1c1eb5e3.webp","hit":"hit-0-5d7855ba.webp","fall-die":"fall-die-0-895a1aaa.webp"},"detail":"detail-7727f87f.webp"} |
| vfx | OK | 11s | vfx-basic: vfx-basic-91739136.webp 300x169 x16 296190B<br>vfx-ultimate: vfx-ultimate-d024e800.webp 360x201 x24 624188B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\trung-co-dong-tu |
| sfx | OK | 1s | trung-co-dong-tu-basic          atk.mp4 1.77s +0.85s<br>trung-co-dong-tu-basic-hit   vfxatk.mp4 2.21s +1.33s<br>trung-co-dong-tu-ultimate      ulti.mp4 2.62s +1.41s<br>trung-co-dong-tu-ultimate-vfx  vfxulti.mp4 1.37s +1.60s<br>trung-co-dong-tu-ultimate-hit  vfxulti.mp4 3.20s +0.83s<br>trung-co-dong-tu-hit            hit.mp4 0.94s +0.39s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets |
| sfx-source | OK | 0s | trung-co-dong-tu-basic     giữ tiếng clip<br>trung-co-dong-tu-basic-hit giữ tiếng clip<br>trung-co-dong-tu-ultimate  giữ tiếng clip<br>trung-co-dong-tu-ultimate-vfx giữ tiếng clip<br>trung-co-dong-tu-ultimate-hit giữ tiếng clip<br>trung-co-dong-tu-hit       giữ tiếng clip<br>trung-co-dong-tu-passive   sb013  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE P |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | trung-co-dong-tu -> assets/characters/trung-co-dong-tu/portrait-aa1c88e5.webp 117226 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/trung-co-dong-tu/portrait-aa1c88e5.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\trung-co-dong-tu-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster |

Fix the failing step and re-run the same command.
