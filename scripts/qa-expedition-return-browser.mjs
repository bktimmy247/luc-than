// Real browser regression for expedition journey receipts. Guest saves only;
// deterministic encounter inputs, never mocked outcomes or reward injection.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const out=resolve('evidence/expedition-return');
mkdirSync(out,{recursive:true});
const browser=await startBrowser();
const report={revision:process.env.GITHUB_SHA||'local',
  scope:'Real built local guest through Lịch Luyện > Hành Tẩu, two independent iframe wins, separate same-tab accepted lease win and loss; deterministic combat input stats; not physical iPhone or watchdog timing.',runs:[]};
const visible="document.body.classList.contains('hvm3-on')&&!!document.querySelector('#hvm3 .hvm3-stage')&&document.querySelectorAll('#hvExpeditionRoot').length===1";
const battleWindow="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
const snapshot="(()=>{const p=P,r=p.rogue||{},last=(p.battleReports||[])[0];return {stamina:p.stamina,gold:p.gold,gems:p.gems,reports:(p.battleReports||[]).length,last:last?{mode:last.mode,battleId:last.battleId,win:last.win,actions:last.actions}:null,mode:ST.mode,screen:ST.screen,journeySeq:r.journeySeq,floor:r.floor,active:r.active,pending:r.pending,route:r.route,offer:r.offer,blessings:r.blessings,sigils:r.sigils,earnedGold:r.earnedGold,revision:p.revision,roots:document.querySelectorAll('#hvExpeditionRoot').length,uiSigils:document.querySelector('#hvm3 .hvm3-foot span:nth-child(2)')?.textContent,uiOffers:[...document.querySelectorAll('#hvm3 .hvm3-cards.is-bless .hvm3-card')].map(b=>b.textContent.trim()),sourceOffers:[...document.querySelectorAll('#hvExpeditionRoot [data-expedition-bless]')].map(b=>b.dataset.expeditionBless),lease:sessionStorage.getItem('hvBattleHostLease'),event:sessionStorage.getItem('hvBattleHostEvent')};})()";
const expect=(ok,message)=>{if(!ok)throw new Error(message);};
writeFileSync(resolve('dist/qa-expedition-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');

async function boot(page){
  await page.wait('!!document.getElementById("hvLoginContinue")',60000);
  await page.wait("document.getElementById('hvLoginRoot')?.hidden===true || !!document.getElementById('hvLoginContinue')?.offsetParent",60000);
  if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){
    await page.click('#hvLoginContinue');
    await page.wait('document.getElementById("hvLoginRoot").hidden',45000);
  }
  await waitBootReady(page);
}
async function click(page,selector){
  await page.wait(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});return !!el&&!el.disabled&&!!el.getClientRects().length})()`,30000);
  await page.evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:"center",inline:"center",behavior:"instant"})`);
  await page.click(selector);
}
async function openExpedition(page){
  await click(page,'#hubScreen .art-dock [data-art-go="daily"]');
  await page.wait('!!document.querySelector("#hvLichRoot.is-open:not([hidden])")');
  await click(page,'#hvLichRoot [data-lich-spoke="expedition"]');
  await page.wait(visible,60000);
}
async function reloadExpedition(page){
  await page.send('Page.reload',{ignoreCache:false});
  await boot(page);
  if(!await page.evaluate(visible)) await openExpedition(page);
  await page.wait(visible);
}
async function applyCombatFixture(page,win){
  // Floor one picks catalog entries 3..8. Strengthen the owned squad or
  // weaken its opponents for a real predictable engine match. No QA god/skip.
  return await page.evaluate(`(()=>{const own=P.squad.filter(x=>P.heroes[x.id]?.owned),enemyIds=Object.keys(DATA.heroes).slice(3,9);
    if(!own.length||enemyIds.length!==6||own.some(x=>enemyIds.includes(x.id)))throw Error('guest fixture teams overlap');
    for(const id of enemyIds)Object.assign(DATA.heroes[id].stats,${win?'{hp:50,atk:1,def:1,spd:20}':'{hp:50000,atk:50000,def:5000,spd:400}'});
    for(const x of own)Object.assign(DATA.heroes[x.id].stats,${win?'{hp:50000,atk:50000,def:5000,spd:400}':'{hp:50,atk:1,def:1,spd:20}'});
    return {team:own.map(x=>x.id),enemyIds};})()`);
}
async function resultTap(page){
  const r=await page.evaluate(`(()=>{const w=${battleWindow},b=w.document.querySelector('#integratedResultV6 [data-result-action="back"]');if(!b)return null;const r=b.getBoundingClientRect(),f=w===window?{x:0,y:0}:document.getElementById('hvBattleFrame').getBoundingClientRect();return {x:r.x+f.x+r.width/2,y:r.y+f.y+r.height/2,w:r.width,h:r.height};})()`);
  expect(r?.w>=44&&r?.h>=44,'Quay lại missing or too small');
  for(const clickCount of [1,2]){
    await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount});
    await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount});
    if(!await page.evaluate(`!!${battleWindow}?.document?.querySelector('#integratedResultV6.show')`).catch(()=>false))break;
  }
}
const page=await browser.page(390,844,2);
try{
  await page.send('Page.navigate',{url:browser.origin+'/qa-expedition-reset.html'});
  await page.wait('document.documentElement.dataset.reset==="1"');
  await page.send('Page.navigate',{url:browser.origin+'/'});
  await boot(page);
  // A chapter-two guest has access to Hành Tẩu and its actual formation
  // gate requires six distinct owned heroes. Seed that disposable QA profile,
  // never journey state, reward, receipts, routes or blessing choices.
  report.unlock=await page.evaluate("(()=>{const ids=Object.keys(DATA.heroes),foes=new Set(ids.slice(3,9));const squad=['be_an',...ids.filter(id=>id!=='be_an'&&!foes.has(id)&&!isRetiredHero(id)).slice(0,5)];if(squad.length!==6||squad.some(id=>foes.has(id)||!P.heroes[id]))throw Error('six distinct fixture heroes not available');for(const id of squad)P.heroes[id].owned=true;P.squad=squad.map((id,i)=>({id,row:i<3?'front':'back'}));P.clearedChapters=[0,1];P.unlockedChapters=[0,1,2];P.stamina=120;P.staminaTickAt=Date.now();return {ok:!!persist(),squad};})()");
  expect(report.unlock.ok,'cannot save local unlock/full formation fixture');
  await openExpedition(page);
  for(const [index,kind] of ['iframe-win','iframe-win','direct-win','direct-loss'].entries()){
    const direct=kind.startsWith('direct'),win=kind.endsWith('win'),name=String(index+1)+'-'+kind;
    const run={name,direct,win,screenshots:[],errors:[]};report.runs.push(run);
    async function shot(suffix){const f=name+'-'+suffix+'.png';await page.screenshot(join(out,f));run.screenshots.push(f);}
    try{
      // The approved active concept is #hvm3. The original runtime DOM is
      // hidden and only provides real state/command binding for this UI.
      if(!await page.evaluate('P.rogue?.active===true')){
        // First entry auto-starts; after a deliberate abandon this button is visible.
        await page.wait("P.rogue?.active===true || !!document.querySelector('#hvm3 [data-k=start]')");
        if(!await page.evaluate('P.rogue?.active===true')){
          // Auto-start may finish after the branch check, replacing the Start
          // button before scroll/click. Accept only that exact successful state.
          try { await click(page,'#hvm3 [data-k="start"]'); }
          catch (err) {
            if(!await page.evaluate('P.rogue?.active===true && P.rogue.floor===1 && !P.rogue.pending'))throw err;
          }
        }
      }
      await page.wait('P.rogue?.active===true&&P.rogue?.floor===1&&!P.rogue.pending');
      await page.wait("!!document.querySelector('#hvm3 .hvm3-card[data-i=\"2\"]')?.textContent.includes('Lối Nứt')");
      await click(page,'#hvm3 .hvm3-card[data-i="2"]');
      await page.wait("P.rogue?.route==='rift' && !!document.querySelector('#hvm3 .hvm3-card[data-i=\"2\"].is-on')");
      run.fixture=await applyCombatFixture(page,win);
      run.before=await page.evaluate(snapshot);
      expect(run.before.journeySeq===index+1&&run.before.floor===1&&run.before.sigils===0&&run.before.earnedGold===0&&run.before.roots===1,'fresh independent journey baseline wrong');
      await shot('route');
      await click(page,'#hvm3 .hvm3-btn[data-k="fight"]');
      await page.wait('ST.screen==="team" && sessionStorage.getItem("hvMongLoFight")==="1" && !!document.querySelector("#teamSave")?.getClientRects().length',60000);
      await page.wait('document.getElementById("teamSave").textContent.includes("vào trận")',30000);
      await shot('formation');
      await click(page,'#teamSave');
      await page.wait('!!sessionStorage.getItem("hvBattleHostLease")&&!!document.getElementById("hvBattleFrame")?.dataset?.config',30000);
      run.accepted=await page.evaluate("(()=>{const f=document.getElementById('hvBattleFrame');const l=JSON.parse(sessionStorage.getItem('hvBattleHostLease')),c=JSON.parse(f.dataset.config);return {lease:l,config:{id:c.battleId,session:c.sessionId,heroes:c.heroes.map(h=>({team:h.team,sourceId:h.sourceId,hp:h.hp,atk:h.atk}))},stamina:P.stamina,gold:P.gold,gems:P.gems,reports:(P.battleReports||[]).length};})()");
      const lease=run.accepted.lease;
      expect(lease.mode==='rogue'&&lease.battleId==='__rogue'&&lease.rogueContext?.journeySeq===index+1&&lease.rogueContext.floor===1&&lease.rogueContext.routeId==='rift','accepted expedition context missing');
      expect(run.accepted.config.heroes.filter(h=>h.team==='player').length===6&&run.accepted.config.heroes.filter(h=>h.team==='enemy').length===6&&run.accepted.reports===run.before.reports&&run.accepted.stamina===run.before.stamina,'formation acceptance or no-cost entry wrong');
      if(direct){
        await page.evaluate("(()=>{const frame=document.getElementById('hvBattleFrame');window.name='hvBattleConfig:'+encodeURIComponent(frame.dataset.config);location.assign(frame.src);return true;})()");
        await page.wait("location.pathname.endsWith('/battle.html')",60000);
      }
      await page.wait(`!!${battleWindow}?.__HON_VIET__ && ['battle','result'].includes(${battleWindow}.__HON_VIET__.getState().mode)`,120000);
      await page.evaluate(`(()=>{const w=${battleWindow},s=w.__HON_VIET__.getState();if(s.mode!=='battle')return;if(!s.auto)w.document.getElementById('autoButton')?.click();for(let i=0;i<2;i++)w.document.getElementById('speedButton')?.click();})()`);
      await page.wait(`${battleWindow}?.__HON_VIET__?.getState().mode==='result'&&!!${battleWindow}.document.querySelector('#integratedResultV6.show')`,180000);
      run.result=await page.evaluate(`(()=>{const w=${battleWindow},s=w.__HON_VIET__.getState();return {winner:s.result,actions:s.actionCount,rewards:s.resultSnapshot?.rewards||[],next:!!w.document.querySelector('#integratedResultV6 [data-result-action="next"]')};})()`);
      expect(run.result.winner===(win?'player':'enemy')&&run.result.actions>0&&!run.result.next,'real battle outcome or result actions wrong');
      await shot('result');
      await resultTap(page);
      if(direct){
        await page.wait("!location.pathname.endsWith('/battle.html')",60000);
        await page.wait('document.getElementById("hvLoginRoot")?.hidden===true && '+visible,60000);
        await waitBootReady(page);
      }else{
        await page.wait(visible+' && !document.getElementById("hvBattleOverlay")?.classList.contains("is-open")',60000);
      }
      if(win)await page.wait("P.rogue.pending===true&&document.querySelectorAll('#hvm3 .hvm3-cards.is-bless .hvm3-card').length===3",60000);
      else await page.wait("P.rogue.pending===false && !document.querySelector('#hvm3 .hvm3-cards.is-bless') && !!document.querySelector('#hvm3 .hvm3-foot span:nth-child(2)')",60000);
      run.after=await page.evaluate(snapshot);
      const genericGold=win?run.result.rewards.filter(r=>r.id==='gold').reduce((sum,r)=>sum+Number(r.value),0):0;
      const floorGold=win?351:0;
      expect(run.after.gold===run.accepted.gold+genericGold+floorGold&&run.after.earnedGold===floorGold,'gold did not settle exactly once (generic + floor reward)');
      // Owner-approved screen auto-starts a new journey upon page entry.
      // A direct loss may already display a fresh floor one, but cannot
      // advance farther, alter rewards, or retain a blessing from the loss.
      const freshAfterLoss=!win&&run.after.journeySeq===index+2&&run.after.active&&run.after.floor===1&&!run.after.route&&!run.after.pending;
      const settled=run.after.journeySeq===index+1&&run.after.active===win;
      expect((settled||freshAfterLoss)&&run.after.mode===null&&run.after.screen==='expedition'&&run.after.reports===run.before.reports+1&&run.after.last?.mode==='rogue'&&run.after.last.win===win,'wrong journey, report or return destination');
      expect(run.after.stamina===run.accepted.stamina&&run.after.gems===run.accepted.gems,'unexpected stamina/gem cost');
      expect(run.after.sigils===(win?2:0)&&run.after.pending===win&&run.after.offer.length===(win?3:0)&&run.after.sourceOffers.length===(win?3:0)&&run.after.uiOffers.length===(win?3:0),'sigils or Phúc Duyên missing');
      expect(Number(run.after.uiSigils?.replace(/\D/g,''))===(win?2:0)&&run.after.roots===1,'stale/duplicate expedition UI');
      if(direct)expect(!run.after.lease&&!run.after.event,'direct return did not clear accepted event/lease');
      run.receipt=await page.evaluate(`(()=>{const r=window.HonVietTransaction.read(P,${JSON.stringify((win?'rogue.win:':'rogue.lose:')+(index+1)+':1')});return r&&{commandId:r.commandId,source:r.source,status:r.status,battleContext:r.result?.battleContext};})()`);
      expect(run.receipt?.status==='success'&&run.receipt.battleContext?.journeySeq===index+1,'journey receipt missing');
      await shot('returned');
      await reloadExpedition(page);
      if(win)await page.wait("document.querySelectorAll('#hvm3 .hvm3-cards.is-bless .hvm3-card').length===3",60000);
      else await page.wait("P.rogue.active===true && P.rogue.floor===1",30000);
      run.reloaded=await page.evaluate(snapshot);
      const sameJourney=run.reloaded.journeySeq===run.after.journeySeq;
      const automaticFresh=!win&&!run.after.active&&run.reloaded.journeySeq===run.after.journeySeq+1&&run.reloaded.active&&run.reloaded.floor===1&&!run.reloaded.route;
      expect(run.reloaded.gold===run.after.gold&&run.reloaded.gems===run.after.gems&&run.reloaded.stamina===run.after.stamina&&run.reloaded.sigils===run.after.sigils&&run.reloaded.pending===run.after.pending&&run.reloaded.reports===run.after.reports&&(sameJourney||automaticFresh)&&run.reloaded.offer.join()===run.after.offer.join(),'reload changed settlement');
      run.reloadedReceipt=await page.evaluate(`(()=>{const r=window.HonVietTransaction.read(P,${JSON.stringify((win?'rogue.win:':'rogue.lose:')+(index+1)+':1')});return r&&{commandId:r.commandId,status:r.status,battleContext:r.result?.battleContext};})()`);
      expect(run.reloadedReceipt?.commandId===run.receipt.commandId&&run.reloadedReceipt.status==='success'&&run.reloadedReceipt.battleContext?.journeySeq===index+1,'receipt lost on reload');
      await shot('reloaded');
      if(win){
        const id=run.reloaded.offer[0];
        await click(page,'#hvm3 .hvm3-card[data-i="0"]');
        await page.wait(`P.rogue.floor===2&&!P.rogue.pending&&P.rogue.blessings.includes(${JSON.stringify(id)})`);
        await page.wait("!!document.querySelector('#hvm3 .hvm3-cards:not(.is-bless) .hvm3-card') && !document.querySelector('#hvm3 .hvm3-cards.is-bless')");
        run.chosen=await page.evaluate(snapshot);
        expect(run.chosen.sigils===2&&run.chosen.gold===run.reloaded.gold&&run.chosen.uiOffers.length===0,'blessing choice changed reward or did not render next floor');
        await shot('blessing');
        await click(page,'#hvm3 .hvm3-btn[data-k="abort"]');
        await page.wait(`(!P.rogue.active&&!!document.querySelector("#hvm3 [data-k=start]"))||(P.rogue.journeySeq===${index+2}&&P.rogue.active&&P.rogue.floor===1&&!P.rogue.route)`);
      }
      run.ok=true;
    }catch(error){run.ok=false;run.errors.push(String(error.stack||error));try{await shot('failure');run.failure=await page.evaluate("({url:location.href,screen:typeof ST==='object'?ST.screen:null,rogue:typeof P==='object'?P.rogue:null,login:document.getElementById('hvLoginRoot')?.hidden,lease:sessionStorage.getItem('hvBattleHostLease'),event:sessionStorage.getItem('hvBattleHostEvent'),text:document.body.innerText.slice(0,800)})");}catch{}break;}
  }
}catch(error){report.setupError=String(error.stack||error);}
finally{
  report.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
  report.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
  report.ok=report.runs.length===4&&report.runs.every(run=>run.ok)&&!report.setupError&&!report.exceptions.length&&!report.assetErrors.length;
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
  console.log('EXPEDITION_RETURN_REPORT '+JSON.stringify(report));
  await page.close();
  await browser.close();
}
if(!report.ok)process.exitCode=1;
