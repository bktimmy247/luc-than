import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { normalizeBachBao } from '../src/domain/festival/festival-run.mjs';
import { normalizeArena, prepareRivalsLocal } from '../src/domain/arena/arena-match.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = file => readFileSync(join(root, file), 'utf8');

test('festival normalize keeps Bách Bảo Rương fields it does not own', () => {
  const kept = normalizeBachBao({ spins: 2, pts: 140, pool: ['a'], supPity: 7, bet: 3, crafted: 1, day: 9 });
  assert.equal(kept.spins, 2);
  assert.equal(kept.pts, 140);
  assert.deepEqual(kept.pool, ['a']);
  assert.equal(kept.supPity, 7);
  assert.equal(kept.bet, 3);
  assert.equal(kept.crafted, 1);
  assert.equal(kept.day, 9);
});

test('festival build uses the canonical domain and UI sources', () => {
  const dist = src('dist/index.html');
  const domain = src('src/domain/festival/festival-run.mjs').replace(/^export /gm, '');
  const runtime = src('src/ui/festival-runtime.js');
  const css = src('src/ui/festival-screen.css');
  const script = `<script id="hv-festival-js">(()=>{\n${domain}\n${runtime}\n})();</script>\n`;
  assert.equal(dist.split('id="hv-festival-js"').length - 1, 1);
  assert.ok(dist.includes(script));
  assert.ok(dist.includes(`<style id="hv-festival-css">${css}</style>\n`));
});

test('arena rival refresh keeps rivalry progress', () => {
  const rivalry = { day: 3, deeds: ['first'], marks: 1, claimed: [], grudges: {}, wins: 1, losses: 0, revenges: 0, leaps: 0 };
  assert.deepEqual(normalizeArena({ rank: 900, rivalry }).rivalry, rivalry);
  const refreshed = prepareRivalsLocal({ arena: { rank: 900, rivalry } });
  assert.deepEqual(refreshed.arena.rivalry, rivalry);
  assert.equal('rivalry' in normalizeArena({ rank: 900 }), false);
  assert.match(src('src/ui/folded/arena-runtime-v1-body.html'), /rivalry: \{ \.\.\.row\.rivalry \}/);
});

test('breakthrough reads and spends the Tinh that rewards grant', () => {
  const html = src('index.html');
  assert.match(html, /prepareBreakthrough\(P,id,\{[^}]*tinh:P\.tinh\|\|0\}\)/);
  assert.match(html, /P\.tinh=\(P\.tinh\|\|0\)-check\.cost\.tinh;/);
  for (const f of ['src/ui/hero-detail-tabs.js', 'src/ui/folded/hero-detail-tabs-body.html']) {
    assert.doesNotMatch(src(f), /econ\(\)\.tinh/);
  }
});

test('guild daily cap and guild boss reset with the day', () => {
  const html = src('index.html');
  assert.match(html, /P\.guild\.missions\.day!==today\(\)\)\{[^}]*\};P\.guild\.dailyEarned=0;\}/);
  assert.match(html, /P\.guild\.boss\.day!==today\(\)\)\{[^}]*P\.guild\.boss\.phase=1;P\.guild\.boss\.cleared=\[\];\}/);
});
