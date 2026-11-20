# Integrate xich-nhat-dao-dong (hero_splus_xich_nhat_dao_dong) — FAIL

- pack: `C:\lt\packs\_batch720\xich-nhat-dao-dong\out\xich-nhat-dao-dong-6state-20261120-203935`
- bundle: `C:\lt\packs\_batch720\xich-nhat-dao-dong\bundle.json`
- date: 2026-11-20T13:54:26.602Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 726s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 4s |   ]<br>} |
| parity | OK | 6s | idle parity: xich-nhat-dao-dong-6state-20261120-203935  vs  idle.mp4  (30 loop frames, scale 0.656627)<br>  left edge    video   39.4px (max 3.9)  atlas   40.0px (max 4.0)  x1.0  ok<br>  right edge   video    9.2px (max 1.3)  atlas   13.0px (max 1.0)  x1.4  ok<br>  body centre  video   24.3px (max 2.0)  atlas   25.5px (max 2.5)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 8s |   step between packed frames: median 2.79, worst 4.06<br>  seam (last -> first): 4.32 = 1.55x median<br>  window: frames 7..93, silhouette IoU 0.9093<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 30s | {"slug":"xich-nhat-dao-dong","body":174,"foot":204.9,"pivot":120,"clips":{"idle":"idle-0-6dca3ab8.webp","run":"run-0-4b2b5d81.webp","basic":"basic-0-a6fd5d27.webp","ultimate":"ultimate-0-27040262.webp","hit":"hit-0-b1e8d1fd.webp","fall-die":"fall-die-0-f2558ff5.webp"},"detail":"detail-2e1fc3a2.webp"} |
| vfx | OK | 107s | vfx-basic: vfx-basic-3a0881aa.webp 300x169 x16 306638B<br>vfx-ultimate: vfx-ultimate-8b460eaa.webp 360x229 x24 502064B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\xich-nhat-dao-dong |
| sfx | OK | 4s | xich-nhat-dao-dong-basic        atk.mp4 1.34s +1.05s<br>xich-nhat-dao-dong-basic-hit   vfxatk.mp4 2.45s +1.28s<br>xich-nhat-dao-dong-ultimate     ulti.mp4 2.17s +0.66s<br>xich-nhat-dao-dong-ultimate-vfx  vfxulti.mp4 2.55s +0.56s<br>xich-nhat-dao-dong-ultimate-hit  vfxulti.mp4 2.87s +1.16s<br>xich-nhat-dao-dong-hit          hit.mp4 0.37s +0.83s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa |
| sfx-source | OK | 2s | xich-nhat-dao-dong-basic   giữ tiếng clip<br>xich-nhat-dao-dong-basic-hit giữ tiếng clip<br>xich-nhat-dao-dong-ultimate giữ tiếng clip<br>xich-nhat-dao-dong-ultimate-vfx giữ tiếng clip<br>xich-nhat-dao-dong-ultimate-hit giữ tiếng clip<br>xich-nhat-dao-dong-hit     giữ tiếng clip<br>xich-nhat-dao-dong-passive tr_bsqf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>S |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | xich-nhat-dao-dong -> assets/characters/xich-nhat-dao-dong/portrait-aa2309ec.webp 119668 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/xich-nhat-dao-dong/portrait-aa2309ec.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\xich-nhat-dao-dong-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/ro |

Fix the failing step and re-run the same command.
