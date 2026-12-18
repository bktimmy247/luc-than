// Owner 2026-12-18: khởi đầu kiểu gacha. Tài khoản mới chỉ có bé An, Chiêu Mộ mở sau ải 1-1,
// một lượt ×10 tân thủ không tốn ngọc; save cũ giữ nguyên tướng đã có.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function slice(from, to) {
  const a = html.indexOf(from);
  const b = html.indexOf(to, a);
  assert.ok(a > 0 && b > a, from);
  return html.slice(a, b);
}

test('new accounts carry the gacha-start flags and only Bé An', () => {
  const flags = slice('function newAccountFlags(){', '\n}') + '\n}';
  const box = {};
  vm.runInNewContext(flags + ';this.f=newAccountFlags();', box);
  assert.equal(box.f.gachaStart20261218, true);
  assert.equal(box.f.starterTenPull, 'ready');
  assert.match(html, /squad:\[\{id:"be_an",row:"front"\}\],/);
  // defaultPlayer is one object literal: a second flags key would silently win, so there must be exactly one.
  const body = slice('function defaultPlayer(){', '\nfunction ');
  assert.equal((body.match(/\bflags:/g) || []).length - (body.match(/world:\{[^]*?flags:\{\}/) ? 1 : 0), 1);
  assert.match(body, /\}, flags:newAccountFlags\(\), freePullDay:-1,/);
});

test('migration skips every forced hero grant for gacha-start saves', () => {
  for (const re of [
    /if\(!gachaStart\)\["bach_ho_sat_than"/,
    /if\(!gachaStart&&!p\.flags\?\.beAnStarter20261018\)/,
    /if\(!gachaStart&&!p\.flags\?\.coNuongStarter20261018\)/,
    /if\(!gachaStart\) officialRoster12\.forEach/
  ]) assert.match(html, re);
  const coNuong = html.match(/if\(!gachaStart&&!p\.flags\?\.coNuongStarter20261018\)\{.*?coNuongStarter20261018=true;\}/)[0];
  const p = { heroes: { co_nuong: { owned: false } }, flags: { gachaStart20261218: true } };
  vm.runInNewContext(coNuong, { p, gachaStart: true });
  assert.equal(p.heroes.co_nuong.owned, false);
  vm.runInNewContext(coNuong, { p, gachaStart: false });
  assert.equal(p.heroes.co_nuong.owned, true);
});

test('save recovery drops the gacha-start flags so a broken old save regains its heroes', () => {
  assert.match(html, /delete player\.flags\.gachaStart20261218; delete player\.flags\.starterTenPull;/);
  const contract = readFileSync(new URL('../src/domain/save/save-contract.mjs', import.meta.url), 'utf8');
  assert.match(contract, /gachaStart20261218/);
});

test('Chiêu Mộ opens after the 1-1 win (at once for gacha-start accounts), other areas keep their chapter gate', () => {
  const code = slice('const JOURNEY_UNLOCK={', 'function featLockedText') + slice('function featLockedText', '\n');
  const run = P => { const b = { P }; vm.runInNewContext(code + ';this.s=featLocked("summon");this.f=featLocked("forge");this.t=featLockedText("summon");', b); return b; };
  const fresh = run({ clearedChapters: [], campaignStages: [0] });
  assert.equal(fresh.s, true);
  assert.equal(fresh.f, true);
  assert.match(fresh.t, /thắng ải 1-1/);
  const won = run({ clearedChapters: [], campaignStages: [1] });
  assert.equal(won.s, false);
  assert.equal(won.f, true);
  assert.equal(run({ clearedChapters: [0], campaignStages: [8] }).s, false);
  // a gacha-start account (Bé An alone) gets Chiêu Mộ from the first minute: she can't clear 1-1 solo
  const starter = run({ clearedChapters: [], campaignStages: [0], flags: { gachaStart20261218: true } });
  assert.equal(starter.s, false);
  assert.equal(starter.f, true);
});
