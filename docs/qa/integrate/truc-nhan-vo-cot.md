# Integrate truc-nhan-vo-cot (hero_splus_truc_nhan_vo_cot) — FAIL

- pack: `C:\lt\packs\_batch720\truc-nhan-vo-cot\out\truc-nhan-vo-cot-6state-20261121-005940`
- bundle: `C:\lt\packs\_batch720\truc-nhan-vo-cot\bundle.json`
- date: 2026-11-20T18:03:30.947Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 202s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: truc-nhan-vo-cot-6state-20261121-005940  vs  idle.mp4  (30 loop frames, scale 0.659607)<br>  left edge    video    2.6px (max 1.3)  atlas    0.0px (max 0.0)  x0.0  ok<br>  right edge   video   27.7px (max 2.6)  atlas   26.0px (max 2.0)  x0.9  ok<br>  body centre  video   15.2px (max 1.3)  atlas   13.0px (max 1.0)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.64, worst 3.09<br>  seam (last -> first): 2.18 = 1.32x median<br>  window: frames 11..77, silhouette IoU 0.8793<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"truc-nhan-vo-cot","body":187,"foot":194.3,"pivot":120,"clips":{"idle":"idle-0-dc3830cb.webp","run":"run-0-927f7340.webp","basic":"basic-0-8b2df258.webp","ultimate":"ultimate-0-f634d6f7.webp","hit":"hit-0-57862120.webp","fall-die":"fall-die-0-c12bdee4.webp"},"detail":"detail-bbec237c.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-c123b2e4.webp 300x169 x16 267918B<br>vfx-ultimate: vfx-ultimate-8abcd720.webp 360x222 x24 772992B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\truc-nhan-vo-cot |
| sfx | OK | 1s | truc-nhan-vo-cot-basic          atk.mp4 2.18s +0.74s<br>truc-nhan-vo-cot-basic-hit   vfxatk.mp4 2.14s +1.09s<br>truc-nhan-vo-cot-ultimate      ulti.mp4 2.55s +0.58s<br>truc-nhan-vo-cot-ultimate-vfx  vfxulti.mp4 1.20s +0.81s<br>truc-nhan-vo-cot-ultimate-hit  vfxulti.mp4 2.71s +0.66s<br>truc-nhan-vo-cot-hit            hit.mp4 0.72s +0.67s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets |
| sfx-source | OK | 0s | truc-nhan-vo-cot-basic     giữ tiếng clip<br>truc-nhan-vo-cot-basic-hit giữ tiếng clip<br>truc-nhan-vo-cot-ultimate  giữ tiếng clip<br>truc-nhan-vo-cot-ultimate-vfx giữ tiếng clip<br>truc-nhan-vo-cot-ultimate-hit giữ tiếng clip<br>truc-nhan-vo-cot-hit       giữ tiếng clip<br>truc-nhan-vo-cot-passive   sb013  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE P |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | truc-nhan-vo-cot -> assets/characters/truc-nhan-vo-cot/portrait-bbd36eab.webp 94212 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/truc-nhan-vo-cot/portrait-bbd36eab.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\truc-nhan-vo-cot-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/truc-nhan-vo- |

Fix the failing step and re-run the same command.
