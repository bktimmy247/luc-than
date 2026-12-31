// Native, normal game build: Tướng → owned card → Chi tiết and all four real tabs.
// Baseline uses the base commit CSS; candidate uses only the scoped lacquer shell.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {startBrowser,waitBootReady} from './qa-battle-readiness-browser.mjs';
const phase=process.env.QA_ATTRIBUTE_PHASE||'after';
assert.ok(['before','after'].includes(phase));
const after=phase==='after',out=resolve('evidence/hero-detail-ghd',phase);
mkdirSync(out,{recursive:true});
const report={revision:process.env.GITHUB_SHA||'local',phase,scope:'Native actual Tướng → Chi tiết. Guest fixture only; Chromium, not physical iPhone',runs:[]};
const sheet='#hvHeroDetailRoot .vc-detail-sheet[open][data-sheet-view="attributes"]';
const workspace=sheet+' .hv-detail-workspace';
const tabs=['attributes','breakthrough','bonds','mastery'];
const snapshot='JSON.stringify({heroes:P.heroes,shards:P.shards,gold:P.gold,gems:P.gems,essence:P.essence,tinh:P.tinh,hoat:P.hoat,inventory:P.inventory,gear:P.gear,squad:P.squad})';
writeFileSync(resolve('dist/qa-hero-detail-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1"</script>');
const browser=await startBrowser();
const expr=(selector,body)=>'(()=>{const e=document.querySelector('+JSON.stringify(selector)+');'+body+'})()';
async function tap(page,sel,min=false){
 await page.wait(expr(sel,'return e?.getBoundingClientRect().width>0'),30000);
 await page.evaluate(expr(sel,'e.scrollIntoView({block:"nearest",inline:"nearest"})'));
 await page.wait(expr(sel,'const r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));'),30000);
 const r=await page.evaluate(expr(sel,'const r=e.getBoundingClientRect();return {w:r.width,h:r.height,inside:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}'));
 if(min)assert.ok(r.w>=44&&r.h>=44&&r.inside,sel+JSON.stringify(r));
 await page.click(sel);
}
async function boot(p){
 await p.wait('!!document.getElementById("hvLoginContinue")',60000);
 if(!await p.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){
  await p.click('#hvLoginContinue');await p.wait('document.getElementById("hvLoginRoot").hidden',60000);
 }
 await waitBootReady(p);
}
async function openHero(p,id){
 await p.evaluate('P.heroes['+JSON.stringify(id)+'].owned=true;P.staminaTickAt=Date.now()');
 const hubButton='#hubScreen [data-art-go="heroes"]';
 // Normal menu when available, with the existing router only as a read-only navigation fallback.
 if(await p.evaluate(expr(hubButton,'return !!e&&e.getBoundingClientRect().width>0')))await tap(p,hubButton);
 else await p.evaluate('navTo("heroes")');
 const card='#hvHeroRosterV4.is-open [data-hero-id="'+id+'"]';
 await tap(p,card);await p.wait('ST.screen==="heroDetail"&&ST._heroDetailId==='+JSON.stringify(id)+'&&!!document.querySelector("#hvHeroDetailRoot.is-open")',20000);
}
async function openDetails(p){
 const trigger='#hvHeroDetailRoot .vc-feature[aria-controls="vc-detail-content"][aria-haspopup="dialog"]';
 assert.equal(await p.evaluate(expr(trigger,'return e.textContent.trim()')),'Chi tiết');
 await tap(p,trigger);await p.wait('!!document.querySelector('+JSON.stringify(sheet)+')');
}
function inspect(tab){
 return '(()=>{const dialog=document.querySelector('+JSON.stringify(sheet)+'),q=s=>dialog.querySelector(s),visible=e=>!!(e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).display!=="none"),box=e=>{const x=e.getBoundingClientRect();return {w:x.width,h:x.height,left:x.left,right:x.right,top:x.top,bottom:x.bottom,inside:x.left>=-1&&x.right<=innerWidth+1&&x.top>=-1&&x.bottom<=innerHeight+1,hit:e.contains(document.elementFromPoint(x.x+x.width/2,x.y+x.height/2))}},style=e=>getComputedStyle(e),scroll=q(".hv-detail-workspace"),title=q("h2"),close=q(".vc-sheet-close"),profile=q(".vc-profile-summary"),nav=q(".hv-detail-tablist"),panel=q("#hero-panel-'+tab+'"),row=[...panel.querySelectorAll(".vc-attribute-row")].filter(visible),portrait=profile.querySelector("img"),tabs=[...nav.querySelectorAll("button")].filter(visible);return {bounds:box(dialog),background:style(dialog).backgroundImage,backgroundColor:style(dialog).backgroundColor,title:title.textContent,titleArt:style(title).backgroundImage,titleBounds:box(title),closeArt:style(close).backgroundImage,backIcon:style(close,"::before")?.content,closeBounds:box(close),closeAria:close.getAttribute("aria-label"),focus:dialog.contains(document.activeElement),profileText:profile.innerText,profileColor:style(profile.querySelector("h3")).color,profileBounds:box(profile),portrait:portrait.getAttribute("src"),portraitOK:portrait.complete&&portrait.naturalWidth>0,tabNav:box(nav),tabStyle:style(nav).position,tabs:tabs.map(b=>({key:b.dataset.detailTab,text:b.textContent,selected:b.getAttribute("aria-selected"),art:style(b).backgroundImage,overflow:b.scrollWidth>b.clientWidth+1,...box(b)})),visiblePanels:[...dialog.querySelectorAll(".hv-detail-panel")].filter(visible).map(p=>p.id),panelText:panel.innerText,panelBounds:box(panel),rows:row.map(r=>({label:r.querySelector("span")?.textContent,value:r.querySelector("b")?.textContent,width:box(r).w,overflow:r.scrollWidth>r.clientWidth+1})),scroll:{...box(scroll),scrollWidth:scroll.scrollWidth,clientWidth:scroll.clientWidth,scrollHeight:scroll.scrollHeight,clientHeight:scroll.clientHeight},actions:[...panel.querySelectorAll("button")].filter(visible).map(b=>({text:b.textContent.trim(),disabled:b.disabled,aria:b.getAttribute("aria-label"),overflow:b.scrollWidth>b.clientWidth+1,...box(b)})),skillSummary:dialog.querySelectorAll(".vc-skill-summary").length};})()';
}
function check(v,tab,stats){
 assert.equal(v.title,'Chi tiết');assert.equal(v.closeAria,'Quay lại');assert.ok(v.portraitOK&&v.focus);
 assert.deepEqual(v.visiblePanels,['hero-panel-'+tab]);assert.equal(v.skillSummary,0);
 assert.deepEqual(v.tabs.map(x=>x.key),tabs);assert.equal(v.tabs.filter(x=>x.selected==='true').length,1);
 assert.equal(v.tabs.find(x=>x.selected==='true').key,tab);
 assert.ok(v.panelText.trim(),'active panel has real content');
 if(tab==='attributes')assert.deepEqual(v.rows.map(r=>[r.label,r.value]),stats);
 if(after){
  assert.ok(v.bounds.inside&&v.titleBounds.inside&&v.closeBounds.inside&&v.closeBounds.hit&&v.closeBounds.w>=44&&v.closeBounds.h>=44&&v.focus,JSON.stringify(v));
  assert.ok(v.background.includes('wood.webp')&&v.backgroundColor==='rgb(69, 19, 13)'&&v.titleArt.includes('plaque.webp')&&v.closeArt.includes('back.webp'),JSON.stringify(v));
  assert.equal(v.profileColor,'rgb(255, 227, 167)');
  assert.ok(v.closeBounds.right<=v.titleBounds.left+1&&v.titleBounds.bottom<=v.scroll.top+1&&v.profileBounds.bottom<=v.tabNav.top+1&&v.tabNav.bottom<=v.panelBounds.top+1,JSON.stringify(v));
  assert.ok(v.scroll.scrollWidth<=v.scroll.clientWidth+1&&v.scroll.h>100&&v.tabStyle==='sticky'&&v.tabNav.inside,JSON.stringify(v.scroll));
  assert.ok(v.tabs.every(b=>b.inside&&b.hit&&b.w>=44&&b.h>=44&&!b.overflow&&b.art.includes(b.selected==='true'?'btn-jade.webp':'tab-wood.webp')),JSON.stringify(v.tabs));
  assert.ok(v.rows.every(r=>!r.overflow)&&v.actions.every(b=>b.w>=44&&b.h>=44&&!b.overflow),JSON.stringify(v.actions));
 }
}
function comparable(v){
 const norm=s=>s.replace(/\s+/g,' ').trim();
 return {title:v.title,closeAria:v.closeAria,profileText:norm(v.profileText),portrait:v.portrait,
   tabs:v.tabs.map(({key,text,selected})=>({key,text,selected})),visiblePanels:v.visiblePanels,panelText:norm(v.panelText),
   rows:v.rows.map(({label,value})=>({label,value})),actions:v.actions.map(({text,disabled,aria})=>({text,disabled,aria}))};
}
try{
 for(const [w,h,hero,reduced] of [[390,844,'lang_nguyet',false],[320,740,'be_an',false],[320,568,'lang_nguyet',true],[1280,800,'kinh_ho_yeu',false]]){
 const page=await browser.page(w,h,1),run={viewport:[w,h],hero,reduced,checks:[],pass:false};report.runs.push(run);
 try{
  if(reduced)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await page.send('Page.navigate',{url:browser.origin+'/qa-hero-detail-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');
  await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);await openHero(page,hero);
  const before=await page.evaluate(snapshot),prefix=w+'x'+h+'-'+hero;
  const expected=await page.evaluate('(()=>{const s=heroStats('+JSON.stringify(hero)+');return [["hp","HP"],["atk","Công"],["def","Thủ"],["spd","Tốc độ"],["crit","Bạo kích"],["evasion","Né tránh"]].map(([k,label])=>{const n=Number(s[k])||0;return [label,(["hp","atk","def"].includes(k)?Number(globalThis.hvShownStat?.(n)??n):n).toLocaleString("vi-VN")+(["crit","evasion"].includes(k)?"%":"")]})})()');
  await openDetails(page);
  for(const tab of tabs){
   if(tab!=='attributes')await tap(page,sheet+' #hero-tab-'+tab,after);
   await page.wait(expr(sheet+' #hero-tab-'+tab,'return e.getAttribute("aria-selected")==="true"'));
   await page.evaluate(expr(workspace,'e.scrollTop=0'));
   await page.wait(expr(sheet+' .vc-profile-portrait','return e.complete&&e.naturalWidth>0'),30000);
   await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   const v=await page.evaluate(inspect(tab));check(v,tab,expected);run.checks.push(v);
   await page.screenshot(join(out,prefix+'-'+tab+'.png'));
   if(v.scroll.scrollHeight>v.scroll.clientHeight+2){
    await page.evaluate(expr(workspace,'e.scrollTop=e.scrollHeight'));
    assert.ok(await page.evaluate(expr(workspace,'return e.scrollTop>0&&e.scrollTop+e.clientHeight>=e.scrollHeight-2')),'real detail scroll reaches end');
    if(after)assert.ok(await page.evaluate(expr(sheet+' .hv-detail-tablist','const r=e.getBoundingClientRect(),w=e.closest(".hv-detail-workspace").getBoundingClientRect();return r.top>=w.top-1&&r.bottom<=w.bottom+1')),'sticky tabs stay in visible scroll region');
    await page.screenshot(join(out,prefix+'-'+tab+'-scrolled.png'));
   }
   await page.evaluate(expr(workspace,'e.scrollTop=0'));
  }
  // Real keyboard tab handler and close/backdrop.
  await tap(page,sheet+' #hero-tab-mastery',after);
  await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Home',code:'Home',windowsVirtualKeyCode:36,nativeVirtualKeyCode:36});
  await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Home',code:'Home',windowsVirtualKeyCode:36,nativeVirtualKeyCode:36});
  await page.wait(expr(sheet+' #hero-tab-attributes','return e.getAttribute("aria-selected")==="true"'));
  await tap(page,sheet+' .vc-sheet-close',after);await page.wait('!document.querySelector('+JSON.stringify(sheet)+')');
  assert.equal(await page.evaluate(snapshot),before,'inspection does not change save');
  await openDetails(page);
  await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:2,y:2,button:'left',clickCount:1});
  await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:2,y:2,button:'left',clickCount:1});
  await page.wait('!document.querySelector('+JSON.stringify(sheet)+')');
  assert.equal(await page.evaluate(snapshot),before,'backdrop does not change save');
  // #774 is not the same view; verify its actual retained style and original skill summary.
  await tap(page,'#hvHeroDetailRoot .hstage .hv-scene-skill[data-skill-slot="ultimate"]',true);
  const skills='#hvHeroDetailRoot .vc-detail-sheet[open][data-sheet-view="skills"]';
  await page.wait('!!document.querySelector('+JSON.stringify(skills)+')');
  assert.equal(await page.evaluate(expr(skills,'return getComputedStyle(e).backgroundColor')),'rgb(65, 22, 14)');
  assert.equal(await page.evaluate(expr(skills,'return e.querySelectorAll(".vc-skill-summary").length')),1);
  await tap(page,skills+' .vc-skill-understood',true);
  await page.wait('!document.querySelector('+JSON.stringify(skills)+')');
  assert.equal(await page.evaluate(snapshot),before);
  run.runtimeErrors=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params?.exceptionDetails?.exception?.description||e.params?.exceptionDetails?.text);
  run.httpErrors=[...new Set(page.events.filter(e=>e.method==='Network.responseReceived'&&e.params?.response?.status>=400).map(e=>e.params.response.url.replace(browser.origin,'')))];
  if(after)assert.equal(run.runtimeErrors.length,0,JSON.stringify(run.runtimeErrors));
  run.pass=true;
 }catch(err){run.error=String(err);console.error(w,h,err?.stack||String(err));await page.screenshot(join(out,w+'x'+h+'-failure.png')).catch(()=>{});}finally{await page.close();}
 }
}finally{writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();}
if(report.runs.some(r=>!r.pass))process.exitCode=1;
if(!after&&report.runs.every(r=>r.pass)){
 const candidate=JSON.parse(readFileSync(resolve('evidence/hero-detail-ghd/after/report.json'),'utf8'));
 assert.equal(candidate.runs.length,report.runs.length);
 for(const [i,run] of report.runs.entries()){
  const newer=candidate.runs[i];assert.equal(newer.pass,true);assert.deepEqual(newer.viewport,run.viewport);assert.equal(newer.hero,run.hero);
  assert.deepEqual(newer.checks.map(comparable),run.checks.map(comparable),'same real panel contents, profile and commands in both builds');
  assert.deepEqual(newer.httpErrors.filter(url=>!run.httpErrors.includes(url)),[],'no added failed HTTP assets');
 }
 writeFileSync(resolve('evidence/hero-detail-ghd/parity.json'),JSON.stringify({pass:true,matched:report.runs.length*tabs.length,revision:report.revision},null,2));
}
