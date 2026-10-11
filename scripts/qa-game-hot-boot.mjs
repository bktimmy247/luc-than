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
   async function enter(first){
    if(first)await page.click('#hubScreen [data-art-go="campaign"]');
    await page.wait('!!document.querySelector("[data-hv-afk-challenge]")',30000);
    await page.click('[data-hv-afk-challenge]');
    await page.wait('!document.querySelector(".cs-prepare").hidden',30000);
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
   assert.ok(report.first.hot.lastActivation.entryMs<1000,'first active scene visible within 1s');
   await snap(page,device,'first-battle');
   await page.evaluate('window.HonVietMetaBridge.abort("campaign")');
   await page.wait('!window.HonVietMetaBridge.isActive()',20000);
   report.second=await enter(false);
   assert.equal(report.second.url,warmUrl,'second battle reuses identical iframe URL');
   assert.equal(report.second.live.activated,2);
   assert.equal(report.second.loadingHidden,true);
   assert.ok(report.second.hot.lastActivation.entryMs<1000,'second activation must remain fast');
   await snap(page,device,'second-battle');
   report.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   report.failedAssets=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>e.params.response.url);
   assert.deepEqual(report.exceptions,[],'no JS exceptions');
   assert.deepEqual(report.failedAssets,[],'all requested game assets responded');
   report.ok=true;
  }catch(error){
   report.error=String(error?.stack||error);
   try{report.debug=await page.evaluate('({boot:window.__HV_HOT_BOOT?.inspect?.(),session:document.getElementById("hvBattleFrame")?.contentWindow?.__HV_HOT_RUNTIME?.status?.(),login:document.getElementById("hvLoginRoot")?.hidden,overlay:document.getElementById("hvBattleOverlay")?.className})()')}catch(_){}
   await snap(page,device,'failure').catch(()=>{});
  }finally{await page.close();}
 }
}finally{
 await browser.close();
 result.ok=result.cases.every(x=>x.ok);
 console.log('HOT_GAME_REPORT:'+JSON.stringify(result));
 if(!result.ok)process.exitCode=1;
}
