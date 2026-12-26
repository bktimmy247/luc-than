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
  assert.equal(cb(true), false);
  assert.equal(ctx.P.gold, 400);
  assert.equal(ctx.P.rogue.pending, undefined);
  assert.equal(ctx.P.weekly.quests[0].progress, 0);
  ctx.failSave = false;
  assert.equal(cb(true), true);
  assert.equal(ctx.P.rogue.pending, true);
  assert.equal(ctx.P.rogue.best, 3);
  assert.equal(ctx.P.weekly.quests[0].progress, 1);
});

function directReturn(ctx, context, { win = true, sessionId = 'accepted-rogue', battleId = '__rogue' } = {}) {
  const lease = {sessionId, battleId:'__rogue', mode:'rogue', chapterIdx:null, campaignBattleIndex:0, rogueContext:context};
  const event = {source:'hon-viet-battle',type:'battle-result',payload:{sessionId,battleId,win,resultAction:'confirm'}};
  const storage = new Map([['hvBattleHostLease',JSON.stringify(lease)],['hvBattleHostEvent',JSON.stringify(event)]]);
  let boot, settlements = 0;
  Object.assign(ctx, {
    activeBattle:null, URL, URLSearchParams, console,
    location:{search:'?hvBattleReturn=1',href:'https://game.test/index.html?hvBattleReturn=1'},
    history:{replaceState(){}},
    sessionStorage:{getItem:key=>storage.get(key),removeItem:key=>storage.delete(key)},
    document:{...ctx.document,readyState:'loading',addEventListener:(event,fn)=>{if(event==='DOMContentLoaded')boot=fn;}},
    finishIntegratedBattle(payload) {
      settlements++;
      assert.equal(ctx.ST.mode,'rogue');
      assert.equal(ctx.activeBattle.sessionId,sessionId);
      const ok = ctx.activeBattle.onEnd(payload.win);
      if(ok)ctx.activeBattle=null;
      return ok;
    }
  });
  const start=shell.indexOf('  async function consumeBattleReturn() {'),end=shell.indexOf('\n})();',start);
  assert.ok(start>=0&&end>start);
  vm.runInContext(shell.slice(start,end),ctx);
  return {boot:()=>boot(),storage,settlements:()=>settlements};
}

test('accepted direct expedition win restores real saved journey via the same settlement owner; replay cannot pay twice', async()=>{
  const source=fixture();source.startRogueRun();source.rogueChooseRoute('rift');
  const context=JSON.parse(JSON.stringify(source.window.HonVietExpedition.battleContext()));
  const target=fixture(JSON.parse(source.saved));
  const h=directReturn(target,context);assert.equal(await h.boot(),true);
  assert.equal(h.storage.size,0);assert.equal(h.settlements(),1);
  assert.equal(target.P.gold,400+351);assert.equal(target.P.rogue.sigils,2);
  assert.equal(target.P.rogue.pending,true);assert.equal(target.P.rogue.offer.length,3);
  assert.equal(target.ST.mode,null);assert.equal(target.routes.at(-1),'expedition');
  const saved=target.saved;
  const replay=fixture(JSON.parse(saved)),again=directReturn(replay,context);
  assert.equal(await again.boot(),true);assert.equal(again.storage.size,0);
  assert.equal(replay.P.gold,751);assert.equal(replay.P.rogue.sigils,2);
  assert.equal(replay.P.weekly.quests[0].progress,1);
});

test('accepted direct expedition loss ends the right journey without credit, and a save failure keeps event/lease', async()=>{
  const source=fixture();source.startRogueRun();source.rogueChooseRoute('rift');
  const context=JSON.parse(JSON.stringify(source.window.HonVietExpedition.battleContext()));
  const target=fixture(JSON.parse(source.saved));target.failSave=true;
  const h=directReturn(target,context,{win:false});
  assert.equal(await h.boot(),undefined);assert.equal(h.storage.size,2);
  assert.equal(target.P.rogue.active,true);assert.equal(target.P.gold,400);
  target.failSave=false;assert.equal(await h.boot(),true);
  assert.equal(h.storage.size,0);assert.equal(target.P.rogue.active,false);
  assert.equal(target.P.gold,400);assert.equal(target.P.rogue.sigils,0);
});

test('direct expedition missing/stale context cannot set generic battle settlement or clear accepted event', async()=>{
  for(const missing of [true,false]){
    const source=fixture();source.startRogueRun();source.rogueChooseRoute('rift');
    const context=JSON.parse(JSON.stringify(source.window.HonVietExpedition.battleContext()));
    source.abandonRogue();source.startRogueRun();source.rogueChooseRoute('mist');
    const target=fixture(JSON.parse(source.saved));
    const h=directReturn(target,missing?null:context);
    assert.equal(await h.boot(),false);assert.equal(h.storage.size,2);assert.equal(h.settlements(),0);
    assert.equal(target.P.gold,400);assert.equal(target.P.rogue.sigils,0);
    assert.equal(target.P.rogue.journeySeq,2);
  }
});

