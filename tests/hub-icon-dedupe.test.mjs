import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const hub = await readFile(new URL('index.html', root), 'utf8');
const patch = await readFile(new URL('scripts/hub-icon-dedupe-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');

 test('Hub keeps distinct icons for Nhiệm vụ, Lịch Luyện and Giao việc', async () => {
  await access(new URL('assets/ui/menu-v3233/icons/quests.svg', root));
  assert.match(patch, /quests\.svg/);
  assert.match(patch, /labelAct\('daily','quests','Nhiệm vụ'\)/);
  assert.match(hub, /labelAct\('jobs','missions','Giao việc'\)/);
  assert.match(hub, /act\('daily','daily','Lịch Luyện'/);
  assert.match(build, /hub-icon-dedupe-v1\.mjs/);
  assert.match(hub, /labelAct\('daily','daily','Nhiệm vụ'\)/);
});

test('quest icon is an original accessible SVG asset', async () => {
  const svg = await readFile(new URL('assets/ui/menu-v3233/icons/quests.svg', root), 'utf8');
  assert.match(svg, /aria-label="Nhiệm vụ"/);
  assert.match(svg, /viewBox="0 0 96 96"/);
  assert.match(svg, /#176c65/);
});
