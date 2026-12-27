import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {startBrowser,waitBootReady} from './qa-battle-readiness-browser.mjs';

const out=resolve('evidence/hero-shard-ui');
mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-hero-shard-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),report={revision:process.env.GITHUB_SHA||'local',scope:'Isolated localhost built guest: actual shard tier + portrait in shop, bag, cabinet, mail. No production mutations. Chromium, not physical iPhone.',runs:[]};
const expect=(ok,message)=>{if(!ok)throw Error(message);},pause=ms=>new Promise(r=>setTimeout(r,ms));
const state='JSON.stringify({gold:P.gold,gems:P.gems,tinh:P.tinh,hoat:P.hoat,so:P.so,stamina:P.stamina,inventory:P.inventory,shards:P.shards,gear:P.gear,cleared:P.clearedChapters,unlocked:P.unlockedChapters,stages:P.campaignStages,xp:P.hvPlayerProgress?.xp,shop:P.shop?.bought,stock:P.shop?.stock})';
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

try{
 for(const viewport of [[390,844],[320,740]]){
  const run={viewport,name:viewport.join('x'),screenshots:[],errors:[]};report.runs.push(run);const page=await browser.page(...viewport,1);
  const shot=async label=>{const name=run.name+'-'+label+'.png';await page.screenshot(join(out,name));run.screenshots.push(name)};
  try{
   await page.send('Page.navigate',{url:browser.origin+'/qa-hero-shard-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);
   const ids=await page.evaluate(`(()=>{if(!hvEnsurePlayerProgress()||!P.hvPlayerProgress)throw Error('guest progress migration failed');const ids=activeRosterIds();const get=r=>ids.find(id=>DATA.heroes[id]?.rarity===r&&characterAsset(id,'icon'));const result={ssr:get('ssr'),sr:get('ss'),s:get('s')};if(Object.values(result).some(v=>!v))throw Error('missing tier fixture');P.clearedChapters=[0];P.unlockedChapters=[0,1];P.campaignStages={...P.campaignStages,0:18};P.hvPlayerProgress.clears=Array.from({length:18},(_,i)=>'0:'+i);P.hvPlayerProgress.xp=Math.max(P.hvPlayerProgress.xp,hvLevelXp(11));for(const id of Object.values(result)){P.shards[id]=11;P.heroes[id].owned=true;}const uid=(Number(P.itemSeq)||0)+1,it=buildDropItem({uid,slot:'weapon',rar:'ss',source:'stage'});P.itemSeq=uid;P.inventory.push(it);P.bachBao=P.bachBao||{};P.bachBao.pts=100;P.mail=[];sendMail('QA','Mảnh tướng','Mảnh thực tế.',{shards:2,shardHero:result.sr});if(!persist())throw Error('fixture write failed');return result})()`);
   await page.send('Page.reload',{ignoreCache:false});await boot(page);
   await openShop(page);
   const typeCases=[['sh5ssr',ids.ssr,'SSR'],['sh5ssr',ids.sr,'SR'],['sh10',ids.s,'S']];
   for(const [key,id,tier] of typeCases){
    await page.evaluate(`(()=>{P.shop.stock.find(x=>x.k===${JSON.stringify(key)}).hero=${JSON.stringify(id)};renderShop();})()`);
    await page.wait('!!document.querySelector("#hvShopRoot [data-shop-select]")');
    await tap(page,'#hvShopRoot [data-shop-select="'+key+'"]');
    const saved=await page.evaluate(state);await tap(page,'#hvShopRoot [data-shop-detail]');const d=await tipDetails(page);assertTip(d);
    const actual=await page.evaluate(`(()=>({name:DATA.heroes[${JSON.stringify(id)}].name,art:characterAsset(${JSON.stringify(id)},'icon'),identity:document.querySelector('#hvItemTip .tf-identity')?.textContent,offer:P.shop.stock.find(x=>x.k===${JSON.stringify(key)}).hero}))()`);
    expect(actual.offer===id&&actual.identity?.includes(tier)&&d.icon===actual.art&&d.description.includes(actual.name),'wrong offer/portrait '+JSON.stringify(d));await shot('shop-'+tier);await closeTip(page);
    expect(await page.evaluate(state)===saved,'shop inspection mutated stock/ownership');
   }
   await page.evaluate("navTo('hub')");await page.wait('ST.screen==="hub"');
   for(const [key,tier,cls] of [['ssr','SSR','t-ssr'],['sr','SR','t-ss'],['s','S','t-s']]){
    const id=ids[key];const name=await page.evaluate(`DATA.heroes[${JSON.stringify(id)}].name`);
    const label='Mảnh '+name+' · '+tier;
    await openBag(page,'shard','#hvBagRoot [data-bag-i][aria-label='+JSON.stringify(label)+']');
    const d=await tipDetails(page);assertTip(d);
    const info=await page.evaluate(`(()=>({identity:document.querySelector('#hvItemTip .tf-identity')?.textContent,cls:document.querySelector('#hvItemTip .tf-art').className,art:characterAsset(${JSON.stringify(id)},'icon')}))()`);
    expect(d.title===label&&info.identity?.includes(tier)&&info.cls.split(' ').includes(cls)&&d.icon===info.art,'wrong bag '+JSON.stringify(info));
    await shot('bag-'+tier);await closeTip(page);await home(page,'bag');
   }
   await openBag(page,'gear','#hvBagRoot [data-bag-i].t-ss');const gear=await tipDetails(page);assertTip(gear);
   expect(await page.evaluate("document.querySelector('#hvItemTip .tf-identity').textContent.includes('SS')"),'equipment SS renamed');await shot('gear-SS');await closeTip(page);await home(page,'bag');
   await tap(page,'#hubScreen [data-art-go="shop"]');await page.wait('ST.screen==="shop"');
   if(await page.evaluate('!!document.querySelector("#hvShopRoot.is-tile-open")'))await page.evaluate("window.hvShopCityBack?.()");await page.wait('!!document.querySelector("#hvShopCity [data-scity=pts]")');
   await tap(page,'#hvShopCity [data-scity="pts"]');await tap(page,'#hvShopPts [data-pts-pick="ss8"]');expect(await page.evaluate("document.querySelector('#hvShopPts [data-pts-name]').textContent.includes('Mảnh SR')"),'cabinet SR label');await shot('cabinet-SR');
   await page.evaluate("navTo('hub')");await tap(page,'#hubScreen [data-art-go="mail"]');await page.wait('ST.screen==="mail"');
   await page.wait("Array.from(document.querySelectorAll('#hvMailRoot .mx-slot img')).every(i=>i.complete&&i.naturalWidth>0)");
   const mail=await page.evaluate("(()=>({label:document.querySelector('#hvMailRoot .mx-slot').textContent,icon:document.querySelector('#hvMailRoot .mx-slot img').getAttribute('src')}))()");
   const expected=await page.evaluate(`characterAsset(${JSON.stringify(ids.sr)},'icon')`);expect(mail.icon===expected&&mail.label.includes('SR'),'mail wrong hero portrait');await shot('mail-SR');
   const before=await page.evaluate(`P.shards[${JSON.stringify(ids.sr)}]`);await tap(page,'#hvMailRoot [data-claim]');await page.wait(`P.shards[${JSON.stringify(ids.sr)}]===${before+2}`);
   expect(await page.evaluate("!document.querySelector('#hvMailRoot [data-claim]')"),'mail claim repeated');run.pass=true;
  }catch(e){run.errors.push(String(e));console.error(run.name,e?.stack||String(e));try{await shot('failure')}catch(_){} }finally{await page.close?.()}
 }
}finally{await browser.close();writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2))}
if(report.runs.some(r=>!r.pass))process.exitCode=1;
