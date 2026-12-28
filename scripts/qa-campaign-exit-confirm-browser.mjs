// Real disposable local guest: paid campaign exit, same lease, real result/skip.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {startBrowser,waitBootReady,enterCampaignScene} from './qa-battle-readiness-browser.mjs';
import {battleWindowExpr as bw,tapBattleControl,confirmCampaignExit} from './qa-campaign-exit-helpers.mjs';
const out=resolve('evidence/campaign-exit-confirm');mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-exit-reset.html'),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),runs=[];
const expect=(v,msg)=>{if(!v)throw Error(msg)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const hostSnap='(()=>({stamina:P.stamina,gold:P.gold,gems:P.gems,xp:P.hvPlayerProgress?.xp||0,mastery:P.mastery?.be_an?.xp||0,stages:{...P.campaignStages},screen:ST.screen,lease:sessionStorage.getItem("hvBattleHostLease"),event:sessionStorage.getItem("hvBattleHostEvent"),active:!!window.HonVietMetaBridge?.isActive?.(),exits:window.__QA_EXIT_MESSAGES||[]}))()';
const activeSnap=`(()=>{const w=${bw},s=w.__HON_VIET__.getState();return {mode:s.mode,actionCount:s.actionCount,speed:s.speed,lease:sessionStorage.getItem('hvBattleHostLease'),event:sessionStorage.getItem('hvBattleHostEvent'),stamina:location.pathname.endsWith('/battle.html')?null:P.stamina,exits:window.__QA_EXIT_MESSAGES||[],open:!!w.document.querySelector('#hvCampaignExitDialog[open]')}})()`;
async function boot(page,reset=true){
 if(reset){await page.send('Page.navigate',{url:browser.origin+'/qa-exit-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});}
 await page.wait('!!document.getElementById("hvLoginContinue")',60000);
 if(!await page.evaluate('document.getElementById("hvLoginRoot").hidden')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);}
 await waitBootReady(page,120000);
}
async function shot(page,name){
 await page.screenshot(join(out,name+'.png'));const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:82});console.log('HV_EXIT_SHOT:'+name+'.jpg:'+data);
}
async function key(page,key='Escape'){
 const code=key==='Escape'?27:9;
 await page.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key,code:key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});
 await page.send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});
}
async function fixture(page,kind='long',train=false){
 const ally=kind==='win'?{hp:50000,atk:12000,def:5000,spd:400}:kind==='loss'?{hp:50,atk:1,def:1,spd:20}:{hp:50000,atk:1,def:5000,spd:20};
 const foe=kind==='win'?{hp:600,atk:1,def:1,spd:20}:kind==='loss'?{hp:50000,atk:50000,def:5000,spd:400}:{hp:50000,atk:1,def:5000,spd:20};
 return page.evaluate(`(()=>{P.stamina=120;P.staminaTickAt=Date.now();P.flags={...(P.flags||{}),beAnOpening:false};${kind==='loss'?"P.clearedChapters=[0];P.unlockedChapters=[0,1];P.campaignStages={0:chapterBattleSequence(0).length-1,1:0};hvEnsurePlayerProgress();P.hvPlayerProgress.xp=hvLevelXp(60);":""}const own=P.squad.filter(x=>P.heroes[x.id]?.owned);if(!own.length)throw Error('guest squad missing');for(const item of own)Object.assign(DATA.heroes[item.id].stats,${JSON.stringify(ally)});const id=${train?'"luyen_tap"':kind==='loss'?'chapterBattleSequence(1)[0]':'chapterBattleSequence(0)[0]'},enc=DATA.encounters[id];if(!Array.isArray(enc))throw Error('fixture encounter missing');DATA.encounters[id]=enc.map(e=>({...e,stats:{...e.stats,...${JSON.stringify(foe)}}}));if(!persist())throw Error('fixture persist failed');window.__QA_EXIT_MESSAGES=[];window.addEventListener('message',e=>{if(e.data?.source==='hon-viet-battle'&&['battle-nav','battle-abort'].includes(e.data.type))__QA_EXIT_MESSAGES.push({type:e.data.type,payload:e.data.payload})});return{id,team:own.map(x=>x.id),foes:enc.length};})()`);
}
async function enter(page,row,direct=false,train=false){
 if(train){await page.click('#hubScreen .art-dock [data-art-go="daily"]');await page.wait('!!document.querySelector("#hvLichRoot.is-open:not([hidden])")');await page.click('#hvLichRoot [data-lich-spoke="train"]');await page.wait('!!document.querySelector("#hvTrainRoot.is-open:not([hidden])")');await page.click('#hvTrainRoot [data-train-fight]');}
 else{await enterCampaignScene(page);await page.click('#hvCampaignScene [data-hv-afk-challenge]');}
 await page.wait('!!sessionStorage.getItem("hvBattleHostLease")&&!!document.getElementById("hvBattleFrame")?.dataset.config',30000);
 row.accepted=await page.evaluate(`(()=>{const f=document.getElementById('hvBattleFrame'),lease=JSON.parse(sessionStorage.getItem('hvBattleHostLease')),c=JSON.parse(f.dataset.config);return {lease,stamina:P.stamina,cost:c.campaignEntryCost,referenceSimple:c.referenceSimple}})()`);
 expect(row.accepted.lease.mode===(train?'train':'campaign')&&row.accepted.stamina===(train?116:114),'entry charge/lease mismatch');
 if(!train)expect(row.accepted.cost===6&&row.accepted.referenceSimple===true,'paid campaign config has wrong cost/owner');
 if(direct){await page.evaluate("(()=>{const f=document.getElementById('hvBattleFrame');window.name='hvBattleConfig:'+encodeURIComponent(f.dataset.config);location.assign(f.src);return true;})()");await page.wait("location.pathname.endsWith('/battle.html')",60000);}
 await page.wait(`!!${bw}?.__HON_VIET__&&${bw}.__HON_VIET__.getState().mode==='battle'`,120000);
 row.transport=await page.evaluate('location.pathname.endsWith("/battle.html")?"direct":"iframe"');
}
async function inspectDialog(page){
 return page.evaluate(`(()=>{const w=${bw},d=w.document,p=d.querySelector('#hvCampaignExitDialog'),b=p.querySelector('.hv-exit-panel'),title=p.querySelector('h2'),img=p.querySelector('img'),rect=e=>{const x=e.getBoundingClientRect();return {l:x.left,t:x.top,r:x.right,b:x.bottom,w:x.width,h:x.height}},box=rect(b),tr=rect(title),buttons=[...p.querySelectorAll('button')].map(e=>({action:e.dataset.exitAction,rect:rect(e),bg:w.getComputedStyle(e).backgroundImage,text:e.textContent}));return {open:p.open,title:title.textContent,copy:p.querySelector('.hv-exit-copy').textContent,icon:img.getAttribute('src'),loaded:img.complete&&img.naturalWidth>0,frame:w.getComputedStyle(b).borderImageSource,wood:w.getComputedStyle(b).backgroundImage,focus:d.activeElement?.dataset.exitAction,box,titleRect:tr,within:box.l>=0&&box.r<=w.innerWidth+1&&tr.t>=0&&box.b<=w.innerHeight+1,buttons};})()`);
}
async function waitDialog(page){
 await page.wait(`!!${bw}?.document.querySelector('#hvCampaignExitDialog[open]')&&${bw}.document.querySelector('#hvCampaignExitDialog img')?.naturalWidth>0`,15000);
 const v=await inspectDialog(page);
 expect(v.open&&v.title==='Rời trận?'&&v.copy.includes('Đã dùng 6 Hoạt Lực')&&v.copy.includes('không nhận thưởng')&&v.icon==='assets/items/materials/hoat-luc.png'&&v.loaded&&v.frame.includes('panel-wood.webp')&&v.wood.includes('wood.webp')&&v.focus==='stay'&&v.within&&v.buttons.every(x=>x.rect.h>=44&&x.rect.w>=44)&&v.buttons.find(x=>x.action==='stay').bg.includes('btn-jade.webp')&&v.buttons.find(x=>x.action==='leave').bg.includes('btn-red.webp'),'modal layout/icon/focus mismatch '+JSON.stringify(v));return v;
}
async function stay(page,row,open,label,escape=false){
 const before=await page.evaluate(activeSnap);await open();
 const modal=await waitDialog(page);
 if(!row.dialog)row.dialog=modal;
 if(escape)await key(page);else await tapBattleControl(page,'#hvCampaignExitDialog [data-exit-action="stay"]',true);
 await page.wait(`!${bw}?.document.querySelector('#hvCampaignExitDialog[open]')`,10000);
 const after=await page.evaluate(activeSnap);
 expect(after.lease===before.lease&&after.event===before.event&&after.stamina===before.stamina&&after.exits.length===before.exits.length&&after.mode==='battle','Stay changed accepted lease, stamina, exit or combat '+label);
 (row.stays??=[]).push({label,before:{mode:before.mode,action:before.actionCount,speed:before.speed},after:{mode:after.mode,action:after.actionCount,speed:after.speed},modal});
}
async function hostReturned(page,row,target){
 await page.wait('!location.pathname.endsWith("/battle.html")&&typeof P!=="undefined"&&document.getElementById("hvLoginRoot")?.hidden===true',60000);
 await waitBootReady(page,120000);
 await page.wait(`!window.HonVietMetaBridge?.isActive?.()&&ST.screen===${JSON.stringify(target)}`,60000);
 row.after=await page.evaluate(hostSnap);
}
async function dock(page){
 return page.evaluate(`(()=>{const w=${bw},d=w.document,els=[...d.querySelectorAll('#embeddedSpeedBadge,[data-ref-nav],#embeddedSkipButton')],r=els.map(e=>{const b=e.getBoundingClientRect();return {id:e.id||e.dataset.refNav,l:b.left,r:b.right,t:b.top,b:b.bottom,w:b.width,h:b.height}}),overlap=(a,b)=>Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t));return{controls:r,overlaps:r.flatMap((a,i)=>r.slice(i+1).filter(b=>overlap(a,b)>1).map(b=>[a.id,b.id,overlap(a,b)]))};})()`);
}
async function abortCase(w,h,direct,reduced,target){
 const name=w+'x'+h+(direct?'-direct':'-iframe'),row={name,direct,reduced};runs.push(row);const page=await browser.page(w,h,1);
 try{
  if(reduced)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await boot(page);await fixture(page);row.before=await page.evaluate(hostSnap);await enter(page,row,direct);
  row.dock=await dock(page);await shot(page,name+'-battle');
  const dedicated=await page.evaluate(`(()=>{const w=${bw},d=w.document,active=d.body.classList.contains('hv-dedicated-campaign-hud'),nav=d.querySelector('#referenceBattleDock > .reference-battle-nav'),buttons=[...nav.querySelectorAll('[data-ref-nav]')];return {active,installed:!!d.getElementById('hv-dedicated-campaign-hud-css'),display:w.getComputedStyle(nav).display,buttons:buttons.map(e=>{e.focus();return{target:e.dataset.refNav,rects:e.getClientRects().length,focused:d.activeElement===e}})};})()`);
  row.dedicatedHud=dedicated;
  expect(!dedicated.installed||dedicated.active,'installed paid HUD did not activate');
  if(dedicated.active){
   expect(dedicated.display==='none'&&dedicated.buttons.length===5&&dedicated.buttons.every(e=>e.rects===0&&!e.focused),'dedicated HUD exposed a legacy navigation target');
   // First exercise the actual reachable Back before changing the disposable visual fixture.
   if(direct)await stay(page,row,()=>tapBattleControl(page,'#exitBattleButton',true),'direct-back');
   else await stay(page,row,()=>page.click('#hvHubBackChip'),'host-back');
   // Preserve regression coverage of all five old guard route owners. They are intentionally
   // absent in live paid combat; only this disposable guest copy exposes the legacy CSS.
   row.legacyRoutesFixture=await page.evaluate(`(()=>{const w=${bw},s=w.document.getElementById('hv-dedicated-campaign-hud-css')?.sheet;if(!s)throw Error('dedicated HUD stylesheet missing');s.disabled=true;return s.disabled;})()`);
   expect(row.legacyRoutesFixture,'could not expose legacy regression fixture');
   row.legacyDock=await dock(page);
   const legacyNav=row.legacyDock.controls.filter(e=>['hub','heroes','team','daily','campaign'].includes(e.id));
   expect(legacyNav.length===5&&legacyNav.every(e=>e.w>0&&e.h>0),'legacy regression fixture did not restore route controls');
  }else if(!direct)await stay(page,row,()=>page.click('#hvHubBackChip'),'host-back');
  for(const nav of ['hub','heroes','team','daily','campaign'])await stay(page,row,()=>tapBattleControl(page,'[data-ref-nav="'+nav+'"]'),'nav-'+nav);
  if(!direct){
   await page.evaluate('document.getElementById("hvHubBackChip").focus()');
   await stay(page,row,()=>key(page),'host-escape',true);
  }
  await page.evaluate(`(()=>{const w=${bw};w.document.getElementById('embeddedSpeedBadge').focus();})()`);
  await stay(page,row,()=>key(page),'engine-escape',true);
  const speed=await page.evaluate(activeSnap);await tapBattleControl(page,'#embeddedSpeedBadge',true);
  const speedy=await page.evaluate(activeSnap);expect(!speedy.open&&speedy.speed===(speed.speed%3)+1&&speedy.lease===speed.lease,'speed triggered exit or wrong cycle');
  await tapBattleControl(page,'[data-ref-nav="'+target+'"]');row.finalDialog=await waitDialog(page);
  if(dedicated.active){
   await page.evaluate(`(()=>{const w=${bw};w.document.getElementById('hv-dedicated-campaign-hud-css').sheet.disabled=false;})()`);
   await page.wait(`!!${bw}.document.querySelector('#hvCampaignExitDialog[open]')&&${bw}.getComputedStyle(${bw}.document.querySelector('#referenceBattleDock > .reference-battle-nav')).display==='none'`,10000);
  }
  await shot(page,name+'-popup');
  await confirmCampaignExit(page);await hostReturned(page,row,target);
  expect(row.after.stamina===row.before.stamina-6&&row.after.gold===row.before.gold&&row.after.gems===row.before.gems&&row.after.xp===row.before.xp&&row.after.mastery===row.before.mastery&&JSON.stringify(row.after.stages)===JSON.stringify(row.before.stages),'confirmed abort charged twice/rewarded/advanced');
  if(!direct)expect(row.after.exits.length===1&&row.after.exits[0].payload.target===target,'wrong or duplicate host exit message');
  await page.send('Page.reload',{ignoreCache:true});await boot(page,false);row.reloaded=await page.evaluate(hostSnap);
  expect(row.reloaded.stamina===row.after.stamina&&row.reloaded.gold===row.after.gold&&row.reloaded.gems===row.after.gems&&JSON.stringify(row.reloaded.stages)===JSON.stringify(row.after.stages),'exit did not persist once');
 }catch(e){row.error=String(e.stack||e);try{await shot(page,name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
async function outcomeCase(name,win,race){
 const row={name,win,race};runs.push(row);const page=await browser.page(390,844,1);
 try{
  await boot(page);await fixture(page,win?'win':'loss');row.before=await page.evaluate(hostSnap);await enter(page,row);
  if(!win)expect(row.accepted.lease.chapterIdx===1,'loss must exercise native chapter 2, not the starter protection battle');
  if(race){await page.click('#hvHubBackChip');row.dialog=await waitDialog(page);await shot(page,name+'-popup');}
  else{await tapBattleControl(page,'#embeddedSkipButton',true);expect(!(await page.evaluate(activeSnap)).open,'skip opened exit popup');}
  await page.wait(`${bw}?.__HON_VIET__?.getState().mode==='result'&&!!${bw}.document.querySelector('#integratedResultV6.show')&&!${bw}.document.querySelector('#hvCampaignExitDialog[open]')`,120000);
  row.actual=await page.evaluate(`(()=>{const w=${bw},s=w.__HON_VIET__.getState();return {winner:s.result,actions:s.actionCount,items:[...w.document.querySelectorAll('#integratedResultV6 [data-reward-id]')].map(e=>({id:e.dataset.rewardId,value:Number(e.querySelector('strong').textContent.replace(/[^0-9]/g,''))})),open:!!w.document.querySelector('#hvCampaignExitDialog[open]')}})()`);
  expect(row.actual.winner===(win?'player':'enemy')&&row.actual.actions>0&&!row.actual.open,'race/skip did not finish real result');
  await page.wait(`(()=>{const w=${bw},a=w.document.querySelector('#integratedResultV6 .irv-actions');return Number(w.getComputedStyle(a).opacity)>.98})()`,30000);
  await shot(page,name+'-result');await tapBattleControl(page,'#integratedResultV6 [data-result-action="confirm"]',true);await hostReturned(page,row,'campaign');
  const sum=id=>row.actual.items.filter(x=>x.id===id).reduce((n,x)=>n+x.value,0);
  expect(row.after.stamina===row.before.stamina-6&&row.after.exits.length===0,'outcome sent unintended abort');
  if(win)expect(row.after.gold-row.before.gold===sum('gold')&&row.after.gems-row.before.gems===sum('gems')&&row.after.xp-row.before.xp===sum('playerXp')&&row.after.mastery-row.before.mastery===sum('mastery')&&row.after.stages[0]===1,'win receipt mismatch');
  else expect(row.after.gold===row.before.gold&&row.after.gems===row.before.gems&&row.after.xp===row.before.xp&&JSON.stringify(row.after.stages)===JSON.stringify(row.before.stages),'defeat changed progression/rewards');
  await page.send('Page.reload',{ignoreCache:true});await boot(page,false);row.reloaded=await page.evaluate(hostSnap);
  expect(row.reloaded.gold===row.after.gold&&row.reloaded.gems===row.after.gems&&row.reloaded.xp===row.after.xp&&row.reloaded.mastery===row.after.mastery&&JSON.stringify(row.reloaded.stages)===JSON.stringify(row.after.stages),'result reawarded on reload');
 }catch(e){row.error=String(e.stack||e);try{await shot(page,name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
async function nonCampaign(){
 const row={name:'non-campaign-training'};runs.push(row);const page=await browser.page(390,844,1);
 try{
  await boot(page);await fixture(page,'long',true);row.before=await page.evaluate(hostSnap);await enter(page,row,false,true);
  expect(!(await page.evaluate(activeSnap)).open,'training opened campaign prompt');
  await page.click('#hvHubBackChip');await hostReturned(page,row,'hub');
  expect(row.after.stamina===116&&row.after.gold===row.before.gold&&!row.after.active,'noncampaign abort behavior changed');
 }catch(e){row.error=String(e.stack||e);try{await shot(page,row.name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
try{
 for(const args of [[390,844,false,false,'heroes'],[320,740,false,false,'campaign'],[320,568,true,true,'hub'],[1280,800,false,false,'daily']])await abortCase(...args);
 await outcomeCase('race-auto-finish-win',true,true);
 await outcomeCase('skip-real-defeat',false,false);
 await nonCampaign();
}finally{writeFileSync(join(out,'report.json'),JSON.stringify({revision:process.env.GITHUB_SHA||'local',runs,physicalIphone:'NOT_RUN'},null,2));await browser.close();}
console.log('HV_EXIT_REPORT:'+JSON.stringify(runs));if(runs.some(r=>r.error)||runs.length!==7)process.exitCode=1;
