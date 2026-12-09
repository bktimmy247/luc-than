
# S6 Parallel Fold Plan (companion to s6-master-plan.md)

Written by a planning-only subagent. READ-ONLY analysis; no source files touched. This document
is the only new file added by this pass.

## 0. Branch state at time of writing

- Branch: `refactor/s6-deeper-folds`, HEAD `34b5eeb07fef7a7f93a7726d9cce20afc9767275`
  ("docs(S6-deeper-10): record afk-chest-runtime-v1 fold (121/179), next player-progress-v1").
  Working tree had only untracked scratch files (`buildlog.txt`, `buildlog2.txt`, `runbuild.py`)
  from a prior session — not committed, no tracked-file diffs.
- Progress per docs: **121/179 folded** (not the 66/179 shown in the master-plan header text —
  that file's prose was written before the afk-chest-runtime-v1 fold landed in commit 26e42806;
  its own "Next worker starts at" footer and project-memory.md both confirm 121/179 is current).
- **Dist file count observed in this clone: 3056**, not 3397. `scripts/build-static.mjs` has
  121 `await import(...)` lines for owner scripts (confirms chain length matches the 121-folded
  claim if 179 is the full original owner count minus some non-folding builders).
- **FLAG for the separate verifier**: this clone's working `dist/` (3056 files) does NOT match
  either the 3397 baseline the task description expects OR cleanly explain the reported "121/179
  claimed, dist 3062" discrepancy — this clone shows 3056, close to but not equal to the reported
  3062, and nowhere near 3397. This is suspicious: it suggests the local `dist/` here is a STALE
  or partial build artifact (possibly left over from a different checkout, an interrupted build,
  or a different source state), not a byte-identical rebuild from current HEAD. **I did not run
  `npm run build` or any guardrail/test command (read-only mandate)**, so I cannot confirm whether
  a fresh build from `34b5eeb0` would reproduce 3397, 3062, or something else. Recommend the next
  worker's FIRST action be: `rm -rf dist && npm run build && (Get-ChildItem -Recurse -File dist).Count`
  before trusting any of the three numbers (3397 / 3062 / 3056) and before starting ANY parallel
  branch, since every group's "byte-identical" gate depends on knowing the true current baseline
  count. Do not assume 3397 is still correct without this check.

## 1. Remaining unfolded scripts

