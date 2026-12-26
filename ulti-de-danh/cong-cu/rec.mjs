// Quay thử (anh bảo "quay video a xem nhé" 22/12): trang trận thật, đồng hồ bước từng 1/30 giây nên hình đều dù máy chậm.
import {mkdirSync,writeFileSync,rmSync} from 'node:fs';
const R='@REPO@';process.chdir('/tmp/hv/'+process.env.V);const EV=Number(process.env.EVERY||1),SLOT=Number(process.env.SLOT||1),TG=Number(process.env.TG||0),SIDE=process.env.SIDE||'player';const {startBrowser}=await import(R+'/scripts/qa-battle-readiness-browser.mjs');
const [out,view,scene]=process.argv.slice(2);const [w,h,d]=view.split(':').map(Number);rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const unit=(sourceId,team,slot,x={})=>({id:team+slot,sourceId,name:sourceId,team,slot,hp:90000,atk:900,def:80,speed:100-slot,accuracy:10000,evasion:0,crit:0,energy:0,level:30,stars:6,rarity:5,...x});
const P=['tho_a','bach_ho_sat_than','nyx','tieu_linh','khiet_dan','da_diep'],E=['long_ky_lenh_chu','hau_tho_dia_mau','thiet_thi_ma_quan','lang_nguyet','khaos','kho_lau_cham_nu'];(SIDE==='player'?P:E)[SLOT]='huyet_anh';const ME=SIDE+SLOT,FO=SIDE==='player'?'enemy':'player';
const mk=(L,t)=>L.map((x,i)=>unit(x,t,i,t+i===ME?{speed:400}:t===FO?{hp:i===TG?52000:90000,maxHp:90000}:{}));const heroes=[...mk(P,'player'),...mk(E,'enemy')];
const clock=`(()=>{const rn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),si=window.setInterval.bind(window);let v=rn(),last=rn();const C=window.__clk={hold:false};
 const now=()=>{const r=rn();if(!C.hold)v+=r-last;last=r;return v;};performance.now=now;
 window.requestAnimationFrame=cb=>raf(()=>cb(now()));let q=[],n=1e6;window.setTimeout=(f,ms,...a)=>{const i=++n;q.push({i,due:now()+Math.max(0,ms||0),f,a});return i;};const ct=window.clearTimeout.bind(window);window.clearTimeout=i=>{q=q.filter(e=>e.i!==i);if(i<1e6)ct(i);};
 const fire=()=>{const t=now();const due=q.filter(e=>e.due<=t);if(due.length){q=q.filter(e=>e.due>t);for(const e of due.sort((a,b)=>a.due-b.due))typeof e.f==='function'&&e.f(...e.a);}};
 si(()=>{if(!C.hold)fire();},4);const R=()=>new Promise(r=>raf(r));
 C.step=async(dt,k=3)=>{for(let j=0;j<k;j++){v+=dt/k;fire();await Promise.resolve();fire();await R();}
  for(const a of document.getAnimations()){try{if(a.playState!=='paused')a.pause();const end=a.effect.getComputedTiming().endTime,t=(a.currentTime||0)+dt;if(t>=end)a.finish();else a.currentTime=t;}catch(_){}}await R();return v;};})();`;
const LOG=`(()=>{const S=window.HonVietSfx;window.__sfxLog=[];S.play=(cue,o={})=>{__sfxLog.push({cue,now:performance.now(),gain:o.gain??null,accent:o.accent||null,at:o.cuePerformanceMs??o.audibleAtPerformanceMs??null,sampleCue:o.sampleCue||null,priority:o.priority??1,group:o.group||null});return Promise.resolve(false);};S.prepare=()=>Promise.resolve(true);return true;})()`;
const b=await startBrowser(),p=await b.page(w,h,d);
try{
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:clock});
 const session='rec'+Date.now(),cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await p.send('Page.navigate',{url:b.origin+'/__blank'});await sleep(300);
 await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await p.send('Page.navigate',{url:b.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
 await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
 await p.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
 await p.wait('__HON_VIET__.getState().mode==="battle"',30000);
 await p.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
 await p.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=11',20000).catch(()=>console.log('chưa đủ tướng vẽ'));
 await p.evaluate(LOG);await sleep(4000);
 const t0=await p.evaluate('__clk.hold=true;performance.now()');let n=0;const DT=1000/30;
 const frame=async()=>{await p.evaluate(`__clk.step(${DT})`,true);const nn=n++;if(nn%EV)return;const s=await p.send('Page.captureScreenshot',{format:'jpeg',quality:90});writeFileSync(`${out}/${String(nn).padStart(4,'0')}.jpg`,Buffer.from(s.data,'base64'));};
 const run=async(k,tail)=>{await p.evaluate(`window.__done=false;void __HON_VIET__.qaForceAuthoredAction('${ME}','${k}').then(()=>__done=true,e=>__done=String(e))`);let c=0,after=0;while(after<tail&&c++<300){await frame();if(await p.evaluate('__done'))after++;}console.log(k,'khung',n,await p.evaluate('String(__done)'));};
 for(let i=0;i<14;i++)await frame();
 await run(scene,scene==='basic'?9:14);
 writeFileSync(out+'/log.json',JSON.stringify({t0,n,sfx:await p.evaluate('JSON.stringify(__sfxLog)').then(JSON.parse)}));
}catch(e){console.log('LỖI',String(e.stack||e).slice(0,400));}
console.log('chờ hình',await p.evaluate(`JSON.stringify({t:window.__HV_AUTHORED_LAST_TIMEOUT||0,k:(window.__HV_AUTHORED_LAST_TIMEOUT?.keys||[]).map(k=>[k,(()=>{try{return performance.getEntriesByType('resource').some(e=>e.name.includes('/'+k+'-'))}catch(e){return 0}})()])})`).catch(()=>0));
const bad=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,200));if(bad.length)console.log('lỗi trang',bad.slice(0,4));
await b.close();process.exit(0);
