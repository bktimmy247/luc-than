# S6a: inventory of build-time patch scripts

Generated from `scripts/build-static.mjs` at `origin/main` f95f0272 (branch `refactor/s6a-fold-patches`).
A patch script = a `scripts/*.mjs` module the build imports to rewrite `dist/index.html` / `dist/battle.html`.
Helpers, asset builders and lane-only stubs outside the build chain are excluded from the counts.

- Patch scripts imported by the build: **179** of 277 `scripts/**/*.mjs` files.
- Difficulty: **easy 59**, **medium 77**, **hard 43**.
- Scripts referenced by `tests/` (by file name): **132**.
- Scripts exported callables only called later in the chain: **59**.

`inject` = shape of the rewrite; `~bytes` = characters inside string literals of the script (a cheap upper-bound proxy; exact per-script dist deltas need an instrumented build, planned for S6b).
`idem` = the script removes/guards its previous output (`replace(/<style id=....../,''`, marker `includes()`), so running it twice is safe. `refs` = tests referencing the script file name.

| # | script | target | inject | ~bytes | anchors (first) | idem | refs | difficulty |
|---|---|---|---|---|---|---|---|---|
| 1 | `owner-refresh-20261018.mjs` | index/battle | CSS+JS (head/body) | 6678 | action==="skill"<br>      const protectedAlly=<br>const idleBob = REDUCED_MOTION \|\| | yes | yes | hard |
| 2 | `ong-pho-original-png-recovery.mjs` | - | HTML patch | 620 | - | no | yes | medium |
| 3 | `combat-core-module-v1.mjs` | battle | HTML patch | 729 | - | no | - | easy |
| 4 | `luc-anh-runtime-patch.mjs` | index/battle | HTML patch | 12315 | - | no | yes | hard |
| 5 | `lanes/tkt-0088-skip.mjs` | - | HTML patch | 29 | - | no | yes | easy |
| 6 | `runtime-safety-hotfix.mjs` | battle | HTML patch | 457 | - | no | - | medium |
| 7 | `bgm-runtime-patch.mjs` | index | HTML patch | 3226 | window.__MG_BGM={player:bgmPlayer,tracks:BGM_TRACKS,play:pla | no | yes | medium |
| 8 | `ios-audio-unlock-patch.mjs` | index/battle | HTML patch | 11391 | - | no | yes | hard |
| 9 | `result-audio-runtime-v1.mjs` | index/battle | JS/body | 2743 | </body> | no | yes | medium |
| 10 | `luc-anh-retina-sharpness-patch.mjs` | battle | HTML patch | 2147 | - | no | - | easy |
| 11 | `runtime-qa-polish-v2.mjs` | index/battle | CSS+JS (head/body) | 11543 | </body><br></head><br></body> | no | yes | hard |
| 12 | `runtime-qa-polish-v4.mjs` | index/battle | CSS+JS (head/body) | 6064 | </body><br></head> | no | - | hard |
| 13 | `runtime-qa-polish-v5.mjs` | battle | HTML patch | 2600 | - | no | yes | medium |
| 14 | `luc-anh-spatial-pipeline-v1.mjs` | battle | HTML patch | 3712 | function lucAnhAnchor(unit,key){ | no | - | medium |
| 15 | `luc-anh-idle-1080-v1.mjs` | index/battle | HTML patch | 1070 | - | no | - | medium |
| 16 | `skill-atlas-runtime-v1.mjs` | battle | HTML patch | 2374 | castAnchor:{x:72,y:-104},<br>hitAnchor:{x:0,y:-80},<br>basic:{castDelay:900,projectileTravel:760,impactVfxDuration: | no | - | hard |
| 17 | `skill-atlas-registry-v1.mjs` | battle | JS/body | 1313 | </body> | no | - | medium |
| 18 | `luc-anh-local-speed-v1.mjs` | battle | HTML patch | 2410 | - | no | - | hard |
| 19 | `battle-visual-polish-v1.mjs` | battle | CSS/head | 5146 | </head> | no | yes | medium |
| 20 | `battle-backgrounds-20-v1.mjs` | battle | CSS/head | 3511 | </head> | no | - | medium |
| 21 | `combat-domain-3q-adapter-v1.mjs` | index/battle | JS/body | 32206 | </body><br></body><br>  function __hvApplyDamage3qAdapter(actor, target, multiplie | no | yes | hard |
| 22 | `quest-system-3q-v1.mjs` | index | CSS/head | 12431 | </head> | yes | - | medium |
| 23 | `runtime-result-actions-v5.mjs` | battle | HTML patch | 3350 | if(a==='next'){<br>if(a==='back'){<br>if(embeddedByUrl){state.resultPublished=false;publishBattleR | no | - | hard |
| 24 | `m0-p0-runtime-repair-v1.mjs` | index/battle | JS/body | 14242 | - | no | yes | hard |
| 25 | `summon-pool-guard-v1.mjs` | index | JS/body | 1839 | - | no | - | easy |
| 26 | `meta-rng-seed-v1.mjs` | index | JS/body | 3669 | </body> | no | yes | medium |
| 27 | `meta-rng-seed-v2.mjs` | index | JS/body | 3201 | </body> | no | yes | medium |
| 28 | `hero-roster-phase-a-v4.mjs` | index | CSS+JS (head/body) | 7940 | import { summarizeRosterCapacity } from './roster-plan.mjs';<br></head> | no | yes | hard |
| 29 | `hero-detail-tabs.mjs` | index | CSS+JS (head/body) | 484 | </head> | yes | yes | medium |
| 30 | `star-success-fx.mjs` | index | JS/body | 288 | - | no | - | easy |
| 31 | `runtime-mobile-render-sfx-v1.mjs` | index/battle | CSS/head | 3673 | </head><br></head> | no | yes | medium |
| 32 | `dinh-loi-retina-portrait-v1.mjs` | battle | HTML patch | 8731 | - | no | - | medium |
| 33 | `skill-kit-runtime-v1.mjs` | index/battle | CSS/head | 3221 | </head> | no | yes | medium |
| 34 | `save-contract-v1.mjs` | index | HTML patch | 3202 | - | no | yes | hard |
| 35 | `transaction-contract-v1.mjs` | index | CSS/head | 9824 | /* Hồn Việt R07: local transaction receipts */<br>if(ch)persist(); | no | yes | hard |
| 36 | `afk-chest-runtime-v1.mjs` | index/battle | CSS+JS (head/body) | 1126 | </head><br></body> | **yes (26e42806)** | yes | hard |
| 37 | `forge-item-assets-v1.mjs` | index | CSS/head | 1427 | </head> | no | yes | easy |
| 38 | `settlement-navigation-v1.mjs` | index/battle | JS/body | 5554 | </body> | **FOLDED S6-coupled-21** | - | - |
| 39 | `return-context-v1.mjs` | index | JS/body | 7760 | </body> | **FOLDED S6-coupled-21** | - | - |
| 40 | `opening-loop-v1.mjs` | index | JS/body | 6897 | </body> | **FOLDED S6-coupled-21** | - | - |
| 41 | `qa-full-access-v1.mjs` | index/battle | JS/body | 11656 | **FOLDED S6-deeper-1** | no | yes | hard |
| 42 | `hub-dock-tray-v1.mjs` | index | CSS/head | 983 | </head> | no | - | easy |
| 43 | `hub-responsive-visibility-v1.mjs` | index | CSS+JS (head/body) | 7963 | </head><br></body> | no | yes | hard |
| 44 | `hub-icon-alpha-hotfix-v1.mjs` | index | CSS/head | 1308 | </head> | no | - | easy |
| 45 | `battle-responsive-luc-anh-audio-v1.mjs` | battle | HTML patch | 1570 | - | no | - | medium |
| 46 | `battle-audio-lifecycle-v1.mjs` | index | HTML patch | 560 | - | no | yes | easy |
| 47 | `battle-phase1-trace-v1.mjs` | battle | CSS/head | 542 | - | no | yes | medium |
| 48 | `splus-runtime-v1.mjs` | battle | CSS/head | 8974 | - | no | yes | hard |
| 49 | `campaign-reference-flow-v1.mjs` | index/battle | HTML patch | 1927 | **FOLDED S6-deeper-2** | no | - | medium |
| 50 | `campaign-fixed-slots-v1.mjs` | index | HTML patch | 485 | - | no | - | easy |
| 51 | `account-gear-v1.mjs` | index | CSS+JS (head/body) | 922 | </head> | no | yes | hard |
| 52 | `tower-runtime-v1.mjs` | index | CSS+JS (head/body) | 367 | </head> | no | yes | easy |
| 53 | `expedition-runtime-v1.mjs` | index | CSS+JS (head/body) | 412 | </head> | no | yes | easy |
| 54 | `shop-runtime-v1.mjs` | index | CSS+JS (head/body) | 328 | </head> | yes | yes | medium |
| 55 | `summon-runtime-v1.mjs` | index | CSS+JS (head/body) | 396 | </head> | yes | yes | medium |
| 56 | `arena-runtime-v1.mjs` | index | CSS+JS (head/body) | 340 | </head> | yes | yes | medium |
| 57 | `hunt-runtime-v1.mjs` | index/battle | CSS+JS (head/body) | 6136 | </head> | yes | yes | hard |
| 58 | `festival-runtime-v1.mjs` | index | CSS+JS (head/body) | 368 | </head> | yes | yes | medium |
| 59 | `daily-runtime-v1.mjs` | index | CSS+JS (head/body) | 833 | function questProgress(<br></head> | yes | yes | hard |
| 60 | `forge-hall-v1.mjs` | index | CSS+JS (head/body) | 298 | </head> | yes | yes | medium |
| 61 | `preview-journey-unlock-v1.mjs` | index | JS/body | 242 | - | yes | yes | easy |
| 62 | `lanes/tkt-0037-bag.mjs` | - | HTML patch | 26 | - | no | yes | easy |
| 63 | `lanes/tkt-0038-mail.mjs` | - | HTML patch | 27 | - | no | yes | easy |
| 64 | `lanes/tkt-0039-jobs.mjs` | - | HTML patch | 27 | - | no | yes | easy |
| 65 | `lanes/tkt-0040-guild.mjs` | - | HTML patch | 28 | - | no | yes | easy |
| 66 | `lanes/tkt-0041-friends.mjs` | - | HTML patch | 30 | - | no | yes | easy |
| 67 | `lanes/tkt-0042-chat.mjs` | - | HTML patch | 27 | - | no | yes | easy |
| 68 | `social-broadcast-v1.mjs` | index | CSS+JS (head/body) | 455 | </head> | no | - | medium |
| 69 | `summon-reveal-v1.mjs` | index | CSS+JS (head/body) | 358 | </head> | yes | - | medium |
| 70 | `qa-grant-v1.mjs` | index | JS/body | 156 | - | yes | - | easy |
| 71 | `lanes/tkt-0043-clan.mjs` | - | HTML patch | 27 | - | no | yes | easy |
| 72 | `lanes/tkt-0044-vault.mjs` | - | HTML patch | 28 | - | no | yes | easy |
| 73 | `lanes/tkt-0046-tower.mjs` | - | HTML patch | 26 | - | no | yes | easy |
| 74 | `lanes/tkt-0047-expedition.mjs` | - | HTML patch | 31 | - | no | yes | easy |
| 75 | `lanes/tkt-0048-shop.mjs` | - | HTML patch | 25 | - | no | yes | easy |
| 76 | `lanes/tkt-0049-summon.mjs` | - | HTML patch | 27 | - | no | yes | easy |
| 77 | `lanes/tkt-0050-arena.mjs` | - | HTML patch | 26 | - | no | yes | easy |
| 78 | `lanes/tkt-0051-hunt.mjs` | - | HTML patch | 25 | - | no | yes | easy |
| 79 | `lanes/tkt-0052-festival.mjs` | - | HTML patch | 29 | - | no | yes | easy |
| 80 | `lanes/tkt-0053-hero-detail.mjs` | - | HTML patch | 34 | - | no | yes | easy |
| 81 | `lanes/tkt-0054-daily.mjs` | - | HTML patch | 26 | - | no | yes | easy |
| 82 | `lanes/tkt-0055-campaign.mjs` | - | HTML patch | 29 | - | no | yes | easy |
| 83 | `lanes/tkt-0056-journey.mjs` | - | HTML patch | 28 | - | no | yes | easy |
| 84 | `lanes/tkt-0057-end.mjs` | - | HTML patch | 24 | - | no | yes | easy |
| 85 | `lanes/tkt-0058-story.mjs` | - | HTML patch | 26 | - | no | yes | easy |
| 86 | `lanes/tkt-0059-net.mjs` | - | HTML patch | 24 | - | no | yes | easy |
| 87 | `lanes/tkt-0060-team.mjs` | - | HTML patch | 25 | - | no | yes | easy |
| 88 | `lanes/tkt-0061-skill-seals-a.mjs` | - | HTML patch | 31 | - | no | yes | easy |
| 89 | `lanes/tkt-0062-skill-seals-b.mjs` | - | HTML patch | 31 | - | no | yes | easy |
| 90 | `lanes/tkt-0063-skill-seals-c.mjs` | - | HTML patch | 31 | - | no | yes | easy |
| 91 | `overlay-safari-hotfix-v1.mjs` | index | CSS+JS (head/body) | 489 | width=device-width,initial-scale=1.0,maximum-scale=1.0,user-<br></head> | yes | yes | medium |
| 92 | `lanes/tkt-0065-tower-battle.mjs` | - | HTML patch | 30 | - | no | yes | easy |
| 93 | `lanes/tkt-0066-hub-back.mjs` | - | HTML patch | 26 | - | no | yes | easy |
| 94 | `lanes/tkt-0067-train.mjs` | - | HTML patch | 26 | - | no | yes | easy |
| 95 | `lanes/tkt-0068-skill-seals-d.mjs` | - | HTML patch | 31 | - | no | yes | easy |
| 96 | `lanes/tkt-0069-challenge.mjs` | - | HTML patch | 30 | - | no | yes | easy |
| 97 | `lanes/tkt-0070-campaign-foes-a.mjs` | - | HTML patch | 33 | - | no | yes | easy |
| 98 | `lanes/tkt-0071-campaign-foes-b.mjs` | - | HTML patch | 33 | - | no | - | easy |
| 99 | `lanes/tkt-0072-campaign-foes-c.mjs` | - | HTML patch | 33 | - | no | yes | easy |
| 100 | `lanes/tkt-0073-npc-busts.mjs` | - | HTML patch | 27 | - | no | yes | easy |
| 101 | `lanes/tkt-0074-auth.mjs` | - | HTML patch | 46 | - | no | yes | easy |
| 102 | `login-gate-modal-topmost-v1.mjs` | index | CSS/head | 946 | </head> | no | yes | easy |
| 103 | `lanes/tkt-0083-profile.mjs` | - | HTML patch | 25 | - | no | yes | easy |
| 104 | `lanes/tkt-0108-lore.mjs` | - | HTML patch | 32 | - | no | yes | easy |
| 105 | `campaign-map-v1.mjs` | index | CSS+JS (head/body) | 290 | </head> | yes | - | medium |
| 106 | `lanes/tkt-0109-bbr.mjs` | - | HTML patch | 32 | - | no | yes | easy |
| 107 | `lanes/tkt-0111-econ.mjs` | - | HTML patch | 33 | - | no | yes | easy |
| 108 | `player-progress-v1.mjs` | index | CSS/head | 6321 | - | no | yes | medium |
| 109 | `linh-dong-memory-v1.mjs` | index/battle | HTML patch | 3321 | - | no | yes | medium |
| 110 | `linh-dong-timing-main-v1.mjs` | index/battle | HTML patch | 27066 | - | no | yes | hard |
| 111 | `bach-dien-canvas-runtime-v1.mjs` | index/battle | HTML patch | 24173 | - | no | yes | hard |
| 112 | `bach-dien-runtime-v6.mjs` | battle | HTML patch | 207 | - | no | - | easy |
| 113 | `battle-enter-audio-v1.mjs` | index/battle | HTML patch | 3156 | - | no | yes | medium |
| 114 | `ios-battle-direct-enter-v1.mjs` | index | JS/body | 6067 | - | no | yes | medium |
| 115 | `battle-skill-movement-v1.mjs` | battle | HTML patch | 3224 | giữ vị trí phóng ảnh đăng<br>moveType:{basic:0,skill1:0,ultimate:0}, | no | yes | medium |
| 116 | `battle-asset-readiness-v1.mjs` | battle | HTML patch | 7480 | - | no | yes | hard |
| 117 | `result-character-motion-v1.mjs` | battle | CSS+JS (head/body) | 17711 | </head><br></body> | no | yes | hard |
| 118 | `result-screen-contract-v1.mjs` | index/battle | CSS/head | 14512 |  sessionStorage.removeItem("hvBattleHostEvent");<br> sessionStorage.removeItem("hvBattleHostLease"); | no | yes | hard |
| 119 | `battle-mobile-pressure-v1.mjs` | battle | HTML patch | 16446 | - | yes | yes | hard |
| 120 | `campaign-mobile-atlas-v1.mjs` | index | HTML patch | 1685 | - | yes | yes | medium |
| 121 | `campaign-preparation-idle-v1.mjs` | index | HTML patch | 4908 | - | no | yes | medium |
| 122 | `campaign-resource-lifecycle-v1.mjs` | index | HTML patch | 1818 | - | no | yes | medium |
| 123 | `battle-entry-fail-open-v1.mjs` | battle | HTML patch | 1761 | - | no | yes | easy |
| 124 | `combat-reference-presentation-v1.mjs` | battle | HTML patch | 1257 | - | no | yes | medium |
| 125 | `battle-formation-scale-v1.mjs` | battle | HTML patch | 8863 | if (unit.team === TEAM_ENEMY) context.scale(-1, 1); | yes | yes | hard |
| 126 | `thay-mo-authored-production-v1.mjs` | battle | HTML patch | 17358 | - | no | yes | hard |
| 127 | `authored-vfx-clock-v1.mjs` | battle | HTML patch | 291 | - | no | - | easy |
| 128 | `legacy-authored-readiness-v1.mjs` | battle | HTML patch | 3161 | - | no | - | medium |
| 129 | `combat-authored-qa-v1.mjs` | battle | HTML patch | 896 | - | no | - | easy |
| 130 | `combat-authored-audio-sync-v1.mjs` | battle | JS/body | 11976 | window.__playLucAnhUltimateVoiceGuaranteed?.();playActionSou<br></body> | no | yes | hard |
| 131 | `battle-character-visibility-v1.mjs` | battle | HTML patch | 1502 | context.restore();return !!drawn; | yes | - | medium |
| 132 | `auto-skill-cadence-v1.mjs` | battle | HTML patch | 1378 | - | no | yes | medium |
| 133 | `battle-formation-targeting-v1.mjs` | battle | HTML patch | 2906 | - | no | - | medium |
| 134 | `battle-persistent-pages-v1.mjs` | battle | HTML patch | 2620 | - | no | yes | medium |
| 135 | `battle-ai-progress-v1.mjs` | battle | HTML patch | 1851 | - | no | - | medium |
| 136 | `battle-turn-pacing-v1.mjs` | battle | HTML patch | 829 | - | yes | yes | medium |
| 137 | `battle-defeat-exit-v1.mjs` | battle | HTML patch | 1864 | - | yes | yes | medium |
| 138 | `hv-qa-ulti-final-v1.mjs` | battle | HTML patch | 975 | - | no | - | medium |
| 139 | `battle-enemy-cell-cleanup-v1.mjs` | index/battle | HTML patch | 1031 | - | no | yes | medium |
| 140 | `roster-enemies-size-v1.mjs` | index/battle | HTML patch | 5865 | gameRosterEnemy(enemy,sceneState.checkpoint.battleId+\ | yes | yes | hard |
| 141 | `battle-living-targets-v1.mjs` | battle | HTML patch | 1808 | - | yes | - | medium |
| 142 | `battle-settlement-consistency-v1.mjs` | index | HTML patch | 4344 | - | yes | - | medium |
| 143 | `campaign-chapter-settlement-v1.mjs` | index | HTML patch | 1148 | - | yes | - | medium |
| 144 | `legacy-skill-map-v1.mjs` | index | HTML patch | 360 | - | yes | yes | medium |
| 145 | `mixed-combat-healing-v1.mjs` | battle | HTML patch | 978 | - | yes | - | medium |
| 146 | `mixed-status-tick-v1.mjs` | battle | HTML patch | 426 | - | yes | - | medium |
| 147 | `mixed-stat-modifiers-v1.mjs` | battle | HTML patch | 991 | - | yes | yes | medium |
| 148 | `legacy-hit-detail-v1.mjs` | battle | HTML patch | 557 | - | yes | yes | medium |
| 149 | `mixed-damage-settlement-v1.mjs` | battle | HTML patch | 15202 | addFloater(actor,`PHẢN ${counter}`,"#f8df90");<br>  function rewardTacticalOpportunity( | yes | yes | hard |
| 150 | `compact-damage-floaters-v1.mjs` | battle | HTML patch | 806 | - | yes | yes | medium |
| 151 | `battle-vfx-direction-v1.mjs` | battle | HTML patch | 528 | const fromX=actor.x+58, fromY=actor.y-83, toX=target.x-10, t<br>function drawDinhLoiFx( | yes | yes | medium |
| 152 | `versioned-basic-dispatch-v1.mjs` | battle | HTML patch | 417 | function isVersionedBasic(actor,action) | yes | yes | medium |
| 153 | `battle-instant-skip-v1.mjs` | battle | HTML patch | 2907 | aria-label="Tua nhanh trận đấu" | no | yes | medium |
| 154 | `ky-van-runtime-v1.mjs` | index/battle | CSS/head | 6011 | - | yes | yes | hard |
| 155 | `tieu-phong-runtime-v1.mjs` | index/battle | CSS/head | 6258 | - | yes | yes | hard |
| 156 | `tich-dao-runtime-v1.mjs` | index/battle | CSS/head | 8194 | - | yes | yes | hard |
| 157 | `hong-thuong-runtime-v1.mjs` | index/battle | CSS/head | 9407 | - | yes | yes | hard |
| 158 | `authored-battle-speed-v1.mjs` | - | HTML patch | 847 | - | no | yes | medium |
| 159 | `legacy-fixed-vfx-v1.mjs` | battle | HTML patch | 9318 | - | no | yes | hard |
| 160 | `seamless-battle-entry-v1.mjs` | index/battle | CSS/head | 2267 | - | no | yes | medium |
| 161 | `core-screen-polish-v1.mjs` | index | CSS/head | 377 | </head> | no | yes | medium |
| 162 | `loading-lossless-v1.mjs` | index/battle | HTML patch | 2122 | - | no | yes | medium |
| 163 | `summon-showcase-assets-v1.mjs` | index | HTML patch | 546 | - | no | - | medium |
| 164 | `co-nuong-main-integration.mjs` | index | HTML patch | 1751 | - | no | yes | medium |
| 165 | `be-an-integration.mjs` | index/battle | CSS/head | 5347 | const slots= | yes | yes | hard |
| 166 | `authored-hero-install.mjs` | index/battle | CSS/head | 12460 | - | no | yes | hard |
| 167 | `hero-doctor.mjs` | index/battle | HTML patch | 9554 | - | yes | yes | hard |
| 168 | `battle-hit-feedback-v1.mjs` | battle | HTML patch | 1034 | - | yes | yes | medium |
| 169 | `ios-atlas-budget-v1.mjs` | battle | HTML patch | 282 | - | no | - | medium |
| 170 | `campaign-farm-attack-specs-v1.mjs` | index | HTML patch | 1306 | - | yes | - | medium |
| 171 | `dinh-loi-mobile-atlas-v1.mjs` | battle | HTML patch | 902 | - | yes | - | medium |
| 172 | `hero-rarity-stars-v1.mjs` | index | HTML patch | 10024 | \u0000<br>  p.squad | no | yes | hard |
| 173 | `hub-main-city-art-v1.mjs` | index | CSS/head | 488 | </head> | no | yes | medium |
| 174 | `detail-idle-target-v1.mjs` | index | HTML patch | 2040 | - | no | - | medium |
| 175 | `tower-concept-v1.mjs` | index | CSS+JS (head/body) | 301 | </head> | yes | - | medium |
| 176 | `arena-concept-v1.mjs` | index | CSS+JS (head/body) | 354 | </head> | yes | - | medium |
| 177 | `expedition-concept-v1.mjs` | index | CSS+JS (head/body) | 408 | </head> | yes | - | medium |
| 178 | `forge-skin-a-v1.mjs` | index | CSS+JS (head/body) | 945 | </head><br></head><br></head> | yes | - | hard |
| 179 | `custom-alpha-runtime.mjs` | battle | HTML patch | 2399 | - | no | yes | medium |

## Folded in this PR (S6a)

Three pure overlay installers were removed from the build chain:

- `tower-concept-v1.mjs`
- `arena-concept-v1.mjs`
- `expedition-concept-v1.mjs` (also read `expedition-monglo.*`)

They had no anchors, no test references and were the last writers before `</head>`
and `</body>`. Their exact output is now committed as static fragments
`src/ui/folded/index-concepts-head.html` (92.247 B) and `index-concepts-body.html`
(45.237 B); `scripts/folded-index-blocks.mjs` only concatenates those fragments at
the same chain position (`</head>` / last `</body>`), with no per-skin code and no
anchor shared with any other owner.

**Why fragments and not a direct inline into `index.html`:** every remaining head
and body owner inserts at the *same* shared `</head>` / `</body>` marker. Putting the
blocks inline in `index.html` moves them to the START of that insertion chain
(the source marker position), so the CSS cascade changes and `dist` differs. Only a
prefix of the chain can be inlined today. Flipping the remaining owners to unique
idempotent markers is a prerequisite, tracked for S6b.

Result: build 3.397 files, 1.300.106.751 B, **byte-identical** to `origin/main`
(sha256 per file, 0 added / 0 removed / 0 changed). The 10 `src/ui/*-concept*` /
`arena-meta` / `expedition-monglo` sources were deleted; they are no longer read.

## Proposed order for the rest

1. **S6b** – same shape as S6a: the 20 remaining pure overlay installers that append `<style id>`/`<script id>` at head/body (`*-3d-v1`, `*-hall-v1`, `hub-back-v1`, `qa-grant-v1`, `economy-balance-v1`, ...). Suffix-first, 5 per PR, byte-identical dist each time.
2. **S6c** – `forge-skin-a-v1` and the ink/meta multi-block installers (4 blocks in one script).
3. **S6d** – single-anchor HTML text replaces on `index.html` only, ascending by anchor count.
4. **S6e** – battle.html anchor owners grouped by feature (audio, vfx, formation); hardest, needs the 19-test baseline.
5. **S6f** – asset-generating build steps (atlases, lossless images) become validators, not rewriters.

## Status after S6b

- `quest-system-3q-v1.mjs`, `hero-roster-phase-a-v4.mjs`, ... are still in the build. Folding the
  `</head>` chain top-down does **not** work yet: `quest-system-3q-v1` inserts its runtime at
  `html.indexOf('</script>')`, which is the end of the iOS audio manager script. That manager is
  itself rewritten by `ios-audio-unlock-patch.mjs` (build order 6), so the same call on the raw source
  lands ~16k lines later. Prefix folding must therefore start at the top of the **build order**
  (`ios-audio-unlock-patch`, `runtime-qa-polish-*`), not at the top of the `</head>` block chain.
- S6b adds 81 HEAD + 60 BODY ordered slot comments to `index.html`
  (`<!--HV_SLOT_HEAD_001:<id>-->`), stripped by `build-static.mjs` before any owner runs; dist is
  unchanged. A future PR can replace one slot with its owner's static block and delete that owner,
  as long as it walks the chain from the start.

## Status after S6c

Folded in build order (exact output written into the source, import removed, dist sha256 unchanged):

| # | script | target | note |
|---|---|---|---|
| 1 | `combat-core-module-v1.mjs` | battle.html | 158.243 B core inlined; the verifier is gone, keep `src/domain/combat/hon-viet-core.mjs` authoritative |
| 2 | `luc-anh-runtime-patch.mjs` | index.html + battle.html | 4 index edits + battle fps/scale/voice edits |
| 3 | `lanes/tkt-0088-skip.mjs` | battle.html | one-line listener patch; `scripts/battle-skip-v1.mjs` left in place but no longer imported |

Skipped, with reason:

| script | reason |
|---|---|
| `ios-audio-unlock-patch.mjs` | its regex edits depend on output of earlier owners (`luc-anh-runtime-patch` rewrote the same function); folding it before them removes the anchor and the build throws |

Progress: **6 / 179** folded (3 in S6a, 3 here); 173 remain. Next in build order: `runtime-safety-hotfix.mjs`,
`bgm-runtime-patch.mjs`, then retry `ios-audio-unlock-patch.mjs`.

## Status after S6d

Folded in build order (output inlined into the source, import removed, dist sha256 unchanged):

| # | script | target |
|---|---|---|
| 4 | `runtime-safety-hotfix.mjs` | battle.html |
| 5 | `bgm-runtime-patch.mjs` | index.html |
| 6 | `ios-audio-unlock-patch.mjs` | index.html + battle.html (now foldable because `luc-anh-runtime-patch` is already inline) |
| 7 | `result-audio-runtime-v1.mjs` | index.html + battle.html |

Progress: **10 / 179** folded (3 S6a, 3 S6c, 4 S6d); 169 remain.
Skipped so far: none in this slice — the earlier blocker (`ios-audio-unlock-patch`) cleared once its
predecessor was inlined.

## Status after S6e

Folded in build order (exact output inlined into the source, import removed, dist sha256 unchanged):

| # | script | target | note |
|---|---|---|---|
| 8 | `luc-anh-retina-sharpness-patch.mjs` | battle.html | DPR cap 3, high-quality smoothing, rounded atlas draw; two optional size edits were already absent |
| 9 | `luc-anh-idle-1080-v1.mjs` | index.html + battle.html | RGBA idle atlas contract in battle metadata, hero-detail registry, character manifest and legacy ghost layer |
| 10 | `battle-audio-lifecycle-v1.mjs` | index.html | `closeOverlay` now cancels parent SFX/voices/pending result audio |

Skipped, with reason:

| script | reason |
|---|---|
| `runtime-qa-polish-v5.mjs` | replaces a block produced by `runtime-qa-polish-v4.mjs`, which is still in the chain; folding v5 first removes its only anchor |
| `star-success-fx.mjs` | appends at the shared `</body>`; inlining puts it before earlier still-in-chain body owners (`summon-pool-guard`, `meta-rng-seed`), so dist order differs |
| `battle-visual-polish-v1.mjs`, `battle-backgrounds-20-v1.mjs` | append `<style>` at the shared `</head>` of battle.html (no per-owner slot there yet) |

Progress: **13 / 179** folded (3 S6a, 3 S6c, 4 S6d, 3 here); 166 remain.
Next in build order: `runtime-qa-polish-v2.mjs`, `runtime-qa-polish-v4.mjs` (multi-block head/body, need battle slots),
then `luc-anh-spatial-pipeline-v1.mjs` (depends on v2/v4 output).

## Status after S6f

Battle head slots added (same mechanism as index): 4 ordered comments
`<!--HV_SLOT_HEAD_001:battle-visual-polish-v1-->` … `004:splus-runtime-v1` just before `</head>` in
`battle.html`, stripped by `build-static.mjs` for both files before any owner runs. Dist unchanged.

Folded in build order (exact output inlined, import removed, dist sha256 unchanged):

| # | script | target |
|---|---|---|
| 14 | `runtime-qa-polish-v2.mjs` | battle.html (index edits were already inline) |
| 15 | `runtime-qa-polish-v4.mjs` | index.html + battle.html |
| 16 | `runtime-qa-polish-v5.mjs` | battle.html |

Skipped, with reason:

| script | reason |
|---|---|
| `battle-visual-polish-v1.mjs` | tests run this script against source `battle.html` (`battle-hit-feedback-build.test.mjs`, `battle-floater-viewport.test.mjs`), so folding it removes their anchors; slot HEAD_001 stays for a later migration of those tests |
| `battle-backgrounds-20-v1.mjs` | next head owner at slot HEAD_002; fold ready but not verified inside this slice's build budget |
| `star-success-fx.mjs` | body append still sits behind unfolded body owners (`meta-rng-seed-v1/v2`, `hero-roster-phase-a-v4`, `hero-detail-tabs`) |
| `luc-anh-spatial-pipeline-v1.mjs` | after v2/v4 it is foldable; not folded in this slice (build budget) |

Progress: **16 / 179** folded (3 S6a, 3 S6c, 4 S6d, 3 S6e, 3 S6f); 163 remain.
Test source update: `official-roster-12.test.mjs` reads the post-v4 QA gate line
`const roster12Mode = allowQa && qaParam === "roster12"` (same contract).

## Status after S6g

Folded in build order (exact output inlined, import removed, dist sha256 unchanged):

| # | script | target | note |
|---|---|---|---|
| 18 | `luc-anh-spatial-pipeline-v1.mjs` | battle.html | anchor-based spatial metadata + VFX anchors |
| 19 | `luc-anh-local-speed-v1.mjs` | battle.html | x1/x2/x3 playback rate + authored timing |
| 20 | `skill-atlas-registry-v1.mjs` | battle.html | frozen 15-skill / 5-hero registry |
| 21 | `battle-visual-polish-v1.mjs` | battle.html | slot HEAD_001 retired; floater clamp + chapter map |
| 22 | `battle-backgrounds-20-v1.mjs` | battle.html | slot HEAD_002 retired |

Tests updated to read the folded output (same contracts): `battle-floater-viewport`, `battle-hit-feedback-build`
(uses `dist/battle.html`, no longer re-runs the retired installer).

Skipped, with reason:

| script | reason |
|---|---|
| `skill-atlas-runtime-v1.mjs` | appends `<style>` at shared `</head>` from build step 16; no slot for it (cannot be placed before the already-inlined bvp block) |
| `star-success-fx.mjs` | body append still behind unfolded body owners (`meta-rng-seed-v1/v2`, `hero-roster-phase-a-v4`, `hero-detail-tabs`) |
| `combat-domain-3q-adapter-v1.mjs` | hard, not attempted in this slice |

Progress: **21 / 179** folded (3 S6a, 3 S6c, 4 S6d, 3 S6e, 3 S6f, 5 S6g); 158 remain.
Remaining battle head slots: HEAD_003 `battle-phase1-trace-v1`, HEAD_004 `splus-runtime-v1`.

## Status after S6h

Folded in build order (exact output inlined, import removed, dist sha256 unchanged):

| # | script | target |
|---|---|---|
| 23 | `runtime-result-actions-v5.mjs` | battle.html (result action routing) |
| 24 | `battle-entry-fail-open-v1.mjs` | battle.html (WebKit canvas + fail-open autostart) |

Tests updated to the folded locations (same contracts): `battle-enter-audio`, `battle-mobile-pressure`,
`campaign-mobile-pressure` no longer look for the retired import; the source patch itself is asserted.

Skipped, with reason:

| script | reason |
|---|---|
| `dinh-loi-mobile-atlas-v1.mjs` | order-dependent: it scans atlases produced by later asset steps, so folding it early emits `{}` where the chain emits the atlas map |
| `ios-atlas-budget-v1.mjs` | order-dependent: folded early it yields 64 MB where the chain yields 144 MB |
| `authored-vfx-clock-v1.mjs` | its anchor `if(elapsed<0||elapsed>=fx.duration)return false;` is no longer unique on the pre-fold source |
| `skill-atlas-runtime-v1.mjs` | appends `<style>` at shared `</head>` from build step 16; needs its own slot before the inlined bvp block |
| `star-success-fx.mjs` | body append still behind unfolded body owners |
| `combat-domain-3q-adapter-v1.mjs` | hard, not attempted |

Progress: **23 / 179** folded (3 S6a, 3 S6c, 4 S6d, 3 S6e, 3 S6f, 5 S6g, 2 S6h); 156 remain.

## Status after S6i (investigation slice — 0 new folds)

The remaining battle scripts are anchor-coupled: applying one late owner early removes text that a
*later* owner still matches, so the build throws or dist drifts. Verified by trial on this branch
(each attempt was reverted; dist stayed identical to main):

- `dinh-loi-retina-portrait-v1` folds cleanly alone, but removes the `paintHero` anchor that
  `integrated-mvp-portrait-v1` (later) rewrites → that block silently disappears from dist.
- `battle-phase1-trace-v1` appends at `</head>`; earlier still-in-chain head owners then insert *after*
  it, so the initializer lands before `hon-viet-supplied-sfx` instead of after it.
- `splus-runtime-v1` must run after `combat-domain-3q-adapter-v1`; inlined early it supplies 0 of the
  2 `Math.random` sites that adapter requires.
- `custom-alpha-runtime`, `compact-damage-floaters-v1`, `battle-vfx-direction-v1`,
  `versioned-basic-dispatch-v1` fold individually but break `legacy-fixed-vfx-v1` anchors later in the chain.

### Marked keep-in-chain (with reason)

| script | reason |
|---|---|
| `dinh-loi-mobile-atlas-v1` | scans atlases produced by later asset steps; early fold emits `{}` |
| `ios-atlas-budget-v1` | raises budget from a value set by earlier late-stage patches (64→144 MB) |
| `authored-vfx-clock-v1` | anchor `if(elapsed<0||elapsed>=fx.duration)return false;` not unique pre-fold |
| `skill-atlas-runtime-v1` | appends `<style>` at shared `</head>`; needs an ordered slot before the bvp block |
| `battle-phase1-trace-v1` | head append ordering (see above); slot HEAD_003 alone is not enough |
| `splus-runtime-v1` | must run after `combat-domain-3q-adapter-v1`; slot HEAD_004 alone is not enough |
| `dinh-loi-retina-portrait-v1` | its output feeds `integrated-mvp-portrait-v1` anchors; fold both together in a later slice |
| `custom-alpha-runtime`, `compact-damage-floaters-v1`, `battle-vfx-direction-v1`, `versioned-basic-dispatch-v1` | their input anchors overlap `legacy-fixed-vfx-v1`; fold as one group later |

Progress unchanged: **23 / 179** folded; 156 remain. Keep-in-chain explicitly marked: **10**.
Next viable approach: fold these as *coupled groups* (script + its later consumer) in a single PR,
or migrate the consumer to a unique idempotent marker first (same fix that unblocked S6b).

## Status after S6-coupled-1 (S6 reopened by owner; branch `refactor/s6-coupled-folds`)

Folded (exact output committed as a static fragment, installed at the owner's old chain position):

| # | script | target | note |
|---|---|---|---|
| 24 | `star-success-fx.mjs` | index.html | 6.102 B body append; fragment `src/ui/folded/star-success-fx-body.html`; installed after `hero-detail-tabs` (same chain slot). Owner + `src/ui/star-success-fx.js` deleted; no test refs |

Why not source-inline: the four earlier body owners (`summon-pool-guard-v1`, `meta-rng-seed-v1/v2`,
`hero-roster-phase-a-v4`, `hero-detail-tabs`) still append at the shared `</body>` at build time.
A source marker before `</body>` (the previous run's attempt) lands the star block BEFORE their
appends, so dist order drifts. Chain-position fragment install (the S6a pattern) is byte-identical
by construction: same bytes, same insertion index, same chain position.

**3049/3048 resolution:** clean rebuilds (`rm dist; npm run build`) of `origin/main` (f2182bd4) and
the fold branch produce the SAME file set (**3397 files**, 1.300.112.317 B) and identical sha256 for
every file (0 added / 0 removed / 0 changed). Neither clean build has 3048/3049 files — the previous
run's counts came from a stale/partial build state. `assets/characters/linh-dong/ready-v1/idle-atlas.webp`
is legitimate `battle-asset-readiness-v1` output in BOTH builds (idle+run+basic+skill1_vfx working set
~255 MB > 128 MB desktop cap -> scale 0.5); the fold adds/removes/changes no dist file.

Progress: **24 / 179** folded; 155 remain. Keep-in-chain: 10 groups unchanged (see S6i).
Next candidates (pure static appends, no test refs, same fragment pattern): `hub-dock-tray-v1`,
`hub-icon-alpha-hotfix-v1`. After them: `core-screen-polish-v1`, `hub-main-city-art-v1` (test refs
must migrate first). Anchor-coupled battle scripts stay keep-in-chain until folded as coupled groups.

## Status after S6-coupled-2 (hub-dock-tray)

| # | script | target | note |
|---|---|---|---|
| 25 | `hub-dock-tray-v1.mjs` | index.html | 783 B static head append; fragment `src/ui/folded/hub-dock-tray-v1-head.html`; new generic `installFoldedFragment` helper (`scripts/folded-index-blocks.mjs`) called at the old import position (after `qa-full-access-v1`, before `hub-responsive-visibility-v1`); slot HEAD_011 retired in index.html; no anchors, no test refs |

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **25 / 179** folded; 154 remain. Next: `hub-icon-alpha-hotfix-v1` (same shape, no test refs).

## Status after S6-coupled-3 (hub-icon-alpha-hotfix)

| # | script | target | note |
|---|---|---|---|
| 26 | `hub-icon-alpha-hotfix-v1.mjs` | index.html | 1049 B static head append; fragment `src/ui/folded/hub-icon-alpha-hotfix-v1-head.html`; `installFoldedFragment` at the old import position (after `hub-responsive-visibility-v1`); slot HEAD_013 retired; no anchors, no test refs |

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **26 / 179** folded; 153 remain. Next: `core-screen-polish-v1`, `hub-main-city-art-v1`
(tests import owner functions -> migrate tests or keep owner file unimported, S6c pattern).

## Keep-in-chain additions (S6-coupled analysis, 2026-12-08)

- `core-screen-polish-v1.mjs` (#161): KEEP-IN-CHAIN. Its brand replacements
  (`AN Bá Đạo` -> `An Bá Đạo`, `LỤC THẦN` -> `AN BÁ ĐẠO`, login aria-label) act on text injected by
  earlier chain owners (tkt-0074-auth login gate), so source-inlining misses occurrences and drifts
  dist; the style append also shares `</head>` ordering with unfolded owners.
  `tests/hero-detail-vo-cac.test.mjs` imports `installCoreScreenPolish`.
- `hub-main-city-art-v1.mjs` (#173): KEEP-IN-CHAIN. Replaces the background URL produced by the
  lossless rewrite (`background-v3240/vietnamese-cloud-citadel.lossless-v1.webp`) and removes the
  foreground `<img>`; inlining into source changes the asset scanners' input/order (dist file-set
  risk). `tests/hub-main-city-art.test.mjs` imports `patchMainCityArt` / `MAIN_CITY_ART`.

## Status after S6-coupled-4 (social-broadcast-v1.mjs)

| # | script | target | note |
|---|---|---|---|
| 27 | `social-broadcast-v1.mjs` | index.html | chat-channels + broadcast-marquee styles/scripts -> head+body fragments; slots HEAD_030/031 + BODY_017/018 retired |

Pure static append; `installFoldedFragment` at the old chain position; no script/test consumes the
injected text. Dist byte-identical to `origin/main` (3397 files, sha256 per file).
Progress: **27 / 179** folded; 152 remain.

## Status after S6-coupled-5 (summon-reveal-v1.mjs)

| # | script | target | note |
|---|---|---|---|
| 28 | `summon-reveal-v1.mjs` | index.html | summon-altar+summon-reveal css/js -> head+body fragments; src/ui/summon-reveal.js kept (test reads it); slots HEAD_032 + BODY_019 retired |

Pure static append; `installFoldedFragment` at the old chain position; no script/test consumes the
injected text. Dist byte-identical to `origin/main` (3397 files, sha256 per file).
Progress: **28 / 179** folded; 151 remain.

## Status after S6-coupled-6 (qa-grant-v1.mjs)

| # | script | target | note |
|---|---|---|---|
| 29 | `qa-grant-v1.mjs` | index.html | qa-grant.js -> body fragment; slot BODY_020 retired |

Pure static append; `installFoldedFragment` at the old chain position; no script/test consumes the
injected text. Dist byte-identical to `origin/main` (3397 files, sha256 per file).
Progress: **29 / 179** folded; 150 remain.

## Status after S6-coupled-7 (campaign-map-v1.mjs)

| # | script | target | note |
|---|---|---|---|
| 30 | `campaign-map-v1.mjs` | index.html | campaign-map css/js -> head+body fragments; runtime order after lore preserved; slots HEAD_064 + BODY_051 retired |

Pure static append; `installFoldedFragment` at the old chain position; no script/test consumes the
injected text. Dist byte-identical to `origin/main` (3397 files, sha256 per file).
Progress: **30 / 179** folded; 149 remain.

## Status after S6-coupled-8 (decideAi coupled pair folded into source)

| # | script | target | note |
|---|---|---|---|
| 31 | `battle-ai-progress-v1.mjs` | battle.html | decideAi wrap (`__hvResolveAiIntent`/`__hvRunAiTurn` from `src/combat-domain/ai-intent.mjs` toString) + ultimate canUse guard + 2 call-site replacements applied to SOURCE battle.html |
| 32 | `hv-qa-ulti-final-v1.mjs` | battle.html | `__hvQaUltiIntent` wrap of `decideAi(actor),{` + helper before decideAi fn — folded TOGETHER with #31 (it anchors on #31's output) |

Coupled-group method: applied both owners' own exported code to source battle.html in chain order
(`patchBattleAiProgress` then `installHvQaUltiFinal` via a temp dist), so the embedded text is exact.
Both owners removed from the chain and deleted. `src/combat-domain/ai-intent.mjs` kept (tests import it).

Consumer migration (same commit): `tests/battle-turn-pace.test.mjs` L149-T3 asserted the spaced
scheduler call `await performAction(actor, intent.action, intent.target)` in SOURCE battle.html;
the fold moves that await into `__hvRunAiTurn` (unspaced commas). Regex migrated to
`/await performAction\(actor,\s*intent\.action,\s*intent\.target\)/` — same intent (await, not void).
All other consumers read DIST (byte-identical) or anchor elsewhere: splus fn-line anchor still unique,
auto-skill talent/debit anchors untouched, turn-pacing/defeat-exit anchors outside the decideAi region.

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **32 / 179** folded; 147 remain.

## Status after S6-coupled-9 (combat-authored-qa folded; bach-dien guard kept)

| # | script | target | note |
|---|---|---|---|
| 33 | `combat-authored-qa-v1.mjs` | battle.html | `qaForceAuthoredAction` inserted after `globalThis.__HON_VIET__ = Object.freeze({` — applied to SOURCE battle.html by running the owner against a temp dist copy; sole user of that anchor, no test refs; owner removed |

**KEEP-IN-CHAIN `bach-dien-runtime-v6.mjs`:** pure verification guard — asserts the canonical
TKT-0154 Bạch Diện Canvas Sprite Runtime marker exists in dist battle.html; produces no bytes.
Nothing to fold; the guard protects the canonical runtime owner and stays.

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **33 / 179** folded; 146 remain.

## Status after S6-coupled-10 (summon-pool-guard folded; formation-targeting kept)

| # | script | target | note |
|---|---|---|---|
| 34 | `summon-pool-guard-v1.mjs` | index.html | freeMarker guard (`if(!window.__HV_SUMMON_BANNER_READY())return; `) pre-applied to SOURCE index.html (marker unique in source); exact dist body block committed as `src/ui/folded/summon-pool-guard-body.html`, installed at the old chain position via `installFoldedFragment`; `src/domain/summon/banner-validation.mjs` kept (hero-roster-state test imports it) |

**KEEP-IN-CHAIN `battle-formation-targeting-v1.mjs`:** its performAction once() anchor requires the
two legacy alias lines injected by `linh-dong-timing-main-v1` + `bach-dien-canvas-runtime-v1`
(large canonical runtime owners with test consumers); the anchor is absent from source battle.html,
so the owner cannot be pre-applied without folding that whole canonical group. The three
replaceFunction bodies and remaining anchors ARE source-unique; a future slice could fold the
canonical group together. Extraction tests (facing-action-target, formation-order-targeting) read
DIST, so they need no migration once folded.

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **34 / 179** folded; 145 remain.

## Status after S6-coupled-11 (forge-skin batch folded; more keep-in-chain reasons)

| # | script | target | note |
|---|---|---|---|
| 35 | `forge-skin-a-v1.mjs` | index.html | 4 head style blocks (forge-tabs / chat-ink / guild-ink / guild-sheet) + 3 body script blocks (forge-tabs / chat-ink / guild-ink) committed as contiguous fragments `src/ui/folded/forge-skin-a-v1-{head,body}.html`, installed at the old chain position; old skin-A removals were no-ops (0 occurrences in dist); `src/ui/forge-tabs.*`, `chat-ink.*`, `guild-ink.*`, `guild-sheet.css` kept for reference |

**KEEP-IN-CHAIN (this slice):**
- `campaign-fixed-slots-v1.mjs`: pure verification guard (asserts slot-honor strings exist, writes identical bytes back) — nothing to fold.
- `detail-idle-target-v1.mjs`: runs LAST on purpose; patches detail-idle functions that the canonical renderer owners rewrite earlier in the chain — pre-applying to source would break those owners' anchors.
- `battle-enemy-cell-cleanup-v1.mjs`: sharp asset processor (generates `embedded-04-isolated-v1.webp` + rewrites URLs) — asset-generation class, not a static fold.
- `battle-living-targets-v1.mjs`, `mixed-combat-healing-v1.mjs`, `legacy-authored-readiness-v1.mjs`: anchor on `__hv*3qAdapter` functions injected by `combat-domain-3q-adapter-v1` — fold requires that group first.
- `campaign-chapter-settlement-v1.mjs`: anchors on output of `result-screen-contract-v1` → `battle-settlement-consistency-v1` trio — coupled group.
- `combat-domain-3q-adapter-v1.mjs` (next-slice key): tests `combat-observation` + `combat-l05c-parity` read the OWNER FILE directly — folding it requires migrating those reads to source battle.html in the same commit; unlocks the whole mixed/3q group.

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **35 / 179** folded; 144 remain.

## Status after S6-coupled-12 attempt (combat-domain-3q-adapter: KEEP-IN-CHAIN, fold reverted)

**KEEP-IN-CHAIN `combat-domain-3q-adapter-v1.mjs`** — careful attempt made and reverted:
- Probe: owner runs cleanly on PURE SOURCE copies (all occurrence checks, Math.random===2 residue,
  marker verifications pass; battle +79418 B, index +119 B). Pre-applied output to source, removed
  from chain, kept owner file unimported (5 tests read/execute it), migrated the combat-observation
  source-purity assertion. Build OK, **dist byte-identical (3397 files)**, guardrails ×2 38/38.
- BUT full tests: **13 NEW failures** in two VM-fixture files that reconstruct the PRE-3q source state:
  - `thay-mo-basic-row-damage.test.mjs` (10): its fixture executes only the owner's two guarded
    adapter fragments, NOT the trailing seeded-RNG-site loop. Extracted adapter bodies from the
    folded source call `__hvRuleRandom3qAdapter`/`__hvPresentationRandom3qAdapter`, which the fixture
    env lacks (ReferenceError). Migratable with deterministic RNG stubs (env.Math.random is already
    stubbed to .1 — the adapters must return .1 to preserve fixture semantics).
  - `thay-mo-rage-rotation.test.mjs` (3): harness slices `resolveAction`/`gainEnergy` by PUBLIC fn
    name; folded source has wrapper + renamed-adapter layout, so the slices are unbalanced
    (SyntaxError). Requires extraction-boundary rewrite (adapter names) + observation-module stubs.
- Migration = rewriting both harnesses with fixture-level verification — a dedicated slice.
  Until then the whole mixed/3q group stays KEEP-IN-CHAIN (`battle-living-targets-v1`,
  `mixed-combat-healing-v1`, `mixed-status-tick-v1`, `mixed-stat-modifiers-v1`,
  `mixed-damage-settlement-v1`, `legacy-authored-readiness-v1`): their `__hv*3qAdapter` anchors
  exist only in build-time output while 3q remains in the chain.
- Also KEEP: `battle-formation-targeting-v1` (performAction anchor needs canonical runtime owners),
  `campaign-chapter-settlement-v1` (result-screen-contract trio), `campaign-fixed-slots-v1` (guard),
  `detail-idle-target-v1` (runs last on canonical rewrites), `battle-enemy-cell-cleanup-v1` (sharp asset).

Progress remains **35 / 179** folded; 144 remain.

## Status after S6-coupled-13 (runtime batch: 9 pure-injection owners folded)

All nine are pure injectors (head style/script + body script at `</head>`/`</body>`); their
remove-then-inject regexes were no-ops (each id appears exactly once in dist, no other owner
touches it, concept fragments contain none). Exact dist output committed as fragments in
`src/ui/folded/`, installed at each owner's old chain position via `installFoldedFragment`.
**Owner files KEPT unimported** (tests read/execute them); source index/battle.html UNCHANGED,
so fixture tests behave identically. Tombstone comments name each `<owner>.mjs` at its old
position, preserving the chain-wiring/order assertions (`/x-runtime-v1[.]mjs/`,
`/festival-runtime-v1[\s\S]*daily-runtime-v1/`, etc.) with zero test edits.

| # | script | target | fragments |
|---|---|---|---|
| 36 | `hero-detail-tabs.mjs` | index | head css + body tabs-js/idle-fit-js |
| 37 | `battle-phase1-trace-v1.mjs` | battle | head trace script |
| 38 | `account-gear-v1.mjs` | index | head css + body js |
| 39 | `tower-runtime-v1.mjs` | index | head css + body js |
| 40 | `expedition-runtime-v1.mjs` | index | head css + body js |
| 41 | `shop-runtime-v1.mjs` | index | head css + body js |
| 42 | `arena-runtime-v1.mjs` | index | head css + body js |
| 43 | `festival-runtime-v1.mjs` | index | head css + body js |
| 44 | `forge-hall-v1.mjs` | index | head css + body js |

**`summon-runtime-v1.mjs` KEEP-IN-CHAIN**: its `hv-summon-js` block is modified later by
`summon-showcase-assets-v1` (non-idempotent `const summonPosters = {}; // SUMMON_POSTERS_BUILD`
marker → computed JSON). A final-dist fragment captures the POST-replacement state, so the
in-chain scanner finds the empty marker missing → build throws. Fold requires reconstructing
the owner's PRE-scanner output (run owner in isolation), not final-dist extraction.

`src/ui/*` and `src/domain/*` source files kept (tests import them; fragments authoritative).
Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **44 / 179** folded; 135 remain.

## Status after S6-coupled-14 (batch 2: 3 more pure-injection owners folded)

Same fragment + tombstone pattern as S6-coupled-13. Each id appears exactly once in dist, no
other owner touches it, concept fragments contain none → remove/guard injections were no-ops.
Owner files KEPT unimported; source index.html UNCHANGED; tombstone comments name each
`<owner>.mjs` so chain-wiring/order assertions still match (0 test edits).

| # | script | fragments |
|---|---|---|
| 46 | `hero-roster-phase-a-v4.mjs` | head phase-a-v4-css + state-v1-css; body state-v1-js |
| 47 | `hub-responsive-visibility-v1.mjs` | head responsive-visibility-v3; body main-quest-removal-v2 |
| 48 | `preview-journey-unlock-v1.mjs` | body preview-unlock-js |

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **47 / 179** folded; 132 remain.

### Remaining candidates assessed this slice (KEEP-IN-CHAIN / deferred)
- `transaction-contract-v1`, `save-contract-v1`: canonical rewriters of levelUpHero/claimQuest/
  claimMail/forge regions and loadSave/persist/migrateSave; many later owners anchor on their
  output. Pre-applying to source risks earlier-owner anchors. Defer to a dedicated canonical slice.
- `meta-rng-seed-v1/v2`, `return-context-v1`, `opening-loop-v1`, `settlement-navigation-v1`:
  source-anchor owners (doSummon/rollTier sites, navTo/showScreen/renderHeroDetail, levelUpHero
  module insert, postMessage protocol). opening-loop depends on settlement-navigation's injected
  battleMarker; settlement-navigation unlocks the result-screen trio. Coupled — fold as a group.
- `hunt-runtime-v1`, `daily-runtime-v1`, `skill-kit-runtime-v1`, `qa-full-access-v1`,
  `battle-defeat-exit-v1`, `battle-turn-pacing-v1`: mixed injection + source-anchor edits coupled
  to neighbouring owners (drawUnit/TIMING/progression anchors). Defer.
- `summon-runtime-v1`: block modified non-idempotently by summon-showcase-assets (see S6-coupled-13).

## Status after S6-coupled-15 (combat-domain-3q-adapter-v1 folded + 2 VM fixtures migrated)

`combat-domain-3q-adapter-v1` output pre-applied to SOURCE `battle.html` (+79418 B) and
`index.html` (+119 B), probe-verified byte-exact; import removed from build-static (tombstone),
owner FILE kept unimported (five tests read/execute its source). Three tests migrated in the
SAME commit:
- `combat-observation.test.mjs`: `doesNotMatch(shell,/qaCombatFixture/)` →
  `match(shell,/pageParams\.get\("qaCombatFixture"\) === "l05a"/)` (suffix folded into source;
  wiring stays opt-in QA).
- `thay-mo-basic-row-damage.test.mjs`: added env stubs `__hvRuleRandom3qAdapter:()=>.1`,
  `__hvPresentationRandom3qAdapter:()=>.1`, AND added the adapter counterparts
  `__hvGainEnergy3qAdapter`, `__hvAddStatus3qAdapter`, `__hvApplyHeroControllerDrain3qAdapter`
  to the extracted-functions list (the public names are now wrappers that delegate to these).
- `thay-mo-rage-rotation.test.mjs`: post-3q the public `resolveAction` is a wrapper placed AFTER
  `__hvResolveAction3qAdapter`, so the old marker-slice had end<start (stray `}`). Now slice the
  adapter body and alias `resolveAction`→adapter for the harness.

This UNBLOCKS the mixed/3q group (`battle-living-targets-v1`, `mixed-combat-healing-v1`,
`mixed-status-tick-v1`, `mixed-stat-modifiers-v1`, `mixed-damage-settlement-v1`,
`legacy-authored-readiness-v1`) whose `__hv*3qAdapter` anchors now exist in source.

Dist byte-identical to `origin/main` (3397 files, sha256 per file, 0 added/removed/changed).
Progress: **48 / 179** folded; 131 remain.

## Status after S6-coupled-16 (meta-rng-seed-v1 + v2 folded, hybrid)

`meta-rng-seed-v1` (69) + `meta-rng-seed-v2` (71): ran each owner against a temp dist copy of
SOURCE index.html; pre-applied the in-place site rewires to source (doSummon `beginPull`,
rollTier/doSummon tier+pick, and the 9 economy function sites + `beginRoll`), and extracted the
two body bootstrap scripts (`hv-meta-rng-seed-v1/v2`) as fragments installed at the old chain
positions via `installFoldedFragment`. Owner files KEPT unimported (tests read/execute the
bootstrap from the owner file and assert dist sites); tombstone comments preserve the
build-chain assertions. 0 test edits. All 9 target functions are source-owned (none in folded
fragments), so no summon-runtime-style double-application hazard.

Dist byte-identical to `origin/main` (3397 files, sha256 per file). Progress: **50 / 179**; 129 remain.

### KEEP-IN-CHAIN / blocked reasons confirmed this slice
- `battle-living-targets-v1` + `mixed-combat-healing-v1` (mixed pair): pre-applying living-targets
  to source rewrites the Lục Ảnh `ultimateVfx` formation block that an EARLIER owner
  `battle-responsive-luc-anh-audio-v1` (build-static:116) anchors on → build throws
  "Battle fix missing Lục Ảnh ultimate formation anchor". Fold requires migrating that earlier
  owner's anchor (or folding it first) in the same commit. Reverted; tree clean.
- `mixed-status-tick-v1` (342) + `mixed-stat-modifiers-v1` (344): anchors
  `const LegacyCore=globalThis.HonVietCore;`, `const Core={...LegacyCore,`,
  `tickStatuses:u=>splusCombat()...` are injected by `splus-runtime-v1` (121, still in chain) —
  absent from source. Blocked behind splus-runtime fold.
- `mixed-damage-settlement-v1` (348): runs after stat-modifiers/status-tick; coupled to their
  output and splus. Defer with the splus group.
- `opening-loop-v1` (105): `battleMarker` (`if (!transaction.duplicate && typeof questProgress...`)
  is injected by `settlement-navigation-v1`; `upgradeMarker` rewritten by `transaction-contract-v1`.
  Both absent from source → blocked behind the settlement/transaction cluster.
- settlement cluster (`settlement-navigation-v1` → `result-screen-contract-v1` →
  `battle-settlement-consistency-v1` → `campaign-chapter-settlement-v1`): deeply coupled canonical
  rewriters of index.html (consumeBattleReturn, applyLegacyMetaWinHooks, endChapter, main-quest
  runtime). Fold as a dedicated group with consumer-anchor migration.

## Status after S6-coupled-17 (luc-anh-audio + living-targets + mixed-combat-healing trio folded)

Coupled trio folded into SOURCE battle.html in exact chain order:
`battle-responsive-luc-anh-audio-v1` (122) -> `battle-living-targets-v1` (338) ->
`mixed-combat-healing-v1` (346). The earlier pair attempt failed because living-targets rewrites
the Luc Anh `ultimateVfx` block that luc-anh-audio anchors on (`anchorY+255` draw line). Fix:
pre-apply ALL THREE in chain order — luc-anh-audio ran against a temp dist copy of source (its
`AUTHORED_COMBAT_AUDIO_SYNC_V1` guard already present in source -> SFX-dispatch edit skipped, same
as base), then the exported `patchBattleLivingTargets` / `patchMixedCombatHealing`. All 3 owner
files deleted (no test/script refs). 0 test edits.

Dist byte-identical to `origin/main` (3397 files, sha256 per file); guardrails x2 38/38;
full test 19 fail = clean main (0 NEW). Progress: **53 / 179**; 126 remain.

### splus-runtime-v1 — PROBE PASS, foldable WITH test migration (next dedicated slice)
`patchSplusBattleHtml(SOURCE battle.html)` succeeds post-trio: every anchor count 1, delta
**+758131 bytes**. It is a pure exported function (~30 once() anchors) + `buildSplusRuntime`
which also writes dist/splus42-catalog.json + splus-skill-details.js/css + splus-encyclopedia.js.
BLOCKER = test fixtures, not anchors:
- `tests/splus-runtime.test.mjs` (3 tests), `authored-hero.test.mjs:32`, `be-an-build.test.mjs:6`
  execute `patchSplusBattleHtml(read('battle.html'))` on SOURCE. Pre-applying splus to source makes
  these throw `SPLUS_ALREADY_PATCHED`.
- Migration plan: (1) snapshot current pre-splus source battle.html -> `tests/fixtures/battle-pre-splus.html`;
  (2) splus-runtime.test patch-tests read the fixture; authored-hero/be-an-build read post-splus source
  directly (drop the patchSplusBattleHtml wrapper); (3) hybrid: pre-apply the ~28 in-place edits to
  source, extract the 2 head blocks (`splus42-runtime-v1` script+style, `splus-skill-details`
  link/script/style) as fragments installed at chain 121; (4) retain `buildSplusRuntime` file-writes
  (skip HTML when already patched) so the 4 dist files still emit. Owner file KEPT (many tests read it).
- Folding splus UNLOCKS `mixed-status-tick-v1` (342), `mixed-stat-modifiers-v1` (344),
  `mixed-damage-settlement-v1` (348) — their `LegacyCore`/`Core`/`tickStatuses` anchors are splus output.

### Still KEEP-IN-CHAIN (reasons)
- mixed-status-tick / stat-modifiers / damage-settlement: behind splus (above).
- opening-loop-v1: battleMarker from settlement-navigation, upgradeMarker from transaction-contract.
- settlement cluster (settlement-navigation -> result-screen-contract -> battle-settlement-consistency
  -> campaign-chapter-settlement): coupled canonical index.html rewriters; dedicated group slice.
- return-context-v1: showScreen tail variant coupled to campaign-scene (onRoute); migrate together.

## Status after S6-coupled-18 (splus-runtime-v1 folded, hybrid + fixture migration)

`splus-runtime-v1` (chain 121) folded. `patchSplusBattleHtml` probe PASS on post-trio source
(every anchor count 1, +758131 B). Hybrid split:
- ~28 in-place edits pre-applied to SOURCE battle.html (Core/LegacyCore, sessionId qaSplus42,
  REFERENCE_SIMPLE, splusHeroConfig, units+bridge, applyProgression, createUnits, legalTargets,
  decideAi, performAction, drawUnit/drawSplusToken, drawCoNuongImpactOverlay, gainEnergy,
  visibleStatuses, statusIconImage/combatStatusIconType, STATUS_ICON_SOURCES, action handlers...).
- 2 head blocks (splus42-runtime-v1 script+style 724757 B combined, splus-skill-details
  link/script/style) extracted -> `src/ui/folded/splus-runtime-v1-head.html`, installed at the old
  chain position via `installFoldedFragment(root, { file: 'battle.html', ... at: 'head' })`.
  NOTE: `file: 'battle.html'` is REQUIRED (default is index.html) — first attempt omitted it and
  the fragment landed in index.html, so battle.html lacked the head id and buildSplusRuntime
  re-ran the patch -> SPLUS_BUILD_ANCHOR. Fixed.
- `buildSplusRuntime` RETAINED for dist file-writes (splus42-catalog.json, splus-skill-details.js/css,
  splus-encyclopedia.js); added guard `if(!cur.includes('id="splus42-runtime-v1"'))` so it skips the
  HTML patch (head fragment installs first). `patchSplusBattleHtml` UNCHANGED -> owner-assert tests
  (build-baseline BASELINE-2, co-nuong, iphone-afk) still match.
- Test migration (10 consumers of SOURCE battle.html): snapshot pre-splus source ->
  `tests/fixtures/battle-pre-splus.html`. (a) 3 patch-on-source tests keep the `patchSplusBattleHtml`
  wrapper but read the fixture: splus-runtime.test x3, authored-hero:32, be-an-build:6. (b) 7 tests
  that apply/slice OTHER owners from source battle.html now read the fixture (pre-splus baseline):
  battle-scale-integrity, authored-legacy-browser-contract, hero-runtime-stature (x2 reads; it
  concatenates splus-battle-bridge.js which splus now inlines -> duplication), owner-contact-followup,
  talent-skill-runtime, thay-mo-basic-row-damage, thay-mo-rage-rotation. Owner file KEPT.
  FIRST attempt migrated only (a) -> 9 NEW failures from (b); dist was byte-identical, blocker was
  purely the wider source-baseline test coupling. Fixed by migrating (b) too (test-only, no rebuild).

Dist byte-identical to `origin/main` (3397 files, sha256 per file); guardrails x2 38/38;
full test 19 fail = clean main (0 NEW). Progress: **54 / 179**; 125 remain.

### UNLOCKED by splus fold (next slice)
`mixed-status-tick-v1` (342), `mixed-stat-modifiers-v1` (344), `mixed-damage-settlement-v1` (348):
their `const LegacyCore=globalThis.HonVietCore;`, `const Core={...LegacyCore,`,
`tickStatuses:u=>splusCombat()...` anchors are now IN SOURCE (splus in-place pre-applied). Fold them
as a coupled trio in chain order; check intermediate owners (legacy-skill-map etc.) and test fixtures.

## Status after S6-coupled-19 (splus-unlocked mixed trio folded: status-tick + stat-modifiers + legacy-hit-detail)

Pre-applied to SOURCE battle.html in exact chain order (353->355->357):
`patchMixedStatusTick` -> `patchMixedStatModifiers` -> `patchMixedHitAttempts` -> `patchLegacyHitDetail`
(delta +3257 B). Anchors `LegacyCore`/`Core`/`tickStatuses` (splus output) + hit-attempt (3q) now in
source after the splus fold. `legacy-hit-detail` depends on stat-modifiers' `HV_MIXED_HIT_ATTEMPT_V1`
marker + `function mixedStatView(`, so it folds in the same unit. All 3 owner files KEPT unimported +
tombstone comments (legacy-hit-detail.test / mixed-blind-charges.test import the patch fns and run them
on DIST — byte-identical, idempotent guards match). 1 test migration: `action-damage-total.test:33`
reads SOURCE battle.html and manually inserts splus-battle-bridge.js (now duplicated by the folded
splus+trio edits) -> pointed at `tests/fixtures/battle-pre-splus.html` (test-only, dist unchanged).

`mixed-damage-settlement-v1` (359) KEPT in chain this commit: its 4 source-reading drift tests
(plan-recovery-settlement:20, reaction-status-ownership:34, tactical-shield-settlement:16,
primer-recovery-ownership:10) need PRE-damage-settlement source. Folding it next requires a
post-trio/pre-damage fixture (`tests/fixtures/battle-pre-damage.html`) + migrating those 4 reads.
Fold scripts ready: `_s6/fold_damage.mjs` (11-patch composition) + `_s6/fold_damage.py`.

Dist byte-identical to `origin/main` (3397 files, sha256 per file); guardrails x2 38/38;
full test 19 fail = clean main (0 NEW). Progress: **57 / 179**; 122 remain.

## Status after S6-coupled-20 (mixed-damage-settlement-v1 folded — splus-unlocked mixed group complete)

`mixed-damage-settlement-v1` (359) folded: pre-applied the full 11-patch `installMixedDamageSettlement`
composition to SOURCE battle.html in exact order (MixedDamageSettlement -> LegacyCounterAndCritical ->
TeamReaction -> SupportDamage -> SupportBenefit -> SkillShield -> TacticalShield -> LegacyStatusOwnership
-> PlanRecovery -> PrimerRecovery -> ReactionStatus). Anchors sit on splus + 3q + mixed-trio output, all
now in source. Owner file KEPT unimported + tombstone (many tests import/execute its patch fns on DIST
and on a fixture). `compact-damage-floaters-v1` (361) stays in chain.

Test migration: snapshot post-trio/pre-damage source -> `tests/fixtures/battle-pre-damage.html`; the 4
source-reading drift/idempotency tests now read it: plan-recovery-settlement:20,
reaction-status-ownership:34, tactical-shield-settlement:16, primer-recovery-ownership:10. Their
idempotency-on-dist assertions are unchanged (dist byte-identical).

Dist byte-identical to `origin/main` (3397 files, sha256 per file); guardrails x2 38/38;
full test 19 fail = clean main (0 NEW). Progress: **58 / 179**; 121 remain.

The splus-unlocked mixed group (status-tick, stat-modifiers, legacy-hit-detail, damage-settlement) is
now FULLY folded. Next candidates: settlement cluster (settlement-navigation -> result-screen-contract
-> battle-settlement-consistency -> campaign-chapter-settlement), opening-loop (needs settlement-nav +
transaction-contract), return-context (coupled to campaign-scene showEnd variant).

## S6-coupled-21: fold settlement-navigation-v1 + return-context-v1 + opening-loop-v1 (61/179)

Folded all three as ONE coupled group (opening-loop's `battleMarker` edit lands on
settlement-navigation's rewritten `applyLegacyMetaWinHooks` body; the final function shape was
verified byte-exact against a real build of the ORIGINAL unfolded chain before hand-patching —
this is the probe-harness approach the prior failed attempt's handoff recommended).

Key pitfalls hit and fixed:
- `quest-system-3q-v1.mjs` (chain position ~62, far EARLIER) injects its own
  `window.__HV_MAIN_QUEST_RUNTIME_V1?.onBattleResult?.(payload);` guarded by a whole-file
  `includes()` check. A naive pre-apply of settlement-navigation's rewrite (without opening-loop's
  later edit also applied) leaves that literal ABSENT from the final body, so quest-system-3q
  re-injects a stray duplicate — breaking every downstream owner's exact-count anchor assertions.
  Fix: fold settlement-navigation + opening-loop TOGETHER so the final body already contains the
  literal (opening-loop's injected call IS the one quest-system-3q's guard is checking for).
- `afk-chest-runtime-v1.mjs` (unfolded, build-time, chain position ~107) mutates the SAME
  `showScreen` tail marker (`ST.screen=name; playBgm(desiredBgm(name)); }`) that return-context-v1
  also appends to. Pre-applying return-context's append to source steals afk-chest's anchor
  (afk-chest throws "router boundary must occur once"). Fix: leave the tail marker UNCHANGED in
  source; retain a tiny build step right after `afk-chest-runtime-v1` that does ONLY the
  `afterScreenChange` append (see build-static.mjs comment "Return context tail hook").
- `transaction-contract-v1.mjs` (unfolded, chain position ~106) ALSO anchors on
  `function levelUpHero(` to inject its own module source — the SAME anchor opening-loop-v1 uses
  for its core module + `exposedCore`. Baking opening-loop's core directly into source there
  collides with transaction-contract's injection (dist drift at that exact point, confirmed via
  sha256 diff). Fix: extract opening-loop's core+exposedCore block as
  `src/ui/folded/opening-loop-core-body.js` and install it as a tiny retained build step
  immediately after `transaction-contract-v1.mjs` runs (same reasoning: anchor ownership order).
- The three owners' runtime `<script>` blocks (`samkok-r08-settlement-navigation`,
  `samkok-r04-return-context`, `samkok-r10-opening-loop`) cannot be baked into source's static
  `</body>` either — later UNFOLDED body owners (afk-chest, forge-item-assets) still append there
  at build time and would land AFTER them, drifting dist. Fix: committed as one exact fragment
  `src/ui/folded/settlement-return-opening-body.html` (extracted verbatim from a real build) and
  installed via `installFoldedFragment` at the OLD chain position (between forge-item-assets and
  qa-full-access-v1), exactly like prior `installFoldedFragment` folds.
- 3 build-chain-order tests (`settlement-navigation.test.mjs`, `return-context.test.mjs`,
  `opening-loop-contract.test.mjs`) asserted literal `await import('./X-v1.mjs')` chain-order
  strings; updated to assert the tombstone-comment position instead (pattern from prior S6-coupled
  folds' test migrations).

GATE: Dist byte-identical to `origin/main` build (3397 files, sha256 per file, verified via a real
build of HEAD run side-by-side); guardrails x2 = 38/38 both runs; full `npm test` 0 NEW fails vs the
19-name baseline (ASCII-normalized; the only extra name seen —
"build preserves dimensions and all visible RGBA pixels without touching original" in
`tests/loading-lossless.test.mjs` — is a reproducible Windows temp-dir `EPERM` on `rmSync` cleanup,
100% unrelated to this fold, confirmed flaky by re-running that single test file twice in isolation);
mojibake count unchanged (12 in index.html, 27 in battle.html, identical before/after — pre-existing,
not introduced).

Progress: **61/179**. settlement-navigation-v1, return-context-v1, opening-loop-v1 all FOLDED.
Remaining from the original coupled-cluster note: settlement cluster proper (settlement-navigation ->
result-screen-contract -> battle-settlement-consistency -> campaign-chapter-settlement) — note
settlement-navigation itself is now folded, so this is really result-screen-contract ->
battle-settlement-consistency -> campaign-chapter-settlement, which still anchor on EACH OTHER's
output in strict order and remain coupled canonical index.html rewriters. Recommend the SAME
probe-first approach (build the original chain, snapshot the exact target function/script bodies,
diff-verify before hand-patching) for that trio next.

## S6-coupled-22: investigated result-screen-contract trio, DEFERRED (no fold, still 61/179)

Built the probe harness (instrumented build-static.mjs around the 3 `install*(root)` calls) and
confirmed real diffs: `result-screen-contract-v1.mjs` (118) is 208 lines, 3 exported patch functions
(`patchResultBattle`/`patchResultHost`/`patchCampaignResultContinuation`), touches BOTH index.html
AND battle.html, swaps a full embedded `src/ui/result-actions-runtime.js` into battle.html's
`m0-p0-result-action-owner-v1` script block (+4350 B there), plus ~15 sequential literal/regex edits
(+4817 B in index.html). `battle-settlement-consistency-v1` (142, +1491 B) anchors on TEXT this owner
injects; `campaign-chapter-settlement-v1` (143, +3853 B cumulative) anchors on TEXT
battle-settlement-consistency injects — confirmed 3-deep sequential coupling, same growing
`applyLegacyMetaWinHooks` function across both files. Only 1 lightweight test touches any of the
three (`tests/result-reward-icons.test.mjs`) — under-tested, so a bad fold here is a bigger silent-risk
than the splus/mixed groups were.

Decision: deferred, no code committed (instrumentation reverted, tree clean). This is a genuinely
foldable but LARGER/riskier unit than the settlement-navigation/return-context/opening-loop trio that
already used the full ~35 min budget. Needs a dedicated ~45-60 min slice treating
result-screen-contract like the splus-runtime hybrid fold (in-place literal edits + one large fragment
for the embedded runtime script), not a simple literal patch. Progress unchanged: **61/179**. S6 is
NOT at a safe/complete limit — this trio remains the clearest next foldable unit.

## S6-coupled-24 (FINAL attempt, executed per prior handoff): KEEP-IN-CHAIN, still 61/179

Executed (not re-diagnosed) the documented hybrid-fold steps: re-added the env-gated `HV_S6_PROBE`
snapshot instrumentation at the 3 `install*(root)` call sites, ran a real
`HV_S6_PROBE=1 node scripts/build-static.mjs`, and diffed pre/post `battle.html`/`index.html` with a
line-based `difflib` script (char-based diffing on files this large was too slow to finish in-budget;
line-based completed in seconds and matched the documented ~15-edit shape: 14 diff blocks in
battle.html, 23 in index.html). Confirmed the exact CSS block, the `renderResultRewards` helper, the
`publishBattleResult`/`postToHonVietHost`/`continueFromBattleResult` edits, the `__HV_BATTLE_RESULT_API`
retry() addition, and the full click-owner rewrite verbatim from the ground-truth snapshot — exactly
as the handoff described.

Applying the first ~8 of the ~15 edits to source `battle.html` verbatim succeeded cleanly (CSS block,
`postToHonVietHost` return/try-catch rewrite, `continueFromBattleResult`, player/enemy `archetype`
field, early `resultPublished` delete+move, `__HV_BATTLE_RESULT_API.retry()`) — source text matched
the pre-snapshot context at those anchors once accounting for a few small deltas caused by
*unfolded, build-time-only* owners that run between source and the `result-screen-contract-v1` call
site (`campaign-reference-flow-v1.mjs` adds the `action="confirm"` param later; `qa-full-access-v1.mjs`
adds `qaReturnToken` later) — these were correctly treated as "apply to source without that owner's
addition; it reappears at build time" and matched the actual source text once adjusted.

**Blocking finding**: the `show(victory,snap)` function (which `renderResultRewards` must be spliced
into) is COMPLETELY DIFFERENT between source and the point in the chain where
`result-screen-contract-v1` actually runs. By the time this owner executes, several earlier unfolded
build-time owners (`runtime-result-actions-v5.mjs`, `campaign-reference-flow-v1.mjs`,
`luc-anh-runtime-patch.mjs`, `qa-full-access-v1.mjs`, and more) have already rewritten `show()`'s
entire body multiple times — adding a `luc_anh`-specific idle-canvas branch, rewriting the confirm/
next button `onclick` handlers inline (duplicating logic the result-screen-contract trio's click-owner
rewrite is meant to replace), and renaming `data-nav="campaign"` to `data-nav="daily"` in one spot.
None of this is visible from reading `result-screen-contract-v1.mjs`'s source-level `once()` anchor
(`root.querySelectorAll('canvas.irv-hero').forEach(c=>paintHero(c,m));root.querySelectorAll('[data-nav]')...`)
in isolation — that literal anchor does not exist verbatim in current source at all, only after 4+
other unfolded owners have run. Hand-patching source to splice `renderResultRewards(snap)` in would
require ALSO folding `runtime-result-actions-v5`, `campaign-reference-flow-v1`, and
`luc-anh-runtime-patch` first (none attempted this session — out of scope/budget), or the resulting
dist would diverge from byte-identical the moment those owners' build-time rewrites hit a `show()`
body that no longer matches their own anchors.

This reconfirms and extends S6-coupled-22/23's finding: the coupling for this trio is not just
3-deep sequential (result-screen-contract → battle-settlement-consistency → campaign-chapter-settlement)
but ALSO depends on a *separate* 4+ owner chain that rewrites the exact function
`result-screen-contract-v1` patches (`show()`/`patchResultBattle` target). Folding it safely needs
that whole upstream cluster folded first — a materially larger undertaking than a single dedicated
slice.

**Reverted cleanly**: `git checkout -- battle.html index.html scripts/build-static.mjs`; removed
scratch `_s6/`. Working tree confirmed clean. No commits, nothing pushed, PR #511 unchanged, main
untouched.

**Decision (this is the designated FINAL attempt for this trio per task closure rule)**: marking
`result-screen-contract-v1`, `battle-settlement-consistency-v1`, and `campaign-chapter-settlement-v1`
as **KEEP-IN-CHAIN** — not folded into source, left as active build-time owners in
`scripts/build-static.mjs`. Reason: result-screen-contract-v1's patch target (`show()` in battle.html)
is rewritten by 4+ other still-unfolded build-time owners between source and this owner's call site,
so a verified byte-identical hand-patch is not achievable without first folding that whole upstream
cluster (`runtime-result-actions-v5.mjs`, `campaign-reference-flow-v1.mjs`,
`luc-anh-runtime-patch.mjs`, `qa-full-access-v1.mjs`, possibly more) — out of scope for a single
dedicated session. The two downstream owners (`battle-settlement-consistency-v1`,
`campaign-chapter-settlement-v1`) are individually small/mechanical but cannot be folded independently
since their anchors only exist in result-screen-contract-v1's dist output.

Progress final: **61/179**. S6 marked **FOLD-COMPLETE-AT-SAFE-LIMIT** in `docs/project-memory.md` —
see that entry for the full kept list with reasons. Branch `refactor/s6-coupled-folds`, PR #511 draft
unchanged, main untouched.

## 2026-12-08 — S6-deeper-1: folded `qa-full-access-v1` (PR #511 was merged; new branch `refactor/s6-deeper-folds`)

- Owner approved digging deeper past the FOLD-COMPLETE-AT-SAFE-LIMIT closure. Started a fresh
  branch `refactor/s6-deeper-folds` from merged `origin/main` (26c4deaf). Re-verified the upstream
  "show() rewriter" cluster blocking the result-screen-contract trio: of the 4 named owners
  (`runtime-result-actions-v5`, `campaign-reference-flow-v1`, `luc-anh-runtime-patch`,
  `qa-full-access-v1`), 2 were ALREADY folded in earlier sessions (`runtime-result-actions-v5` in
  S6h, `luc-anh-runtime-patch` in an earlier S6a/b pass) and not imported by `build-static.mjs`
  anymore — only `campaign-reference-flow-v1.mjs` and `qa-full-access-v1.mjs` remain as live
  build-time owners in that cluster.
- Folded `qa-full-access-v1.mjs` (hard, 225 lines): its only dynamic content is a 20-item equipment
  catalog computed at build time from `src/domain/equipment/item-assets.mjs` — same registry the
  owner read, so it is static per-build. Extracted the exact runtime (style+script, catalog JSON
  inlined) into `src/ui/folded/qa-full-access-v1-body.html`, installed via `installFoldedFragment`
  at the same old chain position (`</body>` append, same spot `index.replace('</body>', runtime)`
  used). The owner's one `battle.html` edit (`qaReturnSuffix` on the direct-return
  `location.replace`) applied in-place to source `battle.html` at the unique
  `location.replace("index.html?hvBattleReturn=1");` anchor. Owner file kept unimported (tests
  read/execute it on dist).
- Verify: `rm dist; node scripts/build-static.mjs` → `dist/battle.html` sha256 byte-identical to
  pre-fold baseline; `dist/index.html` byte-identical after adding the fragment's missing trailing
  `\n` (matches the owner's `runtime + '\n</body>'` insertion exactly). `npm run test:guardrails`
  38/38 passed. `npm test` full suite: only 2 failing test names
  (`real legacy resolver gives skill guard to caster plus teammate, ultimate to all living friends`,
  `replacement plan covers six states, shield, all legacy VFX and both idle consumers`) — both are
  in the documented 19-item baseline fail list (`C:\lt\pr487-vs-main-fails.txt`); **0 NEW failures**.
- Progress: **62/179**. `campaign-reference-flow-v1.mjs` remains the last live owner in the
  show()-rewriter cluster; not yet attempted this session.

## 2026-12-08 — S6-deeper-2: folded `campaign-reference-flow-v1` — upstream cluster now empty (63/179)

- Folded the last live owner in the show()-rewriter cluster. All 4 edits applied in-place:
  (1) `index.html` partial-squad guard `if(fill && !out.length)`; (2) `startChapter`'s
  `runBattle` callback gets `resultAction` param, "next"-gated continue/navTo, "đã mở" toast copy,
  `autoContinue:resultAction==="next"`; (3) the top-level `consumeBattleReturn` mobile-fallback
  bridge gets the identical `payload.resultAction`-gated branch; (4) `battle.html`
  `publishBattleResult(resultAction)`, `resultAction` field on the published payload,
  `__HV_BATTLE_RESULT_API.publish(action)`.
  The owner's 4th edit originally targeted the `api?.publish?.()` call inside
  `qa-result-actions-v4`'s generated bridge, but that text no longer exists verbatim at the
  owner's old chain position — `m0-p0-runtime-repair-v1.mjs` (still live, runs earlier) now REPLACES
  both `qa-result-actions-v2`/`v4` bridges with its own `m0-p0-result-action-owner-v1` script and
  calls `api?.publish?.()` there instead. Folded that 4th edit directly into
  `m0-p0-runtime-repair-v1.mjs`'s own template (`api?.publish?.(action)`) rather than trying to
  patch dead text — this is the correct fold target since it's the function call that actually
  reaches dist today.
- Consumer fixture migrated in the same commit: `tests/transaction-command-audit.test.mjs` reads
  `src/domain/transaction/command-audit.mjs`'s `L03A_COMMAND_INVENTORY` sourceMarkers for
  `campaign.start`, which asserted the literal `endChapter({referenceLoop:true,autoContinue:true})`.
  Updated to `endChapter({referenceLoop:true,autoContinue:resultAction==="next"})` to match the new
  source text; test passes standalone and in the full suite.
- Verify: `rm dist; node scripts/build-static.mjs` → first attempt showed index.html NOT
  byte-identical (added a now-unused `resultAction` function param that the real owner's edit never
  added — payload.resultAction is read from the outer closure, not passed as a param); reverted that
  extra param, rebuilt → `dist/index.html` AND `dist/battle.html` byte-identical to pre-fold baseline
  (sha256 verified, same file count). `npm run test:guardrails` 38/38. Full `npm test`: 18 failing
  names (1 fewer than the prior run's 19 — `Đình Lôi binds all fourteen authored asset layers` did
  not fail this time, not a regression) all ASCII-normalize-matching the 19-item baseline
  (`C:\lt\pr487-vs-main-fails.txt`), plus 1 confirmed Windows temp-dir `EPERM` flake
  (`tests/loading-lossless.test.mjs`, `rmSync` on a Temp dir another process briefly held) explicitly
  allowed by the task's gate. **0 NEW failures.**
- Progress: **63/179**. The 4-owner upstream show()-rewriter cluster
  (`runtime-result-actions-v5`, `luc-anh-runtime-patch`, `qa-full-access-v1`,
  `campaign-reference-flow-v1`) is now FULLY FOLDED — 0 remaining live owners. Next candidate:
  re-attempt the `result-screen-contract-v1` → `battle-settlement-consistency-v1` →
  `campaign-chapter-settlement-v1` trio now that `show()`'s upstream rewrite chain has stabilized
  (per the original S6-coupled-24 closure note, this was the blocking prerequisite). Also worth a
  quick re-check of `ios-audio-unlock-patch.mjs` (inventory row 258 already notes it becomes
  foldable once `luc-anh-runtime-patch` is inline, which is now true).

## 2026-12-08 — S6-deeper-3: result-screen-contract `battle.html` half folded + verified OK; `index.html` half hit a NEW anchor mismatch, reverted (still 63/179)

- Confirmed via diff that source `battle.html`'s `show(victory,snap)` now matches the owner's
  mid-chain pre-fold snapshot almost exactly (only an unrelated earlier `data-nav="daily"` vs
  `"campaign"` difference, not part of this trio) — the upstream cluster fold in S6-deeper-1/2
  did stabilize `show()` as predicted. Applied `patchResultBattle`'s edits to source `battle.html`
  directly and verified each against the pre/post snapshots saved during the S6-deeper-2 session
  (`_s6/pre-rsc-battle.html`, `_s6/post-rsc-battle.html`, scratch/untracked): `resultPublished`
  delete+move+retry() API addition, `continueFromBattleResult` EMBEDDED branch, postMessage
  return-true + setItem throw + location.replace return-true, `archetype` field on both
  player/enemy snapshot maps, `staticRewards` → `${renderResultRewards(snap)}` swap +
  `renderResultRewards` helper insertion before `show()`, the `hv-result-settlement-v2` CSS block
  before `</head>`, and removing the dead `root.querySelectorAll('[data-nav]')...` click-wiring
  line (replaced by the embedded `result-actions-runtime.js` which already owns clicks via event
  delegation on `#integratedResultV6`). Folded `m0-p0-runtime-repair-v1.mjs`'s own
  `m0-p0-result-action-owner-v1` template to embed `src/ui/result-actions-runtime.js` verbatim
  instead of its inline mini-handler (verified byte-identical to the file already committed in
  S6-deeper-2's prep). This `battle.html`-only half worked cleanly with every anchor matching
  exactly once.
- **Blocked on the `index.html` half** (`patchResultHost` + `patchCampaignResultContinuation`,
  chained in `installResultScreenContract`): ran the actual patch functions programmatically
  against source `index.html` (not hand-transcribing — using the real exported functions from
  `result-screen-contract-v1.mjs` to guarantee exact `once()` semantics) and hit a genuine anchor
  miss on the SECOND edit: `patchResultHost`'s target
  `const settlement = applyLegacyMetaWinHooks(payload);\n    if(payload.win && !settlement?.ok){...}\n    const callback`
  does not exist anywhere in source — source still has the OLD unassigned
  `applyLegacyMetaWinHooks(payload);\n    const callback = activeBattle.onEnd;` shape (no
  `settlement` variable, no early-return guard). The FIRST edit (`beforeProgress`, which is
  supposed to CREATE the first `const settlement = ...` occurrence near
  `relationshipBattleProgress`) ran successfully with 0 errors — but produced a different
  shape than the second edit's anchor expects, meaning `host.indexOf` is finding exactly one
  match for edit 1 yet edit 2's longer anchor (which should now match the text edit 1 just wrote)
  doesn't match byte-for-byte. This indicates the mid-chain dist snapshot used for `beforeProgress`
  was captured from a *build-time* state where some OTHER still-live host-patching owner already
  ran between `campaign-reference-flow-v1`'s old call site and `installResultScreenContract`'s —
  i.e. there is a 5th participant in this coupling that was not previously identified, most likely
  one of the still-unfolded `account-gear-v1`/`transaction-contract-v1`/similar `index.html`-body
  owners that also touch `applyLegacyMetaWinHooks`'s call site shape. Needs a FRESH probe
  (snapshot immediately before `installResultScreenContract(root)` in a clean build, not reusing
  the S6-deeper-2 session's now-stale snapshots) to identify exactly which owner introduces the
  `const settlement =` assignment shape before this edit should run.
- **Reverted cleanly**: `git checkout -- battle.html scripts/m0-p0-runtime-repair-v1.mjs index.html`.
  Tree confirmed clean at `657e8f91`. No commits, nothing pushed beyond the already-landed
  62/179 and 63/179 folds; PR #512 unchanged; main untouched.
- **Decision**: `result-screen-contract-v1`, `battle-settlement-consistency-v1`,
  `campaign-chapter-settlement-v1` remain **KEEP-IN-CHAIN** for this session — the `battle.html`
  half is now confirmed foldable (verified anchors, no gate run yet since the `index.html` half
  must land in the same commit per the coupled-fragment rule), but the `index.html` half needs a
  fresh dedicated probe to find the 5th coupling participant before attempting again. Progress
  stays **63/179**. Scripts: `_s6/fold_rsc_battle.mjs` and `_s6/fold_rsc_index.mjs` (both
  scratch/untracked, kept locally for the next session to reuse the verified `battle.html` half
  directly) demonstrate the exact edit sequence; the `battle.html` application can be re-run
  as-is next time with high confidence, only `index.html` needs further diagnosis.

## S6-deeper-6: skill-kit-runtime-v1 folded (64/179), master-plan written

See docs/s6-master-plan.md for the full core-cluster MASTER FOLD ORDER (quest-system-3q-v1 ->
save-contract-v1 -> transaction-contract-v1 -> player-progress-v1 -> result-screen-contract-v1
trio) and KEEP-IN-CHAIN list. skill-kit-runtime-v1.mjs (104) folded: source-anchor edits moved
into index.html verbatim (confirmed present in bare source, no upstream dependency); head
runtime script kept as a tiny retained build step exporting buildHeroSkillKitRuntimeScript().
Dist byte-identical (3397 files), guardrails 38/38 x2, npm test 19/19 baseline match 0 NEW.
Commit 0fab1264. Progress 63 -> 64/179.


## S6-deeper-7: quest-system-3q-v1 folded (65/179)

- Finished the mid-fold left by the S6-deeper-6 worker (rate-limited mid-gate): uncommitted
  index.html (+381 lines) + build-static.mjs (import removed) edits were verified and gated,
  not reverted.
- Owner's 5 edits: (a) +373-line hv-main-quest-v1-runtime IIFE before first `</script>`,
  (b) hv-main-quest-v1-style block before `</head>`, (c) battle-result call site, (d) daily-render
  call site, (e) hub-render call site. a/b/d/e folded verbatim into source index.html; (c) was an
  idempotent SKIP - the call site already exists in source inside `if (!transaction.duplicate)`
  (folded earlier with the transaction/opening-loop cluster; the owner's includes()-guard sees it).
- FULL literal fold, no retained build step: the IIFE embeds an export-stripped verbatim copy of
  src/domain/quest/main-quest.mjs. Drift rule (refresh the literal when the module changes) is
  documented in AI-HANDOFF.md. tests/battle-reward-save-consistency.test.mjs extracts the runtime
  section from dist by content anchors - unaffected (dist byte-identical).
- Earlier master-plan speculation about a "viewport meta change" and "3 head slot comments" was
  inaccurate - no such edits exist in the owner; master plan corrected.
- GATE: npm run build OK; dist BYTE-IDENTICAL 3397/3397 files, 0 diffs (sha256 walk,
  C:/lt/s6-quest-gate/base vs folded); guardrails x2 = 38/38; npm test 2990 tests, 19 fail =
  18 stable baseline + 1 confirmed Windows temp-dir EPERM flake (loading-lossless.test.mjs:19,
  EPERM on %TEMP%/hv-lossless-*), while flaky baseline "Dinh Loi binds all fourteen authored
  asset layers" PASSED this run -> 0 NEW; mojibake no increase (4 A-tilde + 8 A-circ pre-existing).
- Commit e5300d0a (fold + AI-HANDOFF.md migration, same commit). Progress 64 -> 65/179.
- NEXT: save-contract-v1 (chain 105). All 6 anchors confirmed present VERBATIM in source
  index.html (count=1 each): SAVE_KEY marker, `return { v:1, codes:`, `function migrateSave(p){`,
  single-line `function loadSave(){` (474 chars), single-line `function persist(){` (168 chars),
  import-guard line. SAVE_SCHEMA_VERSION/validateSaveObject absent from source (module not yet
  embedded). Direct fold likely; byte-identical gate is the arbiter.

## S6-deeper-8: save-contract-v1 folded (66/179)

- Direct fold (no probe needed): all 6 anchors confirmed present VERBATIM in source index.html
  (count=1 each) by C:/lt/s6-quest-gate/audit-save-anchors.mjs; loadSave/persist were single-line
  (474/168 chars); save module not yet embedded. Applied the owner's EXACT logic to source via a
  retargeted scratch copy (prep-source-fold.mjs swaps dist path -> source), +213/-5 lines.
- Import removed from build-static.mjs; S6-fold marker comment at the old chain position
  (immediately before transaction-contract-v1). Owner file KEPT unimported (tests read/execute
  src/domain/save/save-contract.mjs directly).
- Test fixture migrated SAME commit: tests/transaction-contract.test.mjs 'static build wires the
  contract...' - save-contract import assertion replaced with S6-fold marker match + doesNotMatch
  on the import; transaction import assertion kept (still live until next fold).
- GATE: build OK; dist BYTE-IDENTICAL 3397/3397 vs canonical base (C:/lt/s6-quest-gate/base);
  guardrails x2 38/38 - first attempt hit ENOSPC (disk 21MB free); freed 3.6GB by deleting spent
  quest-folded + s6-quest-fold-dist snapshots, re-ran clean (round1 37/38 was ENOSPC residue,
  rounds 2+3 both 38/38); npm test 2990 tests 19 fail = 18 stable baseline + 1 confirmed Windows
  temp-dir EPERM flake (loading-lossless, hv-lossless-Ps2B7t), flaky baseline 'binds all fourteen'
  passed -> 0 NEW; mojibake no increase (4A-tilde+8A-circ).
- Commit cae8d61e. Progress 65 -> 66/179.
- NEXT: transaction-contract-v1 (106). Anchor audit done (audit-transaction-anchors.mjs): all
  markers count=1, helper absent, level/quest/mail patterns match, all boundaries unique. The
  '/* Samkok E10/E11:' end-marker is CREATED by the owner's own earlier partyRuntime insertion
  (src/ui/party-command-runtime.js line 1) - sequential run against source works. Migration list
  (4 fixtures): transaction-contract.test.mjs import assertion; settlement-navigation.test.mjs:9,
  return-context.test.mjs:58, opening-loop-contract.test.mjs:251 - all use
  build.indexOf("await import('./transaction-contract-v1.mjs');") as ordering reference ->
  replace with build.indexOf('S6-fold: transaction-contract-v1'). Retained opening-loop tiny build
  step anchors on 'function levelUpHero(' PREFIX which survives the rewrite
  (newLevel starts 'function levelUpHero(id,commandId){') - no anchor migration expected.

## S6-deeper-9: transaction-contract-v1 KEEP-IN-CHAIN (command-audit contract conflict); 66/179 holds

- Attempted a full byte-exact fold of transaction-contract-v1 (106) into source index.html via a
  retargeted scratch copy (fold-transaction-source.mjs): +1197/-46 lines, all owner guards passed.
- HYBRID head-order fix discovered + applied: the owner's <style id="samkok-forge-confirm-style">
  </head> insertion must install AFTER build-time head fragments (hero-roster ~85, hero-detail-tabs
  ~90, skill-kit 104) and BEFORE later head owners (player-progress 314). Placing it in source head
  reordered it before those fragments (dist diff: same length 2854074, pure relocation). Fix:
  extract the 685-char style block to src/ui/folded/samkok-forge-confirm-style.html and install via
  installFoldedFragment(root,{fragment,id:'samkok-forge-confirm-style',at:'head'}) at the old chain
  position. After fix: dist BYTE-IDENTICAL 3397/3397, guardrails x2 38/38, mojibake flat.
- BUT npm test = 23 fail / 5 NEW (4 real): transaction-command-audit.test.mjs L03a,
  transaction-level-up-integration.test.mjs L03b, transaction-quest-claim-integration.test.mjs L03c,
  + a live-commands-frozen test. ROOT CAUSE: src/domain/transaction/command-audit.mjs
  (auditCommandInventory) scans SOURCE for PRE-transaction markers (function levelUpHero(id),
  P.heroes[id].level++, function questProgress(type,amt), function claimQuest(id), claimMail(id),
  forge entrypoints, if(ch)persist()). The fold rewrites those exact markers -> audit ok=false,
  11 MISSING_SOURCE_MARKER + 1 MISSING_ENTRYPOINT, verifiedCommandCount 23->12, opening.orderValid
  false, atomicity 'unverified'. L03a/b/c pin the bare pre-transaction source (not-atomic,
  receipt:none, claimQuest(id), clanAddXp(5), const r=levelUpHero(id);...).
- DECISION: this is a DOMAIN-CONTRACT redesign (migrate command-audit.mjs to post-transaction forms
  + flip L03a/b/c guards), NOT a mechanical anchor/fixture migration, and would weaken a protective
  guard. Out of scope for a byte-exact fold. REVERTED cleanly (git checkout -- index.html
  build-static.mjs + 4 test fixtures; removed the fragment + tmp audit script). Tree clean;
  rebuild byte-identical to canonical base confirms exact revert. transaction-contract-v1 stays
  KEEP-IN-CHAIN. The 4 fixture migrations + opening-loop anchor migration were prepared and correct
  but insufficient without the command-audit redesign.
- ALSO FOUND: player-progress-v1 (314) dry-run FAILS at line-11 anchor
  'const stageIndex = replay ? 0 : ... Number.isFinite(raw) ...' which is produced by
  afk-chest-runtime-v1 (121) embedding src/domain/campaign/campaign-view.mjs:85. afk-chest is STILL
  IN CHAIN (earlier master-plan "already folded" note was wrong). player-progress also needs
  transaction output (txOptions anchor) -> doubly blocked.
- GATE TOOLING NOTE: test:guardrails reads dist DIRECTLY (no rebuild). After Move-Item dist <snapshot>
  for compare-dist, dist is ABSENT -> guardrails serve 404 -> "login screen did not appear" (NOT a
  browser flake). ALWAYS npm run build before test:guardrails if dist was moved. test-gate3.py
  auto-detects CP437-mojibake logs; loading-lossless EPERM = confirmed Windows temp-dir flake.
- Progress holds 66/179. Next: afk-chest-runtime-v1 (121, dry-run first) and result-screen trio
  battle.html half (independently foldable); transaction needs a dedicated command-audit slice.

- 2026-12-08 S6-deeper-10: afk-chest-runtime-v1 (121) FOLDED, cumulative 121/179. First real
  build+diff caught the dry-run's head/body-append bug (wrong order inside the shared anchor) --
  fixed via fragment files + `installFoldedFragment` at the original chain position instead of a
  literal source append. dist byte-identical (3062 files, 0 changed), guardrails 36/38 same on
  both sides (2 pre-existing flakes), npm test 0 failures. Commit 26e42806 on
  refactor/s6-deeper-folds (pushed). This unblocks the player-progress-v1 (314) dependency noted
  above (afk-chest's campaign-view.mjs embed anchor is now folded, not a separate in-chain owner).
  See docs/project-memory.md 2026-12-08 S6-deeper-10 entry for full detail.
