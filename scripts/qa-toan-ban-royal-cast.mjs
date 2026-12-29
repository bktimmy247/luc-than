// Genuine native QA. Test real AOE contacts/crit buff and low-HP execute fixture
// using the existing QA battle configuration; no mock rendering or save writes.
// Actual CDP frames at 60 Hz.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [repo0,out0,side='player',speed0='1',size='390x804',count0='6',mode='stills']=process.argv.slice(2);
const repo=resolve(repo0),out=resolve(out0),speed=Number(speed0),count=Number(count0),record=mode==='record',marks=[1450,1800,2120,2260,2390,2520,2580,2660,2790,2900,3010];
mkdirSync(out,{recursive:true});process.chdir(repo);
const {startBrowser}=await import(pathToFileURL(join(repo,'scripts/qa-battle-readiness-browser.mjs')));
const q=readFileSync(join(repo,'scripts/qa-atk-ba-tuong.mjs'),'utf8'),i=q.indexOf('const FC=`'),j=q.indexOf('`;',i+10);if(i<0||j<0)throw Error('existing QA frame clock missing');const FC=q.slice(i+10,j);
const [W,H]=size.split('x').map(Number),dpr=W<600?2:1,other=side==='player'?'enemy':'player',STEP=1000/60,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const allies=['tho_a','toan_ban_thuong_nhan','nyx','tieu_linh','lang_nguyet','da_diep'],foes=['cu_luc','tuyet_vo_ngan','tan_nguyet','ky_nuong','long_ky_lenh_chu','hau_tho_dia_mau'];
const unit=(id,s,team,slot,spd,energy)=>({id,sourceId:s,name:s,team,slot,hp:(count===2&&id==='foe0'?3750:90000),atk:id==='me'?2200:900,def:80,speed:spd,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const heroes=[...allies.map((s,k)=>unit(k===1?'me':'ally'+k,s,side,k,k===1?400:90-k,k===1?100:0)),...foes.slice(0,count).map((s,k)=>unit('foe'+k,s,other,k,10-k,0))];
const br=await startBrowser(),page=await br.page(W,H,dpr);let failure=null;
const hps=[],shots=[],frames=[],samples=[];
try{
 if(W<600)await page.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
 const OBS=String.raw`(()=>{window.__nightPaints={};const orig=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(image,...args){const p=String(image?.src||'').match(/\/toan-ban-thuong-nhan\/(vfx-(?:tb-royal|bd|ultimate|basic)-[^/]+\.webp)/);if(p)window.__nightPaints[p[1]]=(window.__nightPaints[p[1]]||0)+1;return orig.call(this,image,...args);};})();`;
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:FC+'\nwindow.__HV_TURN_HOLD=true;\n'+OBS});
 const session='tb-gold-'+size+'-'+side+'-'+speed+'-'+count,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'tb-gold-20261228-'+side+'-'+count,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await page.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(300);
 await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await page.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
 await page.wait(`!!window.__HON_VIET__&&__HON_VIET__.getUnits().length===${6+count}`,60000);
 // The existing qaSplus42 startup flag substitutes a DIFFERENT roster.
 // Enable its read-only native status/event panel only after the correct
 // fixture is loaded, without navigating/reinitializing the game.
 if(count===2)await page.evaluate('history.replaceState(null,"",location.href+"&qaSplus42=1")');
 await page.evaluate('(()=>{const a=__HON_VIET__;if(a.getState().mode!=="battle")a.start();if(a.getState().auto)a.toggleAuto?.()})()');await page.wait('__HON_VIET__.getState().mode==="battle"',60000);
 // Existing scheduler hold: isolate this real cast from the following turn.
 await page.evaluate('(()=>{__FC.freeze();window.__HV_TURN_HOLD=true;})()');
 const wounded=[];
 for(let n=0;n<4&&Number(await page.evaluate('__HON_VIET__.getState().speed'))!==speed;n++)await page.evaluate('document.getElementById("speedButton")?.click()');
 if(Number(await page.evaluate('__HON_VIET__.getState().speed'))!==speed)throw Error('wrong native speed');
 await page.evaluate(`(()=>{window.__cues=[];window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];const S=window.HonVietSfx;if(S&&S.play){const p=S.play.bind(S),fn=(c,o)=>{__cues.push([performance.now(),c,Number(o?.playbackRate)||1]);return p(c,o)};try{S.play=fn}catch(e){}if(S.play!==fn)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==="play"?fn:typeof t[k]==="function"?t[k].bind(t):t[k]});}})()`);
 for(let n=0;n<4;n++)await page.evaluate('__FC.step(16.6666667)',true);
 const t0=await page.evaluate(`(()=>{const t=performance.now();window.__HV_TURN_HOLD=true;window.__initial=__HON_VIET__.getUnits().map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp,energy:u.energy,shield:u.shield,statuses:u.statuses}));window.__done=0;window.__final=null;__HON_VIET__.qaForceAuthoredAction("me","ultimate").then(ok=>{if(!ok){window.__done=-1;return}window.__done=performance.now();window.__final=__HON_VIET__.getUnits().map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp,energy:u.energy,shield:u.shield,statuses:u.statuses}));},e=>{window.__done=-1;window.__cues.push([performance.now(),"ERR "+e,1])});return t})()`);
 await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',25000);
 let shot=0,doneFrame=0,doneWall=0,final=null,n=0;
 for(;n<720;n++){
  const r=await page.evaluate(`(async()=>{await __FC.step(${STEP});const a=__HV_AUTHORED_QA().actions.find(q=>q.actor==="me"&&q.kind==="ultimate");const U=__HON_VIET__.getUnits();return {done:window.__done,final:window.__final,age:a?.age??null,wall:performance.now(),hp:U.filter(u=>u.id.startsWith("foe")).map(u=>u.hp),ally:U.filter(u=>!u.id.startsWith("foe")).map(u=>u.hp),targets:a?.targets||[],st:__HON_VIET__.getState().mode,sound:__HON_VIET__.getState().sound}})()`,true);
  if(r.done<0)throw Error('cast failed');
  const wall=r.wall-t0,key=r.hp.join(',')+'|'+r.ally.join(',');
  if(!doneFrame&&hps.at(-1)?.hp!==key)hps.push({wall:Math.round(wall),sourceAge:r.age,hp:key});
  if(!doneFrame&&r.age!==null)samples.push([Math.round(wall),r.age]);
  if(r.age!=null)while(shot<marks.length&&r.age>=marks[shot]){
   const img=await page.send('Page.captureScreenshot',{format:'jpeg',quality:90});writeFileSync(join(out,String(marks[shot]).padStart(4,'0')+'.jpg'),Buffer.from(img.data,'base64'));
   shots.push({requested:marks[shot],actual:r.age,wall:Math.round(wall),hp:r.hp,ally:r.ally,targets:r.targets});shot++;
  }
  if(record){const img=await page.send('Page.captureScreenshot',{format:'jpeg',quality:84});writeFileSync(join(out,'f'+String(frames.length).padStart(4,'0')+'.jpg'),Buffer.from(img.data,'base64'));frames.push({wall,age:r.age,hp:r.hp,ally:r.ally});}
  if(r.done&&!doneFrame){doneFrame=n+1;doneWall=Math.round(r.done-t0);final=r.final;}
  if(doneFrame&&n>=doneFrame+(record?48:2))break;
 }
 const err=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300));
 const initial=await page.evaluate('__initial'),cues=await page.evaluate('__cues'),profile=await page.evaluate('({userAgent:navigator.userAgent,deviceMemory:navigator.deviceMemory||null})'),paints=await page.evaluate('__nightPaints'),proof=await page.evaluate('(window.__HV_VFX_TIMING_PROOF||[]).filter(x=>x.actor==="me")'),failRequests=br.requestLog.filter(r=>r.status>=400&&/\/toan-ban-thuong-nhan\//.test(r.url));
 const evidence=count===2?await page.evaluate('JSON.parse(document.querySelector("#splus-evidence")?.textContent||"{}")'):null;
 const report={evidence,revision:process.env.HV_TB_REVISION||'local',candidate:process.env.HV_TB_CANDIDATE==='1',side,speed,size,record,count,dpr,profile,wounded,shots,hps,samples,cues:cues.map(([t,c,rate])=>[Math.round(t-t0),c,rate]),proof:proof.map(x=>({...x,at:Math.round(x.at-t0)})),doneWall,frames,initial,final,errors:err,failRequests,paints};
 writeFileSync(join(out,'meta.json'),JSON.stringify(report,null,2));
 const contact=report.proof.filter(x=>x.marker==='stage-hit'),damage=final?.filter(x=>x.id.startsWith('foe')).reduce((n,t)=>n+(initial.find(x=>x.id===t.id)?.hp||0)-t.hp,0),exec=(evidence?.events||[]).filter(x=>x.type==='authoredExecute'&&x.sourceId==='me');
 console.log('HV_TB_CAST:'+JSON.stringify({revision:report.revision,side,speed,size,count,wounded,hps,doneWall,damage,exec,contact,cues:report.cues.filter(([,c])=>c.startsWith('toan-ban-thuong-nhan-ultimate')),shots:shots.length,paints,errors:err,failRequests}));
 if(err.length||failRequests.length||!doneFrame||shot!==marks.length||contact.length!==count||new Set(contact.map(c=>c.target)).size!==count||shots.some(s=>s.targets.length!==count)||!(damage>0))throw Error('incomplete actual native cast/contact/damage');
 if(!final.find(t=>t.id==='me')?.statuses.some(s=>s.type==='critDamage'&&s.power===.30&&s.turns===2))throw Error('native critDamage +30% 2-turn not applied');
 if(count===2&&(!exec.length||!exec.some(e=>e.targetId==='foe0'&&e.belowHp===.15)))throw Error('expected real authoredExecute below 15% via native QA evidence: '+JSON.stringify(evidence?.events?.filter(e=>e.sourceId==='me')));
 if(report.candidate){
  for(const key of ['vfx-tb-royal-board','vfx-tb-royal-coin','vfx-tb-royal-burst','vfx-bd-cloud','vfx-bd-ground','vfx-bd-sprites'])if(!Object.entries(paints).some(([file,n])=>file.startsWith(key+'-')&&n>0))throw Error('native painter never drew '+key);
 }else if(Object.keys(paints).some(k=>k.startsWith('vfx-tb-royal')||k.startsWith('vfx-bd-')))throw Error('baseline unexpectedly used new assets');
 if(!Object.entries(paints).some(([k,n])=>k==='vfx-ultimate-b6630e91.webp'&&n>0))throw Error('owner actual sigil/tornado never drawn');
 if(record){
  if(frames.length<120||frames.some((f,i)=>i>0&&Math.abs(f.wall-frames[i-1].wall-STEP)>.15))throw Error('actual recording clock discontinuity');
  for(const f of ['ultimate.wav','ultimate-vfx.wav','ultimate-hit.wav'])copyFileSync(join(repo,'assets/audio/sfx/toan-ban-thuong-nhan',f),join(out,f));
 }
}catch(e){failure=e;console.error(String(e.stack||e));console.error('Capture state',await page.evaluate('JSON.stringify({mode:__HON_VIET__?.getState?.().mode,units:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp]),age:window.__HV_AUTHORED_QA?.().actions,errors:window.__mgErrs})').catch(()=>''));}
finally{await br.close();}
if(failure)process.exitCode=1;
