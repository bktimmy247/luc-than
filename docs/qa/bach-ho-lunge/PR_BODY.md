## Bạch Hổ Sát Thần — ultimate "lao đến cắn tự nhiên" (natural lunge & bite)

Redoes the white tiger's ultimate so it **lunges at the target and bites** with believable motion,
instead of roaring in its slot while a giant-tiger VFX pops onto the victim. **DRAFT — do not merge.**

### What changed (all additive, opt-in `lunge.mode:"pounce"`, bach-ho ultimate only)
The body itself is the lunger; the existing giant-tiger VFX stays the bite impact (kit fantasy
"hóa hổ trắng khổng lồ"). While the giant tiger bites, the body hides (it IS the tiger), then
reappears and springs back to its slot. No new art — particles are procedural; `provenance.json`
untouched; kit description unchanged (mechanics unchanged).

Beats: anticipation crouch (lean-back + squash + paw dust + gold eye glint) → accelerating ease-in
dash (stretch + 4 run-pose afterimages + dust streak + 3px camera push) → bite on the jaws frame
(cream flash core ≤2 frames + orange claw arcs + embers + victim flinch/hit-tint + 3px shake) →
ease-out spring back to slot.

### Timing (damage/balance UNCHANGED: 2.8×, 1 target, +15 nộ)
| | old | new |
|---|---|---|
| release | 1330 | **780** |
| hits | [1730] | **[1860]** = release + biteAnchor.frame(9)×120 → damage on the bite frame |
| vfxEnd/recovery | 4210 | **3660** |
| area.shake | 10 | **3** |

New `lunge` block: `{mode:"pounce",dashMs:360,distanceBodies:0.5,ghosts:4,ghostMs:420,
ghostTint:"#e8d9b0",stretch:0.12,cameraPush:3,biteHoldMs:600,returnMs:380}`.

### Verification
- **55/55** bach-ho + NYX tests pass (NYX exact-source guards left byte-identical; pounce walk-home /
  abortHome / transform are separate additive code). New `tests/bach-ho-pounce.test.mjs` (8 tests).
- Runtime subset **49/49** pass. Only pre-existing fail vs baseline: `dinh-loi-golden-runtime:53`
  (golden drift in bootstrap/audio region, unrelated; fails on main too). **No new failures.**
- hero-doctor **PASS** (`clips:9, peakPageMiB:8.9, cues:7`); `npm run build` exit 0.
- Proof (headless Chrome on dist, vs 3 enemies): `docs/qa/bach-ho-lunge/ult-lunge.mp4` +
  `anticipation/mid-dash/bite/recovery.jpg` + `report.json` (release→vfx-end 2409ms wall ≈ 2400
  expected; victim took 393 dmg; zero JS errors). **glare_check.py PASS** (highlight 1.85%, white
  0.90%, jump 3.4 — no full-screen flash). Full log: `docs/qa/bach-ho-lunge/PROGRESS.md`.

### Conflict note (PR #514, Chu Tước)
Both branches touch `src/runtime/authored-hero.js`; all changes here are additive and gated on
`mode==="pounce"` (only bach-ho declares it). `scripts/hero/resync-authored-runtime.mjs` is copied
byte-identical from the Chu Tước worktree (not on main yet) → identical add/add merges cleanly. The
folded block in source `battle.html` is regenerated, so a textual conflict with #514 is possible
there — **resolve by re-running the resync script after merging either PR.**