# Hồn Việt Autopilot Feature Backlog

## Operating contract

- Branch: `feat/combat-hero-vertical-slice`.
- Source of truth: Hồn Việt code/content only; 3Q is architecture/behavior reference, not copy source.
- Every feature: **RED test → GREEN implementation → full `npm test` → `npm run build` → static/browser smoke → review → commit/push GitHub**.
- Placeholder UI/asset is allowed during feature completion, but must be labeled and replaced later through the approved WebP atlas + metadata + manifest pipeline.
- Never push a known failing test/build/runtime error; never force-push `main`.

## Implemented baseline

- Combat Domain: BattleSession, BattleTeams, FighterState, RoundManager, MoveCtx, ActionCtx, ActionPipeline, CombatResult, SkillSystem, StatusSystem, CooldownSystem, TargetSelector, InitiativeQueue, ActionPolicy, AI Decision, BattleOutcome, ReplayProfile, BattleReport.
- Application commands: SelectCombatTarget, UseCombatAction, UpgradeHero, SaveFormation, SpendResource, MergeItem, CraftItem, EnhanceItem, EquipItem, SalvageItem, SummonHero, ClaimQuest, DailySignIn, ClaimActivityMilestone, ClaimWeeklyMilestone, ArenaMatch, ClaimGuildMission.
- Visible adapters: Hero progression, Formation/Inventory read models, Combat Report + replay event log, distinct Hub quest icon.
- Campaign critical path remains direct: Hub → Chinh chiến → current mission → saved team → auto battle → result → next mission.

## Autopilot phases

### Phase A — Combat operations

- [x] Session/round/move/action/result/outcome boundaries.
- [x] Target selection and manual Basic/Ultimate command path.
- [x] Skill/timing/status/cooldown/initiative/AI read models.
- [x] Add full typed combat event catalog and result breakdown for multi-hit/status chains.
- [x] Add combat QA inspector surface for event order and invariant violations (enable with `?qa=1`).

### Phase B — Meta-game operations

- [x] Roster, Formation, HeroProgression.
- [x] Inventory, ItemDomain, craft/enhance/equip/salvage commands.
- [x] Summon and daily/weekly quest/milestone commands.
- [x] Add deterministic save/recovery migration and schema version checks.
- [x] Add placeholder-safe Shop/Forge/Progression read models with empty/error states.

### Phase C — Modes and live-ops

- [x] ArenaMatch preflight.
- [x] Guild mission claim preflight.
- [x] Add PvE mode command/read models for Expedition, Tower and World Boss (preflight contract/adapter).
- [ ] Add GuildWar/Boss attempt preflight without online backend. (GuildWar attempt preflight is done; Boss attempt remains.)
- [x] Add season/rank reward read model while keeping settlement legacy-owned.

### Phase D — Social and presentation

- [ ] Add Mail/Inbox read model and claim command.
- [ ] Add Friend/Social command boundaries.
- [x] Result report and replay event log.
- [ ] Add placeholder-safe asset manifest slots for future character/VFX replacement.

### Phase E — Asset integration later

- [ ] Convert approved PNG sequences into versioned WebP atlases.
- [ ] Generate metadata/manifest/checksum/decodedBytes in one build.
- [ ] Run round-trip/pivot/baseline/DPR/cache QA before replacing placeholders.

## Definition of done for autopilot

A phase is complete only when its feature contracts are executable, tests are green, build is green, static/browser smoke is recorded, and the branch remains clean after push. “Feature exists” never means “all production assets are finished”; asset integration is a separate gated phase.
