import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { installBootShellPreview } from '../scripts/build/boot-shell-preview.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('build embeds a bounded WebP of the current loading art before the page renders', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'boot-shell-preview-'));
  try {
    await mkdir(join(dir, 'dist'));
    await symlink(join(root, 'assets'), join(dir, 'assets'), 'dir');
    const index = join(dir, 'dist', 'index.html');
    await writeFile(index, '<!doctype html><html><head><title>Game</title></head><body></body></html>');
    await installBootShellPreview(dir);
    const first = await readFile(index, 'utf8');
    const data = first.match(/<head><style id="hv-boot-shell-preview">#hvBoot\{--hvb-preview:url\("data:image\/webp;base64,([\w+/=]+)"\)/)?.[1];
    assert.ok(data);
    const preview = Buffer.from(data, 'base64');
    assert.ok(preview.length <= 6 * 1024, 'inline compression budget');
    const original = await sharp(join(root, 'assets/ui/loading/boot-bg.webp')).metadata();
    const small = await sharp(preview).metadata();
    assert.equal(small.format, 'webp');
    assert.equal(small.width, 144);
    assert.ok(Math.abs(small.height - 144 * original.height / original.width) <= 1, 'keep the artist’s framing');
    await installBootShellPreview(dir);
    assert.equal(await readFile(index, 'utf8'), first, 'no duplicated inline asset');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('real loading owner layers the full painting over the inline fallback without swapping markup', async () => {
  const owner = await readFile(join(root, 'src/ui/boot-loader.js'), 'utf8');
  const folded = await readFile(join(root, 'src/ui/folded/team-3d-v1-body.html'), 'utf8');
  assert.match(owner, /background-image:url\('assets\/ui\/loading\/boot-bg\.webp'\),var\(--hvb-preview,none\)/);
  assert.match(owner, /background-position:center;background-size:cover/);
  assert.match(owner, /role="progressbar" aria-label="Tiến độ tải game" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"/);
  assert.match(owner, /setAttribute\?\.\('aria-valuenow', String\(v\)\)/);
  assert.match(owner, /@media \(prefers-reduced-motion:reduce\)/);
  assert.ok(folded.includes(owner));
});
