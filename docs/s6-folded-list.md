# S6 folded-list - original 179-script chain

Base chain: `scripts/build-static.mjs` at `f95f0272` (origin/main when the 179 inventory was generated) - 179 unique `import('./...mjs')` patch scripts.
A row = a script from that 179 list that has LEFT the build chain at `4016e492` (s6/core-chain), i.e. no longer executed as a build-time patch.

- Rows: **179** => official **179/179**.
- import removed: 156
- hybrid fragment (still imported only for a builder callable, patch folded): 2
- moved to build module (git mv to scripts/build/, same chain position): 17
- stub tombstoned (WAITING_ASSET no-op, files kept, no longer imported): 4
- Re-added as fragment: none of the 179. (`login-gate-v1.mjs` is NOT one of the 179: origin/main never imported it directly; P2 removed its lane owner `lanes/tkt-0074-auth.mjs` and added `await import('./login-gate-v1.mjs')` as a new direct import, so it has no row and does not change the count.)

Checkpoints: origin/main = 61 (60 import removals + splus-runtime hybrid); b5f97dac = 90 (88 + splus + skill-kit); cd6ac815 = 105 (+15 P2); 2a87dd8c = 115 (+10 P1); 4cf0ad91 = 119 (+4 P3); 25437180 = 132 (+13 P1b); 64d34f47 = 142 (+10 K1a); 05223e2a = 144 (+2 P4); e49484e3 = 147 (+3 K1b); 3a552658 = 148 (+1 K1c); 49444d74 = 149 (+1 core-screen-polish); ab4e9700 = 150 (+1 K1d custom-alpha); 16910671 = 155 (+5 generators moved to scripts/build/); 9fa592e3 = 161 (+6 roster heroes); f925159d = 168 (+7 generators batch 2); 4016e492 = 177 (+5 moved + 4 stubs); 892a06ba = 177 (gate re-pin of the same tail); 98393759 = 179 (+2 import removals: authored-hero-install, hero-rarity-stars).

