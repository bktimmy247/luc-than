// Exercise the real host, training hall, battle and save in a disposable local
// Chromium profile. Two deliberately imbalanced encounter fixtures make wins
// and losses deterministic without injecting/results or bypassing settlement.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const out=resolve('evidence/profile-festival-compact-result');
mkdirSync(out,{recursive:true});
const browser=await startBrowser();
const report={revision:process.env.GITHUB_SHA||'local',
  scope:'Real built local guest game; deterministic QA stat fixtures; Chromium wallet screens 390×844 and 320×740 and genuine direct defeat at 390×844, 320×740 and 320×568; not physical iPhone or a timed-out watchdog test.',runs:[]};
const hall='#hvTrainRoot';
const hallVisible="!!document.querySelector('#hvTrainRoot.is-open:not([hidden])')";
const battleWindow="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
const snapshot="(()=>{const p=P;return {stamina:p.stamina,gold:p.gold,reports:(p.battleReports||[]).length,last:(p.battleReports||[])[0]||null,mode:ST.mode,revision:p.revision,hall:!!document.querySelector('#hvTrainRoot.is-open:not([hidden])'),lease:sessionStorage.getItem('hvBattleHostLease'),event:sessionStorage.getItem('hvBattleHostEvent')};})()";
const expect=(ok,message)=>{if(!ok)throw new Error(message);};
writeFileSync(resolve('dist/qa-profile-festival-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');

async function boot(page){
  await page.wait('!!document.getElementById("hvLoginContinue")',60000);
  if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')) {
    await page.click('#hvLoginContinue');
    await page.wait('document.getElementById("hvLoginRoot").hidden',45000);
  }
  await waitBootReady(page);
}
// Return only when the actual result action is visible, enabled, fully revealed
// and its center is an actionable hit target inside the original battle frame.
// The result root's "show" class is set before the staged loss/win animation
// reveals controls. A second *screen coordinate* click can hit the restored
// Giáo Trường Luyện CTA and legitimately start a different battle; duplicate
// dispatch of the same accepted action belongs in the unit regression instead.
const resultTarget = `(()=>{const w=${battleWindow};if(!w)return null;const d=w.document,b=d.querySelector('#integratedResultV6 [data-result-action="back"]');if(!b)return null;const r=b.getBoundingClientRect(),f=w===window?null:document.getElementById('hvBattleFrame'),fr=f?.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2,outerX=x+(fr?.x||0),outerY=y+(fr?.y||0);let visible=!b.disabled;for(let e=b;e&&visible;e=e.parentElement){const css=w.getComputedStyle(e);visible=css.display!=='none'&&css.visibility==='visible'&&Number(css.opacity)>.95;}const cs=w.getComputedStyle(b),a=b.parentElement,as=w.getComputedStyle(a),ar=a.getBoundingClientRect();return {x:outerX,y:outerY,w:r.width,h:r.height,metrics:{innerWidth:w.innerWidth,innerHeight:w.innerHeight,computedWidth:cs.width,computedHeight:cs.height,minWidth:cs.minWidth,minHeight:cs.minHeight,transform:cs.transform,zoom:cs.zoom,backgroundSize:cs.backgroundSize,row:{x:ar.x,y:ar.y,w:ar.width,h:ar.height,clientWidth:a.clientWidth,scrollWidth:a.scrollWidth,gridTemplateColumns:as.gridTemplateColumns,transform:as.transform}},visible,hit:b.contains(d.elementFromPoint(x,y))&&(!f||document.elementFromPoint(outerX,outerY)===f),inBounds:r.left>=-1&&r.top>=-1&&r.right<=w.innerWidth+1&&r.bottom<=w.innerHeight+1};})()`;
const resultReady=`(()=>{const r=${resultTarget};return !!r&&r.visible&&r.hit&&r.inBounds&&r.w>=44&&r.h>=44;})()`;
async function resultTap(page,run,shot){
  try{await page.wait(resultReady,60000);}catch(error){run.resultWaitFailure=await page.evaluate(resultTarget).catch(()=>null);throw error;}
  run.tips=await page.evaluate(`(()=>{const root=document.querySelector('#integratedResultV6'),p=root.querySelector('.irv-tips'),a=root.querySelector('.irv-actions'),s=root.querySelector('.irv-result p'),r=p.getBoundingClientRect(),ar=a.getBoundingClientRect(),sr=s.getBoundingClientRect(),labels=[...p.querySelectorAll('.irv-tip')];const contentBottom=()=>p.getBoundingClientRect().top+p.clientTop+p.clientHeight;const measure=()=>labels.map(b=>({text:b.textContent.trim(),bottom:b.getBoundingClientRect().bottom,visible:b.getBoundingClientRect().bottom<=contentBottom()+1}));const initial=measure();p.scrollTop=p.scrollHeight;const final=measure(),scrollTop=p.scrollTop;p.scrollTop=0;return {initial,final,scrollTop,client:p.clientHeight,scroll:p.scrollHeight,rows:new Set(labels.map(e=>Math.round(e.getBoundingClientRect().top))).size,cols:new Set(labels.map(e=>Math.round(e.getBoundingClientRect().left))).size,actionGap:ar.top-r.bottom,statGap:r.top-sr.bottom};})()`);
  expect(run.tips.initial.length===4&&run.tips.actionGap>=6&&run.tips.statGap>=6&&run.tips.final.every(l=>l.visible)&&run.tips.initial.every(l=>l.visible)&&run.tips.rows===2&&run.tips.cols===2&&run.tips.scroll<=run.tips.client+1,'defeat hints clipped or overlap');
  const expectedTips = {"campaign":"assets/result-v7/icons/tip-treo-may-d387c489.webp","heroes":"assets/result-v7/icons/tip-tang-cap-c94eade3.webp","summon":"assets/result-v7/icons/tip-chieu-mo-ac405e7e.webp","forge":"assets/result-v7/icons/tip-trang-bi-3a695359.webp"};
  const expectedLabels = {"campaign":"Thưởng treo máy","heroes":"Tăng cấp tướng","summon":"Chiêu mộ danh tướng","forge":"Mang trang bị"};
  await page.wait(`(()=>{const w=${battleWindow};return [...(w?.document.querySelectorAll('#integratedResultV6 .irv-tip img')||[])].filter(i=>i.complete&&i.naturalWidth>0).length===4})()`,20000);
  run.tipArt=await page.evaluate(`(()=>{const w=${battleWindow};return [...w.document.querySelectorAll('#integratedResultV6 .irv-tip')].map(b=>{const i=b.querySelector('img'),r=i.getBoundingClientRect(),box=b.getBoundingClientRect();return {nav:b.dataset.nav,label:b.textContent.trim(),src:i.getAttribute('src'),loaded:i.complete&&i.naturalWidth===256&&i.naturalHeight===256,w:r.width,h:r.height,contained:r.width>0&&r.height>0&&r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1};})})()`);
  expect(run.tipArt.length===4&&new Set(run.tipArt.map(t=>t.nav)).size===4&&run.tipArt.every(t=>t.src===expectedTips[t.nav]&&t.label===expectedLabels[t.nav]&&t.loaded&&t.contained),'approved defeat tip art, route, label or bounds mismatch: '+JSON.stringify(run.tipArt));
  await shot('result');
  // Re-evaluate after the screenshot, so the coordinate belongs to the same
  // actual visible action rather than a previous frame or animation phase.
  const r=await page.evaluate(resultTarget);
  expect(r?.w>=44&&r?.h>=44&&r.visible&&r.hit&&r.inBounds,'Quay lại missing, obscured or too small');
  run.resultButton=r;
  const confirmTarget=resultTarget.replace('[data-result-action="back"]','[data-result-action="confirm"]');
  const confirm=await page.evaluate(confirmTarget);
  expect(confirm?.w>=44&&confirm?.h>=44&&confirm.visible&&confirm.hit&&confirm.inBounds,'Xác nhận missing, obscured or too small');
  run.confirmButton=confirm;
  expect(r.metrics.row.scrollWidth<=r.metrics.row.clientWidth+1&&confirm.metrics.row.scrollWidth<=confirm.metrics.row.clientWidth+1,'result actions row overflows');
  await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});
  await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
}

