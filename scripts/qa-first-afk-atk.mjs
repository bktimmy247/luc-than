import {readFileSync,writeFileSync} from 'node:fs';
import {startBrowser} from './qa-battle-readiness-browser.mjs';
// QA-only observation in the normal build; no replacement squad, clock or renderer.
const file='dist/index.html',html=readFileSync(file,'utf8');
const anchor='function sceneTick(time) {';
if(html.split(anchor).length!==2)throw Error('scene tick observation anchor drift');
writeFileSync(file,html.replace(anchor,()=>`
window.__firstAfkSnapshot=()=>{
 const squad=savedSceneSquad(),farm=sampleCampaignFarm(sceneState.farmTime,squad,false,farmAttackSpecs,sceneState.world);
 return {active:sceneState.active,time:sceneState.farmTime,ready:sceneState.farmReady,cache:sceneResourceCache.inspect(),
 actors:farm?.actors.map(a=>({id:a.id,art:campaignActorArtId(a.id),attackTime:a.attackTime,
 castTime:campaignFarmActorPose(a,sceneState.width,sceneState.height,farm).castTime,
 start:a.engageAt,duration:a.duration,hasAttack:!!farmAttackSpecs[campaignActorArtId(a.id)]}))||[]};
};
`+anchor));
const browser=await startBrowser(),report={revision:process.env.GITHUB_SHA,runs:[]};
try{
 for(const slow of [false,true]){
  const page=await browser.page(390,844,1),run={slow};report.runs.push(run);
  try{
   await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.__firstAfkPaints=[];
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     const result=draw.call(this,image,...args),src=image?.src||'';
     if(src.includes('/campaign-atk-v1/')){
      const state=window.__firstAfkSnapshot?.();
      if(state?.time<12000)window.__firstAfkPaints.push({src,sx:args[0],sy:args[1],state});
     }
     return result;
    };
   `});
   await page.send('Network.setCacheDisabled',{cacheDisabled:true});
   if(slow)await page.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:375000,uploadThroughput:125000});
   await page.send('Page.navigate',{url:browser.origin+'/'});
   await page.wait('!!document.getElementById("hvLoginContinue")');await page.click('#hvLoginContinue');
   await page.wait('document.getElementById("hvLoginRoot").hidden');
   await page.click('#hubScreen [data-art-go="campaign"]');
   await page.wait('!!window.__firstAfkSnapshot&&__firstAfkSnapshot().active');
   run.initial=await page.evaluate('__firstAfkSnapshot()');
   // Wait on the actual presentation clock, bounded independently by wall time.
   const deadline=Date.now()+90000;
   let state;
   while(Date.now()<deadline){
    state=await page.evaluate('__firstAfkSnapshot()');
    if(state.time>=11500)break;
    await new Promise(r=>setTimeout(r,500));
   }
   run.final=state;
   const paints=await page.evaluate('__firstAfkPaints');
   run.actors=run.initial.actors.map(actor=>{
    const draws=paints.filter(p=>p.src.includes('/campaign-atk-v1/'+actor.art+'/')&&p.state.time>=actor.start&&p.state.time<actor.start+actor.duration);
    const frames=new Set(draws.map(p=>p.src+':'+p.sx+':'+p.sy));
    return {...actor,draws:draws.length,frames:frames.size,first:draws[0]?.state.time};
   });
   run.errors=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.text);
   run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>e.params.response.url);
   run.ok=state.time>=11500&&run.actors.length>0&&run.actors.every(a=>!a.hasAttack||a.frames>=3)&&!run.errors.length&&!run.assetErrors.length;
   const shot=await page.send('Page.captureScreenshot',{format:'jpeg',quality:60});
   console.log('FIRST_AFK_IMAGE:'+slow+':'+shot.data);
  }catch(e){run.ok=false;run.error=String(e.stack||e);}finally{await page.close();}
 }
}finally{await browser.close();writeFileSync(file,html);}
report.ok=report.runs.every(r=>r.ok);
console.log('FIRST_AFK_REPORT:'+JSON.stringify(report));
if(!report.ok)process.exitCode=1;
