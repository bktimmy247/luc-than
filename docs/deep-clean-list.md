# Deep-clean list — 15 residual anchor-editing build modules (S6)

Authoritative tracker for the deep-clean of the 15 build modules that still edited built HTML by
anchor after PR #512 (list fixed in docs/project-memory.md, S6 section). Ground truth:
`dist` must stay BYTE-IDENTICAL to `C:\lt\s6-main-wt\dist` (3397 files, sha256) after every step.

Integration branch: `s6/deep-clean` (repo bktimmy247/luc-than). Base: `origin/s6/dc-p0` @ `87fa01ec`.
Package branches: `s6/dc-p1` @ `a3af4d6e`, `s6/dc-p3` @ `0ddd540f`, `s6/dc-p2` @ `4dc5ea7d`.
Integration head: `719d37fd` (P1 merge `09cbf886` + P3 merge `719d37fd`, both pushed).

Strategies: A = rewrite pre-applied to source (module deleted or assert-only);
B = module fills owned build-marker slots (`<!--HV_BUILD:…-->` / `/*HV_BUILD:…*/`), self-removal
regexes dropped; C = data/computed payload behind owned slots consumed exactly-once (fail-closed).

Gate per package/module: rm dist → `npm run build` (exit 0) → sha256 all dist files vs ground
truth (3397/3397 identical) → guardrails ×2 (38/38, 0 NEW; known flakes: flow.battle-to-result
timing, golden.structure) → full `node --test` in 4 shards (487 files; failing names ⊆ 19-name
baseline `C:\lt\pr487-vs-main-fails.txt`, ASCII-normalised, 0 NEW; loading-lossless EPERM =
known host flake) → mojibake marker scan vs ground truth (TOTAL_ABS_DELTA 0).

## Merged into s6/deep-clean

| # | Module | Strategy | Commit | Package | Gate evidence |
|---|--------|----------|--------|---------|---------------|
| 1 | loading-lossless | A (+ residual assert; asset half = P3 member 4-5, done here) | `87fa01ec` | dc-p0 | dist 3397/3397; guardrails 38/38 ×2 (guardrails-p0a/-p0b); shards 19 fails = 18 baseline + EPERM flake, 0 NEW; mojibake delta 0 |
| 2 | battle-enemy-cell-cleanup | A (asset half; HTML asserts only) | `87fa01ec` | dc-p0 | same P0 gate as above |
| 3 | owner-refresh-20261018 | host-loop deletion (host half; battle half ships with dc-p2 m2) | `87fa01ec` | dc-p0 | same P0 gate as above |
| 4 | forge-item-assets | B (marker slots; dead renderForge region removed) | `f8edf352` | dc-p1 | build 172 s exit 0; dist 3397/3397; guardrails 38/38 ×2 (-p1m1a/b); shards 19 fails, 0 NEW + EPERM flake; mojibake flat |
| 5 | summon-runtime | B (head+body marker slots, chain position 317 kept) | `5ad282ba` | dc-p1 | build 165 s exit 0; dist 3397/3397; guardrails 38/38 ×2 (-p1m2a/b); shards 19 fails, 0 NEW; mojibake flat |
| 6 | login-gate | B (noise head/body slots; 3 self-removal regexes dropped) | `d9a410dc` | dc-p1 | build 164 s exit 0; dist 3397/3397; guardrails 38/38 ×2 (-p1m3a/b); shards 19 fails, 0 NEW; mojibake flat |
| 7 | summon-showcase | A+C split (static poster map in src/ui/summon-runtime.js; image-only module + drift assert) | `127efd32` | dc-p1 | build 163 s exit 0; dist 3397/3397; guardrails 38/38 ×2 (-p1m4a/b); shards 19 fails, 0 NEW; mojibake flat |
| 8 | hub-main-city-art | A (URL+img pre-applied; head style = chain fragment `src/ui/folded/main-city-art-v1-head.html`; module deleted) | `1693d912` | dc-p1 | build exit 0; dist 3397/3397; guardrails 38/38 ×2 (-p1m5a/b); shards 122+122+122+121=487 files, 19 fails, 0 NEW; mojibake delta 0 |
| 9 | detail-idle-target | A (optional-target rewrite pre-applied to source; module deleted) | `a3af4d6e` | dc-p1 | build exit 0; dist 3397/3397; guardrails 38/38 ×2 (-p1m6a/b); shards 487 files, 19 fails, 0 NEW; mojibake delta 0 |
| 10 | campaign-mobile-atlas | A (folded into afk-chest fragment; farm owns budget slot; module deleted) | `bf63a320` | dc-p3 | dist 3397/3397; guardrails 38/38 ×2 (p3-cma-1/-2); shards 487 files, 19 fails = 18 baseline + EPERM flake, 0 NEW; mojibake delta 0 |
| 11 | campaign-preparation-idle | C (pack tables behind owned `/*HV_BUILD:packs:**/` slots; pixel step untouched) | `7ba321dc` | dc-p3 | dist 3397/3397; guardrails 38/38 ×2 (p3-cpi-1/-2); shards 487 files, 19 fails, 0 NEW; mojibake delta 0 |
| 12 | campaign-farm-attack-specs | C (specs blob + prefetch + campaign-cache behind owned slots) | `0ddd540f` | dc-p3 | dist 3397/3397; guardrails 38/38 ×2 (p3-farm-1/-2); shards 487 files, 19 fails, 0 NEW; mojibake delta 0 |

