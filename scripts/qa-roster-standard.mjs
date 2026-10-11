import {startBrowser} from './qa-battle-readiness-browser.mjs';
const browser=await startBrowser(),runs=[];
const ids=['luc_anh','dinh_loi','ong_hang_pho','thay_mo','hero_splus_linh_dong','hero_splus_bach_dien','hero_splus_ky_van','hero_splus_tieu_phong','lac_yen','cung_thu_tre','co_dao_ganh_hoi','phong_tu','thuy_nuong_roi_nuoc','hong_lien_dao_nuong','thach_quyen','to_diep'];
const unit=(sourceId,team,slot)=>({id:team+'-'+slot,sourceId,team,slot,name:sourceId,hp:99999999,atk:220,def:80,speed:100,accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6});
try{for(const [width,height] of [[390,844],[1280,800]])for(let offset=0;offset<ids.length;offset+=6){
 const page=await browser.page(width,height,1),run={width,offset,actions:[]};runs.push(run);
 try{
 const batch=ids.slice(offset,offset+6);while(batch.length<6)batch.push(ids.find(id=>!batch.includes(id)));
 const config={referenceSimple:true,timingScale:1,heroes:[...batch.map((id,i)=>unit(id,'player',i)),...ids.slice(8,14).map((id,i)=>unit(id,'enemy',i))]};
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.name='hvBattleConfig:'+encodeURIComponent(${JSON.stringify(JSON.stringify(config))});`});
 await page.send('Page.navigate',{url:browser.origin+'/battle.html?qaPhase01=1'});await page.wait('!!window.__HV_ROSTER_PACE&&__HON_VIET__.getUnits().length===12');await page.click('#startBattle');await page.wait('__HON_VIET__.getState().mode==="battle"');
 for(const speed of (width===390?[1,2,3]:[1])){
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
 row.ok=row.trace.some(e=>e.type==='marker:impact');
 if(!row.ok)throw Error('Missing impact '+batch[i]);
 }
 }
 const shot=await page.send('Page.captureScreenshot',{format:'jpeg',quality:65});console.log('ROSTER_IMAGE:'+width+'-'+offset+':'+shot.data);
 run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.exception?.description||e.params.exceptionDetails.text);
 run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>e.params.response.url);
 run.ok=run.actions.every(a=>a.ok)&&!run.exceptions.length&&!run.assetErrors.length;
 }catch(e){run.ok=false;run.error=String(e.stack||e);run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails.exception?.description||e.params.exceptionDetails.text);try{run.failure=await page.evaluate('({pace:!!window.__HV_ROSTER_PACE,game:!!window.__HON_VIET__,units:window.__HON_VIET__?.getUnits().length,text:document.body.innerText.slice(0,500)})');}catch{} }finally{await page.close();}
}}finally{await browser.close();}
console.log('ROSTER_REPORT:'+JSON.stringify({revision:process.env.GITHUB_SHA,runs,ok:runs.every(r=>r.ok)}));if(runs.some(r=>!r.ok))process.exitCode=1;
