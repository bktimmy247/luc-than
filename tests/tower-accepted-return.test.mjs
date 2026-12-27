import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  emptyTower, normalizeTower, prepareTowerBattleEntry, prepareTowerBattleSettlement,
  sameTowerBattleContext, towerBattleContextMatches, normalizeTowerBattleContext
} from '../src/domain/tower/tower-progress.mjs';
import { executeLocalTransaction, settleRewardTransaction, getTransactionReceipt } from '../src/domain/transaction/receipt-contract.mjs';
import { prepareSaveState } from '../src/domain/save/save-contract.mjs';
import { buildTowerNpcTeam, TOWER_NPC_ROSTER_12 } from '../src/domain/tower/tower-npc-team.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const index=read('index.html');
const source=read('src/ui/tower-battle-runtime.js');
const part=(text,from,to)=>{
  const a=text.indexOf(from),b=text.indexOf(to,a+from.length);
  assert.ok(a>=0&&b>a,'missing actual source '+from);
  return text.slice(a,b);
};
function initial(floor=1,trialId='intact'){
  // Existing save with no attempt fields, retained resources and milestone progress.
  return { revision:0,gold:500,gems:800,stamina:120,staminaTickAt:1,shards:{old:3},
    clearedChapters:[0], tower:{floor,best:floor-1,sigils:7,selectedTrial:trialId,mastery:{},claimedSigils:[3]},
    battleReports:[],mail:[],journal:[],chat:[],progress:{},masteryBattles:0,relationshipBattles:0 };
}
const report=(win,total=1,alive=win?total:0)=>({win,playerTotal:total,playerAlive:alive,round:3,supportCall:{used:false},endEnergyAvg:40});
const payload=(sessionId,win,total=1,alive=win?total:0)=>({sessionId,battleId:'__tower',resultAction:'confirm',win,round:3,actionCount:6,playerSignatureActions:2,
  units:[...Array.from({length:total},(_,i)=>({team:'player',id:'p'+i,hp:i<alive?100:0,energy:40})),{team:'enemy',id:'e',hp:win?0:100,energy:20}],
  rewards:win?[{id:'gold',value:180}]:[],supportCall:{used:false},intelligence:{heroes:[],totalDamage:200}});

