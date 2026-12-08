# S6 Master Fold Plan (contract for all subsequent workers)

Status at time of writing: **66/179** folded (save-contract-v1 folded S6-deeper-8, commit cae8d61e;
quest-system-3q-v1 folded S6-deeper-7, commit e5300d0a). This supersedes ad-hoc
exploration notes in docs/s6-patch-inventory.md for ordering purposes; that file remains the
detailed log of attempts/evidence. This file is the single source of truth for fold ORDER.

## Core cluster chain positions (build-static.mjs import order, confirmed by direct grep)

```
58  skill-atlas-runtime-v1.mjs
62  quest-system-3q-v1.mjs              <- FOLDED S6-deeper-7 (65/179). Full literal fold; owner kept unimported.
63  m0-p0-runtime-repair-v1.mjs
102 runtime-mobile-render-sfx-v1.mjs
103 dinh-loi-retina-portrait-v1.mjs
104 skill-kit-runtime-v1.mjs            <- FOLDED this session (64/179). Head-script-only build step kept.
105 save-contract-v1.mjs                <- FOLDED S6-deeper-8 (66/179). Direct literal fold; owner kept unimported.
106 transaction-contract-v1.mjs         <- CORE, canonical rewriter (levelUpHero/claimQuest/claimMail/forge)
... (opening-loop-v1 tiny retained build step, anchors on transaction-contract-v1's levelUpHero output)
121 afk-chest-runtime-v1.mjs            <- already folded per prior sessions status (confirm before reuse)
...
314 player-progress-v1.mjs             <- CORE, 5th owner for result-screen-contract trio; blocked on 105/106/62
345 result-screen-contract-v1.mjs      <- trio #1, patch fns proven byte-exact, blocked on 314
402 battle-settlement-consistency-v1.mjs <- trio #2, anchors on trio #1 output
404 campaign-chapter-settlement-v1.mjs  <- trio #3, anchors on trio #2 output
```

## MASTER FOLD ORDER (topological, upstream owners first)

