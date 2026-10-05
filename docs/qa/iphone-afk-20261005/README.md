# iPhone / AFK visual QA — REVIEW

Contract: contract.md. Baseline main 0cf636a. Source owners remain separated from dist.

RED: red.tap reproduces five user-facing contracts against upstream owners (local isolated baseline); red-harness.tap records the initial sparse import problem. GREEN: green.tap passes 23 focused cases. green-initial.tap preserves the interim harness failure. Existing formation expectations were revised to the owner-requested portrait spacing/scale; desktop assertions remain. Preparation extracted-function harness loads the new art-ID dependency; fallback assertion now expects full-body poster before an unregistered portrait.

CI performs full build/suite, then scripts/qa-iphone-afk-visual.mjs against final generated battle and an isolated final campaign render owner with canonical assets. AFK fixture fixes squad/clock and does not prove host routes/rewards. Three mobile sizes and desktop report actual alpha bounds, opposing overlap, ATK/VFX paints, approach, asset/runtime errors and decoded budget. Physical Safari/deployment NOT_RUN. GitHub artifact quota is a separate known blocker; later browser gates must not be claimed if skipped.

Final code: `98f404cca6cbe301225aaa1a93ec81b5247b39e0`, [CI run](https://github.com/bktimmy247/luc-than/actions/runs/37339863907). Build PASS; 1650/1650 tests PASS; visual QA 4/4 PASS; existing Battle VFX browser QA PASS. See browser-report.json for actual 12-unit alpha bounds and AFK ATK/VFX/movement/decoded-byte results. Captures retrieved from CI logs were visually inspected: battle start overlay closed; canonical full-body AFK sprites and authored effects visible.

CI overall fails only at battle evidence upload: `Artifact storage quota has been hit`. Host entry/re-entry, authored legacy, direct skill and result gates were skipped, not certified. Physical Safari and deployed production remain NOT_RUN. Final follow-up only records evidence.