// Actual Tower runtime + actual generic receipt, rollback and direct-return
// functions. Only browser objects and unrelated generic participation owners
// are test doubles; gameplay / payable rewards run the real domain reducers.
function harness(state=initial(),runtime=source){
  const api={emptyTower,normalizeTower,prepareTowerBattleEntry,prepareTowerBattleSettlement,
    sameTowerBattleContext,towerBattleContextMatches,normalizeTowerBattleContext,
    executeLocalTransaction,settleRewardTransaction,getTransactionReceipt,prepareSaveState,buildTowerNpcTeam,TOWER_NPC_ROSTER_12};
  const setup=`
let P=JSON.parse(JSON.stringify(initial)), durable=JSON.stringify(P), activeBattle=null, opened=0, failNext=false;
let ST={screen:'tower',mode:null},S={replay:null,phase:'idle'};
const window={};const document={};const store=new Map();
const sessionStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const location={href:'http://qa.local/index.html',get search(){return new URL(this.href).search}};
const history={replaceState:(_a,_b,url)=>{location.href=new URL(url,location.href).href}};
const overlayState={open:false},overlay={classList:{contains:()=>overlayState.open}};
const frame={contentWindow:{postMessage(){}}};const notices=[];
const DATA={daily:{stamCap:120},heroes:Object.fromEntries(TOWER_NPC_ROSTER_12.map(id=>[id,{name:id,stats:{hp:100,atk:10,def:10,spd:10}}])),encounters:{}};
const safeText=(x,f)=>String(x??f), toast=text=>notices.push(text), navTo=name=>{ST.screen=name;}, refreshStamina=()=>{}, refreshResbar=()=>{},teamPower=()=>50000,poolOf=()=>['ssr_one'];
function persist(){if(failNext){failNext=false;return false;}P=prepareSaveState(P,{previousRevision:P.revision,now:1});durable=JSON.stringify(P);return true;}
function applyReward(r){if(r.gold)P.gold+=r.gold;if(r.gems)P.gems+=r.gems;if(r.shards&&r.shardHero)P.shards[r.shardHero]=(P.shards[r.shardHero]||0)+r.shards;}
function questProgress(type,n,save=true){P.progress[type]=(P.progress[type]||0)+n;if(save)persist();}
function relationshipBattleProgress(_win,save=true){P.relationshipBattles++;if(save)persist();}
function masteryBattleProgress(win,save=true){P.masteryBattles++;if(save)persist();return [{id:'be_an',gain:win?4:2}];}
function hvCampaignSettlementXp(){return 0;}
function addJournal(text){P.journal.push(text);}
function sendMail(from,title,body,reward){P.mail.push({from,title,body,reward});}
function chatSys(text){P.chat.push(text);persist();}
function closeOverlay(){overlayState.open=false;}
function syncResultIntoMongGioi(){}
let startTower=()=>{};
function runBattle(battleId,cb){
  opened++;ST.screen='battle';overlayState.open=true;
  const sessionId='tower-session-'+opened;activeBattle={sessionId,battleId,onEnd:cb,towerContext:window.HonVietTowerBattle.battleContext()};
  sessionStorage.setItem('hvBattleHostLease',JSON.stringify({sessionId,battleId,mode:'tower',towerContext:activeBattle.towerContext,chapterIdx:0,campaignBattleIndex:0}));
}
window.HonVietMetaBridge={isActive:()=>!!activeBattle};
`;
  const host=part(index,'function hvRunCommittedTransaction(','function hvApplyClanXp(');
  const apply=part(index,'function applyLegacyMetaWinHooks(','function closeOverlay(');
  const finish=part(index,'  function holdTowerResult(','  window.addEventListener("message"');
  const resume=part(index,'  async function consumeBattleReturn()','  let battleReturnTask=');
  const exports=`
window.HonVietTransaction={commit:hvRunCommittedTransaction,read:getTransactionReceipt};
return {start:()=>startTower(),finish:finishIntegratedBattle,abort:abortIntegratedBattle,
  player:()=>P,active:()=>activeBattle,screen:()=>ST.screen,opened:()=>opened,
  fail:()=>{failNext=true},durable:()=>durable,notices:()=>notices,
  lease:()=>JSON.parse(sessionStorage.getItem('hvBattleHostLease')||'null'),
  event:()=>JSON.parse(sessionStorage.getItem('hvBattleHostEvent')||'null'),
  returnQuery:()=>location.search,
  setReturn:(lease,payload)=>{sessionStorage.setItem('hvBattleHostLease',JSON.stringify(lease));sessionStorage.setItem('hvBattleHostEvent',JSON.stringify({source:'hon-viet-battle',type:'battle-result',payload}));location.href='http://qa.local/index.html?hvBattleReturn=1';},
  reload:()=>{P=JSON.parse(durable);ST={screen:'hub',mode:null};S={replay:null,phase:'idle'};activeBattle=null;overlayState.open=false;return consumeBattleReturn();},
  resume:()=>consumeBattleReturn()};
`;
  return new Function(...Object.keys(api),'initial',setup+host+runtime+apply+finish+resume+exports)(...Object.values(api),state);
}
const battleReceipt=(h,id)=>h.player().receipts?.['battle.settlement:'+id+':__tower'];
const countReceipt=(h,prefix)=>Object.keys(h.player().receipts||{}).filter(x=>x.startsWith(prefix)).length;