test('integrated host captures the accepted expedition context and validates before generic settlement',()=>{
  const capture=shell.indexOf('activeBattle.rogueContext = window.HonVietExpedition?.battleContext?.()');
  const lease=shell.indexOf('rogueContext: activeBattle.rogueContext');
  const finish=shell.indexOf('function finishIntegratedBattle(payload)');
  const guard=shell.indexOf('HonVietExpedition?.canSettleBattle?.(activeBattle.rogueContext',finish);
  const generic=shell.indexOf('applyLegacyMetaWinHooks(payload)',finish);
  const callback=shell.indexOf('callback(win);',generic);
  const receipt=shell.indexOf('HonVietExpedition?.hasSettledBattle?.(context, win)',callback);
  const close=shell.indexOf('activeBattle = null;',receipt);
  assert.ok(capture>0&&lease>capture&&guard>finish&&generic>guard&&callback>generic&&receipt>callback&&close>receipt);
});

test('failed expedition save after generic battle receipt/report keeps the live callback and direct lease for retry',async()=>{
  const source=fixture();source.startRogueRun();source.rogueChooseRoute('rift');
  const context=JSON.parse(JSON.stringify(source.window.HonVietExpedition.battleContext()));
  const target=fixture(JSON.parse(source.saved)),h=directReturn(target,context);
  // Execute the actual host finish function, with generic participation using
  // the real receipt owner. Fail only the later expedition save, not the
  // generic battle receipt or the battle report save preceding it.
  const begin=shell.indexOf('  function finishIntegratedBattle(payload) {');
  const end=shell.indexOf('  function abortIntegratedBattle(',begin);
  assert.ok(begin>=0&&end>begin);
  let failRogue=true,closed=0,errorReplies=0;
  const persist=target.persist;
  target.persist=()=>failRogue&&target.P.receipts?.['rogue.win:1:1']?false:persist();
  Object.assign(target,{
    S:{phase:'battle',replay:null},
    syncResultIntoMongGioi(){},
    applyLegacyMetaWinHooks(payload){
      const id='battle.settlement:'+payload.sessionId+':'+payload.battleId;
      return target.hvRunCommittedTransaction({
        commandId:id,source:'battle.settlement',
        mutate:player=>{player.gold+=180;return {ok:true,masteryGain:[]};}
      });
    },
    safeText:(x,fallback)=>String(x||fallback),
    location:{...target.location,origin:'https://game.test'},
    frame:{contentWindow:{postMessage(){errorReplies++;}}},
    closeOverlay(){closed++;}
  });
  vm.runInContext(shell.slice(begin,end),target);
  const finish=target.finishIntegratedBattle;
  // Minimal real result payload fields consumed by the host's report path.
  // The direct event/lease remain the exact ones built by directReturn().
  target.finishIntegratedBattle=payload=>finish({...payload,intelligence:{damage:1},units:[{team:'player',hp:10,energy:0}],round:1,actionCount:6});
  assert.equal(await h.boot(),undefined);
  assert.equal(target.P.gold,580);
  assert.equal(target.P.battleReports.length,1);
  assert.equal(target.P.rogue.pending,false);
  assert.equal(target.P.rogue.sigils,0);
  assert.equal(target.P.receipts['rogue.win:1:1'],undefined);
  assert.equal(h.storage.size,2);
  assert.equal(typeof target.activeBattle.onEnd,'function');
  assert.equal(closed,0);assert.equal(errorReplies,1);
  assert.match(target.toasts.at(-1),/tải lại trang để thử nhận lại/);
  failRogue=false;
  assert.equal(await h.boot(),true);
  assert.equal(target.P.gold,931);
  assert.equal(target.P.battleReports.length,1);
  assert.equal(target.P.rogue.sigils,2);
  assert.equal(target.P.rogue.pending,true);
  assert.equal(target.P.receipts['rogue.win:1:1'].status,'success');
  assert.equal(h.storage.size,0);assert.equal(closed,1);
});

