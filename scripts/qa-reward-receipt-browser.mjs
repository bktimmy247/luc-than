// Local disposable save fixture; real claim handlers and real game render, no remote account.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';
const out=resolve('evidence/reward-receipt');mkdirSync(out,{recursive:true});
const browser=await startBrowser();
const run={revision:process.env.GITHUB_SHA||'local',checks:[],scope:'Chromium local guest with persisted eligibility fixtures, no production saves'};
writeFileSync(resolve('dist/qa-receipt-reset.html'),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1"</script>');
async function boot(page){await page.wait('!!document.getElementById("hvLoginContinue")',60000);if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',60000);}await waitBootReady(page);}
const counts='({gold:P.gold,gems:P.gems,so:P.so,act:P.daily.actClaimed.slice(),week:P.weekly.claimed.slice(),sign:P.daily.signInDay})';
async function waitSettled(page,kind){
 await page.wait(`(()=>{const v=document.querySelector('#rewardVeil.show[data-reward-kind="${kind}"]');if(!v)return false;for(let e=v.querySelector('.rewardcard');e;e=e.parentElement){const s=getComputedStyle(e);if(Number(s.opacity)!==1||s.visibility==='hidden'||s.display==='none')return false;}return !v.getAnimations({subtree:true}).some(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime));})()`,30000);
 await page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
}
async function openReceipt(page,selector,title,name,delta){
 const before=await page.evaluate(counts);
 if(typeof selector==='function')await selector();
 else{
   await page.evaluate('document.querySelector('+JSON.stringify(selector)+')?.scrollIntoView({block:"center"})');
   await page.click(selector);
 }
 await page.wait('document.querySelector("#rewardVeil.show[data-reward-kind=receipt]")!==null',30000);
 await page.wait('[...document.querySelectorAll("#rewardItems img")].every(i=>i.complete&&i.naturalWidth>0)',20000);
 await waitSettled(page,'receipt');
 const view=await page.evaluate(`(()=>{const v=document.getElementById('rewardVeil'),r=v.querySelector('.rewardcard').getBoundingClientRect(),b=document.getElementById('rewardClose').getBoundingClientRect();return {title:v.querySelector('#rewardTitle').textContent,text:v.querySelector('#rewardItems').innerText,images:[...v.querySelectorAll('#rewardItems img')].map(i=>({src:i.getAttribute('src'),ok:i.complete&&i.naturalWidth>0})),bounded:r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1,btn:b.height>=44,focus:v.contains(document.activeElement),visual:{opacity:getComputedStyle(v).opacity,cardColor:getComputedStyle(v.querySelector('.rewardcard')).backgroundColor,cardImage:getComputedStyle(v.querySelector('.rewardcard')).backgroundImage,btnImage:getComputedStyle(document.getElementById('rewardClose')).backgroundImage,frame:getComputedStyle(v.querySelector('.rewardcard')).borderImageSource,plaque:getComputedStyle(v.querySelector('.rewardkicker')).backgroundImage,closeArt:getComputedStyle(v.querySelector('.receipt-close')).backgroundImage,titleFont:getComputedStyle(v.querySelector('.rewardtitle')).fontFamily,titleColor:getComputedStyle(v.querySelector('.rewardtitle')).color,backdrop:getComputedStyle(v).backgroundColor}}})()`);
 await page.wait('[...document.querySelectorAll("#rewardItems img")].every(i=>i.complete&&i.naturalWidth>0)',20000);
 assert.equal(view.visual.opacity,'1',name+' veil settled');
 assert.equal(view.visual.cardColor,'rgb(65, 22, 14)',name+' opaque lacquer base');
 assert.ok(view.visual.cardImage.includes('wood.webp'),name+' real wood texture');
 assert.ok(view.visual.btnImage.includes('btn-red.webp'),name+' carved red CTA');
 assert.ok(view.visual.frame.includes('panel-wood.webp')&&view.visual.plaque.includes('plaque.webp')&&view.visual.closeArt.includes('back.webp'),name+' game-native carved art');
 assert.ok(!view.visual.titleFont.includes('Georgia'),name+' upright shared game font');
 assert.equal(await page.evaluate(`Promise.all(['panel-wood.webp','wood.webp','plaque.webp','btn-red.webp','back.webp'].map(p=>new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i.naturalWidth>0);i.onerror=()=>resolve(false);i.src='assets/ui/kit/ghd/'+p;}))).then(a=>a.every(Boolean))`),true,name+' all game-native art loaded');
 assert.equal(view.visual.titleColor,'rgb(255, 230, 173)',name+' gold text contrast');
 assert.ok(view.title.includes(title),name+' title: '+JSON.stringify(view));assert.ok(view.bounded&&view.btn&&view.focus,name+' bounds/focus '+JSON.stringify(view));
 const after=await page.evaluate(counts);for(const [key,n] of Object.entries(delta))assert.equal(after[key]-before[key],n,name+' '+key);
 await page.screenshot(join(out,name+'.png'));
 // This is an acknowledgement, never another transaction.
 await page.click('#rewardClose');await page.wait('!document.getElementById("rewardVeil").classList.contains("show")');
 assert.deepEqual(await page.evaluate(counts),after);
 assert.equal(await page.evaluate('document.getElementById("rewardVeil").contains(document.activeElement)'),false);
 run.checks.push({name,before,after,view});
}
try{
for(const [w,h] of [[390,844],[320,740],[320,568],[1280,800]]){
 const page=await browser.page(w,h,1);
 await page.send('Page.navigate',{url:browser.origin+'/qa-receipt-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');
 await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);
 await page.evaluate(`(()=>{navTo('daily');P.daily.activityPoints=80;P.daily.actClaimed=[];P.weekly.points=100;P.weekly.claimed=[];P.daily.signInDay=6;P.daily.signInClaimedDay=P.daily.dayIndex-1;persist();renderDaily();return true})()`);
 const prefix=w+'x'+h;
 await openReceipt(page,'#hvDailyRoot [data-daily-act="80"]','80',prefix+'-soi-noi',{gems:50});
 assert.ok(await page.evaluate('P.daily.actClaimed.includes(80)'));
 await page.click('#hvDailyRoot [data-dream-tab="week"]');
 await openReceipt(page,'#hvDailyRoot [data-daily-weekm="100"]','100',prefix+'-danh-vong',{gems:90});
 await page.click('#hvDailyRoot [data-dream-tab="today"]');
 await openReceipt(page,'#hvDailyRoot [data-daily-sign]','7',prefix+'-diem-danh',{gems:30,so:1});
 const after=await page.evaluate(counts);
 await page.send('Page.reload',{});await boot(page);
 assert.deepEqual(await page.evaluate(counts),after,prefix+' persisted exactly once');
 await page.evaluate("navTo('daily')");await page.wait('!!document.querySelector("#hvDailyRoot [data-daily-act=\\\"80\\\"]")');
 assert.equal(await page.evaluate('document.querySelector("#hvDailyRoot [data-daily-act=\\\"80\\\"]").disabled'),true);
 // A persisted, already-ready quest follows the actual manual claim path.
 await page.evaluate(`(()=>{P.hvMainQuest={schema:'hon-viet-main-quest/v1',chapterIndex:0,stageIndex:2,progress:1,allComplete:false,campaignCycle:Math.max(1,Number(P.world?.cycle||1)),claimed:[],history:[]};persist();navTo('daily');return true})()`);
 const questSelector='#hv-main-quest-daily [data-hv-main-quest-cta]';
 const hasCta=await page.evaluate(`(()=>{const el=document.querySelector('${questSelector}');return !!el&&!!el.getClientRects().length&&el.textContent.includes('NHẬN THƯỞNG')})()`);
 assert.equal(await page.evaluate('window.__HV_MAIN_QUEST_RUNTIME_V1.current().ready'),true);
 // Hub quest was deliberately removed by hub-responsive-visibility-v1. The
 // modern Daily may not mount the legacy panel either. Prefer user's actual
 // reachable CTA, otherwise verify its same handler (not a physical UI click).
 const claimQuest=hasCta?questSelector:()=>page.evaluate('window.__HV_MAIN_QUEST_RUNTIME_V1.go()');
 run.checks.push({name:prefix+'-chinh-tuyen-entry',kind:hasCta?'visible daily CTA':'actual CTA handler; not physical click'});
 await openReceipt(page,claimQuest,'CHÍNH TUYẾN',prefix+'-chinh-tuyen',{gold:150,gems:5});
 assert.equal(await page.evaluate('P.hvMainQuest.claimed.includes("main:0:2")'),true);
 assert.ok(!await page.evaluate('document.getElementById("rewardDesc").textContent.includes("Đã vượt Vượt")'));
 const questAfter=await page.evaluate(counts);
 assert.equal(await page.evaluate('window.__HV_MAIN_QUEST_RUNTIME_V1.claimReady()'),false);
 assert.deepEqual(await page.evaluate(counts),questAfter);
 // Existing separate star-up presentation, using actual owned hero; no upgrade or reward mutation.
 const starBefore=await page.evaluate(counts);
 await page.evaluate(`(()=>{const id=P.squad.find(x=>P.heroes[x.id]?.owned)?.id;if(!id)throw Error('Missing owned hero');const h=P.heroes[id],previous=h.stars;try{if(heroStars(id)<2)h.stars=2;showHeroStarUpResult(id,heroStars(id)-1);}finally{if(previous===undefined)delete h.stars;else h.stars=previous;}return true})()`);
 await page.wait('!!document.querySelector("#rewardVeil.show[data-reward-kind=star-up] .star-up-result")',10000);
 await waitSettled(page,'star-up');
 assert.equal(await page.evaluate('document.getElementById("rewardClose").textContent'),'Tiếp tục');
 assert.equal(await page.evaluate('getComputedStyle(document.querySelector(".receipt-confirmation")).display'),'none');
 await page.screenshot(join(out,prefix+'-star-up-regression.png'));
 await page.click('#rewardClose');assert.deepEqual(await page.evaluate(counts),starBefore);
 await page.close();
 }
}finally{writeFileSync(join(out,'report.json'),JSON.stringify(run,null,2));await browser.close();}