## Merged — dc-p2 (merge `fb19b5fd`)

| # | Module | Strategy | Commit | Package | Gate evidence |
|---|--------|----------|--------|---------|---------------|
| 13 | battle-persistent-pages | B (slot `/*HV_BUILD:persistent-pages*/` + `/*HV_BUILD:persistent-budget*/`; 3 draw rewrites pre-applied in battle.html) | `0953ea97` | dc-p2 | dist 3397/3397; guardrails 38/38 ×2; 0 NEW |
| 3b | owner-refresh-20261018 (battle half) | B (slot `/*HV_BUILD:owner-visual-runtime*/`; ~25 rewrites pre-applied; 2 folded fragments) | `2613edb1` | dc-p2 | dist 3397/3397; 0 NEW (3 tests migrated without weakening) |
| 14 | ios-atlas-budget | A (source 64→144 MiB; module deleted) | `df5d76d7` | dc-p2 | dist 3397/3397; 0 NEW |
| 15 | dinh-loi-mobile-atlas | A+C (cw/ch draw rewrite pre-applied; hashed table behind `/*HV_BUILD:dinh-loi-mobile*/` slot) | `4dc5ea7d` | dc-p2 | build exit 0; dist 3397/3397; guardrails 38/38 ×2 (-p2m4a/b); shards 487 files, 17 fails, 0 NEW (EPERM flake only) |

All 15 modules done (P0 3, P1 6, P2 4 incl. owner-refresh battle half, P3 3).

## Integration gate log (s6/deep-clean)

- P1 merge `09cbf886` (--no-ff, clean, no conflicts): build 169 s exit 0; dist 3397/3397
  sha256-identical (0 diff, 0 only-in); guardrails run a 37/38 (known golden.structure flake
  battle.phase text), run b 38/38 → 0 NEW; shards 122+122+122+121=487 files, 19 fails =
  18 baseline + known loading-lossless EPERM flake, 0 NEW ('binds all fourteen' NOW-PASS as in
  P0/P1); mojibake TOTAL_ABS_DELTA 0. Pushed.
- P3 merge `719d37fd` (--no-ff, clean; ort auto-merged scripts/build-static.mjs — byte-identical
  dist proves chain ordering survived): build 163 s exit 0; dist 3397/3397 sha256-identical
  (0 diff, 0 only-in); guardrails 38/38 ×2 (guardrails-int-p3a/-p3b), 0 NEW; shards 487 files,
  19 fails = 18 baseline + known EPERM flake, 0 NEW; mojibake TOTAL_ABS_DELTA 0. Pushed.
- P2 merge `fb19b5fd` (--no-ff, clean): build 163 s exit 0; dist 3397/3397 sha256-identical
  (0 diff, 0 only-in); guardrails 38/38 ×2 (guardrails-int-p2mergea/b); shards 122+122+122+121=487
  files, 17 fails ⊆ baseline + known loading-lossless EPERM flake, 0 NEW (3 baseline names now pass).

Detailed decisions log: `C:\lt\s6-core-gate\dc-integration-notes.md` (host-local).
