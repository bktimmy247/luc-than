# Integrate chu-tuoc-hoa-than (hero_splus_chu_tuoc_hoa_than) — FAIL

- pack: `C:\lt\packs\_batch720\chu-tuoc-hoa-than\out\chu-tuoc-hoa-than-6state-20261121-111904`
- bundle: `C:\lt\packs\_batch720\chu-tuoc-hoa-than\bundle.json`
- date: 2026-11-21T04:23:34.361Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 242s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 1s |   ]<br>} |
| parity | OK | 2s | idle parity: chu-tuoc-hoa-than-6state-20261121-111904  vs  idle.mp4  (30 loop frames, scale 0.54432)<br>  left edge    video   19.6px (max 2.2)  atlas   23.0px (max 2.0)  x1.2  ok<br>  right edge   video   12.0px (max 1.1)  atlas   13.0px (max 1.0)  x1.1  ok<br>  body centre  video   15.8px (max 1.6)  atlas   18.0px (max 1.0)  x1.1  ok<br>IDLE PARITY PASS |
| seam | OK | 4s |   step between packed frames: median 1.77, worst 2.10<br>  seam (last -> first): 1.23 = 0.69x median<br>  window: frames 10..68, silhouette IoU 0.9544<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 8s | {"slug":"chu-tuoc-hoa-than","body":145,"foot":191.9,"pivot":120,"clips":{"idle":"idle-0-3098ba51.webp","run":"run-0-b0de48bc.webp","basic":"basic-0-9023fca9.webp","ultimate":"ultimate-0-36d7a5a6.webp","hit":"hit-0-e5bba67a.webp","fall-die":"fall-die-0-f7ce05e7.webp"},"detail":"detail-b641f870.webp"} |
| vfx | OK | 10s | vfx-basic: vfx-basic-7b6af990.webp 300x169 x16 273496B<br>vfx-ultimate: vfx-ultimate-a880208a.webp 360x266 x24 715532B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\chu-tuoc-hoa-than |
| sfx | OK | 1s | chu-tuoc-hoa-than-basic         atk.mp4 2.25s +1.15s<br>chu-tuoc-hoa-than-basic-hit   vfxatk.mp4 3.18s +0.85s<br>chu-tuoc-hoa-than-ultimate     ulti.mp4 2.48s +0.81s<br>chu-tuoc-hoa-than-ultimate-vfx  vfxulti.mp4 3.16s +0.87s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>WARN hit: no sound event in hit.mp4<br>EXTRACT SFX PASS: 4 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sfx\chu-tuoc-ho |
| sfx-source | OK | 1s | chu-tuoc-hoa-than-basic    giữ tiếng clip<br>chu-tuoc-hoa-than-basic-hit giữ tiếng clip<br>chu-tuoc-hoa-than-ultimate giữ tiếng clip<br>chu-tuoc-hoa-than-ultimate-vfx giữ tiếng clip<br>chu-tuoc-hoa-than-ultimate-hit tr_tsth_f  ← kho Kiếm Thế<br>chu-tuoc-hoa-than-hit      tr_bsqf_c  ← kho Kiếm Thế<br>chu-tuoc-hoa-than-passive  tr_cyrx_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (4 từ clip, 3 kho, 0 pixa |
| scaffold | OK | 0s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | chu-tuoc-hoa-than -> assets/characters/chu-tuoc-hoa-than/portrait-008c2f6f.webp 122944 bytes |
| landmark | **FAIL** | 0s | LANDMARK FAIL: no reviewed face landmark for assets/characters/chu-tuoc-hoa-than/portrait-008c2f6f.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\chu-tuoc-hoa-than-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-portrait.mjs:<br>    'assets/characters/chu-tuoc-ho |

Fix the failing step and re-run the same command.
