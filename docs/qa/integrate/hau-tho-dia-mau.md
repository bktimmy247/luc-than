# Integrate hau-tho-dia-mau (hero_splus_hau_tho_dia_mau) — PASS

- pack: `C:\lt\packs\_batch720\hau-tho-dia-mau\out\hau-tho-dia-mau-6state-20261125-120343`
- bundle: `C:\lt\packs\_batch720\hau-tho-dia-mau\bundle.json`
- date: 2026-11-25T05:08:33.433Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 262s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: hau-tho-dia-mau-6state-20261125-120343  vs  idle.mp4  (30 loop frames, scale 0.564036)<br>  left edge    video   24.8px (max 2.3)  atlas   24.0px (max 2.0)  x1.0  ok<br>  right edge   video   20.3px (max 1.1)  atlas   22.0px (max 2.0)  x1.1  ok<br>  body centre  video    6.8px (max 0.6)  atlas    7.0px (max 1.0)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 0.92, worst 1.42<br>  seam (last -> first): 0.81 = 0.88x median<br>  window: frames 4..79, silhouette IoU 0.9853<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"hau-tho-dia-mau","body":186,"foot":196.6,"pivot":120,"clips":{"idle":"idle-0-205446de.webp","run":"run-0-830b4b9f.webp","basic":"basic-0-6e7ab58a.webp","ultimate":"ultimate-0-9dced692.webp","hit":"hit-0-4216c576.webp","fall-die":"fall-die-0-9afb65ff.webp"},"detail":"detail-b0ee4d0f.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-75e09681.webp 300x166 x16 193632B<br>vfx-ultimate: vfx-ultimate-55a5f179.webp 360x202 x24 504578B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\hau-tho-dia-mau |
| sfx | OK | 1s | hau-tho-dia-mau-basic           atk.mp4 2.14s +1.60s<br>hau-tho-dia-mau-basic-hit    vfxatk.mp4 2.00s +1.55s<br>hau-tho-dia-mau-ultimate       ulti.mp4 2.28s +1.60s<br>hau-tho-dia-mau-ultimate-vfx  vfxulti.mp4 0.84s +1.22s<br>hau-tho-dia-mau-ultimate-hit  vfxulti.mp4 1.84s +1.60s<br>hau-tho-dia-mau-hit             hit.mp4 1.47s +0.27s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\a |
| sfx-source | OK | 0s | hau-tho-dia-mau-basic      giữ tiếng clip<br>hau-tho-dia-mau-basic-hit  giữ tiếng clip<br>hau-tho-dia-mau-ultimate   giữ tiếng clip<br>hau-tho-dia-mau-ultimate-vfx giữ tiếng clip<br>hau-tho-dia-mau-ultimate-hit giữ tiếng clip<br>hau-tho-dia-mau-hit        giữ tiếng clip<br>hau-tho-dia-mau-passive    kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | hau-tho-dia-mau -> assets/characters/hau-tho-dia-mau/portrait-aab210df.webp 118462 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/hau-tho-dia-mau/portrait-aab210df.webp -> [50,21,17] |
| stop-before-build | OK | 0s | per-hero gates done; build/test/battle run once for the batch |

Evidence: `docs/qa/idle-anchor/detail-hau_tho_dia_mau.gif` and `docs/qa/hau-tho-dia-mau/battle-*.png` — attach to the PR.

Deliver yourself: branch, commit, `node scripts/tools/verified-push.mjs <origin/main> HEAD <branch>`, open the PR (never push main).
