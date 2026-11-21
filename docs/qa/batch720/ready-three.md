# Existing-clips integration — 2026-11-21

Owner deferred new video generation; integrate existing clips only.

Heroes: chu-tuoc-hoa-than, thiet-hac-dao-nhan, hoa-nghiet-nu.

- Pipeline and portrait landmarks PASS per ledger; Hoa Nghiet regenerated idle replaces wrong-reference idle.
- build-ready-heroes.log: BUILD_EXIT=0.
- npm test: 2684 pass / 2 fail, baseline 2078 / 89; comparison 0 new failures, 87 fixed. npm test exit 1, comparison exit 0. Do not call suite entirely green.
- Battle QA after tests finished: each of six heroes drawn 563 times; no captured JS errors. Screenshot battle-720-ready-three.png shows all three new heroes with the correct identities.
- First concurrent QA attempt was invalid (0 draws while tests rebuilt dist); excluded. Only the subsequent successful run is evidence.
- No Flow requests made during this slice. No new public merge performed in this slice yet.
- Existing roi-go and thiet-hac clip folders require separate identity reconciliation, not automatic new hero registration.
