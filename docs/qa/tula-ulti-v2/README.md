# Tu La ultimate - painted wheels (owner revision 2, 16/12/2026)

Owner feedback driving this revision (verbatim): "tula ko can ap sat nhu the ma chi can dung len hang truoc
quan ta 1 chut xiu" and, for what happens after a wheel crosses the enemy line: "Tan luon".

## What changed vs the first wheel build (b67c9ecf)
- `assets/characters/nghiep-hoa-tu-la/hero.json`: `ultimate.lunge` is now `{dashMs:240, mode:"step", stepBodies:0.3}`
  (was the plain melee lunge that dashed Tu La up to the target). `wheels` drops the old `back`/`lift` keys; `source`
  records the revision-2 feedback. hits [2880], release 2480, vfxEnd/recovery 4032, power 2.8, area, cinematic and
  sfx are untouched.
- `src/runtime/authored-hero.js` (and `battle.html`, resynced with `node scripts/hero/resync-authored-runtime.mjs`):
  - `authoredStepAnchor(actor, lunge)`: opt-in `lunge.mode:"step"` anchor = just in front of OUR OWN front row
    (front = furthest own living unit toward the enemy; + `stepBodies` x body height, 0.3 x 220 = 66 px). It does not
    read the enemy position, so Tu La never dashes into the enemy line. The generic lunge branch selects it; the
    existing step-back to his own slot at the end of the action is unchanged.
  - `AUTHORED_WHEELS` drops `back`/`lift`; `authoredWheelsPlan` sets `done = roll1` (6 wheels total, no replacement).
  - `authoredWheelsAt`: removed the `back` (return-to-Tu-La) phase. A wheel lives only through drop + roll; over the
    last 14% of the roll at the far end of the enemy line it fades and is gone at `roll1` ("tan luon").
  - `authoredWheelsOrbitCount(o, age)`: how many wheels still orbit (6 -> 5 -> 4 -> 3 -> 2 -> 1 -> 0). A launched
    wheel is removed from the orbit for good.
  - dissolve ring/glow moved to the far end of the line (no reabsorption ring at Tu La).
- `tests/tula-wheel-ult.test.mjs`: updated expectations + 2 new tests (orbit decrement, step stance). 10 tests.
- `docs/qa/tula-ulti-v2/record.mjs`: new keyframe beats (hit, roll, roll2, vanish, aftermath).

## Choreography (defaults, 1x)
- step: 240 ms short step to just in front of our own front row (no dash into the enemy).
- form: `from 1380 ms`, `step 84 ms`, `ms 260 ms` per wheel (6 wheels).
- orbit: `rx 1.02h`, `ry 0.30h`; each launch removes that wheel from the orbit.
- launch: `every 110 ms`, `launchMs 90 ms` drop per wheel.
- roll: `ms 380 ms`; the wheel at `peak` (default 0) crosses the primary target exactly on `hits[0]`.
- vanish: at the far end of the enemy line (`x1`, `far 0.62h` past the last enemy); no return arc.
- Boss timing/markers are not moved: the block reads the owner's `release`/`hits[0]` and only derives its own offsets.

## Damage decision
No damage change. QA run: target e-0 1150 -> 757 (-393), e-1/e-2 untouched, caster p-0 HP 990 -> 990 (energy 35 -> 48).

## QA evidence (1x, 1280x720, 30 fps)
- `tula-wheels-1x.mp4` (10.27 s, 308 frames, 1.78 MB), stills: orbit, hit, roll, roll2, vanish, aftermath, charge.
- `tula-wheels-1x-report.json`: 499 captured frames, `errors: []` (0 errors), 37 probes, silent screencast, speed 1.
- `record.mjs`: script that produced the above (`node docs/qa/tula-ulti-v2/record.mjs docs/qa/tula-ulti-v2 tula-wheels-1x 1`).

## Tests run
- `node --test --test-concurrency=1 tests/tula-wheel-ult.test.mjs` -> 10 pass, 0 fail.
- `node scripts/build/hero-doctor.mjs` -> `HERO DOCTOR PASS`; Tu La (`nghiep_hoa_tu_la`): 10 clips, peak page 7.2 MiB
  (limit 12 MiB).
- `git status --porcelain` clean after committing this folder.

## Not verified
- 3x battle speed, mobile device performance (only desktop 1x recorded).
- Audio sync (screencast is silent).
- The owner's ult `area.vfx` clip (vfx-ultimate, untouched) still paints its own big wheel/fire; the six tracked
  wheels are the authored `authoredWheels` layer.

## Update 17/12/2026 - big-wheel mirror fill
Owner report: the big painted wheel in the `vfx-ultimate` clip is cut off by its own cell border (straight edge /
rectangular seam on the left of the disc in the early frames).
- `src/runtime/authored-hero.js` + `battle.html`: new `AUTHORED_VFX_MIRROR` table (opt-in by `slug|clip`,
  `nghiep-hoa-tu-la|vfx-ultimate`, 4 frames) and `authoredVfxMirrorFill`: the visible part of the disc is mirrored
  about the disc's vertical axis into the clipped band, clipped to a circle so the fill has a round edge and not a
  straight seam. Auto-detected heroes/clips are not touched.
- Tests: `tests/tula-wheel-ult.test.mjs` 11 pass / 0 fail (run 16/12). `node scripts/build/hero-doctor.mjs` ->
  `HERO DOCTOR PASS` (17/12 14:18).
- New recording (1x, 1280x720, 30 fps): `tula-wheels-mirror.mp4` (10.23 s, 307 frames, 1.88 MB), stills
  charge/orbit/hit/roll/roll2/vanish/aftermath, `tula-wheels-mirror-report.json` (`errors: []`, 510 captured
  frames, 37 probes).
- Command: `node docs/qa/tula-ulti-v2/record.mjs docs/qa/tula-ulti-v2 tula-wheels-mirror 1`.
- Damage unchanged: e-0 1150 -> 757 (-393), e-1/e-2 untouched, p-0 990 -> 990 (energy 35 -> 48).
- Keyframes: wheel is whole and round with full rim, spokes and spikes; no rectangular seam or straight cut edge on
  the disc. Remaining cosmetic: the fire trail sprite still shows a soft rectangular boundary (separate from the wheel).
- The previous `tula-wheels-1x*` recording was replaced by this one (moved to C:\lt\_scratch_tula-ulti2).
