// Anti-regression (2026-12-01): Hồ Nương replaced Tịch Dao for good. No retired Tịch Dao
// image may be referenced anywhere, every character page must be content-hashed (the site
// serves /assets immutable for a year, so a reused name resurrects the old art from a
// player's cache), and the battle renderer may not fall back to another atlas cell.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync, statSync} from 'node:fs';
import {join, extname} from 'node:path';

const root = process.cwd();
const dir = join(root, 'assets/characters/tich-dao');
const meta = JSON.parse(readFileSync(join(dir, 'runtime-meta.json'), 'utf8'));

// Files that carried the retired Tịch Dao drawings (deleted 2026-12-01).
const RETIRED = [
  'assets/characters/tich-dao/basic.webp',
  'assets/characters/tich-dao/hit.webp',
  'assets/characters/tich-dao/ultimate.webp',
  'assets/characters/tich-dao/campaign/basic.webp',
];

const SCAN_DIRS = ['src', 'scripts', 'tests'];
const SCAN_FILES = ['battle.html', 'index.html', 'tich-dao-test.html'];
const HASHED = /-[0-9a-f]{8}\.webp$/;

function walk(d, out = []) {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === 'node_modules' || name === 'docs' || name === 'evidence') continue;
      walk(p, out);
    } else if (['.mjs', '.js', '.html', '.json'].includes(extname(p))) out.push(p);
  }
  return out;
}

const sources = () => [
  ...SCAN_DIRS.flatMap(d => walk(join(root, d))),
  ...SCAN_FILES.map(f => join(root, f)).filter(existsSync),
];

test('no retired Tịch Dao image file exists or is referenced', () => {
  for (const rel of RETIRED) {
    assert.equal(existsSync(join(root, rel)), false, `${rel} must be deleted (retired Tịch Dao art)`);
    const base = rel.split('/').pop();
    for (const file of sources()) {
      if (file.endsWith('ho-nuong-tich-dao-purge.test.mjs')) continue; // holds the retired names on purpose
      const text = readFileSync(file, 'utf8');
      const ref = new RegExp(`tich-dao/[^"'\\s)]*${base.replace('.', '\\.')}`);
      if (/basic\.webp$/.test(rel) || /hit\.webp$/.test(rel) || /ultimate\.webp$/.test(rel)) {
        // Same basenames exist for other heroes; only the tich-dao folder is forbidden.
        assert.doesNotMatch(text, ref, `${file} still references ${rel}`);
      }
    }
  }
});

test('every character atlas a tich-dao clip points at exists and is content-hashed', () => {
  for (const [key, clip] of Object.entries(meta.clips)) {
    if (key.startsWith('vfx')) continue;
    const file = join(dir, clip.file);
    assert.ok(existsSync(file), `clip ${key} -> ${clip.file} missing`);
    assert.match(clip.file, HASHED, `clip ${key} file ${clip.file} must be <name>-<8 hex>.webp (immutable cache)`);
  }
  assert.match(meta.idleVisual.avatar, HASHED, 'avatar must be content-hashed');
  assert.deepEqual(meta.idleVisual.files, ['idle-authored-0', 'idle-authored-1', 'idle-authored-2', 'idle-authored-3']
    .map(k => meta.clips[k].file), 'detail viewer page list must match the hashed clip files');
  for (const file of meta.idleVisual.files) assert.ok(existsSync(join(dir, file)), file);
  assert.match(meta.detail.file, HASHED, 'detail atlas must be content-hashed');
});

test('battle renderer keeps Hồ Nương art only: no cross-atlas fallback', () => {
  const runtime = readFileSync(join(root, 'src/runtime/tich-dao.js'), 'utf8');
  assert.doesNotMatch(runtime, /tichDaoPaint\(copy,u,'standing'/, 'missing clip frames must hold the last Hồ Nương frame, never paint standing');
  assert.match(runtime, /const paintBody=copy=>tichDaoPaint\(copy,u,key,frame\);/, 'paintBody must be single-source');
  assert.doesNotMatch(runtime, /basic\.webp|hit\.webp|ultimate\.webp/);
});

test('campaign/AFK + roster assets are content-hashed so a cached old art cannot return', () => {
  const installer = readFileSync(join(root, 'scripts/tich-dao-runtime-v1.mjs'), 'utf8');
  assert.doesNotMatch(installer, /campaign\/idle-authored-0\.webp|'idle-authored-'\+key|idle-poster\.webp'/);
  assert.match(installer, /meta\.clips\['idle-authored-0'\]\.file/, 'campaign descriptors take the hashed page name');
  assert.match(installer, /roster-open-eyes-/, 'roster portrait is generated under a content-hashed name');
  const roster = readFileSync(join(root, 'src/domain/hero/roster-portrait.mjs'), 'utf8');
  assert.doesNotMatch(roster, /tich-dao\/roster-open-eyes\.webp/, 'roster portrait path must be hashed/tokenised');
});

test('hero module points portrait, card, hud icon and atlas at the live Hồ Nương pack', () => {
  const hero = readFileSync(join(root, 'src/domain/hero/tich-dao.mjs'), 'utf8');
  const art = hero.match(/art:\{([^}]*)\}/)?.[1] || '';
  assert.match(art, /portrait:'assets\/characters\/tich-dao\/avatar-[0-9a-f]{8}\.webp'/);
  assert.match(art, /atlas:'assets\/characters\/tich-dao\/idle-0-fb32721c\.webp'/);
  assert.doesNotMatch(art, /basic\.webp|avatar\.webp'/);
});
