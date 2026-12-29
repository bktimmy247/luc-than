// Actual native paint/decode proof in a mirrored 12-unit roster; every sourceId
// is the same authored hero on both teams. No real account modifications.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const out='evidence/four-canonical-vfx';mkdirSync(out,{recursive:true});
const ids=['can_hon_phan_quan','lang_nguyet','nguyet_diep','xich_nhat_dao_dong'];
const hits={can_hon_phan_quan:2840,lang_nguyet:4510,nguyet_diep:4400,xich_nhat_dao_dong:2500};
const prefix={can_hon_phan_quan:'vfx-judgement-',lang_nguyet:'vfx-ult-v8-',nguyet_diep:'vfx-ult-nd-',xich_nhat_dao_dong:'vfx-ult-v8-'};
const slug=id=>id.replaceAll('_','-');
const ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const unit=(id,sourceId,team,slot,speed)=>({id,sourceId,name:sourceId,team,slot,hp:300000,atk:2200,def:80,speed,accuracy:10000,evasion:0,crit:0,energy:20,level:30,stars:6,rarity:5});
const teams={player:[...ids,'khaos','tieu_linh'],enemy:[...ids,'thiet_thi_ma_quan','khiet_dan']};
const heroes=Object.entries(teams).flatMap(([team,keys])=>keys.map((k,i)=>unit((team==='player'?'p-':'e-')+k,k,team,i,200-i)));
const install=`(()=>{window.__HV_TURN_HOLD=true;const original=CanvasRenderingContext2D.prototype.drawImage;window.__actualPaint={};CanvasRenderingContext2D.prototype.drawImage=function(img,...args){const src=img?.currentSrc||img?.src||'';if(typeof src==='string'&&src.includes('/assets/vfx/'))window.__actualPaint[src]=(window.__actualPaint[src]||0)+1;return original.call(this,img,...args);};})();`;
const br=await startBrowser(),report={revision:process.env.GITHUB_SHA,scope:'Actual legal first casts in fresh mirrored 12-unit battles; hold native next-turn entry before opening to prevent cancellation/CC from previous forced cast. Both sides, iPhone UA and standard Chrome; sequential mixed stress separately covered by Approved Four QA.',cases:[]};
try{
 for(const [ios,speed,w,h,dpr] of [[false,1,390,844,2],[true,3,320,568,3]]){
  const row={ios,speed,w,h,casts:[],errors:[],missing:[]};report.cases.push(row);
  for(const side of ['p-','e-'])for(const id of ids){
  const actor=side+id,cast={actor,id,speed,side,ready:false,peak:0,pinPeak:0,paint:{}};row.casts.push(cast);
  const p=await br.page(w,h,dpr);
  try{
   if(ios){await p.send('Network.setUserAgentOverride',{userAgent:ua,platform:'iPhone'});await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});}
   await p.send('Page.addScriptToEvaluateOnNewDocument',{source:install});
   const session='canonical-vfx-'+(ios?'ios':'chrome')+'-'+actor,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:session,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
   await p.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(250);
   await p.evaluate('sessionStorage.setItem('+JSON.stringify('hvBattleConfig:'+session)+','+JSON.stringify(JSON.stringify(cfg))+')');
   await p.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
   await p.wait('!!window.__HON_VIET__&&__HON_VIET__.getUnits().length===12',90000);
   await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',90000);
   await p.evaluate('(()=>{if(__HON_VIET__.getState().mode!=="battle")__HON_VIET__.start();if(__HON_VIET__.getState().auto)__HON_VIET__.toggleAuto();})()');
   await p.wait('__HON_VIET__.getState().mode==="battle"',30000);
   for(let j=0;j<5&&Number(await p.evaluate('__HON_VIET__.getState().speed'))!==speed;j++)await p.evaluate('document.getElementById("speedButton")?.click()');
   assert.equal(Number(await p.evaluate('__HON_VIET__.getState().speed')),speed);
   cast.opening=await p.evaluate('(()=>{const s=__HON_VIET__.getState();return {currentId:s.currentId,actionCount:s.actionCount,hold:window.__HV_TURN_HOLD};})()');
   assert.equal(cast.opening.hold,true,actor+' hold not installed');assert.equal(cast.opening.actionCount,0,actor+' unexpected opening action');assert.equal(cast.opening.currentId,null,actor+' unexpected opening turn');
   row.roster=await p.evaluate('__HON_VIET__.getUnits().map(u=>({id:u.id,sourceId:u.sourceId,team:u.team}))');
   for(const id of ids){const found=row.roster.filter(x=>x.sourceId==='hero_splus_'+id);assert.equal(found.length,2,id+' canonical source copies');assert.deepEqual(found.map(x=>x.team).sort(),['enemy','player']);}
   const budget=await p.evaluate('__HV_NATIVE_ATLAS_CACHE.inspect().configuredMaxBytes');if(row.budget==null)row.budget=budget;assert.equal(budget,row.budget);
   cast.before=await p.evaluate('__HON_VIET__.getUnits().find(x=>x.id==='+JSON.stringify(actor)+')');assert.ok(cast.before?.hp>0,actor+' actor must be alive');assert.ok(!(cast.before.statuses||[]).some(s=>['stun','fear','silence','confusion','confuse','sleep','freeze'].includes(s.type)),actor+' unexpected pre-cast disable');
    await p.evaluate('(()=>{window.__actualPaint={};window.__done=0;window.__res=null;__HON_VIET__.qaForceAuthoredAction('+JSON.stringify(actor)+',"ultimate").then(r=>{__res=r;__done=1},e=>{__res=String(e);__done=-1})})()');
    let shot=false;
    for(let i=0;i<800;i++){
     const q=await p.evaluate('(()=>{const a=__HV_AUTHORED_QA().actions.find(x=>x.actor==='+JSON.stringify(actor)+'&&x.kind==="ultimate"),c=__HV_NATIVE_ATLAS_CACHE.inspect();return {done:__done,res:__res,age:a?.age??-1,preflight:a?.preflight??null,judgement:a?.judgement??null,bytes:c.bytes,max:c.maxBytes,pins:c.pinnedKeys.length,timeout:window.__HV_AUTHORED_LAST_TIMEOUT??null};})()');
     cast.peak=Math.max(cast.peak,q.bytes);cast.pinPeak=Math.max(cast.pinPeak,q.pins);assert.ok(q.bytes<=q.max,'over budget');assert.equal(q.max,row.budget,'cast changed native memory limit');
     if(q.preflight){cast.preflight=q.preflight;cast.ready||=q.preflight.ready;}
     if(q.judgement){cast.judgement={...q.judgement};}
     if(q.timeout)cast.timeout=q.timeout;
     if(!shot&&q.age>=hits[id]&&q.age<hits[id]+450){await p.screenshot(out+'/'+(ios?'ios':'chrome')+'-'+actor+'.png').catch(()=>{});shot=true;}
     if(q.done){cast.result=q.res;break;}await sleep(35);
    }
    const all=await p.evaluate('window.__actualPaint');
    cast.paint=Object.fromEntries(Object.entries(all).filter(([src])=>src.includes('/'+slug(id)+'/')&&src.includes(prefix[id])));
    const seen=Object.values(cast.paint).reduce((a,b)=>a+b,0);
    cast.trace=await p.evaluate('__HV_AUTHORED_QA().log');
    console.log('CANONICAL_VFX_DIAGNOSTIC '+JSON.stringify({ios,budget:row.budget,...cast}));
    assert.equal(cast.result,true,actor+' did not finish');assert.equal(cast.ready,true,actor+' incomplete cold preflight');assert.ok(cast.pinPeak>0,actor+' page lease missing');assert.ok(seen>10,actor+' did not actually paint new atlas');
    if(id==='can_hon_phan_quan'){assert.ok(cast.judgement?.active&&!cast.judgement?.legacy&&cast.judgement.balance>3,actor+' reverted to old judgement');}
    console.log('CANONICAL_VFX_CAST '+JSON.stringify({ios,budget:row.budget,...cast}));
   row.errors.push(...p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.text||'exception'));
   row.missing.push(...p.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&e.params.response.url.includes('/assets/')).map(e=>e.params.response.url));
   assert.deepEqual(row.errors,[]);assert.deepEqual(row.missing,[]);
  }finally{await p.close();}
  }
  assert.equal(row.casts.length,8);row.ok=true;
 }
}finally{writeFileSync(out+'/report.json',JSON.stringify(report,null,2));await br.close();}
console.log('CANONICAL_VFX_VERIFIED '+JSON.stringify(report.cases.map(c=>({ios:c.ios,speed:c.speed,casts:c.casts.length,budget:c.budget,peak:Math.max(...c.casts.map(x=>x.peak))}))));