test('legacy save normalizes without context; new charge context is immutable, distinct and strict',()=>{
  const before=initial();
  assert.equal(normalizeTower(before.tower).pendingBattle,null);
  assert.equal(normalizeTower(before.tower).attemptSeq,0);
  const a=prepareTowerBattleEntry(before);
  assert.equal(a.ok,true);
  assert.equal(a.spentStamina,5);
  assert.equal(before.stamina,120);
  assert.equal(before.tower.pendingBattle,undefined);
  const entered={...before,revision:1,tower:a.tower,stamina:a.stamina};
  assert.ok(towerBattleContextMatches(entered,a.context));
  assert.equal(normalizeTowerBattleContext({...a.context,trialId:'reserve'}),null);
  assert.equal(prepareTowerBattleSettlement(entered,{context:{...a.context,floor:2},report:report(true)}).code,'STALE_TOWER_ATTEMPT');
  const cleared=prepareTowerBattleSettlement(entered,{context:a.context,report:report(true),now:123});
  assert.equal(cleared.goldGain,180);
  assert.equal(cleared.tower.sigils,8);
  assert.equal(cleared.tower.floor,2);
  assert.equal(cleared.tower.pendingBattle,null);
  // The exact accepted trial applies even if current selection changed.
  const changed={...entered,tower:{...entered.tower,selectedTrial:'swift'}};
  assert.equal(prepareTowerBattleSettlement(changed,{context:a.context,report:report(true)}).trial.id,'intact');
  const b=prepareTowerBattleEntry(entered);
  assert.equal(b.context.attemptSeq,2);
  assert.equal(sameTowerBattleContext(a.context,b.context),false);
  assert.equal(prepareTowerBattleSettlement({...entered,tower:b.tower},{context:a.context,report:report(true)}).code,'STALE_TOWER_ATTEMPT');
  assert.equal(prepareTowerBattleSettlement(entered,{context:a.context,report:{win:true}}).code,'INVALID_TOWER_REPORT');
});

test('failed entry write never opens/charges; successful retry charges only once even with a second tap',()=>{
  const h=harness();
  h.fail();h.start();
  assert.equal(h.opened(),0);assert.equal(h.player().stamina,120);
  assert.equal(countReceipt(h,'tower.enter:'),0);
  h.start();h.start();
  assert.equal(h.opened(),1);assert.equal(h.player().stamina,115);
  assert.equal(countReceipt(h,'tower.enter:'),1);
  assert.ok(sameTowerBattleContext(h.lease().towerContext,h.player().tower.pendingBattle));
});

test('iframe win commits generic+floor reward, actual sole survivor report and quest once',()=>{
  const h=harness();h.start();const sid=h.active().sessionId,ev=payload(sid,true);
  assert.equal(h.finish(ev),true);assert.equal(h.screen(),'tower');
  assert.equal(h.player().stamina,115);assert.equal(h.player().gold,860);
  assert.equal(h.player().tower.floor,2);assert.equal(h.player().tower.sigils,8);
  assert.equal(h.player().tower.pendingBattle,null);
  assert.equal(h.player().battleReports.length,1);
  assert.equal(h.player().battleReports[0].sessionId,sid);
  assert.equal(h.player().battleReports[0].playerTotal,1);
  assert.equal(h.player().battleReports[0].playerAlive,1);
  assert.deepEqual(h.player().progress,{win:1,skill:2,tower:1});
  assert.equal(h.player().masteryBattles,1);assert.equal(h.player().relationshipBattles,1);
  assert.ok(battleReceipt(h,sid)?.result.tower.trialOk);
  assert.equal(countReceipt(h,'battle.settlement:'),1);
  assert.equal(h.finish(ev),false);
  assert.equal(h.player().gold,860);assert.equal(h.player().battleReports.length,1);
});

