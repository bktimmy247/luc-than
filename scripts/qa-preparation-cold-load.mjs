import assert from 'node:assert/strict';
import {startBrowser,waitBootReady,enterCampaignScene} from './qa-battle-readiness-browser.mjs';
const ids=['thay_mo','ky_van','linh_dong','tieu_phong','luc_anh','bach_dien'];
const browser=await startBrowser(),runs=[];
const prepare='#hvCampaignScene [data-scene-action="prepare"]';
try{for(const [width,height] of [[390,844],[1280,800]]){
 const page=await browser.page(width,height,1),run={width,height};runs.push(run);
 try{
  await page.send('Network.setCacheDisabled',{cacheDisabled:true});
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`
   window.__prepProbe={current:[],first:{},pages:{},firstCell:{},start:0,delayed:0};
   const prop=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
   Object.defineProperty(HTMLImageElement.prototype,'src',{...prop,set(value){
    const animation=/preparation-idle-v1.*page-|characters\\/(ky-van|tieu-phong)\\/campaign\\/idle-\\d|characters\\/bach-dien\\/idle-\\d+-[a-f0-9]+\\.webp$/.test(String(value));
    if(animation&&window.__prepProbe.start){__prepProbe.delayed++;const image=this;setTimeout(()=>prop.set.call(image,value),1800);}
    else prop.set.call(this,value);
   }});
   const clear=CanvasRenderingContext2D.prototype.clearRect,draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.closest('.cs-battlefield'))__prepProbe.current=[];return clear.apply(this,args);};
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
    const result=draw.call(this,image,...args);
    if(this.canvas.closest('.cs-battlefield')){
     const src=String(image.src||'').replaceAll('-','_');
     const id=${JSON.stringify(ids)}.find(id=>src.includes('/'+id+'/'));
     if(id){__prepProbe.current.push(id);__prepProbe.first[id]??=performance.now()-__prepProbe.start;
      const isSheet=src.includes('/page_')||/\\/campaign\\/idle_\\d+\\.webp$/.test(src)
        ||(id==='bach_dien'&&/\\/bach_dien\\/idle_\\d+_[a-f0-9]+\\.webp$/.test(src));
      if(isSheet){
        // Bạch Diện uses the full authored sheet, not the generated page
        // URL. Prove the painted source cell actually changes for every hero.
        const cell=src+'#'+args[0]+','+args[1];
        __prepProbe.firstCell[id]??=cell;
        if(__prepProbe.firstCell[id]!==cell)__prepProbe.pages[id]=true;
      }}
    }return result;
   };`});
  await page.send('Page.navigate',{url:browser.origin+'/'});
  await page.wait('!!document.getElementById("hvLoginContinue")');await page.click('#hvLoginContinue');
  await waitBootReady(page);
  // This fixture tests a veteran roster. Real fresh guests have only Bé An.
  await page.evaluate(`for(const id of activeRosterIds()) P.heroes[id].owned=true;
    P.squad=${JSON.stringify(ids)}.map((id,slot)=>({id,slot,row:slot<3?'front':'back'}));`);
  await enterCampaignScene(page);
  const stamina=await page.evaluate('P.stamina');
  await page.evaluate('window.__prepProbe.start=performance.now()');
  await page.click(prepare);
  await page.wait('new Set(__prepProbe.current).size===6',15000);
  assert.equal(await page.evaluate('P.stamina'),stamina,'opening formation is not a challenge');
  run.first=await page.evaluate('JSON.parse(JSON.stringify(__prepProbe))');
  assert.ok(Math.max(...Object.values(run.first.first))<8000,'all six bodies within 8 seconds under delayed animation');
  console.log('PREPARATION_IMAGE:'+width+':bodies:'+(await page.send('Page.captureScreenshot',{format:'jpeg',quality:70})).data);
  await page.wait('Object.keys(__prepProbe.pages).length===6',30000);
  run.animated=await page.evaluate('JSON.parse(JSON.stringify(__prepProbe))');assert.ok(run.animated.delayed>0);
  console.log('PREPARATION_IMAGE:'+width+':animated:'+(await page.send('Page.captureScreenshot',{format:'jpeg',quality:70})).data);
  // Filtering must preserve card/image nodes rather than recreating the roster.
  await page.evaluate(`window.__qaBenchImages=[...document.querySelectorAll('[data-prep-bench] img')]`);
  assert.ok(await page.evaluate('__qaBenchImages.length > 0 && __qaBenchImages.every(i=>i.loading==="lazy" && i.decoding==="async")'));
  await page.wait('__qaBenchImages.slice(0,5).every(i=>i.complete&&i.naturalWidth>0)');
  run.bench=await page.evaluate('({total:__qaBenchImages.length, requested:__qaBenchImages.filter(i=>i.hasAttribute("src")).length})');
  assert.ok(run.bench.requested<run.bench.total,'portraits deep in the list must not start loading');
  await page.evaluate('__qaBenchImages.at(-1).scrollIntoView({block:"center",behavior:"instant"})');
  await page.wait('__qaBenchImages.at(-1).complete&&__qaBenchImages.at(-1).naturalWidth>0');
  await page.evaluate('document.querySelector(".cs-prep-scroll").scrollTop=0');
  await page.click('.cs-prepare [data-scene-element]:not([data-scene-element="all"])');
  assert.ok(await page.evaluate('__qaBenchImages.some(i=>i.closest("button").hidden)'));
  await page.click('.cs-prepare [data-scene-element="all"]');
  assert.ok(await page.evaluate(`(()=>{
    const current=[...document.querySelectorAll('[data-prep-bench] img')];
    return current.length===__qaBenchImages.length && current.every((img,i)=>img===__qaBenchImages[i]&&!img.closest('button').hidden);
  })()`));
  // Leave through the actual back control, then reopen with the same six heroes.
  await page.click('.cs-prepare .cs-back');
  await page.wait('document.querySelector(".cs-prepare").hidden');
  await page.evaluate('__prepProbe.current=[]');
  await page.click(prepare);
  await page.wait('new Set(__prepProbe.current).size===6',15000);
  run.errors=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails);
  run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&e.params.response.url.includes('/assets/')).map(e=>e.params.response.url);
  assert.equal(run.errors.length,0);assert.equal(run.assetErrors.length,0);run.ok=true;
 }catch(e){
  run.ok=false;run.error=String(e.stack||e);
  try{run.probe=await page.evaluate('window.__prepProbe');}catch{}
  console.log('PREPARATION_IMAGE:'+width+':failure:'+(await page.send('Page.captureScreenshot',{format:'jpeg',quality:70})).data);}
 finally{await page.close();}
}}finally{await browser.close();}
console.log('PREPARATION_REPORT:'+JSON.stringify({revision:process.env.GITHUB_SHA,runs,physicalSafari:'NOT_RUN'}));
if(runs.some(r=>!r.ok))process.exitCode=1;