async function walletCase(viewport){
  const name='wallet-'+viewport[0],run={name,viewport,errors:[],screenshots:[]};report.runs.push(run);
  const page=await browser.page(...viewport,2);
  const shot=async name=>{const file=run.name+'-'+name+'.png';await page.screenshot(join(out,file));run.screenshots.push(file);};
  const money='({gold:P.gold,gems:P.gems,so:P.so})';
  const clickVisible=async selector=>{await page.wait(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})()`,30000);await page.click(selector);};
  const icons=(selector)=>`(()=>[...document.querySelectorAll(${JSON.stringify(selector)})].map(i=>{const r=i.getBoundingClientRect();return {src:i.getAttribute('src'),ready:i.complete&&i.naturalWidth>0,w:r.width,h:r.height,visible:r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,text:i.parentElement.textContent.trim(),aria:i.parentElement.getAttribute('aria-label')};}))()`;
  const check=(data,expected)=>{expect(data.length===2,'two icons missing');for(let n=0;n<2;n++){const i=data[n],x=expected[n];expect(i.src===x.src&&i.ready&&i.visible&&i.w===20&&i.h===20&&i.text===Number(x.value).toLocaleString('vi-VN'),'incorrect canonical asset or live amount: '+JSON.stringify(i));if(x.aria)expect(i.aria===Number(x.value).toLocaleString('vi-VN')+' '+x.aria,'wrong aria balance');}};
  try{
    await page.send('Page.navigate',{url:browser.origin+'/qa-profile-festival-reset.html'});
    await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);
    run.before=await page.evaluate(money);
    await clickVisible('#hubScreen .art-player');
    await page.wait('document.querySelectorAll("#hvProfileRoot .hv-pf-wallet-icon").length===2&&[...document.querySelectorAll("#hvProfileRoot .hv-pf-wallet-icon")].every(i=>i.complete&&i.naturalWidth>0)',30000);
    run.profile=await page.evaluate(icons('#hvProfileRoot .hv-pf-wallet-icon'));
    check(run.profile,[{src:'assets/items/materials/gold.png',value:run.before.gold},{src:'assets/ui/festival/bbr/gems.png',value:run.before.gems}]);await shot('profile');
    await clickVisible('#hvProfileRoot [data-pf-back]');
    await clickVisible('#hubScreen .art-label-action[aria-label="Sự kiện"]');
    await page.wait('document.querySelectorAll("#hvFestivalRoot .hv-fest-chip-icon").length===2&&[...document.querySelectorAll("#hvFestivalRoot .hv-fest-chip-icon")].every(i=>i.complete&&i.naturalWidth>0)',30000);
    run.festival=await page.evaluate(icons('#hvFestivalRoot .hv-fest-chip-icon'));
    check(run.festival,[{src:'assets/ui/festival/bbr/so.png',value:run.before.so,aria:'Sò'},{src:'assets/items/materials/gold.png',value:run.before.gold,aria:'Vàng'}]);await shot('festival');
    await clickVisible('#hvFestivalRoot [data-fest-back]');
    run.after=await page.evaluate(money);expect(JSON.stringify(run.after)===JSON.stringify(run.before),'navigation changed wallet');
    run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown');run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/'));expect(!run.exceptions.length&&!run.assetErrors.length,'runtime/asset errors');run.ok=true;
  }catch(error){run.ok=false;run.errors.push(String(error.stack||error));try{await shot('failure');}catch{}}finally{await page.close();}
}

try{
  for(const v of [[390,844],[320,740]])await walletCase(v);
  for(const viewport of [[390,844],[320,740],[320,568]])for(const direct of [true])for(const win of [false]){
    const name=(direct?'direct':'iframe')+'-'+(win?'win':'loss')+'-'+viewport.join('x');
    const run={name,direct,win,errors:[],screenshots:[]};report.runs.push(run);
    run.viewport=viewport;
    const page=await browser.page(...viewport,2);
    async function shot(suffix){const filename=name+'-'+suffix+'.png';await page.screenshot(join(out,filename));run.screenshots.push(filename);}
    try{
      await page.send('Page.navigate',{url:browser.origin+'/qa-profile-festival-reset.html'});
      await page.wait('document.documentElement.dataset.reset==="1"');
      await page.send('Page.navigate',{url:browser.origin+'/'});
      await boot(page);
      // Only battle fixture input changes, never reward formulas, callbacks or
      // result state. No QA god/skip flags; this is a genuine engine match.
      run.fixture=await page.evaluate(`(()=>{P.stamina=120;P.staminaTickAt=Date.now();const own=P.squad.filter(x=>P.heroes[x.id]?.owned);if(!own.length)throw Error('guest squad missing');for(const item of own){const stats=DATA.heroes[item.id].stats;Object.assign(stats,${win?'{hp:50000,atk:50000,def:5000,spd:400}':'{hp:50,atk:1,def:1,spd:20}'});}const original=DATA.encounters.luyen_tap;DATA.encounters.luyen_tap=original.map(e=>({...e,stats:{...e.stats,...${win?'{hp:50,atk:1,def:1,spd:20}':'{hp:50000,atk:50000,def:5000,spd:400}'}}}));if(!persist())throw Error('cannot persist local guest fixture');return {team:own.map(x=>x.id),enemies:DATA.encounters.luyen_tap.length};})()`);
      await page.click('#hubScreen .art-dock [data-art-go="daily"]');
      await page.wait('!!document.querySelector("#hvLichRoot.is-open:not([hidden])")');
      await page.click('#hvLichRoot [data-lich-spoke="train"]');
      await page.wait(hallVisible);
      await page.wait("(()=>{const icon=document.querySelector('#hvTrainRoot .hv-train-cost-icon');return !!icon?.complete&&icon.naturalWidth>0;})()",20000);
      run.before=await page.evaluate(snapshot);
      expect(run.before.stamina===120&&run.before.reports===0,'fresh guest baseline not clean');
      run.visual=await page.evaluate(`(()=>{const root=document.getElementById('hvTrainRoot'), info=root.querySelector('.hv-train-info'),icon=root.querySelector('.hv-train-cost-icon'),back=root.querySelector('[data-train-back]'),fight=root.querySelector('[data-train-fight]'),cost=root.querySelector('[data-train-cost]'),title=root.querySelector('.hv-train-top>b');const bounds=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,visible:r.width>0&&r.height>0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&r.top>=0&&r.left>=0,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};};return {width:innerWidth,height:innerHeight,rootWidth:root.scrollWidth,rootHeight:root.scrollHeight,back:bounds(back),fight:bounds(fight),info:bounds(info),title:bounds(title),icon:{src:icon?.getAttribute('src'),ready:!!icon?.complete&&icon.naturalWidth>0,rect:icon?bounds(icon):null},cost:cost.textContent,titleText:title.textContent,infoText:info.innerText,background:getComputedStyle(root).backgroundImage,ctaBackground:getComputedStyle(fight).backgroundImage,infoBackground:getComputedStyle(info).backgroundImage};})()`);
      expect(run.visual.cost==='4'&&run.visual.infoText.includes('Độ Tỉnh Táo')&&run.visual.titleText==='Giáo Trường','hall labels are not live/correct');
      expect(run.visual.icon?.ready&&run.visual.icon.src==='assets/ui/menu-v3233/icons/lossless-v1/resource-energy-imagen.webp'&&run.visual.icon.rect?.visible,'canonical stamina icon not loaded or visible');
      expect(run.visual.rootWidth<=run.visual.width+1&&run.visual.rootHeight<=run.visual.height+1,'hall unexpectedly scrolls or clips');
      for(const b of [run.visual.back,run.visual.fight]) expect(b.visible&&b.hit&&b.w>=44&&b.h>=44,'hall controls must be visible, hit-testable, 44px or larger');
      expect(run.visual.info.visible&&run.visual.title.visible&&run.visual.background.includes('train-hall-clean.webp')&&run.visual.ctaBackground.includes('btn-red.webp')&&run.visual.infoBackground.includes('panel-wood.webp'),'approved hall art or content not visible');
      await shot('hall');
      await page.click(hall+' [data-train-fight]');
      await page.wait('!!sessionStorage.getItem("hvBattleHostLease") && !!document.getElementById("hvBattleFrame")?.dataset?.config',30000);
      run.accepted=await page.evaluate(`(()=>{const f=document.getElementById('hvBattleFrame');const l=JSON.parse(sessionStorage.getItem('hvBattleHostLease'));const c=JSON.parse(f.dataset.config);return {lease:l,config:{id:c.battleId,session:c.sessionId,heroes:c.heroes.map(h=>({team:h.team,sourceId:h.sourceId,hp:h.hp,atk:h.atk}))},stamina:P.stamina,hidden:document.getElementById('hvTrainRoot').hidden};})()`);
      expect(run.accepted.lease.mode==='train'&&run.accepted.lease.battleId==='luyen_tap'&&run.accepted.stamina===116&&run.accepted.hidden,'training entry did not charge exactly once / close hall');
      if(direct){
        // Reproduce the host's same-tab fallback handoff from the accepted
        // live frame. Do not create a fabricated event, lease, or result.
        await page.evaluate("(()=>{const frame=document.getElementById('hvBattleFrame');window.name='hvBattleConfig:'+encodeURIComponent(frame.dataset.config);location.assign(frame.src);return true;})()");
        await page.wait("location.pathname.endsWith('/battle.html')",60000);
      }
      await page.wait(`!!${battleWindow}?.__HON_VIET__ && ['battle','result'].includes(${battleWindow}.__HON_VIET__.getState().mode)`,120000);
      await page.evaluate(`(()=>{const w=${battleWindow},s=w.__HON_VIET__.getState();if(s.mode!=='battle')return;if(!s.auto)w.document.getElementById('autoButton')?.click();for(let i=0;i<2;i++)w.document.getElementById('speedButton')?.click();})()`);
      await page.wait(`${battleWindow}?.__HON_VIET__?.getState().mode==='result'&&!!${battleWindow}.document.querySelector('#integratedResultV6.show')`,180000);
      run.result=await page.evaluate(`(()=>{const w=${battleWindow},s=w.__HON_VIET__.getState();return {winner:s.result,round:s.round,actions:s.actionCount,rewards:s.resultSnapshot?.rewards||[],next:!!w.document.querySelector('#integratedResultV6 [data-result-action="next"]')};})()`);
      expect(run.result.winner===(win?'player':'enemy')&&run.result.actions>0&&!run.result.next,'real fixture outcome or result actions wrong');
      await resultTap(page,run,shot);
      if(direct){
        await page.wait("!location.pathname.endsWith('/battle.html')",60000);
        // The accepted same-tab return automatically resumes the already
        // entered guest. Its login CTA may briefly exist before the gate hides.
        // Never click it here: require the real auto-resume to succeed.
        await page.wait('document.getElementById("hvLoginRoot")?.hidden===true && '+hallVisible,60000);
        await waitBootReady(page);
      }else{
        await boot(page);
      }
      await page.wait(hallVisible,60000);
      run.after=await page.evaluate(snapshot);
      expect(run.after.stamina===116&&run.after.mode===null&&run.after.reports===1&&run.after.last?.mode==='train'&&run.after.last?.battleId==='luyen_tap'&&run.after.last?.win===win,'wrong return, stamina or persisted report');
      const expectedGold=(win?run.result.rewards.filter(r=>r.id==='gold').reduce((sum,r)=>sum+Number(r.value),0):0);
      expect(run.after.gold===run.before.gold+expectedGold,'gold did not settle exactly once');
      if(direct)expect(!run.after.lease&&!run.after.event,'direct return did not clear accepted event/lease');
      await shot('returned');
      await page.send('Page.reload',{ignoreCache:false});
      await boot(page);
      run.reloaded=await page.evaluate(snapshot);
      expect(run.reloaded.stamina===run.after.stamina&&run.reloaded.gold===run.after.gold&&run.reloaded.reports===1&&run.reloaded.last?.win===win,'reload changed settlement');
      run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
      run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
      expect(!run.exceptions.length&&!run.assetErrors.length,'runtime/asset errors');
      run.ok=true;
    }catch(error){run.ok=false;run.errors.push(String(error.stack||error));try{await shot('failure');run.failure=await page.evaluate("({url:location.href,login:document.getElementById('hvLoginRoot')?.hidden,loginVisible:!!document.getElementById('hvLoginContinue')?.offsetParent,hall:!!document.querySelector('#hvTrainRoot.is-open:not([hidden])'),lease:sessionStorage.getItem('hvBattleHostLease'),event:sessionStorage.getItem('hvBattleHostEvent'),boot:window.HV_BOOT_DONE,mode:typeof ST==='object'?ST.mode:null})");}catch{}}
    finally{await page.close();}
  }
}finally{
  report.ok=report.runs.length===5&&report.runs.every(run=>run.ok);
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
  console.log('PROFILE_FESTIVAL_COMPACT_RESULT_REPORT '+JSON.stringify(report));
  await browser.close();
}
if(!report.ok)process.exitCode=1;
