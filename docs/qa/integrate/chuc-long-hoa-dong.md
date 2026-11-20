# Integrate chuc-long-hoa-dong (hero_splus_chuc_long_hoa_dong) — FAIL

- pack: `C:\lt\packs\_batch720\chuc-long-hoa-dong\out\chuc-long-hoa-dong-6state-20261121-021156`
- bundle: `C:\lt\packs\_batch720\chuc-long-hoa-dong\bundle.json`
- date: 2026-11-20T19:15:29.228Z

| step | result | time | tail |
|---|---|---|---|
| validate | OK | 1s |   ]<br>} |
| parity | OK | 3s | idle parity: chuc-long-hoa-dong-6state-20261121-021156  vs  idle.mp4  (30 loop frames, scale 0.730318)<br>  left edge    video   11.7px (max 1.5)  atlas    8.0px (max 2.0)  x0.7  ok<br>  right edge   video   74.5px (max 5.8)  atlas   67.0px (max 5.0)  x0.9  ok<br>  body centre  video   41.6px (max 2.9)  atlas   36.5px (max 2.5)  x0.9  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 3.31, worst 4.66<br>  seam (last -> first): 4.63 = 1.40x median<br>  window: frames 1..96, silhouette IoU 0.8704<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"chuc-long-hoa-dong","body":193,"foot":203.4,"pivot":120,"clips":{"idle":"idle-0-d028894b.webp","run":"run-0-a4ba0ef3.webp","basic":"basic-0-9a6b81dd.webp","ultimate":"ultimate-0-e7e2d086.webp","hit":"hit-0-e595a94d.webp","fall-die":"fall-die-0-428ddf5f.webp"},"detail":"detail-04e35aef.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-f5abc367.webp 300x169 x16 199858B<br>vfx-ultimate: vfx-ultimate-d94104a3.webp 360x214 x24 531870B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\chuc-long-hoa-dong |
| sfx | OK | 1s | chuc-long-hoa-dong-basic        atk.mp4 1.25s +0.80s<br>chuc-long-hoa-dong-basic-hit   vfxatk.mp4 2.16s +1.06s<br>chuc-long-hoa-dong-ultimate     ulti.mp4 1.13s +0.25s<br>chuc-long-hoa-dong-ultimate-vfx  vfxulti.mp4 0.28s +0.79s<br>chuc-long-hoa-dong-ultimate-hit  vfxulti.mp4 1.51s +1.38s<br>chuc-long-hoa-dong-hit          hit.mp4 0.38s +0.41s<br>EXTRACT SFX PASS: 6 cues -> C:\lt\wt-30heroes-720qa |
| sfx-source | OK | 0s | chuc-long-hoa-dong-basic   giữ tiếng clip<br>chuc-long-hoa-dong-basic-hit giữ tiếng clip<br>chuc-long-hoa-dong-ultimate giữ tiếng clip<br>chuc-long-hoa-dong-ultimate-vfx giữ tiếng clip<br>chuc-long-hoa-dong-ultimate-hit giữ tiếng clip<br>chuc-long-hoa-dong-hit     giữ tiếng clip<br>chuc-long-hoa-dong-passive tr_bsqf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (6 từ clip, 1 kho, 0 pixabay, 0 thiếu)<br>S |
| scaffold | OK | 0s | heroJson  skip (exists: re-integration keeps the hand-tuned hero.json)<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | chuc-long-hoa-dong -> assets/characters/chuc-long-hoa-dong/portrait-f70d6008.webp 144256 bytes |
| landmark | **FAIL** | 0s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/chuc-long-hoa-dong/portrait-f70d6008.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\chuc-long-hoa-dong-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/ro |

Fix the failing step and re-run the same command.
