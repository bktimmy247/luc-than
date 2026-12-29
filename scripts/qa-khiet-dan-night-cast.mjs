// Real native battle QA/recording: only existing qaPhase01 entry enabled. No gameplay mocks or save writes.
// Deterministic visual clock from the existing authored QA; continuous candidate recording contains one
// actual CDP frame per 60 Hz tick. SFX are measured from the actual runtime calls and muxed separately.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [repo0,out0,side='player',speed0='1',size='390x804',count0='6',mode='stills']=process.argv.slice(2);
const repo=resolve(repo0),out=resolve(out0),speed=Number(speed0),count=Number(count0),record=mode==='record',marks=[1700,2300,2700,2890,3100,3210,3600,4050,4500,4950,5400,5540,5750,5940];
mkdirSync(out,{recursive:true});process.chdir(repo);
const {startBrowser}=await import(pathToFileURL(join(repo,'scripts/qa-battle-readiness-browser.mjs')));
const q=readFileSync(join(repo,'scripts/qa-atk-ba-tuong.mjs'),'utf8'),i=q.indexOf('const FC=`'),j=q.indexOf('`;',i+10);if(i<0||j<0)throw Error('existing QA frame clock missing');const FC=q.slice(i+10,j);
const [W,H]=size.split('x').map(Number),dpr=W<600?2:1,other=side==='player'?'enemy':'player',STEP=1000/60,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const allies=['tho_a','khiet_dan','nyx','tieu_linh','lang_nguyet','da_diep'],foes=['cu_luc','tuyet_vo_ngan','tan_nguyet','ky_nuong','long_ky_lenh_chu','hau_tho_dia_mau'];
const unit=(id,s,team,slot,spd,energy)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:id==='me'?2200:900,def:80,speed:spd,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const heroes=[...allies.map((s,k)=>unit(k===1?'me':'ally'+k,s,side,k,k===1?400:90-k,k===1?100:0)),...foes.slice(0,count).map((s,k)=>unit('foe'+k,s,other,k,10-k,0))];
const br=await startBrowser(),page=await br.page(W,H,dpr);let failure=null;
const hps=[],shots=[],frames=[],samples=[];let cachePeak=0,cacheMax=0;
const fallback=process.env.HV_KD_FALLBACK==='1';
// #754 bounds a complex cast's decode wait to 4–12s (1100ms/page).
// Keep the normal capture horizon unchanged. Only the deliberately blocked
// missing-page fixture may spend that extra bounded wait before action age 0.
const normalFrames=650,preflightCeilingMs=12000;
let preflight=null,frameLimit=normalFrames+(fallback?Math.ceil(preflightCeilingMs/STEP):0);
try{
 if(fallback){await page.send('Network.enable');await page.send('Network.setBlockedURLs',{urls:['*vfx-bd-night-sky-*.webp']});}
 if(W<600)await page.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
 // Native image draw instrumentation is observation only: retain original drawImage and count new visible sheets.
 const OBS=String.raw`(()=>{window.__nightPaints={};const orig=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(image,...args){const p=String(image?.src||'').match(/\/khiet-dan\/(vfx-bd-night-[^/]+\.webp)/);if(p)window.__nightPaints[p[1]]=(window.__nightPaints[p[1]]||0)+1;return orig.call(this,image,...args);};})();`;
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:'window.__HV_TURN_HOLD=true;\n'+FC+'\n'+OBS});
 const session='kd-night-'+size+'-'+side+'-'+speed+'-'+count,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'kd-night-20261228-'+side+'-'+count,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await page.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(300);
 await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await page.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
 await page.wait(`!!window.__HON_VIET__&&__HON_VIET__.getUnits().length===${6+count}`,60000);
 await page.evaluate('(()=>{const a=__HON_VIET__;if(a.getState().mode!=="battle")a.start();if(a.getState().auto)a.toggleAuto?.()})()');await page.wait('__HON_VIET__.getState().mode==="battle"',60000);
 // Arm through the existing native scheduler hold *before* the opening timer.
 // In the previous run x3 could cross advanceTurn while clicking speed: ally0
 // acquired 6+floor(90/40)=8 Nộ before the compared cast on only one revision.
 // This fixture isolates the same fresh pre-turn native forced action on both.
 await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',90000);
 const armedExpr='(()=>{const a=__HON_VIET__,s=a.getState();return {hold:window.__HV_TURN_HOLD===true,currentId:s.currentId,round:s.round,actionCount:s.actionCount,units:a.getUnits().map(u=>({id:u.id,hp:u.hp,energy:u.energy,shield:u.shield,statuses:u.statuses}))}})()';
 const armed=await page.evaluate(armedExpr);
 assert.deepEqual({hold:armed.hold,currentId:armed.currentId,round:armed.round,actionCount:armed.actionCount},{hold:true,currentId:null,round:0,actionCount:0},'native turn was not held before the first actor');

 for(let n=0;n<4&&Number(await page.evaluate('__HON_VIET__.getState().speed'))!==speed;n++)await page.evaluate('document.getElementById("speedButton")?.click()');
 if(Number(await page.evaluate('__HON_VIET__.getState().speed'))!==speed)throw Error('wrong native speed');
 await page.evaluate(`(()=>{window.__cues=[];window.__HV_VFX_TIMING_PROOF_ENABLED=true;const S=window.HonVietSfx;if(S&&S.play){const p=S.play.bind(S),fn=(c,o)=>{__cues.push([performance.now(),c,Number(o?.playbackRate)||1]);return p(c,o)};try{S.play=fn}catch(e){}if(S.play!==fn)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==="play"?fn:typeof t[k]==="function"?t[k].bind(t):t[k]});}__FC.freeze()})()`);
 for(let n=0;n<4;n++)await page.evaluate('__FC.step(16.6666667)',true);
 const castBoundary=await page.evaluate(armedExpr);
 assert.deepEqual(castBoundary,armed,'native initial units and state must stay stable while selecting speed and freezing clock');
 const t0=await page.evaluate(`(()=>{const t=performance.now();/* Existing scheduler hold: isolate the tested cast from subsequent-turn +6 energy. */window.__HV_TURN_HOLD=true;window.__castInitial=__HON_VIET__.getUnits().map(u=>({id:u.id,hp:u.hp,energy:u.energy,shield:u.shield,statuses:u.statuses}));window.__done=0;window.__final=null;__HON_VIET__.qaForceAuthoredAction("me","ultimate").then(ok=>{if(!ok){window.__done=-1;return}window.__done=performance.now();window.__final=__HON_VIET__.getUnits().map(u=>({id:u.id,hp:u.hp,energy:u.energy,shield:u.shield,statuses:u.statuses}));},e=>{window.__done=-1;window.__cues.push([performance.now(),"ERR "+e,1])});return t})()`);
 await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',25000);
 let shot=0,doneFrame=0,doneWall=0,final=null,n=0;
 for(;n<frameLimit;n++){
  const r=await page.evaluate(`(async()=>{await __FC.step(${STEP});const c=__HV_NATIVE_ATLAS_CACHE.inspect();const a=__HV_AUTHORED_QA().actions.find(q=>q.actor==="me"&&q.kind==="ultimate");return {done:window.__done,final:window.__final,age:a?.age??null,preflight:a?.preflight??null,wall:performance.now(),hp:__HON_VIET__.getUnits().filter(u=>u.id.startsWith("foe")).map(u=>u.hp),targets:a?.targets||[],st:__HON_VIET__.getState().mode,sound:__HON_VIET__.getState().sound,cacheBytes:c.bytes,cacheMax:c.maxBytes}})()`,true);
  if(r.done<0)throw Error('cast failed');if(!(r.cacheBytes>=0&&r.cacheMax>0&&r.cacheBytes<=r.cacheMax))throw Error('decoded atlas limit exceeded or unavailable');cachePeak=Math.max(cachePeak,r.cacheBytes);cacheMax=r.cacheMax;
  if(fallback&&!preflight&&r.preflight){
   preflight=r.preflight;
   const p=preflight;
   assert.ok(Number.isInteger(p.pages)&&p.pages>0&&p.bytes>0&&p.bytes<=Math.min(p.budget,28*2**20),'missing-page real preflight working set');
   assert.equal(p.timeoutMs,Math.max(4000,Math.min(preflightCeilingMs,p.pages*1100)),'actual runtime preflight deadline');
   assert.equal(p.ready,false,'deliberately blocked scene page must stay unavailable');
   assert.equal(p.skipped,false,'fallback must be a genuine timeout, not skip');
   assert.ok(p.elapsedMs>=p.timeoutMs&&p.elapsedMs<=p.timeoutMs+100,'decode wait met the finite runtime deadline');
   frameLimit=normalFrames+Math.ceil(p.timeoutMs/STEP);
   console.log('HV_KD_FALLBACK_PREFLIGHT:'+JSON.stringify({preflight:p,normalFrames,frameLimit}));
  }
  const wall=r.wall-t0,key=r.hp.join(',');
  if(!doneFrame&&hps.at(-1)?.hp!==key)hps.push({wall:Math.round(wall),sourceAge:r.age,hp:key});
  if(!doneFrame&&r.age!==null)samples.push([Math.round(wall),r.age]);
  if(r.age!=null)while(shot<marks.length&&r.age>=marks[shot]){
   const img=await page.send('Page.captureScreenshot',{format:'jpeg',quality:90});writeFileSync(join(out,String(marks[shot]).padStart(4,'0')+'.jpg'),Buffer.from(img.data,'base64'));
   shots.push({requested:marks[shot],actual:r.age,wall:Math.round(wall),hp:r.hp,targets:r.targets});shot++;
  }
  if(record){const img=await page.send('Page.captureScreenshot',{format:'jpeg',quality:84});writeFileSync(join(out,'f'+String(frames.length).padStart(4,'0')+'.jpg'),Buffer.from(img.data,'base64'));frames.push({wall,age:r.age,hp:r.hp});}
  if(r.done&&!doneFrame){doneFrame=n+1;doneWall=Math.round(r.done-t0);final=r.final;}
  if(doneFrame&&n>=doneFrame+(record?42:2))break;
 }
 const err=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300));
 const initial=await page.evaluate('__castInitial');assert.deepEqual(initial,castBoundary.units,'native forced action starts at exact armed snapshot');const cues=await page.evaluate('__cues'),profile=await page.evaluate('({userAgent:navigator.userAgent,deviceMemory:navigator.deviceMemory||null})'),paints=await page.evaluate('__nightPaints'),proof=await page.evaluate('(window.__HV_VFX_TIMING_PROOF||[]).filter(x=>x.actor==="me")'),failRequests=br.requestLog.filter(r=>r.status>=400&&/\/khiet-dan\//.test(r.url));
 const report={revision:process.env.HV_KD_REVISION||'local',candidate:process.env.HV_KD_CANDIDATE==='1',side,speed,size,record,count,dpr,profile,shots,hps,samples,cues:cues.map(([t,c,rate])=>[Math.round(t-t0),c,rate]),proof:proof.map(x=>({...x,at:Math.round(x.at-t0)})),doneWall,frames,armed,castBoundary,initial,final,cachePeak,cacheMax,fallback,preflight,frameLimit,captureFrames:Math.min(n+1,frameLimit),errors:err,failRequests,paints};
 writeFileSync(join(out,'meta.json'),JSON.stringify(report,null,2));
 console.log('HV_KD_CAST:'+JSON.stringify({revision:report.revision,side,speed,size,count,hps,doneWall,cues:report.cues.filter(([,c])=>c.startsWith('khiet-dan-ultimate')),shots:shots.length,armed:{round:armed.round,actionCount:armed.actionCount,currentId:armed.currentId},paints,cachePeak,cacheMax,preflight,frameLimit,captureFrames:report.captureFrames,errors:err,failRequests}));
 if(err.length||failRequests.length||!doneFrame||shot!==marks.length||hps.length!==7||hps[0].hp!==new Array(count).fill(90000).join(',')||shots.some(s=>s.targets.length!==count))throw Error('incomplete native cast or six hit sequence');
 if(fallback){
  assert.ok(preflight&&!preflight.ready&&!preflight.skipped,'actual timeout observed before completing the fallback cast');
  assert.ok(report.captureFrames<=frameLimit&&doneWall<=frameLimit*STEP,'fallback completed within the bounded capture horizon');
 }
 if(report.candidate){
  for(const key of ['sky','meteor','pool','cloud','blast','shards'])if(!Object.entries(paints).some(([file,n])=>file.startsWith('vfx-bd-night-'+key+'-')&&n>0))throw Error('native painter never drew '+key);
 }else if(Object.keys(paints).length)throw Error('baseline unexpectedly used new assets');
 if(record){
  if(frames.length<150||frames.some((f,i)=>i>0&&Math.abs(f.wall-frames[i-1].wall-STEP)>.15))throw Error('actual recording clock discontinuity');
  for(const f of ['ultimate.wav','ultimate-vfx.wav','ultimate-hit.wav'])copyFileSync(join(repo,'assets/audio/sfx/khiet-dan',f),join(out,f));
 }
}catch(e){failure=e;console.error(String(e.stack||e));console.error('Capture state',await page.evaluate('JSON.stringify({mode:__HON_VIET__?.getState?.().mode,units:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp]),age:window.__HV_AUTHORED_QA?.().actions,errors:window.__mgErrs})').catch(()=>''));}
finally{await br.close();}
if(failure)process.exitCode=1;

