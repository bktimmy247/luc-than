import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Viec 0.4 (ke hoach #543): tran co qaGod/qaUlti khong cong thuong, khong tinh tien trinh, khong luu.
const host=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const battle=readFileSync(new URL('../dist/battle.html',import.meta.url),'utf8');
function section(text,start,end){const a=text.indexOf(start),b=text.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,start);return text.slice(a,b);}

function finishHarness(){
 const calls=[];
 const env={
  activeBattle:{sessionId:'s1',onEnd:(win,action)=>calls.push(['onEnd',win,action])},
  S:{onBattleEnd:()=>{},phase:'battle',replay:null},ST:{mode:'campaign'},P:{},
  frame:{contentWindow:{postMessage(){}}},location:{search:'',origin:'https://game.test'},URLSearchParams,
  syncResultIntoMongGioi:()=>calls.push(['sync']),
  applyLegacyMetaWinHooks:()=>{calls.push(['settle']);return {ok:true,duplicate:false,result:{}};},
  relationshipBattleProgress:()=>calls.push(['relationship']),
  persist:()=>{calls.push(['persist']);return true;},
  closeOverlay:()=>calls.push(['close']),navTo:r=>calls.push(['nav',r]),toast:m=>calls.push(['toast',m]),
  alive:a=>a||[],safeText:(a,b)=>String(a||b),window:{},
 };
 const ctx=vm.createContext(env);
 vm.runInContext(section(host,'  function finishIntegratedBattle(payload) {','\n  function abortIntegratedBattle')+'\nglobalThis.finish=finishIntegratedBattle;globalThis.read=()=>({activeBattle,S,ST});',ctx);
 return {ctx,calls};
}
const base={sessionId:'s1',battleId:'stage-1',win:true,resultAction:'confirm',round:3,rewards:[{id:'gold',value:100}],intelligence:{x:1}};

for(const flag of ['god','ulti']){
 test(`qa.${flag} payload: no settle, no onEnd, no persist, shows QA toast`,()=>{
  const h=finishHarness();
  assert.equal(h.ctx.finish({...base,qa:{god:flag==='god',ulti:flag==='ulti',boss:false}}),true);
  const kinds=h.calls.map(c=>c[0]);
  for(const k of ['settle','onEnd','persist','sync','relationship'])assert.ok(!kinds.includes(k),k);
  assert.ok(h.calls.some(c=>c[0]==='toast'&&/Trận thử QA/.test(c[1])));
  assert.ok(h.calls.some(c=>c[0]==='nav'&&c[1]==='campaign'));
  const st=h.ctx.read();assert.equal(st.activeBattle,null);assert.equal(st.S.onBattleEnd,null);assert.equal(st.S.phase,'over');assert.equal(st.ST.mode,null);
 });
}
for(const [name,qa] of [['no qa field',undefined],['qa: null',null]]){
 test(`${name}: settles normally`,()=>{
  const h=finishHarness();const p={...base};if(qa!==undefined)p.qa=qa;
  assert.equal(h.ctx.finish(p),true);
  const kinds=h.calls.map(c=>c[0]);
  assert.ok(kinds.includes('settle'));assert.ok(kinds.includes('onEnd'));assert.ok(kinds.includes('persist'));
  assert.ok(!h.calls.some(c=>c[0]==='toast'&&/Trận thử QA/.test(c[1])));
 });
}

test('publishBattleResult carries qa when QA_FLAGS.god and null without flags',async()=>{
 const {default:Core}=await import('../src/domain/combat/hon-viet-core.mjs');
 const stateCode=section(battle,'  const state = {','  state.tacticalMemory.snapshot');
 const publishCode=section(battle,'  function publishBattleResult(','  window.__HV_BATTLE_RESULT_API');
 const runWith=(flags)=>{
  const sent=[];
  const env={Core,EMBED_CONFIG:{sessionId:'s',battleId:'b'},EMBEDDED:true,TEAM_PLAYER:'player',window:{},units:[],loadTacticalMemory:()=>({}),loadTacticalPresets:()=>[],buildBattleIntelligence:()=>({}),postToHonVietHost:(t,p)=>{sent.push(p);return true;},console,URL,URLSearchParams};
  const pre=flags?`const QA_FLAGS=${JSON.stringify(flags)};\n`:'';
  const ctx=vm.createContext(env);vm.runInContext(pre+stateCode+'\n'+publishCode+'\nstate.mode="result";state.result="player";',ctx);
  assert.equal(ctx.publishBattleResult('confirm'),true);return sent[0];
 };
 assert.deepEqual({...runWith({god:true,ulti:false,boss:true}).qa},{god:true,ulti:false,boss:true});
 assert.equal(runWith(null).qa,null);
 assert.equal(runWith({god:false,ulti:false,boss:true}).qa,null);
});

test('battle shows a QA badge when qaGod/qaUlti is active',()=>{
 assert.match(battle,/hvQaNoRewardBadge/);
 assert.match(section(battle,'  const QA_GOD = QA_FLAGS.god;','  function qaIsBoss'),/QA_FLAGS\.god \|\| QA_FLAGS\.ulti/);
});