test('iframe settlement failure gives retry-button guidance and retains the callback in both save layers',()=>{
  const target=fixture();target.startRogueRun();target.rogueChooseRoute('rift');target.startRogueBattle();
  const context=target.window.HonVietExpedition.battleContext();
  let failGeneric=true,closed=0,replies=0;
  target.failSave=true;
  Object.assign(target,{
    URLSearchParams,location:{search:'',origin:'https://game.test'},
    activeBattle:{sessionId:'iframe',battleId:'__rogue',rogueContext:context,onEnd:target.callbacks.at(-1)},
    S:{phase:'battle',replay:null},
    syncResultIntoMongGioi(){},
    applyLegacyMetaWinHooks:()=>({ok:!failGeneric,duplicate:!failGeneric,result:{}}),
    frame:{contentWindow:{postMessage(){replies++;}}},
    closeOverlay(){closed++;}
  });
  const begin=shell.indexOf('  function finishIntegratedBattle(payload) {'),end=shell.indexOf('  function abortIntegratedBattle(',begin);
  vm.runInContext(shell.slice(begin,end),target);
  const payload={sessionId:'iframe',battleId:'__rogue',win:true};
  assert.equal(target.finishIntegratedBattle(payload),false);
  assert.match(target.toasts.at(-1),/bấm Xác nhận lại, đừng tải lại trang/);
  failGeneric=false;
  assert.equal(target.finishIntegratedBattle(payload),false);
  assert.match(target.toasts.at(-1),/bấm Xác nhận lại, đừng tải lại trang/);
  assert.equal(typeof target.activeBattle.onEnd,'function');assert.equal(replies,2);assert.equal(closed,0);
  assert.equal(target.P.gold,400);assert.equal(target.P.rogue.sigils,0);
  target.failSave=false;
  assert.equal(target.finishIntegratedBattle(payload),true);
  assert.equal(target.P.gold,751);assert.equal(target.P.rogue.sigils,2);assert.equal(closed,1);
});

test('real result button owner re-enables Confirm on the accepted host save error so iframe can retry',()=>{
  const actions=read('src/ui/folded/m0-p0-runtime-repair-v1-body.html').match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];
  const rootEvents={},windowEvents=[],sent=[];
  const button={dataset:{resultAction:'back'},disabled:false,isConnected:true};
  const status={textContent:''};
  const root={contains:()=>true,addEventListener:(e,fn)=>rootEvents[e]=fn,querySelectorAll:()=>[button],querySelector:()=>status};
  const parent={};
  const window={addEventListener:(e,fn)=>{if(e==='message')windowEvents.push(fn);},__HV_BATTLE_RESULT_API:{embedded:()=>true,sessionId:()=> 'iframe',publish:action=>{sent.push(action);return true;},retry:()=>sent.push('retry')}};
  const env=vm.createContext({window,parent,location:{origin:'https://game.test'},document:{getElementById:()=>root},console});
  vm.runInContext(actions,env);
  const click={target:{closest:()=>button},preventDefault(){},stopPropagation(){}};
  rootEvents.click(click);assert.equal(button.disabled,true);
  windowEvents[0]({source:parent,origin:'https://game.test',data:{source:'hon-viet-parent',type:'battle-settlement-error',payload:{sessionId:'iframe'}}});
  assert.equal(button.disabled,false);assert.match(status.textContent,/Bấm lại/);
  rootEvents.click(click);assert.deepEqual(sent,['confirm','retry','confirm']);
});

test('shipping callback wrapper may discard its return; authoritative mode receipt still closes overlay once',()=>{
  const target=fixture();target.startRogueRun();target.rogueChooseRoute('rift');target.startRogueBattle();
  const context=target.window.HonVietExpedition.battleContext(),realCallback=target.callbacks.at(-1);
  let closed=0,replies=0;
  Object.assign(target,{
    URLSearchParams,location:{search:'',origin:'https://game.test'},
    // Same wrapper semantics as runBattleCompeteLoot: cb(win), without return.
    activeBattle:{sessionId:'iframe',battleId:'__rogue',rogueContext:context,onEnd:win=>{realCallback(win);}},
    S:{phase:'battle',replay:null},
    syncResultIntoMongGioi(){},
    applyLegacyMetaWinHooks:()=>({ok:true,duplicate:false,result:{}}),
    frame:{contentWindow:{postMessage(){replies++;}}},
    closeOverlay(){closed++;}
  });
  const begin=shell.indexOf('  function finishIntegratedBattle(payload) {'),end=shell.indexOf('  function abortIntegratedBattle(',begin);
  vm.runInContext(shell.slice(begin,end),target);
  const payload={sessionId:'iframe',battleId:'__rogue',win:true};
  assert.equal(target.finishIntegratedBattle(payload),true);
  assert.equal(target.P.gold,751);assert.equal(target.P.rogue.sigils,2);
  assert.equal(target.window.HonVietExpedition.hasSettledBattle(context,true),true);
  assert.equal(target.window.HonVietExpedition.hasSettledBattle({...context,routeId:'mist'},true),false);
  assert.equal(target.window.HonVietExpedition.hasSettledBattle(context,false),false);
  assert.equal(target.activeBattle,null);assert.equal(closed,1);assert.equal(replies,0);
  // Simulate replay of the accepted host with the existing matching receipt.
  target.activeBattle={sessionId:'iframe',battleId:'__rogue',rogueContext:context,onEnd:win=>{realCallback(win);}};
  assert.equal(target.finishIntegratedBattle(payload),true);
  assert.equal(target.P.gold,751);assert.equal(target.P.rogue.sigils,2);assert.equal(replies,0);assert.equal(closed,2);
});
