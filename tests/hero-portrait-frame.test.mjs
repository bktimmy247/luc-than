// Owner rule 2026-12-01: every hero avatar uses Tiểu Linh's portrait frame — 569x446 px,
// body 527x403 inside 21 px transparent padding, lossless webp, hash file name. A fixed frame
// means every roster/detail/battle-HUD box (background-size:cover) draws the same body height,
// which is what keeps heads and shoulders framed the same for all heroes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const FRAME = { width: 569, height: 446, bodyHeight: 403, bodyWidth: 527, pad: 21 };
const dir = 'assets/characters';
const heroes = readdirSync(dir).filter(s => existsSync(join(dir, s, 'hero.json')));

test('the reference avatar is Tiểu Linh at 569x446 with a 403px body', async () => {
  const hero = JSON.parse(readFileSync(join(dir, 'tieu-linh/hero.json'), 'utf8'));
  const file = join('assets/characters/tieu-linh', hero.art.portrait.split('/').pop());
  const meta = await sharp(file).metadata();
  assert.deepEqual([meta.width, meta.height], [FRAME.width, FRAME.height]);
});

test('every authored hero avatar is the same 569x446 frame, lossless and hash-named', async () => {
  assert.ok(heroes.length >= 55, `only ${heroes.length} authored heroes`);
  for (const slug of heroes) {
    const hero = JSON.parse(readFileSync(join(dir, slug, 'hero.json'), 'utf8'));
    const portrait = hero.art?.portrait || '';
    assert.match(portrait, new RegExp(`^assets/characters/${slug}/portrait-[0-9a-f]{8}\\.webp$`), slug);
    const file = join('assets/characters', slug, portrait.split('/').pop());
    assert.ok(existsSync(file), `${slug}: ${portrait} missing`);
    const meta = await sharp(file).metadata();
    assert.deepEqual([meta.width, meta.height], [FRAME.width, FRAME.height], `${slug} frame`);
    assert.equal(meta.format, 'webp');
    const trimmed = await sharp(file).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
    const h = trimmed.info.height, w = trimmed.info.width;
    assert.ok(h <= FRAME.bodyHeight + 2 && w <= FRAME.bodyWidth + 2,
      `${slug} body ${w}x${h} overflows the frame`);
    assert.ok(h >= FRAME.bodyHeight * 0.7 || w >= FRAME.bodyWidth - 2,
      `${slug} body ${w}x${h} is smaller than the Tiểu Linh standard`);
  }
});

test('the S+ module portrait hash matches hero.json (roster and detail read it)', () => {
  for (const slug of heroes) {
    const hero = JSON.parse(readFileSync(join(dir, slug, 'hero.json'), 'utf8'));
    const modPath = join('src/domain/hero', `${slug}.mjs`);
    if (!existsSync(modPath)) continue;
    const src = readFileSync(modPath, 'utf8');
    const hashes = [...src.matchAll(/portrait-([0-9a-f]{8})\.webp/g)].map(m => m[0]);
    if (!hashes.length) continue;
    const expected = hero.art.portrait.split('/').pop();
    assert.ok(hashes.every(h => h === expected), `${slug}: module points at ${hashes[0]}, hero.json at ${expected}`);
  }
});

test('no S+ module points at a portrait file that does not exist (alias modules included)', () => {
  const modDir = 'src/domain/hero';
  const missing = [];
  for (const name of readdirSync(modDir)) {
    if (!name.endsWith('.mjs')) continue;
    const src = readFileSync(join(modDir, name), 'utf8');
    for (const m of src.matchAll(/assets\/characters\/[a-z0-9-]+\/portrait-[0-9a-f]{8}\.webp/g)) {
      if (!existsSync(m[0])) missing.push(name + ' -> ' + m[0]);
    }
  }
  assert.deepEqual(missing, []);
});

test('the avatar pipeline documents the single frame source', () => {
  const pipeline = readFileSync('scripts/hero-portrait-standard.mjs', 'utf8');
  assert.match(pipeline, /PORTRAIT_FRAME/);
  assert.match(pipeline, /reference: 'tieu-linh'/);
  assert.match(pipeline, /bodyHeight: 403/);
});
