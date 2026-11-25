# Integrate hau-tho-dia-mau (hero_splus_hau_tho_dia_mau) — PASS

- pack: `C:\lt\packs\_batch720\hau-tho-dia-mau\out\hau-tho-dia-mau-6state-20261125-135147`
- bundle: `C:\lt\packs\_batch720\hau-tho-dia-mau\bundle.json`
- date: 2026-11-25T06:56:52.750Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 276s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: hau-tho-dia-mau-6state-20261125-135147  vs  idle.mp4  (30 loop frames, scale 0.564036)<br>  left edge    video    1.1px (max 1.1)  atlas    2.0px (max 1.0)  x1.8  ok<br>  right edge   video    0.0px (max 0.0)  atlas    0.0px (max 0.0)  x0.0  ok<br>  body centre  video    0.6px (max 0.6)  atlas    1.0px (max 0.5)  x1.8  ok<br>IDLE PARITY PASS |
| seam-override | OK | 0s | max x1.7: Owner approved 25/11/2026 (Telegram): idle pose matches the reference (3/4 right, offering the seedling, earth arc behind); wrap measures 1.70x vs the 1.6x gate, same concession the owner granted Nghiep Hoa Tu La. |
| seam | OK | 5s |   step between packed frames: median 0.53, worst 0.85<br>  seam (last -> first): 0.91 = 1.70x median<br>  window: frames 21..94, silhouette IoU 0.986<br>LOOP SEAM PASS (seam <= 1.7x median) |
| import | OK | 10s | {"slug":"hau-tho-dia-mau","body":197,"foot":196.6,"pivot":120,"clips":{"idle":"idle-0-15049d98.webp","run":"run-0-830b4b9f.webp","basic":"basic-0-6e7ab58a.webp","ultimate":"ultimate-0-9dced692.webp","hit":"hit-0-4216c576.webp","fall-die":"fall-die-0-9afb65ff.webp"},"detail":"detail-6db778c1.webp"} |
| vfx | OK | 9s | vfx-basic: vfx-basic-75e09681.webp 300x166 x16 193632B<br>vfx-ultimate: vfx-ultimate-55a5f179.webp 360x202 x24 504578B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\hau-tho-dia-mau |
| sfx | OK | 1s | hau-tho-dia-mau-basic           atk.mp4 2.14s +1.60s<br>hau-tho-dia-mau-basic-hit    vfxatk.mp4 2.00s +1.55s<br>hau-tho-dia-mau-ultimate       ulti.mp4 2.28s +1.60s<br>hau-tho-dia-mau-ultimate-vfx  vfxulti.mp4 0.84s +1.22s<br>hau-tho-dia-mau-ultimate-hit  vfxulti.mp4 1.84s +1.60s<br>hau-tho-dia-mau-hit             hit.mp4 1.47s +0.27s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa\assets\a |
| sfx-source | OK | 0s | hau-tho-dia-mau-basic      giữ tiếng clip<br>hau-tho-dia-mau-basic-hit  giữ tiếng clip<br>hau-tho-dia-mau-ultimate   giữ tiếng clip<br>hau-tho-dia-mau-ultimate-vfx giữ tiếng clip<br>hau-tho-dia-mau-ultimate-hit giữ tiếng clip<br>hau-tho-dia-mau-hit        giữ tiếng clip<br>hau-tho-dia-mau-passive    kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>SFX SOURCE |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    skip<br>  import    skip<br>  entry     skip<br>  kits      skip<br>  hit       skip<br>  effects   skip<br>  test      skip<br>SCAFFOLD PASS |
| portrait | OK | 1s | hau-tho-dia-mau -> assets/characters/hau-tho-dia-mau/portrait-f0d3697c.webp 170854 bytes |
| landmark | OK | 0s | LANDMARK PASS assets/characters/hau-tho-dia-mau/portrait-f0d3697c.webp -> [54,24,16] |
| stop-before-build | OK | 0s | per-hero gates done; build/test/battle run once for the batch |

Evidence: `docs/qa/idle-anchor/detail-hau_tho_dia_mau.gif` and `docs/qa/hau-tho-dia-mau/battle-*.png` — attach to the PR.

### Final rerun (25/11/2026)

- Idle replacement: 3/4 right profile, raises seedling, earth arc remains behind; compared side-by-side with source before repack.
- Owner approved the recorded seam limit 1.70x (25/11/2026); loop ratio measured 1.70, silhouette IoU 0.986.
- `node scripts/hero/portrait-landmark-check.mjs hau-tho-dia-mau`: PASS [54,24,16] on the updated profile portrait.
- `npm run build`: PASS; `node scripts/hero-doctor.mjs`: PASS.
- Targeted tests: 37/37 PASS. Full suite: 2780/2782 before updating the legacy roster expectation; the remaining known failure is Windows temp cleanup `loading-lossless.test.mjs` (EPERM).
- Local battle preview: basic + ultimate both execute; ultimate test positions actor at origin (no dash). Preview was sent to owner for pose approval before merge.
