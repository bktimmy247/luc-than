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

STATUS: M0 complete (inventory + design). M1 in progress.