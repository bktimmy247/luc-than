import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const host=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const actions=readFileSync(new URL('../src/ui/folded/m0-p0-runtime-repair-v1-body.html',import.meta.url),'utf8');
const start=host.indexOf('  async function consumeBattleReturn() {');
const end=host.indexOf('\n})();',start);
assert.ok(start>=0&&end>start);
function directReturn(win, {saveOK=true, battleId='luyen_tap', action='confirm'}={}){
 const lease={sessionId:'train-1',battleId:'luyen_tap',mode:'train',chapterIdx:null,campaignBattleIndex:0};
 const pending={source:'hon-viet-battle',type:'battle-result',payload:{sessionId:lease.sessionId,battleId,win,resultAction:action}};
 const storage=new Map([['hvBattleHostEvent',JSON.stringify(pending)],['hvBattleHostLease',JSON.stringify(lease)]]);
 const calls=[], ST={mode:null};
 let boot;
 const env={URL,URLSearchParams,console,ST,activeBattle:null,window:{name:'config'},
  location:{search:'?hvBattleReturn=1',href:'https://game.test/index.html?hvBattleReturn=1'},
  history:{replaceState(){calls.push('url');}},sessionStorage:{getItem:key=>storage.get(key),removeItem:key=>storage.delete(key)},
  document:{readyState:'loading',addEventListener:(event,fn)=>{if(event==='DOMContentLoaded')boot=fn;}},
  navTo:screen=>calls.push('nav:'+screen),toast(){},startTraining:()=>calls.push('hall'),abortIntegratedBattle:()=>calls.push('abort'),
  finishIntegratedBattle(payload){calls.push('settle:'+ST.mode+':'+payload.win);if(!saveOK)return false;const cb=ctx.activeBattle.onEnd;ctx.activeBattle=null;if(cb)cb(payload.win,payload.resultAction);else env.navTo('hub');return true;}};
 const ctx=vm.createContext(env);
 vm.runInContext(host.slice(start,end),ctx);
 return {ctx,calls,ST,storage,boot:()=>boot()};
}
for(const win of [true,false])test('direct Giáo Trường '+(win?'win':'loss')+' restores the hall without starting a new battle',async()=>{
 const h=directReturn(win);assert.equal(await h.boot(),true);
 assert.deepEqual(h.calls,['settle:train:'+win,'hall','url']);assert.equal(h.ST.mode,null);assert.equal(h.storage.size,0);
});
test('replaying the already consumed training result with the same accepted session cannot settle again',async()=>{
 const h=directReturn(true);await h.boot();
 assert.equal(h.storage.size,0);
 await h.boot();
 assert.equal(h.calls.filter(c=>c.startsWith('settle:')).length,1);
 assert.equal(h.calls.filter(c=>c==='hall').length,1);
 assert.equal(h.storage.size,0);
});
test('failed direct result settlement keeps the event and lease for retry rather than reopening the hall',async()=>{
 const h=directReturn(true,{saveOK:false});await h.boot();assert.deepEqual(h.calls,['settle:train:true']);assert.equal(h.storage.size,2);
});
test('mismatched direct result cannot settle training or clear the saved event',async()=>{
 const h=directReturn(true,{battleId:'__rogue'});await h.boot();assert.deepEqual(h.calls,['nav:campaign']);assert.equal(h.storage.size,2);
});
test('folded result Back publishes Confirm once rather than sending battle-nav',()=>{
 const handlers={},sent=[],button={dataset:{resultAction:'back'},disabled:false,isConnected:true};
 const root={contains:()=>true,addEventListener:(e,fn)=>handlers[e]=fn,querySelectorAll:()=>[button],querySelector:()=>({textContent:""})};
 const window={addEventListener(){},__HV_BATTLE_RESULT_API:{embedded:()=>true,sessionId:()=> 'train-1',publish:a=>{sent.push(a);return true;}},postToHonVietHost:(type,payload)=>{sent.push(type);return true;}};
 const code=actions.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1]??actions;
 const ctx=vm.createContext({window,document:{getElementById:()=>root},console});vm.runInContext(code,ctx);
 const event={target:{closest:()=>button},preventDefault(){},stopPropagation(){}};
 handlers.click(event);handlers.click(event);assert.deepEqual(sent,['confirm']);assert.equal(button.disabled,true);
});