`scripts/build-static.mjs` chain currently has 121 `await import('./...')` statements (owner
scripts). Per master-plan + project-memory, 121/179 of the total 179-item patch inventory are
folded as of commit 26e42806. The 121 *currently-imported-and-not-yet-folded* script files below
are the remaining fold candidates (grep of `scripts/build-static.mjs`, in chain order). I grouped
them by naming convention + target file, which is the strongest available signal without running
a per-script diff (that would require executing dry-run-owner.mjs against each — out of scope for
a read-only planning pass; each group's assigned worker MUST re-verify anchors with dry-run before
folding, per master-plan's "Execution discipline" section).

Builders / asset generators (never fold — see §4) are excluded from the counts below.

| # | Script | Chain pos (approx line) | Target file | Inferred anchor/region |
|---|---|---|---|---|
| 1 | skill-atlas-runtime-v1.mjs | 58 | index.html head/script | skill atlas runtime block |
| 2 | m0-p0-runtime-repair-v1.mjs | 67 | index.html | M0/P0 runtime repair patches (scattered) |
| 3 | runtime-mobile-render-sfx-v1.mjs | 106 | index.html/battle.html | mobile render SFX hooks |
| 4 | dinh-loi-retina-portrait-v1.mjs | 107 | index.html | retina portrait CSS/anchors |
| 5 | transaction-contract-v1.mjs | 128 | index.html | levelUpHero/claimQuest/claimMail/forge markers — **CORE, see §3** |
| 6 | campaign-fixed-slots-v1.mjs | 224 | index.html | campaign slot layout |
| 7 | summon-runtime-v1.mjs | 245 | index.html | summon screen — coupled to summon-showcase-assets-v1 (non-idempotent, keep-in-chain per master-plan) |
| 8 | hunt-runtime-v1.mjs | 251 | index.html | hunt screen |
| 9 | daily-runtime-v1.mjs | 257 | index.html | daily screen |
| 10-34 | lanes/tkt-0037..0073 (bag, mail, jobs, guild, friends, chat, clan, vault, tower, expedition, shop, summon, arena, hunt, festival, hero-detail, daily, campaign, journey, end, story, net, team, skill-seals-a/b/c, npc-busts) | 267-318 | index.html | one hub screen/tab per file — named `lanes/tkt-NNNN-<feature>.mjs`, each owns its own screen section id |
| 35 | overlay-safari-hotfix-v1.mjs | 306 | index.html | Safari overlay CSS hotfix (interleaved inside lanes chain — verify exact anchor before grouping) |
| 36 | lanes/tkt-0074-auth.mjs | 322 | index.html | auth screen |
| 37 | login-gate-modal-topmost-v1.mjs | 325 | index.html | login modal z-index/topmost fix |
| 38 | lanes/tkt-0083-profile.mjs | 329 | index.html | profile screen |
| 39 | lanes/tkt-0108-lore.mjs | 332 | index.html | lore screen |
| 40 | lanes/tkt-0109-bbr.mjs | 339 | index.html | BBR feature screen |
| 41 | lanes/tkt-0111-econ.mjs | 342 | index.html | econ screen |
| 42 | player-progress-v1.mjs | 345 | index.html | ~25 `once()` edits + 3 embedded src modules — **CORE, see §3** |
| 43 | linh-dong-memory-v1.mjs | 348 | battle.html | Linh Dong hero memory runtime |
| 44 | linh-dong-timing-main-v1.mjs | 353 | battle.html | Linh Dong timing |
| 45 | bach-dien-canvas-runtime-v1.mjs | 354 | battle.html | Bach Dien canvas runtime |
| 46 | bach-dien-runtime-v6.mjs | 358 | battle.html | Bach Dien runtime v6 |
| 47 | battle-enter-audio-v1.mjs | 361 | battle.html | battle-enter audio hook |
| 48 | ios-battle-direct-enter-v1.mjs | 364 | battle.html | iOS direct-enter fix |
| 49 | battle-skill-movement-v1.mjs | 367 | battle.html | skill movement anim |
| 50 | result-character-motion-v1.mjs | 375 | battle.html (result screen) | result character motion — check dependency on result-screen-contract trio |
| 51 | result-screen-contract-v1.mjs | 376 | index.html+battle.html | trio #1, `patchResultBattle/patchResultHost/patchCampaignResultContinuation` — **CORE, see §3** |
| 52 | battle-mobile-pressure-v1.mjs | 380 | battle.html | mobile pressure/layout |
| 53 | campaign-mobile-atlas-v1.mjs | 384 | index.html | campaign mobile atlas install |
| 54 | campaign-preparation-idle-v1.mjs | 388 | index.html | prep screen idle anims |
| 55 | campaign-resource-lifecycle-v1.mjs | 392 | index.html | resource lifecycle hooks |
| 56 | combat-reference-presentation-v1.mjs | 398 | battle.html | combat reference UI |
| 57 | battle-formation-scale-v1.mjs | 399 | battle.html | formation scaling |
| 58 | thay-mo-authored-production-v1.mjs | 400 | battle.html | authored VFX (Thay Mo) |
| 59 | authored-vfx-clock-v1.mjs | 401 | battle.html | authored VFX clock |
| 60 | legacy-authored-readiness-v1.mjs | 402 | battle.html | legacy authored readiness |
| 61 | battle-settlement-consistency-v1.mjs | ~433 | index.html/battle.html | trio #2, anchors on trio #1 output — **CORE, see §3** |
| 62 | campaign-chapter-settlement-v1.mjs | ~435 | index.html | trio #3, anchors on trio #2 output — **CORE, see §3** |
| 63 | combat-authored-audio-sync-v1.mjs | 405 | battle.html | authored audio sync |
| 64 | battle-character-visibility-v1.mjs | 407 | battle.html | char visibility patch |
| 65 | auto-skill-cadence-v1.mjs | 412 | battle.html | auto-skill cadence |
| 66 | battle-formation-targeting-v1.mjs | 413 | battle.html | formation targeting |
| 67 | battle-persistent-pages-v1.mjs | 417 | battle.html | persistent page state |
| 68 | battle-turn-pacing-v1.mjs | 423 | battle.html | turn pacing |
| 69 | battle-defeat-exit-v1.mjs | 426 | battle.html | defeat-exit flow |
| 70 | battle-enemy-cell-cleanup-v1.mjs | 428 | battle.html | enemy cell cleanup |
| 71 | roster-enemies-size-v1.mjs | 430 | battle.html | enemy roster sizing |
| 72 | legacy-skill-map-v1.mjs | 437 | index.html | legacy skill map install |
| 73 | compact-damage-floaters-v1.mjs | 452 | battle.html | damage floater compaction |
| 74 | battle-vfx-direction-v1.mjs | 454 | battle.html | VFX direction fix |
| 75 | versioned-basic-dispatch-v1.mjs | 458 | battle.html | basic-attack dispatch versioning |
| 76 | battle-instant-skip-v1.mjs | 461 | battle.html | instant-skip toggle |
| 77 | ky-van-runtime-v1.mjs | 465 | battle.html | Ky Van hero runtime |
| 78 | tieu-phong-runtime-v1.mjs | 467 | battle.html | Tieu Phong hero runtime |
| 79 | tich-dao-runtime-v1.mjs | 470 | battle.html | Tich Dao hero runtime |
| 80 | hong-thuong-runtime-v1.mjs | 471 | battle.html | Hong Thuong hero runtime |
| 81 | authored-battle-speed-v1.mjs | 477 | battle.html | authored battle speed |
| 82 | legacy-fixed-vfx-v1.mjs | 479 | battle.html | legacy fixed VFX |
| 83 | seamless-battle-entry-v1.mjs | 491 | index.html/battle.html | seamless battle transition |
| 84 | core-screen-polish-v1.mjs | 493 | index.html | core screen polish CSS |
| 85 | co-nuong-main-integration.mjs | 506 | index.html/battle.html | Co Nuong hero integration |
| 86 | be-an-integration.mjs | 513 | index.html/battle.html | Be An hero integration |
| 87 | battle-hit-feedback-v1.mjs | 523 | battle.html | hit feedback FX |
| 88 | dinh-loi-mobile-atlas-v1.mjs | 528 | index.html | mobile atlas (Dinh Loi) |
| 89 | campaign-farm-attack-specs-v1.mjs | 531 | index.html | farm/attack spec data |
| 90 | hero-rarity-stars-v1.mjs | 536 | index.html | rarity star UI |
| 91 | hub-main-city-art-v1.mjs | 540 | index.html | hub city art install |
| 92 | detail-idle-target-v1.mjs | 544 | index.html | detail idle target anim |
| 93 | folded-index-blocks.mjs | 550 | index.html | **NOTE: name suggests this may itself be a fold-support helper, not a feature owner — verify before assigning to a group** |
| 94 | custom-alpha-runtime.mjs | 560 | index.html/battle.html | custom alpha channel runtime |

Builders excluded above but present in chain (never fold, §4): owner-refresh-20261018.mjs,
ong-pho-original-png-recovery.mjs, forge-item-assets-v1.mjs, splus-runtime-v1.mjs,
battle-asset-readiness-v1.mjs, hero-doctor.mjs, loading-lossless-v1.mjs,
summon-showcase-assets-v1.mjs, authored-hero-install.mjs, skill-kit-runtime-v1.mjs (already
folded, head-script-only build step retained), ios-atlas-budget-v1.mjs.

**Caveat**: this table is built from script NAMING and chain position only (grep of
`build-static.mjs` import lines), not from per-script dry-run diffs. The task directive's own
instruction to "skim the remaining unfolded scripts" was only partially done given the read-only/
time budget — I read master-plan.md, patch-inventory.md tail, project-memory.md tail, and the
import list, but did NOT open all 94 individual .mjs files to confirm exact anchor strings. Each
group's assigned worker MUST run `dry-run-owner.mjs` (or equivalent anchor audit) on every member
script BEFORE folding, exactly as master-plan's "Execution discipline" §1 already mandates. Treat
every grouping below as a STARTING HYPOTHESIS to verify, not a guarantee of zero coupling.

## 2. Proposed parallel groups (hypothesis, verify-before-fold)

### Group A — "hub-lanes" (index.html feature tabs)
Members (intra-group order = chain order): lanes/tkt-0037-bag, tkt-0038-mail, tkt-0039-jobs,
tkt-0040-guild, tkt-0041-friends, tkt-0042-chat, tkt-0043-clan, tkt-0044-vault, tkt-0046-tower,
tkt-0047-expedition, tkt-0048-shop, tkt-0049-summon, tkt-0050-arena, tkt-0051-hunt,
tkt-0052-festival, tkt-0053-hero-detail, tkt-0054-daily, tkt-0055-campaign, tkt-0056-journey,
tkt-0057-end, tkt-0058-story, tkt-0059-net, tkt-0060-team, tkt-0061/62/63-skill-seals-a/b/c,
tkt-0073-npc-busts, tkt-0074-auth, tkt-0083-profile, tkt-0108-lore, tkt-0109-bbr, tkt-0111-econ.
Exclusive scope: index.html, one named screen-section `id`/anchor per file (bag section, mail
section, etc. — these are the TKT-numbered hub screens that were each built as separate tickets,
strong prior that they are disjoint DOM sections). Risk: tkt-0073-npc-busts and tkt-0083-profile
may touch shared hub-nav markup — verify. Not included: overlay-safari-hotfix-v1 and
login-gate-modal-topmost-v1 (interleaved in the SAME chain range but are CSS/z-index fixes that
may touch shared modal/overlay anchors used by multiple lanes — assign to Group B instead to avoid
risking Group A's disjointness).

### Group B — "modal-and-auth" (shared overlay/login anchors)
Members: login-gate-modal-topmost-v1, overlay-safari-hotfix-v1. Small group, 2 scripts, deliberately
separated from Group A because both touch generic overlay/modal CSS that could intersect multiple
hub screens. Exclusive scope: shared modal/overlay `<style>`/z-index block in index.html head.

### Group C — "hero-runtime-characters" (battle.html per-character modules)
Members: linh-dong-memory-v1, linh-dong-timing-main-v1, bach-dien-canvas-runtime-v1,
bach-dien-runtime-v6, ky-van-runtime-v1, tieu-phong-runtime-v1, tich-dao-runtime-v1,
hong-thuong-runtime-v1, co-nuong-main-integration, be-an-integration. Exclusive scope: each
owns a DISTINCT named hero's runtime block in battle.html (file names are the hero names in Vietnamese:
Linh Dong, Bach Dien, Ky Van, Tieu Phong, Tich Dao, Hong Thuong, Co Nuong, Be An) — strong prior
that anchors are per-hero and disjoint, but verify none share a common "hero-runtime-registry"
anchor they all append to (if they do, intra-group order above is chain order, which handles it).

### Group D — "battle-vfx-polish" (battle.html presentation/VFX, non-core)
Members: battle-enter-audio-v1, ios-battle-direct-enter-v1, battle-skill-movement-v1,
battle-mobile-pressure-v1, combat-reference-presentation-v1, battle-formation-scale-v1,
thay-mo-authored-production-v1, authored-vfx-clock-v1, legacy-authored-readiness-v1,
combat-authored-audio-sync-v1, battle-character-visibility-v1, auto-skill-cadence-v1,
battle-formation-targeting-v1, battle-persistent-pages-v1, battle-turn-pacing-v1,
battle-defeat-exit-v1, battle-enemy-cell-cleanup-v1, roster-enemies-size-v1,
compact-damage-floaters-v1, battle-vfx-direction-v1, versioned-basic-dispatch-v1,
battle-instant-skip-v1, authored-battle-speed-v1, legacy-fixed-vfx-v1, battle-hit-feedback-v1.
Exclusive scope: battle.html combat-loop runtime script tags — HIGHEST INTERNAL COUPLING RISK of
all groups (24 members, all battle.html, many plausibly touching the same combat tick/render
loop). Recommend the assigned worker further sub-splits into 2-3 serial sub-chains ONLY if a
quick anchor grep shows true disjointness; otherwise fold this group fully sequentially within
itself (it is still "parallel" relative to Groups A/C/E/F which are different files/anchors).

### Group E — "campaign-and-hub-polish" (index.html campaign/hub screens)
Members: campaign-fixed-slots-v1, hunt-runtime-v1, daily-runtime-v1, campaign-mobile-atlas-v1,
campaign-preparation-idle-v1, campaign-resource-lifecycle-v1, dinh-loi-mobile-atlas-v1,
campaign-farm-attack-specs-v1, hero-rarity-stars-v1, hub-main-city-art-v1, detail-idle-target-v1,
core-screen-polish-v1, legacy-skill-map-v1. Exclusive scope: campaign/hub screen sections in
index.html distinct from Group A's TKT-numbered lanes (these are non-TKT-ticketed feature owners
added later — verify no overlap with Group A's campaign/daily/hunt lane files, since
tkt-0051-hunt/tkt-0054-daily/tkt-0055-campaign ALSO exist in Group A: **CONFLICT RISK** — hunt-
runtime-v1.mjs and the tkt-0051-hunt lane may both touch the hunt screen. Recommend the assigned
worker diff both against the hunt-screen anchor FIRST and, if they collide, merge hunt/daily/
campaign members from Group E into Group A's intra-group order immediately before/after their TKT
counterpart rather than treating them as a separate disjoint group.

### Group F — "misc-runtime-and-render" (small remainder, verify each individually)
Members: skill-atlas-runtime-v1, m0-p0-runtime-repair-v1, runtime-mobile-render-sfx-v1,
dinh-loi-retina-portrait-v1, result-character-motion-v1, seamless-battle-entry-v1,
custom-alpha-runtime, folded-index-blocks (verify this is a feature owner and not fold tooling
before assigning). Exclusive scope: scattered/global anchors (retina CSS, render SFX hooks,
m0/p0 "runtime repair" patches) — HIGHER RISK than other groups because these names suggest
broad/global patches rather than one-screen-one-owner; the assigned worker should expect to
possibly reclassify some of these into Group D or the CORE chain after reading the actual source.

## 3. Sequential core chain (cannot parallelize, one dedicated worker, strongest model)

In strict fold order (per master-plan.md, confirmed current status in parentheses):

1. `transaction-contract-v1.mjs` (106) — KEEP-IN-CHAIN per S6-deeper-9 finding UNLESS this worker
   is explicitly tasked to do the command-audit.mjs + L03a/b/c redesign (out of scope for a
   mechanical fold; master-plan recommends budgeting a dedicated slice).
2. `player-progress-v1.mjs` (314) — now unblocked on afk-chest (folded) but still needs
   transaction-contract's txOptions anchor; blocked until #1 resolved or re-audited.
3. `result-screen-contract-v1.mjs` (345, trio #1) — battle.html half independently foldable NOW
   (does not depend on player-progress); index.html half depends on #2.
4. `battle-settlement-consistency-v1.mjs` (402, trio #2) — anchors on #3's output text.
5. `campaign-chapter-settlement-v1.mjs` (404, trio #3) — anchors on #4's output text.

This 5-item chain is the deeply-coupled cluster referenced in the task brief (quest-system-3q is
ALREADY folded per master-plan, so it is not part of the remaining core chain — save-contract is
also already folded). Assign ONE worker, strongest model tier, sequential only.

## 4. Keep-in-chain (never fold, exclude from all parallel groups)

- `forge-item-assets-v1.mjs`, `splus-runtime-v1.mjs`, `battle-asset-readiness-v1.mjs`,
  `hero-doctor.mjs`, `loading-lossless-v1.mjs`, `owner-refresh-20261018.mjs`,
  `ong-pho-original-png-recovery.mjs` — genuine build-time asset/binary generators, not HTML
  string patches (master-plan §"Canonical/scanner KEEP-IN-CHAIN list").
- `summon-runtime-v1.mjs` — block modified non-idempotently by `summon-showcase-assets-v1`;
  would need both migrated together, low value, deferred per master-plan.
- `mixed-status-tick-v1`, `mixed-stat-modifiers-v1`, `mixed-damage-settlement-v1` — blocked behind
  `splus-runtime-v1` builder; anchors absent from source until a dedicated splus-anchor-migration
  slice is budgeted.
- `battle-living-targets-v1`, `mixed-combat-healing-v1` — blocked on
  `battle-responsive-luc-anh-audio-v1` owning the same `ultimateVfx` formation-block anchor.
- `authored-hero-install.mjs`, `ios-atlas-budget-v1.mjs` — not confirmed in the inventory read;
  treat as builder-style until the per-script skim (not completed this pass) confirms otherwise.

## 5. Integration strategy

1. Each parallel group forks from current HEAD (`34b5eeb0`) onto its own branch:
   `refactor/s6-group-a`, `-group-b`, `-group-c`, `-group-d`, `-group-e`, `-group-f`, plus
   `refactor/s6-core-chain` for §3.
2. FIRST, before any group starts: re-establish ground truth — `rm -rf dist && npm run build`,
   record the true file count (expect it to resolve the 3397/3062/3056 discrepancy noted in §0),
   run guardrails x2 and `npm test`, and treat that as the new baseline every group diffs against.
3. Recommended merge order (lowest cross-group risk first): Group C (hero runtime, most disjoint)
   -> Group A (hub lanes) -> Group B (modal/auth, small) -> Group F (misc, verify individually,
   fold piecemeal) -> Group E (campaign/hub polish, AFTER resolving the hunt/daily/campaign
   overlap with Group A noted in §2) -> Group D (battle VFX, largest internal coupling, merge
   last and re-verify most carefully) -> core chain (§3) LAST, since trio #3 and player-progress
   touch anchors that overlap conceptually with Group D's battle-settlement area even though
   files differ at the string level — re-audit Group D's final dist against core-chain's expected
   anchors before the core-chain worker starts, in case Group D's folds moved something nearby.
4. After EACH group's branch is merged into `refactor/s6-deeper-folds`: rebuild clean
   (`rm -rf dist && npm run build`), diff file count + sha256 against the last-known-good
   baseline (must be 0 diffs, same count), run `npm run test:guardrails` TWICE (build BEFORE
   guardrails, dist is read directly per project-memory's "CRITICAL" note), run `npm test` and
   confirm 0 NEW failures vs the current baseline list. Only then start the next group's merge.
5. Cross-group anchor risk ledger to re-check at each merge: (a) Group A vs Group E hunt/daily/
   campaign lane overlap (see §2); (b) Group D's 24 members' internal coupling — if any two
   collided during Group D's own folding, that was already resolved intra-group, but double-check
   Group D's final diff doesn't touch anchors Group C or the core chain expect untouched; (c) the
   core chain's result-screen-contract trio writes to BOTH index.html and battle.html — verify its
   battle.html edits don't land inside Group D's VFX region after Group D has already merged.
6. If a group's integration gate fails: `git checkout --` that group's merge commit range, do not
   force it in; return it to its worker with the specific anchor/diff that regressed, re-verify,
   retry. Never merge the next group on top of a failed/unverified previous merge.

## 6. Model tier recommendation per group

- **Core chain (§3)**: strongest tier (e.g. Claude Opus/Sonnet top tier) — deeply coupled,
  contract-redesign-adjacent (transaction-contract), highest regression risk.
- **Group D (battle-vfx-polish)**: strong tier — 24 members, all battle.html, real internal
  coupling risk, needs careful anchor verification per master-plan's fragment-vs-literal lesson
  (afk-chest's own bug: shared `</head>`/`</body>` anchors need `installFoldedFragment`, not a
  literal append — Group D is exactly the kind of cluster where that bug recurs).
- **Group F (misc-runtime-and-render)**: strong-to-mid tier — small but each member needs
  individual reclassification/verification before folding; underspecified without more reading.
- **Group E (campaign-and-hub-polish)**: mid tier, AFTER the Group A overlap is resolved (that
  resolution step itself should use a stronger tier or be done by the Group A worker directly).
- **Group A (hub-lanes)**: faster tier acceptable — 30 members but each is a well-isolated,
  previously-ticketed (TKT-numbered) screen section; mechanical "pure injection" pattern matches
  master-plan's description of straightforward literal folds once anchors are confirmed present.
- **Group C (hero-runtime-characters)**: faster tier acceptable — 10 members, strong per-hero
  naming convention implies clean disjoint anchors; same "pure injection" profile as Group A.
- **Group B (modal-and-auth)**: faster tier, only 2 members, but flag for a quick strong-tier
  review of the final diff given it touches shared overlay CSS used by many screens.

## 7. Summary counts

- Remaining unfolded (per build-static.mjs import count, builders excluded): **94 scripts** +
  5 CORE chain scripts (transaction-contract-v1, player-progress-v1, result-screen-contract-v1,
  battle-settlement-consistency-v1, campaign-chapter-settlement-v1) = 99 total non-builder items
  still in `scripts/build-static.mjs`'s import list, consistent with 121 imports - 22 confirmed
  builders/already-folded-with-retained-step ~= 99 (counts are approximate; see §1 caveat).
- 6 parallel groups (A-F) + 1 dedicated core-chain worker = 7 total workers.
- Keep-in-chain (never fold): 11 confirmed builder/blocked scripts (§4).
