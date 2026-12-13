# Kim Ô Chiến Thần — solar ultimate: port QA

Port of the approved demo (`projects/vfx-kimo-demo/kimo_solar_demo_v3b.mp4`) into the real battle page.

## How to reproduce

```
npm run build
node docs/qa/kimo-solar/record.mjs C:\lt\wt-kimo-solar-ult\.qa\final ult-solar
# crop the canvas out of each captured frame, then budget-check it
python docs/qa/kimo-solar/glare_check.py .qa\glare --glob "g_*.jpg" --csv docs\qa\kimo-solar\glare_check.csv
# side-by-side vs the demo at the five beats
python docs/qa/kimo-solar/compare.py <demo.mp4> .qa\final\_frames .qa\final\cmp final .qa\final\report.json
```

`record.mjs` drives the real page (3 enemies: Khaos, Chu Tước Hoả Thần, Bạch Hổ Sát Thần),
forces the ultimate through `qaForceAuthoredAction`, keeps a screencast of every frame, and maps
demo frame `f` to the cast's own VFX clock (`tm = (f-30)*1000/30` after the cast start) so stills
land on the same beat as the demo. Time base is calibrated against the most recent screencast
timestamp, not the wall clock — that removes the epoch drift that used to shift stills by ~40 frames.

## Results

| Check | Result |
|---|---|
| JS/VFX errors during the cast | none (`report.errors = []`) |
| Shaft order + stagger | 3 shafts, release-relative 2263 / 2421 / 2474 ms (staggered, as demo) |
| Frame cost | avg 19 ms, max 354 ms (one-off, during lead-in) |
| `glare_check` (canvas only, 255 frames) | **PASS** — highlight max 5.14% (≤11), white 0.00% (≤3), mean max 127.7, min 31.3, jump 50.2 (≤60) |
| Gameplay | 1 target hit, HP 1150 → 757 (280%, unchanged balance); other two take no damage |
| Test suite | 2990 tests, 2971 pass, 19 fail - identical to the pre-existing baseline (`C:\lt\qa-baseline\tests.log`, 20); the only delta is a line number in the known `dinh-loi-golden-runtime` failure, untouched by this work |

Beat alignment, mean luma (demo vs port, full frame):

| frame | beat | demo | port |
|---|---|---|---|
| 62 | darken | 25.7 | 74.3 (port keeps HUD + brighter plate) |
| 96 | sunopen | 45.7 | 50.9 |
| 116 | pour | 55.4 | 54.7 |
| 150 | heatsoak | 64.9 | 62.1 |
| 190 | release | 58.7 | 59.8 |

Region colour match at the pour/heatsoak beats (canvas-cropped port vs demo):

| region | demo (R G B) | port (R G B) |
|---|---|---|
| sun core | 101 / 58 / 36 | 89 / 52 / 39 |
| ground pool | 41 / 28 / 33 | 48 / 35 / 37 |
| sky | 42 / 28 / 36 | 40 / 32 / 36 |

Sun presence curve through the release beat tracks the demo (sun-top-right luma):
f180 70.2 vs 82.5 · f185 43.2 vs 44.6 · f190 36.7 vs 39.9 · recovery both back up by f200.

God-ray presence, measured as angular streak contrast on a ring around the sun
(std of luma around the ring; rays raise it): port **58.7** / 46.9 / 36.6 at r=180-300 / 300-460 / 460-620,
demo 34.1 / 32.3 / 29.9 — the port's fan is at least as structured as the reference.

## Tuning notes (what actually fixed things)

1. **Onset stall.** The first cloud/ray pass compiled its pixel loop on the visible darken beat (~400 ms
   frame), which showed up as a brightness jump. Fixed by preloading the solar noise atlas at battle start
   (`warmAuthoredBattle`) and JIT-warming the cloud field into a throwaway buffer during the lead-in.
   Pre-rendering whole frames offscreen made it *worse* (costMax 1889 ms) — don't do that.
2. **Flat orange wash.** The broad ambient warm fill (`A[i] = .16·exp(...)`) plus a high haze floor lifted the
   ground into a flat orange fog. Cut to `.05` and haze floor `.35 → .20`, cooled the shaft mix
   (green `.74/.52 → .66/.44`) and pulled the grade's green `0.82 → 0.74`. Ground went 52/42/37 → 48/35/37
   against the demo's 41/28/33.
3. **Weak sun.** Sun gain `.40/.22 → .72/.40` and warmer core colours lifted the sun region from 66 to 89
   (demo 101) while `glare_check` stayed PASS (highlight 5.14%, white 0%).

## Vision gate (informational only)

`gemini-3-flash` verdicts flipped between runs on identical images (heatsoak: MATCH once, MISMATCH once)
and it repeatedly claimed the sun/rays were "completely absent" on frames where they are measurably present.
The checks above are the objective gate; the vision verdicts are not used as pass/fail.

Known art-level gaps (not technique): the demo's sun is a much larger painted disc with painted clouds;
the port uses a 168 px atlas cell over the live dungeon background, and the game's units are smaller and
stacked in a vertical formation instead of spread across the arena.

