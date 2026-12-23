import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { executeLocalTransaction, getTransactionReceipt } from '../src/domain/transaction/receipt-contract.mjs';
import { prepareSaveState } from '../src/domain/save/save-contract.mjs';
import { normalizeRogue, rogueClearGems, rogueGoldGain, ROGUE_ROUTES } from '../src/domain/expedition/expedition-run.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const body = read('src/ui/folded/expedition-runtime-v1-body.html');
const domain = read('src/domain/expedition/expedition-run.mjs').replace(/^export /gm, '');
const ui = read('src/ui/expedition-runtime.js');
const helper = read('scripts/transaction-contract-v1.mjs').split('const helper = `')[1].split('function hvApplyClanXp')[0];
const shell = read('index.html');
const weekly = shell.match(/^function weeklyProgress\(.*$/m)[0];
const journal = shell.match(/^function addJournal\(.*$/m)[0];

function fixture(initial = {}) {
  const noop = () => {};
  const ctx = {
    P: { gold: 400, gems: 10, stamina: 120, heroes: {}, revision: 1, daily: {}, journal: [], weekly: { quests: [{ id: 'q', progress: 0, claimed: false }] }, ...initial },
    DATA: { heroes: {}, encounters: {} }, ST: {}, window: {},
    document: { body: {}, getElementById: () => null },
    renderExpedition: noop, startRogueRun: noop, abandonRogue: noop,
    rogueChooseRoute: noop, rogueChooseBlessing: noop, rogueReroll: noop, startRogueBattle: noop,
    executeLocalTransaction, getTransactionReceipt, refreshResbar: noop,
    ensureWeeklyReset: noop, WEEKLY_QUESTS: [{ id: 'q', type: 'rogue', goal: 100 }],
    toasts: [], routes: [], callbacks: [], failSave: false,
  };
  ctx.toast = message => ctx.toasts.push(message);
  ctx.navTo = screen => ctx.routes.push(screen);
  ctx.runBattle = (id, callback) => { assert.equal(id, '__rogue'); ctx.callbacks.push(callback); };
  ctx.persist = () => {
    if (ctx.failSave) return false;
    ctx.P = prepareSaveState(ctx.P, { previousRevision: ctx.P.revision });
    ctx.saved = JSON.stringify(ctx.P);
    return true;
  };
  vm.createContext(ctx);
  vm.runInContext(helper + '\n' + weekly + '\n' + journal + '\n' + body.replace(/^<script[^>]*>/, '').replace(/<\/script>\s*$/, ''), ctx);
  return ctx;
}
function winFloor(ctx) {
  if (ctx.P.rogue.floor < 5) ctx.rogueChooseRoute('rift');
  ctx.startRogueBattle();
  const cb = ctx.callbacks.at(-1);
  cb(true);
  return cb;
}
function clear(ctx) {
  ctx.startRogueRun();
  for (let floor = 1; floor <= 5; floor++) {
    winFloor(ctx);
    if (floor < 5) ctx.rogueChooseBlessing(ctx.P.rogue.offer[0]);
  }
}

test('shipping expedition owner matches source and domain', () => {
  assert.equal(body, `<script id="hv-expedition-js">(()=>{\n${domain}\n${ui}\n})();</script>\n`);
});

test('same floor, same reroll and blessing in separate journeys persist and stale callbacks cannot spend or reward', () => {
  const ctx = fixture();
  const completed = [];
  for (let n = 1; n <= 2; n++) {
    ctx.startRogueRun();
    assert.equal(ctx.P.rogue.journeySeq, n);
    ctx.rogueChooseRoute('rift');
    ctx.rogueChooseRoute('mist');
    ctx.rogueChooseRoute('rift');
    assert.equal(ctx.P.rogue.route, 'rift');
    const before = ctx.P.gold;
    const cb = winFloor(ctx);
    assert.equal(ctx.P.gold - before, rogueGoldGain(1, ROGUE_ROUTES.rift));
    assert.equal(ctx.P.rogue.sigils, 2);
    assert.equal(ctx.P.rogue.pending, true);
    assert.equal(ctx.P.weekly.quests[0].progress, n);
    const saved = ctx.saved;
    // Duplicate callbacks, including a conflicting late loss, must not reopen or mutate.
    cb(true); cb(false);
    assert.equal(ctx.saved, saved);
    ctx.P = JSON.parse(ctx.saved);
    ctx.rogueReroll();
    assert.equal(ctx.P.rogue.sigils, 0);
    assert.equal(ctx.P.rogue.rerolls, 1);
    const id = ctx.P.rogue.offer[0];
    ctx.rogueChooseBlessing(id);
    assert.equal(ctx.P.rogue.floor, 2);
    assert.equal(ctx.P.rogue.blessings[0], id);
    ctx.abandonRogue();
    assert.equal(ctx.P.rogue.journeySeq, n);
    completed.push(cb);
  }
  ctx.startRogueRun(); ctx.rogueChooseRoute('rift');
  const saved = ctx.saved;
  completed.forEach(cb => { cb(true); cb(false); });
  assert.equal(ctx.saved, saved);
  assert.equal(ctx.P.rogue.floor, 1);
  assert.equal(ctx.P.rogue.pending, false);
});

test('two full clears, then two losses, use distinct receipts and preserve the record', () => {
  const ctx = fixture();
  clear(ctx); clear(ctx);
  assert.equal(ctx.P.gems, 10 + 2 * rogueClearGems(8));
  assert.equal(ctx.P.weekly.quests[0].progress, 10);
  assert.equal(ctx.P.journal.length, 2);
  assert.equal(ctx.P.rogue.best, 5);
  assert.equal(ctx.P.rogue.active, false);
  for (let i = 0; i < 2; i++) {
    ctx.startRogueRun(); ctx.rogueChooseRoute('rift'); ctx.startRogueBattle();
    ctx.callbacks.at(-1)(false);
    assert.equal(ctx.P.rogue.active, false);
    assert.equal(ctx.P.rogue.best, 5);
  }
  assert.equal(ctx.P.weekly.quests[0].progress, 10);
});

test('legacy saved in-progress journey resumes; failed save rolls back rewards and weekly progress', () => {
  const ctx = fixture({ rogue: { active: true, floor: 1, route: 'rift', best: 3 } });
  assert.equal(normalizeRogue(ctx.P.rogue).journeySeq, 0);
  ctx.startRogueBattle();
  const cb = ctx.callbacks.at(-1);
  ctx.failSave = true;
  cb(true);
  assert.equal(ctx.P.gold, 400);
  assert.equal(ctx.P.rogue.pending, undefined);
  assert.equal(ctx.P.weekly.quests[0].progress, 0);
  ctx.failSave = false;
  cb(true);
  assert.equal(ctx.P.rogue.pending, true);
  assert.equal(ctx.P.rogue.best, 3);
  assert.equal(ctx.P.weekly.quests[0].progress, 1);
});
