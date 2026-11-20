# Integrate qua-nhan-khong-mat (hero_splus_qua_nhan_khong_mat) — FAIL

- pack: `C:\lt\packs\_batch720\qua-nhan-khong-mat\out\qua-nhan-khong-mat-6state-20261120-183517`
- bundle: `C:\lt\packs\_batch720\qua-nhan-khong-mat\bundle.json`
- date: 2026-11-20T11:44:13.592Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 449s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 2s |   ]<br>} |
| parity | OK | 2s | idle parity: qua-nhan-khong-mat-6state-20261120-183517  vs  idle.mp4  (30 loop frames, scale 0.663623)<br>  left edge    video   21.2px (max 2.7)  atlas   24.0px (max 2.0)  x1.1  ok<br>  right edge   video   23.9px (max 2.7)  atlas   21.0px (max 2.0)  x0.9  ok<br>  body centre  video   15.9px (max 2.0)  atlas   19.5px (max 2.0)  x1.2  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 0.84, worst 1.48<br>  seam (last -> first): 0.48 = 0.57x median<br>  window: frames 6..66, silhouette IoU 0.972<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 15s | {"slug":"qua-nhan-khong-mat","body":177,"foot":207.4,"pivot":120,"clips":{"idle":"idle-0-2bcee16c.webp","run":"run-0-e803e5ff.webp","basic":"basic-0-be529c91.webp","ultimate":"ultimate-0-0a99dbfd.webp","hit":"hit-0-5d045994.webp","fall-die":"fall-die-0-a8f07080.webp"},"detail":"detail-02f3cb5f.webp"} |
| vfx | OK | 59s | vfx-basic: vfx-basic-3f81bf5b.webp 300x163 x16 204998B<br>vfx-ultimate: vfx-ultimate-b74c5d42.webp 360x307 x24 1088770B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\qua-nhan-khong-mat |
| sfx | OK | 2s | qua-nhan-khong-mat-basic        atk.mp4 3.28s +0.25s<br>qua-nhan-khong-mat-basic-hit   vfxatk.mp4 1.51s +0.67s<br>qua-nhan-khong-mat-ultimate     ulti.mp4 1.18s +1.43s<br>qua-nhan-khong-mat-ultimate-vfx  vfxulti.mp4 0.15s +0.79s<br>qua-nhan-khong-mat-ultimate-hit  vfxulti.mp4 1.11s +0.90s<br>qua-nhan-khong-mat-hit          hit.mp4 0.68s +0.32s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa |
| sfx-source | OK | 2s | qua-nhan-khong-mat-basic   giữ tiếng clip<br>qua-nhan-khong-mat-basic-hit giữ tiếng clip<br>qua-nhan-khong-mat-ultimate giữ tiếng clip<br>qua-nhan-khong-mat-ultimate-vfx giữ tiếng clip<br>qua-nhan-khong-mat-ultimate-hit giữ tiếng clip<br>qua-nhan-khong-mat-hit     giữ tiếng clip<br>qua-nhan-khong-mat-passive sb013  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX S |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | qua-nhan-khong-mat -> assets/characters/qua-nhan-khong-mat/portrait-4ea49bc6.webp 78254 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/qua-nhan-khong-mat/portrait-4ea49bc6.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\qua-nhan-khong-mat-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/qua-nhan- |

Fix the failing step and re-run the same command.
