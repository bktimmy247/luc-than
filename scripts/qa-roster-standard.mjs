import {startBrowser} from './qa-battle-readiness-browser.mjs';
const browser=await startBrowser(),runs=[];
const sizeOnly=process.argv.includes('--size-only');
const ids=['luc_anh','dinh_loi','ong_hang_pho','thay_mo','hero_splus_linh_dong','hero_splus_bach_dien','hero_splus_ky_van','hero_splus_tieu_phong','lac_yen','cung_thu_tre','co_dao_ganh_hoi','phong_tu','thuy_nuong_roi_nuoc','hong_lien_dao_nuong','thach_quyen','to_diep'];
let roster={};
const unit=(sourceId,team,slot)=>({...roster[sourceId],id:team+'-'+slot,sourceId,team,slot,hp:99999999,atk:220,def:80,speed:100,accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6});
try{
 const catalog=await browser.page();try{await catalog.send('Page.navigate',{url:browser.origin+'/'});await catalog.wait('typeof DATA!=="undefined"&&typeof inferArchetype==="function"');roster=await catalog.evaluate(`Object.fromEntries(${JSON.stringify(ids)}.map(id=>{const def=DATA.heroes[id.replace(/^hero_splus_/,'')]||DATA.heroes[id];if(!def)throw Error('Missing real roster '+id);const archetype=inferArchetype(def);return [id,{name:def.name,archetype,weapon:({guardian:'shield',ranger:'bow',healer:'fan',striker:'gauntlet',duelist:'sword',mystic:'staff'})[archetype]||'sword'}];}))`);}finally{await catalog.close();}
 for(const [width,height] of [[390,844],[1280,800]])for(let offset=0;offset<ids.length;offset+=6){
 const page=await browser.page(width,height,1),run={width,offset,actions:[]};runs.push(run);
 try{
 const batch=ids.slice(offset,offset+6);while(batch.length<6)batch.push(ids.find(id=>!batch.includes(id)));
 const config={referenceSimple:true,timingScale:1,heroes:[...batch.map((id,i)=>unit(id,'player',i)),...ids.slice(8,14).map((id,i)=>unit(id,'enemy',i))]};
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.name='hvBattleConfig:'+encodeURIComponent(${JSON.stringify(JSON.stringify(config))});`});
 await page.send('Page.navigate',{url:browser.origin+'/battle.html?qaPhase01=1'});await page.wait('!!window.__HV_ROSTER_PACE&&__HON_VIET__.getUnits().length===12');await page.click('#startBattle');await page.wait('__HON_VIET__.getState().mode==="battle"');
 if(sizeOnly){if(await page.evaluate('__HON_VIET__.getState().auto'))await page.click('#autoButton');await new Promise(resolve=>setTimeout(resolve,1600));}
 for(const speed of (sizeOnly?[]:width===390?[1,2,3]:[1])){
 while(await page.evaluate('__HON_VIET__.getState().speed')!==speed)await page.click('#speedButton');
 for(let i=0;i<Math.min(6,ids.length-offset);i++)for(const action of ['basic','ultimate']){
 const row={hero:batch[i],speed,action};run.actions.push(row);
 const before=await page.evaluate('__HV_BATTLE_PHASE1_TRACE.events().filter(e=>e.type==="action:start").map(e=>e.actionId)');
 const fresh=`e=>e.type==='action:start'&&e.actorId==='player-${i}'&&e.skillId==='${action}'&&!${JSON.stringify(before)}.includes(e.actionId)`;
 await page.evaluate(`void(window.__paceCast=__HON_VIET__.qaForceAuthoredAction('player-${i}','${action}'))`);
 await page.wait(`__HV_BATTLE_PHASE1_TRACE.events().some(${fresh})`,20000);
 const actionId=await page.evaluate(`__HV_BATTLE_PHASE1_TRACE.events().find(${fresh}).actionId`);
 await page.wait(`__HV_BATTLE_PHASE1_TRACE.events().some(e=>e.actionId===${JSON.stringify(actionId)}&&e.type==='action:complete')`,25000);
 row.trace=await page.evaluate(`__HV_BATTLE_PHASE1_TRACE.events().filter(e=>e.actionId===${JSON.stringify(actionId)}).map(e=>({type:e.type,at:e.at}))`);
 row.elapsedMs=row.trace.at(-1).at-row.trace[0].at;
 const budget=action==='ultimate'?2700:900;
 row.ok=row.trace.some(e=>e.type==='marker:impact')&&row.elapsedMs>=budget/speed-150&&row.elapsedMs<=(budget+1600)/speed+200;
 if(!row.ok)throw Error('Missing impact or cast exceeded its budget plus approach/return allowance: '+batch[i]+' '+row.elapsedMs+'ms');
 }
 }
 const shot=await page.send('Page.captureScreenshot',{format:'jpeg',quality:65});console.log('ROSTER_IMAGE:'+width+'-'+offset+':'+shot.data);
 run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.exception?.description||e.params.exceptionDetails.text);
 run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>e.params.response.url);
 run.ok=run.actions.every(a=>a.ok)&&!run.exceptions.length&&!run.assetErrors.length;
 }catch(e){run.ok=false;run.error=String(e.stack||e);run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.exception?.description||e.params.exceptionDetails.text);try{run.failure=await page.evaluate('({pace:!!window.__HV_ROSTER_PACE,game:!!window.__HON_VIET__,units:window.__HON_VIET__?.getUnits().length,text:document.body.innerText.slice(0,500)})');}catch{} }finally{await page.close();}
}}finally{await browser.close();}
console.log('ROSTER_REPORT:'+JSON.stringify({revision:process.env.GITHUB_SHA,scope:sizeOnly?'size-only':'pace-and-size',runs,ok:runs.every(r=>r.ok)}));if(runs.some(r=>!r.ok))process.exitCode=1;
