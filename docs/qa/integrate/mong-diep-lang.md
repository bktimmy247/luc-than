# Integrate mong-diep-lang (hero_splus_mong_diep_lang) — FAIL

- pack: `C:\lt\packs\_batch720\mong-diep-lang\out\mong-diep-lang-6state-20261120-182525`
- bundle: `C:\lt\packs\_batch720\mong-diep-lang\bundle.json`
- date: 2026-11-20T11:35:11.000Z

| step | result | time | tail |
|---|---|---|---|
| pack | OK | 543s | }<br>C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts\package_six_states.py:335: DeprecationWarning: Image.Image.getdata is deprecated and will be removed in Pillow 14 (2027-10-15). Use get_flattened_data instead.<br>  column_means = list(strip.resize((strip.width, 1), Image.Resampling.BOX).getdata()) |
| validate | OK | 3s |   ]<br>} |
| parity | OK | 2s | idle parity: mong-diep-lang-6state-20261120-182525  vs  idle.mp4  (30 loop frames, scale 0.535627)<br>  left edge    video  124.3px (max 15.0)  atlas  123.0px (max 14.0)  x1.0  ok<br>  right edge   video   19.3px (max 2.1)  atlas   22.0px (max 2.0)  x1.1  ok<br>  body centre  video   68.6px (max 8.0)  atlas   66.5px (max 8.0)  x1.0  ok<br>IDLE PARITY PASS |
| seam | OK | 5s |   step between packed frames: median 1.08, worst 1.62<br>  seam (last -> first): 1.62 = 1.50x median<br>  window: frames 4..96, silhouette IoU 0.8967<br>LOOP SEAM PASS (seam <= 1.6x median) |
| import | OK | 9s | {"slug":"mong-diep-lang","body":144,"foot":193.1,"pivot":120,"clips":{"idle":"idle-0-a7fd77ac.webp","run":"run-0-931ac6f9.webp","basic":"basic-0-3b6286a0.webp","ultimate":"ultimate-0-8b5af63a.webp","hit":"hit-0-5b0203c9.webp","fall-die":"fall-die-0-08bf274f.webp"},"detail":"detail-ba29f566.webp"} |
| vfx | OK | 16s | vfx-basic: vfx-basic-31adc154.webp 300x169 x16 258390B<br>vfx-ultimate: vfx-ultimate-7e7d4aba.webp 360x215 x24 493308B<br>KEY VFX PASS: 2 atlas -> C:\lt\wt-30heroes-720qa\assets\vfx\mong-diep-lang |
| sfx | OK | 2s | mong-diep-lang-basic            atk.mp4 2.68s +0.57s<br>mong-diep-lang-basic-hit     vfxatk.mp4 1.75s +0.91s<br>mong-diep-lang-ultimate        ulti.mp4 1.16s +0.61s<br>mong-diep-lang-ultimate-vfx  vfxulti.mp4 3.35s +0.67s<br>mong-diep-lang-hit              hit.mp4 2.18s +0.53s<br>WARN ultimate-hit: no sound event in vfxulti.mp4<br>EXTRACT SFX PASS: 5 cues -> C:\lt\wt-30heroes-720qa\assets\audio\sf |
| sfx-source | OK | 3s | mong-diep-lang-basic       giữ tiếng clip<br>mong-diep-lang-basic-hit   giữ tiếng clip<br>mong-diep-lang-ultimate    giữ tiếng clip<br>mong-diep-lang-ultimate-vfx giữ tiếng clip<br>mong-diep-lang-ultimate-hit kl_axxf_f  ← kho Kiếm Thế<br>mong-diep-lang-hit         giữ tiếng clip<br>mong-diep-lang-passive     kl_axxf_c  ← kho Kiếm Thế<br>sfx-source: 7 cue (5 từ clip, 2 kho, 0 pixabay, 0 thiếu)<br>S |
| scaffold | OK | 1s | heroJson  created<br>  domain    created<br>  import    added<br>  entry     added<br>  kits      added<br>  hit       added<br>  effects   added<br>  test      created<br>SCAFFOLD PASS |
| portrait | OK | 1s | mong-diep-lang -> assets/characters/mong-diep-lang/portrait-af879840.webp 82048 bytes |
| landmark | **FAIL** | 1s | Fontconfig warning: using without calling FcInit()<br>LANDMARK FAIL: no reviewed face landmark for assets/characters/mong-diep-lang/portrait-af879840.webp.<br>  Open C:\lt\wt-30heroes-720qa\docs\qa\integrate\mong-diep-lang-portrait-grid.png (1% grid of the full image), read the eye centre (x,y %) and cheek-to-cheek width (%),<br>  then add to ROSTER_PORTRAIT_LANDMARKS in src/domain/hero/roster-por |

Fix the failing step and re-run the same command.