test('direct loss returns to Tower with same floor, actual report and stuck clock, no gold or trial reward',async()=>{
  const h=harness();h.start();const lease=h.lease();
  h.setReturn(lease,payload(lease.sessionId,false));
  assert.equal(await h.reload(),true);assert.equal(h.screen(),'tower');
  assert.equal(h.player().stamina,115);assert.equal(h.player().gold,500);
  assert.equal(h.player().tower.floor,1);assert.equal(h.player().tower.sigils,7);
  assert.equal(h.player().tower.stuckFloor,1);assert.ok(h.player().tower.stuckSince>0);
  assert.equal(h.player().tower.pendingBattle,null);
  assert.equal(h.player().battleReports.length,1);assert.equal(h.player().battleReports[0].win,false);
  assert.equal(h.player().battleReports[0].playerAlive,0);
  assert.deepEqual(h.player().progress,{});
  assert.equal(h.player().masteryBattles,1);assert.equal(h.player().relationshipBattles,1);
  assert.equal(h.event(),null);assert.equal(h.lease(),null);
});

test('failed direct settlement leaves real event and pending charge; retry/replay does not duplicate state',async()=>{
  const h=harness();h.start();const lease=h.lease(),ev=payload(lease.sessionId,true);
  h.setReturn(lease,ev);h.fail();
  assert.equal(await h.reload(),undefined);
  assert.equal(h.player().stamina,115);assert.equal(h.player().gold,500);
  assert.equal(h.player().tower.floor,1);assert.equal(h.player().battleReports.length,0);
  assert.deepEqual(h.player().progress,{});
  assert.equal(h.player().masteryBattles,0);assert.equal(h.player().relationshipBattles,0);
  assert.ok(sameTowerBattleContext(h.player().tower.pendingBattle,lease.towerContext));
  assert.equal(h.event().payload.sessionId,lease.sessionId);
  assert.equal(h.lease().sessionId,lease.sessionId);
  h.start();assert.equal(h.opened(),1);assert.equal(h.player().stamina,115);
  assert.equal(await h.reload(),true);
  assert.equal(h.player().gold,860);assert.equal(h.player().battleReports.length,1);
  const done=h.durable();
  h.setReturn(lease,ev);
  assert.equal(await h.reload(),true);
  assert.equal(h.durable(),done);assert.equal(h.player().gold,860);
  assert.equal(h.event(),null);assert.equal(h.lease(),null);
});

test('iframe save failure keeps real result and adds reload path; cannot abandon earned result',async()=>{
  const h=harness();h.start();const lease=h.lease();
  h.fail();assert.equal(h.finish(payload(lease.sessionId,true)),false);
  assert.equal(h.player().gold,500);assert.equal(h.player().battleReports.length,0);
  assert.match(h.returnQuery(),/hvBattleReturn=1/);
  assert.equal(h.event().payload.sessionId,lease.sessionId);
  assert.equal(h.abort('hub'),false);
  assert.equal(await h.reload(),true);
  assert.equal(h.screen(),'tower');assert.equal(h.player().gold,860);
  assert.equal(h.player().battleReports.length,1);
});

test('explicit abandonment consumes only that attempt; stale or legacy-context returns never settle',async()=>{
  const h=harness();h.start();const old=h.lease();h.abort('hub');
  assert.equal(h.player().stamina,115);assert.equal(h.player().tower.pendingBattle,null);
  h.start();const fresh=h.lease();
  assert.equal(h.player().stamina,110);assert.equal(fresh.towerContext.attemptSeq,2);
  assert.equal(h.finish(payload(old.sessionId,true)),false);
  h.setReturn(old,payload(old.sessionId,true));assert.equal(await h.reload(),undefined);
  assert.equal(h.player().gold,500);assert.equal(h.player().battleReports.length,0);
  assert.ok(sameTowerBattleContext(h.player().tower.pendingBattle,fresh.towerContext));
  h.setReturn({...fresh,towerContext:undefined},payload(fresh.sessionId,true));assert.equal(await h.reload(),undefined);
  assert.equal(h.player().gold,500);assert.equal(h.player().battleReports.length,0);
  h.setReturn(fresh,payload(fresh.sessionId,true));assert.equal(await h.reload(),true);
  assert.equal(h.player().gold,860);assert.equal(h.player().stamina,110);
  assert.equal(h.player().battleReports.length,1);
});

