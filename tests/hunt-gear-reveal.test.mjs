import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const plain = s => s.replace(/^export /gm, '').replace(/^<script[^>]*>/, '').replace(/<\/script>\s*$/, '');
const paths = ['src/ui/hunt-runtime.js', 'src/ui/folded/hunt-runtime-v1-body.html'];
function load(path) {
  const queued = [];
  const observed = { mails: 0, announced: 0, reject: false };
  const context = createContext({
    window: { HV_MARQUEE: { announce() { observed.announced++; } } }, document: { body: {} },
    ST: { screen: 'hunt' }, DATA: { encounters: {} }, today: () => 30,
    P: {
      stamina: 120, clearedChapters: [0, 1, 2], hunt: { day: 30, attempts: 2, contract: 'finisher' },
      itemSeq: 1, inventory: [{ uid: 10, from: 'stage' }], gearPity: { hunt: 10 },
      gearDay: {}, gold: 500, gems: 800, so: 0
    },
    questProgress() {}, refreshResbar() {}, runBattle() {}, refreshStamina() {}, persist() {}, toast() {},
    itemName: () => 'Trang bị', sendMail() { observed.mails++; }, addJournal() {}, chatSys() {},
    requestAnimationFrame: f => queued.push(f)
  });
  for (const file of ['src/domain/transaction/receipt-contract.mjs', 'src/domain/equipment/gear-drops.mjs',
    ...(path.endsWith('.js') ? ['src/domain/hunt/hunt-run.mjs'] : [])]) runInContext(plain(read(file)), context);
  context.hvRunCommittedTransaction = (opts) =>
    observed.reject && opts.source === 'hunt.settle' ? { ok: false, code: 'SAVE_FAILED' }
      : runInContext('executeLocalTransaction', context)({ ...opts, state: context.P });
  context.hvReceiptForCommand = key => {
    const receipt = runInContext('getTransactionReceipt', context)(context.P, key);
    return receipt ? { ok: receipt.status === 'success', duplicate: true, receipt } : null;
  };
  runInContext(plain(read(path)), context);
  return { c: context, api: context.window.HonVietHunt, queued, observed };
}
const result = { dmg: 92250, hpMax: 92250, killed: true, addsDown: true };

for (const path of paths) {
  test(path + ': real SSR pity drop, inventory and currency share receipt; duplicate cannot replay', () => {
    const { c, api, queued, observed } = load(path);
    assert.equal(api.start().ok, true);
    assert.equal(c.P.stamina, 114);
    const first = api.applySettle(result);
    assert.equal(first.ok, true);
    assert.equal(first.receipt.result.gearUid, 11);
    assert.equal(c.P.inventory.at(-1).rar, 'ssr');
    assert.equal(c.P.inventory.at(-1).from, 'boss');
    assert.equal(c.P.itemSeq, 11);
    assert.equal(c.P.gems, 860); // original 40 kill + 20 contract
    assert.equal(c.P.gearPity.hunt, 0);
    assert.equal(c.P.gearDay['ca_voi_nuot_trang:30'], 1);
    assert.equal(queued.length, 1);
    const reward = JSON.stringify(c.P);
    const delivery = [observed.mails, observed.announced];
    assert.equal(api.applySettle(result).duplicate, true);
    assert.equal(JSON.stringify(c.P), reward);
    assert.equal(queued.length, 1);
    assert.deepEqual([observed.mails, observed.announced], delivery);
    assert.equal(api.start().ok, true);
    const second = api.applySettle(result);
    assert.equal(second.ok, true);
    assert.equal(second.receipt.result.gearUid, 12);
    assert.equal(c.P.inventory.length, 3);
    assert.equal(c.P.gems, 900);
    assert.equal(queued.length, 2);
  });

  test(path + ': failed settlement never publishes gear, payout, or a reveal', () => {
    const { c, api, queued, observed } = load(path);
    assert.equal(api.start().ok, true);
    observed.reject = true;
    const before = JSON.stringify(c.P);
    assert.equal(api.applySettle(result).ok, false);
    assert.equal(JSON.stringify(c.P), before);
    assert.equal(queued.length, 0);
    assert.equal(observed.mails, 0);
    assert.equal(observed.announced, 0);
  });
}

test('uses committed receipt item and existing account gear owner; reveal motion is optional', () => {
  for (const path of paths) {
    const src = read(path);
    assert.match(src, /tx\.receipt\?\.result\?\.gearUid/);
    assert.match(src, /HonVietAccountGear\?\.heroDetailGear/);
    assert.match(src, /api\.change\(slotId, uid, 'equip'\)/);
    assert.match(src, /Để sau/);
    assert.match(src, /legendary \? 'hunt-gear-reveal-ssr' : 'hunt-gear-reveal-ss'/);
    assert.match(src, /group: 'ui'/);
  }
  for (const path of ['src/ui/hunt-screen.css', 'src/ui/folded/hunt-runtime-v1-head.html']) {
    const css = read(path);
    assert.match(css, /prefers-reduced-motion:reduce[^}]+animation:none/);
    assert.match(css, /is-epic[^}]+560ms/);
    assert.match(css, /is-legendary[^}]+1100ms/);
  }
});
