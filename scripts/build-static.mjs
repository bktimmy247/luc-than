import { cpSync, mkdirSync, rmSync, existsSync, copyFileSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const entries = [
  'index.html',
  'battle.html',
  'qa-dinh-loi-spacing.html',
  'assets',
  'artifacts',
  'docs',
  'RUNTIME-FILES.txt',
  'RUNTIME-PACKAGE.txt',
  'BUILD-UTC.txt',
  'SHA256SUMS.txt',
  'SIZE-REPORT.txt',
  'clean-runtime-report.json',
  'vibelab.json'
];

for (const entry of entries) {
  const src = join(root, entry);
  if (!existsSync(src)) continue;
  const dest = join(out, entry);
  const stats = statSync(src);
  if (stats.isDirectory()) cpSync(src, dest, { recursive: true });
  else { mkdirSync(join(dest, '..'), { recursive: true }); copyFileSync(src, dest); }
}

await import('./linh-dong-package-v1.mjs');
await import('./luc-anh-runtime-patch.mjs');
await import('./runtime-safety-hotfix.mjs');
await import('./bgm-runtime-patch.mjs');
await import('./ios-audio-unlock-patch.mjs');
await import('./result-audio-runtime-v1.mjs');
await import('./luc-anh-retina-sharpness-patch.mjs');
await import('./runtime-qa-polish-v2.mjs');
await import('./runtime-qa-polish-v4.mjs');
await import('./runtime-qa-polish-v5.mjs');
await import('./luc-anh-spatial-pipeline-v1.mjs');
await import('./skill-atlas-runtime-v1.mjs');
await import('./skill-atlas-registry-v1.mjs');
await import('./luc-anh-local-speed-v1.mjs');
await import('./battle-visual-polish-v1.mjs');
await import('./hero-card-dedupe-v1.mjs');
await import('./hero-roster-phase-a-v4.mjs');
await import('./hero-roster-v4-runtime-fix-v1.mjs');
await import('./combat-hero-vertical-slice-v1.mjs');
await import('./combat-domain-adapter-v1.mjs');
await import('./combat-domain-lifecycle-v1.mjs');
await import('./initiative-queue-adapter-v1.mjs');
await import('./action-policy-adapter-v1.mjs');
await import('./ai-decision-adapter-v1.mjs');
await import('./combat-event-catalog-adapter-v1.mjs');
await import('./combat-qa-inspector-v1.mjs');
await import('./pve-encounter-adapter-v1.mjs');
await import('./combat-command-adapter-v1.mjs');
await import('./skill-system-adapter-v1.mjs');
await import('./status-cooldown-adapter-v1.mjs');
await import('./hero-progression-adapter-v1.mjs');
await import('./hero-command-adapter-v1.mjs');
await import('./roster-formation-adapter-v1.mjs');
await import('./inventory-adapter-v1.mjs');
await import('./inventory-command-adapter-v1.mjs');
await import('./shop-spend-adapter-v1.mjs');
await import('./forge-command-adapter-v1.mjs');
await import('./enhance-command-adapter-v1.mjs');
await import('./equip-command-adapter-v1.mjs');
await import('./salvage-command-adapter-v1.mjs');
await import('./summon-command-adapter-v1.mjs');
await import('./quest-command-adapter-v1.mjs');
await import('./signin-command-adapter-v1.mjs');
await import('./activity-milestone-adapter-v1.mjs');
await import('./weekly-milestone-adapter-v1.mjs');
await import('./arena-command-adapter-v1.mjs');
await import('./guild-mission-adapter-v1.mjs');
await import('./guild-war-command-adapter-v1.mjs');
await import('./guild-boss-command-adapter-v1.mjs');
await import('./guild-shop-command-adapter-v1.mjs');
await import('./hero-ui-readmodel-v1.mjs');
await import('./hub-icon-dedupe-v1.mjs');
await import('./ui-domain-readmodel-v1.mjs');
await import('./combat-report-ui-v1.mjs');
await import('./formation-command-adapter-v1.mjs');
await import('./save-migration-adapter-v1.mjs');
await import('./season-reward-adapter-v1.mjs');
await import('./mail-command-adapter-v1.mjs');
await import('./social-command-adapter-v1.mjs');
await import('./asset-slot-manifest-adapter-v1.mjs');
await import('./linh-dong-index-v1.mjs');
await import('./linh-dong-runtime-v1.mjs');

// Keep the integrated iframe on the same patched battle document as the direct route.
const embeddedBattle = readFileSync(join(out, 'battle.html'));
let embeddedIndex = readFileSync(join(out, 'index.html'), 'utf8');
const encodedBattle = Buffer.from(embeddedBattle, 'utf8').toString('base64');
const embeddedExpression = /const BATTLE_HTML_BASE64 = "[A-Za-z0-9+/=]+";/;
if (!embeddedExpression.test(embeddedIndex)) throw new Error('Embedded battle payload marker not found');
embeddedIndex = embeddedIndex.replace(embeddedExpression, `const BATTLE_HTML_BASE64 = "${encodedBattle}";`);
writeFileSync(join(out, 'index.html'), embeddedIndex);
console.log(`Embedded battle payload synced: ${embeddedBattle.length} bytes`);
console.log(`Static preview written to ${out}`);
