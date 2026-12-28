// Source-time still captures of one real authored cast, using existing QA entry and renderer.
// This is a QA fixture only: no production save, no video.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';
const [repo,out,side='player',speed='1',size='390x844',marks='550,850,1150,1450,1650,1850,1900,1950,2150,2400,2450,2500,2700,3000,3350,3580']=process.argv.slice(2);
const R=resolve(repo),O=resolve(out);mkdirSync(O,{recursive:true});process.chdir(R);
const {startBrowser}=await import(pathToFileURL(join(R,'scripts/qa-battle-readiness-browser.mjs')));
const qa=readFileSync(join(R,'scripts/qa-atk-ba-tuong.mjs'),'utf8'),i=qa.indexOf('const FC=`'),j=qa.indexOf('`;',i+10);if(i<0||j<0)throw Error('QA frame clock missing');const FC=qa.slice(i+10,j);
const [w,h]=size.split('x').map(Number),S=+speed,AT=marks.split(',').map(Number),other=side==='player'?'enemy':'player',outcome=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const L=['tho_a','bach_ho_sat_than','hoa_nghiet_nu','trieu_cot_ba_bong','can_hon_phan_quan','toa_lien_tu_nu'],E=['nam_doc_tieu_vu','tuyet_vo_ngan','tan_nguyet','ky_nuong','long_ky_lenh_chu','hau_tho_dia_mau'];
const unit=(id,s,team,slot,spd,energy)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:id==='me'?2200:id==='foe0'?5000:900,def:80,speed:spd,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const heroes=[...L.map((s,k)=>unit(k===1?'me':'ally'+k,k===1?'thanh_de_xuan_than':s,side,k,k===1?400:90-k,k===1?100:0)),...E.map((s,k)=>unit('foe'+k,s,other,k,10-k,0))];
const b=await startBrowser(),p=await b.page(w,h,w<500?2:1);let fail;
try{
 if(w<500)await p.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
 const session='thanh-shot-'+size+'-'+side+'-'+speed,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'thanh-de-stills-20261228-'+side,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});await p.send('Page.navigate',{url:b.origin+'/__blank'});await sleep(300);
 await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await p.send('Page.navigate',{url:b.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
 await p.evaluate('(()=>{const a=__HON_VIET__;if(a.getState().mode!=="battle")a.start();if(a.getState().auto)a.toggleAuto?.()})()');await p.wait('__HON_VIET__.getState().mode==="battle"',60000);
 for(let q=0;q<4&&Number(await p.evaluate('__HON_VIET__.getState().speed'))!==S;q++)await p.evaluate('document.getElementById("speedButton")?.click()');
 if(+await p.evaluate('__HON_VIET__.getState().speed')!==S)throw Error('wrong speed');
 await p.evaluate('(()=>{window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const f=S.play.bind(S),w=(c,o)=>{__cues.push([performance.now(),c]);return f(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==="play"?w:typeof t[k]==="function"?t[k].bind(t):t[k]});}__FC.freeze()})()');
 for(let k=0;k<4;k++)await p.evaluate('__FC.step(16.6666667)',true);
 // Wound all six allies using the actual unmodified Nấm ultimate, not by mutating HP or drawing fake healing.
 await p.evaluate('(()=>{window.__HV_TURN_HOLD=true;window.__preDone=0;__HON_VIET__.qaForceAuthoredAction("foe0","ultimate").then(v=>{window.__preDone=v?1:-1},e=>{window.__preDone=-1;__cues.push([performance.now(),"pre "+e])});})()');
 await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',20000);
 let preDone=0;for(let j=0;j<600;j++){preDone=+await p.evaluate('(async()=>{await __FC.step(16.6666667);return window.__preDone})()',true);if(preDone)break;}
 if(preDone!==1)throw Error('Actual opponent wound fixture did not finish');
 // Existing native turn-hold (used while Thiên Thư is open) pauses future moves only in this QA fixture.
 // Let the actual 1800ms result receipt timer hide itself before the next forced cast changes battleId.
 const preReceipt=await p.evaluate('(()=>{const r=document.getElementById("actionTotal");return {hidden:r.hidden,damage:+r.dataset.damage,state:__HON_VIET__.getState().actionCount,units:__HON_VIET__.getUnits().map(u=>[u.id,u.hp,u.energy,u.shield,u.statuses])}})()');
 if(preReceipt.hidden||!(preReceipt.damage>0))throw Error('Native previous damage receipt not visible');
 let expired=false;for(let j=0;j<150;j++){expired=await p.evaluate('(async()=>{await __FC.step(16.6666667);return document.getElementById("actionTotal").hidden})()',true);if(expired)break;}
 if(!expired)throw Error('Native previous damage receipt timer did not expire');
 const afterReceipt=await p.evaluate('(()=>({state:__HON_VIET__.getState().actionCount,units:__HON_VIET__.getUnits().map(u=>[u.id,u.hp,u.energy,u.shield,u.statuses])}))()');
 if(afterReceipt.state!==preReceipt.state||JSON.stringify(afterReceipt.units)!==JSON.stringify(preReceipt.units))throw Error('Waiting for real receipt damaged fixture or consumed a turn');

 const allyStart=await p.evaluate('(()=>__HON_VIET__.getUnits().filter(u=>!u.id.startsWith("foe")).map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp,status:u.statuses,atk:u.atk,energy:u.energy})))()');
 const healExpected=Math.round(allyStart.find(u=>u.id==='me').atk*.6);
 if(allyStart.length!==6||allyStart.some(u=>u.hp<=0||u.maxHp-u.hp<healExpected))throw Error('All six allies must have room for one exact heal: '+JSON.stringify({allyStart,healExpected}));
 await p.evaluate('__cues.length=0');
 const t0=await p.evaluate('(()=>{const t=performance.now();window.__done=0;const snap=()=>{const u=__HON_VIET__.getUnits().find(u=>u.id==="me"),q=__HON_VIET__.getState();return {hp:u.hp,energy:u.energy,status:u.statuses??u.status??null,round:q.round,mode:q.mode}};window.__actorStart=snap();window.__actorAtDone=null;window.__alliesAtDone=null;window.__HV_TURN_HOLD=false;__HON_VIET__.qaForceAuthoredAction("me","ultimate").then(()=>{window.__actorAtDone=snap();window.__alliesAtDone=__HON_VIET__.getUnits().filter(u=>!u.id.startsWith("foe")).map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp,status:u.statuses,atk:u.atk,energy:u.energy}));window.__done=performance.now()},e=>{window.__done=-1;__cues.push([performance.now(),"ERR "+e])});return t})()');
 // The entry bootstrap's pre-freeze fallback is real-clock driven. The original
 // accepted QA cast is already armed, but its source clock remains frozen until
 // the actual entry veil is gone; no DOM/CSS is hidden by the harness.
 await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',20000);
 const hps=[],allyHps=[],frames=[],energySteps=[],legacySeen=new Set();let n=0,done=0,m=0,prevAge=-1;
 for(;n<600;n++){
  const q=await p.evaluate('(async()=>{await __FC.step(16.6666667);const a=__HV_AUTHORED_QA().actions.find(x=>x.actor==="me"&&x.kind==="ultimate");return {done:window.__done,age:a?.age??null,wall:performance.now(),hp:__HON_VIET__.getUnits().filter(u=>u.id.startsWith("foe")).map(u=>u.hp),allies:__HON_VIET__.getUnits().filter(u=>!u.id.startsWith("foe")).map(u=>u.hp),actorEnergy:__HON_VIET__.getUnits().find(u=>u.id==="me")?.energy,round:__HON_VIET__.getState().round,legacyScene:typeof legacyUltScene!=="undefined"?legacyUltScene.active?.slug??null:"unobservable",state:__HON_VIET__.getState().mode,targets:a?.targets||[],log:__HV_AUTHORED_QA().log}})()',true);
  if(q.legacyScene)legacySeen.add(q.legacyScene);
  if(energySteps.at(-1)?.[1]!==q.actorEnergy||energySteps.at(-1)?.[2]!==q.round)energySteps.push([q.age,q.actorEnergy,q.round,Math.round(q.wall-t0)]);
  const key=q.hp.join();if(hps.at(-1)?.[1]!==key)hps.push([Math.round(q.wall-t0),key,q.age]);const allyKey=q.allies.join();if(allyHps.at(-1)?.[1]!==allyKey)allyHps.push([Math.round(q.wall-t0),allyKey,q.age]);
  if(q.age!=null&&q.age>=0){prevAge=q.age;while(m<AT.length&&q.age>=AT[m]){if(await p.evaluate('document.documentElement.classList.contains("hv-entry-boot")'))throw Error('entry veil still visible at actual capture');const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:92});writeFileSync(join(O,String(AT[m]).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));outcome.push({requested:AT[m],actual:q.age,wall:Math.round(q.wall-t0),hp:q.hp,allies:q.allies,targets:q.targets});m++;}}
  if(process.env.HV_TD_RECORD==='1'&&n%2===0){const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:90});writeFileSync(join(O,'f'+String(frames.length).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));frames.push({wall:q.wall-t0,age:q.age,hp:q.hp});}
  if(q.done<0)throw Error('actual cast failed');if(q.done){done=done||n;if(n>done+30)break;}
 }
 const cues=await p.evaluate('__cues');const errs=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300));
 if(hps[0]?.[1]!=='90000,90000,90000,90000,90000,90000')throw Error('first actual cast must start with six full-HP foes '+JSON.stringify(hps));
 const browserProfile=await p.evaluate('({userAgent:navigator.userAgent,deviceMemory:navigator.deviceMemory||null})');
 const finalFoes=await p.evaluate('__HON_VIET__.getUnits().filter(u=>u.id.startsWith("foe")).map(u=>({id:u.id,hp:u.hp,status:u.statuses??u.status??null}))');
 const actorAfter=await p.evaluate('(()=>{const u=__HON_VIET__.getUnits().find(u=>u.id==="me");return {hp:u.hp,energy:u.energy,status:u.statuses??u.status??null}})()');
 const actorStart=await p.evaluate("__actorStart"),actorAtDone=await p.evaluate("__actorAtDone");
 const alliesAtDone=await p.evaluate("__alliesAtDone"),healDelta=alliesAtDone?.map((u,i)=>({id:u.id,amount:u.hp-allyStart[i].hp}));
 if(!healDelta||healDelta.length!==6||healDelta.some(u=>u.amount!==healExpected))throw Error('Exact native heal did not equal 60% of Công once for every injured ally: '+JSON.stringify({healExpected,healDelta,allyStart,alliesAtDone,allyHps}));
 const report={previousReceiptExpired:expired,previousReceiptDamage:preReceipt.damage,allyStart,alliesAtDone,allyHps,healDelta,healExpected,finalFoes,actorAfter,actorStart,actorAtDone,energySteps,legacySeen:[...legacySeen],revision:process.env.HV_TD_REVISION||'local',side,speed:S,size,browserProfile,shots:outcome,hps,cues:cues.map(([t,c])=>[Math.round(t-t0),c]),ticks:n,frames,done,prevAge,errors:errs};writeFileSync(join(O,'meta.json'),JSON.stringify(report,null,2));console.log('HV_TD_RESULT:'+JSON.stringify({...report,frames:frames.length}));if(m!==AT.length||!done||errs.length||hps.length<2||hps.at(-1)[1].split(",").some(h=>+h>=90000))throw Error('Incomplete real source-time capture');
}catch(e){fail=e;console.error(String(e.stack||e));console.error('Capture state',await p.evaluate('JSON.stringify({mode:__HON_VIET__?.getState?.().mode,units:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp]),age:window.__HV_AUTHORED_QA?.().actions,errors:window.__mgErrs})').catch(()=>''));}finally{await b.close();}if(fail)process.exitCode=1;
