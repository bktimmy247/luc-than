// Owner-approved four ultimates, paired 12-unit mixed-roster QA. No production state changes.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const STEP=1000/60;
const FC=`(()=>{const rp=performance.now.bind(performance),rst=window.setTimeout.bind(window),rct=window.clearTimeout.bind(window),rraf=window.requestAnimationFrame.bind(window),rd=Date.now;
let fr=false,now=0,id=1e8,ts=new Map(),rafs=new Map();const d0=rd()-rp();performance.now=()=>fr?now:rp();Date.now=()=>d0+performance.now();
window.setTimeout=(f,ms,...a)=>{if(!fr)return rst(f,ms,...a);const i=++id;ts.set(i,{at:now+Math.max(0,+ms||0),f,a});return i;};window.clearTimeout=i=>{ts.delete(i);rct(i);};
window.requestAnimationFrame=f=>{const i=++id;rafs.set(i,f);if(!fr)rraf(()=>{const g=rafs.get(i);if(g&&!fr){rafs.delete(i);g(performance.now());}});return i;};window.cancelAnimationFrame=i=>rafs.delete(i);
const an=[],ea=Element.prototype.animate;Element.prototype.animate=function(...a){const x=ea.apply(this,a);if(fr){x.pause();an.push([x,now]);}return x;};
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
window.__FC={freeze(){now=rp();fr=true;},async step(ms){now+=ms;for(let k=0;k<12;k++){const due=[...ts].filter(([i,t])=>t.at<=now).sort((a,b)=>a[1].at-b[1].at);for(const [i,t] of due)if(ts.delete(i))try{t.f(...t.a);}catch(e){console.error(e);}await tick();if(!due.length&&k>2)break;}
 const q=[...rafs];rafs.clear();for(const [i,f] of q)try{f(now);}catch(e){console.error(e);}await tick();await tick();for(const [x,t] of an)try{x.currentTime=now-t;}catch(e){}return now;}};})();`;

const output=resolve(process.argv[2]||'evidence/approved-four-mixed.json');
const unit=(id,sourceId,team,slot,speed)=>({id,sourceId,name:sourceId,team,slot,hp:300000,atk:2200,def:80,speed,accuracy:10000,evasion:0,crit:0,energy:20,level:30,stars:6,rarity:5});
const actors=['lang_nguyet','xich_nhat_dao_dong','nguyet_diep','can_hon_phan_quan'];
const player=[...actors.slice(0,2),'tieu_linh','thiet_thi_ma_quan','khaos','khiet_dan'];
const enemy=[...actors.slice(2),'hoa_tinh_lan','thiet_phien_ke_nu','khac_an_lao_tuong','dao_ngau_tuong_quan'];
const heroes=[...player.map((s,i)=>unit(s,s,'player',i,200-i)),...enemy.map((s,i)=>unit(s,s,'enemy',i,150-i))];
const units='__HON_VIET__.getUnits().sort((a,b)=>a.id.localeCompare(b.id)).map(x=>[x.id,x.hp,x.energy,x.shield,(x.statuses||[]).map(s=>[s.type,s.stacks??null,s.duration??s.turns??null]).sort()])';
const report={cases:[],scope:'12 real authored heroes, 8 sequential forced native ultimates per viewport, deterministic QA clock, not physical iPhone'};
const br=await startBrowser();
try{
 for(const [w,h,speed] of [[390,844,1],[320,568,3]]){
  const page=await br.page(w,h,1), row={w,h,speed,casts:[],peak:0};
  report.cases.push(row);
  try{
   const session='approved-four-mixed-x'+speed;
   const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:session,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes:structuredClone(heroes)};
   await page.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});
   await page.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(300);
   await page.evaluate('sessionStorage.setItem('+JSON.stringify('hvBattleConfig:'+session)+','+JSON.stringify(JSON.stringify(cfg))+')');
   await page.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
   await page.wait('!!window.__HON_VIET__&&__HON_VIET__.getUnits().length===12',90000);
   await page.evaluate('(()=>{if(__HON_VIET__.getState().mode!=="battle")__HON_VIET__.start();if(__HON_VIET__.getState().auto)__HON_VIET__.toggleAuto();})()');
   await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
   await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',90000);
   for(let i=0;i<4&&Number(await page.evaluate('__HON_VIET__.getState().speed'))!==speed;i++)await page.evaluate('document.getElementById("speedButton")?.click()');
   assert.equal(Number(await page.evaluate('__HON_VIET__.getState().speed')),speed);
   await page.evaluate('__FC.freeze()');
   for(let i=0;i<4;i++)await page.evaluate('__FC.step('+STEP+')',true);
   for(const actor of [...actors,...actors]){
    const before=await page.evaluate(units);
    await page.evaluate('(()=>{window.__done=0;window.__forced=null;__HON_VIET__.qaForceAuthoredAction('+JSON.stringify(actor)+',"ultimate").then(v=>{__forced=v;__done=1},e=>{__forced=String(e);__done=-1})})()');
    let last=null, peak=0, max=0, saw=false;
    for(let n=0;n<1200;n++){
     const q=await page.evaluate('(async()=>{await __FC.step('+STEP+');const c=__HV_NATIVE_ATLAS_CACHE.inspect();return {done:__done,forced:__forced,bytes:c.bytes,max:c.maxBytes,actions:__HV_AUTHORED_QA().actions.map(x=>x.actor)}})()',true);
     assert.ok(Number.isFinite(q.bytes)&&Number.isFinite(q.max)&&q.max>0,'cache diagnostics missing');
     assert.ok(q.bytes<=q.max,'native decoded cache exceeds configured budget');
     peak=Math.max(peak,q.bytes);max=q.max;saw ||= q.actions.includes(actor);last=q;
     if(q.done)break;
    }
    assert.ok(last?.done===1&&last.forced===true,'native ultimate did not complete: '+actor+' '+JSON.stringify(last));
    assert.ok(saw,'native action not observed: '+actor);
    const after=await page.evaluate(units);
    assert.ok(after.some((x,i)=>x[1]<before[i][1]),'native damage missing: '+actor);
    row.peak=Math.max(row.peak,peak);
    row.casts.push({actor,before,after,peak,max});
    console.log('MIXED_CAST '+JSON.stringify({speed,actor,peak,max}));
   }
   row.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.text||'exception');
   row.badAssets=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&e.params.response.url.includes('/assets/')).map(e=>e.params.response.url);
   assert.deepEqual(row.exceptions,[]);assert.deepEqual(row.badAssets,[]);row.ok=true;
  }finally{await page.close();}
 }
}finally{mkdirSync(resolve(output,'..'),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2));await br.close();}
