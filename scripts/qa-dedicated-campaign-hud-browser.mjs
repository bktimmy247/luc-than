// Real disposable local guest; dedicated campaign HUD and native battle/actions.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {startBrowser,waitBootReady,enterCampaignScene} from './qa-battle-readiness-browser.mjs';
const compat=process.argv.includes('--compat');
// #712 is now merged. Both viewport suites must exercise the installed guard.
const guardInstalled=readFileSync(resolve('dist/battle.html'),'utf8').includes('HV_PAID_CAMPAIGN_EXIT_V1')&&readFileSync(resolve('dist/index.html'),'utf8').includes('HV_CAMPAIGN_EXIT_COST_V1');
if(!guardInstalled)throw Error('Approved paid campaign exit guard missing from built game');
const out=resolve(process.env.HV_HUD_OUT||'evidence/dedicated-campaign-hud');mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-hud-reset.html'),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),runs=[];
const expect=(v,msg)=>{if(!v)throw Error(msg)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const bw="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
const hostSnap='(()=>({stamina:P.stamina,gold:P.gold,gems:P.gems,xp:P.hvPlayerProgress?.xp||0,mastery:P.mastery?.be_an?.xp||0,stages:{...P.campaignStages},screen:ST.screen,lease:sessionStorage.getItem("hvBattleHostLease"),event:sessionStorage.getItem("hvBattleHostEvent"),active:!!window.HonVietMetaBridge?.isActive?.(),exits:window.__QA_HUD_MESSAGES||[]}))()';
const winSnap='(()=>{const w='+bw+',s=w.__HON_VIET__.getState();return {mode:s.mode,speed:s.speed,label:w.document.querySelector("#embeddedSpeedBadge").textContent,actionCount:s.actionCount,lease:sessionStorage.getItem("hvBattleHostLease"),event:sessionStorage.getItem("hvBattleHostEvent"),stamina:location.pathname.endsWith("/battle.html")?null:P.stamina,exits:window.__QA_HUD_MESSAGES||[]}})()';
async function boot(page,reset=true){
 if(reset){await page.send('Page.navigate',{url:browser.origin+'/qa-hud-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});}
 await page.wait('!!document.getElementById("hvLoginContinue")',60000);
 if(!await page.evaluate('document.getElementById("hvLoginRoot").hidden')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);}
 await waitBootReady(page,120000);
}
async function fixture(page,kind='long'){
 const ally=kind==='win'?{hp:50000,atk:12000,def:5000,spd:400}:kind==='loss'?{hp:50,atk:1,def:1,spd:20}:{hp:50000,atk:1,def:5000,spd:20};
 const foe=kind==='win'?{hp:600,atk:1,def:1,spd:20}:kind==='loss'?{hp:50000,atk:50000,def:5000,spd:400}:{hp:50000,atk:1,def:5000,spd:20};
 const extra=kind==='loss'?'P.clearedChapters=[0];P.unlockedChapters=[0,1];P.campaignStages={0:chapterBattleSequence(0).length-1,1:0};hvEnsurePlayerProgress();P.hvPlayerProgress.xp=hvLevelXp(60);':'';
 return page.evaluate('(()=>{P.stamina=120;P.staminaTickAt=Date.now();P.flags={...(P.flags||{}),beAnOpening:false};'+extra+'const own=P.squad.filter(x=>P.heroes[x.id]?.owned);if(!own.length)throw Error("guest squad missing");for(const i of own)Object.assign(DATA.heroes[i.id].stats,'+JSON.stringify(ally)+');const id=chapterBattleSequence('+(kind==='loss'?1:0)+')[0],enc=DATA.encounters[id];if(!Array.isArray(enc))throw Error("fixture encounter missing");DATA.encounters[id]=enc.map(e=>({...e,stats:{...e.stats,...'+JSON.stringify(foe)+'}}));if(!persist())throw Error("fixture persist failed");window.__QA_HUD_MESSAGES=[];window.addEventListener("message",e=>{if(e.data?.source==="hon-viet-battle"&&["battle-nav","battle-abort"].includes(e.data.type))__QA_HUD_MESSAGES.push({type:e.data.type,payload:e.data.payload})});return{id,team:own.map(x=>x.id),foes:enc.length};})()');
}
async function enter(page,row,direct,train=false){
 if(train){await page.click('#hubScreen .art-dock [data-art-go="daily"]');await page.wait('!!document.querySelector("#hvLichRoot.is-open:not([hidden])")');await page.click('#hvLichRoot [data-lich-spoke="train"]');await page.wait('!!document.querySelector("#hvTrainRoot.is-open:not([hidden])")');await page.click('#hvTrainRoot [data-train-fight]');}
 else{await enterCampaignScene(page);await page.click('#hvCampaignScene [data-hv-afk-challenge]');}
 await page.wait('!!sessionStorage.getItem("hvBattleHostLease")&&!!document.getElementById("hvBattleFrame")?.dataset.config&&document.getElementById("hvBattleFrame").src.includes("battle.html")',60000);
 row.accepted=await page.evaluate('(()=>({lease:JSON.parse(sessionStorage.getItem("hvBattleHostLease")),stamina:P.stamina}))()');
 expect(row.accepted.lease.mode===(train?'train':'campaign')&&row.accepted.stamina===(train?116:114),'entry charge/lease mismatch');
 if(direct){await page.evaluate("(()=>{const f=document.getElementById('hvBattleFrame');window.name='hvBattleConfig:'+encodeURIComponent(f.dataset.config);location.assign(f.src);return true;})()");await page.wait("location.pathname.endsWith('/battle.html')",60000);}
 await page.wait('!!'+bw+'?.__HON_VIET__&&'+bw+'.__HON_VIET__.getState().mode==="battle"',120000);
 await page.wait('[...'+bw+'.document.querySelectorAll(".reference-battle-nav img")].length===5&&[...'+bw+'.document.querySelectorAll(".reference-battle-nav img")].every(i=>i.complete&&i.naturalWidth>0)',30000);
 // Readiness mode may precede the final intro/entry veil disappearing. Wait for
 // the actual rendered battle-only control center hit targets, not only engine state.
 await page.wait('(()=>{const w='+bw+',d=w.document,els=[...d.querySelectorAll("#embeddedSpeedBadge,#embeddedSkipButton")];return els.length===2&&els.every(e=>{const r=e.getBoundingClientRect();return e.contains(d.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))})})()',30000);
 row.transport=await page.evaluate('location.pathname.endsWith("/battle.html")?"direct":"iframe"');
 expect(row.transport===(direct?'direct':'iframe'),'wrong transport');
}
async function shot(page,name){
 await page.screenshot(join(out,name+'.png'));const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:82});console.log('HV_HUD_SHOT:'+name+'.jpg:'+data);
}

async function style(page,enabled,direct){
 await page.evaluate('(()=>{const w='+bw+',d=w.document,s=d.getElementById("hv-dedicated-campaign-hud-css")?.sheet;if(!s)throw Error("actual stylesheet missing");s.disabled='+(!enabled)+';if('+direct+'){const back=d.getElementById("exitBattleButton");if('+enabled+'){back.hidden=false;d.body.append(back);}else{back.hidden=true;d.querySelector(".quick-controls").append(back);}}return s.disabled;})()');
 await sleep(120);
}
async function hud(page,tryFocus=false){
 return page.evaluate('(()=>{const w='+bw+',d=w.document,nav=d.querySelector("#referenceBattleDock > .reference-battle-nav"),rect=e=>{const b=e.getBoundingClientRect();return{l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}},visible=e=>!!e&&e.getClientRects().length>0&&w.getComputedStyle(e).visibility==="visible",navButtons=[...nav.querySelectorAll("button")],controls=[d.getElementById("embeddedSpeedBadge"),d.getElementById("embeddedSkipButton")].map(e=>{const r=rect(e);return{id:e.id,rect:r,hit:e.contains(d.elementFromPoint((r.l+r.r)/2,(r.t+r.b)/2))}}),direct=w===window,bd=direct?d:document,back=bd.getElementById(direct?"exitBattleButton":"hvHubBackChip"),br=back?rect(back):null;let focusable=null;if('+tryFocus+'){focusable=navButtons.some(e=>{e.focus();return d.activeElement===e});}return{classOn:d.body.classList.contains("hv-dedicated-campaign-hud"),result:d.body.classList.contains("result-active"),navDisplay:w.getComputedStyle(nav).display,navBtns:navButtons.map(e=>({id:e.dataset.refNav,rects:e.getClientRects().length,rect:rect(e),img:e.querySelector("img")?.getAttribute("src")})),focusable,controls,back:{direct,id:back?.id,visible:visible(back),rect:br,bg:back?bd.defaultView.getComputedStyle(back).backgroundImage:null,hit:!!(back&&br&&back.contains(bd.elementFromPoint((br.l+br.r)/2,(br.t+br.b)/2))),aria:back?.getAttribute("aria-label"),count:bd.querySelectorAll(direct?"#exitBattleButton":"#hvHubBackChip").length},round:{text:d.getElementById("roundLabel").textContent,rect:rect(d.getElementById("roundLabel"))},field:rect(d.querySelector(".game-viewport"))};})()');
}
function checkActive(before,after){
 const ids=['hub','heroes','team','daily','campaign'];
 expect(before.navBtns.every(x=>x.rects>0)&&before.navDisplay!=='none','real baseline dock was not visible');
 expect(after.classOn&&!after.result&&after.navDisplay==='none'&&after.navBtns.length===5&&after.navBtns.every((x,i)=>x.id===ids[i]&&x.rects===0&&x.rect.w===0&&x.rect.h===0)&&after.focusable===false,'active paid nav still visible/focusable');
 expect(after.controls.every(x=>x.hit&&x.rect.w>=44&&x.rect.h>=44),'native speed/skip hit target missing');
 expect(JSON.stringify(before.controls.map(x=>x.rect))===JSON.stringify(after.controls.map(x=>x.rect))&&JSON.stringify(before.round.rect)===JSON.stringify(after.round.rect)&&JSON.stringify(before.field)===JSON.stringify(after.field),'round, field or speed/skip geometry changed');
 expect(/^HIỆP [0-9]{2}\/15$/.test(after.round.text),'round-only title changed');
 expect(after.back.visible&&after.back.hit&&after.back.count===1&&after.back.rect.w===44&&after.back.rect.h===44&&after.back.bg.includes('assets/ui/kit/ghd/back.webp'),'native Back missing or duplicate '+JSON.stringify(after.back));
 if(after.back.direct)expect(after.back.id==='exitBattleButton'&&after.back.aria==='Quay lại'&&!before.back.visible,'direct Back is not original moved owner');
}
async function tapBack(page,direct){
 if(direct)return tap(page,'#exitBattleButton','center',true);
 await page.wait('(()=>{const e=document.getElementById("hvHubBackChip"),r=e?.getBoundingClientRect();return r?.width>=44&&r.height>=44&&e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));})()',30000);
 return page.click('#hvHubBackChip');
}
async function waitPrompt(page){
 await page.wait('!!'+bw+'.document.querySelector("#hvCampaignExitDialog[open]")',30000);
 const v=await page.evaluate('(()=>{const w='+bw+',d=w.document,e=d.querySelector("#hvCampaignExitDialog"),b=[...e.querySelectorAll("button")].map(x=>({w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height}));return{title:e.querySelector("h2").textContent,copy:e.querySelector(".hv-exit-copy").textContent,focus:d.activeElement?.dataset.exitAction,b}})()');
 expect(v.title==='Rời trận?'&&v.copy.includes('6 Hoạt Lực')&&v.focus==='stay'&&v.b.every(x=>x.w>=44&&x.h>=44),'approved confirmation missing');
 return v;
}
async function returnedUi(page,row,target){
 await hostReturned(page,row,target);
 row.returnUi=await page.evaluate('(()=>{const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility==="visible";return{screen:ST.screen,overlay:document.getElementById("hvBattleOverlay")?.classList.contains("is-open"),hubDock:vis(document.querySelector("#hubScreen .art-dock")),campaign:vis(document.getElementById("hvCampaignScene"))&&!document.getElementById("hvCampaignScene").hidden,map:vis(document.getElementById("hvCampMap"))&&!document.getElementById("hvCampMap").hidden};})()');
 expect(!row.returnUi.overlay&&(target==='hub'?row.returnUi.hubDock:row.returnUi.campaign||row.returnUi.map),'native main navigation did not return '+JSON.stringify(row.returnUi));
}
async function tap(page,id,point='center',minTouch=false){
 const selector=id.startsWith('#')?id:id==='embeddedSpeedBadge'||id==='embeddedSkipButton'?'#'+id:'[data-ref-nav="'+id+'"]';
 const expr='(()=>{const w='+bw+',d=w?.document,e=d?.querySelector('+JSON.stringify(selector)+');if(!e)return null;const r=e.getBoundingClientRect(),x='+JSON.stringify(point)+'==="left"?r.left+1.5:'+JSON.stringify(point)+'==="right"?r.right-1.5:(r.left+r.right)/2,y=(r.top+r.bottom)/2,f=w===window?null:document.getElementById("hvBattleFrame"),fr=f?.getBoundingClientRect();return{hit:e.contains(d.elementFromPoint(x,y)),disabled:!!e.disabled,x:x+(fr?.x||0),y:y+(fr?.y||0),localX:x,localY:y,w:r.width,h:r.height};})()';
 await page.wait('(()=>{const p='+expr+';return p?.hit&&!p.disabled&&p.w>0&&p.h>0&&(!'+minTouch+'||p.w>=43.99&&p.h>=43.99)})()',30000);
 const p=await page.evaluate(expr);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
 let held=null;
 try{
  if(minTouch){await sleep(180);held=await page.evaluate('(()=>{const w='+bw+',d=w.document,e=d.querySelector('+JSON.stringify(selector)+'),r=e.getBoundingClientRect();return{w:r.width,h:r.height,hit:e.contains(d.elementFromPoint('+p.localX+','+p.localY+'))}})()');}
 }finally{await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});}
 if(minTouch)expect(held?.hit&&held.w>=43.99&&held.h>=43.99,'active press shrank or lost real pointer hit '+JSON.stringify({id,point,held}));
 return {id,point,x:p.x,y:p.y,w:p.w,h:p.h,held};
}
async function speedCycle(page,row,compact){
 const before=await page.evaluate(winSnap);expect(before.speed===1&&before.label==='×1','wrong initial speed');
 row.speed=[];
 for(const [speed,point] of [[2,'center'],[3,compact?'right':'center'],[1,compact?'left':'center']]){
  const click=await tap(page,'embeddedSpeedBadge',point,compact);
  await page.wait('('+winSnap+').speed==='+speed,5000);await sleep(220);
  const after=await page.evaluate(winSnap);
  expect(after.mode==='battle'&&after.label==='×'+speed&&after.lease===before.lease&&after.event===before.event&&after.stamina===before.stamina&&after.exits.length===before.exits.length,'speed changed route/charge or double fired');
  row.speed.push({click,speed,label:after.label});
 }
}
async function hostReturned(page,row,target){
 await page.wait('!location.pathname.endsWith("/battle.html")&&typeof P!=="undefined"&&document.getElementById("hvLoginRoot")?.hidden===true',60000);
 await waitBootReady(page,120000);
 await page.wait('!window.HonVietMetaBridge?.isActive?.()&&ST.screen==='+JSON.stringify(target),60000);
 row.after=await page.evaluate(hostSnap);
}
function unchanged(a,b){
 return a.gold===b.gold&&a.gems===b.gems&&a.xp===b.xp&&a.mastery===b.mastery&&JSON.stringify(a.stages)===JSON.stringify(b.stages);
}
async function reload(page,row){
 await page.send('Page.reload',{ignoreCache:true});await boot(page,false);row.reloaded=await page.evaluate(hostSnap);
 expect(row.reloaded.stamina===row.after.stamina&&unchanged(row.reloaded,row.after),'result/exit did not persist once');
}
async function backCase(w,h,direct){
 const name=w+'x'+h+(direct?'-direct':'-iframe')+(compat?'-compat':'')+'-back',row={name,direct};runs.push(row);const page=await browser.page(w,h,1);
 try{
  if(direct)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await boot(page);await fixture(page);row.before=await page.evaluate(hostSnap);await enter(page,row,direct);
  await style(page,false,direct);row.baseline=await hud(page);await shot(page,name+'-before');
  await style(page,true,direct);row.layout=await hud(page,true);checkActive(row.baseline,row.layout);await shot(page,name+'-after');
  await speedCycle(page,row,true);
  const accepted=await page.evaluate(winSnap);await tapBack(page,direct);
  if(guardInstalled){
   row.prompt=await waitPrompt(page);await shot(page,name+'-prompt');
   await tap(page,'#hvCampaignExitDialog [data-exit-action="stay"]');
   await page.wait('!'+bw+'.document.querySelector("#hvCampaignExitDialog[open]")',10000);
   const afterStay=await page.evaluate(winSnap);expect(afterStay.mode==='battle'&&afterStay.lease===accepted.lease&&afterStay.event===accepted.event&&afterStay.stamina===accepted.stamina&&afterStay.exits.length===accepted.exits.length,'Stay did not preserve same accepted lease');
   await tapBack(page,direct);await waitPrompt(page);await tap(page,'#hvCampaignExitDialog [data-exit-action="leave"]');
  }
  const target=direct?'campaign':'hub';
  await returnedUi(page,row,target);
  expect(row.after.stamina===row.before.stamina-6&&unchanged(row.after,row.before),'Back charged twice, awarded or advanced');
  if(!direct)expect(row.after.exits.length===1&&row.after.exits[0].payload.target==='hub','wrong/duplicate approved host exit');
  await reload(page,row);
 }catch(e){row.error=String(e.stack||e);try{await shot(page,name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
async function outcomeCase(w,h,direct,win,race=false){
 const name=w+'x'+h+(direct?'-direct':'-iframe')+(compat?'-compat':'')+'-'+(race?'race': 'skip')+'-'+(win?'win':'loss'),row={name,direct,win,race};runs.push(row);const page=await browser.page(w,h,1);
 try{
  await boot(page);await fixture(page,win?'win':'loss');row.before=await page.evaluate(hostSnap);await enter(page,row,direct);
  expect(row.accepted.lease.chapterIdx===(win?0:1),'wrong native encounter');
  if(race){await tapBack(page,direct);row.prompt=await waitPrompt(page);await shot(page,name+'-prompt');}
  else row.skipClick=await tap(page,'embeddedSkipButton',direct?'left':'center',true);
  await page.wait(bw+'?.__HON_VIET__?.getState().mode==="result"&&!!'+bw+'.document.querySelector("#integratedResultV6.show")&&!'+bw+'.document.querySelector("#hvCampaignExitDialog[open]")',120000);
  row.resultHud=await hud(page);expect(row.resultHud.result&&row.resultHud.navDisplay!=='none'&&(!direct||!row.resultHud.back.visible),'native result nav/Back presentation not restored');
  row.actual=await page.evaluate('(()=>{const w='+bw+',s=w.__HON_VIET__.getState();return{winner:s.result,actions:s.actionCount,items:[...w.document.querySelectorAll("#integratedResultV6 [data-reward-id]")].map(e=>({id:e.dataset.rewardId,value:Number(e.querySelector("strong").textContent.replace(/[^0-9]/g,""))}))}})()');
  expect(row.actual.winner===(win?'player':'enemy')&&row.actual.actions>0,'native genuine result mismatch');
  await page.wait('(()=>{const w='+bw+',a=w.document.querySelector("#integratedResultV6 .irv-actions");return Number(w.getComputedStyle(a).opacity)>.98})()',30000);
  await shot(page,name+'-result');await tap(page,'#integratedResultV6 [data-result-action="confirm"]');await returnedUi(page,row,'campaign');
  const sum=id=>row.actual.items.filter(x=>x.id===id).reduce((n,x)=>n+x.value,0);
  expect(row.after.stamina===row.before.stamina-6&&row.after.exits.length===0,'result caused abort or extra charge');
  if(win)expect(row.after.gold-row.before.gold===sum('gold')&&row.after.gems-row.before.gems===sum('gems')&&row.after.xp-row.before.xp===sum('playerXp')&&row.after.mastery-row.before.mastery===sum('mastery')&&row.after.stages[0]===1,'win receipt mismatch');
  else expect(row.after.mastery===Math.min(100,row.before.mastery+2)&&unchanged({...row.after,mastery:row.before.mastery},row.before),'defeat must retain native +2 Tinh Thông and no other rewards/progression');
  await reload(page,row);
 }catch(e){row.error=String(e.stack||e);try{await shot(page,name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
async function training(){
 const row={name:'noncampaign-training'+(compat?'-compat':'')};runs.push(row);const page=await browser.page(390,844,1);
 try{
  await boot(page);await fixture(page);row.before=await page.evaluate(hostSnap);await enter(page,row,false,true);
  row.layout=await hud(page);expect(!row.layout.classOn&&row.layout.navDisplay!=='none'&&row.layout.navBtns.every(x=>x.rects>0),'training menu changed');
  await shot(page,row.name);await tapBack(page,false);await returnedUi(page,row,'hub');
  expect(row.after.stamina===116&&unchanged(row.after,row.before),'training back changed');
 }catch(e){row.error=String(e.stack||e);try{await shot(page,row.name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
try{
 if(compat){
  for(const a of [[320,740,false],[320,568,true],[390,844,false],[1280,800,true]])await backCase(...a);
  await outcomeCase(390,844,false,true,true);await outcomeCase(320,568,true,false);await training();
 }else{
  for(const [w,h] of [[320,568],[320,740],[390,844],[1280,800]])for(const direct of [false,true])await backCase(w,h,direct);
  await outcomeCase(320,740,false,true);await outcomeCase(320,568,true,false);await training();
 }
}finally{writeFileSync(join(out,'report.json'),JSON.stringify({revision:process.env.GITHUB_SHA||'local',compat,guardInstalled,runs,physicalIphone:'NOT_RUN',baseline:'same live battle, compact HUD presentation disabled and original direct exit hidden'},null,2));await browser.close();}
console.log('HV_HUD_REPORT:'+JSON.stringify(runs));if(runs.some(r=>r.error)||runs.length!==(compat?7:11))process.exitCode=1;
