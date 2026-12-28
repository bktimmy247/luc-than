// Real disposable local guest; layout and all existing native dock actions.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {startBrowser,waitBootReady,enterCampaignScene} from './qa-battle-readiness-browser.mjs';
const out=resolve('evidence/compact-battle-dock');mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-dock-reset.html'),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),runs=[];
const expect=(v,msg)=>{if(!v)throw Error(msg)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const bw="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
const hostSnap='(()=>({stamina:P.stamina,gold:P.gold,gems:P.gems,xp:P.hvPlayerProgress?.xp||0,mastery:P.mastery?.be_an?.xp||0,stages:{...P.campaignStages},screen:ST.screen,lease:sessionStorage.getItem("hvBattleHostLease"),event:sessionStorage.getItem("hvBattleHostEvent"),active:!!window.HonVietMetaBridge?.isActive?.(),exits:window.__QA_DOCK_MESSAGES||[]}))()';
const winSnap='(()=>{const w='+bw+',s=w.__HON_VIET__.getState();return {mode:s.mode,speed:s.speed,label:w.document.querySelector("#embeddedSpeedBadge").textContent,actionCount:s.actionCount,lease:sessionStorage.getItem("hvBattleHostLease"),event:sessionStorage.getItem("hvBattleHostEvent"),stamina:location.pathname.endsWith("/battle.html")?null:P.stamina,exits:window.__QA_DOCK_MESSAGES||[]}})()';
async function boot(page,reset=true){
 if(reset){await page.send('Page.navigate',{url:browser.origin+'/qa-dock-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});}
 await page.wait('!!document.getElementById("hvLoginContinue")',60000);
 if(!await page.evaluate('document.getElementById("hvLoginRoot").hidden')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);}
 await waitBootReady(page,120000);
}
async function fixture(page,kind='long'){
 const ally=kind==='win'?{hp:50000,atk:12000,def:5000,spd:400}:kind==='loss'?{hp:50,atk:1,def:1,spd:20}:{hp:50000,atk:1,def:5000,spd:20};
 const foe=kind==='win'?{hp:600,atk:1,def:1,spd:20}:kind==='loss'?{hp:50000,atk:50000,def:5000,spd:400}:{hp:50000,atk:1,def:5000,spd:20};
 const extra=kind==='loss'?'P.clearedChapters=[0];P.unlockedChapters=[0,1];P.campaignStages={0:chapterBattleSequence(0).length-1,1:0};hvEnsurePlayerProgress();P.hvPlayerProgress.xp=hvLevelXp(60);':'';
 return page.evaluate('(()=>{P.stamina=120;P.staminaTickAt=Date.now();P.flags={...(P.flags||{}),beAnOpening:false};'+extra+'const own=P.squad.filter(x=>P.heroes[x.id]?.owned);if(!own.length)throw Error("guest squad missing");for(const i of own)Object.assign(DATA.heroes[i.id].stats,'+JSON.stringify(ally)+');const id=chapterBattleSequence('+(kind==='loss'?1:0)+')[0],enc=DATA.encounters[id];if(!Array.isArray(enc))throw Error("fixture encounter missing");DATA.encounters[id]=enc.map(e=>({...e,stats:{...e.stats,...'+JSON.stringify(foe)+'}}));if(!persist())throw Error("fixture persist failed");window.__QA_DOCK_MESSAGES=[];window.addEventListener("message",e=>{if(e.data?.source==="hon-viet-battle"&&["battle-nav","battle-abort"].includes(e.data.type))__QA_DOCK_MESSAGES.push({type:e.data.type,payload:e.data.payload})});return{id,team:own.map(x=>x.id),foes:enc.length};})()');
}
async function enter(page,row,direct){
 await enterCampaignScene(page);await page.click('#hvCampaignScene [data-hv-afk-challenge]');
 await page.wait('!!sessionStorage.getItem("hvBattleHostLease")&&!!document.getElementById("hvBattleFrame")?.dataset.config',30000);
 row.accepted=await page.evaluate('(()=>({lease:JSON.parse(sessionStorage.getItem("hvBattleHostLease")),stamina:P.stamina}))()');
 expect(row.accepted.lease.mode==='campaign'&&row.accepted.stamina===114,'entry charge/lease mismatch');
 if(direct){await page.evaluate("(()=>{const f=document.getElementById('hvBattleFrame');window.name='hvBattleConfig:'+encodeURIComponent(f.dataset.config);location.assign(f.src);return true;})()");await page.wait("location.pathname.endsWith('/battle.html')",60000);}
 await page.wait('!!'+bw+'?.__HON_VIET__&&'+bw+'.__HON_VIET__.getState().mode==="battle"',120000);
 await page.wait('[...'+bw+'.document.querySelectorAll(".reference-battle-nav img")].length===5&&[...'+bw+'.document.querySelectorAll(".reference-battle-nav img")].every(i=>i.complete&&i.naturalWidth>0)',30000);
 // Readiness mode may precede the final intro/entry veil disappearing. Wait for
 // the actual rendered seven center hit targets, not only engine state.
 await page.wait('(()=>{const w='+bw+',d=w.document,els=[...d.querySelectorAll("#embeddedSpeedBadge,[data-ref-nav],#embeddedSkipButton")];return els.length===7&&els.every(e=>{const r=e.getBoundingClientRect();return e.contains(d.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))})})()',30000);
 row.transport=await page.evaluate('location.pathname.endsWith("/battle.html")?"direct":"iframe"');
 expect(row.transport===(direct?'direct':'iframe'),'wrong transport');
}
async function shot(page,name){
 await page.screenshot(join(out,name+'.png'));const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:82});console.log('HV_DOCK_SHOT:'+name+'.jpg:'+data);
}
async function style(page,enabled){
 await page.evaluate('(()=>{const w='+bw+',s=w.document.getElementById("hv-compact-battle-dock")?.sheet;if(!s)throw Error("actual built fragment missing");s.disabled='+(!enabled)+';return s.disabled})()');
 await sleep(120);
}
async function geometry(page){
 return page.evaluate('(()=>{const w='+bw+',d=w.document,els=[...d.querySelectorAll("#embeddedSpeedBadge,[data-ref-nav],#embeddedSkipButton")],rect=e=>{const b=e.getBoundingClientRect();return{l:b.left,t:b.top,r:b.right,b:b.bottom,w:b.width,h:b.height}},controls=els.map(e=>{const r=rect(e),mid=(r.t+r.b)/2,hit=x=>e.contains(d.elementFromPoint(x,mid)),span=e.querySelector("span"),img=e.querySelector("img");let label=null;if(span){const a=rect(span),range=d.createRange();range.selectNodeContents(span);const parts=[...range.getClientRects()].map(p=>({l:p.left,t:p.top,r:p.right,b:p.bottom})),cs=w.getComputedStyle(span);label={text:span.textContent,rect:a,parts,font:cs.fontSize,style:cs.fontStyle,clipped:span.scrollWidth>span.clientWidth+1||span.scrollHeight>span.clientHeight+1||parts.some(p=>p.l<a.l-1||p.r>a.r+1||p.t<a.t-1||p.b>a.b+1),img:img?.getAttribute("src"),loaded:!!img?.naturalWidth};}return{id:e.id||e.dataset.refNav,rect:r,hitCenter:hit((r.l+r.r)/2),hitLeft:hit(r.l+1.5),hitRight:hit(r.r-1.5),label,aria:e.getAttribute("aria-label"),tabIndex:e.tabIndex,contained:r.l>=0&&r.r<=w.innerWidth+0.5&&r.t>=0&&r.b<=w.innerHeight+0.5};}),overlap=(a,b)=>Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t));return{width:w.innerWidth,height:w.innerHeight,dock:rect(d.getElementById("referenceBattleDock")),display:w.getComputedStyle(d.getElementById("referenceBattleDock")).display,controls,overlaps:controls.flatMap((a,i)=>controls.slice(i+1).filter(b=>overlap(a.rect,b.rect)>0.5).map(b=>[a.id,b.id,overlap(a.rect,b.rect)]))};})()');
}
const ids=['embeddedSpeedBadge','hub','heroes','team','daily','campaign','embeddedSkipButton'];
const labels=['Thành Chính','Tướng','Trợ trận','Lịch Luyện','Chinh chiến'];
function checkGeom(g,compact){
 expect(g.controls.map(x=>x.id).join('|')===ids.join('|'),'wrong actual control order');
 expect(g.controls.every(x=>x.contained&&x.hitCenter),'actual controls outside/center hit failed');
 expect(g.overlaps.length===0,'dock overlaps '+JSON.stringify(g.overlaps));
 expect(g.controls.slice(1,6).every((x,i)=>x.label?.text===labels[i]&&x.label.loaded),'nav labels/art changed');
 if(compact){
  expect(g.display==='grid'&&g.controls.every(x=>x.rect.w>=43.99&&x.rect.h>=43.99&&x.hitLeft&&x.hitRight),'compact target below 44px or boundary hit failed '+JSON.stringify(g.controls));
  expect(g.controls.slice(1,6).every(x=>!x.label.clipped&&x.label.style==='normal'&&Number.parseFloat(x.label.font)>=9&&x.label.parts.length<=2),'compact label clipping/illegibility '+JSON.stringify(g.controls));
  expect(g.controls.every((x,i)=>!i||x.rect.l>=g.controls[i-1].rect.r-0.1),'not a single ordered row');
  const center=x=>(x.rect.t+x.rect.b)/2;
  expect(Math.max(...g.controls.map(center))-Math.min(...g.controls.map(center))<=1,'not one aligned row');
 }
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
async function navCase(w,h,direct,target,point,layout=false){
 const name=w+'x'+h+(direct?'-direct':'-iframe')+'-'+target+'-'+point,row={name,direct,target,point};runs.push(row);const page=await browser.page(w,h,1);
 try{
  if(direct)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await boot(page);await fixture(page);row.before=await page.evaluate(hostSnap);await enter(page,row,direct);
  if(layout){
   await style(page,false);row.baseline=await geometry(page);await shot(page,name+'-before');
   await style(page,true);row.layout=await geometry(page);checkGeom(row.layout,w<=350);await shot(page,name+'-after');
   if(w===320)expect(row.baseline.overlaps.length===2,'real old compact overlap not reproduced');
   if(w>350)expect(JSON.stringify(row.baseline)===JSON.stringify(row.layout),'above compact breakpoint changed geometry');
   await speedCycle(page,row,w<=350);
  }else{row.layout=await geometry(page);checkGeom(row.layout,w<=350);}
  row.navClick=await tap(page,target,point,w<=350);await hostReturned(page,row,target);
  expect(row.after.stamina===row.before.stamina-6&&unchanged(row.after,row.before),'nav charged twice, awarded or advanced');
  if(!direct)expect(row.after.exits.length===1&&row.after.exits[0].type==='battle-nav'&&row.after.exits[0].payload.target===target,'wrong or duplicate nav message');
  await reload(page,row);
 }catch(e){row.error=String(e.stack||e);try{await shot(page,name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
async function skipCase(w,h,direct,win){
 const name=w+'x'+h+(direct?'-direct':'-iframe')+'-skip-'+(win?'win':'loss'),row={name,direct,win};runs.push(row);const page=await browser.page(w,h,1);
 try{
  await boot(page);await fixture(page,win?'win':'loss');row.before=await page.evaluate(hostSnap);await enter(page,row,direct);
  expect(row.accepted.lease.chapterIdx===(win?0:1),'wrong native encounter');
  row.skipClick=await tap(page,'embeddedSkipButton',direct?'left':'center',true);
  await page.wait(bw+'?.__HON_VIET__?.getState().mode==="result"&&!!'+bw+'.document.querySelector("#integratedResultV6.show")',120000);
  row.actual=await page.evaluate('(()=>{const w='+bw+',s=w.__HON_VIET__.getState();return{winner:s.result,actions:s.actionCount,items:[...w.document.querySelectorAll("#integratedResultV6 [data-reward-id]")].map(e=>({id:e.dataset.rewardId,value:Number(e.querySelector("strong").textContent.replace(/[^0-9]/g,""))}))}})()');
  expect(row.actual.winner===(win?'player':'enemy')&&row.actual.actions>0,'skip did not compute genuine result');
  await page.wait('(()=>{const w='+bw+',a=w.document.querySelector("#integratedResultV6 .irv-actions");return Number(w.getComputedStyle(a).opacity)>.98})()',30000);
  await shot(page,name+'-result');await tap(page,'#integratedResultV6 [data-result-action="confirm"]');await hostReturned(page,row,'campaign');
  const sum=id=>row.actual.items.filter(x=>x.id===id).reduce((n,x)=>n+x.value,0);
  expect(row.after.stamina===row.before.stamina-6&&row.after.exits.length===0,'skip caused abort or extra charge');
  if(win)expect(row.after.gold-row.before.gold===sum('gold')&&row.after.gems-row.before.gems===sum('gems')&&row.after.xp-row.before.xp===sum('playerXp')&&row.after.mastery-row.before.mastery===sum('mastery')&&row.after.stages[0]===1,'win receipt mismatch');
  else expect(row.after.mastery===Math.min(100,row.before.mastery+2)&&unchanged({...row.after,mastery:row.before.mastery},row.before),'defeat did not retain native +2 Tinh Thông without other rewards/progression');
  await reload(page,row);
 }catch(e){row.error=String(e.stack||e);try{await shot(page,name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
try{
 for(const [i,target] of ['hub','heroes','team','daily','campaign'].entries())await navCase(320,740,false,target,'center',i===0);
 for(const [i,target] of ['hub','heroes','team','daily','campaign'].entries())await navCase(320,568,true,target,i%2?'right':'left',i===0);
 await navCase(350,740,false,'campaign','right',true);
 await navCase(390,844,false,'heroes','center',true);
 await navCase(1280,800,false,'daily','center',true);
 await skipCase(320,740,false,true);
 await skipCase(320,568,true,false);
}finally{writeFileSync(join(out,'report.json'),JSON.stringify({revision:process.env.GITHUB_SHA||'local',runs,physicalIphone:'NOT_RUN',baseline:'same live battle, only compact CSS stylesheet disabled'},null,2));await browser.close();}
console.log('HV_DOCK_REPORT:'+JSON.stringify(runs));if(runs.some(r=>r.error)||runs.length!==15)process.exitCode=1;
