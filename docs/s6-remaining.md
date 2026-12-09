# S6 remaining chain — definitive endgame map (2026-12-09, s6/core-chain @ ab4e9700)

Ground truth: the ORIGINAL 179-script chain = the 179 unique `import('./...mjs')` patch scripts in
`scripts/build-static.mjs` at `f95f0272`. `docs/s6-folded-list.md` has 150 folded rows (148 import
removals + 2 retained-import hybrids). Official count **150/179**.

- Remaining to fold: **29** scripts.
- Still imported but counted folded (hybrid builders): **2** (`skill-kit-runtime-v1`, `splus-runtime-v1`),
  so the chain still executes **31** of the original 179.
- Folded since the first map: `legacy-fixed-vfx-v1` / `core-screen-polish-v1` / `custom-alpha-runtime`.
- Sources: `conflict-graph-20261209.json`, `k1-blocked-reasons.md`, `p4-list.md`, P4 KEEP-15 audit
  in `docs/project-memory.md`, pass 20/26/27/28 notes.

## Category totals

| category | count |
|---|---|
| K2 roster-registration | 5 |
| roster-hero (K1 strict roster) | 4 |
| K1-blocked | 5 |
| P4-KEEP | 11 |
| hybrid builder (counted folded, still imported) | 2 |
| WAITING_ASSET stub | 4 |
| **total still imported** | **31** (29 unfoldable + 2 hybrids) |

No script is a verified clean fold right now. The next work is the roster-hero package
(`s6/roster-heroes`, 6 heroes) and then the K2 registration cohort.

## The list

| # | script | category | status | blocker / reason |
|---|---|---|---|---|
| 1 | `owner-refresh-20261018.mjs` | P4-KEEP | keep | Asset/atlas generator (sharp, writes binary) and FIRST battle owner; nothing textual to pre-apply. |
| 2 | `ong-pho-original-png-recovery.mjs` | P4-KEEP | keep | Recovers PNG bytes from embedded streams; asset-generation class. |
| 3 | `skill-kit-runtime-v1.mjs` | hybrid builder | counted folded | Retained named import `buildHeroSkillKitRuntimeScript`; patch already folded (0fab1264). |
| 4 | `forge-item-assets-v1.mjs` | P4-KEEP | keep | Body owner + head appends; later unfolded body owners still append after it. |
| 5 | `splus-runtime-v1.mjs` | hybrid builder | counted folded | Retained builder `buildSplusRuntime`; S+ runtime patch folded (c16ed170). |
| 6 | `campaign-fixed-slots-v1.mjs` | P4-KEEP | keep | Pure verification guard (asserts slot-honor strings); removing it weakens an assertion. |
| 7 | `summon-runtime-v1.mjs` | K1-blocked | blocked | Modified non-idempotently by `summon-showcase-assets-v1`; both must migrate in one commit. |
| 8 | `lanes/tkt-0070-campaign-foes-a.mjs` | WAITING_ASSET stub | no-op | Empty lane stub waiting for art; nothing to fold. |
| 9 | `lanes/tkt-0071-campaign-foes-b.mjs` | WAITING_ASSET stub | no-op | Empty lane stub waiting for art; nothing to fold. |
| 10 | `lanes/tkt-0072-campaign-foes-c.mjs` | WAITING_ASSET stub | no-op | Empty lane stub waiting for art; nothing to fold. |
| 11 | `lanes/tkt-0073-npc-busts.mjs` | WAITING_ASSET stub | no-op | Empty lane stub waiting for art; nothing to fold. |
| 12 | `campaign-mobile-atlas-v1.mjs` | P4-KEEP | keep | Generates campaign-lite webp variants at build. |
| 13 | `campaign-preparation-idle-v1.mjs` | K1-blocked | blocked | Generates preparation-idle webp pages + packs JSON consumed by `summon-showcase-assets-v1`; STRICT_ROSTER. |
| 14 | `battle-persistent-pages-v1.mjs` | K1-blocked | blocked | Asset generator: sharp pages + `dist/battle-persistent-packs.json` (~20 MB JSON + atlas pages); needs committed pages + drift rule. |
| 15 | `battle-enemy-cell-cleanup-v1.mjs` | P4-KEEP | keep | Sharp asset processor (hash-guarded source webp, derived isolated page) + URL rewrite. |
| 16 | `ky-van-runtime-v1.mjs` | roster-hero | in flight | Being folded on `s6/roster-heroes` (do not merge until complete); host/router needs the campaign-scene relocation. |
| 17 | `tieu-phong-runtime-v1.mjs` | roster-hero | in flight | Same package / sequence. |
| 18 | `tich-dao-runtime-v1.mjs` | roster-hero | in flight | Same package / sequence. |
| 19 | `hong-thuong-runtime-v1.mjs` | roster-hero | in flight | Same package / sequence. |
| 20 | `loading-lossless-v1.mjs` | P4-KEEP | keep | Generates lossless webp icons/backgrounds at build; duplicate-input guard only. |
| 21 | `summon-showcase-assets-v1.mjs` | K1-blocked | blocked | Reads dist-only `preparationIdlePacks` + writes 11 webp + poster map; nothing source-anchored. |
| 22 | `co-nuong-main-integration.mjs` | K2 roster-registration | blocked | Rewrites the `OFFICIAL_ROSTER` registration array; must fold as one cohort with authored-hero-install/hero-doctor. |
| 23 | `be-an-integration.mjs` | K2 roster-registration | blocked | Same `OFFICIAL_ROSTER` registration cohort (also one of the 6 roster heroes). |
| 24 | `authored-hero-install.mjs` | K2 roster-registration | blocked | KEEP-last roster registration: inserts the final scene `Object.assign` after every roster owner; needs the cohort. |
| 25 | `hero-doctor.mjs` | K2 roster-registration | blocked | Verification guard over the marker `authored-hero-install` writes; moves only with that owner. |
| 26 | `ios-atlas-budget-v1.mjs` | K1-blocked | blocked | `-20275200` suffix is produced by `battle-persistent-pages-v1`; can fold only with/after that generator (ordering 549 -> 679). |
| 27 | `campaign-farm-attack-specs-v1.mjs` | P4-KEEP | keep | Scans shipped runtime-meta + atlas provenance; asset-generation class. |
| 28 | `dinh-loi-mobile-atlas-v1.mjs` | P4-KEEP | keep | Scans atlases produced by later asset steps; an early fold would emit `{}`. |
| 29 | `hero-rarity-stars-v1.mjs` | K2 roster-registration | blocked | Rarity/star registration rides the roster cohort and hero asset metadata; STRICT roster. |
| 30 | `hub-main-city-art-v1.mjs` | P4-KEEP | keep | Rewrites a URL produced by `loading-lossless-v1`; must run after it. |
| 31 | `detail-idle-target-v1.mjs` | P4-KEEP | keep | Runs last on purpose: patches detail-idle fns rewritten by owner-refresh/authored-hero-install/be-an. |

## Endgame order (suggested)

1. Merge `s6/roster-heroes` when declared complete (6 heroes, incl. co-nuong/be-an in the K2 cohort).
2. K2 registration slice: authored-hero-install + hero-doctor + hero-rarity-stars together.
3. Generator cluster (only if committed generated assets are accepted): battle-persistent-pages
   -> ios-atlas-budget, campaign-preparation-idle -> summon-showcase-assets, summon-runtime coupled.
4. Permanent KEEP/NOOP tail stays in chain (asset builders, verification guards, WAITING_ASSET stubs).
