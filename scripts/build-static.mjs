import { cpSync, mkdirSync, rmSync, existsSync, copyFileSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assembleLucAnhIdle } from './luc-anh-idle-asset.mjs';
import { loadHeroPresentations } from './hero-presentation-registry.mjs';
import { installFoldedFragment } from './folded-index-blocks.mjs';

const root = process.cwd();
// Validate new heroes and clip registration before producing any battle output.
loadHeroPresentations(root);
await assembleLucAnhIdle(root);
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const entries = [
  'index.html',
  'battle.html',
  'qa-dinh-loi-spacing.html',
  'qa-runtime.html',
  'skill-test.html',
  'skill-test-evidence.js',
  'ky-van-test.html',
  'tieu-phong-test.html',
  'tich-dao-test.html',
  'hong-thuong-test.html',
  'splus-lab.html',
  'battle-readiness-assets.json',
  'assets'
];

for (const entry of entries) {
  const src = join(root, entry);
  if (!existsSync(src)) continue;
  const dest = join(out, entry);
  const stats = statSync(src);
  if (stats.isDirectory()) cpSync(src, dest, { recursive: true, filter: path => !/(?:^|[\\/])assets[\\/]characters[\\/]dinh-loi[\\/](?:mobile[\\/])?skill1-(?:cast|wave|impact)-atlas\.png$/i.test(path) && !/(?:^|[\\/])assets[\\/]audio[\\/]sfx[\\/]dinh-loi[\\/]skill\.(?:m4a|wav|mp3)$/i.test(path) });
  else { mkdirSync(join(dest, '..'), { recursive: true }); copyFileSync(src, dest); }
}

// S6b: the ordered per-owner patch slots live in index.html (comments only).
// Strip them before any owner runs so dist never ships them.
for (const name of ['index.html', 'battle.html']) {
  const slotPath = join(out, name);
  const slotHtml = readFileSync(slotPath, 'utf8');
  writeFileSync(slotPath, slotHtml.replace(/<!--HV_SLOT_(?:HEAD|BODY)_\d{3}(?::[^>]*)?-->\n?/g, ''));
}

// S6-DC-P1: marker-slot contract (deep-clean audit strategy B). Modules with a
// computed head/body payload fill their own `<!--HV_BUILD:*-->` slot instead of
// anchor-matching surrounding code. A source-static marker right before
// </head>/</body> would flip dist byte order against the chain-position fragment
// installs (see the afk-chest-runtime-v1 comment below), so the marker is placed
// HERE at the module's chain position and consumed by the module in the same step.
function placeBuildMarker(file, marker, at) {
  const tag = at === 'head' ? '</head>' : at === 'body' ? '</body>' : null;
  if (!tag) throw new Error(`placeBuildMarker: unknown position ${at}`);
  const htmlPath = join(out, file);
  let html = readFileSync(htmlPath, 'utf8');
  if (html.includes(marker)) throw new Error(`placeBuildMarker: ${marker} already present in ${file}`);
  if (html.split(tag).length !== 2) throw new Error(`placeBuildMarker: ${file} must contain exactly one ${tag}`);
  html = html.replace(tag, `${marker}\n${tag}`);
  writeFileSync(htmlPath, html);
}

// S3a: the hub stylesheet is a real file now (src/ui/styles/*.css), linked from
// index.html at the exact position of the <style> blocks it replaced. Copy it
// before the patch owners run so dist always ships what the <link> points at.
if (existsSync(join(root, 'src/ui/styles'))) {
  cpSync(join(root, 'src/ui/styles'), join(out, 'styles'), { recursive: true });
}

// S6-generators: owner-refresh-20261018.mjs moved to scripts/build/owner-refresh-20261018.mjs
// (asset builder + late presentation install; same logic, same bytes).
const {buildOwnerRefreshAssets,installOwnerRefresh}=await import('./build/owner-refresh-20261018.mjs');
await buildOwnerRefreshAssets(root);