test('a new explicit click can supersede an unreturned attempt, never an earned result',async()=>{
  const h=harness();h.start();const abandoned=h.lease();
  await h.reload(); // no result event, no automatic retry/spend
  assert.equal(h.player().stamina,115);assert.equal(h.player().tower.pendingBattle.attemptSeq,1);
  h.start();const fresh=h.lease();
  assert.equal(fresh.towerContext.attemptSeq,2);assert.equal(h.player().stamina,110);
  h.setReturn(abandoned,payload(abandoned.sessionId,true));assert.equal(await h.reload(),undefined);
  assert.equal(h.player().gold,500);assert.equal(h.player().battleReports.length,0);
  h.setReturn(fresh,payload(fresh.sessionId,false));assert.equal(await h.reload(),true);
  assert.equal(h.player().battleReports.length,1);assert.equal(h.player().battleReports[0].win,false);
});

test('pre-fix generic receipt without mode award is not permission to backfill or grant twice',async()=>{
  const state=initial();
  state.receipts={'battle.settlement:tower-session-1:__tower':{status:'success',result:{battleId:'__tower',win:true}}};
  const h=harness(state);h.start();const lease=h.lease();
  h.setReturn(lease,payload(lease.sessionId,true));assert.equal(await h.reload(),undefined);
  assert.equal(h.player().gold,500);assert.equal(h.player().tower.floor,1);assert.equal(h.player().battleReports.length,0);
  assert.equal(h.event().payload.sessionId,lease.sessionId);
});

test('six-hero report with four survivors wins floor but not Vẹn Đội; no synthetic six',()=>{
  const h=harness();h.start();const sid=h.active().sessionId;
  assert.equal(h.finish(payload(sid,true,6,4)),true);
  assert.equal(h.player().gold,830);assert.equal(h.player().tower.floor,2);
  assert.equal(h.player().tower.sigils,7);assert.equal(h.player().battleReports[0].playerTotal,6);
  assert.equal(h.player().battleReports[0].playerAlive,4);assert.equal(battleReceipt(h,sid).result.tower.trialOk,false);
});

test('floor 10 milestone grants old formulas, one mail and journal even after exact replay',async()=>{
  const h=harness(initial(10,'self'));h.start();const lease=h.lease(),ev=payload(lease.sessionId,true);
  h.setReturn(lease,ev);assert.equal(await h.reload(),true);
  assert.equal(h.player().gold,500+180+420+63);
  assert.equal(h.player().gems,815);assert.equal(h.player().shards.ssr_one,8);
  assert.equal(h.player().shards.old,3);assert.equal(h.player().tower.floor,11);
  assert.equal(h.player().tower.sigils,8);
  assert.deepEqual(h.player().tower.claimedSigils,[3]);
  assert.equal(h.player().mail.length,1);assert.equal(h.player().mail[0].reward.gems,10);
  assert.equal(h.player().journal.length,1);assert.equal(h.player().chat.length,1);
  const done=h.durable();h.setReturn(lease,ev);assert.equal(await h.reload(),true);assert.equal(h.durable(),done);
});

test('canonical/folded owners and accepted host lease are actually wired',()=>{
  const domain=read('src/domain/tower/tower-progress.mjs').replace(/^export /gm,'');
  const folded=read('src/ui/folded/tower-battle-v1-body.html');
  assert.ok(folded.includes(domain));assert.ok(folded.includes(source));
  assert.ok(read('src/ui/folded/tower-runtime-v1-body.html').includes(domain));
  assert.match(index,/activeBattle\.towerContext \? \{ towerContext: activeBattle\.towerContext \}/);
  assert.match(index,/activeBattle\.towerContext=lease\.towerContext/);
  assert.match(index,/window\.HonVietTowerBattle\?\.applyBattleSettlement/);
});
