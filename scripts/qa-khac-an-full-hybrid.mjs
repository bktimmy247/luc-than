// Native game, real actor and renderer. Disposable QA roster, no game/save mutations.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';import assert from 'node:assert/strict';
const [,,label='candidate']=process.argv, candidate=label==='candidate', OUT=resolve('evidence/khac-an-full',label),STEP=1000/60;
mkdirSync(OUT,{recursive:true});
const q=readFileSync('scripts/qa-atk-ba-tuong.mjs','utf8'),i=q.indexOf('const FC=`'),j=q.indexOf('`;',i+10);
assert.ok(i>=0&&j>=0);const FC=q.slice(i+10,j);
const cases=[
 {name:'player-x1-mobile6',side:'player',speed:1,n:6,w:390,h:844,record:true},
 {name:'enemy-x1-mobile6',side:'enemy',speed:1,n:6,w:390,h:844},
 {name:'player-x3-mobile6',side:'player',speed:3,n:6,w:320,h:568},
 {name:'enemy-x3-landscape6',side:'enemy',speed:3,n:6,w:960,h:540},
 {name:'player-x1-desktop2',side:'player',speed:1,n:2,w:960,h:540},
 {name:'enemy-x1-iphone6-first',side:'enemy',speed:1,n:6,w:390,h:844,ios:true},
 {name:'player-x1-missing-page6',side:'player',speed:1,n:6,w:390,h:844,ios:true,missing:true}
];
const allies=['tho_a','khac_an_lao_tuong','nyx','tieu_linh','lang_nguyet','da_diep'],foes=['cu_luc','tuyet_vo_ngan','tan_nguyet','ky_nuong','long_ky_lenh_chu','hau_tho_dia_mau'];
const unit=(id,s,team,slot,spd,energy)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:id==='me'?2200:900,def:80,speed:spd,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const snap=`__HON_VIET__.getUnits().map(x=>({id:x.id,hp:x.hp,maxHp:x.maxHp,atk:x.atk,energy:x.energy,shield:x.shield||0,x:x.x,y:x.y,statuses:(x.statuses||[]).map(s=>({type:s.type,turns:s.turns??s.duration??null,power:s.power??s.value??null,stacks:s.stacks??null,shieldRemaining:s.shieldRemaining??null,sourceId:s.sourceId??null})).sort((a,b)=>a.type.localeCompare(b.type))})).sort((a,b)=>a.id.localeCompare(b.id))`;
const OBS=String.raw`(()=>{window.__kaOld={};window.__kaCrops={};window.__kaNew={};window.__kaNewCrops={};window.__kaDrawErrors=[];const orig=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...args){const path=String(im?.src||'');let result;try{result=orig.call(this,im,...args);}catch(e){__kaDrawErrors.push({path,error:String(e)});throw e;}if(path.includes('/khac-an-lao-tuong/')){const m=path.match(/(vfx-(?:basic|ultimate|ka-full-hybrid)-[a-f0-9]+|lu-(?:chip|cloud|cracks|dust|glow|light|print|seal)-[a-f0-9]+)\.webp/);if(m){const file=m[0],newArt=file.startsWith('vfx-ka-full-hybrid-'),counts=newArt?__kaNew:__kaOld,crops=newArt?__kaNewCrops:__kaCrops;counts[file]=(counts[file]||0)+1;if(args.length===8){const k=args.slice(0,4).join(',');const t=crops[file]||(crops[file]={});t[k]=(t[k]||0)+1;}}}return result;};})();`;
const br=await startBrowser(),results=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(const c of cases){
 const dir=join(OUT,c.name);mkdirSync(dir,{recursive:true});const p=await br.page(c.w,c.h,c.w<600?1.4:1),row={...c};results.push(row);const requestStart=br.requestLog.length;let failure;
 try{
  if(c.ios){await p.send('Network.setCacheDisabled',{cacheDisabled:true});await p.send('Network.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'});await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});}
  if(c.missing&&candidate)await p.send('Network.setBlockedURLs',{urls:['*vfx/khac-an-lao-tuong/vfx-ka-full-hybrid-*']});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:'(()=>{globalThis.__HV_TURN_HOLD=true;let z=481723;Math.random=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);})();'+FC+(c.ios?'Object.defineProperty(navigator,"maxTouchPoints",{get:()=>5});':'')});
  const other=c.side==='player'?'enemy':'player',session='khac-full-'+label+'-'+c.name,heroes=[...allies.map((s,k)=>unit(k===1?'me':'ally'+k,s,c.side,k,k===1?400:90-k,k===1?100:0)),...foes.slice(0,c.n).map((s,k)=>unit('foe'+k,s,other,k,10-k,0))];
  const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'khac-full-'+c.name,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
  await p.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(250);
  await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
  await p.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length==='+heroes.length,60000);
  await p.evaluate('(()=>{if(__HON_VIET__.getState().mode!=="battle")__HON_VIET__.start()})()');await p.wait('__HON_VIET__.getState().mode==="battle"',60000);
  await p.evaluate('if(__HON_VIET__.getState().auto)__HON_VIET__.toggleAuto()');await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',90000);
  for(let n=0;n<4&&Number(await p.evaluate('__HON_VIET__.getState().speed'))!==c.speed;n++)await p.evaluate('document.getElementById("speedButton")?.click()');
  assert.equal(Number(await p.evaluate('__HON_VIET__.getState().speed')),c.speed);
  await p.evaluate(OBS);
  // Read-only diagnostic of the existing cache's admission calls; the wrapper
  // delegates exactly once to ensure and does not pin, warm or alter images.
  await p.evaluate(`(()=>{window.__kaAdmission=[];const C=window.__HV_NATIVE_ATLAS_CACHE,e=C.ensure.bind(C);C.ensure=(k,clip)=>{const im=e(k,clip);if(k.includes('vfx-ka-full-hybrid')||k==='legacy-ult:khac-an-lao-tuong:dust')__kaAdmission.push([performance.now(),k,!!im,!!(im?.complete&&im.naturalWidth)]);return im;};})()`);
  await p.evaluate(`(()=>{window.__cues=[];window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];const S=window.HonVietSfx;if(S&&S.play){const base=S.play.bind(S);const w=(key,o)=>{__cues.push([performance.now(),key,Number(o?.playbackRate)||1]);return base(key,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==='play'?w:typeof t[k]==='function'?t[k].bind(t):t[k]});}__FC.freeze();})()`);
  for(let n=0;n<4;n++)await p.evaluate(`__FC.step(${STEP})`,true);
  row.armed=await p.evaluate('(()=>{const q=__HON_VIET__.getState();return {round:q.round,actionCount:q.actionCount,currentId:q.currentId}})()');
  assert.equal(row.armed.actionCount,0);assert.equal(row.armed.currentId,null);row.initial=await p.evaluate(snap);assert.ok(row.initial.every(u=>u.hp===90000));
  const t0=await p.evaluate(`(()=>{const t=performance.now();window.__castStartDate=Date.now();window.__castDone=0;window.__final=null;__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>{window.__castDone=ok?performance.now():-1;window.__final=${snap};},e=>{window.__castDone=-1;__cues.push([performance.now(),"ERR "+e,1])});return t;})()`);
  const marks=[1722,2222,2500,2822,2922,3120,3222,3320,3402,3500,3582,3700,3850,3980],shots=[],hps=[],samples=[],frames=[];let active=null,done=0,n=0,peak=0,maxBytes=0;
  const maxFrames=c.missing&&candidate?1500:1050;
  for(;n<maxFrames;n++){
   // CDP's virtual frame clock normally runs faster than network/image.decode.
   // The deliberately blocked cold-page case must give the actual decoder the
   // same wall-clock cadence as an ordinary device, without warming any page
   // or changing game state. Preserve ALL original paint assertions.
   if(c.missing)await sleep(STEP);
   const r=await p.evaluate(`(async()=>{await __FC.step(${STEP});const a=__HV_AUTHORED_QA().actions.find(q=>q.actor==="me"&&q.kind==="ultimate"),U=__HON_VIET__.getUnits(),cache=__HV_NATIVE_ATLAS_CACHE.inspect();return {done:window.__castDone,final:window.__final,age:a?.age??null,wall:performance.now(),hp:U.filter(u=>u.id.startsWith("foe")).map(u=>u.hp),ally:U.filter(u=>!u.id.startsWith("foe")).map(u=>u.hp),targets:a?.targets||[],preflight:a?.preflight??null,cache:{bytes:cache.bytes,maxBytes:cache.maxBytes}}})()`,true);
   assert.ok(r.done>=0,'native cast failed');peak=Math.max(peak,r.cache.bytes);maxBytes=r.cache.maxBytes;if(r.preflight)row.preflight=r.preflight;
   const wall=r.wall-t0,key=r.hp.join(',')+'|'+r.ally.join(',');
   if(!done&&hps.at(-1)?.hp!==key)hps.push({wall:Math.round(wall),sourceAge:r.age,hp:key});
   if(!done&&r.age!=null)samples.push([Math.round(wall),r.age]);
   if(r.age!=null&&active==null){active=r.wall;row.targets=r.targets;}
   while(r.age!=null&&shots.length<marks.length&&r.age>=marks[shots.length]){
    const mark=marks[shots.length],img=await p.send('Page.captureScreenshot',{format:'jpeg',quality:89});writeFileSync(join(dir,'age-'+mark+'.jpg'),Buffer.from(img.data,'base64'));shots.push({mark,actual:r.age,wall:Math.round(wall)});
   }
   if(c.record&&active!==null){const img=await p.send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(join(dir,'f'+String(frames.length).padStart(4,'0')+'.jpg'),Buffer.from(img.data,'base64'));frames.push({wall,age:r.age,hp:r.hp,ally:r.ally});}
   if(r.done&&!done){done=n+1;row.doneWall=Math.round(r.done-t0);row.final=r.final;}
   if(done&&n>=done+190)break;
  }
  assert.ok(done&&n>=done+190,'native cast plus 190-frame tail must finish within bounded horizon');assert.ok(active!==null&&shots.length>=12);row.activeWall=Math.round(active-t0);row.afterTail=await p.evaluate(snap);row.shots=shots;row.hps=hps;row.samples=samples;row.frames=frames;row.cachePeak=peak;row.cacheMax=maxBytes;
  assert.ok(peak<=maxBytes&&maxBytes>0,'actual cache within configured cap');
  row.cues=(await p.evaluate('__cues')).map(([t,k,v])=>[Math.round(t-t0),k,v]);row.proof=(await p.evaluate('(window.__HV_VFX_TIMING_PROOF||[]).filter(x=>x.actor==="me")')).map(x=>({...x,at:Math.round(x.at-t0)}));
  const contacts=row.proof.filter(x=>x.marker==='stage-hit');assert.equal(contacts.length,c.n);assert.equal(new Set(contacts.map(x=>x.target)).size,c.n);
  assert.ok(row.final&&row.final.filter(u=>u.id.startsWith('foe')).every(u=>u.hp<90000),'each foe actual HP changed');
  row.timeout=await p.evaluate(`(()=>{const x=window.__HV_AUTHORED_LAST_TIMEOUT;return x?{hero:x.hero,keys:x.keys,elapsed:x.at-window.__castStartDate}:null})()`);
  // The actual built legacy renderer is lexical inside the engine closure,
  // not a public QA API. Preserve its diagnostic when observable; otherwise
  // directly assert successful underlying canvas draws and zero exceptions.
  row.legacyProbe=await p.evaluate('typeof legacyUltScene==="undefined"?{observable:false}:{observable:true,lastError:legacyUltScene.lastError==null?null:String(legacyUltScene.lastError)}');
  row.drawErrors=await p.evaluate('__kaDrawErrors');assert.deepEqual(row.drawErrors,[],'no underlying canvas draw exceptions (including those caught by legacy pass)');
  if(row.legacyProbe.observable)assert.equal(row.legacyProbe.lastError,null);
  row.admission=(await p.evaluate('window.__kaAdmission')).map(([t,k,im,ready])=>[Math.round(t-t0),k,im,ready]);

  row.paints=await p.evaluate('__kaOld');row.oldCrops=await p.evaluate('__kaCrops');row.newPaints=await p.evaluate('__kaNew');row.newCrops=await p.evaluate('__kaNewCrops');
  for(const k of ['chip','cloud','cracks','dust','light','print','seal'])assert.ok(Object.entries(row.paints).some(([f,n])=>f.startsWith('lu-'+k+'-')&&n>0),'old legacy '+k);
  for(const f of ['vfx-basic-aeb1a9fc.webp','vfx-ultimate-5159d1ab.webp'])assert.ok(row.paints[f]>0,'original authored page '+f);
  if(candidate&&!c.missing){
   assert.ok(row.newPaints['vfx-ka-full-hybrid-42355e26.webp']>0,'new authored hybrid atlas drawn');
   const crops=Object.keys(row.newCrops['vfx-ka-full-hybrid-42355e26.webp']||{}).map(s=>s.split(',').map(Number)),frameset=new Set(crops.map(([x,y,w,h])=>Math.floor(x/252)+7*Math.floor(y/164)));
   row.newFrameSet=[...frameset].sort((a,b)=>a-b);
   for(const [lo,hi] of [[0,5],[6,11],[12,17],[18,20]])assert.ok(row.newFrameSet.some(f=>f>=lo&&f<=hi),'new actual crop group '+lo+'-'+hi);
  }else assert.deepEqual(row.newPaints,{},'no new art for baseline/actual blocked page');
  if(candidate&&c.missing){
   // This data-only sweep/strike scene is NOT a spectacle/backdrop preflight.
   // The unchanged ordinary awaitAuthoredClips deadline is 4000ms. Prove the
   // real timeout marker contains the targeted new key, then exact old draws.
   assert.equal(row.timeout?.hero,'khac_an_lao_tuong');
   assert.ok(row.timeout?.keys?.includes('vfx-ka-full-hybrid'));
   assert.ok(row.timeout.elapsed>=4000&&row.timeout.elapsed<=4100,'actual bounded ordinary deadline');
   assert.ok(row.activeWall>=4000&&row.activeWall<=7200,'cast starts after bounded timeout (+ native SFX prep)');
   assert.deepEqual(row.drawErrors,[],'native fallback contains zero actual canvas exceptions');
   assert.ok(row.admission.some(x=>x[1].includes('vfx-ka-full-hybrid')),'new page genuinely attempted before fallback');
   assert.ok(!row.admission.some(x=>x[0]>row.activeWall+17&&x[1].includes('vfx-ka-full-hybrid')),'no failed new-page request after native cast starts');
   assert.ok(row.admission.some(x=>x[1]==='legacy-ult:khac-an-lao-tuong:dust'&&x[3]),'original dust ready on native contact');
  }
  row.errors=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);// /__blank is our deliberate 404 navigation to establish same-origin
  // sessionStorage; browsers also request an optional /favicon.ico. Neither is a game asset.
  const requests=br.requestLog.slice(requestStart).filter(e=>e.status>=400);
  row.fixtureHttp=requests.filter(e=>e.status===404&&['/__blank','/favicon.ico'].includes(e.url));
  row.failRequests=requests.filter(e=>!(e.status===404&&['/__blank','/favicon.ico'].includes(e.url)));
  assert.deepEqual(row.errors,[]);assert.deepEqual(row.failRequests,[]);
  if(c.record){assert.ok(frames.length>=250&&frames.every((f,i)=>i===0||Math.abs(f.wall-frames[i-1].wall-STEP)<.15),'real continuous capture');for(const f of ['ultimate.wav','ultimate-vfx.wav','ultimate-hit.wav'])copyFileSync(join('assets/audio/sfx/khac-an-lao-tuong',f),join(dir,f));}

  // Unblock the optional page, then repeat the same actor through the existing
  // qaForceAuthoredAction entry (which solely arms test energy). It proves the
  // first visual fallback did not mutate the canonical hero or a global flag.
  if(candidate&&c.missing){
   await p.send('Network.setBlockedURLs',{urls:[]});
   await p.evaluate(`(()=>{window.__kaNew={};window.__kaNewCrops={};window.__kaOld={};window.__kaCrops={};window.__kaAdmission=[];window.__kaDrawErrors=[];window.__HV_VFX_TIMING_PROOF=[];window.__kaFirstTimeout=window.__HV_AUTHORED_LAST_TIMEOUT;window.__retryDone=0;window.__retryBefore=${snap};__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>window.__retryDone=ok?performance.now():-1,e=>{window.__retryDone=-1;});})()`);
   let retryDone=0,m=0,retryPeak=0;
   for(;m<1050;m++){await sleep(STEP);const r=await p.evaluate(`(async()=>{await __FC.step(${STEP});const p=__HV_NATIVE_ATLAS_CACHE.inspect();return {done:window.__retryDone,bytes:p.bytes,maxBytes:p.maxBytes}})()`,true);assert.ok(r.done>=0);retryPeak=Math.max(retryPeak,r.bytes);assert.ok(r.bytes<=r.maxBytes);
    if(r.done){if(!retryDone)retryDone=m+1;if(m>=retryDone+190)break;}}
   assert.ok(retryDone&&m>=retryDone+190,'second real cast completes and aftermath');
   const after=await p.evaluate(snap),before=await p.evaluate('__retryBefore'),newDraws=await p.evaluate('__kaNew'),oldDraws=await p.evaluate('__kaOld'),contacts=await p.evaluate('window.__HV_VFX_TIMING_PROOF.filter(x=>x.actor==="me"&&x.marker==="stage-hit")');
   assert.equal(contacts.length,c.n);assert.equal(new Set(contacts.map(x=>x.target)).size,c.n);assert.ok(after.filter(u=>u.id.startsWith('foe')).every(u=>u.hp<before.find(x=>x.id===u.id).hp));assert.equal(after.find(u=>u.id==='me').energy,40);
   assert.ok(newDraws['vfx-ka-full-hybrid-42355e26.webp']>0,'same actor next native cast restores new visual');
   for(const k of ['chip','cloud','cracks','dust','light','print','seal'])assert.ok(Object.entries(oldDraws).some(([f,n])=>f.startsWith('lu-'+k+'-')&&n>0),'second cast old legacy '+k);
   assert.equal(await p.evaluate('window.__HV_AUTHORED_LAST_TIMEOUT===window.__kaFirstTimeout'),true,'no new timeout after optional image becomes available');
   const retryErrors=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   const retryHttp=br.requestLog.slice(requestStart).filter(e=>e.status>=400&&!(e.status===404&&['/__blank','/favicon.ico'].includes(e.url)));
   const retryDrawErrors=await p.evaluate('__kaDrawErrors');assert.deepEqual(retryErrors,[]);assert.deepEqual(retryHttp,[]);assert.deepEqual(retryDrawErrors,[]);
   row.retry={newDraws,oldDraws,contacts:contacts.length,cachePeak:retryPeak,before,after,tail:m-retryDone,errors:retryErrors,http:retryHttp,drawErrors:retryDrawErrors};
  }
  row.record=!!c.record;row.candidate=candidate;row.revision=process.env.HV_KA_REVISION||'local';row.size=c.w+'x'+c.h;row.count=c.n;row.completed=true;
  writeFileSync(join(dir,'meta.json'),JSON.stringify(row,null,2));
  console.log('HV_KA_FULL_CASE',c.name,JSON.stringify({old:row.paints,new:row.newPaints,newFrames:row.newFrameSet,contacts:contacts.length,preflight:row.preflight,peak,maxBytes,done:row.doneWall,tail:n-done,final:row.final,cues:row.cues}));
 }catch(e){row.error=String(e.stack||e);console.error('HV_KA_FULL_ERR',c.name,row.error);try{await p.screenshot(join(dir,'failure.png'));}catch{}}
 finally{await p.close().catch(()=>{});}
}
await br.close();writeFileSync(join(OUT,'report.json'),JSON.stringify({label,revision:process.env.HV_KA_REVISION||'local',results},null,2));
if(results.some(r=>!r.completed||r.error))process.exitCode=1;
