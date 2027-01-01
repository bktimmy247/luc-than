import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { ROSTER_AVATARS, ROSTER_AVATAR_LANDMARK, rosterAvatar, rosterPortraitLandmark, rosterPortraitStyle } from '../src/domain/hero/roster-portrait.mjs';

// Owner 01/01/2027: "làm nét ảnh đại diện toàn bộ tướng trong giao diện tướng". The card zooms in on the face, so a
// full-body 569x446 portrait was enlarged about 2 times, 3 at worst, on a 3x phone. Each hero now has a close-up at display size.
const at = path => new URL('../' + path, import.meta.url);
const SIZE = [408, 552];

test('every roster avatar exists under its content hash, with the shared geometry and a sane weight', async () => {
  let total = 0;
  for (const [source, avatar] of Object.entries(ROSTER_AVATARS)) {
    const bytes = readFileSync(at(avatar));
    assert.equal(avatar.match(/roster-avatar-([0-9a-f]{8})\.webp$/)[1], createHash('sha256').update(bytes).digest('hex').slice(0, 8), avatar);
    assert.equal(avatar.split('/')[2], source.split('/')[2], `${source} must show the same hero`);
    const meta = await sharp(bytes).metadata();
    assert.deepEqual([meta.width, meta.height], SIZE, avatar);
    assert.ok(bytes.length < 150_000, `${avatar}: ${bytes.length} bytes`);
    total += bytes.length;
  }
  assert.ok(total < 9_000_000, `${total} bytes for the whole list`);
});

test('no avatar file is left behind after a rebuild', () => {
  const named = new Set(Object.values(ROSTER_AVATARS));
  for (const slug of readdirSync(at('assets/characters'))) {
    for (const f of readdirSync(at('assets/characters/' + slug))) {
      if (/^roster-avatar-/.test(f)) assert.ok(named.has(`assets/characters/${slug}/${f}`), `${slug}/${f} is not used`);
    }
  }
});

test('avatars keep the shared face position and are not enlarged on a 3x phone', () => {
  const avatar = Object.values(ROSTER_AVATARS)[0];
  assert.equal(rosterPortraitLandmark(avatar), ROSTER_AVATAR_LANDMARK);
  const scale = Number(rosterPortraitStyle(avatar).match(/width:([\d.]+)%/)[1]) / 100;
  const art = (390 - 36) / 3 - 6; // one card of the three-column list on a 390 px wide phone
  assert.ok(art * scale * 3 / SIZE[0] <= 1, 'enlarged at 390 px');
  assert.ok(scale > 1, 'the picture must cover the card');
});

test('a hero whose portrait was re-packed falls back to the new portrait, never to an old avatar', () => {
  assert.equal(rosterAvatar('assets/characters/tieu-linh/portrait-00000000.webp'), 'assets/characters/tieu-linh/portrait-00000000.webp');
  assert.equal(rosterAvatar(undefined), undefined);
});

test('the shipped hero list carries the same avatar table as the source module', () => {
  const table = text => text.match(/const ROSTER_AVATARS = Object\.freeze\(\{([\s\S]*?)\n\}\);/)[1];
  const shipped = readFileSync(at('src/ui/folded/hero-roster-phase-a-v4-body.html'), 'utf8');
  assert.equal(table(shipped), table(readFileSync(at('src/domain/hero/roster-portrait.mjs'), 'utf8')));
  for (const file of ['src/ui/folded/hero-roster-phase-a-v4-body.html', 'src/ui/hero-roster-runtime.js'])
    assert.match(readFileSync(at(file), 'utf8'), /portraitFor: id => rosterAvatar\(rosterPortraitSource\(/, file);
});
