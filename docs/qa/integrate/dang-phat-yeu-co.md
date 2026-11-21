# Integrate dang-phat-yeu-co (hero_splus_dang_phat_yeu_co) — FAIL

- pack: `C:\lt\packs\_batch720\dang-phat-yeu-co\out\dang-phat-yeu-co-6state-20261121-233441`
- bundle: `C:\lt\packs\_batch720\dang-phat-yeu-co\bundle.json`
- date: 2026-11-21T16:38:58.941Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 228s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 3s | idle parity: dang-phat-yeu-co-6state-20261121-233441  vs  idle.mp4  (30 loop frames, scale 0.720661)<br>  left edge    video   40.4px (max 2.9)  atlas   40.0px (max 3.0)  x1.0  ok<br>  right edge   video   43.2px (max 4.3)  atlas   43.0px (max 4.0)  x1.0  ok<br>  body centre  video   23.1px (max 1.4)  atlas   22.5px (max 2.0)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 2.60, worst 4.62<br>  seam (last -> first): 0.71 = 0.27x median<br>  window: frames 4..87, silhouette IoU 0.9828<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"dang-phat-yeu-co","body":188,"foot":202.1,"pivot":120,"clips":{"idle":"idle-0-4add948b.webp","run":"run-0-f7855303.webp","basic":"basic-0-6350c264.webp","ultimate":"ultimate-0-29b6d771.webp","hit":"hit-0-7327e3b1.webp","fall-die":"fall-die-0-100b60f6.webp"},"detail":"detail-eece25c2.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-67d36c88.webp 300x176 x16 264332B<br>vfx-ultimate: vfx-ultimate-9655a162.webp 360x221 x24 523604B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\dang-phat-yeu-co |
| sfx | OK | 1s | dang-phat-yeu-co-basic          atk.mp4 1.80s +0.99s<br>dang-phat-yeu-co-basic-hit   vfxatk.mp4 3.32s +0.71s<br>dang-phat-yeu-co-ultimate      ulti.mp4 1.49s +0.92s<br>dang-phat-yeu-co-ultimate-vfx  vfxulti.mp4 1.49s +0.71s<br>dang-phat-yeu-co-ultimate-hit  vfxulti.mp4 2.53s +1.04s<br>dang-phat-yeu-co-hit            hit.mp4 0.63s +0.75s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets |
| sfx-source | OK | 1s | dang-phat-yeu-co-basic     giữ tiếng clip<br>dang-phat-yeu-co-basic-hit giữ tiếng clip<br>dang-phat-yeu-co-ultimate  giữ tiếng clip<br>dang-phat-yeu-co-ultimate-vfx giữ tiếng clip<br>dang-phat-yeu-co-ultimate-hit giữ tiếng clip<br>dang-phat-yeu-co-hit       giữ tiếng clip<br>dang-phat-yeu-co-passive   sb013  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE P |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | dang-phat-yeu-co -> assets/characters/dang-phat-yeu-co/portrait-ca60565b.webp 121280 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/dang-phat-yeu-co/portrait-ca60565b.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\dang-phat-yeu-co-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/dang-phat-yeu |

Fix the failing step and re-run the same command.
