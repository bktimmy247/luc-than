import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const out=resolve('evidence/campaign-popup');
mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-campaign-popup-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),report={revision:process.env.GITHUB_SHA||'local',scope:'Real built local guest campaign screen; four native dialogs; isolated elapsed-time and checkpoint fixtures only, no gameplay patch, real AFK reward settlement, Chromium not physical iPhone.',runs:[]};
const root='#hvCampaignScene';
const current='!!document.querySelector("#hvCampaignScene:not([hidden])")&&!document.querySelector("#hvCampMap:not([hidden])")';
const snapshot='(()=>({gold:P.gold,tinh:P.tinh,hoat:P.hoat,xp:P.hvPlayerProgress?.xp||0,claimCount:P.hvAfkChest?.claimCount||0,revision:P.revision,stage:P.campaignStages?.[0],unlocked:[...P.unlockedChapters]}))()';
const expect=(ok,message)=>{if(!ok)throw Error(message);};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function boot(page){
 await page.wait('!!document.getElementById("hvLoginContinue")',60000);
 if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){
   await page.click('#hvLoginContinue');
   await page.wait('document.getElementById("hvLoginRoot").hidden',45000);
 }
 await waitBootReady(page);
}
async function tap(page,selector,minTouch=false,allowDisabled=false){
 const q=JSON.stringify(selector);
 await page.wait(`(()=>{const e=document.querySelector(${q});return !!e&&e.getBoundingClientRect().width>0;})()`,30000);
 await page.evaluate(`document.querySelector(${q}).scrollIntoView({block:'nearest',inline:'nearest'})`);
 await page.wait(`(()=>{const e=document.querySelector(${q}),r=e?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})()`,30000);
 const b=await page.evaluate(`(()=>{const e=document.querySelector(${q}),r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,inBounds:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,disabled:e.disabled};})()`);
 expect(!minTouch||b.w>=44&&b.h>=44&&b.inBounds,'popup control is clipped or <44px: '+selector+JSON.stringify(b));
 expect(allowDisabled||!b.disabled,'control disabled: '+selector);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:b.x,y:b.y,button:'left',clickCount:1});
 await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:b.x,y:b.y,button:'left',clickCount:1});
 return b;
}
async function open(page,action,modal){
 await tap(page,action==='open-chest'?root+' .cs-chest-fab':root+' [data-scene-action="'+action+'"]');
 await page.wait(`!!document.querySelector(${JSON.stringify(root+' '+modal+'[open]')})`,20000);
 await pause(320);
 const info=await page.evaluate(`(()=>{const d=document.querySelector(${JSON.stringify(root+' '+modal)}),r=d.getBoundingClientRect(),h=d.querySelector('h2'),c=d.querySelector('.cs-sheet-close'),hr=h.getBoundingClientRect(),cr=c.getBoundingClientRect();return {title:h.textContent,w:r.width,h:r.height,x:r.x,y:r.y,within:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:d.scrollWidth,clientWidth:d.clientWidth,scrollHeight:d.scrollHeight,clientHeight:d.clientHeight,focus:d.contains(document.activeElement),headerFit:hr.right<=cr.left+1&&h.scrollWidth<=h.clientWidth+1&&h.scrollHeight<=h.clientHeight+1,close:{w:cr.width,h:cr.height,hit:c.contains(document.elementFromPoint(cr.x+cr.width/2,cr.y+cr.height/2))}}})()`);
 expect(info.within&&info.scrollWidth<=info.clientWidth+1&&info.headerFit&&info.focus&&info.close.w>=44&&info.close.h>=44&&info.close.hit,'dialog clipping, focus, title or close issue: '+JSON.stringify(info));
 return info;
}
async function close(page,action){
 await tap(page,root+' dialog[open] [data-scene-action="'+action+'"]',true);
 await page.wait('!document.querySelector("#hvCampaignScene dialog[open]")',20000);
 expect(await page.evaluate(current),'closed dialog left campaign');
}
async function escapeClose(page){
 await page.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
 await page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
 await page.wait('!document.querySelector("#hvCampaignScene dialog[open]")',20000);
 expect(await page.evaluate(current),'Escape left campaign');
}
async function verifyImages(page,modal){
 const q=JSON.stringify(root+' '+modal);
 await page.wait(`[...document.querySelectorAll(${q}+' img')].every(i=>i.complete&&i.naturalWidth>0)`,30000);
 return await page.evaluate(`[...document.querySelectorAll(${q}+' img')].map(i=>({src:i.getAttribute('src'),w:i.naturalWidth,h:i.naturalHeight}))`);
}
async function readChest(page){
 return await page.evaluate(`(()=>{const d=document.querySelector('#hvCampaignScene .cs-chest-sheet'),p=d.querySelector('progress');return{time:d.querySelector('time').textContent,cap:p.max,value:p.value,aria:p.getAttribute('aria-valuetext'),status:d.querySelector('[data-afk-status]').textContent,xp:d.querySelector('[data-afk-player-xp]').textContent,disabled:d.querySelector('[data-hv-afk-claim]').disabled,ctaBackground:getComputedStyle(d.querySelector('[data-hv-afk-claim]')).backgroundImage,rewards:Object.fromEntries([...d.querySelectorAll('[data-afk-amount]')].map(e=>[e.dataset.afkAmount,Number(e.textContent.replaceAll('.',''))])),assets:[...d.querySelectorAll('.cs-popup-rewards img')].map(i=>i.getAttribute('src'))}})()`);
}
const expectedAssets=['assets/items/materials/gold.png','assets/items/materials/tinh-luc.png','assets/items/materials/hoat-luc.png'];
async function receipt(page){
 await page.wait('!!document.querySelector("#hvCampaignScene .cs-receipt[open]")',30000);await pause(300);await verifyImages(page,'.cs-receipt');
 return page.evaluate(`(()=>{const d=document.querySelector('#hvCampaignScene .cs-receipt'),h=d.querySelector('h2'),c=d.querySelector('.cs-sheet-close'),r=d.getBoundingClientRect(),cr=c.getBoundingClientRect();return{title:h.textContent,focus:d.contains(document.activeElement),within:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,scrollWidth:d.scrollWidth,clientWidth:d.clientWidth,close:{w:cr.width,h:cr.height},ctaBackground:getComputedStyle(d.querySelector('.cs-popup-cta')).backgroundImage,loot:[...d.querySelectorAll('[data-claim-receipt]>div')].map(e=>({label:e.querySelector('small').textContent,value:e.querySelector('b').textContent,icon:e.querySelector('img')?.getAttribute('src')||'EXP'}))}})()`);
}
async function enterCampaign(page){
 if(!await page.evaluate(current)){
  if(!await page.evaluate('!!document.querySelector("#hvCampMap:not([hidden])")'))await tap(page,'#hubScreen [data-art-go="campaign"]');
  await page.wait('!!document.querySelector("#hvCampMap:not([hidden])") || ('+current+')',60000);
  if(await page.evaluate('!!document.querySelector("#hvCampMap:not([hidden])")'))await tap(page,'#hvCampMap [data-cm-go]');
 }
 await page.wait(current,60000);
 await page.wait('!!P.hvAfkChest&&!!P.hvPlayerProgress',20000);
}
try{
 for(const viewport of [[390,844],[320,740],[320,568],[1280,800]]){
 const name=viewport.join('x'),run={name,viewport,errors:[],screenshots:[]};report.runs.push(run);
 const page=await browser.page(...viewport,1);
 const shot=async label=>{const file=name+'-'+label+'.png';await page.screenshot(join(out,file));run.screenshots.push(file);};
 try{
  await page.send('Page.navigate',{url:browser.origin+'/qa-campaign-popup-reset.html'});
  await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});await boot(page);await enterCampaign(page);
  const before=await page.evaluate(snapshot);expect(before.claimCount===0,'guest not reset');
  // Same real current map data shown in both thumbnail and popup (no changes to world/camera).
  run.map=await open(page,'open-map','.cs-map-sheet');
  await verifyImages(page,'.cs-map-sheet');
  await page.wait('!!document.querySelector("#hvCampaignScene .cs-map-sheet [data-map-viewport]")?.style.width',10000);
  run.mapAlignment=await page.evaluate(`(()=>{const mini=document.querySelector('#hvCampaignScene .cs-minimap .cs-map-art'),full=document.querySelector('#hvCampaignScene .cs-map-sheet .cs-map-art'),data=e=>({src:e.querySelector('img').getAttribute('src'),party:e.querySelector('[data-map-party]').style.cssText,viewport:e.querySelector('[data-map-viewport]').style.cssText,ratio:e.clientWidth/e.clientHeight});return{mini:data(mini),full:data(full)}})()`);
  expect(run.map.title==='Đường hành quân'&&run.mapAlignment.mini.src===run.mapAlignment.full.src&&run.mapAlignment.mini.party===run.mapAlignment.full.party&&run.mapAlignment.mini.viewport===run.mapAlignment.full.viewport&&Math.abs(run.mapAlignment.full.ratio-.5625)<.02,'map/camera alignment changed');
  await shot('map');await close(page,'close-map');
  run.stages=await open(page,'open-stages','.cs-stages-sheet');
  const stageData=`(()=>{const d=document.querySelector('#hvCampaignScene .cs-stages-sheet'),li=[...d.querySelectorAll('ol li')];return{title:d.querySelector('[data-scene-stage-chapter]').textContent,items:li.map(e=>({text:e.textContent,number:e.querySelector('strong')?.textContent,aria:e.getAttribute('aria-label'),current:e.getAttribute('aria-current'),class:e.className,check:!!e.querySelector('.cs-stage-check')&&(()=>{const k=e.querySelector('.cs-stage-check'),r=k.getBoundingClientRect(),v=getComputedStyle(k);return r.width>0&&r.height>0&&v.display!=='none'&&v.visibility==='visible'})()})),buttons:d.querySelectorAll('ol button').length}})()`;
  run.initialStages=await page.evaluate(stageData);
  expect(run.initialStages.items.length===18&&run.initialStages.items[0].current==='step'&&run.initialStages.items.slice(1).every(i=>i.class==='is-locked')&&run.initialStages.buttons===0&&run.initialStages.title.includes('Chương 1'),'initial stages inaccurate');
  await shot('stages-initial');await escapeClose(page);
  // An elapsed-time-only fixture: let the actual domain accrue and claim, never inject rewards or receipt.
  const claimResults=[];
  for(const [label,seconds,reward,exp] of [['one-hour',3600,[60,1,1],240],['full',18*3600,[900,15,15],3600]]){
   await page.evaluate(`(()=>{const s=P.hvAfkChest;if(!s||s.capSeconds!==54000)throw Error('invalid chest cap');P.hvAfkChest={...s,storedSeconds:0,pendingReward:{},rewardRemainder:{},lastAccruedAt:Date.now()-${seconds}*1000};P.hvPlayerProgress.afkRemainder=0;if(!persist())throw Error('fixture persistence failed');return true})()`);
   const row={label,before:await page.evaluate(snapshot),dialog:await open(page,'open-chest','.cs-chest-sheet')};claimResults.push(row);
   await verifyImages(page,'.cs-chest-sheet');
   await page.wait(`!document.querySelector('#hvCampaignScene [data-hv-afk-claim]').disabled&&Number(document.querySelector('#hvCampaignScene .cs-chest-sheet [data-afk-amount="gold"]').textContent.replaceAll('.',''))===${reward[0]}`,10000);
   row.chest=await readChest(page);
   expect(row.dialog.title==='Rương treo máy'&&row.chest.cap===54000&&row.chest.ctaBackground.includes('btn-red.webp')&&row.chest.rewards.gold===reward[0]&&row.chest.rewards.tinh===reward[1]&&row.chest.rewards.hoat===reward[2]&&row.chest.xp==='+'+Number(exp).toLocaleString('vi-VN')+' EXP'&&JSON.stringify(row.chest.assets)===JSON.stringify(expectedAssets),'live reward icon/value mismatch: '+JSON.stringify(row.chest));
   if(label==='full')expect(row.chest.value===54000&&row.chest.time==='15:00:00'&&row.chest.status.includes('Rương đã đầy'),'15 hour cap not displayed');
   await shot('chest-'+label);
   row.claimButton=await tap(page,root+' .cs-chest-sheet [data-hv-afk-claim]',true);
   row.receipt=await receipt(page);await shot('receipt-'+label);
   expect(row.receipt.title==='Đã nhận thưởng'&&row.receipt.within&&row.receipt.focus&&row.receipt.close.w>=44&&row.receipt.close.h>=44&&row.receipt.scrollWidth<=row.receipt.clientWidth+1&&row.receipt.loot.length===4&&row.receipt.ctaBackground.includes('btn-red.webp'),'receipt layout/controls invalid');
   const expectedLoot=[['Vàng',reward[0],expectedAssets[0]],['Tinh Lực',reward[1],expectedAssets[1]],['Hoạt Lực',reward[2],expectedAssets[2]],['EXP',exp,'EXP']];
   expect(row.receipt.loot.every((l,i)=>l.label===expectedLoot[i][0]&&l.value==='+'+Number(expectedLoot[i][1]).toLocaleString('vi-VN')&&l.icon===expectedLoot[i][2]),'real receipt amount/icon mismatch '+JSON.stringify(row.receipt.loot));
   row.after=await page.evaluate(snapshot);
   expect(row.after.gold-row.before.gold===reward[0]&&row.after.tinh-row.before.tinh===reward[1]&&row.after.hoat-row.before.hoat===reward[2]&&row.after.xp-row.before.xp===exp&&row.after.claimCount===row.before.claimCount+1,'AFK settlement did not match receipt');
   if(label==='one-hour'){await tap(page,root+' .cs-receipt .cs-popup-cta',true);await page.wait('!document.querySelector("#hvCampaignScene dialog[open]")');}
   else await close(page,'close-receipt');
   await open(page,'open-chest','.cs-chest-sheet');await page.wait('document.querySelector("#hvCampaignScene [data-hv-afk-claim]").disabled',10000);
   row.disabledRepeat=await tap(page,root+' .cs-chest-sheet [data-hv-afk-claim]',true,true);expect(row.disabledRepeat.disabled,'second claim not disabled');
   await close(page,'close-chest');row.afterRepeat=await page.evaluate(snapshot);
   expect(['gold','tinh','hoat','xp','claimCount'].every(k=>row.afterRepeat[k]===row.after[k]),'duplicate click changed balance');
   await page.send('Page.reload',{ignoreCache:false});await boot(page);
   row.reload=await page.evaluate(snapshot);expect(['gold','tinh','hoat','xp','claimCount'].every(k=>row.reload[k]===row.after[k]),'reload altered reward/receipt');await enterCampaign(page);
  }
  run.claims=claimResults;
  // Existing chapter checkpoint only: simulate already-cleared stages in this isolated guest, not unlock other features.
  await page.evaluate(`(()=>{P.campaignStages={...P.campaignStages,0:2};P.hvPlayerProgress.clears=[...new Set([...P.hvPlayerProgress.clears,'0:0','0:1'])];if(!persist())throw Error('checkpoint fixture failed');return true})()`);
  await tap(page,root+' [data-scene-nav="hub"]');await page.wait('document.getElementById("hvCampaignScene").hidden');await enterCampaign(page);
  await open(page,'open-stages','.cs-stages-sheet');run.progressedStages=await page.evaluate(stageData);
  expect(run.progressedStages.items.length===18&&run.progressedStages.items.slice(0,2).every(i=>i.class==='is-complete'&&i.check)&&run.progressedStages.items[2].current==='step'&&run.progressedStages.items.slice(3).every(i=>i.class==='is-locked')&&run.progressedStages.items[17].text.includes('Thủ lĩnh')&&run.progressedStages.buttons===0,'progressed checkpoint display inaccurate');
  await shot('stages-progressed');await close(page,'close-stages');
  run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
  run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
  expect(!run.exceptions.length&&!run.assetErrors.length,'runtime/asset errors');run.ok=true;
 }catch(error){run.ok=false;run.errors.push(String(error.stack||error));try{await shot('failure');run.failure=await page.evaluate('({route:ST.screen,dialog:document.querySelector("#hvCampaignScene dialog[open]")?.className,stage:P.campaignStages,claim:P.hvAfkChest,focus:document.activeElement?.outerHTML.slice(0,200)})');}catch{}}
 finally{await page.close();}
 }
}finally{report.ok=report.runs.length===4&&report.runs.every(r=>r.ok);writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));console.log('CAMPAIGN_POPUP_REPORT '+JSON.stringify(report));await browser.close();}
if(!report.ok)process.exitCode=1;
