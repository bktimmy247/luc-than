import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {startBrowser,waitBootReady} from './qa-battle-readiness-browser.mjs';

const out=resolve('evidence/story-item-popup');
mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-story-item-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),report={revision:process.env.GITHUB_SHA||'local',scope:'Actual built guest map story, Hắc Thị and Túi đồ; persisted fixture unlocks only isolated guest and seeds real gear/shards for display; all real modal clicks/actions/source routes, no real spend or story mutation. Chromium, not physical iPhone.',runs:[]};
const expect=(ok,message)=>{if(!ok)throw Error(message);},pause=ms=>new Promise(r=>setTimeout(r,ms));
const state='JSON.stringify({gold:P.gold,gems:P.gems,tinh:P.tinh,hoat:P.hoat,so:P.so,stamina:P.stamina,inventory:P.inventory,shards:P.shards,gear:P.gear,cleared:P.clearedChapters,unlocked:P.unlockedChapters,stages:P.campaignStages,xp:P.hvPlayerProgress?.xp,shop:P.shop?.bought})';
async function boot(page){await page.wait('!!document.getElementById("hvLoginContinue")',60000);if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);}await waitBootReady(page);}
async function tap(page,selector,minTouch=false,disabled=false){
 const q=JSON.stringify(selector);
 await page.wait(`(()=>{const e=document.querySelector(${q});return !!e&&e.getBoundingClientRect().width>0;})()`,30000);
 await page.evaluate(`document.querySelector(${q}).scrollIntoView({block:'nearest',inline:'nearest'})`);
 await page.wait(`(()=>{const e=document.querySelector(${q}),r=e?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})()`,30000);
 const b=await page.evaluate(`(()=>{const e=document.querySelector(${q}),r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,inBounds:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,disabled:e.disabled};})()`);
 expect(!minTouch||b.w>=44&&b.h>=44&&b.inBounds,'control <44 or clipped '+selector+JSON.stringify(b));expect(disabled===!!b.disabled,'unexpected disabled state '+selector);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:b.x,y:b.y,button:'left',clickCount:1});await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:b.x,y:b.y,button:'left',clickCount:1});return b;
}
async function esc(page){await page.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});}
async function home(page,route){await page.wait(`ST.screen===${JSON.stringify(route)}`,20000);const selector={daily:'#hvDailyRoot [data-daily-back]',heroes:'#hvHeroRosterV4 [data-roster-nav="hub"]',forge:'#hvForgeRoot [data-forge-close]',bag:'#hvBagRoot [data-bag-close]'}[route];await tap(page,selector);await page.wait('ST.screen==="hub"',20000);}
async function openShop(page){
 await tap(page,'#hubScreen [data-art-go="shop"]');await page.wait('ST.screen==="shop"&&!!document.querySelector("#hvShopRoot:not([hidden])")',30000);
 if(!await page.evaluate('!!document.querySelector("#hvShopRoot.is-tile-open[data-scity=night]")'))await tap(page,'#hvShopRoot #hvShopCity [data-scity="night"]');
 await page.wait('!!document.querySelector("#hvShopRoot.is-tile-open[data-scity=night]")',30000);
}
async function openBag(page,tab,selector){await tap(page,'#hubScreen [data-art-go="bag"]');await page.wait('ST.screen==="bag"&&!!document.querySelector("#hvBagRoot.is-open:not([hidden])")',30000);await tap(page,'#hvBagRoot [data-bag-tab="'+tab+'"]');await tap(page,selector);}
const modal='#hvItemTip:not([hidden])';
async function tipDetails(page){
 await page.wait('!!document.querySelector("#hvItemTip:not([hidden]) .hv-tip-ghd")',20000);
 await page.wait('Array.from(document.querySelectorAll("#hvItemTip img")).every(i=>i.complete&&i.naturalWidth>0)',30000);
 await pause(220);
 return page.evaluate(`(()=>{const d=document.querySelector('#hvItemTip'),c=d.querySelector('.hv-tip-card'),s=d.querySelector('.hv-tip-scroll'),h=d.querySelector('.hv-tip-top'),f=d.querySelector('.hv-tip-footer'),r=c.getBoundingClientRect(),b=e=>{const q=e.getBoundingClientRect();return{w:q.width,h:q.height,left:q.left,right:q.right,top:q.top,bottom:q.bottom,inside:q.left>=-1&&q.right<=innerWidth+1&&q.top>=-1&&q.bottom<=innerHeight+1,hit:e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2))};};const all=[...c.querySelectorAll('h2,h3,p,button,.tf-row,.tf-meta,.tf-identity')].filter(e=>e.clientWidth>0);return{title:c.querySelector('h2').textContent,owned:c.querySelector('.tf-meta')?.innerText||'',description:c.querySelector('.tf-desc').innerText,rows:[...c.querySelectorAll('.tf-row')].map(e=>e.innerText),progress:c.querySelector('.tf-upgrade')?.innerText||null,srcs:[...c.querySelectorAll('[data-tip-go]')].map(e=>({label:e.textContent,route:e.dataset.tipGo})),action:c.querySelector('[data-tip-act]')?.textContent||null,icon:c.querySelector('.tf-art img')?.getAttribute('src'),background:getComputedStyle(c).backgroundImage,niche:getComputedStyle(c.querySelector('.tf-art')).backgroundImage,width:r.width,height:r.height,within:r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1,scrollWidth:s.scrollWidth,clientWidth:s.clientWidth,scrollHeight:s.scrollHeight,clientHeight:s.clientHeight,focus:c.contains(document.activeElement),header:b(h),footer:b(f),x:b(c.querySelector('.hv-tip-x')),close:b(c.querySelector('.tf-close')),overflow:all.filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.textContent)}})()`);
}
function assertTip(d){expect(d.within&&d.focus&&d.background.includes('wood.webp')&&d.niche.includes('item-niche.webp')&&d.scrollWidth<=d.clientWidth+1&&!d.overflow.length&&d.x.w>=44&&d.x.h>=44&&d.x.hit&&d.x.inside&&d.close.w>=44&&d.close.h>=44&&d.close.hit&&d.close.inside,'item layout/focus/control issue '+JSON.stringify(d));}
async function allSources(page){
 const results=await page.evaluate(`(()=>{const s=document.querySelector('#hvItemTip .hv-tip-scroll'),a=[...s.querySelectorAll('[data-tip-go]')],start=s.scrollTop,rows=a.map(e=>{e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {label:e.textContent,w:r.width,h:r.height,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),inside:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}});s.scrollTop=start;return rows})()`);
 expect(results.every(e=>e.w>=44&&e.h>=44&&e.hit&&e.inside),'source button clipping '+JSON.stringify(results));return results;
}
async function closeTip(page,which='footer',opener){
 if(which==='escape')await esc(page);else await tap(page,modal+' '+(which==='x'?'.hv-tip-x':'.tf-close'),true);
 await page.wait('!document.querySelector("#hvItemTip:not([hidden])")',20000);
 if(opener)expect(await page.evaluate(`document.activeElement===document.querySelector(${JSON.stringify(opener)})`),'focus not restored '+opener);
}
async function verifyStory(page){
 await page.wait('!!document.querySelector("#hvCampMap .hvcm-story-dialog[open]")',20000);
 const d=await page.evaluate(`(()=>{const d=document.querySelector('#hvCampMap .hvcm-story-dialog'),s=d.querySelector('[data-cm-story-lines]'),r=d.getBoundingClientRect(),b=e=>{const q=e.getBoundingClientRect();return{w:q.width,h:q.height,hit:e.contains(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)),inside:q.left>=-1&&q.right<=innerWidth+1&&q.top>=-1&&q.bottom<=innerHeight+1}};const expected=[];let id=DATA.chapters[0].first,seen=new Set();while(id&&!seen.has(id)&&seen.size<16){const f=SCENES[id];if(!f||(f.type&&f.type!=='dialogue')||typeof f.text!=='string')break;seen.add(id);expected.push(f.text);id=f.next;}return{title:d.querySelector('#hvcmStoryHeading').textContent,chapter:d.querySelector('[data-cm-story-chapter]').textContent,name:d.querySelector('h2').textContent,paragraphs:[...s.querySelectorAll('p')].map(e=>e.textContent),expected,within:r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1,focus:d.contains(document.activeElement),width:s.clientWidth,scrollWidth:s.scrollWidth,height:s.clientHeight,scrollHeight:s.scrollHeight,x:b(d.querySelector('.hvcm-story-close')),done:b(d.querySelector('.hvcm-story-done'))}})()`);
 expect(d.title==='Truyện mở đầu'&&d.chapter==='Chương 1'&&d.paragraphs.length===8&&JSON.stringify(d.paragraphs)===JSON.stringify(d.expected)&&d.within&&d.focus&&d.scrollWidth<=d.width+1&&d.x.w>=44&&d.x.h>=44&&d.x.hit&&d.x.inside&&d.done.w>=44&&d.done.h>=44&&d.done.hit&&d.done.inside,'story content/layout/focus mismatch '+JSON.stringify(d));
 return d;
}
try{
 for(const viewport of [[390,844],[320,740],[320,568],[1280,800]]){
  const run={name:viewport.join('x'),viewport,errors:[],screenshots:[]};report.runs.push(run);const page=await browser.page(...viewport,1);
  const shot=async label=>{const name=run.name+'-'+label+'.png';await page.screenshot(join(out,name));run.screenshots.push(name);};
  try{
   await page.send('Page.navigate',{url:browser.origin+'/qa-story-item-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);
   await tap(page,'#hubScreen [data-art-go="campaign"]');await page.wait('!!document.querySelector("#hvCampMap:not([hidden])")');
   const beforeStory=await page.evaluate(state);
   await tap(page,'#hvCampMap [data-cm-ch="1"]');await page.wait('document.querySelector("#hvCampMap [data-cm-story]").disabled');await tap(page,'#hvCampMap [data-cm-story]',true,true);expect(!await page.evaluate('!!document.querySelector("#hvCampMap .hvcm-story-dialog[open]")'),'locked chapter story opened');
   await tap(page,'#hvCampMap [data-cm-ch="0"]');
   await tap(page,'#hvCampMap [data-cm-story]');run.story=await verifyStory(page);await shot('story');
   run.story.last=await page.evaluate(`(()=>{const s=document.querySelector('#hvCampMap [data-cm-story-lines]');s.scrollTop=s.scrollHeight;const p=s.lastElementChild.getBoundingClientRect(),r=s.getBoundingClientRect();return{scroll:s.scrollTop,lastVisible:p.bottom<=r.bottom+1}})()`);expect(run.story.last.lastVisible,'last story paragraph inaccessible');if(viewport[1]<=568)expect(run.story.last.scroll>0,'short screen should scroll');await shot('story-end');
   await tap(page,'#hvCampMap .hvcm-story-close',true);await page.wait('!document.querySelector("#hvCampMap .hvcm-story-dialog[open]")');
   await tap(page,'#hvCampMap [data-cm-story]');await verifyStory(page);await tap(page,'#hvCampMap .hvcm-story-done',true);await page.wait('!document.querySelector("#hvCampMap .hvcm-story-dialog[open]")');
   await tap(page,'#hvCampMap [data-cm-story]');await verifyStory(page);await esc(page);await page.wait('!document.querySelector("#hvCampMap .hvcm-story-dialog[open]")');
   expect(await page.evaluate(state)===beforeStory,'story mutated save/inventory/resources');await tap(page,'#hvCampMap [data-cm-back]');await page.wait('ST.screen==="hub"');
   // Hắc Thị info is read-only. Canonical data from actual stock; no purchase.
   await openShop(page);const shopState=await page.evaluate(state);
   await tap(page,'#hvShopRoot [data-shop-select="binh_tinh"]');await tap(page,'#hvShopRoot [data-shop-detail]');run.binh=await tipDetails(page);assertTip(run.binh);run.binh.sourceButtons=await allSources(page);
   expect(run.binh.title==='Bình Tinh'&&run.binh.icon==='assets/items/materials/tinh-luc.png'&&run.binh.owned.includes(String(await page.evaluate('P.tinh||0')))&&run.binh.rows.length===0&&!run.binh.progress&&!run.binh.action&&run.binh.description.includes('Rèn đồ')&&run.binh.srcs.some(s=>s.route==='daily'),'Bình Tinh data/action wrong');await shot('binh-tinh');await closeTip(page,'x','#hvShopRoot [data-shop-detail]');
   await tap(page,'#hvShopRoot [data-shop-select="sh5ssr"]');await tap(page,'#hvShopRoot [data-shop-detail]');run.shopShard=await tipDetails(page);assertTip(run.shopShard);run.shopShard.sourceButtons=await allSources(page);
   expect(run.shopShard.title==='Mảnh tướng '+await page.evaluate("heroTierLabel(DATA.heroes[P.shop.stock.find(x=>x.k==='sh5ssr').hero].rarity)")&&!run.shopShard.action&&!run.shopShard.progress&&run.shopShard.rows.length===0&&run.shopShard.description.includes('phẩm cấp')&&run.shopShard.srcs.length===3,'shard info or existing mapping changed');await shot('shop-shard');await closeTip(page,'escape','#hvShopRoot [data-shop-detail]');
   expect(await page.evaluate(state)===shopState,'item info changed shop balances or ownership');
   await tap(page,'#hvShopRoot [data-shop-select="binh_tinh"]');await tap(page,'#hvShopRoot [data-shop-detail]');await tipDetails(page);await tap(page,modal+' [data-tip-go="daily"]',true);await page.wait('ST.screen==="daily"');expect(!await page.evaluate('!!document.querySelector("#hvItemTip:not([hidden])")'),'source kept popup open');await home(page,'daily');
   // Isolated, normal guest save fixture to cover the existing post-Chapter-1 Bag and Forge.
   run.fixture=await page.evaluate(`(()=>{P.clearedChapters=[0];P.unlockedChapters=[0,1];P.campaignStages={...P.campaignStages,0:18};P.hvPlayerProgress.clears=Array.from({length:18},(_,i)=>'0:'+i);P.hvPlayerProgress.xp=Math.max(P.hvPlayerProgress.xp,hvLevelXp(11));P.tinh=60;P.hoat=50;const id='be_an',uid=(Number(P.itemSeq)||0)+1,it=buildDropItem({uid,slot:'weapon',rar:'ssr',source:'stage'});if(!it)throw Error('gear fixture failed');it.lvl=3;P.itemSeq=uid;P.inventory.push(it);P.shards[id]=26;if(!persist())throw Error('save fixture failed');return{uid,name:itemName(it),stat:globalThis.hvShownItemStat?.(it)??itemStat(it),hero:DATA.heroes[id].name,tinh:P.tinh}})()`);
   // Refresh the normal hub so the unlocked Bag button is actually rendered.
   await page.send('Page.reload',{ignoreCache:false});await boot(page);
   const bagState=await page.evaluate(state),gearSelector='#hvBagRoot [data-bag-i][aria-label='+JSON.stringify(run.fixture.name)+']';
   await openBag(page,'gear',gearSelector);run.gear=await tipDetails(page);assertTip(run.gear);run.gear.sourceButtons=await allSources(page);
   expect(run.gear.title===run.fixture.name&&run.gear.owned.includes('1')&&run.gear.action==='Dùng'&&run.gear.progress.includes('+3/')&&run.gear.rows.some(r=>r.includes('+'+Number(run.fixture.stat).toLocaleString('vi-VN')))&&run.gear.srcs.some(s=>s.route==='forge'),'gear stats/action wrong');await shot('gear');await closeTip(page,'footer',gearSelector);
   await tap(page,gearSelector);await tipDetails(page);await tap(page,modal+' [data-tip-go="forge"]',true);await page.wait('ST.screen==="forge"');await home(page,'forge');
   await openBag(page,'gear',gearSelector);await tipDetails(page);await tap(page,modal+' [data-tip-act]',true);await page.wait('ST.screen==="heroes"');await home(page,'heroes');
   const shardSelector='#hvBagRoot [data-bag-i][aria-label='+JSON.stringify('Mảnh '+run.fixture.hero+' · SSR')+']';
   await openBag(page,'shard',shardSelector);run.bagShard=await tipDetails(page);assertTip(run.bagShard);run.bagShard.sourceButtons=await allSources(page);
   expect(run.bagShard.title==='Mảnh '+run.fixture.hero+' · SSR'&&run.bagShard.owned.includes('26')&&run.bagShard.description.includes('50')&&!run.bagShard.progress&&run.bagShard.rows.length===0&&run.bagShard.action==='Dùng'&&run.bagShard.srcs.length===4,'bag shard data/action wrong');await shot('bag-shard');await closeTip(page,'footer',shardSelector);await home(page,'bag');
   const matSelector='#hvBagRoot [data-bag-i][aria-label="Tinh"]';await openBag(page,'mat',matSelector);run.mat=await tipDetails(page);assertTip(run.mat);run.mat.sourceButtons=await allSources(page);
   expect(run.mat.title==='Tinh Lực'&&run.mat.owned.includes('60')&&run.mat.icon==='assets/items/materials/tinh-luc.png'&&!run.mat.progress&&run.mat.rows.length===0&&run.mat.action==='Dùng','material data/action wrong');await shot('material');await tap(page,modal+' [data-tip-act]',true);await page.wait('ST.screen==="forge"');await home(page,'forge');
   // No action automatically consumes item or changes stats. Navigation may update notice markers, not these funds/items.
   expect(await page.evaluate(state)===bagState,'source/action navigation changed balances, items or progression');
   run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
   expect(!run.exceptions.length&&!run.assetErrors.length,'runtime/asset errors');run.ok=true;
  }catch(error){run.ok=false;run.errors.push(String(error.stack||error));try{await shot('failure');run.failure=await page.evaluate('({route:ST.screen,modal:document.querySelector("#hvItemTip:not([hidden])")?.innerText,story:!!document.querySelector("#hvCampMap .hvcm-story-dialog[open]"),focus:document.activeElement?.outerHTML.slice(0,200)})');}catch{}}
  finally{await page.close();}
 }
}finally{report.ok=report.runs.length===4&&report.runs.every(r=>r.ok);writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));console.log('STORY_ITEM_POPUP_REPORT '+JSON.stringify(report));await browser.close();}
if(!report.ok)process.exitCode=1;
