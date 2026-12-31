// Actual Tướng -> owned card -> skill button clicks on a disposable guest.
// Never changes game logic or production saves; images are native Chromium captures.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {startBrowser,waitBootReady} from './qa-battle-readiness-browser.mjs';
const out=resolve('evidence/skill-popup-ghd');mkdirSync(out,{recursive:true});
const report={revision:process.env.GITHUB_SHA||'local',scope:'Actual roster -> hero detail -> skill popup; isolated guest; Chromium not physical iPhone',runs:[]};
const browser=await startBrowser();const sheet='#hvHeroDetailRoot .vc-detail-sheet[open][data-sheet-view="skills"]';
writeFileSync(resolve('dist/qa-skill-popup-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1"</script>');
const snapshot='JSON.stringify({heroes:P.heroes,shards:P.shards,gold:P.gold,gems:P.gems,essence:P.essence,tinh:P.tinh,hoat:P.hoat,inventory:P.inventory,gear:P.gear,squad:P.squad})';
async function tap(page,sel,min=false){
 const s=JSON.stringify(sel);await page.wait(`(()=>{const e=document.querySelector(${s});return e?.getBoundingClientRect().width>0})()`,30000);
 await page.evaluate(`document.querySelector(${s}).scrollIntoView({block:'nearest',inline:'nearest'})`);
 await page.wait(`(()=>{const e=document.querySelector(${s}),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})()`,30000);
 const r=await page.evaluate(`(()=>{const e=document.querySelector(${s}),r=e.getBoundingClientRect();return {w:r.width,h:r.height,inside:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}})()`);
 if(min)assert.ok(r.w>=44&&r.h>=44&&r.inside,sel+JSON.stringify(r));
 await page.click(sel);
}
async function boot(p){await p.wait('!!document.getElementById("hvLoginContinue")',60000);if(!await p.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){await p.click('#hvLoginContinue');await p.wait('document.getElementById("hvLoginRoot").hidden',60000)}await waitBootReady(p);}
async function openHero(p,id){
 await p.evaluate(`P.heroes[${JSON.stringify(id)}].owned=true;P.staminaTickAt=Date.now();navTo('heroes')`);
 const card='#hvHeroRosterV4.is-open [data-hero-id="'+id+'"]';
 await tap(p,card);await p.wait(`ST.screen==='heroDetail'&&ST._heroDetailId===${JSON.stringify(id)}&&!!document.querySelector('#hvHeroDetailRoot.is-open')`,20000);
}
const inspect=`(()=>{const dialog=document.querySelector(${JSON.stringify(sheet)}),qs=s=>dialog.querySelector(s),r=e=>{const o=e.getBoundingClientRect();return {w:o.width,h:o.height,top:o.top,bottom:o.bottom,left:o.left,right:o.right,inside:o.left>=-1&&o.right<=innerWidth+1&&o.top>=-1&&o.bottom<=innerHeight+1,hit:e.contains(document.elementFromPoint(o.x+o.width/2,o.y+o.height/2))}},c=getComputedStyle(dialog),title=qs('h2'),panel=qs('.hv-detail-workspace'),box=qs('.skillbox:not([hidden])'),cta=qs('.vc-skill-understood'),nav=qs('.vc-popup-skills'),body=box.querySelector('.sd'),meta=box.querySelector('.skill-meta'),source=box.querySelector('.sn').textContent.trim(),cost=source.match(/·\\s*(\\d+)\\s*MP\\s*$/)?.[1]||null;return {rect:r(dialog),title:title.textContent,source,slot:box.dataset.skillSlot,description:body.textContent,meta:meta?.textContent||null,cost,displayCost:box.querySelector('.vc-skill-summary strong')?.textContent||null,kind:box.querySelector('.vc-skill-summary span')?.textContent,summaryCount:dialog.querySelectorAll('.vc-skill-summary').length,visibleSkills:dialog.querySelectorAll('.skillbox:not([hidden])').length,background:c.backgroundImage,color:c.backgroundColor,header:getComputedStyle(qs('.vc-sheet-header')).backgroundImage,bodyColor:getComputedStyle(box).backgroundColor,textColor:getComputedStyle(body).color,ctaArt:getComputedStyle(cta).backgroundImage,titleBounds:r(title),navBounds:r(nav),panelBounds:r(panel),ctaBounds:r(cta),focus:dialog.contains(document.activeElement),scrollWidth:panel.scrollWidth,clientWidth:panel.clientWidth,scrollHeight:panel.scrollHeight,clientHeight:panel.clientHeight,buttons:[...nav.querySelectorAll('button')].map(e=>({slot:e.dataset.skillSlot,label:e.querySelector('span:not(.hv-scene-skill-seal)').textContent,visible:getComputedStyle(e.querySelector('span:not(.hv-scene-skill-seal)')).display!=='none',labelArt:getComputedStyle(e.querySelector('span:not(.hv-scene-skill-seal)')).backgroundImage,labelBounds:r(e.querySelector('span:not(.hv-scene-skill-seal)')),sealBounds:r(e.querySelector('.hv-scene-skill-seal')),labelOverflow:e.querySelector('span:not(.hv-scene-skill-seal)').scrollWidth>e.querySelector('span:not(.hv-scene-skill-seal)').clientWidth+1,selected:e.getAttribute('aria-pressed'),icon:e.querySelector('img')?.getAttribute('src'),iconOK:!e.querySelector('img')||e.querySelector('img').complete&&e.querySelector('img').naturalWidth>0,...r(e)}))}})()`;
function check(v,expected,slot){
 assert.equal(v.slot,slot);assert.equal(v.description,expected.desc);assert.equal(v.meta,expected.meta);assert.equal(v.title,expected.name);
 assert.equal(v.visibleSkills,1);assert.equal(v.summaryCount,1);assert.equal(v.displayCost,v.cost===null?null:v.cost+' Nộ');
 assert.ok(v.rect.inside&&v.titleBounds.inside&&v.navBounds.inside&&v.ctaBounds.inside&&v.ctaBounds.hit&&v.ctaBounds.w>=44&&v.ctaBounds.h>=44&&v.focus,JSON.stringify(v));
 assert.ok(v.background.includes('wood.webp')&&v.color==='rgb(65, 22, 14)'&&v.header.includes('plaque.webp')&&v.ctaArt.includes('btn-red.webp'),JSON.stringify(v));
 assert.equal(v.bodyColor,'rgb(30, 17, 12)');assert.equal(v.textColor,'rgb(248, 234, 212)');
 assert.ok(v.scrollWidth<=v.clientWidth+1&&v.panelBounds.h>50&&v.titleBounds.bottom<=v.navBounds.top+1&&v.navBounds.bottom<=v.panelBounds.top+1&&v.panelBounds.bottom<=v.ctaBounds.top+1,JSON.stringify(v));
 assert.equal(v.buttons.filter(x=>x.selected==='true').length,1);assert.equal(v.buttons.find(x=>x.selected==='true').slot,slot);
 assert.ok(v.buttons.every(x=>x.visible&&x.inside&&x.hit&&x.w>=44&&x.h>=44&&x.iconOK&&x.labelArt==='none'&&!x.labelOverflow&&x.labelBounds.inside&&x.labelBounds.top>=x.sealBounds.bottom+2&&x.labelBounds.bottom<=x.bottom+1),JSON.stringify(v.buttons));
}
try{
 for(const [w,h,hero,reduced] of [[390,844,'lang_nguyet',false],[320,740,'be_an',false],[320,568,'lang_nguyet',true],[1280,800,'kinh_ho_yeu',false]]){
 const page=await browser.page(w,h,1),run={viewport:[w,h],hero,reduced,checks:[],pass:false};report.runs.push(run);
 try{
  if(reduced)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await page.send('Page.navigate',{url:browser.origin+'/qa-skill-popup-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');
  await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);await openHero(page,hero);
  const before=await page.evaluate(snapshot),prefix=w+'x'+h+'-'+hero;
  const source=await page.evaluate(`Object.fromEntries([...document.querySelectorAll('#hvHeroDetailRoot .skillbox[data-skill-slot]')].map(e=>{const s=e.querySelector('.sn').textContent.trim();return [e.dataset.skillSlot,{desc:e.querySelector('.sd').textContent,meta:e.querySelector('.skill-meta')?.textContent||null,name:s.replace(/^.*?—\\s*/,'').replace(/\\s*·\\s*\\d+\\s*MP$/,'')}]}))`);
  assert.deepEqual(Object.keys(source).sort(),['basic','passive','ultimate']);
  await tap(page,'#hvHeroDetailRoot .hstage .hv-scene-skill[data-skill-slot="basic"]',true);
  for(const slot of ['basic','ultimate','passive']){
   if(slot!=='basic')await tap(page,sheet+' .vc-popup-skills [data-skill-slot="'+slot+'"]',true);
   await page.wait(`document.querySelector(${JSON.stringify(sheet+' .vc-popup-skills [data-skill-slot="'+slot+'"][aria-pressed="true"]')})!==null`);
   await page.wait(`[...document.querySelectorAll(${JSON.stringify(sheet+' .vc-popup-skills img')})].every(i=>i.complete&&i.naturalWidth>0)`,30000);
   await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
   const v=await page.evaluate(inspect);check(v,source[slot],slot);run.checks.push(v);
   await page.screenshot(join(out,prefix+'-'+slot+'.png'));
   if(v.scrollHeight>v.clientHeight+2){
    await page.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(sheet+' .hv-detail-workspace')});e.scrollTop=e.scrollHeight})()`);
    assert.ok(await page.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(sheet+' .hv-detail-workspace')});return e.scrollTop>0&&e.scrollTop+e.clientHeight>=e.scrollHeight-2})()`),'long detail is scrollable');
    await page.screenshot(join(out,prefix+'-'+slot+'-scrolled.png'));
   }
  }
  await tap(page,sheet+' .vc-skill-understood',true);await page.wait('!document.querySelector('+JSON.stringify(sheet)+')');
  assert.equal(await page.evaluate(snapshot),before,'skill inspection may not change save');
  await tap(page,'#hvHeroDetailRoot .hstage .hv-scene-skill[data-skill-slot="ultimate"]',true);
  await page.wait('!!document.querySelector('+JSON.stringify(sheet)+')');
  await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:2,y:2,button:'left',clickCount:1});await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:2,y:2,button:'left',clickCount:1});
  await page.wait('!document.querySelector('+JSON.stringify(sheet)+')');
  assert.equal(await page.evaluate(snapshot),before);
  // Other hero detail sheets must not receive the skill skin or summary.
  await page.evaluate(`[...document.querySelectorAll('#hvHeroDetailRoot .vc-feature')].find(e=>e.textContent.trim()==='Chi tiết').click()`);
  await page.wait('!!document.querySelector("#hvHeroDetailRoot .vc-detail-sheet[open][data-sheet-view=attributes]")');
  assert.equal(await page.evaluate('!!document.querySelector("#hvHeroDetailRoot .vc-skill-summary")'),false);
  assert.notEqual(await page.evaluate('getComputedStyle(document.querySelector("#hvHeroDetailRoot .vc-detail-sheet[open]")).backgroundColor'),'rgb(65, 22, 14)');
  await page.evaluate('document.querySelector("#hvHeroDetailRoot .vc-detail-sheet[open]").close()');run.pass=true;
 }catch(err){run.error=String(err);console.error(w,h,err?.stack||String(err));await page.screenshot(join(out,w+'x'+h+'-failure.png')).catch(()=>{});}finally{await page.close();}
 }
}finally{writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();}
if(report.runs.some(r=>!r.pass))process.exitCode=1;
