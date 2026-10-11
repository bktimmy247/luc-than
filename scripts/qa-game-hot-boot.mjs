import assert from 'node:assert/strict';
import {startBrowser} from './qa-battle-readiness-browser.mjs';

const browser=await startBrowser();
const result={revision:process.env.GITHUB_SHA||'local',cases:[],ok:false};
const snap=async(page,device,stage)=>{
 const image=await page.send('Page.captureScreenshot',{format:'jpeg',quality:65});
 console.log('HOT_GAME_IMAGE:'+device+':'+stage+':'+image.data);
};
try{
 for(const [device,width,height] of [['mobile-390',390,844],['desktop-1280',1280,800]]){
  const page=await browser.page(width,height,1),report={device,ok:false};
  result.cases.push(report);
  try{
   await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__hotResults=[];window.addEventListener('message',e=>{if(e.source===document.getElementById('hvBattleFrame')?.contentWindow&&e.data?.type==='battle-result')__hotResults.push(e.data.payload);},true);`});
   await page.send('Page.navigate',{url:browser.origin+'/'});
   await page.wait('!!window.__HV_HOT_BOOT',60000);
   const initial=await page.evaluate('({started:!!window.__HV_HOT_BOOT,splash:!document.getElementById("hvGameBootCover")?.hidden,url:document.getElementById("hvBattleFrame")?.getAttribute("src")})');
   report.initial=initial;
   assert.equal(initial.started,true);
   assert.match(initial.url||'',/warm=1/);
   await snap(page,device,'startup');
   await page.wait('window.__HV_HOT_BOOT?.ready===true',70000);
   report.boot=await page.evaluate('({hot:window.__HV_HOT_BOOT.inspect(),battle:document.getElementById("hvBattleFrame")?.contentWindow?.__HV_HOT_RUNTIME?.status(),splashHidden:document.getElementById("hvGameBootCover")?.hidden})');
   assert.equal(report.boot.splashHidden,true);
   assert.equal(report.boot.hot.bootCount,1,'one initial boot only');
   assert.equal(report.boot.battle.bootComplete,true);
   const warmUrl=report.boot.hot.frameUrl;
   await page.wait('!!document.getElementById("hvLoginContinue")',50000);
   await page.click('#hvLoginContinue');
   await page.wait('document.getElementById("hvLoginRoot").hidden',30000);
   // Isolated test save; only ownership/level/stamina are seeded. The normal
   // formation UI, encounter, combat, result and reward owners all run unchanged.
   await page.evaluate(`P.stamina=120;for(const id of ['ong_hang_pho','dinh_loi','thay_mo','luc_anh','linh_dong','bach_dien','ky_van','tieu_phong']){P.heroes[id].owned=true;P.heroes[id].level=30;}
    P.squad=['ong_hang_pho','dinh_loi','thay_mo','luc_anh','linh_dong','bach_dien'].map((id,slot)=>({id,slot,row:slot<3?'front':'back'}));
    `);
   async function childClick(selector){
    const point=await page.evaluate(`(()=>{const f=document.getElementById('hvBattleFrame'),el=f.contentDocument.querySelector(${JSON.stringify(selector)});if(!el)return null;const r=el.getBoundingClientRect(),p=f.getBoundingClientRect();return {x:p.x+r.x+r.width/2,y:p.y+r.y+r.height/2,w:r.width,h:r.height};})()`);
    assert.ok(point?.w&&point?.h,'visible child action '+selector);
    await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y:point.y,button:'left',clickCount:1});
    await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y,button:'left',clickCount:1});
   }
   async function roster(){
    assert.equal(await page.evaluate(`document.getElementById('hvBattleFrame').contentWindow.HonVietSfx.isBattleActive()`),true,'each hot encounter owns a live audio channel');
    const rows=await page.evaluate(`document.getElementById('hvBattleFrame').contentWindow.__HON_VIET__.getUnits().filter(u=>u.team==='player').map(u=>({sourceId:u.sourceId,slot:u.slot,kitVersion:u.kitVersion}))`);
    for(const [id,slot] of [['hero_splus_ky_van',0],['hero_splus_tieu_phong',1]]){
     const hero=rows.find(u=>u.slot===slot);assert.equal(hero?.sourceId,id,'selected hero survives hot activation');assert.equal(hero?.kitVersion,'splus42-v2');
    }
    assert.equal(rows.length,6);return rows;
   }
   async function enter(first){
    if(first)await page.click('#hubScreen [data-art-go="campaign"]');
    await page.wait('!!document.querySelector("[data-hv-afk-challenge]")',30000);
    await page.click('[data-hv-afk-challenge]');
    await page.wait('!document.querySelector(".cs-prepare").hidden',30000);
    if(first){
     for(const [slot,id] of [[0,'ky_van'],[1,'tieu_phong']]){
      await page.click('[data-scene-slot="'+slot+'"]');
      await page.click('[data-scene-slot="'+slot+'"]');
      await page.evaluate(`document.querySelector('[data-scene-hero="${id}"]').scrollIntoView({block:'nearest'})`);
      await page.click('[data-scene-hero="'+id+'"]');
     }
     report.selected=await page.evaluate(`Array.from(document.querySelectorAll('[data-scene-slot]')).map(b=>({slot:b.dataset.sceneSlot,label:b.getAttribute('aria-label')}))`);
     await snap(page,device,'selected-formation');
    }
    await page.click('[data-scene-action="launch"]');
    await page.wait('window.HonVietMetaBridge?.isActive()===true',20000);
    await page.wait('document.getElementById("hvBattleFrame")?.contentWindow?.__HV_HOT_RUNTIME?.status()?.activated>='+(first?1:2),20000);
    await page.wait('(()=>{const host=window.__HV_HOT_BOOT?.inspect(),live=window.HonVietMetaBridge?.active?.();return live?.sessionId&&host?.lastActivation?.sessionId===live.sessionId&&host.lastActivation.entryMs!==null})()',20000);
    await page.wait('document.getElementById("hvBattleFrame")?.contentWindow?.__HON_VIET__?.getState().actionCount>=1 && document.getElementById("hvBattleFrame")?.contentWindow?.__HON_VIET__?.getState().mode==="battle"',45000);
    return page.evaluate('(()=>{const frame=document.getElementById("hvBattleFrame"),child=frame.contentWindow,host=window.__HV_HOT_BOOT.inspect();return {url:frame.getAttribute("src"),hot:host,live:child.__HV_HOT_RUNTIME?.status(),mode:child.__HON_VIET__?.getState().mode,actions:child.__HON_VIET__?.getState().actionCount,loadingHidden:document.getElementById("hvBattleLoading").hidden,overlayClass:document.getElementById("hvBattleOverlay").className};})()');
   }
   report.first=await enter(true);
   assert.equal(report.first.url,warmUrl,'battle iframe must NEVER navigate on Xuất chiến');
   assert.equal(report.first.loadingHidden,true,'no per-battle loading veil');
   assert.equal(report.first.live.activated,1);
   assert.equal(report.first.mode,'battle');
   // Check timing after gameplay so a slow runner cannot hide functional regressions.
   report.first.roster=await roster();
   await snap(page,device,'first-battle');
   // Exercise a real result and its actual Next button, not abort/re-entry.
   await childClick('#embeddedSkipButton');
   await page.wait('document.getElementById("hvBattleFrame").contentWindow.__HON_VIET__.getState().mode==="result"',60000);
   report.first.winner=await page.evaluate('document.getElementById("hvBattleFrame").contentWindow.__HON_VIET__.getState().result');
   assert.equal(report.first.winner,'player');
   await snap(page,device,'first-victory');
   await childClick('#integratedResultV6 [data-result-action="next"]');
   await page.wait('document.getElementById("hvBattleFrame").contentWindow.__HV_HOT_RUNTIME.status().activated===2',30000);
   await page.wait('document.getElementById("hvBattleFrame").contentWindow.__HON_VIET__.getState().actionCount>=1',45000);
   report.second=await page.evaluate('({url:__HV_HOT_BOOT.inspect().frameUrl,live:document.getElementById("hvBattleFrame").contentWindow.__HV_HOT_RUNTIME.status(),hot:__HV_HOT_BOOT.inspect(),loadingHidden:document.getElementById("hvBattleLoading").hidden})');
   report.second.roster=await roster();
   assert.equal(report.second.url,warmUrl,'second battle reuses identical iframe URL');
   assert.equal(report.second.live.activated,2);
   assert.equal(report.second.loadingHidden,true);

   await snap(page,device,'second-battle');
   await childClick('#embeddedSkipButton');
   await page.wait('document.getElementById("hvBattleFrame").contentWindow.__HON_VIET__.getState().mode==="result"',60000);
   await snap(page,device,'second-result');
   await childClick('#integratedResultV6 [data-result-action="confirm"]');
   await page.wait('!window.HonVietMetaBridge.isActive()',20000);
   report.results=await page.evaluate('__hotResults.map(p=>({sessionId:p.sessionId,battleId:p.battleId,win:p.win,resultAction:p.resultAction}))');
   assert.equal(report.results.length,2,'both results publish exactly once');
   assert.notEqual(report.results[0].sessionId,report.results[1].sessionId);
   assert.notEqual(report.results[0].battleId,report.results[1].battleId);
   // The next normal preparation must remain usable after confirmation.
   report.third=await enter(false);report.third.roster=await roster();
   assert.equal(report.third.live.activated,3);
   assert.equal(report.third.hot.bootCount,1);
   await snap(page,device,'third-battle');
   report.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   report.failedAssets=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>e.params.response.url);
   assert.deepEqual(report.exceptions,[],'no JS exceptions');
   assert.deepEqual(report.failedAssets,[],'all requested game assets responded');
   assert.ok(report.first.hot.lastActivation.entryMs<1000,'first active scene visible within 1s');
   assert.ok(report.second.hot.lastActivation.entryMs<1000,'second activation must remain fast');
   report.ok=true;
  }catch(error){
   report.error=String(error?.stack||error);
   report.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   try{report.debug=await page.evaluate('({boot:window.__HV_HOT_BOOT?.inspect?.(),session:document.getElementById("hvBattleFrame")?.contentWindow?.__HV_HOT_RUNTIME?.status?.(),login:document.getElementById("hvLoginRoot")?.hidden,overlay:document.getElementById("hvBattleOverlay")?.className,settlement:window.HonVietSettlementController?.state?.(),active:window.HonVietMetaBridge?.active?.(),phase:typeof S!=="undefined"?S.phase:null})()')}catch(_){}
   await snap(page,device,'failure').catch(()=>{});
  }finally{await page.close();}
 }
}finally{
 await browser.close();
 result.ok=result.cases.every(x=>x.ok);
 console.log('HOT_GAME_REPORT:'+JSON.stringify(result));
 if(!result.ok)process.exitCode=1;
}