| # | script | folded by | date | type |
|---|---|---|---|---|
| 3 | `combat-core-module-v1.mjs` | 4d718877 refactor(S6c): bỏ 3 script theo thứ tự build (#500) | 2026-12-07 | import removed |
| 4 | `luc-anh-runtime-patch.mjs` | 4d718877 refactor(S6c): bỏ 3 script theo thứ tự build (#500) | 2026-12-07 | import removed |
| 5 | `lanes/tkt-0088-skip.mjs` | 4d718877 refactor(S6c): bỏ 3 script theo thứ tự build (#500) | 2026-12-07 | import removed |
| 6 | `runtime-safety-hotfix.mjs` | 8a9cc10f refactor(S6d): bỏ tiếp 4 script theo thứ tự build (#501) | 2026-12-07 | import removed |
| 7 | `bgm-runtime-patch.mjs` | 8a9cc10f refactor(S6d): bỏ tiếp 4 script theo thứ tự build (#501) | 2026-12-07 | import removed |
| 8 | `ios-audio-unlock-patch.mjs` | 8a9cc10f refactor(S6d): bỏ tiếp 4 script theo thứ tự build (#501) | 2026-12-07 | import removed |
| 9 | `result-audio-runtime-v1.mjs` | 8a9cc10f refactor(S6d): bỏ tiếp 4 script theo thứ tự build (#501) | 2026-12-07 | import removed |
| 10 | `luc-anh-retina-sharpness-patch.mjs` | e0be981d refactor(S6e): bo tiep 3 script theo thu tu build (#502) | 2026-12-07 | import removed |
| 11 | `runtime-qa-polish-v2.mjs` | a839edaa refactor(S6f): moc cho trang tran + bo tiep 4 script (#503) | 2026-12-07 | import removed |
| 12 | `runtime-qa-polish-v4.mjs` | a839edaa refactor(S6f): moc cho trang tran + bo tiep 4 script (#503) | 2026-12-07 | import removed |
| 13 | `runtime-qa-polish-v5.mjs` | a839edaa refactor(S6f): moc cho trang tran + bo tiep 4 script (#503) | 2026-12-07 | import removed |
| 14 | `luc-anh-spatial-pipeline-v1.mjs` | beae7f97 refactor(S6g): bo tiep 5 script theo thu tu build (#504) | 2026-12-07 | import removed |
| 15 | `luc-anh-idle-1080-v1.mjs` | e0be981d refactor(S6e): bo tiep 3 script theo thu tu build (#502) | 2026-12-07 | import removed |
| 16 | `skill-atlas-runtime-v1.mjs` | 93e2b5bb fold(S6-p4): skill-atlas-runtime-v1 source fold + campaign-resource-li | 2026-12-09 | import removed |
| 17 | `skill-atlas-registry-v1.mjs` | beae7f97 refactor(S6g): bo tiep 5 script theo thu tu build (#504) | 2026-12-07 | import removed |
| 18 | `luc-anh-local-speed-v1.mjs` | beae7f97 refactor(S6g): bo tiep 5 script theo thu tu build (#504) | 2026-12-07 | import removed |
| 19 | `battle-visual-polish-v1.mjs` | beae7f97 refactor(S6g): bo tiep 5 script theo thu tu build (#504) | 2026-12-07 | import removed |
| 20 | `battle-backgrounds-20-v1.mjs` | beae7f97 refactor(S6g): bo tiep 5 script theo thu tu build (#504) | 2026-12-07 | import removed |
| 21 | `combat-domain-3q-adapter-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 22 | `quest-system-3q-v1.mjs` | e5300d0a refactor(S6-deeper): fold quest-system-3q-v1 HTML edits into source in | 2026-12-08 | import removed |
| 23 | `runtime-result-actions-v5.mjs` | 2a5df7e7 refactor(S6h): bo tiep 2 script theo thu tu build (#505) | 2026-12-07 | import removed |
| 24 | `m0-p0-runtime-repair-v1.mjs` | d2260b6b fold(S6-core-chain): m0-p0-runtime-repair-v1 via source literals + bod | 2026-12-08 | import removed |
| 25 | `summon-pool-guard-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 26 | `meta-rng-seed-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 27 | `meta-rng-seed-v2.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 28 | `hero-roster-phase-a-v4.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 29 | `hero-detail-tabs.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 30 | `star-success-fx.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 31 | `runtime-mobile-render-sfx-v1.mjs` | df0c93c4 fold(S6-core-chain): runtime-mobile-render-sfx-v1 source fold + test m | 2026-12-08 | import removed |
| 32 | `dinh-loi-retina-portrait-v1.mjs` | 366d2bb2 fold(S6-core-chain): dinh-loi-retina-portrait-v1 source fold (136/179) | 2026-12-08 | import removed |
| 33 | `skill-kit-runtime-v1.mjs` | 0fab1264 refactor(S6-deeper): fold skill-kit-runtime-v1 source-anchor edits (64; moved to build/ by c967a01e | 2026-12-08 | moved-to-build-module (hybrid callable) |
| 34 | `save-contract-v1.mjs` | cae8d61e refactor(S6-deeper): fold save-contract-v1 into source index.html (66/ | 2026-12-08 | import removed |
| 35 | `transaction-contract-v1.mjs` | 7b5df38e fold(S6-core-chain): transaction-contract-v1 + command-audit contract  | 2026-12-08 | import removed |
| 36 | `afk-chest-runtime-v1.mjs` | 26e42806 fold(S6-deeper-9): afk-chest-runtime-v1 via fragment+installFoldedFrag | 2026-12-08 | import removed |
| 38 | `settlement-navigation-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 39 | `return-context-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 40 | `opening-loop-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 41 | `qa-full-access-v1.mjs` | 40b1fee0 refactor(S6-deeper): fold qa-full-access-v1 into source (62/179) | 2026-12-08 | import removed |
| 42 | `hub-dock-tray-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 43 | `hub-responsive-visibility-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 44 | `hub-icon-alpha-hotfix-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 45 | `battle-responsive-luc-anh-audio-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 46 | `battle-audio-lifecycle-v1.mjs` | e0be981d refactor(S6e): bo tiep 3 script theo thu tu build (#502) | 2026-12-07 | import removed |
| 47 | `battle-phase1-trace-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 48 | `splus-runtime-v1.mjs` | c16ed170 refactor(S6): fold splus-runtime-v1 (hybrid + fixture migration, 54/17; moved to build/ by c967a01e | 2026-12-08 | moved-to-build-module (hybrid callable) |
| 49 | `campaign-reference-flow-v1.mjs` | 657e8f91 refactor(S6-deeper): fold campaign-reference-flow-v1, upstream show()  | 2026-12-08 | import removed |
| 51 | `account-gear-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 52 | `tower-runtime-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 53 | `expedition-runtime-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 54 | `shop-runtime-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 56 | `arena-runtime-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 57 | `hunt-runtime-v1.mjs` | 979af61e fold(S6-core-chain): hunt-runtime-v1 embedder fold + test migration (1 | 2026-12-08 | import removed |
| 58 | `festival-runtime-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 59 | `daily-runtime-v1.mjs` | 1353ad41 fold(S6-core-chain): daily-runtime-v1 embedder lane via fragments (124 | 2026-12-08 | import removed |
| 60 | `forge-hall-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 61 | `preview-journey-unlock-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 62 | `lanes/tkt-0037-bag.mjs` | 78616fe4 fold(S6-P1): bag-hall-v1.mjs raw head+body fragments at lane tkt-0037- | 2026-12-09 | import removed |
| 63 | `lanes/tkt-0038-mail.mjs` | 7b17aa20 fold(S6-P1): mail-hall-v1.mjs raw head+body fragments at lane tkt-0038 | 2026-12-09 | import removed |
| 64 | `lanes/tkt-0039-jobs.mjs` | b631f7d5 fold(S6-P1): jobs-hall-v1.mjs raw head+body fragments at lane tkt-0039 | 2026-12-09 | import removed |
| 65 | `lanes/tkt-0040-guild.mjs` | 2537f3ba fold(S6-P1): guild-hall-v1.mjs raw head+body fragments at lane tkt-004 | 2026-12-09 | import removed |
| 66 | `lanes/tkt-0041-friends.mjs` | d1534307 fold(S6-P1): friends-hall-v1.mjs raw head+body fragments at lane tkt-0 | 2026-12-09 | import removed |
| 67 | `lanes/tkt-0042-chat.mjs` | 374a84c7 fold(S6-P1): chat-hall-v1.mjs raw head+body fragments at lane tkt-0042 | 2026-12-09 | import removed |
| 68 | `social-broadcast-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 69 | `summon-reveal-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 70 | `qa-grant-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 71 | `lanes/tkt-0043-clan.mjs` | 29b15684 fold(S6-P1): clan-hall-v1.mjs raw head+body fragments at lane tkt-0043 | 2026-12-09 | import removed |
| 72 | `lanes/tkt-0044-vault.mjs` | f31e536d fold(S6-P1): vault-hall-v1.mjs raw head+body fragments at lane tkt-004 | 2026-12-09 | import removed |
| 73 | `lanes/tkt-0046-tower.mjs` | e5ca39fb fold(S6-P1): tower-3d-v1.mjs raw head+body fragments at lane tkt-0046- | 2026-12-09 | import removed |
| 74 | `lanes/tkt-0047-expedition.mjs` | 488c7411 fold(S6-P1): expedition-3d-v1.mjs raw head+body fragments at lane tkt- | 2026-12-09 | import removed |
| 75 | `lanes/tkt-0048-shop.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 76 | `lanes/tkt-0049-summon.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 77 | `lanes/tkt-0050-arena.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 78 | `lanes/tkt-0051-hunt.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 79 | `lanes/tkt-0052-festival.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 80 | `lanes/tkt-0053-hero-detail.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 81 | `lanes/tkt-0054-daily.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 82 | `lanes/tkt-0055-campaign.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 83 | `lanes/tkt-0056-journey.mjs` | 6e65366f fold(S6-P1): shop/summon/arena/hunt/festival/hero-detail/daily/campaig | 2026-12-09 | import removed |
| 84 | `lanes/tkt-0057-end.mjs` | 9c180a4b fold(S6-P1): end/story/net/team 3d appenders - P1 complete (113/179 TR | 2026-12-09 | import removed |
| 85 | `lanes/tkt-0058-story.mjs` | 9c180a4b fold(S6-P1): end/story/net/team 3d appenders - P1 complete (113/179 TR | 2026-12-09 | import removed |
| 86 | `lanes/tkt-0059-net.mjs` | 9c180a4b fold(S6-P1): end/story/net/team 3d appenders - P1 complete (113/179 TR | 2026-12-09 | import removed |
| 87 | `lanes/tkt-0060-team.mjs` | 9c180a4b fold(S6-P1): end/story/net/team 3d appenders - P1 complete (113/179 TR | 2026-12-09 | import removed |
| 88 | `lanes/tkt-0061-skill-seals-a.mjs` | ed2d923c fold(S6-p2): skill-seals-a-v1 (TKT-0061) head+body fragment at chain p | 2026-12-09 | import removed |
| 89 | `lanes/tkt-0062-skill-seals-b.mjs` | e9b2505b fold(S6-p2): skill-seals-b-v1 (TKT-0062) head+body fragment at chain p | 2026-12-09 | import removed |
| 90 | `lanes/tkt-0063-skill-seals-c.mjs` | abaa304a fold(S6-p2): skill-seals-c-v1 (TKT-0063) head+body fragment at chain p | 2026-12-09 | import removed |
| 91 | `overlay-safari-hotfix-v1.mjs` | 79db57c3 fold(S6-p2): overlay-safari-hotfix-v1 head+body fragment + viewport-fi | 2026-12-09 | import removed |
| 92 | `lanes/tkt-0065-tower-battle.mjs` | b9672011 fold(S6-p2): tower-battle-v1 (TKT-0065) body fragment at chain positio | 2026-12-09 | import removed |
| 93 | `lanes/tkt-0066-hub-back.mjs` | c4744e11 fold(S6-p2): hub-back-v1 (TKT-0066) head+body fragment at chain positi | 2026-12-09 | import removed |
| 94 | `lanes/tkt-0067-train.mjs` | 9e4f3ec7 fold(S6-p2): train-3d-v1 (TKT-0067) head+body fragment at chain positi | 2026-12-09 | import removed |
| 95 | `lanes/tkt-0068-skill-seals-d.mjs` | 50e93fd6 fold(S6-p2): skill-seals-d-v1 (TKT-0068) head+body fragment at chain p | 2026-12-09 | import removed |
| 96 | `lanes/tkt-0069-challenge.mjs` | 5f45f810 fold(S6-p2): challenge-3d-v1 (TKT-0069) head+body fragment at chain po | 2026-12-09 | import removed |
| 101 | `lanes/tkt-0074-auth.mjs` | 0cc5610c fold(S6-p2): net-auth-v1 (TKT-0074) head+body fragment; login-gate-v1  | 2026-12-09 | import removed |
| 102 | `login-gate-modal-topmost-v1.mjs` | 9fcdac7b fold(S6-p2): login-gate-modal-topmost-v1 head style fragment + guarded | 2026-12-09 | import removed |
| 103 | `lanes/tkt-0083-profile.mjs` | 35aff1c6 fold(S6-p2): profile-v1 (TKT-0083) head+body fragment at chain positio | 2026-12-09 | import removed |
| 104 | `lanes/tkt-0108-lore.mjs` | 71cb9767 fold(S6-core-chain): lore lane tkt-0108/lore-an-ba-dao-v1 via fragment | 2026-12-08 | import removed |
| 105 | `campaign-map-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 106 | `lanes/tkt-0109-bbr.mjs` | 5cd7751e fold(S6-p2): bach-bao-ruong-v1 (TKT-0109) head+body fragment at chain  | 2026-12-09 | import removed |
| 107 | `lanes/tkt-0111-econ.mjs` | e986a282 fold(S6-p2): economy-balance-v1 (TKT-0111) body fragment at chain posi | 2026-12-09 | import removed |
| 108 | `player-progress-v1.mjs` | 9b2db301 fold(S6-core-chain): player-progress-v1 hybrid - source + afk/lore fra | 2026-12-08 | import removed |
| 109 | `linh-dong-memory-v1.mjs` | a7771053 fold(S6-core-chain): linh-dong-memory-v1 source fold (130/179) | 2026-12-08 | import removed |
| 110 | `linh-dong-timing-main-v1.mjs` | 34ff7d35 fold(S6-core-chain): linh-dong-timing-main-v1 source fold + test migra | 2026-12-08 | import removed |
| 111 | `bach-dien-canvas-runtime-v1.mjs` | 1d569e5a fold(S6-core-chain): bach-dien-canvas-runtime-v1 source fold + test mi | 2026-12-08 | import removed |
| 112 | `bach-dien-runtime-v6.mjs` | 333203d7 fold(S6-core-chain): retire bach-dien-runtime-v6 no-op guard (134/179) | 2026-12-08 | import removed |
| 113 | `battle-enter-audio-v1.mjs` | e9d3d790 S6-P3: fold battle entry cluster (50->51->76) + result-character-motio | 2026-12-09 | import removed |
| 114 | `ios-battle-direct-enter-v1.mjs` | e9d3d790 S6-P3: fold battle entry cluster (50->51->76) + result-character-motio | 2026-12-09 | import removed |
| 115 | `battle-skill-movement-v1.mjs` | 6d20583d fold(S6-core-chain): battle-skill-movement-v1 source fold (139/179) —  | 2026-12-08 | import removed |
| 116 | `battle-asset-readiness-v1.mjs` | 7bbaa095 fold(S6-core-chain): battle-asset-readiness-v1 source fold + test migr | 2026-12-08 | import removed |
| 117 | `result-character-motion-v1.mjs` | e9d3d790 S6-P3: fold battle entry cluster (50->51->76) + result-character-motio | 2026-12-09 | import removed |
| 118 | `result-screen-contract-v1.mjs` | 14d8cf16 fold(S6-core-chain): result-screen-contract-v1 (trio 1/3) hybrid (127/ | 2026-12-08 | import removed |
| 119 | `battle-mobile-pressure-v1.mjs` | 7d856f3d fold(S6-core-chain): battle-mobile-pressure-v1 source fold + test migr | 2026-12-08 | import removed |
| 122 | `campaign-resource-lifecycle-v1.mjs` | 93e2b5bb fold(S6-p4): skill-atlas-runtime-v1 source fold + campaign-resource-li | 2026-12-09 | import removed |
| 123 | `battle-entry-fail-open-v1.mjs` | 2a5df7e7 refactor(S6h): bo tiep 2 script theo thu tu build (#505) | 2026-12-07 | import removed |
| 124 | `combat-reference-presentation-v1.mjs` | 4dbf53f4 fold(S6-K1): combat-reference-presentation + combat-authored-audio-syn | 2026-12-09 | import removed |
| 125 | `battle-formation-scale-v1.mjs` | 190f752b fold(S6-core-chain): battle-formation-scale-v1 source fold (87/179 TRU | 2026-12-09 | import removed |
| 126 | `thay-mo-authored-production-v1.mjs` | 77926b4b fold(S6-core-chain): BATCH thay-mo + authored-vfx-clock + legacy-autho | 2026-12-09 | import removed |
| 127 | `authored-vfx-clock-v1.mjs` | 77926b4b fold(S6-core-chain): BATCH thay-mo + authored-vfx-clock + legacy-autho | 2026-12-09 | import removed |
| 128 | `legacy-authored-readiness-v1.mjs` | 77926b4b fold(S6-core-chain): BATCH thay-mo + authored-vfx-clock + legacy-autho | 2026-12-09 | import removed |
| 129 | `combat-authored-qa-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 130 | `combat-authored-audio-sync-v1.mjs` | 4dbf53f4 fold(S6-K1): combat-reference-presentation + combat-authored-audio-syn | 2026-12-09 | import removed |
| 131 | `battle-character-visibility-v1.mjs` | 4dbf53f4 fold(S6-K1): combat-reference-presentation + combat-authored-audio-syn | 2026-12-09 | import removed |
| 132 | `auto-skill-cadence-v1.mjs` | 658a4a0d fold(S6-K1): auto-skill-cadence + battle-formation-targeting + battle- | 2026-12-09 | import removed |
| 133 | `battle-formation-targeting-v1.mjs` | 658a4a0d fold(S6-K1): auto-skill-cadence + battle-formation-targeting + battle- | 2026-12-09 | import removed |
| 135 | `battle-ai-progress-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 136 | `battle-turn-pacing-v1.mjs` | 658a4a0d fold(S6-K1): auto-skill-cadence + battle-formation-targeting + battle- | 2026-12-09 | import removed |
| 137 | `battle-defeat-exit-v1.mjs` | 6f52f560 fold(S6-K1): battle-defeat-exit + compact-damage-floaters into source  | 2026-12-09 | import removed |
| 138 | `hv-qa-ulti-final-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 140 | `roster-enemies-size-v1.mjs` | b9c04154 fold(S6-core-chain): roster-enemies-size-v1 source fold + test migrati | 2026-12-08 | import removed |
| 141 | `battle-living-targets-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 142 | `battle-settlement-consistency-v1.mjs` | 26a51bbe fold(S6-core-chain): battle-settlement-consistency-v1 (trio 2/3) sourc | 2026-12-08 | import removed |
| 143 | `campaign-chapter-settlement-v1.mjs` | 5137c786 fold(S6-core-chain): campaign-chapter-settlement-v1 (trio 3/3) source  | 2026-12-08 | import removed |
| 144 | `legacy-skill-map-v1.mjs` | c8c997ff fold(S6-p2): legacy-skill-map-v1 mapSkill bridge pre-applied to source | 2026-12-09 | import removed |
| 145 | `mixed-combat-healing-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 146 | `mixed-status-tick-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 147 | `mixed-stat-modifiers-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 148 | `legacy-hit-detail-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 149 | `mixed-damage-settlement-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 150 | `compact-damage-floaters-v1.mjs` | 6f52f560 fold(S6-K1): battle-defeat-exit + compact-damage-floaters into source  | 2026-12-09 | import removed |
| 151 | `battle-vfx-direction-v1.mjs` | ccd48950 fold(S6-K1): battle-vfx-direction + versioned-basic-dispatch into sour | 2026-12-09 | import removed |
| 152 | `versioned-basic-dispatch-v1.mjs` | ccd48950 fold(S6-K1): battle-vfx-direction + versioned-basic-dispatch into sour | 2026-12-09 | import removed |
| 153 | `battle-instant-skip-v1.mjs` | e0a20ab2 fold(S6-K1): battle-instant-skip into source (101/179 TRUE) | 2026-12-09 | import removed |
| 158 | `authored-battle-speed-v1.mjs` | 2ece40f0 fold(S6-K1): authored-battle-speed + hit-feedback + action-damage-tota | 2026-12-09 | import removed |
| 159 | `legacy-fixed-vfx-v1.mjs` | 425d6fc8 fold(S6-K1): legacy-fixed-vfx into source; KEEP reasons for asset-gene | 2026-12-09 | import removed |
| 160 | `seamless-battle-entry-v1.mjs` | e9d3d790 S6-P3: fold battle entry cluster (50->51->76) + result-character-motio | 2026-12-09 | import removed |
| 161 | `core-screen-polish-v1.mjs` | 49444d74 fold(S6-core): core-screen-polish-v1 - brand pre-applied + 3 CSS as he | 2026-12-09 | import removed |
| 168 | `battle-hit-feedback-v1.mjs` | 2ece40f0 fold(S6-K1): authored-battle-speed + hit-feedback + action-damage-tota | 2026-12-09 | import removed |
| 175 | `tower-concept-v1.mjs` | 659645d3 refactor(S6a): bỏ 2–3 script chèn code đầu tiên, bản build giống hệt ( | 2026-12-07 | import removed |
| 176 | `arena-concept-v1.mjs` | 659645d3 refactor(S6a): bỏ 2–3 script chèn code đầu tiên, bản build giống hệt ( | 2026-12-07 | import removed |
| 177 | `expedition-concept-v1.mjs` | 659645d3 refactor(S6a): bỏ 2–3 script chèn code đầu tiên, bản build giống hệt ( | 2026-12-07 | import removed |
| 178 | `forge-skin-a-v1.mjs` | 26c4deaf refactor(S6): gấp các script móc xích còn lại vào source (#511) | 2026-12-08 | import removed |
| 179 | `custom-alpha-runtime.mjs` | 879abe2d fold(S6-K1): custom-alpha-runtime into source (legacy-fixed-vfx coupli | 2026-12-09 | import removed |
| 121 | `campaign-preparation-idle-v1.mjs` | f1efa5fc S6-generators: move 5 build-time generators out of the patch chain | 2026-12-09 | moved-to-build-module |
| 134 | `battle-persistent-pages-v1.mjs` | f1efa5fc S6-generators: move 5 build-time generators out of the patch chain | 2026-12-09 | moved-to-build-module |
| 163 | `summon-showcase-assets-v1.mjs` | f1efa5fc S6-generators: move 5 build-time generators out of the patch chain | 2026-12-09 | moved-to-build-module |
| 167 | `hero-doctor.mjs` | f1efa5fc S6-generators: move 5 build-time generators out of the patch chain | 2026-12-09 | moved-to-build-module |
| 169 | `ios-atlas-budget-v1.mjs` | f1efa5fc S6-generators: move 5 build-time generators out of the patch chain | 2026-12-09 | moved-to-build-module |
| 154 | `ky-van-runtime-v1.mjs` | d6732a23 S6-roster: roster hero folded into source fragments | 2026-12-09 | import removed |
| 155 | `tieu-phong-runtime-v1.mjs` | d6732a23 S6-roster: roster hero folded into source fragments | 2026-12-09 | import removed |
| 156 | `tich-dao-runtime-v1.mjs` | d6732a23 S6-roster: roster hero folded into source fragments | 2026-12-09 | import removed |
| 157 | `hong-thuong-runtime-v1.mjs` | d6732a23 S6-roster: roster hero folded into source fragments | 2026-12-09 | import removed |
| 164 | `co-nuong-main-integration.mjs` | d6732a23 S6-roster: roster hero folded into source fragments | 2026-12-09 | import removed |
| 165 | `be-an-integration.mjs` | d6732a23 S6-roster: roster hero folded into source fragments | 2026-12-09 | import removed |
| 2 | `ong-pho-original-png-recovery.mjs` | a0635d31 S6-generators batch 2: moved to scripts/build/ at same chain position | 2026-12-09 | moved-to-build-module |
| 37 | `forge-item-assets-v1.mjs` | a0635d31 S6-generators batch 2: moved to scripts/build/ at same chain position | 2026-12-09 | moved-to-build-module |
| 120 | `campaign-mobile-atlas-v1.mjs` | a0635d31 S6-generators batch 2: moved to scripts/build/ at same chain position | 2026-12-09 | moved-to-build-module |
| 139 | `battle-enemy-cell-cleanup-v1.mjs` | a0635d31 S6-generators batch 2: moved to scripts/build/ at same chain position | 2026-12-09 | moved-to-build-module |
| 162 | `loading-lossless-v1.mjs` | a0635d31 S6-generators batch 2: moved to scripts/build/ at same chain position | 2026-12-09 | moved-to-build-module |
| 170 | `campaign-farm-attack-specs-v1.mjs` | a0635d31 S6-generators batch 2: moved to scripts/build/ at same chain position | 2026-12-09 | moved-to-build-module |
| 171 | `dinh-loi-mobile-atlas-v1.mjs` | a0635d31 S6-generators batch 2: moved to scripts/build/ at same chain position | 2026-12-09 | moved-to-build-module |
| 1 | `owner-refresh-20261018.mjs` | c967a01e S6-generators batch 3: moved to scripts/build/, same chain position | 2026-12-09 | moved-to-build-module |
| 50 | `campaign-fixed-slots-v1.mjs` | c967a01e S6-generators batch 3: moved to scripts/build/ in chain position, file kept | 2026-12-09 | moved-to-build-module |
| 55 | `summon-runtime-v1.mjs` | c967a01e S6-generators batch 3: moved to scripts/build/ in chain position, file kept | 2026-12-09 | moved-to-build-module |
| 97 | `lanes/tkt-0070-campaign-foes-a.mjs` | c967a01e S6-generators batch 3: WAITING_ASSET no-op stub tombstoned in chain position, file kept | 2026-12-09 | stub-tombstoned |
| 98 | `lanes/tkt-0071-campaign-foes-b.mjs` | c967a01e S6-generators batch 3: WAITING_ASSET no-op stub tombstoned in chain position, file kept | 2026-12-09 | stub-tombstoned |
| 99 | `lanes/tkt-0072-campaign-foes-c.mjs` | c967a01e S6-generators batch 3: WAITING_ASSET no-op stub tombstoned in chain position, file kept | 2026-12-09 | stub-tombstoned |
| 100 | `lanes/tkt-0073-npc-busts.mjs` | c967a01e S6-generators batch 3: WAITING_ASSET no-op stub tombstoned in chain position, file kept | 2026-12-09 | stub-tombstoned |
| 173 | `hub-main-city-art-v1.mjs` | c967a01e S6-generators batch 3: moved to scripts/build/ in chain position, file kept | 2026-12-09 | moved-to-build-module |
| 174 | `detail-idle-target-v1.mjs` | c967a01e S6-generators batch 3: moved to scripts/build/ in chain position, file kept | 2026-12-09 | moved-to-build-module |
| 166 | `authored-hero-install.mjs` | 3d515b0d fold(S6-k2-reg): authored-hero-install into source (169/179) | 2026-12-09 | import removed |
| 172 | `hero-rarity-stars-v1.mjs` | dd13d5f6 fold(S6-k2-reg): hero-rarity-stars-v1 into source (170/179) | 2026-12-09 | import removed |