// S6-generators: ong-pho-original-png-recovery.mjs moved to scripts/build/ong-pho-original-png-recovery.mjs
// (byte-recovery generator: two known PNG bytes; original CRC + Adler32 verified).
const { buildOngPhoPngRecovery } = await import('./build/ong-pho-original-png-recovery.mjs');
buildOngPhoPngRecovery(out);
// TKT-0161: HonVietCore single-source. Keep FIRST among battle.html patches —
// it verifies the inline core equals src/domain/combat/hon-viet-core.mjs and
// stamps the block id. Do not edit rules inside battle.html; edit the module.
// S6-P4: skill-atlas-runtime-v1 folded. __HV_SKILL_ATLAS_V1 manifest block
// (luc-anh basic/skill1/ultimate from assets/characters/luc-anh/*/skill.json) and the
// Luc Anh castAnchor/hitAnchor/basic/skill1/ultimate timing constants are pre-applied
// verbatim to source battle.html. Owner KEPT UNCHANGED + unimported (no test readers).
// Drift rule: assets/characters/luc-anh skill manifests change -> re-fold same commit.
// S6-coupled: combat-domain-3q-adapter-v1 output pre-applied to source battle.html +
// index.html (probe-verified byte-exact). Owner file KEPT unimported: five tests
// read/execute its source. Do not delete it.
// S6-fold: quest-system-3q-v1's HTML edits (hv-main-quest-v1-runtime script,
// hv-main-quest-v1-style block, battle-hook/daily-render/hub-render call sites)
// are folded directly into index.html verbatim. Owner file KEPT unimported:
// tests/main-quest.test.mjs reads/executes src/domain/quest/main-quest.mjs
// directly (the owner no longer runs at build time).
// S6-fold: m0-p0-runtime-repair-v1's renderer/metadata repairs (battle idle metadata +
// drawLucAnhAtlas, result-overlay drawLucAnhIdle/show rewrites, qa-result-actions bridge
// removal, single drawBackground owner, hero-detail idle metadata + drawLucAtlasFrame +
// startLucAnhDetailIdle, result-icon PNG fallbacks) are folded directly into source
// battle.html/index.html verbatim. Owner file KEPT unimported: tests/luc-anh-idle-1080.test.mjs
// reads its template text. Drift rule: if src/domain/character/luc-anh-idle.mjs metadata
// changes, refresh the folded literals in the same commit. The two </body> appends
// (m0-p0-result-action-owner-v1 script + m0-p0-background-owner-v1 style) install here as a
// committed fragment at the old chain position (shared-anchor appends must keep chain order).
installFoldedFragment(root, { file: 'battle.html', fragment: 'm0-p0-runtime-repair-v1-body.html', id: 'm0-p0-result-action-owner-v1', at: 'body' });
// S6-coupled: summon-pool-guard-v1 folded — freeMarker guard pre-applied to source
// index.html; the exact body block installs here as a committed fragment.
installFoldedFragment(root, { fragment: 'summon-pool-guard-body.html', id: 'summon-pool-guard-v1', at: 'body' });
// 2026-09-28 meta-roll RNG seeding (Chiêu Mộ tier + pick). Keep AFTER
// summon-pool-guard (anchors on the live doSummon body). Do not edit index.html.
// S6-coupled: meta-rng-seed-v1.mjs folded — site rewires pre-applied to source index.html;
// body bootstrap committed as fragment and installed here. Owner file kept unimported
// (tests read/execute it).
installFoldedFragment(root, { fragment: 'meta-rng-seed-v1-body.html', id: 'hv-meta-rng-seed-v1', at: 'body' });
// 2026-09-28 meta-roll RNG seeding v2 (festival/bbr/forge/loot). Keep AFTER v1.
// S6-coupled: meta-rng-seed-v2.mjs folded — site rewires pre-applied to source index.html;
// body bootstrap committed as fragment and installed here. Owner file kept unimported
// (tests read/execute it).
installFoldedFragment(root, { fragment: 'meta-rng-seed-v2-body.html', id: 'hv-meta-rng-seed-v2', at: 'body' });
// S6-coupled: hero-roster-phase-a-v4.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'hero-roster-phase-a-v4-head.html', id: 'hero-roster-phase-a-v4-css', at: 'head' });
installFoldedFragment(root, { fragment: 'hero-roster-phase-a-v4-body.html', id: 'hero-roster-state-v1-js', at: 'body' });
// S6-coupled: hero-detail-tabs.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'hero-detail-tabs-head.html', id: 'hero-detail-tabs-css', at: 'head' });
installFoldedFragment(root, { fragment: 'hero-detail-tabs-body.html', id: 'hero-detail-tabs-js', at: 'body' });
// S6-coupled: star-success-fx folded. Its exact injected output is committed as
// src/ui/folded/star-success-fx-body.html. Install at the SAME chain position
// (after hero-detail-tabs): earlier body owners (summon-pool-guard, meta-rng-seed
// v1/v2, hero-roster-phase-a-v4, hero-detail-tabs) still append at the shared
// </body>, so a source-inline marker would land before them and drift dist.
{
  const starIndexPath = join(out, 'index.html');
  let starIndexHtml = readFileSync(starIndexPath, 'utf8');
  if (starIndexHtml.includes('id="star-success-fx-js"')) throw new Error('Star success FX installed twice');
  const starEnd = starIndexHtml.lastIndexOf('</body>');
  if (starEnd < 0) throw new Error('body end missing');
  const starFragment = readFileSync(join(root, 'src/ui/folded/star-success-fx-body.html'), 'utf8');
  writeFileSync(starIndexPath, starIndexHtml.slice(0, starEnd) + starFragment + starIndexHtml.slice(starEnd));
}
// S6-fold: runtime-mobile-render-sfx-v1.mjs folded. Battle body edits (playActionSound/
// playReleaseSound reroutes, Luc Anh ultimate SFX guard, 7 tone replacements, iOS native atlas
// budget, authored idleBob/rotate motion, stable reference camera, opaque backbuffer,
// transformed clear) pre-applied verbatim to source battle.html. Head appends install here at
// the old chain position: hon-viet-supplied-sfx script (audio-sfx-runtime.js embed) into BOTH
// index.html + battle.html, then stable-battle-canvas style into battle.html.
// Owner KEPT UNCHANGED + unimported (forge-combat-sfx + linh-dong-battle-scale read it).
// Drift rule: src/ui/audio-sfx-runtime.js change -> refresh mobile-render-sfx-head.html fragment.
installFoldedFragment(root, { file: 'index.html', fragment: 'mobile-render-sfx-head.html', id: 'hon-viet-supplied-sfx', at: 'head' });
installFoldedFragment(root, { file: 'battle.html', fragment: 'mobile-render-sfx-head.html', id: 'hon-viet-supplied-sfx', at: 'head' });
installFoldedFragment(root, { file: 'battle.html', fragment: 'mobile-render-battle-style-head.html', id: 'stable-battle-canvas', at: 'head' });
// S6-fold: dinh-loi-retina-portrait-v1.mjs folded (battle.html-only). Retina cell declaration
// 240/135 -> 480/270 (+ v3.26.1 marker), vertical VFX cells -> naturalWidth/8, drawReportPortrait
// authored-portrait cache runtime, and integrated paintHero MVP portrait painter pre-applied
// verbatim to source battle.html. Owner KEPT UNCHANGED + unimported (0 test refs).
// Drift rule: RESULT_PORTRAIT_SOURCES / MVP_PORTRAIT_SOURCES asset map change -> re-embed.
// Deepest prerequisite for battle-mobile-pressure (482, needs 480/270 cells) -> roster-enemies
// (519) -> roster group. Roster-unblock step 2.
// S6-fold: skill-kit-runtime-v1's source-anchor edits (heroBattleProgression,
// normalizeCombatant skillKit, battlePool skillKit) are folded into index.html/battle.html.
// The <head> runtime <script> is retained as a tiny build step here because its body embeds
// the computed HERO_SKILL_KIT_REGISTRY/VERSION/SCHEMA JSON from src/domain/hero/skill-kit.mjs.
{
  // S6-generators: skill-kit-runtime-v1.mjs moved to scripts/build/skill-kit-runtime.mjs (head-script builder).
const { buildHeroSkillKitRuntimeScript } = await import('./build/skill-kit-runtime.mjs');
  for (const file of ['index.html', 'battle.html']) {
    const htmlPath = join(out, file);
    let html = readFileSync(htmlPath, 'utf8');
    if (html.includes('id="hero-skill-kit-runtime-v1"')) throw new Error(`${file} already has skill kit runtime`);
    const matches = html.match(/<\/head>/g) || [];
    if (matches.length !== 1) throw new Error(`${file} expected one head end, found ${matches.length}`);
    html = html.replace('</head>', `${buildHeroSkillKitRuntimeScript()}</head>`);
    writeFileSync(htmlPath, html);
  }
}
// S6-fold: transaction-contract-v1's edits (receipt-contract/loadout/forge-commands module
// embeds before levelUpHero, hvReceiptForCommand/hvRunCommittedTransaction/hvApplyClanXp/
// hvNotifyClanLevelUps helpers, levelUpHero/claimQuest/claimMail rewrites, forge command
// migration to forgeRuntime, weeklyProgress/questProgress save-flag params, teamSave handler,
// forge salvage confirm dialog markup) are folded directly into source index.html verbatim.
// Owner file KEPT unimported (L03b/L03c tests now read it as a static text fixture to assert
// the folded-source shape, see command-audit.mjs migration). The forge-confirm-style </head>
// CSS block is retained as a tiny fragment install HERE at the old chain position: a
// source-inline </head> insert would land BEFORE build-static.mjs's own later head fragments
// (hero-roster-phase-a-v4, hero-detail-tabs, star-success-fx all also append at </head>),
// flipping dist byte order vs the old chain position.
installFoldedFragment(root, { fragment: 'transaction-contract-v1-head.html', id: 'samkok-forge-confirm-style', at: 'head' });
// S6-coupled: opening-loop-v1's module+exposedCore insertion retained as a tiny build step
// here (anchors on the SAME 'function levelUpHero(' marker transaction-contract-v1 just used,
// so it must run immediately after). All of opening-loop-v1's OTHER edits (battleMarker,
// journey render hook, runtime <script>) are folded into source as part of the coupled
// settlement-navigation/return-context/opening-loop group below.
{
  const indexPath = join(out, 'index.html');
  let html = readFileSync(indexPath, 'utf8');
  const heroMarker = 'function levelUpHero(';
  if (html.split(heroMarker).length !== 2) throw new Error('Opening loop core: levelUpHero marker not found exactly once');
  const openingCore = readFileSync(join(root, 'src/ui/folded/opening-loop-core-body.js'), 'utf8');
  html = html.replace(heroMarker, openingCore + '\n' + heroMarker);
  writeFileSync(indexPath, html);
}
// S6-fold: afk-chest-runtime-v1's edits are folded. The router onRoute hook (on the
// showScreen tail marker) is a direct literal edit in source index.html (order-independent).
// The campaign-scene module+CSS+runtime <script> are committed as two fragments
// (src/ui/folded/afk-chest-runtime-v1-{head,body}.html) and installed HERE via
// installFoldedFragment, at the exact old chain position — a literal </head>/</body>
// append in source would place them BEFORE/AFTER every other head/body owner instead of
// at this position, drifting dist (see the reverted first attempt in project-memory).
// Owner file KEPT unimported (no test references it directly).
installFoldedFragment(root, { fragment: 'afk-chest-runtime-v1-head.html', id: 'hv-afk-chest-style', at: 'head' });
installFoldedFragment(root, { fragment: 'afk-chest-runtime-v1-body.html', id: 'hv-afk-chest-runtime-v1', at: 'body' });
// S6-coupled: return-context-v1's showScreen-tail afterScreenChange append retained here
// (source's showScreen tail marker now already includes afk-chest's onRoute hook, picked up
// by the first entry in tailMarkers below). All other return-context
// edits (navTo, showScreen-head, renderHeroDetail) + its runtime <script>, plus the fully
// coupled settlement-navigation-v1 + opening-loop-v1 group, are folded into source — see the
// tombstone comment further below where their chain position used to be.
{
  const indexPath = join(out, 'index.html');
  let html = readFileSync(indexPath, 'utf8');
  const tailMarkers = [
    'ST.screen=name; playBgm(desiredBgm(name)); window.HonVietCampaignScene?.onRoute(name); }',
    'ST.screen=name; playBgm(desiredBgm(name)); }'
  ];
  const tail = tailMarkers.find(marker => html.split(marker).length === 2);
  if (!tail) throw new Error('Return context tail hook: showScreen tail marker not found exactly once');
  html = html.replace(tail, tail.slice(0, -2) + ' window.HonVietReturnContext?.afterScreenChange?.({name}); }');
  writeFileSync(indexPath, html);
}
// S6-generators: forge-item-assets-v1.mjs moved to scripts/build/forge-item-assets.mjs.
// S6-DC-P1 (strategy B): head slot placed at this chain position; the module fills
// <!--HV_BUILD:forge-head--> + the static <!--HV_BUILD:forge-runtime--> slot in
// source index.html (dead renderForge region deleted). No anchor matching remains.
placeBuildMarker('index.html', '<!--HV_BUILD:forge-head-->', 'head');
await import('./build/forge-item-assets.mjs');
// S6-coupled: settlement-navigation-v1 + return-context-v1 + opening-loop-v1 folded into
// source as one coupled group (opening-loop's battleMarker edit lands on settlement-nav's
// rewritten applyLegacyMetaWinHooks body; return-context's navTo/showScreen-head/
// renderHeroDetail edits pre-applied to index.html/battle.html). Their three runtime
// <script> blocks are committed as one exact fragment (src/ui/folded/
// settlement-return-opening-body.html) and installed here at the OLD chain position —
// installing them in source's static </body> would have placed them AFTER later unfolded
// body owners (afk-chest, forge-item-assets) instead of between forge-item-assets and
// qa-full-access-v1, drifting dist. Verified byte-exact against a real build of the
// original unfolded chain. Owner files kept unimported (tests read/execute them).
installFoldedFragment(root, { fragment: 'settlement-return-opening-body.html', id: 'samkok-r08-settlement-navigation', at: 'body' });
// S6-coupled: qa-full-access-v1.mjs folded. Its battle.html direct-return edit
// is pre-applied to source (qaReturnSuffix on location.replace). The QA panel
// style+script block is a static fragment (no anchors, static-only content
// aside from the equipment catalog, which is computed at build time from the
// same registry the owner read) installed at the same old chain position
// (append before </body>, same as the owner's `index.replace('</body>', ...)`).
// Owner file kept unimported (tests read/execute it).
installFoldedFragment(root, { fragment: 'qa-full-access-v1-body.html', id: 'hv-qa-full-access-v1', at: 'body' });
// S6-coupled: hub-dock-tray-v1 folded (static head append, no anchors, no test refs).
installFoldedFragment(root, { fragment: 'hub-dock-tray-v1-head.html', id: 'hv-hub-dock-tray-v1', at: 'head' });
// S6-coupled: hub-responsive-visibility-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'hub-responsive-visibility-v1-head.html', id: 'hv-hub-responsive-visibility-v3', at: 'head' });
installFoldedFragment(root, { fragment: 'hub-responsive-visibility-v1-body.html', id: 'hv-hub-main-quest-removal-v2', at: 'body' });
// S6-coupled: hub-icon-alpha-hotfix-v1 folded (static head append, no anchors, no test refs).
installFoldedFragment(root, { fragment: 'hub-icon-alpha-hotfix-v1-head.html', id: 'hv-hub-icon-alpha-hotfix-v1', at: 'head' });
// S6-coupled: battle-responsive-luc-anh-audio-v1 folded into source battle.html (pre-applied
// before living-targets/healing in exact chain order; its ultimateVfx anchor lives inside
// the block living-targets rewrites). No test refs; owner deleted.
// S6-coupled: battle-phase1-trace-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source battle.html unchanged.
installFoldedFragment(root, { file: 'battle.html', fragment: 'battle-phase1-trace-v1-head.html', id: 'hv-battle-phase1-trace', at: 'head' });
// S6-coupled: splus-runtime-v1.mjs in-place edits pre-applied to source battle.html; head blocks
// (splus42-runtime-v1 script+style, splus-skill-details link/script/style) committed as fragment
// installed here at the old chain position. buildSplusRuntime retained for dist file-writes only
// (skips HTML when head id present). Owner kept unimported-for-patch (tests execute patch fn).
installFoldedFragment(root, { file: 'battle.html', fragment: 'splus-runtime-v1-head.html', id: 'splus42-runtime-v1', at: 'head' });
// S6-generators: splus-runtime-v1.mjs moved to scripts/build/splus-runtime.mjs (S+ kit/effects runtime builder).
const { buildSplusRuntime } = await import('./build/splus-runtime.mjs');
buildSplusRuntime(root);
// S6-coupled: campaign-reference-flow-v1.mjs folded. Its index.html edits
// (partial-squad guard, startChapter/consumeBattleReturn resultAction wiring,
// toast copy) pre-applied in-place to source index.html. Its publishBattleResult
// signature + resultAction field + __HV_BATTLE_RESULT_API.publish param edits
// pre-applied in-place to source battle.html. Its 4th edit targeted the
// `api?.publish?.()` call inside the `m0-p0-result-action-owner-v1` script block;
// that edit lives in m0-p0-runtime-repair-v1.mjs's own template
// (`api?.publish?.(action)`) AND in the committed fragment
// src/ui/folded/m0-p0-runtime-repair-v1-body.html (m0-p0 is now S6-folded; the
// fragment installs at m0-p0's old chain position above). Both owner files kept
// unimported (tests read/execute them).
// S6-generators: campaign-fixed-slots-v1.mjs moved to scripts/build/campaign-fixed-slots.mjs (pure slot-honor guard).
await import('./build/campaign-fixed-slots.mjs');
// S6-coupled: account-gear-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'account-gear-v1-head.html', id: 'hv-account-gear-css', at: 'head' });
installFoldedFragment(root, { fragment: 'account-gear-v1-body.html', id: 'hv-account-gear-js', at: 'body' });
// S6-coupled: tower-runtime-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'tower-runtime-v1-head.html', id: 'hv-tower-css', at: 'head' });
installFoldedFragment(root, { fragment: 'tower-runtime-v1-body.html', id: 'hv-tower-js', at: 'body' });
// S6-coupled: expedition-runtime-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'expedition-runtime-v1-head.html', id: 'hv-expedition-css', at: 'head' });
installFoldedFragment(root, { fragment: 'expedition-runtime-v1-body.html', id: 'hv-expedition-js', at: 'body' });
// S6-coupled: shop-runtime-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'shop-runtime-v1-head.html', id: 'hv-shop-css', at: 'head' });
installFoldedFragment(root, { fragment: 'shop-runtime-v1-body.html', id: 'hv-shop-js', at: 'body' });
// S6-generators: summon-runtime-v1.mjs moved to scripts/build/summon-runtime.mjs.
// S6-DC-P1 (strategy B): head/body slots placed at this chain position; the module fills
// <!--HV_BUILD:summon-head--> / <!--HV_BUILD:summon-body--> deterministically (no anchors,
// no self-removal regexes). Must stay before summon-showcase (fills SUMMON_POSTERS_BUILD
// inside the inlined src/ui/summon-runtime.js).
placeBuildMarker('index.html', '<!--HV_BUILD:summon-head-->', 'head');
placeBuildMarker('index.html', '<!--HV_BUILD:summon-body-->', 'body');
await import('./build/summon-runtime.mjs');
// S6-coupled: arena-runtime-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'arena-runtime-v1-head.html', id: 'hv-arena-css', at: 'head' });
installFoldedFragment(root, { fragment: 'arena-runtime-v1-body.html', id: 'hv-arena-js', at: 'body' });
// S6-fold: hunt-runtime-v1.mjs folded (embedder lane). Head style hv-hunt-css (hunt-screen.css),
// body script hv-hunt-js (hunt-run.mjs domain + hunt-runtime.js), and battle head script
// hv-hunt-battle-js (hunt-battle-visual.js) committed as fragments installed HERE at the old
// chain position. The replaceOnce game-logic edits (index objective/huntForm/enemy-name/url/
// storage; battle embed-fallback/round-hud/drawUnit/hunt-draw-hook/fx-guards) pre-applied to
// source index.html + battle.html; round-cap core-module guards preserved in the kept owner.
// Owner KEPT UNCHANGED + unimported (3 tests read it). Drift rule: src/domain/hunt/hunt-run.mjs /
// src/ui/hunt-runtime.js / hunt-screen.css / hunt-battle-visual.js change -> refresh fragments.
// This fold introduces the makeCombatant huntForm/progression region that roster-enemies-size
// (519) edits -> prerequisite for the roster-group unblock.
installFoldedFragment(root, { fragment: 'hunt-runtime-v1-head.html', id: 'hv-hunt-css', at: 'head' });
installFoldedFragment(root, { fragment: 'hunt-runtime-v1-body.html', id: 'hv-hunt-js', at: 'body' });
installFoldedFragment(root, { file: 'battle.html', fragment: 'hunt-runtime-v1-battle-head.html', id: 'hv-hunt-battle-js', at: 'head' });
// S6-coupled: festival-runtime-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'festival-runtime-v1-head.html', id: 'hv-festival-css', at: 'head' });
installFoldedFragment(root, { fragment: 'festival-runtime-v1-body.html', id: 'hv-festival-js', at: 'body' });
// S6-fold: daily-runtime-v1.mjs folded. Its definition-owner source edits (HonVietDailyQuests
// lookup wraps in questProgress/weeklyProgress consumers + HV_DAILY_DEFINITION_OWNER_V1 marker)
// are pre-applied to source index.html; the lacquer-screen css + domain/runtime embeds install
// here as committed fragments at the old chain position (after festival, before forge-hall).
// Owner file KEPT unimported: tests/daily-run.test.mjs reads it + src/ui/daily-runtime.js,
// src/ui/daily-screen.css, src/domain/daily/daily-run.mjs, src/domain/economy/balance.mjs directly.
// Drift rule: if any of those four modules changes, regenerate both fragments in the same commit.
installFoldedFragment(root, { fragment: 'daily-runtime-v1-head.html', id: 'hv-daily-css', at: 'head' });
installFoldedFragment(root, { fragment: 'daily-runtime-v1-body.html', id: 'hv-daily-js', at: 'body' });
// S6-coupled: forge-hall-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'forge-hall-v1-head.html', id: 'hv-forge-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'forge-hall-v1-body.html', id: 'hv-forge-hall-js', at: 'body' });
// S6-coupled: preview-journey-unlock-v1.mjs folded — exact injected output committed as fragment(s)
// in src/ui/folded/ and installed here at the old chain position. Owner file kept
// unimported (tests read/execute it); source index.html unchanged.
installFoldedFragment(root, { fragment: 'preview-journey-unlock-v1-body.html', id: 'hv-preview-unlock-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0037-bag.mjs -> bag-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'bag-hall-v1-head.html', id: 'hv-bag-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'bag-hall-v1-body.html', id: 'hv-bag-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0038-mail.mjs -> mail-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'mail-hall-v1-head.html', id: 'hv-mail-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'mail-hall-v1-body.html', id: 'hv-mail-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0039-jobs.mjs -> jobs-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'jobs-hall-v1-head.html', id: 'hv-jobs-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'jobs-hall-v1-body.html', id: 'hv-jobs-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0040-guild.mjs -> guild-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'guild-hall-v1-head.html', id: 'hv-guild-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'guild-hall-v1-body.html', id: 'hv-guild-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0041-friends.mjs -> friends-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'friends-hall-v1-head.html', id: 'hv-friends-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'friends-hall-v1-body.html', id: 'hv-friends-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0042-chat.mjs -> chat-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'chat-hall-v1-head.html', id: 'hv-chat-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'chat-hall-v1-body.html', id: 'hv-chat-hall-js', at: 'body' });
// S6-coupled: social-broadcast-v1.mjs folded (static head+body appends (chat-channels + broadcast-marquee), no consumers).
installFoldedFragment(root, { fragment: 'social-broadcast-v1-head.html', id: 'hv-chat-channels-css', at: 'head' });
installFoldedFragment(root, { fragment: 'social-broadcast-v1-body.html', id: 'hv-chat-channels-js', at: 'body' });
// S6-coupled: summon-reveal-v1.mjs folded (static head+body appends; src/ui/summon-reveal.js kept (test reads it)).
installFoldedFragment(root, { fragment: 'summon-reveal-v1-head.html', id: 'hv-summon-reveal-css', at: 'head' });
installFoldedFragment(root, { fragment: 'summon-reveal-v1-body.html', id: 'hv-summon-reveal-js', at: 'body' });
// S6-coupled: qa-grant-v1.mjs folded (static body append, no consumers).
installFoldedFragment(root, { fragment: 'qa-grant-v1-body.html', id: 'hv-qa-grant-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0043-clan.mjs -> clan-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'clan-hall-v1-head.html', id: 'hv-clan-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'clan-hall-v1-body.html', id: 'hv-clan-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0044-vault.mjs -> vault-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'vault-hall-v1-head.html', id: 'hv-vault-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'vault-hall-v1-body.html', id: 'hv-vault-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0046-tower.mjs -> tower-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'tower-3d-v1-head.html', id: 'hv-tower-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'tower-3d-v1-body.html', id: 'hv-tower-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0047-expedition.mjs -> expedition-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'expedition-3d-v1-head.html', id: 'hv-expedition-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'expedition-3d-v1-body.html', id: 'hv-expedition-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0048-shop.mjs -> shop-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'shop-3d-v1-head.html', id: 'hv-shop-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'shop-3d-v1-body.html', id: 'hv-shop-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0049-summon.mjs -> summon-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'summon-3d-v1-head.html', id: 'hv-summon-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'summon-3d-v1-body.html', id: 'hv-summon-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0050-arena.mjs -> arena-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'arena-3d-v1-head.html', id: 'hv-arena-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'arena-3d-v1-body.html', id: 'hv-arena-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0051-hunt.mjs -> hunt-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'hunt-3d-v1-head.html', id: 'hv-hunt-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'hunt-3d-v1-body.html', id: 'hv-hunt-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0052-festival.mjs -> festival-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'festival-3d-v1-head.html', id: 'hv-festival-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'festival-3d-v1-body.html', id: 'hv-festival-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0053-hero-detail.mjs -> hero-detail-hall-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'hero-detail-hall-v1-head.html', id: 'hv-hero-detail-hall-css', at: 'head' });
installFoldedFragment(root, { fragment: 'hero-detail-hall-v1-body.html', id: 'hv-hero-detail-hall-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0054-daily.mjs -> daily-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'daily-3d-v1-head.html', id: 'hv-daily-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'daily-3d-v1-body.html', id: 'hv-daily-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0055-campaign.mjs -> campaign-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'campaign-3d-v1-head.html', id: 'hv-campaign-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'campaign-3d-v1-body.html', id: 'hv-campaign-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0056-journey.mjs -> journey-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'journey-3d-v1-head.html', id: 'hv-journey-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'journey-3d-v1-body.html', id: 'hv-journey-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0057-end.mjs -> end-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'end-3d-v1-head.html', id: 'hv-end-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'end-3d-v1-body.html', id: 'hv-end-3d-js', at: 'body' });
// WAVE-G 2026-09-12 TKT-0058…0063 — fill stubs; do not add imports.
// Keep AFTER tkt-0057-end.mjs.
// S6-P1 folded: ./lanes/tkt-0058-story.mjs -> story-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'story-3d-v1-head.html', id: 'hv-story-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'story-3d-v1-body.html', id: 'hv-story-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0059-net.mjs -> net-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them).
installFoldedFragment(root, { fragment: 'net-3d-v1-head.html', id: 'hv-net-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'net-3d-v1-body.html', id: 'hv-net-3d-js', at: 'body' });
// S6-P1 folded: ./lanes/tkt-0060-team.mjs -> team-3d-v1.mjs (static head+body appends; lane+owner kept unimported, tests read them; hybrid slug snapshot).
installFoldedFragment(root, { fragment: 'team-3d-v1-head.html', id: 'hv-team-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'team-3d-v1-body.html', id: 'hv-team-3d-js', at: 'body' });
// S6-fold: ./lanes/tkt-0061-skill-seals-a.mjs folded (static head/body appends installed at the old chain position).
installFoldedFragment(root, { fragment: 'skill-seals-a-v1-head.html', id: 'hv-skill-seals-a-css', at: 'head' });
installFoldedFragment(root, { fragment: 'skill-seals-a-v1-body.html', id: 'hv-skill-seals-a-js', at: 'body' });
// S6-fold: ./lanes/tkt-0062-skill-seals-b.mjs folded (static head/body appends installed at the old chain position).
installFoldedFragment(root, { fragment: 'skill-seals-b-v1-head.html', id: 'hv-skill-seals-b-css', at: 'head' });
installFoldedFragment(root, { fragment: 'skill-seals-b-v1-body.html', id: 'hv-skill-seals-b-js', at: 'body' });
// S6-fold: ./lanes/tkt-0063-skill-seals-c.mjs folded (static head/body appends installed at the old chain position).
installFoldedFragment(root, { fragment: 'skill-seals-c-v1-head.html', id: 'hv-skill-seals-c-css', at: 'head' });
installFoldedFragment(root, { fragment: 'skill-seals-c-v1-body.html', id: 'hv-skill-seals-c-js', at: 'body' });

// SAFARI 2026-09-12 overlay pin — visualViewport + drop body.night containing-block.
// Keep AFTER Wave G stubs. Do not restyle .cs-prepare.
// S6-fold: ./overlay-safari-hotfix-v1.mjs folded (static head/body appends installed at the old chain position). The viewport-fit=cover meta is pre-applied to source index.html.
installFoldedFragment(root, { fragment: 'overlay-safari-hotfix-v1-head.html', id: 'hv-overlay-safari-css', at: 'head' });
installFoldedFragment(root, { fragment: 'overlay-safari-hotfix-v1-body.html', id: 'hv-overlay-safari-js', at: 'body' });

// WAVE-H 2026-09-12 TKT-0065…0073 — fill stubs; do not add imports.
// Keep AFTER overlay-safari-hotfix-v1.mjs. Do not touch journey-3d / end-3d.
// S6-fold: ./lanes/tkt-0065-tower-battle.mjs folded (static head/body appends installed at the old chain position). Owner tower-battle-v1.mjs kept unimported.
installFoldedFragment(root, { fragment: 'tower-battle-v1-body.html', id: 'hv-tower-battle-js', at: 'body' });
// S6-fold: ./lanes/tkt-0066-hub-back.mjs folded (static head/body appends installed at the old chain position). Owner hub-back-v1.mjs kept unimported.
installFoldedFragment(root, { fragment: 'hub-back-v1-head.html', id: 'hv-hub-back-css', at: 'head' });
installFoldedFragment(root, { fragment: 'hub-back-v1-body.html', id: 'hv-hub-back-js', at: 'body' });
// S6-fold: ./lanes/tkt-0067-train.mjs folded (static head/body appends installed at the old chain position). Owner train-3d-v1.mjs kept unimported.
installFoldedFragment(root, { fragment: 'train-3d-v1-head.html', id: 'hv-train-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'train-3d-v1-body.html', id: 'hv-train-3d-js', at: 'body' });
// S6-fold: ./lanes/tkt-0068-skill-seals-d.mjs folded (static head/body appends installed at the old chain position). Owner skill-seals-d-v1.mjs kept unimported.
installFoldedFragment(root, { fragment: 'skill-seals-d-v1-head.html', id: 'hv-skill-seals-d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'skill-seals-d-v1-body.html', id: 'hv-skill-seals-d-js', at: 'body' });
// S6-fold: ./lanes/tkt-0069-challenge.mjs folded (static head/body appends installed at the old chain position). Owner challenge-3d-v1.mjs kept unimported.
installFoldedFragment(root, { fragment: 'challenge-3d-v1-head.html', id: 'hv-challenge-3d-css', at: 'head' });
installFoldedFragment(root, { fragment: 'challenge-3d-v1-body.html', id: 'hv-challenge-3d-js', at: 'body' });
// S6-generators: the four WAVE-H WAITING_ASSET lane stubs are empty no-ops (LANE marker only, no runtime);
// their chain imports are retired here and the stub files are kept for tickets/parallel-lanes bookkeeping:
// ./lanes/tkt-0070-campaign-foes-a.mjs ./lanes/tkt-0071-campaign-foes-b.mjs
// ./lanes/tkt-0072-campaign-foes-c.mjs ./lanes/tkt-0073-npc-busts.mjs

// WAVE-I 2026-09-12 TKT-0074 Auth API — fill stub; do not add imports.
// Same-origin /api on this Vercel project. Keep AFTER safari. Do not edit index.html.
// S6-fold: ./lanes/tkt-0074-auth.mjs folded (static head/body appends installed at the old chain position). Owner net-auth-v1.mjs kept unimported (tests read src/ui/net-auth-runtime.js).
// Drift rule: cloud-session.mjs / net-auth-runtime.js / net-auth.css change -> regenerate both fragments.
installFoldedFragment(root, { fragment: 'net-auth-v1-head.html', id: 'hv-net-auth-css', at: 'head' });
installFoldedFragment(root, { fragment: 'net-auth-v1-body.html', id: 'hv-net-auth-js', at: 'body' });
// login-gate-v1.mjs stays in the chain (gate runtime is still build-time injected, anchored by the fold above).
// S6-generators: login-gate-v1.mjs moved to scripts/build/login-gate.mjs.
// S6-DC-P1 (strategy B): head/body slots placed at this chain position; the module fills
// <!--HV_BUILD:login-noise-head--> (noise script + css, exact order) and
// <!--HV_BUILD:login-body--> deterministically (no anchors, no self-removal regexes).
placeBuildMarker('index.html', '<!--HV_BUILD:login-noise-head-->', 'head');
placeBuildMarker('index.html', '<!--HV_BUILD:login-body-->', 'body');
await import('./build/login-gate.mjs');
// 2026-09-27 login-gate modal stacking + battle-return route preservation.
// Keep AFTER tkt-0074 (anchors on the inlined gate runtime). Do not edit index.html.
// S6-fold: ./login-gate-modal-topmost-v1.mjs folded. Its enterGame guarded-navTo edit is pre-applied to
// source src/ui/login-gate-runtime.js (login-gate-v1.mjs still injects that runtime earlier in the chain).
// The head style installs at the old chain position. Owner file KEPT UNCHANGED + unimported (test reads it).
installFoldedFragment(root, { fragment: 'login-gate-modal-topmost-v1-head.html', id: 'hv-login-modal-topmost-v1', at: 'head' });

// WAVE-K 2026-09-12 TKT-0083 hồ sơ avatar / giftcode / cài đặt.
// Keep AFTER auth. Capture #hubScreen .art-avatar. Do not edit index.html.
// S6-fold: ./lanes/tkt-0083-profile.mjs folded (static head/body appends installed at the old chain position). Owner profile-v1.mjs kept unimported.
installFoldedFragment(root, { fragment: 'profile-v1-head.html', id: 'hv-profile-css', at: 'head' });
installFoldedFragment(root, { fragment: 'profile-v1-body.html', id: 'hv-profile-js', at: 'body' });

// WAVE-S 2026-09-13 TKT-0108 An Bá Đạo lore — Chinh chiến sáu ấn. Keep AFTER profile.
// S6-fold: lanes/tkt-0108-lore.mjs -> lore-an-ba-dao-v1.mjs folded (pure embed). The lore css +
// lore-an-ba-dao-runtime.js install here as committed fragments at the old lane position
// (after tkt-0083-profile, before tkt-0109-bbr). Lane + owner files KEPT unimported:
// tests/lore-an-ba-dao.test.mjs reads them and the src/ui lore modules directly. Drift rule:
// if src/ui/lore-an-ba-dao-runtime.js or lore-an-ba-dao.css changes, regenerate both fragments
// in the same commit.
installFoldedFragment(root, { fragment: 'lore-an-ba-dao-v1-head.html', id: 'hv-lore-css', at: 'head' });
installFoldedFragment(root, { fragment: 'lore-an-ba-dao-v1-body.html', id: 'hv-lore-js', at: 'body' });
// 09/11 Chiến Dịch · Giang Hồ Đồ (Mẫu B). Keep AFTER lore.
// S6-coupled: campaign-map-v1.mjs folded (static head+body appends; runtime order after lore preserved).
installFoldedFragment(root, { fragment: 'campaign-map-v1-head.html', id: 'hv-campmap-css', at: 'head' });
installFoldedFragment(root, { fragment: 'campaign-map-v1-body.html', id: 'hv-campmap-js', at: 'body' });

// WAVE-S 2026-09-13 TKT-0109 Bách Bảo Rương Kiếm Thế. Keep AFTER lore.
// S6-fold: ./lanes/tkt-0109-bbr.mjs folded (static head/body appends installed at the old chain position). Owner bach-bao-ruong-v1.mjs kept unimported (tests read src/ui/bach-bao-ruong-*).
installFoldedFragment(root, { fragment: 'bach-bao-ruong-v1-head.html', id: 'hv-bbr-css', at: 'head' });
installFoldedFragment(root, { fragment: 'bach-bao-ruong-v1-body.html', id: 'hv-bbr-js', at: 'body' });

// WAVE-S 2026-09-13 TKT-0111 economy drip Tinh/Hoạt + nhãn B/A/S/S+.
// S6-fold: ./lanes/tkt-0111-econ.mjs folded (static head/body appends installed at the old chain position). Owner economy-balance-v1.mjs kept unimported.
installFoldedFragment(root, { fragment: 'economy-balance-v1-body.html', id: 'hv-econ-js', at: 'body' });

// TKT-0118 — player EXP and level gates; after all campaign/reward owners.
// S6-fold: player-progress-v1.mjs folded (hybrid). Its 7 source anchors (domain+runtime embed
// before chapterBattleSequence, startChapter gate, stageIndex clearedChapters, txOptions
// xpMutation, battle-win playerXp mutate, applyLegacyMetaWinHooks settlement guard,
// petBondSuffix toast) are pre-applied to source index.html; its 16 campaign-scene anchors are
// pre-applied to the afk-chest body fragment and its 2 competitive-loot anchors to the lore
// body fragment (both install earlier in the chain, verbatim). The </head> style installs here
// as a committed fragment at the old chain position. Owner file KEPT UNCHANGED + unimported:
// tests/campaign-loot-return.test.mjs executes its '// Preserve Next' section;
// tests/player-progress-runtime.test.mjs reads dist + src modules. Drift rule: if
// src/domain/campaign/player-progress.mjs, src/ui/player-progress-runtime.js or
// src/ui/player-progress.css changes, refresh the source embed + head fragment same commit.
installFoldedFragment(root, { fragment: 'player-progress-v1-head.html', id: 'hv-player-progress-style', at: 'head' });

// Bound Linh Đồng texture memory in both documents before syncing the iframe payload.
// S6-fold: linh-dong-memory-v1.mjs folded. TKT-0144 lazy LINH_DONG_CACHE (createAtlasImageCache
// serialized from src/domain/character/atlas-image-cache.mjs) + renderer fallback pre-applied to
// source battle.html; lazy cache + startLinhDongDetailIdle rewrite + showScreen/battle-entry/
// battle-exit teardowns pre-applied to source index.html. Owner KEPT UNCHANGED + unimported
// (tests/linh-dong-memory.test.mjs + ios-atlas-budget.test.mjs read it). Drift rule:
// atlas-image-cache.mjs change -> refresh the serialized cache literal in BOTH source files.
// linh-dong-timing-main-v1 below still removes the legacy TKT-0139 block exactly as before.

// TKT-0145: patch the current main battle/index after memory binding so the
// canonical Linh Đồng bridge owns the final rendered payload.
// S6-fold: linh-dong-timing-main-v1.mjs folded. Legacy TKT-0139 block removal + canonical
// runtime (registry/timeline JSON + serialized domain functions) + ~25 battle edits pre-applied
// to source battle.html; 3 identity edits pre-applied to source index.html. The post-</html>
// linh-dong-index-qa append installs here via installFoldedFragment at:'end' (new EOF mode).
// static-fingerprint.json is now a committed source asset (assets/characters/linh-dong/),
// shipped by the generic asset copy. Owner KEPT UNCHANGED + unimported (11 tests read it).
// OPTIONAL_PATCHES (impact SFX/idle motion/attack baseline) are force-skipped in the source
// fold: the real chain skips them at 396 (mobile-render 115 + pre-396 owners already
// transformed those regions). Drift rules: the 6 serialized domain modules change -> refresh
// the runtime literal in battle.html; any linh-dong asset change -> regenerate the fingerprint.
installFoldedFragment(root, { file: 'index.html', fragment: 'linh-dong-timing-main-v1-index-append.html', id: 'linh-dong-index-qa', at: 'end' });
// S6-fold: bach-dien-canvas-runtime-v1.mjs folded. The canonical Bạch Diện canvas sprite
// runtime (serialized presentation/impact-owner literals + alpha-scale) and its battle adapter
// edits are pre-applied verbatim to source battle.html; the 10-asset static-fingerprint.json is
// committed into assets/characters/bach-dien/ and ships via the generic asset copy.
// Owner KEPT UNCHANGED + unimported (tests/bach-dien-canvas-runtime.test.mjs reads it + the
// splus-battle-bridge). Drift rule: bach-dien-presentation / bach-dien-impact-owner /
// assets/characters/bach-dien/runtime-meta.json / src/runtime/bach-dien-alpha-scale.json change
// -> re-embed the runtime literal in battle.html; any bach-dien asset -> regenerate fingerprint.
// Requires runtime-mobile-render-sfx-v1 folded first (idleBob/rotate anchors).

// Bạch Diện Extreme v6 must be injected after legacy battle patch owners so
// a later Linh Đồng/S+ patch cannot silently remove its closure-local helpers.
// S6-fold: bach-dien-runtime-v6.mjs retired. It was a NO-OP build guard (read dist/battle.html,
// threw if the '/* TKT-0154 Bạch Diện Canvas Sprite Runtime */' marker was absent, console.log
// only — zero dist edits). The marker is now permanently embedded in source battle.html by the
// bach-dien-canvas-runtime-v1 fold (133), so the guard's intent is subsumed; dist is unchanged.
// Owner KEPT UNCHANGED + unimported. No test reads it (bach-dien.test.mjs L152-T6 checks assets).

// TKT-0158 — host owns combat BGM on Xuất chiến; do not autoplay iframe HTMLAudio.
// S6-fold: battle-enter-audio-v1.mjs folded. Its index.html edits (overlay unlock +
// HonVietSfx/HonVietAudio unlock + playBgm('combat') before frame.src, enterFallback
// loading text instead of location.assign) and its battle.html embedded-BGM parent-bus
// edit are pre-applied to source. Its hunt-3d hush neutralization moved to the injector
// (hunt-3d-v1.mjs) so src/ui/hunt-3d-runtime.js keeps the standalone pause for tests.
// Owner KEPT UNCHANGED + unimported (tests/battle-enter-audio.test.mjs reads it).

// iPhone/iPadOS: release host images while preserving shared audio; retain stalled-entry recovery.
// S6-fold: ios-battle-direct-enter-v1.mjs folded (in-place index edits pre-applied to source;
// the host image-lifetime script installs HERE at the old chain slot as a committed fragment).
// host-battle-resources-v1.mjs folds WITH this owner: its atlas-lifetime edits live in
// source index.html (file kept for direct import by tests/qa scripts).
// Owner KEPT UNCHANGED + unimported (tests/battle-entry-webkit-canvas.test.mjs reads it).
installFoldedFragment(root, { fragment: 'p3-battle-entry-host-memory.html', id: 'hv-ios-battle-host-memory-v1', at: 'body' });

// Per-skill movement must follow canonical hero branches and precede iframe sync.
// S6-fold: battle-skill-movement-v1.mjs folded (battle.html-only). patchBattleSkillMovement
// pre-applied to source battle.html: HV_SKILL_MOVEMENT_RUNTIME_START/END __hvSkillMovement runtime
// (createSkillCastMovement) before __hvPerformAction3qAdapter, per-hero cast approach entries,
// generic presentation policy branch, shared return-home branches, movementPolicyOwner.
// MUST precede battle-asset-readiness (468) fold: both insert before __hvPerformAction3qAdapter;
// chain order skill-movement(465) -> readiness(468) preserves dist insertion sequence.
// Owner KEPT UNCHANGED + unimported. Drift rule: skill-cast-movement.mjs domain change -> re-embed.

// Readiness and build-sized atlases must precede the single iframe synchronization.
// S6-fold: battle-asset-readiness-v1.mjs folded. patchBattleReadiness pre-applied to source
// battle.html (HV_BATTLE_ASSET_READINESS_V1 runtime + __hvBattleAssets prepare/lease/release gate,
// __hvOriginalClipFor/ClipForBachDien renames, Linh Dong/Bach Dien visible-image/playSfx/paint-result
// owners, QA identity, splus readiness). Requires sfx-head fragment marker (HV_SFX_READINESS_V1, ~124)
// AND battle-skill-movement (465, 139) folded first (insertion order before __hvPerformAction3qAdapter).
// Generated ready-v1/ready-mobile-v1 atlas variants (24 webp, sharp) committed to
// assets/characters/{linh-dong,bach-dien}/ (generic cpSync ships). battle-readiness-assets.json report
// committed to source root + added to entries. Owner KEPT UNCHANGED + unimported (battle-readiness-build
// imports battleActionWorkingSetBytes + reads dist; result-character-motion reads report).
// Drift rule: linh-dong/bach-dien *-atlas.webp pixel change -> regenerate variants + report.
// Prerequisite for thay-mo (511, pre-cast-readiness __hvBattleAssets.prepare) -> roster heroes.

// Result-screen motion runs after readiness so large authored atlases can reuse
// any build-sized variants before the final iframe payload is synchronized.
// S6-fold: result-character-motion-v1.mjs folded (hybrid). The MANIFEST is frozen into the
// committed body fragment (built once from runtime-meta/hero.json + battle-readiness-assets.json);
// head CSS + body runtime install HERE at the old chain slot. Legacy-painter guard is in source.
// Owner KEPT UNCHANGED + unimported (tests/result-character-motion.test.mjs reads it).
// Drift rule: any assets/characters/*/runtime-meta.json or hero.json change -> re-freeze MANIFEST.
installFoldedFragment(root, { file: 'battle.html', fragment: 'p3-result-motion-head.html', id: 'hv-result-character-motion-v1', at: 'head' });
installFoldedFragment(root, { file: 'battle.html', fragment: 'p3-result-motion-body.html', id: 'hv-result-motion-body-fragment', at: 'body' });
// S6-fold: result-screen-contract-v1.mjs (trio 1/3) folded (hybrid). The m0-p0-result-action-owner-v1
// script replacement (src/ui/result-actions-runtime.js embed) is pre-applied to the m0-p0 body
// fragment; the other battle edits + renderResultRewards helper are in source battle.html;
// patchResultHost/patchCampaignResultContinuation are in source index.html except the
// status.phase MetaBridge edit which lives in the settlement-return-opening body fragment.
// The hv-result-settlement-v2 </head> style installs here at the old chain position.
// Owner file KEPT UNCHANGED + unimported (tests/result-reward-icons.test.mjs reads its source).
// Drift rules: result-actions-runtime.js change -> refresh m0-p0 fragment;
// result-reward-icons.mjs change -> refresh renderResultRewards literal in battle.html.
// Trio #2/#3 below anchor on this fold's output (now source/fragment-resident).
installFoldedFragment(root, { file: 'battle.html', fragment: 'result-screen-contract-v1-head.html', id: 'hv-result-settlement-v2', at: 'head' });

// Final battle visual profile: keep authored clocks, but lower iOS canvas/atlas pressure.
// S6-fold: battle-mobile-pressure-v1.mjs folded (battle.html-only). patchBattleMobilePressure
// pre-applied verbatim to source battle.html: Dinh Loi/Luc Anh/Ong Pho retina cell scaling,
// generic + shared actor shadows (Linh Dong/Bach Dien), lazy image admission / cache eviction /
// one-at-a-time decode / 30fps paint pressure markers. Requires dinh-loi-retina-portrait (126,
// 136) folded first (480/270 cells). Owner KEPT UNCHANGED + unimported (3 tests read it).
// Prerequisite for roster-enemies-size (519). Roster-unblock step 3.

// S6-P3(dc): campaign-mobile-atlas folded (strategy A - 100% static). The low-memory const
// (/* HV_CAMPAIGN_MOBILE_ATLAS_V1 */ + __HV_CAMPAIGN_LOW_MEMORY IIFE) and the maxLoading
// ternary are pre-applied verbatim to src/ui/folded/afk-chest-runtime-v1-body.html, installed
// earlier in this chain. No mobile derivatives: canonical authored pixels on every device.
// The dead 64/96 cache-bytes rewrite was dropped; campaign-farm-attack-specs owns the final
// budget via the /*HV_BUILD:campaign-cache*/ slot in the same fragment.

// Full-quality idle pages fit the preparation squad into the mobile cache.
// S6-generators: campaign-preparation-idle-v1.mjs moved to scripts/build/campaign-preparation-idle.mjs
// (build-time atlas generator: preparations + campaign ATK/VFX/RUN pages; same logic, same bytes).
const { installCampaignPreparationIdle } = await import('./build/campaign-preparation-idle.mjs');
await installCampaignPreparationIdle(root);

// S6-P4: campaign-resource-lifecycle-v1 folded. patchCampaignResourceLifecycle output
// (campaignPackFor rewrite, sceneImageOwner begin/end frame wrap, redundant farm attack
// preload removed) is pre-applied verbatim to the afk-chest body fragment
// src/ui/folded/afk-chest-runtime-v1-body.html, installed earlier in this chain; this step retired.
// Owner file KEPT UNCHANGED + unimported (campaign-image-lifecycle / campaign-six-hero-starvation /
// preparation-cold-load tests read/import it).
// Drift rule: src/ui/campaign-resource-lifecycle.mjs change -> refresh the fragment same commit.

// P0 iOS entry: battle state must start even when AudioContext fails.

// Final battle-only presentation patch. Keep after every owner that rewrites battle.html.
// S6-core-chain-K1: combat-reference-presentation-v1.mjs folded into source battle.html
// (bounded contact approach + ultimate target focus helpers/filter; createCombatUltimateFocus +
// isCombatFocusUnitVisible toString frozen — drift rule: refresh literals if those helpers change).
// S6-core-chain-K1: combat-authored-audio-sync-v1.mjs folded into source battle.html
// (release/contact SFX scheduling for Luc Anh/Dinh Loi/Ong Pho/Thay Mo/S+ owners).
// Its two body markers are installed as a fragment at this chain position; assets/qa/
// audio-sync-diagnostics.json is now a committed build artifact (identical JSON).
installFoldedFragment(root, { file: 'battle.html', fragment: 'combat-authored-audio-sync-v1-body.html', id: 'hv-combat-authored-audio-sync-v1', at: 'body' });
// S6-core-chain-K1: battle-character-visibility-v1.mjs folded into source battle.html
// (focused ultimate filtering keeps authored bodies visible while atlas eviction interrupts idles).
// All three ran back-to-back at this exact chain position; keep this comment as their tombstone.
// S6-core-chain-18: battle-formation-scale-v1 folded into source battle.html (applyBattleFormationScale
// literal; registry-driven RUNTIME_LAYOUT frozen — drift rule: hero-presentation-registry change -> re-fold).
// S6-core-chain-19: thay-mo-authored-production-v1 folded into source battle.html (character-owner
// drawThayMoAuthoredHero, vfx-owner drawThayMoAuthoredFx, resolveAction settlement, pre-cast-readiness).
// S6-core-chain-19: authored-vfx-clock-v1 folded into source battle.html (pending-effect clock:
// elapsed<0 survives until renderer start; generic + Dinh Loi fx owners).
// S6-core-chain-19: legacy-authored-readiness-v1 folded into source battle.html (atlas pins/leases
// + __hvLegacyAuthored runtime before __hvPerformAction3qAdapter; createLegacyAuthoredReadiness
// toString frozen — drift rule: src/combat-domain/legacy-authored-readiness.mjs change -> re-fold).
// S6-coupled: combat-authored-qa-v1 folded into source battle.html (qaForceAuthoredAction
// in the __HON_VIET__ API). Dist text unchanged.
// S6-core-chain-K1 batch 2: auto-skill-cadence-v1 (decideAi regular-Skill branch +
// one-paid-skill-per-ultimate accounting), battle-formation-targeting-v1 (facing-target
// resolver, performAction visual target = damage target, dead-contact fallback) and
// battle-turn-pacing-v1 (scheduler dead-time only; TIMING 40/0/60/80) folded into source
// battle.html at this exact chain position. Keeping this order preserves the decideAi
// anchors for owners that still run in-chain here.

// Looping bodies/shields must not compete with temporary action leases.
// S6-generators: battle-persistent-pages-v1.mjs moved to scripts/build/battle-persistent-pages.mjs
// (build-time generator: persistent idle/shield atlas pages + dist/battle-persistent-packs.json;
// same logic, same bytes). Its text edits target the post-preparation-idle dist battle.html.
const { installBattlePersistentPages } = await import('./build/battle-persistent-pages.mjs');
await installBattlePersistentPages(root);
// S6-coupled: battle-ai-progress-v1 + hv-qa-ulti-final-v1 folded together into
// source battle.html (decideAi wrap + QA ulti intent). Their intermediate anchors
// are gone from the chain; dist text unchanged. src/combat-domain/ai-intent.mjs kept.
// S6-core-chain-K1 batch 3: battle-defeat-exit-v1 folded into source battle.html
// (drawUnit corpse guard, fall-once-at-full-alpha defeatAnimation, authoredFallMs +
// defeatFallPlaybackRate + defeatHideDuration=authoredFallMs, lucAnh defeated-fall rate freeze).
// Every battlefield painter must stop after a defeated hero's fall ends.
// S6-generators: battle-enemy-cell-cleanup-v1.mjs moved to scripts/build/battle-enemy-cell-cleanup.mjs
// (sharp-derived isolated enemy page + URL rewrite; sha1-guarded source sheet).
const { installBattleEnemyCellCleanup } = await import('./build/battle-enemy-cell-cleanup.mjs');
await installBattleEnemyCellCleanup(root);
// S6-fold: roster-enemies-size-v1.mjs folded. patchRosterBattle (drawGeneratedHero replace +
// serialized ROSTER_POSE_REGISTRATION + drawUnit normalize + hunt inferencer) pre-applied to source
// battle.html; host game-logic edits (roster-enemies.mjs domain embed + gameRosterEnemy before
// makeCombatant, sourceHeroId/progression/huntForm/level/stars rosterEnemy guards, enemy-slot
// identity) pre-applied to source index.html; scene edits (enemies encounter.map gameRosterEnemy,
// dedup filter removal, preparationSpriteFor Object.assign(spriteSpecs), drawCampaignFarm ambient
// monsters, ctx.drawImage monster) pre-applied into the afk-chest-runtime-v1 body fragment (where
// campaign-scene lives). Pose registrations serialized from assets/battle-runtime/embedded-{05..10}.
// Owner KEPT UNCHANGED + unimported (generated-hero-stature executes patchRosterBattle).
// Drift rule: embedded-{05..10}.webp pixel change -> regenerate registrations + specs;
// roster-enemies.mjs change -> re-embed domain. Requires hunt-runtime (278,135) + retina (126,136)
// + battle-mobile-pressure (482,137) folded first. Roster-unblock step 4.
// S6-coupled: battle-living-targets-v1 folded into source battle.html (3q group). No test refs; owner deleted.
// S6-fold: battle-settlement-consistency-v1.mjs (trio 2/3) folded. All anchors source-resident:
// the claimReady..go main-quest runtime slice (prepareBattleSettlement/applyBattleSettlement/
// notifyBattleSettlement/claimReady/onBattleResult) + 7 once edits (previewBattleReward exports,
// sealLoot mainQuestPrepared, reward gold/gems merge, mainQuest mutate, notify routing,
// monotonic campaignStages x2) pre-applied verbatim to source index.html. No head/body append.
// Owner file KEPT UNCHANGED + unimported. Trio #3 below anchors on this fold's mainQuest insertion.
// S6-fold: campaign-chapter-settlement-v1.mjs (trio 3/3) folded. src/ui/campaign-chapter-settlement-runtime.js
// embedded verbatim before endChapter (HV_CHAPTER_SETTLEMENT_ATOMIC_V1) + referenceLoop guard;
// chapter mutate before mainQuest (anchors on trio #2 output), ST.chapterSettlement capture,
// chapterSettlement-guarded campaignStages delete x2 — all pre-applied to source index.html.
// Owner file KEPT UNCHANGED + unimported (tests/campaign-chapter-settlement.test.mjs reads the runtime).
// Drift rule: campaign-chapter-settlement-runtime.js change -> refresh the source embed same commit.
// S6-fold: legacy-skill-map-v1.mjs folded. The mapSkill bridge (HV_LEGACY_SKILL_MAP_V1
// + mapLegacyCombatSkill function + wrapper) is pre-applied to source index.html.
// Owner file KEPT UNCHANGED + unimported (tests/legacy-skill-map.test.mjs imports patchLegacySkillMap).
// Drift rule: src/domain/combat/legacy-skill-map.mjs change -> refresh the source literal same commit.
// S6-coupled: mixed-combat-healing-v1 folded into source battle.html (3q group). No test refs; owner deleted.
// S6-coupled: mixed-status-tick-v1.mjs folded into source battle.html (splus-unlocked mixed group,
// pre-applied in chain order). Owner file kept unimported (tests read/execute it on dist);
// tombstone preserves build-chain order assertions.
// S6-coupled: mixed-stat-modifiers-v1.mjs folded into source battle.html (splus-unlocked mixed group,
// pre-applied in chain order). Owner file kept unimported (tests read/execute it on dist);
// tombstone preserves build-chain order assertions.
// S6-coupled: legacy-hit-detail-v1.mjs folded into source battle.html (splus-unlocked mixed group,
// pre-applied in chain order). Owner file kept unimported (tests read/execute it on dist);
// tombstone preserves build-chain order assertions.
// S6-coupled: mixed-damage-settlement-v1.mjs folded into source battle.html (splus-unlocked
// mixed group; 11-patch composition pre-applied in chain order). Owner kept unimported (tests
// import/execute its patch fns on dist + a pre-damage fixture); tombstone preserves chain order.
// S6-core-chain-K1 batch 3: compact-damage-floaters-v1 folded into source battle.html
// (damage floaters drawn last via drawCompactDamageFloater + src/runtime/damage-floater-renderer.js
// embedded inline; non-damage-first ordering; status floater 16/13 + lineWidth 2).
// S6-core-chain-K1 batch 4: battle-vfx-direction-v1 folded into source battle.html
// (battleVfxMirror + flip on DinhLoi/LucAnh/LinhDong/BachDien baseline blits, enemy-facing dir).

// S6-core-chain-K1 batch 4: versioned-basic-dispatch-v1 folded into source battle.html
// (isVersionedBasic(actor,action) predicate + all call sites carry the current action).
// Restore versioned Basic action dispatch after authored runtime owners.

// S6-core-chain-K1 batch 5: battle-instant-skip-v1 folded into source battle.html
// (src/runtime/battle-instant-skip.js embedded before sleep(); sleep/sleepVisual/waitRealTime +
// tween + B12 marker clocks + asset prepares short-circuit; skip button + render/endBattle guards).

// Kỷ Vân joins the final production owners, including skip and mixed status settlement.
// S6-roster: ky-van-runtime-v1.mjs folded. patchKyVanBattle pre-applied to source battle.html;
// patchKyVanHost game-logic pre-applied to source index.html; campaign-scene assigns live in
// src/ui/folded/afk-chest-runtime-v1-body.html (chain order preserved); campaign webp committed
// under assets/characters/ky-van/campaign. The </head> detail-layout style is a chain-position
// fragment (head append order must stay after earlier head owners). Owner KEPT + unimported
// (tests/ky-van-host.test.mjs executes its patch functions).
installFoldedFragment(root, { fragment: 'ky-van-detail-layout-head.html', id: 'ky-van-detail-layout', at: 'head' });
// Tieu Phong anchors on the Ky Van patched battle text.
// S6-roster-2: tieu-phong-runtime-v1.mjs folded. Battle half pre-applied to source
// battle.html; host game logic to source index.html; campaign-scene assigns to the afk-chest
// body fragment; </head> detail-layout style is a chain-position fragment. Campaign webp
// committed; tieu-phong-test.html added to entries. Owner kept unimported (tests execute it).
installFoldedFragment(root, { fragment: 'tieu-phong-detail-layout-head.html', id: 'tieu-phong-detail-layout', at: 'head' });
// Tích Đạo anchors on the Kỷ Vân + Tiêu Phong patched battle text.
// S6-roster-3: tich-dao-runtime-v1.mjs folded (battle -> source battle.html, host game logic ->
// source index.html, scene assigns -> afk-chest body fragment, </head> style -> chain fragment,
// campaign webp committed, tich-dao-test.html -> entries). Owner kept unimported (tests execute it).
installFoldedFragment(root, { fragment: 'tich-dao-detail-layout-head.html', id: 'tich-dao-detail-layout', at: 'head' });
// Hồng Thượng anchors on the Tích Đạo patched battle text.
// S6-roster-4: hong-thuong-runtime-v1.mjs folded (same split: battle/host/fragment/head-style,
// campaign webp committed, hong-thuong-test.html -> entries). Owner kept unimported.
installFoldedFragment(root, { fragment: 'hong-thuong-detail-layout-head.html', id: 'hong-thuong-detail-layout', at: 'head' });

// Scale the final authored clocks after the instant-skip owner has installed
// its marker short-circuit. Both paths continue sharing the same controller.
// S6-core-chain-K1 batch 6: authored-battle-speed-v1 folded into source battle.html
// (authored clock `rate` scaled by state.speed for Luc Anh/Dinh Loi/Thay Mo clip playback).
// S6-core-chain-K1 batch 7: legacy-fixed-vfx-v1 folded into source battle.html
// (beginLegacyFixedVfx/waitLegacyFixedVfx clock helpers; Luc Anh + Dinh Loi performAction
// branches use the source-time clock; Bach Dien two-phase clock markers; legacy 0.74 scale
// removed, effect durations use Math.max(1,...)).

// battle.html is now the single runtime source for iframe and iOS full-page combat.
// Do not duplicate ~1.5 MB of battle markup as base64 inside index.html; on mobile
// that keeps two copies alive exactly when the battle document starts parsing.
let embeddedIndex = readFileSync(join(out, 'index.html'), 'utf8');
const embeddedExpression = /const BATTLE_HTML_BASE64 = "[A-Za-z0-9+/=]*";/;
if (!embeddedExpression.test(embeddedIndex)) throw new Error('Embedded battle payload marker not found');
embeddedIndex = embeddedIndex.replace(embeddedExpression, 'const BATTLE_HTML_BASE64 = "";');
writeFileSync(join(out, 'index.html'), embeddedIndex);
console.log('Battle runtime served from battle.html; embedded base64 payload disabled.');
// S6-fold: seamless-battle-entry-v1.mjs folded. Host backdrop/style + document prime/ready
// owner edits are pre-applied to source index.html/battle.html; the host head style installs
// HERE at the old chain slot (last of the entry cluster 50->51->76).
// Owner KEPT UNCHANGED + unimported (tests/seamless-battle-entry.test.mjs exercises it).
installFoldedFragment(root, { fragment: 'p3-battle-entry-host-head.html', id: 'hv-seamless-entry-host', at: 'head' });
// S6-core-chain: core-screen-polish-v1.mjs folded. Brand replacements (title/brand strong ->
// An Bá Đạo; the legacy LỤC THẦN and login aria-label patterns no longer match anything at this
// slot) are pre-applied to source index.html; its 3 concatenated CSS files install as a head
// fragment at the same chain position. Owner KEPT UNCHANGED + unimported (tests read it).
// Drift rule: any of the 3 CSS files change -> regenerate this fragment same commit.
installFoldedFragment(root, { fragment: 'core-screen-polish-v1-head.html', id: 'lt-core-screen-polish', at: 'head' });
// S6-generators: loading-lossless-v1.mjs moved to scripts/build/loading-lossless.mjs
// (lossless webp icons/backgrounds + src URL rewrite + dist/loading-lossless-report.json).
const { buildLoadingLossless } = await import('./build/loading-lossless.mjs');
await buildLoadingLossless(root);
console.log(`Static preview written to ${out}`);





// S6-generators: summon-showcase-assets-v1.mjs moved to scripts/build/summon-showcase.mjs
// S6-DC-P1 (strategy A+C): 3 scene + 8 hero poster webp are still computed here; the poster
// map is now a static literal in src/ui/summon-runtime.js (SUMMON_POSTERS_BUILD) and this
// step only asserts it matches the derived map. Reads the dist-only preparationIdlePacks
// emitted above (frozen format, cross-package contract with campaign-preparation-idle).
const { finalizeSummonShowcase } = await import('./build/summon-showcase.mjs');
await finalizeSummonShowcase(root);
// Final host DATA/save registration for the authored Cổ Nương hero.
// S6-roster-5: co-nuong-main-integration.mjs folded. patchCoNuongMainIndex output is
// pre-applied to source index.html (roster-tail arrays grow 3 -> 2 shapes, then co_nuong).
// Owner kept unimported (tests/co-nuong-bridge-contract.test.mjs executes its patch fn).


// S6 deep-clean P2 m2/4: owner-refresh-20261018 battle half folded. All presentation
// rewrites are pre-applied in source battle.html (marker /* OWNER_REFRESH_20261018 */);
// installOwnerRefresh fills the /*HV_BUILD:owner-visual-runtime*/ slot with the canonical
// src/runtime/owner-visual-review.js and fingerprints owner assets. The two injected
// <style> blocks stay chain-position fragments so later head/body appenders keep their
// order (the word-mark head style has no id attr in GT bytes; guard id is chain-unique).
installFoldedFragment(root, { file: 'battle.html', fragment: 'owner-refresh-word-mark-head.html', id: 'owner-refresh-word-mark', at: 'head' });
installFoldedFragment(root, { file: 'battle.html', fragment: 'owner-hide-legacy-result-art-body.html', id: 'owner-hide-legacy-result-art', at: 'body' });
installOwnerRefresh(root);
// S6-k2-reg: be-an's host registration (BE_AN_HOST_V1 block + detail dispatch + detail runtime) is
// now pre-applied in source index.html in its chain order: owner-refresh line -> be-an -> authored
// heroes. It could not stay a build-slot insert here because authored-hero-install's host block
// replaces the `let P=null` anchor that this slot used to target.


// S6-roster-6: be-an-integration.mjs folded. patchBeAnBattle -> source battle.html; patchBeAnHost
// game logic (DATA/CHARACTER_MANIFEST/roster arrays/save migration) -> source index.html; scene
// assigns -> afk-chest body fragment; its bare <style> detail layout -> chain-position fragment.
// Owner kept unimported (tests/be-an-build.test.mjs executes its patch functions).
installFoldedFragment(root, { fragment: 'be-an-detail-layout-head.html', id: 'be-an-detail-layout', at: 'head' });
// S6-k2-reg: authored-hero-install.mjs folded. Its generated host block (DATA.heroes /
// CHARACTER_MANIFEST / AUTHORED_DETAIL_IDLE / roster arrays / detail idle) is pre-applied in
// source index.html together with owner-refresh's host patch (owner marker => host content
// already in source; deep-clean P2: the battle rewrites are pre-applied too, installer =
// slot fill + fingerprint); its scene +
// splus-id assigns are pre-applied in the afk-chest body fragment; its battle runtime is
// pre-applied in source battle.html; its authored SFX map fills the head fragment placeholder.
// Its </head> detail style stays a chain-position fragment (later head appenders land after it).
// Owner kept unimported for tests/authored-*.test.mjs.
installFoldedFragment(root, { fragment: 'authored-hero-detail-head.html', id: 'authored-hero-detail', at: 'head' });
// S6-generators: hero-doctor.mjs moved to scripts/build/hero-doctor.mjs (no-byte validator:
// asserts source hero packs + built roster/battle/SFX registration; nothing to pre-apply).
const {runHeroDoctor}=await import('./build/hero-doctor.mjs');
await runHeroDoctor(root);
console.log('HERO DOCTOR PASS '+JSON.stringify(await runHeroDoctor(root,{dist:true})));

// Final shared hit/shadow owner, after all per-hero and owner refresh patches.
// S6-core-chain-K1 batch 6: battle-hit-feedback-v1 + action-damage-total-v1 folded into source
// battle.html (src/runtime/battle-hit-feedback.js + action-damage-total.js embedded; single
// foot-shadow and hit-floater owner; S+ recovery hooks). Their head style is installed below
// as a fragment at this exact chain position so later head appenders still land after it.
installFoldedFragment(root, { file: 'battle.html', fragment: 'battle-hit-feedback-v1-head.html', id: 'action-damage-total-style', at: 'head' });
// S6 deep-clean P2 m3/4: ios-atlas-budget folded into source — battle.html now declares the
// 144 MiB iOS budget inline (maxBytes=(__hvNativeLowMemoryIOS?144*1024*1024:...)), and the
// battle-persistent-pages step still fills /*HV_BUILD:persistent-budget*/ with the -20275200
// partition. No build-time text rewrite remains.
// S6-generators: dinh-loi-mobile-atlas-v1.mjs moved to scripts/build/dinh-loi-mobile-atlas.mjs
// (phone glow-sheet table + cell-from-image draw rewrite on dist/battle.html).
const { installDinhLoiMobileAtlases } = await import('./build/dinh-loi-mobile-atlas.mjs');
installDinhLoiMobileAtlases(root);
// AFK/preparation farm: every authored hero gets a run-in + attack spec from the atlas they already ship.
// S6-generators: campaign-farm-attack-specs-v1.mjs moved to scripts/build/campaign-farm-attack-specs.mjs
// (AFK farm attack/VFX spec table + prefetch + scene budget on dist/index.html).
// S6-P3(dc): anchors replaced by slots this step owns, authored in the afk-chest fragment:
// /*HV_BUILD:farm-attack-specs*/, /*HV_BUILD:farm-prefetch*/, /*HV_BUILD:campaign-cache*/.
const { installFarmAttackSpecs } = await import('./build/campaign-farm-attack-specs.mjs');
installFarmAttackSpecs(root);
// Đình Lôi glow sheets at half size on phones: his 443 MiB of atlases evicted our heroes' idle pages (flicker).

// S6-k2-reg: hero-rarity-stars-v1.mjs folded. SSR base-star policy (rarity-stars domain inlined +
// ceremony skin/helpers + QA bypass + stars/shard registration anchors) is pre-applied to source
// index.html; its trailing <style id="hv-polished-close-controls"> stays an end-of-file fragment at
// this chain slot (installed after linh-dong's end fragment, exactly as in main). Owner kept
// unimported for tests/hero-rarity-stars.test.mjs.
installFoldedFragment(root, { fragment: 'hero-rarity-stars-end.html', id: 'hv-polished-close-controls', at: 'end' });

// Owner-requested clean tower scene preview, after legacy art owners.
// S6-DC-P1 (strategy A): the hub-main-city-art module is folded and DELETED — the background
// URL rewrite (citadel -> main-city-tower-cranes-v1) and the hub-foreground-depth <img>
// removal are pre-applied to source index.html; the static head style is a chain-position
// fragment (a source-inline </head> style would flip dist byte order). The module's
// missing-asset guard stays fail-closed here.
if (!existsSync(join(root, 'dist/assets/hub/an-ba-dao/main-city-tower-cranes-v1.webp'))) throw new Error('Main city art asset missing');
installFoldedFragment(root, { fragment: 'main-city-art-v1-head.html', id: 'hv-main-city-art-v1', at: 'head' });

// Owner 2026-11-05: SSR showcase reuses the exact detail idle renderers (optional target canvas). Keep LAST.
// S6-DC-P1 (strategy A): detail-idle-target module folded into source index.html and DELETED.
// The optional-target (target) rewrite of startLucAnh/startLinhDong/startBeAn/startOwnerRefresh
// detail idles is pre-applied to source index.html (const own=!target contract, see
// tests/hero-detail-idle-frame.test.mjs). No build step remains: the transform was
// "same text, restructured" and is silent once the (target) form is present, so a
// fail-closed assert on the source bodies replaces the deleted module.

// S6a: tower / arena / expedition concept skins moved to static fragments
// (src/ui/folded/index-concepts-*.html). Keep this call at the same position:
// these were the last writers before </head> and </body>.
const { installFoldedIndexBlocks } = await import('./folded-index-blocks.mjs');
installFoldedIndexBlocks(root);

// Owner 2026-11-11: Lo Ren mau A (anh gpt_image + thanh tien trinh ren).
// S6-coupled: forge-skin-a-v1 folded — forge-tabs / chat-ink / guild-ink / guild-sheet
// blocks committed as fragments (src/ui source files kept for reference).
installFoldedFragment(root, { fragment: 'forge-skin-a-v1-head.html', id: 'hv-forge-tabs-css', at: 'head' });
installFoldedFragment(root, { fragment: 'forge-skin-a-v1-body.html', id: 'hv-forge-tabs-js', at: 'body' });

// S6-core-chain-K1 batch 8: custom-alpha-runtime-v1 folded into source battle.html (per-hero
// CUSTOM_ALPHA body scale for Dinh Loi/Linh Dong/Luc Anh/Ong Pho/Thay Mo; the
// src/runtime/custom-alpha-scale.json table is frozen inline). Runs after every custom
// renderer owner - keep this tombstone at the same chain position.
