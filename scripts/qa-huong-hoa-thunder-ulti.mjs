// Source-time still captures of one real authored cast, using existing QA entry and renderer.
// This is a QA fixture only: no production save, no video.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';
const [repo,out,side='player',speed='1',size='390x844',marks='1280,1560,1880,2040,2250,2280,2360,2460,2580,2720,2850,2950,3000']=process.argv.slice(2);
const R=resolve(repo),O=resolve(out);mkdirSync(O,{recursive:true});process.chdir(R);
const {startBrowser}=await import(pathToFileURL(join(R,'scripts/qa-battle-readiness-browser.mjs')));
const qa=readFileSync(join(R,'scripts/qa-atk-ba-tuong.mjs'),'utf8'),i=qa.indexOf('const FC=`'),j=qa.indexOf('`;',i+10);if(i<0||j<0)throw Error('QA frame clock missing');const FC=qa.slice(i+10,j);
const [w,h]=size.split('x').map(Number),S=+speed,AT=marks.split(',').map(Number),other=side==='player'?'enemy':'player',outcome=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const L=['tho_a','bach_ho_sat_than','nyx','tieu_linh','khiet_dan','da_diep'],E=['cu_luc','tuyet_vo_ngan','tan_nguyet','ky_nuong','long_ky_lenh_chu','hau_tho_dia_mau'];
const unit=(id,s,team,slot,spd,energy)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:id==='me'?2200:900,def:80,speed:spd,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const heroes=[...L.map((s,k)=>unit(k===1?'me':'ally'+k,k===1?'huong_hoa_vo_dau_tang':s,side,k,k===1?400:90-k,k===1?100:0)),...E.map((s,k)=>unit('foe'+k,s,other,k,10-k,0))];
const b=await startBrowser(),p=await b.page(w,h,w<500?2:1);let fail;
try{
 if(w<500)await p.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
 const session='huong-shot-'+size+'-'+side+'-'+speed,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'huong-hoa-stills-20261228-'+side,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});await p.send('Page.navigate',{url:b.origin+'/__blank'});await sleep(300);
 await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await p.send('Page.navigate',{url:b.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
 await p.evaluate('(()=>{const a=__HON_VIET__;if(a.getState().mode!=="battle")a.start();if(a.getState().auto)a.toggleAuto?.()})()');await p.wait('__HON_VIET__.getState().mode==="battle"',60000);
 for(let q=0;q<4&&Number(await p.evaluate('__HON_VIET__.getState().speed'))!==S;q++)await p.evaluate('document.getElementById("speedButton")?.click()');
 if(+await p.evaluate('__HON_VIET__.getState().speed')!==S)throw Error('wrong speed');
 await p.evaluate('(()=>{window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const f=S.play.bind(S),w=(c,o)=>{__cues.push([performance.now(),c]);return f(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==="play"?w:typeof t[k]==="function"?t[k].bind(t):t[k]});}__FC.freeze()})()');
 for(let k=0;k<4;k++)await p.evaluate('__FC.step(16.6666667)',true);
 const t0=await p.evaluate('(()=>{const t=performance.now();window.__done=0;__HON_VIET__.qaForceAuthoredAction("me","ultimate").then(()=>window.__done=performance.now(),e=>{window.__done=-1;__cues.push([performance.now(),"ERR "+e])});return t})()');
 // The entry bootstrap's pre-freeze fallback is real-clock driven. The original
 // accepted QA cast is already armed, but its source clock remains frozen until
 // the actual entry veil is gone; no DOM/CSS is hidden by the harness.
 await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',20000);
 const hps=[],frames=[],shieldSteps=[];let n=0,done=0,m=0,prevAge=-1;
 for(;n<600;n++){
  const q=await p.evaluate('(async()=>{await __FC.step(16.6666667);const a=__HV_AUTHORED_QA().actions.find(x=>x.actor==="me"&&x.kind==="ultimate");return {done:window.__done,age:a?.age??null,wall:performance.now(),hp:__HON_VIET__.getUnits().filter(u=>u.id.startsWith("foe")).map(u=>u.hp),shields:__HON_VIET__.getUnits().filter(u=>!u.id.startsWith("foe")).map(u=>[u.id,(u.statuses??[]).filter(s=>s.type==="shieldLayer"&&s.sourceId==="me"&&s.shieldRemaining>0).map(s=>[s.shieldRemaining,s.turns,s.sourceId])]),state:__HON_VIET__.getState().mode,targets:a?.targets||[],log:__HV_AUTHORED_QA().log}})()',true);
  const sh=JSON.stringify(q.shields);if(shieldSteps.at(-1)?.[1]!==sh)shieldSteps.push([q.age,sh,Math.round(q.wall-t0)]);
  const key=q.hp.join();if(hps.at(-1)?.[1]!==key)hps.push([Math.round(q.wall-t0),key,q.age]);
  if(q.age!=null&&q.age>=0){prevAge=q.age;while(m<AT.length&&q.age>=AT[m]){if(await p.evaluate('document.documentElement.classList.contains("hv-entry-boot")'))throw Error('entry veil still visible at actual capture');const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:92});writeFileSync(join(O,String(AT[m]).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));outcome.push({requested:AT[m],actual:q.age,wall:Math.round(q.wall-t0),hp:q.hp,targets:q.targets});m++;}}
  if(process.env.HV_HH_RECORD==='1'&&n%2===0){const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:90});writeFileSync(join(O,'f'+String(frames.length).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));frames.push({wall:q.wall-t0,age:q.age,hp:q.hp});}
  if(q.done<0)throw Error('actual cast failed');if(q.done){done=done||n;if(n>done+30)break;}
 }
 const cues=await p.evaluate('__cues');const errs=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300));
 if(hps[0]?.[1]!=='90000,90000,90000,90000,90000,90000')throw Error('first actual cast must start with six full-HP foes '+JSON.stringify(hps));
 const browserProfile=await p.evaluate('({userAgent:navigator.userAgent,deviceMemory:navigator.deviceMemory||null})');
 const finalFoes=await p.evaluate('__HON_VIET__.getUnits().filter(u=>u.id.startsWith("foe")).map(u=>({id:u.id,hp:u.hp,status:u.statuses??u.status??null}))');
 const actorAfter=await p.evaluate('(()=>{const u=__HON_VIET__.getUnits().find(u=>u.id==="me");return {hp:u.hp,energy:u.energy,status:u.statuses??u.status??null}})()');
 const finalAllies=await p.evaluate('__HON_VIET__.getUnits().filter(u=>!u.id.startsWith("foe")).map(u=>({id:u.id,hp:u.hp,energy:u.energy,status:u.statuses??u.status??null,shield:u.shield??null}))');
 if(!finalAllies.some(u=>u.status?.some(s=>s.type==='shieldLayer'&&s.shieldRemaining>0&&s.sourceId==='me')))throw Error('native Hương Hỏa ally shield was not observed');
 if(!finalFoes.some(u=>u.status?.some(s=>s.type==='attackDown'&&s.sourceId==='me')))throw Error('native Hương Hỏa attack-down was not observed');
 const report={finalFoes,finalAllies,actorAfter,shieldSteps,revision:process.env.HV_HH_REVISION||'local',side,speed:S,size,browserProfile,shots:outcome,hps,cues:cues.map(([t,c])=>[Math.round(t-t0),c]),ticks:n,frames,done,prevAge,errors:errs};writeFileSync(join(O,'meta.json'),JSON.stringify(report,null,2));console.log('HV_HH_RESULT:'+JSON.stringify({...report,frames:frames.length}));if(m!==AT.length||!done||errs.length||hps.length<2||hps.at(-1)[1].split(",").some(h=>+h>=90000))throw Error('Incomplete real source-time capture');
}catch(e){fail=e;console.error(String(e.stack||e));console.error('Capture state',await p.evaluate('JSON.stringify({mode:__HON_VIET__?.getState?.().mode,units:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp]),age:window.__HV_AUTHORED_QA?.().actions,errors:window.__mgErrs})').catch(()=>''));}finally{await b.close();}if(fail)process.exitCode=1;
