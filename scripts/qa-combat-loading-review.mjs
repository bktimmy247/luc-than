import assert from 'node:assert/strict';
import {startBrowser} from './qa-battle-readiness-browser.mjs';

const browser=await startBrowser(),report={revision:process.env.GITHUB_SHA||'local',scope:'real host -> loading -> battle, desktop/mobile Chromium',runs:[]};
try{
 for(const [device,width,height] of [['mobile-390',390,844],['desktop-1280',1280,800]]){
  const page=await browser.page(width,height,1),run={device,events:[],ok:false};
  report.runs.push(run);
  try{
   await page.send('Page.navigate',{url:browser.origin+'/'});
   await page.wait('!!document.getElementById("hvLoginContinue")',60000);
   await page.click('#hvLoginContinue');
   await page.wait('document.getElementById("hvLoginRoot").hidden',30000);
   await page.click('#hubScreen [data-art-go="campaign"]');
   await page.wait('!!document.querySelector("[data-hv-afk-challenge]")',30000);
   await page.click('[data-hv-afk-challenge]');
   await page.wait('!document.querySelector(".cs-prepare").hidden',30000);
   const start=Date.now();
   await page.click('[data-scene-action="launch"]');
   await page.wait('!!window.__HV_COMBAT_LOADING?.inspection().current',20000);
   run.initial=await page.evaluate('({progress:document.getElementById("hvClPercent")?.textContent,phase:document.getElementById("hvClPhase")?.textContent,visible:!document.getElementById("hvBattleLoading")?.hidden,hasRetry:!!document.getElementById("hvClRetry")})');
   assert.ok(run.initial.visible&&run.initial.hasRetry,'loading UI should be visible and interactive');
   console.log('COMBAT_LOADING_IMAGE:'+device+':loading:'+(await page.send('Page.captureScreenshot',{format:'jpeg',quality:58})).data);
   await page.wait('window.__HV_COMBAT_LOADING?.inspection().current?.outcome==="entered"',120000);
   const battle='document.getElementById("hvBattleFrame")?.contentWindow?.__HON_VIET__';
   await page.wait(battle+'?.getState().actionCount>=1',60000);
   const snapshot=await page.evaluate('(()=>{const s=window.__HV_COMBAT_LOADING.inspection().current,w=document.getElementById("hvBattleFrame")?.contentWindow;return {session:s,mode:w?.__HON_VIET__?.getState().mode,actions:w?.__HON_VIET__?.getState().actionCount,units:w?.__HON_VIET__?.getUnits().length,loadingHidden:document.getElementById("hvBattleLoading").hidden,hasFrame:Boolean(w?.__HV_COMBAT_LOAD_GATE?.ready)};})()');
   run.metrics={outcome:snapshot.session.outcome,entry_ms:snapshot.session.entry_ms,
    events:snapshot.session.events.map(e=>e.event_name),mode:snapshot.mode,actions:snapshot.actions,units:snapshot.units,
    loadingHidden:snapshot.loadingHidden,hasFrame:snapshot.hasFrame};
   const names=run.metrics.events;
   assert.equal(run.metrics.outcome,'entered');
   assert.equal(run.metrics.loadingHidden,true);
   assert.equal(run.metrics.hasFrame,true);
   assert.ok(names.includes('combat_load.entry_ready'),'child first-frame readiness required');
   assert.ok(names.includes('combat_load.entered'),'host must record admission');
   assert.ok(names.indexOf('combat_load.entry_ready')<names.indexOf('combat_load.entered'),'admission order');
   assert.ok(run.metrics.actions>=1,'live battle must perform actual action');
   assert.ok(run.metrics.units>0,'actual roster must exist');
   run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>e.params.response.url);
   assert.equal(run.exceptions.length,0,'no runtime exceptions');
   assert.equal(run.assetErrors.length,0,'no HTTP asset errors');
   console.log('COMBAT_LOADING_IMAGE:'+device+':entered:'+(await page.send('Page.captureScreenshot',{format:'jpeg',quality:58})).data);
   run.ms=Date.now()-start;run.ok=true;
  }catch(error){
   run.error=String(error.stack||error);
   run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   try{run.failure=await page.evaluate('({hasHost:!!window.__HV_COMBAT_LOADING,session:window.__HV_COMBAT_LOADING?.inspection().current,frame:document.getElementById("hvBattleFrame")?.contentWindow?.__HV_COMBAT_LOAD_GATE?.ready})()');}catch(_){}
   try{console.log('COMBAT_LOADING_IMAGE:'+device+':failure:'+(await page.send('Page.captureScreenshot',{format:'jpeg',quality:58})).data);}catch(_){}
  }finally{await page.close();}
 }
}finally{
 await browser.close();
 const summary={revision:report.revision,ok:report.runs.every(r=>r.ok),runs:report.runs.map(({device,ok,error,ms,initial,metrics,exceptions,assetErrors,failure})=>({device,ok,error,ms,initial,metrics,exceptions,assetErrors,failure}))};
 console.log('COMBAT_LOADING_REPORT:'+JSON.stringify(summary));
 if(!summary.ok)process.exitCode=1;
}
