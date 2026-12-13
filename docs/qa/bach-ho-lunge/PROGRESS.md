# Bạch Hổ Sát Thần — ultimate "lao đến cắn tự nhiên" (natural lunge & bite)

Owner request 12/12/2026: redo the ultimate so the white tiger LUNGES at the target and BITES with
natural, believable motion — not a stiff slide, not a generic flash. Branch `feat/bach-ho-lunge-bite`
from origin/main (bf0a263), worktree `C:\lt\wt-bach-ho-lunge`. DRAFT PR only, never merge.

## M0 — hero on main + asset inventory + beat design

Hero is on origin/main: `assets/characters/bach-ho-sat-than/` (hero.json, runtime-meta.json,
presentation.json, 6-state atlases), `assets/vfx/bach-ho-sat-than/` (vfx-basic, vfx-ultimate,
vfx-sutu-hong + provenance.json), `src/domain/hero/bach-ho-sat-than.mjs`, 5 test files.

### What exists (measured, no new art needed)
- Body `ultimate` clip: 18 frames × 224 ms = 4032 ms. Alpha stats: frames 0–6 crouch/windup
  (centroid y 121→134, body lowers), frames 7–17 the expanded giant-tiger pose (area 12k→27k px).
- Body `run` clip: 18-frame run cycle — used for the dash afterimages (a running pose, not a smear).
- `vfx-ultimate` atlas (owner clip vfxulti.mp4): 24 frames × 120 ms = 2880 ms giant tiger that
  pounces and bites INSIDE its cell; `biteAnchor {frame:9, x:248, y:110}` = the jaws-snap frame.
  Drawn by the existing bite layer (`drawAuthoredBiteLayer`) anchored on the victim.
- Today the ultimate has NO lunge: the tiger roars in its slot while the giant-tiger VFX simply
  appears on the victim at release 1330; damage at 1730 lands on VFX frame 3 (early pounce),
  NOT on the bite frame. That pop-in + off-beat damage is the "stiff/generic" presentation.

### Design (opt-in `lunge.mode:"pounce"`, bach-ho ultimate only)
The body itself is the lunger; the giant-tiger VFX stays the bite impact (kit fantasy:
"hóa hổ trắng khổng lồ"). While the giant tiger bites, the body is hidden (it IS the tiger),
then it reappears and springs back to its slot.

| Beat | Action ms (tempo 1.2 → wall) | What happens |
|---|---|---|
| Anticipation | 0–420 (350 ms) | clip crouch frames 0–1.9 at home; lean back 5 px + squash 0.95, dust puffs at paws, gold eye glint last 150 ms; roar VFX at 350 (kept) |
| Dash | 420–780 (300 ms) | ease-in p² acceleration to melee anchor (0.5 body in front of victim), stretch 1.12×/0.93×, 4 run-pose afterimages (cream-gold, 420 ms), low dust streak, camera push 3 px |
| Bite | 780–2460 | body hides on arrival; giant-tiger VFX starts at release 780; **hit 1860 = release + 9×120 = biteAnchor frame 9 (jaws snap)**; cream flash CORE at jaws ≤2 frames (~90 ms, radius ~16 px), 3 orange/gold claw arcs (~220 ms), gold embers, victim flinch + hit tint (existing reaction), shake 3 px (was 10) |
| Spring back | 2460–2840 (317 ms) | body reappears at the anchor, ease-out return to slot, landing dust puff |
| Recovery | 2840–3660 | holds at home, clip tail plays, embers fade; idle at clip end |

### Timing changes (reported; damage/balance UNCHANGED: 2.8×, 1 target, +15 nộ)
- release 1330 → **780** (anticipation 420 + dash 360 action ms)
- hits [1730] → **[1860]** (= release + biteAnchor.frame × frameMs → damage on the bite frame)
- vfxEnd/recovery 4210 → **3660** (= release + 24×120, the full bite clip; ≤ clip 4032 → doctor OK)
- area.shake 10 → **3** (owner design: shake ≤3 px)
- SFX cues unchanged (release cues now fire at the dash-launch/bite-start, hit cue on the jaws snap).

