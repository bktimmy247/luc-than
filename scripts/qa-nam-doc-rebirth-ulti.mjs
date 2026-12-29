// Source-time still captures of one real authored cast, using existing QA entry and renderer.
// This is a QA fixture only: no production save. Optional continuous source frames at x1.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';
const [repo,out,side='player',speed='1',size='390x844',marks='1680,2050,2220,2280,2450,2600,2680,2730,2780,2880,3000,3150,3300,3500,3700,3930,3980']=process.argv.slice(2);
const R=resolve(repo),O=resolve(out);mkdirSync(O,{recursive:true});process.chdir(R);
const {startBrowser}=await import(pathToFileURL(join(R,'scripts/qa-battle-readiness-browser.mjs')));
const qa=readFileSync(join(R,'scripts/qa-atk-ba-tuong.mjs'),'utf8'),i=qa.indexOf('const FC=`'),j=qa.indexOf('`;',i+10);if(i<0||j<0)throw Error('QA frame clock missing');const FC=qa.slice(i+10,j);
const [w,h]=size.split('x').map(Number),S=+speed,AT=marks.split(',').map(Number),other=side==='player'?'enemy':'player',outcome=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const L=['tho_a','bach_ho_sat_than','nyx','tieu_linh','khiet_dan','da_diep'],E=['cu_luc','tuyet_vo_ngan','tan_nguyet','ky_nuong','long_ky_lenh_chu','hau_tho_dia_mau'];
const unit=(id,s,team,slot,spd,energy)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:id==='me'?2200:900,def:80,speed:spd,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const heroes=[...L.map((s,k)=>unit(k===1?'me':'ally'+k,k===1?'nam_doc_tieu_vu':s,side,k,k===1?400:90-k,k===1?100:0)),...E.map((s,k)=>unit('foe'+k,s,other,k,10-k,0))];
const b=await startBrowser(),p=await b.page(w,h,w<500?2:1);let fail;
try{
 if(w<500)await p.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
 const session='nam-shot-'+size+'-'+side+'-'+speed,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'nam-doc-stills-20261228-'+side,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await p.send('Network.enable');if(process.env.HV_ND_MISSING==='1')await p.send('Network.setBlockedURLs',{urls:['*vfx-bd-fungus-v4-crown-*']});
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});await p.send('Page.navigate',{url:b.origin+'/__blank'});await sleep(300);
 await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await p.send('Page.navigate',{url:b.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
 await p.evaluate('(()=>{const a=__HON_VIET__;if(a.getState().mode!=="battle")a.start();if(a.getState().auto)a.toggleAuto?.()})()');await p.wait('__HON_VIET__.getState().mode==="battle"',60000);
 for(let q=0;q<4&&Number(await p.evaluate('__HON_VIET__.getState().speed'))!==S;q++)await p.evaluate('document.getElementById("speedButton")?.click()');
 if(+await p.evaluate('__HON_VIET__.getState().speed')!==S)throw Error('wrong speed');
 await p.evaluate('(()=>{window.__ndDraws={};const dc=CanvasRenderingContext2D.prototype,oldDraw=dc.drawImage;dc.drawImage=function(im,...args){const url=String(im?.currentSrc||im?.src||"");const m=url.match(/vfx-bd-fungus-v4-([a-z]+)-[0-9a-f]{8}\\.webp/);if(m)__ndDraws[m[1]]=(__ndDraws[m[1]]||0)+1;if(url.includes("nam-doc-tieu-vu/vfx-ultimate-"))__ndDraws.native=(__ndDraws.native||0)+1;return oldDraw.call(this,im,...args)};window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const f=S.play.bind(S),w=(c,o)=>{__cues.push([performance.now(),c]);return f(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==="play"?w:typeof t[k]==="function"?t[k].bind(t):t[k]});}__FC.freeze()})()');
 for(let k=0;k<4;k++)await p.evaluate('__FC.step(16.6666667)',true);
 const snap='__HON_VIET__.getUnits().map(u=>({id:u.id,hp:u.hp,energy:u.energy,shield:u.shield,status:u.statuses??u.status??null})).sort((a,b)=>a.id.localeCompare(b.id))';
 const preCast=await p.evaluate(snap);let armed=null,atComplete=null,completeWall=null;
 const t0=await p.evaluate('(()=>{const t=performance.now();window.__done=0;__HON_VIET__.qaForceAuthoredAction("me","ultimate").then(()=>window.__done=performance.now(),e=>{window.__done=-1;__cues.push([performance.now(),"ERR "+e])});return t})()');
 // The entry bootstrap's pre-freeze fallback is real-clock driven. The original
 // accepted QA cast is already armed, but its source clock remains frozen until
 // the actual entry veil is gone; no DOM/CSS is hidden by the harness.
 await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',20000);
 const hps=[],frames=[];let n=0,done=0,m=0,prevAge=-1,peak=0,cap=0,configured=0,maxResident=0;
 for(;n<600;n++){
  const q=await p.evaluate('(async()=>{await __FC.step(16.6666667);const a=__HV_AUTHORED_QA().actions.find(x=>x.actor==="me"&&x.kind==="ultimate");const c=__HV_NATIVE_ATLAS_CACHE.inspect();return {cache:{bytes:c.bytes,max:c.maxBytes,configured:c.configuredMaxBytes??c.maxBytes,n:c.entries.filter(e=>String(e.src||e.key||"").includes("vfx-bd-fungus-v4-")&&!e.loading&&(!e.state||e.state==="ready")).length},done:window.__done,age:a?.age??null,wall:performance.now(),hp:__HON_VIET__.getUnits().filter(u=>u.id.startsWith("foe")).map(u=>u.hp),state:__HON_VIET__.getState().mode,targets:a?.targets||[],log:__HV_AUTHORED_QA().log}})()',true);
  if(!q.cache||!Number.isFinite(q.cache.bytes)||q.cache.bytes>q.cache.max)throw Error('Native cache overflow/diagnostics missing');peak=Math.max(peak,q.cache.bytes);cap=q.cache.max;configured=q.cache.configured;maxResident=Math.max(maxResident,q.cache.n);
  const key=q.hp.join();if(hps.at(-1)?.[1]!==key)hps.push([Math.round(q.wall-t0),key,q.age]);
  if(q.age!=null&&q.age>=0){if(!armed)armed=await p.evaluate(snap);prevAge=q.age;while(m<AT.length&&q.age>=AT[m]){if(await p.evaluate('document.documentElement.classList.contains("hv-entry-boot")'))throw Error('entry veil still visible at actual capture');const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:92});writeFileSync(join(O,String(AT[m]).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));outcome.push({requested:AT[m],actual:q.age,wall:Math.round(q.wall-t0),hp:q.hp,targets:q.targets});m++;}}
  if(process.env.HV_ND_RECORD==='1'&&n%2===0){const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:90});writeFileSync(join(O,'f'+String(frames.length).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));frames.push({wall:q.wall-t0,age:q.age,hp:q.hp});}
  if(q.done<0)throw Error('actual cast failed');if(q.done){if(!atComplete){atComplete=await p.evaluate(snap);completeWall=q.wall-t0;}done=done||n;if(n>done+30)break;}
 }
 const cues=await p.evaluate('__cues');const errs=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300));
 if(hps[0]?.[1]!=='90000,90000,90000,90000,90000,90000')throw Error('first actual cast must start with six full-HP foes '+JSON.stringify(hps));
 const browserProfile=await p.evaluate('({userAgent:navigator.userAgent,deviceMemory:navigator.deviceMemory||null})');
 const cache={peak,cap,configured,maxResident};const paint=await p.evaluate("window.__ndDraws");const badAssets=p.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&e.params.response.url.includes('/assets/')).map(e=>e.params.response.url);
 if(badAssets.length)throw Error('Native asset errors '+JSON.stringify(badAssets));
 if(process.env.HV_ND_MISSING==='1'&&(maxResident>=6||Object.keys(paint).some(k=>k!=='native')))throw Error('Missing asset fallback not exercised '+JSON.stringify({cache,paint}));
 if(!paint.native)throw Error('Native mushroom art not painted');
 if(process.env.HV_ND_EXPECT_NEW==='1'&&(['crown','plume','ground','shock','atmosphere','flakes'].some(k=>!paint[k])||maxResident<6))throw Error('New real canvas paint missing '+JSON.stringify({cache,paint}));
 if(w<500&&!/iPhone/.test(browserProfile.userAgent))throw Error('Constrained-profile QA must use iPhone UA');
 if(!armed||!atComplete)throw Error('Native arm or completion snapshot missing');
 const postTail=await p.evaluate(snap),finalFoes=atComplete.filter(u=>u.id.startsWith('foe')),actorAfter=atComplete.find(u=>u.id==='me');
 const report={cache,paint,preCast,armed,atComplete,completeWall,postTail,finalFoes,actorAfter,revision:process.env.HV_ND_REVISION||'local',side,speed:S,size,browserProfile,shots:outcome,hps,cues:cues.map(([t,c])=>[Math.round(t-t0),c]),ticks:n,frames,done,prevAge,errors:errs};writeFileSync(join(O,'meta.json'),JSON.stringify(report,null,2));console.log('HV_ND_RESULT:'+JSON.stringify({...report,frames:frames.length}));if(m!==AT.length||!done||errs.length||hps.length<2||hps.at(-1)[1].split(",").some(h=>+h>=90000))throw Error('Incomplete real source-time capture');
}catch(e){fail=e;console.error(String(e.stack||e));console.error('Capture state',await p.evaluate('JSON.stringify({mode:__HON_VIET__?.getState?.().mode,units:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp]),age:window.__HV_AUTHORED_QA?.().actions,errors:window.__mgErrs})').catch(()=>''));}finally{await b.close();}if(fail)process.exitCode=1;
