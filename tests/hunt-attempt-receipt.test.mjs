import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const plain = s => s.replace(/^export /gm, '').replace(/^<script[^>]*>/, '').replace(/<\/script>\s*$/, '');

function load(path) {
  const observed = { day: 30, fail: null, announced: 0, quests: 0, battles: 0, toasts: [] };
  const c = createContext({
    URLSearchParams,
    P: {
      revision: 0, stamina: 120, clearedChapters: [0, 1, 2], gold: 500, gems: 800, so: 0, shards: {},
      hunt: { day: 30, attempts: 2, contract: null, contractDone: false, marks: {}, best: {}, claimedMarks: {} },
      inventory: [{ uid: 1, rar: 'a', slot: 'armor' }], itemSeq: 1, gearPity: { hunt: 10 }, gearDay: {},
      daily: { signInDay: 2 }, mail: [], mailSeq: 0, journal: [], chat: []
    },
    window: { HV_MARQUEE: { announce() { observed.announced++; } } },
    document: { body: {}, getElementById: () => null, querySelectorAll: () => [] },
    ST: {}, DATA: { encounters: {} }, today: () => observed.day,
    refreshStamina() {}, refreshResbar() {}, persist() { return true; }, navTo() {},
    questProgress() { observed.quests++; },
    runBattle(id, callback) { assert.equal(id, '__hunt'); observed.battles++; observed.callback = callback; },
    itemName: () => 'Trang bị', toast: t => observed.toasts.push(t),
    // These legacy side-effect owners must not be called: all durable records
    // are in the single reward transaction, and legacy fallback would bypass it.
    sendMail() { throw Error('mail outside transaction'); },
    addJournal() { throw Error('journal outside transaction'); },
    chatSys() { throw Error('chat outside transaction'); },
    selectHuntContract() { throw Error('legacy select'); },
    startHunt() { throw Error('legacy start'); }, huntSettle() { throw Error('legacy settle'); }
  });
  for (const file of ['src/domain/transaction/receipt-contract.mjs', 'src/domain/equipment/gear-drops.mjs',
    ...(path.endsWith('.js') ? ['src/domain/hunt/hunt-run.mjs'] : [])]) runInContext(plain(read(file)), c);
  const execute = runInContext('executeLocalTransaction', c);
  const receipt = runInContext('getTransactionReceipt', c);
  c.hvRunCommittedTransaction = opts => {
    const before = JSON.stringify(c.P);
    const tx = execute({ state: c.P, expectedRevision: c.P.revision, ...opts });
    if (!tx.ok || tx.duplicate) return tx;
    if (observed.fail === opts.source) {
      // Simulate the host persistence failure *after* actual mutation. Mirrors
      // hvRunCommittedTransaction restoring its pre-transaction save.
      c.P = JSON.parse(before);
      return { ok: false, code: 'SAVE_WRITE_FAILED' };
    }
    c.P.revision = tx.receipt.revision;
    return tx;
  };
  c.hvReceiptForCommand = id => {
    const found = receipt(c.P, id);
    return found ? { ok: true, duplicate: true, receipt: found, result: found.result } : null;
  };
  runInContext(plain(read(path)), c);
  return { c, api: c.window.HonVietHunt, observed };
}
const shot = { dmg: 92250, hpMax: 92250, killed: true, addsDown: true };
const battle = (hp = 0) => ({ battleId: '__hunt', units: [
  { id: 'hv-enemy-1-huntboss', sourceId: 'huntboss', team: 'enemy', hp, statScale: 10, maxHp: 922500 },
  { id: 'hv-enemy-3-nyx', sourceId: 'nyx', team: 'enemy', hp: 0, statScale: 10, slot: 4 },
  { id: 'hv-enemy-5-foo', sourceId: 'foo', team: 'enemy', hp: 0, statScale: 10, slot: 0 }
] });
for (const path of ['src/ui/hunt-runtime.js', 'src/ui/folded/hunt-runtime-v1-body.html']) {
  test(path + ': two identical boss kills each settle exactly once, including gear and mail', () => {
    const { c, api, observed } = load(path);
    assert.equal(api.select('finisher').ok, true);
    const first = api.start();
    assert.equal(first.ok, true);
    assert.equal(c.P.stamina, 114);
    assert.equal(c.P.hunt.attempts, 1);
    assert.equal(c.P.hunt.pendingAttempt.id, first.attempt.id);
    const earn = api.settleBattle(battle(), first.attempt.id);
    assert.equal(earn.ok, true);
    assert.equal(earn.receipt.result.gearUid, 2);
    assert.equal(c.P.gearPity.hunt, 0);
    assert.equal(c.P.gearDay['ca_voi_nuot_trang:30'], 1);
    assert.equal(c.P.inventory.at(-1).rar, 'ssr');
    assert.equal(c.P.hunt.marks.ca_voi_nuot_trang, 2);
    assert.equal(c.P.gems, 860);
    assert.equal(c.P.gold, 2806);
    assert.equal(c.P.shards.bach_ho_sat_than, 15);
    assert.equal(c.P.so, 1);
    assert.equal(c.P.mail.length, 1);
    assert.equal(c.P.mail[0].reward.gold, 300);
    assert.equal(c.P.journal.length, 2);
    assert.equal(c.P.chat.length, 1);
    assert.equal(observed.announced, 1);
    const saved = JSON.stringify(c.P);
    const notices = observed.toasts.length;
    assert.equal(api.applySettle(shot, first.attempt.id).duplicate, true);
    assert.equal(JSON.stringify(c.P), saved);
    assert.equal(observed.toasts.length, notices);
    const second = api.start();
    assert.equal(second.ok, true);
    assert.notEqual(first.attempt.id, second.attempt.id);
    assert.equal(c.P.stamina, 108);
    assert.equal(api.settleBattle(battle(), second.attempt.id).ok, true);
    assert.equal(c.P.gold, 5112);
    assert.equal(c.P.gems, 900);
    assert.equal(c.P.shards.bach_ho_sat_than, 30);
    assert.equal(c.P.inventory.length, 3);
    assert.equal(c.P.itemSeq, 3);
    assert.equal(c.P.mail.length, 2);
    assert.equal(c.P.chat.length, 2);
    assert.equal(c.P.hunt.attempts, 0);
    assert.equal(c.P.hunt.pendingAttempt, null);
    assert.equal(c.P.gearDay['ca_voi_nuot_trang:30'], 2);
    assert.equal(api.start().code, 'NO_ATTEMPTS');
  });

  test(path + ': contract A→B→A persists before first entry and locks afterward', () => {
    const { c, api } = load(path);
    assert.equal(api.select('break_core').ok, true);
    assert.equal(api.select('clean_field').ok, true);
    assert.equal(api.select('break_core').ok, true);
    assert.equal(c.P.hunt.contract, 'break_core');
    assert.equal(api.start().attempt.contract, 'break_core');
    assert.equal(api.select('finisher').code, 'CONTRACT_LOCKED');
    assert.equal(c.P.hunt.contract, 'break_core');
  });

  test(path + ': rollover uses consumed boss, contract and rarity counter; today stays fresh', () => {
    const { c, api, observed } = load(path);
    api.select('finisher');
    const first = api.start();
    observed.day = 31;
    c.ensureHunt(); // The same day-refresh owner called when the hall renders.
    assert.equal(c.P.hunt.day, 31);
    assert.equal(c.P.hunt.attempts, 2);
    assert.equal(c.P.hunt.pendingAttempt.id, first.attempt.id);
    api.select('clean_field');
    const result = api.settleBattle(battle(), first.attempt.id);
    assert.equal(result.ok, true);
    assert.equal(c.P.hunt.day, 31);
    assert.equal(c.P.hunt.contract, 'clean_field');
    assert.equal(c.P.hunt.contractDone, false);
    assert.equal(c.P.hunt.marks.ca_voi_nuot_trang, 2);
    assert.equal(c.P.shards.bach_ho_sat_than, 15);
    assert.equal(c.P.shards.dang_phat_yeu_co, undefined);
    assert.equal(c.P.gearDay['ca_voi_nuot_trang:30'], 1);
    assert.equal(c.P.gearDay['nhen_det_ac_mong:31'], undefined);
    assert.equal(c.P.gems, 860);
  });

  test(path + ': old abandoned callback does not settle latest attempt even after receipt eviction', () => {
    const { c, api } = load(path);
    api.select('finisher');
    const abandoned = api.start();
    const latest = api.start();
    const before = JSON.stringify(c.P);
    assert.equal(api.applySettle(shot, abandoned.attempt.id).code, 'STALE_ATTEMPT');
    assert.equal(JSON.stringify(c.P), before);
    assert.equal(api.applySettle(shot, latest.attempt.id).ok, true);
    delete c.P.receipts['hunt.settle:v2:' + latest.attempt.id];
    const final = JSON.stringify(c.P);
    assert.equal(api.applySettle(shot, latest.attempt.id).code, 'STALE_ATTEMPT');
    assert.equal(JSON.stringify(c.P), final);
  });

  test(path + ': save failure rolls back all coins, gear, UID, pity, records and receipt; retry works', () => {
    const { c, api, observed } = load(path);
    api.select('finisher');
    const first = api.start();
    const before = JSON.stringify(c.P);
    const count = observed.toasts.length;
    observed.fail = 'hunt.settle';
    assert.equal(api.applySettle(shot, first.attempt.id).code, 'SAVE_WRITE_FAILED');
    assert.equal(JSON.stringify(c.P), before);
    assert.equal(observed.announced, 0);
    assert.equal(observed.toasts.length, count);
    observed.fail = null;
    assert.equal(api.applySettle(shot, first.attempt.id).ok, true);
    assert.equal(c.P.inventory.length, 2);
    assert.equal(c.P.mail.length, 1);
    assert.equal(c.P.gems, 860);
  });

  test(path + ': failed entry or malformed battle result never grants loot or starts fallback', () => {
    const { c, api, observed } = load(path);
    api.select('finisher');
    observed.fail = 'hunt.start';
    const before = JSON.stringify(c.P);
    assert.equal(c.startHunt().code, 'SAVE_WRITE_FAILED');
    assert.equal(observed.battles, 0);
    assert.equal(JSON.stringify(c.P), before);
    observed.fail = null;
    const a = api.start();
    const started = JSON.stringify(c.P);
    assert.equal(api.settleBattle({ battleId: '__hunt', units: [] }, a.attempt.id).code, 'MISSING_SNAPSHOT');
    assert.equal(api.settleBattle(battle(), null).code, 'MISSING_ATTEMPT');
    assert.equal(api.applySettle({ ...shot, hpMax: 1 }, a.attempt.id).ok, false);
    assert.equal(JSON.stringify(c.P), started);
  });

  test(path + ': partial defeat still pays scaled damage and clean-field once, but not gear', () => {
    const { c, api } = load(path);
    api.select('clean_field');
    const a = api.start();
    const partial = api.settleBattle(battle(800000), a.attempt.id);
    assert.equal(partial.ok, true);
    assert.equal(partial.dmg, 12250);
    assert.equal(partial.goldGain, 306);
    assert.equal(partial.shardGain, 3);
    assert.equal(c.P.hunt.contractDone, true);
    assert.equal(c.P.gems, 800);
    assert.equal(c.P.inventory.length, 1);
  });
}