1. **quest-system-3q-v1.mjs** (62) — FOLDED (S6-deeper-7, 65/179). Full literal fold (no
   retained build step needed): the owner's 5 edits are (a) +373-line `hv-main-quest-v1-runtime`
   IIFE inserted before the first `</script>` (an export-stripped verbatim copy of
   `src/domain/quest/main-quest.mjs` + runtime wrapper), (b) `hv-main-quest-v1-style` block before
   `</head>`, (c) battle-result call site after `if (!payload.win) return;`, (d) daily-render call
   site before `const ql = document.getElementById('questList');`, (e) hub-render call site before
   `st.querySelectorAll('[data-art-go]')`. Edit (c) was an idempotent SKIP: the call site already
   exists in source inside `if (!transaction.duplicate)` (folded earlier with the transaction/
   opening-loop cluster — the quest owner's includes()-guard detects it). Edits a/b/d/e folded
   verbatim into source index.html (+381 lines). Earlier plan notes about a "viewport meta change"
   and "3 head slot comments" were inaccurate — no such edits exist in the owner. Drift rule: if
   `src/domain/quest/main-quest.mjs` changes, refresh the folded IIFE literal in the same commit
   (documented in AI-HANDOFF.md). Gate: dist byte-identical 3397/3397 vs pre-fold build,
   guardrails ×2 38/38, npm test 0 NEW vs 19 baseline, mojibake no increase (4Ã+8Â pre-existing).

2. **save-contract-v1.mjs** (105) — FOLDED (S6-deeper-8, 66/179, commit cae8d61e). Direct literal
   fold: all 6 anchors were present verbatim in source after step 1 landed (audit-save-anchors.mjs),
   so the owner's exact logic was applied to source index.html via a retargeted scratch copy
   (+213/-5): save-contract module embed before SAVE_KEY, schemaVersion/revision default,
   migrateSave validation header, loadSave/persist rewrites, import guard. No probe needed.
   One test fixture migrated same commit (transaction-contract.test.mjs import assertion ->
   S6-fold marker + doesNotMatch). Owner kept unimported. Gate: byte-identical 3397/3397,
   guardrails ×2 38/38, npm test 0 NEW (18 baseline + 1 confirmed EPERM flake), mojibake flat.

3. **transaction-contract-v1.mjs** (106) — CORE, canonical rewriter of levelUpHero/claimQuest/
   claimMail/forge regions. Runs immediately after save-contract-v1; the retained
   opening-loop-v1 tiny build step (already in source) anchors on `function levelUpHero(` AFTER
   transaction-contract-v1 rewrites it — so folding transaction-contract-v1 requires migrating
   that build step's anchor to the new post-fold literal in the SAME commit (do not regress
   opening-loop's tiny build step).

4. **skill-kit-runtime-v1.mjs** (104) — ALREADY FOLDED (this session, 64/179). NOTE: chain
   position 104 is actually BEFORE save-contract-v1 (105)/transaction-contract-v1 (106) per
   build-static.mjs import order, and its source anchors (`heroBattleProgression`,
   `normalizeCombatant`, battlePool literal) were confirmed present verbatim in bare source
   (no earlier-unfolded-owner dependency) — so it did NOT need to wait for quest-system-3q-v1.
   Listed here for completeness/order-reference only; no further action.

5. **player-progress-v1.mjs** (314) — CORE, ~25 `once()` edits + embedded
   `src/domain/campaign/player-progress.mjs` + `src/ui/player-progress-runtime.js` +
   `src/ui/player-progress.css`. BLOCKED until steps 1-3 land (S6-deeper-5 finding: its own
   `once()` anchors sit on top of quest-system-3q-v1 + save-contract-v1 + transaction-contract-v1
   output, not bare source). Re-run the full chain-order line-diff (bare source vs real
   pre-player-progress-v1 dist snapshot) AFTER steps 1-3 are folded to confirm no further
   upstream owner remains (re-audit, do not assume clean).

6. **result-screen-contract-v1.mjs** (345, trio #1) — patch functions (`patchResultBattle`,
   `patchResultHost`, `patchCampaignResultContinuation`) already proven byte-exact against the
   real chain (S6-deeper-4). Battle.html half independently verified foldable NOW (does not
   depend on player-progress-v1 — only on the already-folded 4-owner show()-cluster). Index.html
   half (`patchResultHost`) depends on player-progress-v1's `applyLegacyMetaWinHooks` call-site
   rewrite — fold only after step 5.

7. **battle-settlement-consistency-v1.mjs** (402, trio #2) — small/mechanical, anchors on trio
   #1's output text. Fold immediately after step 6.

8. **campaign-chapter-settlement-v1.mjs** (404, trio #3) — small/mechanical, anchors on trio #2's
   output text. Fold immediately after step 7.

## Canonical / scanner KEEP-IN-CHAIN list (confirmed, do not attempt without re-audit)

- `forge-item-assets-v1.mjs`, `splus-runtime-v1.mjs` builder, `battle-asset-readiness-v1.mjs`,
  `hero-doctor.mjs`, `loading-lossless-v1.mjs`, `owner-refresh-20261018.mjs`,
  `ong-pho-original-png-recovery.mjs`: genuine build-time asset/atlas generators — not string
  patches, nothing to fold (produce binary/derived assets, not HTML string rewrites).
- `summon-runtime-v1.mjs`: block modified non-idempotently by `summon-showcase-assets-v1` —
  folding would need both owners migrated in the same commit; low value, defer.
- `mixed-status-tick-v1`, `mixed-stat-modifiers-v1`, `mixed-damage-settlement-v1`: blocked behind
  `splus-runtime-v1` (anchors absent from source until splus is folded — splus itself is a
  builder, not a string patch, see above; these three remain KEEP-IN-CHAIN until a dedicated
  splus-anchor-migration slice is budgeted).
- `battle-living-targets-v1` + `mixed-combat-healing-v1`: blocked on `battle-responsive-luc-anh-audio-v1`
  (chain position ~116) owning the same `ultimateVfx` formation block anchor.
- `opening-loop-v1`, `settlement-navigation-v1`, `return-context-v1`: largely already folded per
  prior sessions (coupled group); any remainder is covered by the retained tiny build steps
  already in `build-static.mjs` (`levelUpHero` anchor, `onRoute` tail append) — do not re-attempt
  without first checking current `build-static.mjs` inline comments (`S6-coupled:` markers) which
  document exactly what remains.

## Execution discipline for every fold (unchanged from task directive)

1. Snapshot ground truth: real chain build (`HV_S6_PROBE`-style env-gated snapshot immediately
   before/after the target owner's `await import(...)` line in `build-static.mjs`), OR direct
   diff of current bare source if the owner's anchors are confirmed present verbatim (as was
   true for skill-kit-runtime-v1).
2. Hand-patch SOURCE (`index.html`/`battle.html`) verbatim to match the owner's edits; keep any
   build-time-computed JSON/registry embed as a tiny retained build step (named export from the
   owner file, called from `build-static.mjs`) rather than a literal — this is the hybrid pattern.
3. Migrate every consumer anchor + test fixture in the SAME commit.
4. GATE: `npm run build` OK; full dist byte-identical vs pre-fold build (rm dist; rebuild both;
   sha256 all files, same count, 0 diffs); guardrails ×2 38/38; `npm test` failing names ⊆ the
   19-item baseline (`C:\lt\pr487-vs-main-fails.txt`), 0 NEW.
5. If GATE fails after a careful verified attempt: `git checkout --` the attempt, mark
   KEEP-IN-CHAIN here with the precise reason, move to the next item. Never commit unverified.

## Next worker starts at: step 3 (transaction-contract-v1.mjs), chain position 106.
