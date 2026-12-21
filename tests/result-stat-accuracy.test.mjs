import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import Core from '../src/domain/combat/hon-viet-core.mjs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {tickMixedStatuses} from '../src/domain/combat/mixed-status-tick.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('battle.html');
const bridge=read('src/runtime/splus-battle-bridge.js');
const v7=read('src/ui/folded/result-v7-body.html');
function block(source,start,end){
 const a=source.indexOf(start), b=source.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,start);
 return source.slice(a,b);
}
const contextCode=block(bridge,'function splusEvent(','function splusStateView(')
 +block(html,'  function intelUnit(','  function gainEnergy(')
 +block(html,'  function reportStats(','  function reportTeamSnapshot(')
 +block(html,' function integratedResultStats(',' function show(victory,snap)')
 +'function settleLegacyPeriodic(actor){'+block(html,'    const statusEvents = __hvTickStatuses3qAdapter(actor);','      state.currentId = null;')+'}}';

function fixture(hp=200){
 const base={slot:0,hp:5000,maxHp:5000,atk:120,def:10,speed:100,energy:100,accuracy:100,crit:0,statuses:[]};
 const an={...base,id:'an-slot',sourceId:'hero_splus_be_an',team:'player',name:'Bé An'};
 const foe={...base,id:'foe-slot',sourceId:'legacy',team:'enemy',name:'Foe',hp,maxHp:hp,statuses:[]};
 const units=[an,foe],state={round:1,actionCount:1,queue:[],intelligence:{units:{},firstDeath:null}};
 const ctx=vm.createContext({state,units,getUnit:id=>units.find(u=>u.id===id),markDefeated:()=>{},
   splusFloater:()=>{},isLinhDong:()=>false,isBachDien:()=>false,
   __hvTickStatuses3qAdapter:Core.tickStatuses,addFloater:()=>{},burst:()=>{},addLog:()=>{},updateTeamCounters:()=>{}});
 vm.runInContext(contextCode,ctx);
 const e=createSplusCombat({units,mutate:true,rng:()=>.5,onEvent:evt=>ctx.splusEvent(evt)});
 e.start();
 return {an,foe,state,e,ctx};
}

test('Bé An authored contacts credit exact damage and one engine-owned knockout in result data',()=>{
 const {an,foe,e,ctx}=fixture(30);
 const cast=e.act(an.id,'basic',foe.id,{deferBeAn:true});
 assert.ok(cast.ok);
 assert.equal(ctx.intelUnit(an).damage,0,'pending casts are not damage');
 for(let i=0;i<2;i++)e.resolveBeAnImpact(an.id,cast.castId,foe.id,i);
 assert.equal(foe.hp,0);
 assert.equal(an.kills,1,'engine still owns its kill counter');
 assert.equal(ctx.intelUnit(an).kills,1);
 assert.equal(ctx.intelUnit(an).damage,30);
 assert.equal(ctx.intelUnit(foe).damageTaken,30);
 assert.match(ctx.integratedResultStats(ctx.reportUnitRecord(an)).html,/>30<.*>1</);
});

test('periodic source attribution credits real sources but rejects unknown self-fallback and duplicate legacy credit',()=>{
 const attributed=fixture(20);
 attributed.foe.statuses.push({type:'poison',turns:1,power:22,sourceId:attributed.an.id});
 tickMixedStatuses(attributed.foe,Core,attributed.e);
 assert.equal(attributed.ctx.intelUnit(attributed.an).damage,20);
 assert.equal(attributed.ctx.intelUnit(attributed.an).kills,1);
 const unknown=fixture(20);
 unknown.foe.statuses.push({type:'poison',turns:1,power:22});
 tickMixedStatuses(unknown.foe,Core,unknown.e);
 assert.equal(unknown.foe.hp,0);
 assert.equal(unknown.ctx.intelUnit(unknown.foe).damage,0);
 assert.equal(unknown.ctx.intelUnit(unknown.foe).kills,0);
 const legacy=fixture(20);
 legacy.e.damage(legacy.an,legacy.foe,{raw:23,type:'true',legacyImpact:true});
 assert.equal(legacy.foe.hp,0);
 assert.equal(legacy.ctx.intelUnit(legacy.an).damage,0,'legacy adapter settles its own telemetry');
 assert.equal(legacy.ctx.intelUnit(legacy.an).kills,0,'legacy death is not credited twice');
 const pure=fixture(20);
 pure.foe.statuses.push({type:'burn',turns:1,power:7,sourceId:'first'},{type:'bleed',turns:1,power:50,sourceId:pure.an.id});
 const ticks=Core.tickStatuses(structuredClone(pure.foe));
 assert.deepEqual(ticks.map(x=>[x.sourceId,x.amount]),[['first',7],[pure.an.id,13]]);
 pure.ctx.settleLegacyPeriodic(pure.foe);
 assert.equal(pure.foe.hp,0);
 assert.equal(pure.ctx.intelUnit(pure.an).damage,13);
 assert.equal(pure.ctx.intelUnit(pure.an).kills,1);
 assert.equal(pure.ctx.intelUnit(pure.foe).damageTaken,20);
});

test('missing stats are unavailable, actual zero stays valid, and v7 never overwrites the settled number',()=>{
 const {ctx}=fixture();
 assert.equal(ctx.reportUnitRecord({id:'absent'}).damage,null);
 assert.equal(ctx.reportUnitRecord({id:'absent'}).kills,null);
 assert.equal(ctx.integratedResultStats({damage:null,kills:undefined}).html,'Chưa có thống kê trận');
 assert.match(ctx.integratedResultStats({damage:91,kills:null}).html,/>91<.*>—</);
 assert.match(ctx.integratedResultStats({damage:0,kills:0}).html,/>0<.*>0</);
 assert.doesNotMatch(v7,/countUp|rv7-dmg.*textContent/);
 assert.match(v7,/originalShow\(victory,snap\)/);
});

test('queued embedded autostart retries never erase a fast Skip result',()=>{
 const auto=block(html,'      const __hvAutoStartBattle=','    }\n  }\n  if (STATUS_ICON_QA');
 const timers=[],state={mode:'intro',resultSnapshot:null};
 let starts=0,ready=0;
 vm.runInNewContext(auto,{
   STATUS_ICON_QA:false,state,
   setTimeout:(fn,ms)=>timers.push({fn,ms}),
   beginBattle:()=>{starts++;state.mode='battle';state.resultSnapshot=null;},
   __hvNotifyBattleReady:()=>ready++,
 });
 assert.deepEqual(timers.map(x=>x.ms),[50,400,1200,2500]);
 timers[0].fn();
 assert.equal(state.mode,'battle');
 timers[1].fn();
 const settled={damage:14940,kills:1};
 state.mode='result';
 state.resultSnapshot=settled;
 timers[2].fn();
 timers[3].fn();
 assert.equal(starts,1);
 assert.equal(ready,1);
 assert.equal(state.mode,'result');
 assert.equal(state.resultSnapshot,settled);
});