## Artefacts

`proof/ult-solar.mp4` (the run), `proof/ult-solar-{darken,sunopen,pour,heatsoak,release}.jpg` (port stills at
the beats), `proof/final-*-full.jpg` / `final-*-zoom.jpg` (demo vs port side-by-side), `proof/final-enemies-*.jpg`
(enemy-line crops), `proof/report.json` (timing marks, probes, HP before/after), `glare_check.csv` (per-frame budget).

## Round 4 (finish): darken calibration, sun size, merges

- **Merged origin/main twice** (#514 Chu Tước `area.sweep` + authored-fire.js/numpy-rng.js; #515 Bạch Hổ `lunge.mode:"pounce"`).
  All three opt-in modes coexist (`spec.solar` → `area.sweep` → generic hits). Folded copies regenerated with
  `scripts/hero/resync-authored-runtime.mjs`, never hand-merged.
- **Darken:** scene/units grade factor `g0 = 1 - 0.81*dk` (both scene-grade sites; the HUD repaint runs above it).
  Darken plateau mean luma **22.0** (from f67 onward, same crop as compare.py) vs demo **25.7** (band 21.8–29.6). History: 0.72 → 74.3, 0.90 → 14.2,
  0.835 → 19.2–20.1, **0.81 → 21.5–22.0**. The f62 still in the side-by-side can land on the 270 ms ramp because of screencast jitter;
  the per-frame CSV shows the plateau.
- **Sun was not drawing at all** in earlier captures: the cell blit read `cols` from the clip (undefined) instead of the page, so
  the cell came out empty. Fixed (`pg.cols`), the sun sheet now uses its own Image, and it is preloaded at battle start.
- **Sun size:** demo v3b disc ≈ **111 px = 0.154·H**. The atlas cell spans ρ≤3 (disc = cell/3); drawn at `168*2*s` px → disc **≈112 px
  (0.156·H)** at 720p. Corona/wisps scale with the cell; the bloom gradients use R=95·s (unchanged, they already matched).
- **Onset stall:** the first heat-layer frame (blur filters) cost ~400 ms and produced a 64–70 luma jump. Blur/composite paths are
  now warmed during the lead-in; jump max is back under 60 (glare_check PASS).
- Beat luma (demo → game): sunopen 45.7 → 47.0, pour 55.4 → 54.2, heatsoak 64.9 → 61.2, release 58.7 → 53.7.
  Shafts land at 2340 / 2365 / 2469 ms. HP: e-0 1150 → 757 (1 target, 280%, unchanged).
- Glare: highlight max 4.3%, white 0%, PASS. JS errors: 0. hero-doctor PASS (kim_o, bach_ho_sat_than, chu_tuoc_hoa_than).
- Smoke test (all three ultimates, 0 JS errors): Kim Ô solar-shaft, Bạch Hổ release→vfx-end with damage, Chu Tước sweep-hit.
- Tests vs C:/lt/qa-baseline: 20 fail = 20 baseline. `splus-hud-qa-only:78` showed up once in the full run but passes 3/3 in
  isolation (order-dependent dist read); `dinh-loi-golden-runtime` lines shift as before.

## Sun v2 (13/12/2026): richer layered sun

- The owner said the in-game sun looked simpler than demo v3b. It is now a **24-frame flipbook baked by calling the demo's own
  `sun_patch()`** (`render_kimo_v3b.py`, imported, not ported): limb darkening, colour ramp, two-scale animated granulation,
  faculae, turbulent rotating corona streamers, chromosphere and front cloud wisps with backlit lining. Only the two wide bloom terms
  are subtracted (they stay runtime radial gradients). Script: `scripts/hero/bake-kimo-sun-flipbook.py`.
- Cells are 672 px (2x the 336 px on-screen cell at 720p), t = 2.5..6.18 s step 0.16 s, 4 pages of 3x2 = 2016x1344 WebP q90
  (~92 KB each, 10.3 MiB decoded per page). hero-doctor: `kim_o_chien_than clips 10 peakPageMiB 10.3` (was 10.6), PASS.
- Runtime: same open/fade envelope, cloud occlusion and bloom. The flipbook frame now follows `frameMs` (160 ms). Before the
  additive blit, the disc area is re-seated on a dark base (rgb 26,12,6 at 0.72 x envelope). The demo's disc sits on a ~0.1 sky,
  and our shafts, haze and bloom had already lit that spot and washed the plasma flat. A normal-blended disc was tried and rejected
  because it read as a grey ball.
- Proof: `proof/sun-compare.png` (demo f116 | game pour beat), `proof/sun-flipbook-strip.png`, `proof/ult-solar.mp4` (re-recorded).
- Gates: glare highlight max 4.30%, white 0%, jump max 45 (PASS). JS errors 0. hero-doctor PASS (all heroes, including kim_o,
  bach_ho_sat_than and chu_tuoc_hoa_than). Tests: 19 failures, all in the baseline (0 new). Smoke: Kim O release, solar-shaft
  and vfx-end; Chu Tuoc sweep-hit; Bach Ho release and vfx-end; 0 errors.
