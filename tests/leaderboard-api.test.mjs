import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMemoryStore } from '../src/server/store.mjs';
import { createApp } from '../src/server/app.mjs';

// Ke hoach #543 viec 1.4: bang xep hang ghi ro la chua kiem.
async function setup() {
  const handle = createApp({ store: createMemoryStore(), secret: 'lb-secret', now: () => 1_700_000_000_000 });
  const reg = async user => (await handle('POST', '/api/register', { body: { user, pass: 'matkhau1' }, headers: {}, query: {} })).json.token;
  const call = (token, m, p, { body, query } = {}) => handle(m, p, { body, headers: { authorization: 'Bearer ' + token }, query: query || {} });
  return { reg, call };
}

test('leaderboard response says verified:false and keeps the same ordering', async () => {
  const { reg, call } = await setup();
  const rows = [['DauSi_A', 900, 3], ['DauSi_B', 400, 9], ['DauSi_C', 1500, 1]];
  const tokens = {};
  for (const [u, power, towerBest] of rows) {
    tokens[u] = await reg(u);
    assert.equal((await call(tokens[u], 'POST', '/api/profile', { body: { power, towerBest, chapter: 1, squad: [] } })).status, 200);
  }
  const power = await call(tokens.DauSi_A, 'GET', '/api/leaderboard', { query: { by: 'power' } });
  assert.equal(power.status, 200);
  assert.equal(power.json.verified, false);
  assert.deepEqual(power.json.top.map(r => r.user), ['DauSi_C', 'DauSi_A', 'DauSi_B']);
  const tower = await call(tokens.DauSi_A, 'GET', '/api/leaderboard', { query: { by: 'tower' } });
  assert.equal(tower.json.verified, false);
  assert.deepEqual(tower.json.top.map(r => r.user), ['DauSi_B', 'DauSi_A', 'DauSi_C']);
});

test('leaderboard UI shows the unverified note when verified === false', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const a = html.indexOf('async function netLeaderboard(by)'), b = html.indexOf('async function netAuth(', a);
  const fn = html.slice(a, b);
  assert.match(fn, /j\.verified===false/);
  assert.match(fn, /Số liệu do người chơi gửi, chưa được máy chủ kiểm\./);
});
