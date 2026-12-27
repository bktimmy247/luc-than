import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {startBrowser,waitBootReady,enterCampaignScene} from './qa-battle-readiness-browser.mjs';
const out=resolve('evidence/campaign-preparation');
mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-prep-reset.html'),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),runs=[];
const SQUAD=['be_an','lang_chan','hoa_tinh_lan','lang_nguyet','nguyet_diep','khaos'];
const root='#hvCampaignScene .cs-prepare';
const sel=s=>root+' '+s;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const state=`(()=>{const p=document.querySelector('#hvCampaignScene .cs-prepare'),live=p&&!p.hidden;return {saved:JSON.stringify(P.squad),stamina:P.stamina,draft:live?[...p.querySelectorAll('[data-prep-pick]')].map(e=>({id:e.dataset.prepPick,slot:Number(e.dataset.sceneSlot),row:Number(e.dataset.sceneSlot)<3?'front':'back'})):null,owned:[...p.querySelectorAll('[data-scene-hero]')].map(e=>e.dataset.sceneHero),enemies:live?[...p.querySelectorAll('[data-prep-enemy]')].map(e=>({id:e.dataset.prepEnemy,name:e.textContent,slot:Number(e.dataset.prepEnemySlot)})):[],cost:DATA.daily.costCampaign||DATA.daily.chapterCost||6}})()`;
async function point(page,s,scroll=true){
 const q=JSON.stringify(s);
 await page.wait(`!!document.querySelector(${q})&&!document.querySelector(${q}).closest('[hidden]')`,30000);
 if(scroll)await page.evaluate(`document.querySelector(${q}).scrollIntoView({block:'nearest',inline:'nearest'})`);
 await page.wait(`(()=>{const e=document.querySelector(${q}),r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`,30000);
 return page.evaluate(`(()=>{const e=document.querySelector(${q}),r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,disabled:!!e.disabled,within:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}})()`);
}
async function tap(page,s){
 const p=await point(page,s);check(!p.disabled,'disabled: '+s);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
 await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
}
async function boot(page){
 await page.send('Page.navigate',{url:browser.origin+'/qa-prep-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');
 await page.send('Page.navigate',{url:browser.origin+'/'});
 await page.wait('!!document.getElementById("hvLoginContinue")',60000);if(!await page.evaluate('document.getElementById("hvLoginRoot").hidden')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);}
 await waitBootReady(page,120000);
}
async function open(page){
 await tap(page,'#hvCampaignScene [data-scene-action=prepare]');
 await page.wait('!!document.querySelector("#hvCampaignScene .cs-prepare:not([hidden])") && document.querySelector("#csPrepareTitle").textContent==="Bày trận"',30000);
 await page.wait('!!document.querySelector("#hvCampaignScene .cs-prepare [data-prep-cost]").textContent',30000);
}
async function inspect(page){
 return page.evaluate(`(()=>{const r=document.querySelector('#hvCampaignScene .cs-prepare'),f=r.querySelector('.cs-battlefield'),b=f.getBoundingClientRect(),scroll=r.querySelector('.cs-prep-scroll'),footer=r.querySelector('.cs-prep-footer'),within=e=>{const a=e.getBoundingClientRect();return a.left>=-1&&a.right<=innerWidth+1&&a.top>=-1&&a.bottom<=innerHeight+1},slots=[...r.querySelectorAll('[data-scene-slot]')],labels=[...r.querySelectorAll('.cs-field-caption,.cs-field-enemy')],rect=e=>{const a=e.getBoundingClientRect();return {l:a.left,r:a.right,t:a.top,b:a.bottom,w:a.width,h:a.height}},intersects=(a,c)=>a.l<c.r-1&&a.r>c.l+1&&a.t<c.b-1&&a.b>c.t+1;return {fit:within(r)&&within(footer)&&r.scrollWidth<=r.clientWidth+1,slots:slots.map(e=>({index:Number(e.dataset.sceneSlot),rect:rect(e),label:e.getAttribute('aria-label')})),labels:labels.map(e=>({name:e.textContent,rect:rect(e),fits:e.scrollWidth<=e.clientWidth+1})),overlaps:labels.flatMap((e,i)=>labels.slice(i+1).filter(x=>intersects(rect(e),rect(x))).map(x=>[e.textContent,x.textContent])),readOnly:r.querySelectorAll('[data-prep-enemy-labels] button').length===0,scroll:{w:scroll.clientWidth,sw:scroll.scrollWidth,h:scroll.clientHeight,sh:scroll.scrollHeight},firstRowFit:(()=>{const cards=[...r.querySelectorAll('[data-scene-hero]:not([hidden])')],first=rect(cards[0]),sr=rect(scroll);return cards.filter(e=>Math.abs(rect(e).t-first.t)<2).every(e=>rect(e).b<=sr.b+1&&rect(e).t>=sr.t-1)})(),status:r.querySelector('[data-prep-status]').textContent,resource:r.querySelector('.cs-prep-resource').textContent,teamTags:[...r.querySelectorAll('.cs-team-tag')].map(e=>e.textContent),divider:!!r.querySelector('.cs-field-divider')?.getBoundingClientRect().height,cardFrame:getComputedStyle(r.querySelector('.cs-bench-hero'),'::before').backgroundImage,field:rect(f),cost:r.querySelector('[data-prep-cost]').textContent,icon:r.querySelector('.cs-prep-cost img').getAttribute('src'),iconLoaded:r.querySelector('.cs-prep-cost img').naturalWidth>0,quick:r.querySelector('[data-scene-action=quick]').textContent,launch:r.querySelector('[data-scene-action=launch]').getAttribute('aria-label'),launchArt:getComputedStyle(r.querySelector('[data-scene-action=launch]')).backgroundImage,quickArt:getComputedStyle(r.querySelector('[data-scene-action=quick]')).backgroundImage,power:r.querySelector('[data-prep-power]').textContent,enemyPower:r.querySelector('[data-prep-enemy-power]').textContent,roster:[...r.querySelectorAll('[data-scene-hero]')].map(e=>({id:e.dataset.sceneHero,selected:e.getAttribute('aria-pressed'),label:e.querySelector('small').textContent,hidden:e.hidden}))}})()`);
}
async function shot(page,file){
 await page.wait('document.querySelector(".cs-prep-cost img")?.naturalWidth>0',20000);
 await pause(6500);await page.screenshot(join(out,file+'.png'));
 const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:80});
 console.log('HV_PREP_SHOT:'+file+'.jpg:'+data);
}
async function drag(page,a,b){
 const x=await point(page,sel('[data-scene-slot="'+a+'"]'),false),y=await point(page,sel('[data-scene-slot="'+b+'"]'),false);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:x.x,y:x.y,button:'left',clickCount:1});
 for(let i=1;i<=6;i++)await page.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x.x+(y.x-x.x)*i/6,y:x.y+(y.y-x.y)*i/6,button:'left',buttons:1});
 await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:y.x,y:y.y,button:'left',clickCount:1});
}
async function launch(page,row){
 const before=await page.evaluate(state);
 await tap(page,sel('[data-scene-action=launch]'));
 await page.wait(`P.stamina===${before.stamina-before.cost}`,45000);
 await page.wait('(()=>{const f=document.getElementById("hvBattleFrame");const s=f?.contentWindow?.__HON_VIET__?.getState?.();return s?.mode==="battle"||window.__HON_VIET__?.getState?.()?.mode==="battle"})()',60000);
 await pause(500);
 row.launch={before,after:await page.evaluate(state)};
 check(row.launch.after.stamina===before.stamina-before.cost,'wrong stamina delta');
 const saved=JSON.parse(row.launch.after.saved);check(saved.length===before.draft.length&&before.draft.every(x=>saved.some(y=>x.id===y.id&&x.slot===y.slot)),'saved formation differs from accepted draft');
}
try{
 for(const [w,h] of [[390,844],[320,740],[320,568],[1280,800]]){
 const name=w+'x'+h,row={name};runs.push(row);const page=await browser.page(w,h,1);
 try{
 await boot(page);await enterCampaignScene(page);await open(page);
 row.fresh=await page.evaluate(state);check(row.fresh.owned.length===1&&row.fresh.owned[0]==='be_an'&&row.fresh.draft.length===1,'fresh roster is not Bé An only');
 await shot(page,name+'-be-an');row.freshUI=await inspect(page);
 check(row.freshUI.fit&&row.freshUI.readOnly&&row.freshUI.slots.length===6&&row.freshUI.iconLoaded,'fresh prep invalid geometry');
 if(w===390&&h===844){const starter={};await launch(page,starter);row.starterLaunch=starter.launch;await boot(page);await enterCampaignScene(page);}else await tap(page,sel('[data-scene-action=cancel]'));
 await page.evaluate(`(()=>{for(const id of ${JSON.stringify(SQUAD)})P.heroes[id]={...(P.heroes[id]||{}),owned:true,level:30,stars:4};P.squad=${JSON.stringify(SQUAD)}.map((id,slot)=>({id,slot,row:slot<3?'front':'back'}));P.stamina=120;P.staminaTickAt=Date.now();P.flags={...(P.flags||{}),beAnOpening:false};P.campaignStages={0:13};hvEnsurePlayerProgress();P.hvPlayerProgress.xp=hvLevelXp(60);if(!persist())throw Error('fixture save failed');return true})()`);
 await open(page);const initial=await page.evaluate(state);
 check(initial.draft.length===6&&initial.enemies.length>0&&initial.enemies.length<=6,'invalid actual roster/enemies');
 await shot(page,name+'-sau-tuong');row.ui=await inspect(page);
 check(row.ui.fit&&row.ui.firstRowFit&&row.ui.status.includes('Hoạt Lực 120/120')&&row.ui.resource.includes('120/120')&&row.ui.teamTags.join('|')==='Đội ta|Đội địch'&&row.ui.divider&&row.ui.cardFrame.includes('card.webp')&&row.ui.readOnly&&row.ui.slots.every(s=>s.rect.w>=44&&s.rect.h>=44)&&row.ui.labels.every(x=>x.fits)&&row.ui.overlaps.length===0&&row.ui.scroll.sw<=row.ui.scroll.w+1&&row.ui.quick==='Đội gợi ý'&&row.ui.launchArt.includes('btn-red.webp')&&row.ui.quickArt.includes('btn-jade.webp')&&row.ui.labels.every(x=>x.rect.t>=row.ui.field.t&&x.rect.b<=row.ui.field.b+1)&&row.ui.icon==='assets/items/materials/hoat-luc.png','formation visual bounds: '+JSON.stringify(row.ui));
 check(row.ui.roster.length===6&&row.ui.roster.every(x=>x.selected==='true'&&!x.label.includes('Đang ra trận')),'incorrect roster labels');
 check(await page.evaluate('([...document.querySelectorAll(".cs-prepare [data-scene-element]")].map(e=>e.dataset.sceneElement).sort().join()=== ["all",...new Set([...document.querySelectorAll(".cs-prepare [data-scene-hero]")].map(e=>DATA.heroes[e.dataset.sceneHero].he))].sort().join())'),'element filters do not match newly acquired roster');
 const filter=await page.evaluate('document.querySelector(".cs-prepare [data-scene-element]:not([data-scene-element=all])").dataset.sceneElement');
 await tap(page,sel('[data-scene-element="'+filter+'"]'));check(await page.evaluate('([...document.querySelectorAll(".cs-prepare [data-scene-hero]")].filter(e=>!e.hidden).every(e=>DATA.heroes[e.dataset.sceneHero].he==='+JSON.stringify(filter)+'))'),'filter wrong');
 await tap(page,sel('[data-scene-element=all]'));
 await drag(page,0,3);const swapped=await page.evaluate(state);check(swapped.draft.find(x=>x.id===initial.draft.find(y=>y.slot===0).id).slot===3&&swapped.saved===initial.saved,'drag did not change only draft');
 const removed=swapped.draft.find(x=>x.slot===0).id;
 await tap(page,sel('[data-scene-slot="0"]'));check((await page.evaluate(state)).draft.length===5,'remove failed');
 await tap(page,sel('[data-scene-slot="0"]'));await tap(page,sel('[data-scene-hero="'+removed+'"]'));
 const added=await page.evaluate(state);check(added.draft.length===6&&added.draft.find(x=>x.id===removed).slot===0&&new Set(added.draft.map(x=>x.id)).size===6,'add failed or duplicate');
 await tap(page,sel('[data-scene-action=quick]'));const quick=await page.evaluate(state);check(quick.draft.length===6&&quick.saved===initial.saved&&quick.stamina===initial.stamina,'Đội gợi ý started/spent/committed');
 await tap(page,sel('[data-scene-action=cancel]'));check((await page.evaluate(state)).saved===initial.saved&&(await page.evaluate(state)).stamina===initial.stamina,'cancel committed or spent');
 await page.evaluate('P.stamina=0;P.staminaTickAt=Date.now()');await open(page);check(await page.evaluate('document.querySelector(".cs-prepare [data-scene-action=launch]").disabled'),'insufficient stamina not disabled');
 await tap(page,sel('[data-scene-action=cancel]'));await page.evaluate('P.stamina=120;P.staminaTickAt=Date.now()');await open(page);await drag(page,0,3);await launch(page,row);
 }catch(e){row.error=String(e.stack||e);await page.screenshot(join(out,name+'-ERROR.png')).catch(()=>{});try{const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:78});console.log('HV_PREP_SHOT:'+name+'-ERROR.jpg:'+data)}catch{}}
 finally{await page.close().catch(()=>{});}
 }
}finally{writeFileSync(join(out,'report.json'),JSON.stringify({revision:process.env.GITHUB_SHA||'local',runs},null,2));await browser.close();}
console.log('HV_PREP_REPORT:'+JSON.stringify(runs));if(runs.some(r=>r.error)||runs.length!==4)process.exitCode=1;
