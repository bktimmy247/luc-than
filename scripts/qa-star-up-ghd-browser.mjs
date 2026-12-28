// Actual click path, isolated local guest only. Save fixture supplies owned
// heroes and shards but never manufactures the result, payout, or stat math.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';
const out=resolve('evidence/star-up-ghd');mkdirSync(out,{recursive:true});
const browser=await startBrowser(),run={revision:process.env.GITHUB_SHA||'local',checks:[],scope:'Actual #stBtn click on disposable local guest; no production profile'};
writeFileSync(resolve('dist/qa-star-ghd-reset.html'),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1"</script>');
async function boot(page){await page.wait('!!document.getElementById("hvLoginContinue")',60000);if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',60000);}await waitBootReady(page);}
const state=id=>`(()=>{const id=${JSON.stringify(id)},s=heroStats(id);return {id,stars:heroStars(id),level:heroLevel(id),shards:{...P.shards},balances:{gold:P.gold,gems:P.gems,so:P.so,tinh:P.tinh,hoat:P.hoat,stamina:P.stamina,essence:P.essence,playerXp:P.playerXp},inventory:JSON.stringify(P.inventory),raw:{hp:s.hp,atk:s.atk,def:s.def,spd:s.spd,mp:s.mp},shown:{power:hvShownPower(heroPower(id)),hp:hvShownStat(s.hp),atk:hvShownStat(s.atk),def:hvShownStat(s.def)}}})()`;
async function clickText(page,text){
 const expr=`[...document.querySelectorAll('#hvHeroDetailRoot .vc-feature')].find(b=>b.textContent.trim()===${JSON.stringify(text)}&&b.getClientRects().length)`;
 await page.wait('!!('+expr+')',15000);
 const r=await page.evaluate(`(()=>{const b=${expr};b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()`);
 assert.ok(r.w>=44&&r.h>=44,'feature touch size');await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
}
async function selectHero(page,id){
 await page.evaluate(`(()=>{renderHeroDetail(${JSON.stringify(id)});showScreen('heroDetail');return true})()`);
 await page.wait(`ST._heroDetailId===${JSON.stringify(id)}&&ST.screen==='heroDetail'&&document.getElementById('hvHeroDetailRoot')?.classList.contains('is-open')`,15000);
 await clickText(page,'Thăng sao');await page.wait('!!document.querySelector("#hvHeroDetailRoot .vc-detail-sheet[open] #stBtn")',15000);
}
async function settled(page,kind){
 await page.wait(`(()=>{const v=document.querySelector('#rewardVeil.show[data-reward-kind="${kind}"]');if(!v)return false;for(let e=v.querySelector('.rewardcard');e;e=e.parentElement){const s=getComputedStyle(e);if(Number(s.opacity)!==1||s.visibility==='hidden'||s.display==='none')return false;}return !v.getAnimations({subtree:true}).some(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime));})()`,30000);
 await page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
}
async function starClaim(page,id,expectedCost,prefix,dismiss,reduced=false){
 await selectHero(page,id);const before=await page.evaluate(state(id));
 assert.equal(await page.evaluate('document.querySelector("#stBtn").disabled'),false);
 await page.evaluate('document.querySelector("#stBtn").scrollIntoView({block:"center"})');await page.click('#stBtn');
 await page.wait('!!document.querySelector("#rewardVeil.show[data-reward-kind=star-up]")',30000);
 await page.wait('document.querySelector("#rewardBurst img")?.complete&&document.querySelector("#rewardBurst img")?.naturalWidth>0',30000);
 await page.wait('document.getElementById("rewardBurst")?.dataset.starPortraitFit==="alpha"',20000);
 await settled(page,'star-up');
 const view=await page.evaluate(`(()=>{const v=document.getElementById('rewardVeil'),c=v.querySelector('.rewardcard'),cr=c.getBoundingClientRect(),btn=document.getElementById('rewardClose'),x=v.querySelector('.star-up-close'),br=btn.getBoundingClientRect(),xr=x.getBoundingClientRect(),stage=v.querySelector('.rewardburst'),title=v.querySelector('.rewardtitle'),sr=stage.getBoundingClientRect(),tr=title.getBoundingClientRect(),identity=v.querySelector('.star-up-identity'),name=identity.querySelector('strong'),tier=identity.querySelector('.star-up-tier'),ir=identity.getBoundingClientRect(),image=v.querySelector('.reward-star-portrait'),imr=image.getBoundingClientRect(),bounds=JSON.parse(stage.dataset.starPortraitBounds),textRect=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()},contained=(r,o,p)=>r.left>=o.left+p-1&&r.right<=o.right-p+1&&r.top>=o.top+3&&r.bottom<=o.bottom-3;return {title:title.textContent,hero:v.querySelector('.star-up-identity strong')?.textContent,tier:v.querySelector('.star-up-tier')?.textContent,stars:v.querySelector('.star-up-result-stars')?.getAttribute('aria-label'),newStars:v.querySelectorAll('.star-new').length,rows:[...v.querySelectorAll('[data-stat]')].map(e=>[e.dataset.stat,+e.dataset.before,+e.dataset.after]),portrait:v.querySelector('.reward-star-portrait')?.getAttribute('src'),alpha:bounds,alphaSafe:bounds.left>=0&&bounds.top>=0&&bounds.right<=bounds.width+1&&bounds.bottom<=bounds.height+1,alphaScale:(bounds.bottom-bounds.top)/bounds.height,imageRatioOk:Math.abs(imr.width/imr.height-image.naturalWidth/image.naturalHeight)<.02,textSafe:contained(textRect(title),tr,12)&&contained(textRect(name),ir,18)&&contained(textRect(tier),ir,12),cardColor:getComputedStyle(c).backgroundColor,frame:getComputedStyle(c).borderImageSource,plaque:getComputedStyle(title).backgroundImage,niche:getComputedStyle(stage).backgroundImage,cta:getComputedStyle(btn).backgroundImage,closeArt:getComputedStyle(x).backgroundImage,cardBounded:cr.top>=0&&cr.bottom<=innerHeight+1&&cr.left>=0&&cr.right<=innerWidth+1,buttons:br.width>=44&&br.height>=44&&xr.width>=44&&xr.height>=44,portraitBounds:sr.width>0&&sr.height>0&&sr.left>=cr.left&&sr.right<=cr.right+1&&tr.bottom<=sr.top+1,scrollWidth:c.scrollWidth,clientWidth:c.clientWidth,oldOverlay:!!document.getElementById('hvStarSuccess'),focus:v.contains(document.activeElement),motion:getComputedStyle(v.querySelector('.star-new')).animationName}})()`);
 const after=await page.evaluate(state(id));
 assert.equal(after.stars,before.stars+1);assert.equal((before.shards[id]||0)-(after.shards[id]||0),expectedCost);
 const shards={...before.shards,[id]:after.shards[id]};assert.deepEqual(after.shards,shards);assert.deepEqual(after.balances,before.balances);assert.equal(after.inventory,before.inventory);assert.equal(after.level,before.level);assert.equal(after.raw.spd,before.raw.spd);assert.equal(after.raw.mp,before.raw.mp);
 assert.ok(view.alphaSafe&&view.imageRatioOk&&view.textSafe,'alpha/text bounds '+JSON.stringify(view));
 assert.ok(view.alphaScale>=.55,'portrait too small '+JSON.stringify(view.alpha));
 assert.equal(view.title,'Thăng sao thành công');assert.equal(view.stars,before.stars+' sao lên '+after.stars+' sao');assert.equal(view.newStars,1);assert.equal(view.oldOverlay,false);assert.ok(view.cardBounded&&view.buttons&&view.portraitBounds&&view.focus&&view.scrollWidth<=view.clientWidth+1,JSON.stringify(view));
 assert.equal(view.cardColor,'rgb(65, 22, 14)');assert.ok(view.frame.includes('panel-wood.webp')&&view.plaque.includes('plaque.webp')&&view.niche.includes('item-niche.webp')&&view.cta.includes('btn-red.webp')&&view.closeArt.includes('back.webp'),JSON.stringify(view));
 assert.deepEqual(view.rows,['power','hp','atk','def'].map(k=>[k,before.shown[k],after.shown[k]]));
 assert.equal(view.tier,await page.evaluate(`heroTierLabel(DATA.heroes[${JSON.stringify(id)}].rarity)`));assert.equal(view.hero,await page.evaluate(`DATA.heroes[${JSON.stringify(id)}].name`));
 if(id==='be_an'){assert.equal(view.portrait,'assets/characters/be-an/avatar.webp');assert.ok(view.alpha.source.x>.1&&view.alpha.source.r<.95,'real transparent padding sampled');assert.ok(view.alphaScale>=.74,'Bé An prominent');}
 if(reduced)assert.equal(view.motion,'none');
 assert.equal(await page.evaluate(`Promise.all(['assets/ui/kit/ghd/panel-wood.webp','assets/ui/kit/ghd/plaque.webp','assets/ui/kit/ghd/btn-red.webp','assets/ui/kit/ghd/back.webp','assets/ui/shop/item-niche.webp'].map(src=>new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i.naturalWidth>0);i.onerror=()=>resolve(false);i.src=src;}))).then(a=>a.every(Boolean))`),true);
 // Capture the settled portrait and a second scrolled view when necessary.
 await page.evaluate('document.querySelector("#rewardVeil .rewardcard").scrollTop=0');await page.screenshot(join(out,prefix+'-star-up.png'));
 if(await page.evaluate('document.querySelector("#rewardVeil .rewardcard").scrollHeight>document.querySelector("#rewardVeil .rewardcard").clientHeight+2')){
   await page.evaluate('document.getElementById("rewardClose").scrollIntoView({block:"nearest"})');assert.ok(await page.evaluate('(()=>{const c=document.querySelector("#rewardVeil .rewardcard"),r=document.getElementById("rewardClose").getBoundingClientRect(),cr=c.getBoundingClientRect();return c.scrollTop>0&&r.top>=cr.top-1&&r.bottom<=cr.bottom+1&&r.bottom<=innerHeight+1})()'),'internal scroll exposes CTA');await page.screenshot(join(out,prefix+'-star-up-scrolled.png'));
 }
 // Backdrop is not a second action or a dismissal.
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:2,y:2,button:'left',clickCount:1});await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:2,y:2,button:'left',clickCount:1});
 assert.equal(await page.evaluate('document.getElementById("rewardVeil").classList.contains("show")'),true);
 if(dismiss==='escape'){await page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});}
 else{const sel=dismiss==='x'?'.star-up-close':'#rewardClose';await page.evaluate(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:"nearest"})`);await page.click(sel);}
 await page.wait('!document.getElementById("rewardVeil").classList.contains("show")');assert.deepEqual(await page.evaluate(state(id)),after);assert.equal(await page.evaluate('document.getElementById("rewardVeil").contains(document.activeElement)'),false);
 run.checks.push({prefix,dismiss,before,after,view});return after;
}
try{
 for(const [w,h,dismiss,reduced] of [[390,844,'continue',false],[320,740,'x',false],[320,568,'escape',true],[1280,800,'continue',false]]){
 const page=await browser.page(w,h,1);if(reduced)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await page.send('Page.navigate',{url:browser.origin+'/qa-star-ghd-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');
 await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);
 const prefix=w+'x'+h;
 try{
 const other=await page.evaluate(`(()=>{P.heroes.be_an.owned=true;P.heroes.be_an.stars=5;P.shards.be_an=99;const id=Object.keys(DATA.heroes).find(id=>id!=='be_an'&&['s','sr'].includes(String(DATA.heroes[id].rarity).toLowerCase())&&!(typeof isRetiredHero==='function'&&isRetiredHero(id)));if(!id)throw Error('No real S/SR hero');P.heroes[id]={...P.heroes[id],owned:true,level:1,stars:1};delete P.heroes[id].rarityStarsVersion;P.shards[id]=20;P.staminaTickAt=Date.now();persist();return id})()`);
 await selectHero(page,'be_an');assert.equal(await page.evaluate('document.getElementById("stBtn").disabled'),true);assert.equal(await page.evaluate('document.getElementById("stBtn").textContent'),'Chưa đủ mảnh');const insuff=await page.evaluate(state('be_an'));assert.equal(insuff.shards.be_an,99);await page.evaluate('document.querySelector("#stBtn").scrollIntoView({block:"center"})');await page.click('#stBtn');assert.deepEqual(await page.evaluate(state('be_an')),insuff);assert.equal(await page.evaluate('document.getElementById("rewardVeil").classList.contains("show")'),false);
 await page.evaluate('document.querySelector("#hvHeroDetailRoot .vc-detail-sheet").close();P.shards.be_an=100;persist()');
 const after=await starClaim(page,'be_an',100,prefix+'-be-an',dismiss,reduced);
 assert.equal(after.shards.be_an,0);assert.equal(after.stars,6);
 await selectHero(page,'be_an');assert.equal(await page.evaluate('document.getElementById("stBtn").disabled'),true);assert.equal(await page.evaluate('document.getElementById("stBtn").textContent'),'Đã tối đa');await page.evaluate('document.querySelector("#stBtn").scrollIntoView({block:"center"})');await page.click('#stBtn');assert.deepEqual(await page.evaluate(state('be_an')),after);assert.equal(await page.evaluate('document.getElementById("rewardVeil").classList.contains("show")'),false);await page.evaluate('document.querySelector("#hvHeroDetailRoot .vc-detail-sheet").close()');
 await page.send('Page.reload',{});await boot(page);assert.deepEqual(await page.evaluate(state('be_an')),after,prefix+' reload persists exact upgrade');
 const otherAfter=await starClaim(page,other,20,prefix+'-other','continue',reduced);assert.equal(otherAfter.stars,2);assert.equal(otherAfter.shards[other],0);
 // Regression: generic receipt keeps its distinct carved skin and real daily reward.
 await page.evaluate("navTo('daily');P.daily.activityPoints=80;P.daily.actClaimed=[];persist();renderDaily()");const gems=await page.evaluate('P.gems');await page.evaluate('document.querySelector("#hvDailyRoot [data-daily-act=\\\"80\\\"]").scrollIntoView({block:"center"})');await page.click('#hvDailyRoot [data-daily-act="80"]');await settled(page,'receipt');assert.equal(await page.evaluate('P.gems'),gems+50);assert.ok(await page.evaluate('getComputedStyle(document.getElementById("rewardClose")).backgroundImage.includes("btn-red.webp")'));await page.screenshot(join(out,prefix+'-generic-receipt.png'));await page.click('#rewardClose');assert.equal(await page.evaluate('P.gems'),gems+50);
 }catch(err){run.checks.push({prefix,error:String(err),state:await page.evaluate(`({screen:ST.screen,id:ST._heroDetailId,detail:document.getElementById('hvHeroDetailRoot')?.className,sheet:!!document.querySelector('.vc-detail-sheet[open]'),veil:document.getElementById('rewardVeil')?.className,text:document.body.innerText.slice(0,1200)})`).catch(()=>null)});await page.screenshot(join(out,prefix+'-failure.png')).catch(()=>{});throw err;}finally{await page.close();}
 }
}finally{writeFileSync(join(out,'report.json'),JSON.stringify(run,null,2));await browser.close();}
