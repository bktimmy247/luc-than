# Integrate huong-hoa-vo-dau-tang (hero_splus_huong_hoa_vo_dau_tang) — FAIL

- pack: `C:\lt\packs\_batch720\huong-hoa-vo-dau-tang\out\huong-hoa-vo-dau-tang-6state-20261121-010931`
- bundle: `C:\lt\packs\_batch720\huong-hoa-vo-dau-tang\bundle.json`
- date: 2026-11-20T18:13:04.332Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 183s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: huong-hoa-vo-dau-tang-6state-20261121-010931  vs  idle.mp4  (30 loop frames, scale 0.621969)<br>  left edge    video   39.8px (max 3.7)  atlas   38.0px (max 3.0)  x1.0  ok<br>  right edge   video   29.9px (max 2.5)  atlas   24.0px (max 3.0)  x0.8  ok<br>  body centre  video   28.6px (max 2.5)  atlas   25.0px (max 2.0)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.71, worst 2.28<br>  seam (last -> first): 0.98 = 0.57x median<br>  window: frames 4..94, silhouette IoU 0.961<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"huong-hoa-vo-dau-tang","body":172,"foot":193.1,"pivot":120,"clips":{"idle":"idle-0-13af2e49.webp","run":"run-0-e5c10ec8.webp","basic":"basic-0-2a9f58b7.webp","ultimate":"ultimate-0-1412b5c5.webp","hit":"hit-0-eab0cc97.webp","fall-die":"fall-die-0-13b52f46.webp"},"detail":"detail-8b0bedfc.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-7056e1d9.webp 300x169 x16 267380B<br>vfx-ultimate: vfx-ultimate-3c488302.webp 360x218 x24 619348B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\huong-hoa-vo-dau-tang |
| sfx | OK | 1s | huong-hoa-vo-dau-tang-basic      atk.mp4 1.65s +0.96s<br>huong-hoa-vo-dau-tang-basic-hit   vfxatk.mp4 2.01s +0.89s<br>huong-hoa-vo-dau-tang-ultimate     ulti.mp4 1.88s +1.14s<br>huong-hoa-vo-dau-tang-ultimate-vfx  vfxulti.mp4 2.13s +0.89s<br>huong-hoa-vo-dau-tang-hit       hit.mp4 0.63s +0.28s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720q |
| sfx-source | OK | 1s | huong-hoa-vo-dau-tang-basic giữ tiếng clip<br>huong-hoa-vo-dau-tang-basic-hit giữ tiếng clip<br>huong-hoa-vo-dau-tang-ultimate giữ tiếng clip<br>huong-hoa-vo-dau-tang-ultimate-vfx giữ tiếng clip<br>huong-hoa-vo-dau-tang-ultimate-hit tr_tsth_f  ← kho Kiếm Thế<br>huong-hoa-vo-dau-tang-hit  giữ tiếng clip<br>huong-hoa-vo-dau-tang-passive tr_bsqf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kh |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | huong-hoa-vo-dau-tang -> assets/characters/huong-hoa-vo-dau-tang/portrait-71329520.webp 89556 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/huong-hoa-vo-dau-tang/portrait-71329520.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\huong-hoa-vo-dau-tang-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/huo |

Fix the failing step and re-run the same command.
