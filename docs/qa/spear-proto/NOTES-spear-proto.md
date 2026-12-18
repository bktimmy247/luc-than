# Spear-cylinder prototype — Lăng Nguyệt ultimate (branch proto/spear-cylinder-ulti)

Recorded 18/12/2026, 1x, 1280x720, battle.html from the built dist, enemies Khaos / Chu Tước Hoả Thần / Bạch Hổ Sát Thần.

## Wiring
- `assets/characters/lang-nguyet/hero.json` battle.actions.ultimate: clip `ultimate`, release 4110,
  hits [4970,5060,5149,5239,5329,5418] (= release + 860/950/1039/1129/1219/1308 ms, the clip's 6 spear
  launch frames at 24 f x 60 ms), vfxEnd 5550 (release + 1440 = clip length), recovery 6000,
  sfx [{cue:"lang-nguyet-ultimate", at:"release", lead:0}], area {vfx:"vfx-ultimate", anchor:"body",
  single:true, heightFactor:3.2, shake:7}. Old cinematic block removed.
- `src/domain/combat/splus-mechanics.mjs`: AUTHORED_KITS.lang_nguyet.ultimate.hits 1 -> 6 (hp split 2.1x total).
- `src/runtime/authored-hero.js` + `battle.html`: AUTHORED_VFX_REFLECT `lang-nguyet|vfx-ultimate`
  {depth:50, bits:'444444444444440888888888'} — 24 frames, hex nibble per frame: frames 0-13 mirror the
  top edge, frames 14-15 none, frames 16-23 mirror the bottom edge (vertical mirror, 50 px depth).
- `assets/vfx/lang-nguyet/`: vfx-ultimate-9323d49d.webp removed, vfx-ultimate-b0212cdc.webp added
  (24 frames, 8x3, 360x203 per cell, 2880x609 atlas); provenance.json updated; SFX ultimate.wav replaced
  (254060 bytes, 1.44 s, 44.1 kHz stereo).

## Record (recorder `docs/qa/tula-ulti-v2/record.mjs`, tag proto-lang-nguyet-1x)
- report: 545 captured frames, 0 errors, 37 probes, hero hero_splus_lang_nguyet, speed 1, timingScale 1.
- castStart -> slot ts 0.651 s; marker:release ts 4.835 s; marker:impact ts 6.076 s; recovery 7.653 s.
- hpBefore p-0 990/35, e-0 1150/58, e-1 1350/35, e-2 1350/35
  hpAfter  p-0 990/48, e-0 855/58,  e-1 1095/35, e-2 1115/35  (-295 / -255 / -235, 6 hits split).
- mp4 (silent screencast): 10.433 s, 313 frames @30 fps.

## Video <-> audio sync (final muxed clip)
- recorder screencast ts map: release 4.761 s in the captured timeline (cast 0.651 + 4110).
- The concat/fps=30 encode holds frames through stalls (slots 355-360 = 133-150 ms each, last slot
  333 ms) so the mp4 is 313 frames for 545 slots: the ulti segment in the mp4 shows the same content
  earlier than the ts map: first VFX change at mp4 frame 145 (4.833 s), the VFX burst 152..208
  (5.067..6.933 s), peak 6.200 s and 6.800 s.
- Audio: SFX muxed with adelay=4761 ms (release ts-map 4.761 s) -> spear-1x.mp4 10.433 s, h264+aac.
- SFX prominence peaks (attack clusters of ultimate.wav): 871, 961, 1051, 1140, 1230, 1320 ms ->
  mp4 times 5.632, 5.722, 5.812, 5.901, 5.991, 6.081 (xcorr measured start 4.761 s, corr peak 426.6).
- Video launch peaks in the mp4 (brightening of the arena band): 5.067, 5.167, 5.267, 5.367, 5.433,
  5.533, 5.633, 5.733, 5.800, 5.933, 6.000, 6.067, 6.200, 6.333, 6.467, 6.600, 6.767, 6.800, 6.833 ...
  => the 6 spear launches are at ~5.067, 5.167, 5.267, 5.367, 5.433, 5.533 s in the mp4 (period 100 ms,
  matching the clip launch frames release+860..+1308 = 0.96 s span), while the SFX attacks are at
  5.632..6.081 s: audio lags video by ~0.55 s in this recording (encoding/timeline artefact: the
  captured-frame ts map puts release at 4.761 s but the fps=30 output timeline compresses the
  stalls, so visual events appear ~0.55 s earlier than their ts).

## Tests / build
- node --test tests/lang-nguyet.test.mjs -> 6 pass / 0 fail (ultimate 6 hits splitting 2.1x, every enemy).
- node --test tests/tula-wheel-ult.test.mjs -> 11 pass / 0 fail.
- node scripts/build/hero-doctor.mjs -> all heroes pass (lang_nguyet: clips 8, peakPageMiB 6.7, cues 7).
- npm run build -> exit 0 (rebuilt dist used for the record).
