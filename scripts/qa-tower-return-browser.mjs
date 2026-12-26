// Real built Tower battles; isolated guest existing-save fixtures, deterministic
// combat inputs only. Baseline uses untouched base main's iframe path.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {startBrowser,waitBootReady} from './qa-battle-readiness-browser.mjs';
const baseline=process.env.QA_TOWER_BASELINE==='1';
const out=resolve('evidence/tower-return');
mkdirSync(out,{recursive:true});
const browser=await startBrowser(),report={revision:process.env.QA_TOWER_REVISION||process.env.GITHUB_SHA||'local',baseline,
  scope:'Real built local guest Tower UI/combat; old-save progress and stat input fixtures. Iframe and explicit accepted same-tab handoff; not physical iPhone/watchdog. Failure injection only on guest primary save writes.',runs:[]};
const hall='#hvTowerRoot.is-open:not([hidden])',climb=hall+' [data-tower-climb]';
const hallVisible='!!document.querySelector('+JSON.stringify(hall)+')';
const battleWindow="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
const expect=(ok,msg)=>{if(!ok)throw Error(msg);};
const snap=`(()=>{const p=P,t=p.tower||{},r=(p.battleReports||[])[0]||null;return {
 gold:p.gold,gems:p.gems,stamina:p.stamina,shardTotal:Object.values(p.shards||{}).reduce((a,x)=>a+(Number(x)||0),0),
 tower:{floor:t.floor,best:t.best,sigils:t.sigils,selectedTrial:t.selectedTrial,claimedSigils:t.claimedSigils,stuckFloor:t.stuckFloor||0,stuck:!!t.stuckSince,mastery:t.mastery?.[String(t.best)]?{trial:t.mastery[String(t.best)].trial,ok:t.mastery[String(t.best)].ok}:null,attemptSeq:t.attemptSeq||0,pending:t.pendingBattle||null},
 reports:(p.battleReports||[]).length,last:r?{battleId:r.battleId,mode:r.mode,sessionId:r.sessionId||null,win:r.win,round:r.round,actions:r.actions,playerAlive:r.playerAlive,playerTotal:r.playerTotal,supportUsed:!!r.supportCall?.used,masteryGain:r.masteryGain}:null,
 mail:(p.mail||[]).length,milestoneMail:(p.mail||[]).filter(m=>m.from==='Thông Thiên Tháp').map(m=>({title:m.title,gems:m.reward?.gems})),
 journal:(p.journal||[]).length,chat:(p.chat||[]).length,
 daily:p.daily?.quests?.map(q=>({id:q.id,progress:q.progress,claimed:q.claimed}))||[],weekly:p.weekly?.quests?.map(q=>({id:q.id,progress:q.progress,claimed:q.claimed}))||[],
 mastery:p.mastery?.be_an||null,relationship:p.relationships?.be_an||null,revision:p.revision,
 entryReceipts:Object.keys(p.receipts||{}).filter(k=>k.startsWith('tower.enter:')).length,
 settlementReceipts:Object.keys(p.receipts||{}).filter(k=>k.startsWith('battle.settlement:')&&k.endsWith(':__tower')).length,
 lease:sessionStorage.getItem('hvBattleHostLease'),event:!!sessionStorage.getItem('hvBattleHostEvent'),
 screen:ST.screen,mode:ST.mode||null,hall:${hallVisible},active:!!window.HonVietMetaBridge?.isActive?.(),query:location.search
};})()`;
writeFileSync(resolve('dist/qa-tower-return-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
async function boot(page,auto=false){
  await page.wait('!!document.getElementById("hvLoginContinue")',60000);
  if(auto)await page.wait('document.getElementById("hvLoginRoot")?.hidden===true',60000);
  else if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){
    await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);
  }
  await waitBootReady(page);
}
async function returnReady(page){
  await page.wait("!location.pathname.endsWith('/battle.html')",60000);
  await page.wait('document.getElementById("hvLoginRoot")?.hidden===true && '+hallVisible+' && !window.HonVietMetaBridge?.isActive?.()',60000);
  await waitBootReady(page);
}
async function resultTap(page){
  const r=await page.evaluate(`(()=>{const w=${battleWindow},b=w.document.querySelector('#integratedResultV6 [data-result-action="back"]');if(!b)return null;const r=b.getBoundingClientRect(),f=w===window?{x:0,y:0}:document.getElementById('hvBattleFrame').getBoundingClientRect();return {x:r.x+f.x+r.width/2,y:r.y+f.y+r.height/2,w:r.width,h:r.height};})()`);
  expect(r?.w>=44&&r?.h>=44,'Quay lại missing');
  await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});
  await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
}
// Fail the real primary save write once, at the exact intended transaction.
// Do not alter the transaction, reward, combat or report code.
function failWriteScript(key,marker,kind,sessionId){
  return `(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
    if(k===${JSON.stringify(key)}&&!sessionStorage.getItem(${JSON.stringify(marker)})){
      let parsed;try{parsed=JSON.parse(v)}catch(_){}
      const match=parsed&&(${kind==='entry'?"parsed.tower?.pendingBattle&&Object.keys(parsed.receipts||{}).some(id=>id.startsWith('tower.enter:'))":`!parsed.tower?.pendingBattle && !!parsed.receipts?.[${JSON.stringify('battle.settlement:'+sessionId+':__tower')}]`});
      if(match){sessionStorage.setItem(${JSON.stringify(marker)},'1');throw new DOMException('QA one failed primary Tower save','QuotaExceededError');}
    }
    return original.call(this,k,v);
  };})()`;
}
const baseCases=[
  {name:'iframe-win',floor:1,trial:'intact',win:true},
  {name:'iframe-loss',floor:1,trial:'intact',win:false},
  {name:'iframe-milestone',floor:10,trial:'self',win:true}
];
const cases=baseline?baseCases: [
 ...baseCases.map(x=>({...x,entryFail:x.name==='iframe-win'})),
 {name:'direct-win',floor:1,trial:'intact',win:true,direct:true,resultFail:true},
 {name:'direct-loss',floor:1,trial:'intact',win:false,direct:true},
 {name:'direct-milestone',floor:10,trial:'self',win:true,direct:true},
 {name:'iframe-recovery',floor:1,trial:'intact',win:true,resultFail:true}
];
try{
 for(const config of cases){
  const {name,floor,trial,win,direct=false,entryFail=false,resultFail=false}=config;
  const run={name,floor,trial,win,direct,entryFail,resultFail,errors:[],screenshots:[]};report.runs.push(run);
  const page=await browser.page(390,844,1);
  async function shot(suffix){const filename=name+'-'+suffix+'.png';await page.screenshot(join(out,filename));run.screenshots.push(filename);}
  try{
   await page.send('Page.navigate',{url:browser.origin+'/qa-tower-return-reset.html'});
   await page.wait('document.documentElement.dataset.reset==="1"');
   await page.send('Page.navigate',{url:browser.origin+'/'});
   await boot(page);
   // Simulate an existing pre-fix save; persist and reload it before play.
   run.saveFixture=await page.evaluate(`(()=>{P.clearedChapters=[0];P.gold=500;P.gems=800;P.stamina=120;P.staminaTickAt=Date.now();P.squad=[{id:'be_an',row:'front'}];P.tower={floor:${floor},best:${floor-1},sigils:7,selectedTrial:${JSON.stringify(trial)},mastery:{},claimedSigils:[3],stuckFloor:0,stuckSince:0};P.shards={...P.shards,be_an:3};if(!persist())throw Error('cannot persist existing-save fixture');return {tower:P.tower,squad:P.squad};})()`);
   await page.send('Page.reload',{ignoreCache:false});await boot(page);
   // The actual engine uses these stats, not a scripted outcome or mocked report.
   run.statFixture=await page.evaluate(`(()=>{const own=P.squad.filter(x=>P.heroes[x.id]?.owned);Object.assign(DATA.heroes.be_an.stats,${win?'{hp:50000,atk:50000,def:5000,spd:400}':'{hp:50,atk:1,def:1,spd:20}'});const ids=OFFICIAL_ROSTER_12_IDS||[];const picks=Array.from({length:6},(_,i)=>ids[(${floor}-1+i)%ids.length]);for(const id of picks)if(id!=='be_an'&&DATA.heroes[id]?.stats)Object.assign(DATA.heroes[id].stats,${win?'{hp:50,atk:1,def:1,spd:20}':'{hp:50000,atk:50000,def:5000,spd:400}'});return {squad:own.map(x=>x.id),foes:picks};})()`);
   expect(run.statFixture.squad.length===1&&run.statFixture.squad[0]==='be_an'&&!run.statFixture.foes.includes('be_an'),'fixture squad/foe isolation failed');
   await page.click('#hubScreen [data-art-go="tower"]');
   await page.wait(hallVisible,60000);
   run.before=await page.evaluate(snap);
   expect(run.before.gold===500&&run.before.gems===800&&run.before.stamina===120&&run.before.tower.floor===floor&&run.before.tower.selectedTrial===trial&&run.before.tower.sigils===7&&run.before.reports===0&&run.before.shardTotal===3,'old-save baseline not preserved');
   await shot('hall');
   const key=await page.evaluate('SAVE_KEY');
   if(entryFail){
    const marker='qa-tower-entry-failed';
    await page.evaluate(failWriteScript(key,marker,'entry',null));
    await page.click(climb);
    await page.wait('sessionStorage.getItem('+JSON.stringify(marker)+')==="1"',30000);
    run.entryFailure=await page.evaluate(snap);
    expect(run.entryFailure.stamina===120&&!run.entryFailure.active&&!run.entryFailure.tower.pending&&run.entryFailure.entryReceipts===0&&run.entryFailure.reports===0,'failed entry charged/opened');
   }
   await page.click(climb);
   await page.wait('!!sessionStorage.getItem("hvBattleHostLease") && !!document.getElementById("hvBattleFrame")?.dataset?.config',30000);
   run.accepted=await page.evaluate(`(()=>{const f=document.getElementById('hvBattleFrame'),lease=JSON.parse(sessionStorage.getItem('hvBattleHostLease')),c=JSON.parse(f.dataset.config);return {lease,config:{id:c.battleId,session:c.sessionId,heroes:c.heroes.map(h=>({team:h.team,sourceId:h.sourceId,hp:h.hp,atk:h.atk}))},stamina:P.stamina,pending:P.tower.pendingBattle||null};})()`);
   const sid=run.accepted.lease.sessionId;
   expect(run.accepted.lease.mode==='tower'&&run.accepted.lease.battleId==='__tower'&&run.accepted.stamina===115,'actual tower entry did not charge 5 once');
   if(!baseline)expect(run.accepted.lease.towerContext?.floor===floor&&run.accepted.lease.towerContext?.trialId===trial&&JSON.stringify(run.accepted.pending)===JSON.stringify(run.accepted.lease.towerContext),'accepted context not durable / lease mismatch');
   if(direct){
    await page.evaluate("(()=>{const frame=document.getElementById('hvBattleFrame');window.name='hvBattleConfig:'+encodeURIComponent(frame.dataset.config);location.assign(frame.src);return true;})()");
    await page.wait("location.pathname.endsWith('/battle.html')",60000);
   }
   await page.wait(`!!${battleWindow}?.__HON_VIET__ && ['battle','result'].includes(${battleWindow}.__HON_VIET__.getState().mode)`,120000);
   await page.evaluate(`(()=>{const w=${battleWindow},s=w.__HON_VIET__.getState();if(s.mode!=='battle')return;if(!s.auto)w.document.getElementById('autoButton')?.click();for(let i=0;i<2;i++)w.document.getElementById('speedButton')?.click();})()`);
   await page.wait(`${battleWindow}?.__HON_VIET__?.getState().mode==='result'&&!!${battleWindow}.document.querySelector('#integratedResultV6.show')`,180000);
   run.result=await page.evaluate(`(()=>{const w=${battleWindow},s=w.__HON_VIET__.getState();return {winner:s.result,round:s.round,actions:s.actionCount,rewards:s.resultSnapshot?.rewards||[],next:!!w.document.querySelector('#integratedResultV6 [data-result-action="next"]')};})()`);
   expect(run.result.winner===(win?'player':'enemy')&&run.result.actions>0&&!run.result.next,'actual outcome/Back action incorrect');
   await shot('result');
   let marker='qa-tower-result-failed-'+sid;
   if(resultFail){
    const inject=failWriteScript(key,marker,'result',sid);
    if(direct)await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'if(new URLSearchParams(location.search).get("hvBattleReturn")==="1"){'+inject+'}'});
    else await page.evaluate(inject);
   }
   await resultTap(page);
   let replay=null;
   if(resultFail){
    if(direct)await page.wait("!location.pathname.endsWith('/battle.html')",60000);
    await page.wait('sessionStorage.getItem('+JSON.stringify(marker)+')==="1" && typeof P==="object"',60000);
    run.resultFailure=await page.evaluate(snap);
    expect(run.resultFailure.gold===run.before.gold&&run.resultFailure.gems===run.before.gems&&run.resultFailure.tower.floor===floor&&run.resultFailure.tower.pending&&run.resultFailure.reports===0&&run.resultFailure.stamina===115&&run.resultFailure.settlementReceipts===0&&run.resultFailure.event&&run.resultFailure.query.includes('hvBattleReturn=1'),'failed result write lost context, reward or report atomicity');
    replay=await page.evaluate('({lease:sessionStorage.getItem("hvBattleHostLease"),event:sessionStorage.getItem("hvBattleHostEvent")})');
    const saved=JSON.parse(replay.event);
    expect(saved.payload?.sessionId===sid&&saved.payload?.battleId==='__tower'&&saved.payload?.win===win,'retry event not original engine result');
    await shot('save-failed');
    await page.send('Page.reload',{ignoreCache:false});await returnReady(page);
   }else if(direct)await returnReady(page);
   else await page.wait(hallVisible+' && !window.HonVietMetaBridge?.isActive?.() && (P.battleReports||[]).length===1',60000);
   run.after=await page.evaluate(snap);
   const genericGold=win?Number(run.result.rewards.find(r=>r.id==='gold')?.value||0):0;
   const towerGold=win?120+floor*30:0,bonus=win?Math.round(towerGold*(trial==='intact'?0.2:0.15)):0;
   expect(run.after.hall&&run.after.mode===null&&run.after.stamina===115&&run.after.tower.floor===floor+(win?1:0)&&run.after.tower.sigils===7+(win?1:0)&&run.after.tower.best===floor-1+(win?1:0),'wrong tower floor, sigils, stamina or return');
   expect(run.after.gold===run.before.gold+genericGold+towerGold+bonus&&run.after.gems===run.before.gems+(win&&floor%5===0?15:0)&&run.after.shardTotal===run.before.shardTotal+(win&&floor%10===0?8:0),'old reward formula changed');
   expect(run.after.reports===1&&run.after.last?.mode==='tower'&&run.after.last.battleId==='__tower'&&run.after.last.win===win&&run.after.last.playerTotal===1&&run.after.last.playerAlive===(win?1:0)&&run.after.settlementReceipts===1,'actual report or receipt not exactly once');
   if(win&&floor%10===0)expect(run.after.milestoneMail.length===run.before.milestoneMail.length+1&&run.after.milestoneMail[0]?.gems===10,'milestone mail missing/doubled');
   if(!win)expect(run.after.tower.stuck&&run.after.tower.stuckFloor===floor,'loss stuck clock missing');
   if(!baseline)expect(run.after.entryReceipts===1&&!run.after.tower.pending&&!run.after.lease&&!run.after.event,'durable attempt or accepted lease not cleared');
   await shot('returned');
   // Reload the existing guest without resetting storage; confirm immutable payout.
   await page.send('Page.reload',{ignoreCache:false});await boot(page);
   run.reloaded=await page.evaluate(snap);
   function samePayout(a,b){return a.gold===b.gold&&a.gems===b.gems&&a.stamina===b.stamina&&a.shardTotal===b.shardTotal&&a.reports===b.reports&&a.settlementReceipts===b.settlementReceipts&&JSON.stringify(a.tower)===JSON.stringify(b.tower)&&JSON.stringify(a.milestoneMail)===JSON.stringify(b.milestoneMail)&&JSON.stringify(a.daily)===JSON.stringify(b.daily)&&JSON.stringify(a.weekly)===JSON.stringify(b.weekly);}
   expect(samePayout(run.after,run.reloaded),'reload changed payout, floor, report or quest');
   if(replay){
    await page.evaluate(`(()=>{sessionStorage.setItem('hvBattleHostLease',${JSON.stringify(replay.lease)});sessionStorage.setItem('hvBattleHostEvent',${JSON.stringify(replay.event)});location.assign('index.html?hvBattleReturn=1');return true;})()`);
    await returnReady(page);run.replayed=await page.evaluate(snap);
    expect(samePayout(run.after,run.replayed)&&run.replayed.entryReceipts===1&&!run.replayed.event&&!run.replayed.lease,'exact replay changed payout or did not clear');
   }
   run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
   expect(!run.exceptions.length&&!run.assetErrors.length,'runtime/asset errors');
   run.ok=true;
  }catch(error){run.ok=false;run.errors.push(String(error.stack||error));try{await shot('failure');run.failure=await page.evaluate('({url:location.href,screen:typeof ST==="object"?ST.screen:null,login:document.getElementById("hvLoginRoot")?.hidden,event:!!sessionStorage.getItem("hvBattleHostEvent")})');}catch{}}
  finally{await page.close();}
 }
}finally{
 report.ok=report.runs.length===cases.length&&report.runs.every(x=>x.ok);
 writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
 console.log('TOWER_RETURN_REPORT '+JSON.stringify(report));
 await browser.close();
}
if(!report.ok)process.exitCode=1;
