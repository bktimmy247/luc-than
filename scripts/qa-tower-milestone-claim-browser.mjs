// Real built local guest Tower milestone chests, not synthetic reward results.
// Guest fixture unlocks chapter and pre-earns 25 Ấn. All four rewards use the actual UI.
import { mkdirSync,writeFileSync } from 'node:fs';
import { join,resolve } from 'node:path';
import sharp from 'sharp';
import { startBrowser,waitBootReady } from './qa-battle-readiness-browser.mjs';
const out=resolve('evidence/tower-milestone-claim');mkdirSync(out,{recursive:true});
const browser=await startBrowser();
const report={revision:process.env.GITHUB_SHA||'local',scope:'Real built guest UI, existing-save 25 earned Ấn fixture. Tap each actual milestone, failed primary save and unavailable owner, restart and replay. Chromium desktop/mobile, not physical iPhone.',runs:[]};
const hall='#hvTowerRoot.is-open:not([hidden])';
const status='#hvTowerMilestoneNotice';
const marks=[[3,500,0],[8,800,25],[15,1200,40],[25,1800,70]];
const expect=(ok,msg)=>{if(!ok)throw Error(msg)};
const snap=`(()=>{const root=document.querySelector('${hall}'),n=document.querySelector('${status}'),g=document.getElementById('toast'),saved=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
const row=p=>p?{gold:p.gold,gems:p.gems,stamina:p.stamina,sigils:p.tower.sigils,claimed:p.tower.claimedSigils,receipts:Object.fromEntries(Object.entries(p.receipts||{}).filter(([id])=>id.startsWith('tower.sigil:')).map(([id,r])=>[id,{status:r.status,result:r.result}]))}:null;
const notice=n?(()=>{const r=n.getBoundingClientRect(),title=n.querySelector('.hv-tower-milestone-title'),tr=title.getBoundingClientRect(),style=getComputedStyle(n),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
return {mark:n.dataset.mark,title:title.querySelector('strong').textContent,values:[...n.querySelectorAll('.hv-tower-milestone-item b')].map(x=>x.textContent),imgs:[...n.querySelectorAll('img')].map(x=>({src:x.getAttribute('src'),good:x.complete&&x.naturalWidth>0})),role:n.getAttribute('role'),pointer:style.pointerEvents,animation:style.animationName,hit:!!hit&&!n.contains(hit),box:{left:r.left,right:r.right,top:Math.min(r.top,tr.top),bottom:r.bottom,width:r.width,height:r.height},clipped:[...n.querySelectorAll('.hv-tower-milestone-item b, .hv-tower-milestone-title strong')].some(x=>x.scrollWidth>x.clientWidth+1||x.scrollHeight>x.clientHeight+1),count:document.querySelectorAll('${status}').length};})():null;
return {screen:ST.screen,state:row(P),saved:row(saved),notice,generic:g?.classList.contains('show')?g.textContent:null,modal:!!document.querySelector('#rewardVeil.show'),buttons:root?[...root.querySelectorAll('[data-tower-mark]')].map(b=>({mark:Number(b.dataset.towerMark),disabled:b.disabled,done:b.classList.contains('is-done'),hit:(()=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&b.contains(hit)})()})):[]}})()`;
const reset='qa-tower-milestone-reset.html';writeFileSync(resolve('dist/'+reset),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const stable=s=>JSON.stringify(s.state)===JSON.stringify(s.saved);
async function boot(page){
 await page.wait('!!document.getElementById("hvLoginContinue")',60000);
 if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){
  await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);
 }
 await waitBootReady(page);
}
async function openHall(page){
 const landmark='#hubScreen [data-art-go="tower"]';
 if(!await page.evaluate('!!document.querySelector('+JSON.stringify(hall)+')')){
  await page.wait('!!document.querySelector('+JSON.stringify(landmark)+')',40000);
  await page.evaluate('document.querySelector('+JSON.stringify(landmark)+').scrollIntoView({block:"center"})');await page.click(landmark);
 }
 await page.wait('!!document.querySelector('+JSON.stringify(hall)+')',40000);
}
async function tap(page,n){
 const selector=hall+' [data-tower-mark="'+n+'"]';
 await page.evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center"})');
 await page.click(selector);
}
function checkNotice(s,mark,g,gem,width,height,reduced){
 const n=s.notice;
 expect(n&&n.mark===String(mark)&&n.title==='Đã nhận mốc '+mark+' Ấn','success notice missing or wrong mark');
 expect(JSON.stringify(n.values)===JSON.stringify(['+'+g.toLocaleString('vi-VN')+' Vàng',...(gem?['+'+gem+' Ngọc']:[])]),'incorrect reward tile');
 expect(n.imgs.length===(gem?3:2)&&n.imgs.every(x=>x.good)&&n.imgs[0].src.endsWith('/chest-open.webp'),'missing/broken real art');
 expect(n.pointer==='none'&&n.hit&&n.count===1&&n.role==='status'&&!s.modal&&!s.generic,'notice blocks input or duplicates generic/modal: '+JSON.stringify({notice:n,generic:s.generic,modal:s.modal}));
 expect(n.box.left>=-1&&n.box.right<=width+1&&n.box.top>=-1&&n.box.bottom<=height+1&&n.box.width<=344.5&&!n.clipped,'notice clipped/offscreen');
 expect(s.buttons.every(x=>x.hit),'notice obscures a milestone');
 if(reduced)expect(n.animation==='none','reduced motion not honored');
}
try{
 for(const [name,width,height,reduced] of [['mobile',390,844,false],['narrow-reduced',320,740,true],['desktop',1280,800,false]]){
  const run={name,width,height,reduced,errors:[],claims:[],screenshots:[]};report.runs.push(run);
  const page=await browser.page(width,height,1);
  async function shot(suffix){const file=name+'-'+suffix+'.png';await page.screenshot(join(out,file));run.screenshots.push(file);return file;}
  try{
   if(reduced)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
   await page.send('Page.navigate',{url:browser.origin+'/'+reset});await page.wait('document.documentElement.dataset.reset==="1"');
   await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);
   await page.evaluate(`(()=>{P.clearedChapters=[0];P.gold=500;P.gems=800;P.stamina=120;P.staminaTickAt=Date.now();P.tower={floor:23,best:22,sigils:25,selectedTrial:null,mastery:{},claimedSigils:[],stuckFloor:0,stuckSince:0};if(!persist())throw Error('fixture persist failed');renderHub()})()`);
   await page.send('Page.reload',{ignoreCache:false});await boot(page);await openHall(page);
   // journeyTutorial schedules its independent first-visit hint 120ms after navigation.
   // Wait for that unrelated notice to arrive and finish before asserting our
   // isolated claim adds no second generic success toast (keep tutorial intact).
   await new Promise(resolve=>setTimeout(resolve,350));
   run.initialHint=await page.evaluate('document.getElementById("toast")?.classList.contains("show")?document.getElementById("toast").textContent:null');
   await page.wait('!document.getElementById("toast")?.classList.contains("show")',10000);
   run.before=await page.evaluate(snap);
   expect(stable(run.before)&&run.before.state.gold===500&&run.before.state.gems===800&&run.before.state.stamina===120&&run.before.state.sigils===25&&run.before.buttons.length===4&&run.before.buttons.every(b=>!b.disabled),'old save fixture invalid');
   await shot('before');
   if(name==='mobile'){
    // Inject one real primary write failure at this accepted receipt only.
    await page.evaluate(`(()=>{const old=Storage.prototype.setItem,key=SAVE_KEY;Storage.prototype.setItem=function(k,v){if(k===key&&!sessionStorage.getItem('qa-tower-milestone-fail')){let data;try{data=JSON.parse(v)}catch(_){}if(data?.receipts?.['tower.sigil:3']){sessionStorage.setItem('qa-tower-milestone-fail','1');throw new DOMException('QA one failed primary Tower milestone save','QuotaExceededError')}}return old.call(this,k,v)}})()`);
    await tap(page,3);await page.wait('sessionStorage.getItem("qa-tower-milestone-fail")==="1"');
    run.failure=await page.evaluate(snap);
    expect(stable(run.failure)&&JSON.stringify(run.failure.state)===JSON.stringify(run.before.state)&&!run.failure.notice&&!run.failure.modal&&!run.failure.buttons[0].disabled&&run.failure.generic?.includes('thử lại'),'failed primary save changed state or showed success');
    await shot('failed-write');
    await page.evaluate('window.__qaMilestoneRun=hvRunCommittedTransaction;hvRunCommittedTransaction=undefined');
    await tap(page,8);
    run.unavailable=await page.evaluate(snap);
    expect(stable(run.unavailable)&&JSON.stringify(run.unavailable.state)===JSON.stringify(run.before.state)&&!run.unavailable.notice&&!run.unavailable.modal&&!run.unavailable.buttons[1].disabled&&run.unavailable.generic?.includes('thử lại'),'unavailable transaction changed state or showed success');
    await page.evaluate('hvRunCommittedTransaction=window.__qaMilestoneRun;delete window.__qaMilestoneRun');
   }
   let gold=500,gems=800;
   for(const [mark,g,gem] of marks){
    await tap(page,mark);
    await page.wait('document.querySelector('+JSON.stringify(status)+')?.dataset.mark==="'+mark+'" && [...document.querySelectorAll("'+status+' img")].every(i=>i.complete&&i.naturalWidth>0)',2500);
    // Enter animation must finish before geometry/screenshot assertions.
    await page.wait('document.querySelector('+JSON.stringify(status)+')?.getAnimations().every(a=>a.playState==="finished")',1200);
    gold+=g;gems+=gem;
    const s=await page.evaluate(snap);
    run.lastSeen=s;
    checkNotice(s,mark,g,gem,width,height,reduced);
    expect(stable(s)&&s.state.gold===gold&&s.state.gems===gems&&s.state.stamina===120&&s.state.sigils===25&&s.state.claimed.length===run.claims.length+1&&s.state.claimed.includes(mark),'actual reward amount / save mismatch');
    expect(Object.keys(s.state.receipts).length===run.claims.length+1&&JSON.stringify(s.state.receipts['tower.sigil:'+mark])===JSON.stringify({status:'success',result:{ok:true,mark,goldGain:g,gemsGain:gem}}),'receipt not exactly once');
    expect(s.buttons.find(x=>x.mark===mark)?.disabled&&s.buttons.find(x=>x.mark===mark)?.done,'claimed chest still eligible');
    run.claims.push(s);const file=await shot('mark-'+mark);
    if(mark===8){const thumb=await sharp(join(out,file)).resize({width:500,height:630,fit:'inside'}).jpeg({quality:85}).toBuffer();console.log('TOWER_MILESTONE_IMAGE '+name+' '+thumb.toString('base64'));}
    await page.wait('!document.querySelector('+JSON.stringify(status)+')',10000);
   }
   await page.send('Page.reload',{ignoreCache:false});await boot(page);await openHall(page);
   run.reloaded=await page.evaluate(snap);
   expect(stable(run.reloaded)&&JSON.stringify(run.reloaded.state)===JSON.stringify(run.claims.at(-1).state)&&run.reloaded.buttons.every(b=>b.done&&b.disabled)&&!run.reloaded.notice,'reload lost or repeated reward');
   // Disabled chest click and stale callback replay; both must leave save unchanged.
   await page.evaluate('document.querySelector('+JSON.stringify(hall+' [data-tower-mark="8"]')+').click();towerClaimSigilMilestone(8)');
   run.replayed=await page.evaluate(snap);
   expect(stable(run.replayed)&&JSON.stringify(run.replayed.state)===JSON.stringify(run.reloaded.state)&&!run.replayed.notice&&!run.replayed.modal,'duplicate granted success/reward');
   await shot('reloaded');
   run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
   expect(!run.exceptions.length&&!run.assetErrors.length,'runtime/asset error');run.ok=true;
  }catch(error){run.errors.push(String(error.stack||error));run.ok=false;try{const file=await shot('failure');const thumb=await sharp(join(out,file)).resize({width:500,height:630,fit:'inside'}).jpeg({quality:85}).toBuffer();console.log('TOWER_MILESTONE_FAILURE_IMAGE '+name+' '+thumb.toString('base64'));}catch{}}
  finally{await page.close()}
 }
}finally{
 report.ok=report.runs.length===3&&report.runs.every(r=>r.ok);
 writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));console.log('TOWER_MILESTONE_REPORT '+JSON.stringify(report));await browser.close();
}
if(!report.ok)process.exitCode=1;