test('host captures consumed hunt ID, settles before clearing lease, restores direct hall callback', () => {
  const src = read('index.html');
  assert.match(src, /huntAttemptId: battleId === '__hunt'/);
  assert.match(src, /activeBattle\.huntAttemptId \? \{ huntAttemptId: activeBattle\.huntAttemptId \}/);
  const finish = src.slice(src.indexOf('  function finishIntegratedBattle(payload)'), src.indexOf('  function abortIntegratedBattle('));
  assert.ok(finish.indexOf('HonVietHunt?.settleBattle?.(payload') < finish.indexOf('const settlement = applyLegacyMetaWinHooks(payload)'));
  assert.match(finish, /if \(!huntSettlement\?\.ok\) \{[\s\S]*?return false;/);
  assert.match(src, /lease\.mode === "hunt" && lease\.battleId === "__hunt"[\s\S]*?activeBattle\.huntAttemptId = lease\.huntAttemptId;[\s\S]*?navTo\("hunt"\)/);
});

test('host rejects stale session/mode/battle and retries generic save after hunt receipt without double loot', () => {
  const { c, api, observed } = load('src/ui/folded/hunt-runtime-v1-body.html');
  api.select('finisher');
  const attempt=api.start();
  const before=JSON.stringify(c.P);
  let closes=0, callbacks=0, errors=0, syncs=0;
  c.activeBattle={sessionId:'actual-session',battleId:'__hunt',huntAttemptId:attempt.attempt.id,
    onEnd:()=>{callbacks++;c.ST.mode=null;}};
  c.frame={contentWindow:{postMessage(message){if(message.type==='battle-settlement-error')errors++;}}};
  c.location={origin:'http://localhost',search:''};
  c.S={phase:'battle',replay:null};
  c.safeText=(x,fallback)=>typeof x==='string'&&x?x:fallback;
  c.syncResultIntoMongGioi=()=>{syncs++;};
  c.applyLegacyMetaWinHooks=payload=>c.hvRunCommittedTransaction({
    commandId:'battle.settlement:'+payload.sessionId+':'+payload.battleId,source:'battle.settlement',
    mutate:player=>{player.gold+=180;return {ok:true};}
  });
  c.closeOverlay=()=>{closes++;};
  const host=read('index.html');
  runInContext(host.slice(host.indexOf('  function finishIntegratedBattle(payload)'),host.indexOf('  function abortIntegratedBattle(')),c);
  const result={...battle(),sessionId:'actual-session',win:true,round:2,actionCount:6,intelligence:{}};
  assert.equal(c.finishIntegratedBattle({...result,sessionId:'other-session'}),false);
  assert.equal(c.finishIntegratedBattle({...result,battleId:'luyen_tap'}),false);
  c.ST.mode='train';
  assert.equal(c.finishIntegratedBattle(result),false);
  c.ST.mode='hunt';
  assert.equal(JSON.stringify(c.P),before);
  assert.equal(closes,0);assert.equal(callbacks,0);assert.equal(syncs,0);
  // Both failure paths keep the accepted attempt, without cosmetic rewards.
  observed.fail='hunt.settle';
  assert.equal(c.finishIntegratedBattle(result),false);
  assert.match(observed.toasts.at(-1),/bấm lại nút kết quả/);
  assert.equal(JSON.stringify(c.P),before);
  assert.equal(observed.announced,0);
  c.location.search='?hvBattleReturn=1';
  assert.equal(c.finishIntegratedBattle(result),false);
  assert.match(observed.toasts.at(-1),/tải lại trang/);
  assert.equal(JSON.stringify(c.P),before);
  c.location.search='';
  observed.fail='battle.settlement';
  assert.equal(c.finishIntegratedBattle(result),false);
  const saved=JSON.stringify(c.P);
  assert.equal(c.P.inventory.length,2);
  assert.equal(c.P.mail.length,1);
  assert.equal(c.P.gems,860);
  assert.equal(c.P.gold,2806);
  assert.equal(c.P.battleReports,undefined);
  assert.equal(c.P.hunt.pendingAttempt,null);
  assert.equal(observed.announced,1);
  assert.equal(errors,3);assert.equal(closes,0);assert.equal(callbacks,0);
  assert.match(observed.toasts.at(-1),/Chiến lợi phẩm đã lưu; anh bấm lại nút kết quả/);
  assert.ok(c.activeBattle);
  c.location.search='?hvBattleReturn=1';
  assert.equal(c.finishIntegratedBattle(result),false);
  assert.match(observed.toasts.at(-1),/Chiến lợi phẩm đã lưu; anh tải lại trang/);
  assert.equal(JSON.stringify(c.P),saved);
  c.location.search='';
  observed.fail=null;
  assert.equal(c.finishIntegratedBattle(result),true);
  assert.equal(c.P.inventory.length,2);
  assert.equal(c.P.mail.length,1);
  assert.equal(c.P.gems,860);
  assert.equal(c.P.gold,2986);
  assert.equal(c.P.battleReports.length,1);
  assert.equal(c.P.battleReports[0].mode,'hunt');
  assert.equal(c.P.stamina,114);
  assert.equal(observed.announced,1);
  assert.equal(closes,1);assert.equal(callbacks,1);
  assert.equal(c.activeBattle,null);
  const final=JSON.stringify(c.P);
  assert.notEqual(saved,final);
  assert.equal(c.finishIntegratedBattle(result),false);
  assert.equal(JSON.stringify(c.P),final);
});

test('Hunt failed settlement instructs iframe result retry and direct return reload only', () => {
  const src=read('index.html');
  const finish=src.slice(src.indexOf('  function finishIntegratedBattle(payload)'),src.indexOf('  function abortIntegratedBattle('));
  assert.match(finish,/if \(isHuntResult\) \{[\s\S]*?if \(!huntSettlement\?\.ok\) \{[\s\S]*?directReturn \? "Chưa lưu được chiến lợi phẩm Săn Boss\. Anh tải lại trang để thử nhận\."[\s\S]*?: "Chưa lưu được chiến lợi phẩm Săn Boss\. Anh bấm lại nút kết quả để thử nhận\."/);
  assert.match(finish,/if\(!settlement\?\.ok\)\{[\s\S]*?if \(isHuntResult\) \{[\s\S]*?directReturn \? 'Chiến lợi phẩm đã lưu; anh tải lại trang để chốt nốt báo cáo trận\.'[\s\S]*?: 'Chiến lợi phẩm đã lưu; anh bấm lại nút kết quả để chốt nốt báo cáo trận\.'/);
});