### Isolation / conflict note
Both this branch and PR #514 (Chu Tước, `feat/chu-tuoc-phoenix-sweep`) touch
`src/runtime/authored-hero.js`. All changes here are ADDITIVE and gated on
`lunge.mode==="pounce"` (only bach-ho's hero.json declares it). `scripts/hero/resync-authored-runtime.mjs`
is copied byte-identical from the Chu Tước worktree (it is not on main yet); identical add/add
merges cleanly. The folded block in source `battle.html` is regenerated, so a textual conflict
with #514 is possible there — resolution = re-run the resync script after merging either PR.

## M1 — additive opt-in runtime + hero.json (commit 9049723)

`src/runtime/authored-hero.js` (all gated on `lunge.mode==="pounce"`, null for every other hero):
- `authoredPounceTween` — ease-in `p*p` dash from slot to melee anchor, spawns 4 run-pose afterimages
  (`authoredPushGhost`, cream-gold `#e8d9b0`, 420 ms) + low dust; ease-out `1-(1-p)^2.4` spring home.
- `drawAuthoredPounceLayer` (top of `drawAuthoredClones`) — dust puffs/streak, gold embers, and the
  bite impact: cream flash CORE (radius ~16 px, ≤2 frames ~90 ms) + 3 orange/gold claw arcs + embers.
- `drawAuthoredHero` — anticipation lean-back 5 px + squash 0.95 + gold eye glint; dash stretch
  1.12×/0.93×; body hidden during the bite window (it IS the giant-tiger VFX); applied as a transform
  around the foot so the guarded body-draw line stays byte-identical for non-pounce heroes.
- `performAuthoredAction` pounce branch — early `armMotion()` (idempotent), camera push 3 px (a push,
  not a shake), `wait(release-dashMs)`, dash tween, bite FX on the hit, spring-back at hit+biteHold.
- `cancelAuthoredHeroes` clears pounce particles. NYX-guarded source lines (walk-home, abortHome,
  `if(!clipLeads)armMotion()`, body draw) left byte-identical; pounce walk-home/abortHome are separate.

`hero.json` ultimate: release 780, hits [1860], vfxEnd/recovery 3660, area.shake 3, and
`lunge:{mode:"pounce",dashMs:360,distanceBodies:0.5,ghosts:4,ghostMs:420,ghostTint:"#e8d9b0",
stretch:0.12,cameraPush:3,biteHoldMs:600,returnMs:380}`. Balance unchanged (2.8×, 1 target, +15 nộ).
Kit description unchanged (mechanics unchanged → no host re-fold). `provenance.json` untouched (no new
art; particles are procedural). Resync re-folded source `battle.html` (305884 bytes).

## M2 — tests + hero-doctor + npm subset (commit 926f397)

- New `tests/bach-ho-pounce.test.mjs` (8 tests): opt-in isolation, dash window, hit-on-bite-frame,
  timing contract, balance unchanged, real ease-in/ease-out tween (vm fake clock), source gating.
- `tests/bach-ho-vfx-regression.test.mjs` first guard updated `a.lunge===undefined` → `mode==='pounce'`.
- **55/55** bach-ho + NYX tests pass (NYX exact-source guards intact). Runtime subset **49/49** pass
  (authored-hero, vfx-end-regression, battle-phase1-wiring, battle-speed, asset-inventory,
  hero-runtime-stature, vfx-clock, splus-runtime, authored-effects, vfx-projectile-hold).
- hero-doctor **PASS**: `{"hero":"bach_ho_sat_than","clips":9,"peakPageMiB":8.9,"cues":7}`.
- Baseline parity: only pre-existing fail is `dinh-loi-golden-runtime:53` (golden drift in the
  bootstrap/audio region, unrelated to pounce; fails on main too). No NEW failures.
- Encoding: authored-hero.js / hero.json / PROGRESS.md CRLF=0 mojibake=0. battle.html's 25 mojibake
  hits are pre-existing on main (outside the authored block).

## M3 — build + proof + glare (this commit)

`npm run build` (build-static) exit 0, hero-doctor PASS, dist written. Proof recorded headless Chrome
(CDP) on dist vs 3 enemies via `docs/qa/bach-ho-lunge/record.mjs`:
- `ult-lunge.mp4` (1280×720, 30 fps) + `anticipation.jpg`, `mid-dash.jpg`, `bite.jpg`, `recovery.jpg`.
- `report.json`: release→vfx-end = 2409 ms wall (≈ (3660−780)/1.2 = 2400 expected); victim e-0 took
  393 dmg (1150→757); zero JS errors. Bite time derived as release + (hits[0]−release)/tempo = +900 ms.
- Motion check (`motion-check.py`): tiger centroid shifts right on the dash (cx 425→450), bite VFX
  lands on the victim (all_cx→695); large inter-beat pixel change confirms real motion, not a pop-in.
- **glare_check.py PASS** (`glare_check.csv`, 258 frames): highlight_max 1.85% (≤11), white_max 0.90%
  (≤3), jump_max 3.4 (≤60), mean_max 109.3 (no full-screen flash). Soft WARN on effect saturation 0.30
  (whole-frame average incl. background; not a fail).
- Image-model visual review unavailable this session (rate-limited until 13:20); numeric motion +
  timing + damage + glare evidence stand in. Contact sheets `sheet-*.png` kept as M0 inventory.

### Follow-up fix — mid-dash.jpg retimed (verified mid-dash)
The first `mid-dash.jpg` was mistimed (tiger still in its slot): the recorder mapped CDP screencast
`metadata.timestamp` (monotonic base) against `Date.now()` (epoch), so frame picks landed early.
Fixed `record.mjs` to pick frames by epoch receipt-time (`Date.now()` when each frame arrives), which
shares the marker time base; mid-dash now picked at release−50 ms (late ease-in dash). Re-recorded and
**visually confirmed via gemini-3-flash**: tiger clearly mid-dash in center field between slot and
target, cream ghost afterimages trailing toward the slot. Only `mid-dash.jpg` replaced; the other
verified beats (anticipation/bite/recovery), `ult-lunge.mp4` and `report.json` kept unchanged.

STATUS: DONE — M0/M1/M2/M3 complete; pounce lunge+bite live (opt-in), 55 bach-ho/NYX + 49 subset green,
hero-doctor PASS, glare PASS, proof video + 4 screenshots recorded; draft PR opened (never merged).

## Rebased onto main after #514 (2026-12-13)
- Merged origin/main b3ae2ed (Chu Tước phoenix sweep) as 5b4bb7c. authored-hero.js auto-merged (area.sweep + lunge.mode pounce both opt-in); resync script took main's (adds numpy-rng/authored-fire); battle.html regenerated.
- hero-doctor PASS (bach_ho_sat_than, chu_tuoc_hoa_than); targeted 49/49; full suite 2989 pass / 19 fail (pre-existing); smoke both ultimates, 0 JS errors.

STATUS: merged-with-main, ready-for-review, mergeable
