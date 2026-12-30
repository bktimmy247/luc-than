// Real built game, isolated qaPhase01 roster and native action owner. No battle logic or art mocked.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync,readFileSync,rmSync,copyFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [,,label='candidate']=process.argv,OUT=resolve('evidence/tieu-linh-full',label),STEP=1000/60;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));mkdirSync(OUT,{recursive:true});
const FC=`(()=>{const rp=performance.now.bind(performance),rst=window.setTimeout.bind(window),rct=window.clearTimeout.bind(window),rraf=window.requestAnimationFrame.bind(window),rd=Date.now;
let fr=false,now=0,id=1e8,ts=new Map(),rafs=new Map();const d0=rd()-rp();performance.now=()=>fr?now:rp();Date.now=()=>d0+performance.now();
window.setTimeout=(f,ms,...a)=>{if(!fr)return rst(f,ms,...a);const i=++id;ts.set(i,{at:now+Math.max(0,+ms||0),f,a});return i;};window.clearTimeout=i=>{ts.delete(i);rct(i);};
window.requestAnimationFrame=f=>{const i=++id;rafs.set(i,f);if(!fr)rraf(()=>{const g=rafs.get(i);if(g&&!fr){rafs.delete(i);g(performance.now());}});return i;};window.cancelAnimationFrame=i=>rafs.delete(i);
const an=[],ea=Element.prototype.animate;Element.prototype.animate=function(...a){const x=ea.apply(this,a);if(fr){x.pause();an.push([x,now]);}return x;};
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
window.__FC={freeze(){now=rp();fr=true;},async step(ms){now+=ms;for(let k=0;k<12;k++){const due=[...ts].filter(([i,t])=>t.at<=now).sort((a,b)=>a[1].at-b[1].at);for(const [i,t] of due)if(ts.delete(i))try{t.f(...t.a);}catch(e){console.error(e);}await tick();if(!due.length&&k>2)break;}
 const q=[...rafs];rafs.clear();for(const [i,f] of q)try{f(now);}catch(e){console.error(e);}await tick();await tick();for(const [x,t] of an)try{x.currentTime=now-t;}catch(e){}return now;}};})();`;
const unit=(id,slug,team,slot,speed,atk=2200)=>({id,sourceId:slug,name:slug,team,slot,hp:90000,atk,def:80,speed,accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6,rarity:5});
const source=['khiet_dan','ky_nuong','cu_luc','tuyet_vo_ngan','tan_nguyet','lang_van'];
// Full six targets on one side and sparse two-target slots on the other, both speeds and view orientations.
const cases=[
 {name:'player-x1-mobile6',side:'player',speed:1,n:6,w:390,h:844,dpr:1.4,clip:true},
 {name:'enemy-x3-mobile2',side:'enemy',speed:3,n:2,w:320,h:568,dpr:1.4},
 {name:'enemy-x1-iPhone6v6',side:'enemy',speed:1,n:6,w:390,h:844,dpr:1.4,ios:true,cold:true},
 {name:'player-x3-landscape2',side:'player',speed:3,n:2,w:960,h:540,dpr:1},
 {name:'enemy-x1-landscape6',side:'enemy',speed:1,n:6,w:960,h:540,dpr:1},
 {name:'player-x1-fallback6',side:'player',speed:1,n:6,w:390,h:844,dpr:1.4,fallback:true,ios:true,cold:true},
 {name:'player-x1-shield2',side:'player',speed:1,n:2,w:390,h:844,dpr:1,shield:true}
];
// The existing QA anchor is in the built game closure. Attach a read-only proof to that disposable build only.
const builtPath=resolve('dist','battle.html'),builtOriginal=readFileSync(builtPath,'utf8'),anchor='window.__HV_AUTHORED_QA=()=>';
assert.equal(builtOriginal.split(anchor).length,2);
const probe="window.__HV_TL_PLAN_QA=()=>{const i=[...authoredActions].find(x=>x.actor.id==='me'&&x.kind==='ultimate');return i?.start?{age:Math.round(i.clock?vfxClockAge(i.clock,performance.now()-i.start):(performance.now()-i.start)*i.speed),rate:i.clock?.rate,targets:i.targets,plan:i.plan,hits:i.spec.hits}:null;};\n";
const instrumented=builtOriginal.replace(anchor,probe+anchor);assert.equal(instrumented.replace(probe,''),builtOriginal);writeFileSync(builtPath,instrumented);
const br=await startBrowser();const results=[];
const snapExpr=`__HON_VIET__.getUnits().map(x=>({id:x.id,hp:x.hp,maxHp:x.maxHp,energy:x.energy,shield:x.shield||0,x:x.x,y:x.y,statuses:(x.statuses||[]).map(s=>({type:s.type,turns:s.turns??s.duration??null,power:s.power??s.value??null,stacks:s.stacks??null,shieldRemaining:s.shieldRemaining??null,sourceId:s.sourceId??null})).sort((a,b)=>a.type.localeCompare(b.type))})).sort((a,b)=>a.id.localeCompare(b.id))`;
const WAV={'tieu-linh-ultimate':'assets/audio/sfx/tieu-linh/ultimate.wav','tieu-linh-ultimate-vfx':'assets/audio/sfx/tieu-linh/ultimate-vfx.wav','tieu-linh-ultimate-hit':'assets/audio/sfx/tieu-linh/ultimate-hit.wav','tieu-linh-passive':'assets/audio/sfx/tieu-linh/passive.wav'};
function emitFile(path){const b=readFileSync(path),sha=createHash('sha256').update(b).digest('hex'),chunk=18000,total=Math.ceil(b.length/chunk),name=path.split('/').at(-1);console.log('HV_TL_FILE_META:'+JSON.stringify({name,size:b.length,sha,total}));for(let i=0;i<total;i++)console.log('HV_TL_FILE:'+name+':'+i+':'+b.subarray(i*chunk,(i+1)*chunk).toString('base64'));}
function samplePeak(path){const pcm=execFileSync('ffmpeg',['-v','error','-i',path,'-ac','1','-ar','48000','-f','f32le','pipe:1']);const n=pcm.length/4,N=480,ring=new Float64Array(N);let sum=0,best=-1,pos=0;for(let i=0;i<n;i++){const v=pcm.readFloatLE(i*4),p=v*v,j=i%N;sum+=p-ring[j];ring[j]=p;if(i>=N-1&&sum>best){best=sum;pos=i-N+1;}}return pos/48;}
function encode(dir,name,count,cues,t0){
 // Some runners do not provide ffmpeg. Keep authentic native frames and source cue timeline for offline mux; never synthesize a clip or skip gameplay QA.
 try{execFileSync('ffmpeg',['-version'],{stdio:'ignore'});execFileSync('ffprobe',['-version'],{stdio:'ignore'});}catch(e){if(e?.code!=='ENOENT')throw e;return {rawFrames:true,frames:count,fps:60,t0,cues,source:'continuous real engine screenshots + exact original native SFX event trace'};}
 const clip=join(dir,name+'.mp4'),args=['-hide_banner','-loglevel','error','-y','-framerate','60','-i',join(dir,'frames','f%05d.jpg')];
 const selected=cues.filter(([t,c])=>WAV[c]&&t>=t0-100&&t<=t0+1000*count/60+100).map(([t,c,o])=>{
  const path=resolve('dist',WAV[c]);let start=0,ms=null,wall=t,gain=.60*(o?.gain??1);
  if(o?.accent){const peak=samplePeak(path);start=Math.max(0,peak-o.accent.before);ms=peak+o.accent.after-start;wall=(o.cuePerformanceMs??t)-(peak-start);}
  return {delay:Math.max(0,Math.round(wall-t0)),cue:c,start,ms,gain,path};
 });
 for(const {path} of selected)args.push('-i',path);
 if(selected.length){
  const f=selected.map((s,i)=>{let q='';if(s.ms!=null){const len=s.ms/1000,tail=Math.min(.07,len/3);q=`atrim=start=${s.start/1000}:duration=${len},asetpts=PTS-STARTPTS,afade=t=in:d=0.006,afade=t=out:st=${Math.max(0,len-tail)}:d=${tail},`;}return `[${i+1}:a]${q}volume=${s.gain},adelay=${s.delay}:all=1[a${i}]`;});
  f.push(selected.map((_,i)=>'[a'+i+']').join('')+`amix=inputs=${selected.length}:normalize=0,alimiter=limit=0.82,apad[a]`);
  args.push('-filter_complex',f.join(';'),'-map','0:v','-map','[a]','-c:a','aac','-b:a','96k','-shortest');
 }else args.push('-an');
 args.push('-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','24','-pix_fmt','yuv420p','-preset','veryfast','-movflags','+faststart',clip);
 execFileSync('ffmpeg',args,{stdio:'inherit'});const size=readFileSync(clip).length;assert.ok(size<10*1024*1024,'mobile clip limit '+size);
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,r_frame_rate','-of','json',clip],{encoding:'utf8'}));execFileSync('ffmpeg',['-v','error','-i',clip,'-f','null','-'],{stdio:'inherit'});
 if(label==='candidate'&&process.env.HV_TL_EMIT_VIDEO==='1'){emitFile(clip);for(const n of ['age-3140.jpg','age-3800.jpg'])emitFile(join(dir,n));}
 return {clip:name+'.mp4',frames:count,cues:selected.map(({cue,delay,start,ms,gain})=>({cue,delay,start,ms,gain})),info};
}
for(const cfg of cases){
 // Actual iPhone-UA render() caps paint at time-lastPaint >= 1000/30.
 // With accumulated 1000/60 IEEE-754 ticks the threshold alternates between
 // two and three ticks, producing arbitrary render phase across native starts.
 // Sample cold iPhone cases at the native cap plus 1 microsecond, WITHOUT
 // touching render(), its cap, cache, timer scheduling, or the combat clock.
 // Normal player review footage stays exact 60 fps. Same 3.167s tail duration.
 const frameStep=cfg.ios?1000/30+.001:STEP,tailFrames=cfg.ios?95:190;
 const row={...cfg,sampleWallMs:frameStep,tailFrames};results.push(row);const dir=join(OUT,cfg.name);mkdirSync(dir,{recursive:true});
 const p=await br.page(cfg.w,cfg.h,cfg.dpr);const requestFrom=br.requestLog.length;
 try{
  const foe=cfg.side==='player'?'enemy':'player',session='peach-'+label+'-'+cfg.name;
  const roster={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:'tieu-full-qa-'+cfg.name,combatSeed:'tieu-full-qa-'+cfg.name,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
   heroes:[unit('me','tieu_linh',cfg.side,1,400),unit('pal0','khac_an_lao_tuong',cfg.side,0,83),unit('pal1','lang_nguyet',cfg.side,5,82),...(cfg.ios?[unit('pal2','can_hon_phan_quan',cfg.side,2,81),unit('pal3','nguyet_diep',cfg.side,3,80),unit('pal4','xich_nhat_dao_dong',cfg.side,4,79)]:[]),
    ...source.slice(0,cfg.n).map((s,i)=>unit('foe'+i,cfg.shield&&i===1?'thach_thai_mau':s,foe,cfg.n===2?[1,4][i]:i,10-i,i===0?22000:2200))]};
  // Only the disposable QA fixture uses a seeded randomness stream; no runtime data edits.
  if(cfg.cold)await p.send('Network.setCacheDisabled',{cacheDisabled:true});
  if(cfg.ios){await p.send('Network.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1',platform:'iPhone'});await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});}
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:'(()=>{globalThis.__HV_TURN_HOLD=true;let z=481723;Math.random=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);})();'+FC+(cfg.ios?'Object.defineProperty(navigator,"maxTouchPoints",{get:()=>5});':'')});
  await p.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(250);
  await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(roster))})`);
  if(cfg.fallback&&label==='candidate'){await p.send('Network.enable',{});await p.send('Network.setBlockedURLs',{urls:['*vfx/tieu-linh/vfx-tieu-full-grove-*']});}
  await p.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length==='+roster.heroes.length,60000);
  await p.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
  await p.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await p.evaluate('if(__HON_VIET__.getState().auto)__HON_VIET__.toggleAuto()');await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',90000).catch(()=>{});
  await sleep(2500);
  // Prepare via real authored basic actions, not edited HP/statuses.
  if(!cfg.cold){assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('foe0','basic')"),true);await sleep(500);
  assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('me','basic')"),true);await sleep(500);
  // Separate shield case: native opposing Thạch Thai Mẫu ultimate creates real shield layers AFTER poison is applied.
  if(cfg.shield){assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('foe1','ultimate')"),true);await sleep(500);}}else{const st=await p.evaluate('__HON_VIET__.getState()');assert.equal(st.actionCount,0,'true cold first cast');assert.equal(st.currentId,null,'no scheduler turn');}
  await p.wait("document.getElementById('actionTotal')?.hidden===true",10000);
  row.map=await p.evaluate('new URL(window.__HV_BATTLE_MAPS.source()).pathname');assert.ok(row.map.includes('/backgrounds-v1/'));row.before=await p.evaluate(snapExpr);row.definedBudget=await p.evaluate('__HV_NATIVE_ATLAS_CACHE.inspect().configuredMaxBytes');if(cfg.ios){row.ua=await p.evaluate('navigator.userAgent');assert.match(row.ua,/iPhone/);assert.equal(row.definedBudget,130719744,'actual UA selects the current built 128 MiB-minus-reservation cache budget');}
  if(cfg.shield)assert.ok(row.before.some(x=>x.id.startsWith('foe')&&x.shield>0&&x.statuses.some(s=>s.type==='poison')),'actual poisoned target received native shield');
  if(!cfg.cold)assert.ok(row.before.some(x=>x.id.startsWith('foe')&&x.statuses.some(s=>s.type==='poison')),'native Tiểu Linh basic must apply poison');
  for(let q=0;q<4&&String(await p.evaluate('__HON_VIET__.getState().speed'))!==String(cfg.speed);q++)await p.evaluate("document.getElementById('speedButton')?.click()");
  assert.equal(String(await p.evaluate('__HON_VIET__.getState().speed')),String(cfg.speed));
  row.sound=await p.evaluate('__HON_VIET__.getState().sound');
  await p.evaluate(`(()=>{window.__cues=[];window.__tlNew={};window.__tlOld={};window.__tlCrops={};window.__tlNewCrops={};window.__tlLingers=0;window.__tlErrors=[];window.__tlAdmission=[];window.__tlCacheCells=new WeakSet();window.__tlLingerTrace={};window.__tlOldClock={};window.__tlAgeSample={t:null,age:null};
 const orig=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
  const path=String(im?.src||'');let out;try{out=orig.call(this,im,...args)}catch(e){__tlErrors.push(String(e));throw e;}
  if(window.__tlCacheCells.has(im)&&this.canvas.isConnected){__tlLingers++;const t=performance.now();__tlLingerTrace[t]=(__tlLingerTrace[t]||0)+1;}
  if(path.includes('/tieu-linh/')){
   const k=path.split('/').at(-1),fresh=k.includes('vfx-tieu-full-grove-'),old=['vfx-basic-fe412f5e.webp','vfx-ultimate-72edc3f3.webp','ultimate-0-4073820c.webp'].includes(k);
   if(fresh||old){const draws=fresh?__tlNew:__tlOld,crops=fresh?__tlNewCrops:__tlCrops;draws[k]=(draws[k]||0)+1;if(args.length===8){const crop=args.slice(0,4).join(','),by=crops[k]||(crops[k]={});by[crop]=(by[crop]||0)+1;
    if(old&&k.includes('vfx-basic')&&args[3]<169&&!this.canvas.isConnected)__tlCacheCells.add(this.canvas);
    // Count only actual visible original VFX paints, by the native source age.
    // Reading the cast clock once per renderer tick avoids modifying render cadence.
    if(old&&k!=='ultimate-0-4073820c.webp'&&this.canvas.isConnected){
      const t=performance.now();if(__tlAgeSample.t!==t){__tlAgeSample={t,age:window.__HV_TL_PLAN_QA()?.age??null};}
      const age=__tlAgeSample.age;if(age!==null){const x=__tlOldClock[age]||(__tlOldClock[age]={}),piece=k+'|'+crop;x[piece]=(x[piece]||0)+1;}
    }

   }}
  }return out;};
 const cache=window.__HV_NATIVE_ATLAS_CACHE,ensure=cache.ensure.bind(cache);cache.ensure=(k,c)=>{const im=ensure(k,c);if(k.includes('vfx-tieu-full-grove'))__tlAdmission.push([performance.now(),k,!!im,!!(im?.complete&&im.naturalWidth)]);return im;};
 window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];
 const S=window.HonVietSfx;if(S&&S.play){const base=S.play.bind(S);const w=(c,o)=>{__cues.push([performance.now(),c,{accent:o?.accent||null,gain:o?.gain??1,sampleCue:o?.sampleCue||null,cuePerformanceMs:o?.cuePerformanceMs??null}]);return base(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==='play'?w:typeof t[k]==='function'?t[k].bind(t):t[k]});}__FC.freeze();})()`);
  for(let i=0;i<4;i++)await p.evaluate(`__FC.step(${frameStep})`);
  const wall0=await p.evaluate(`(()=>{const t=performance.now();window.__castDone=0;window.__castStartDate=Date.now();__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>window.__castDone=ok?performance.now():-1,e=>{window.__castDone=-1;__cues.push([performance.now(),'ERR '+e]);});return t;})()`);
  let active=null,n=0,done=0,frames=0,t0=null;const wanted=[1800,2440,2850,3140,3370,3800,4500,5500],stills=[],hpSteps=[],ages=[],flashSamples=[];let peakBytes=0;
  if(cfg.clip){mkdirSync(join(dir,'frames'),{recursive:true});const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(join(dir,'frame-before.jpg'),Buffer.from(im.data,'base64'));}
  for(;n<(cfg.fallback?1600:1200);n++){
   if(cfg.fallback)await sleep(frameStep);
   const q=JSON.parse(await p.evaluate(`(async()=>{await __FC.step(${frameStep});const a=(__HV_AUTHORED_QA().actions||[]).find(x=>x.actor==='me');const hp=__HON_VIET__.getUnits().map(u=>[u.id,u.hp,u.shield||0]);return JSON.stringify({done:window.__castDone,age:a?.age??null,t:performance.now(),hp,a:a?.targets||[],cache:__HV_NATIVE_ATLAS_CACHE.inspect().bytes,max:__HV_NATIVE_ATLAS_CACHE.inspect().maxBytes});})()`));
   peakBytes=Math.max(peakBytes,q.cache);assert.ok(q.cache<=q.max,'live atlas cap');if(q.age!=null&&active==null){active=q.t;t0=q.t;row.targets=q.a;}
   if(q.age!=null&&!row.nativePlan){const plan=await p.evaluate('window.__HV_TL_PLAN_QA()');if(plan)row.nativePlan={hits:plan.hits,targets:plan.targets,plan:plan.plan,rate:plan.rate};}
   if(q.age!=null&&q.age>=3140&&!row.lingerPlan){const lp=await p.evaluate('__HV_FLOURISH_QA.lingers()');if(lp.length===cfg.n)row.lingerPlan=lp.map(({x,y,h,ms,battle})=>({x,y,h,ms,battle}));}
   const k=JSON.stringify(q.hp);if(hpSteps.at(-1)?.hp!==k)hpSteps.push({wall:Math.round(q.t-wall0),age:q.age,hp:k});

   if(active!==null){
    ages.push([Math.round(q.t-active),q.age]);
    if(cfg.clip){const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:80});writeFileSync(join(dir,'frames','f'+String(frames).padStart(5,'0')+'.jpg'),Buffer.from(im.data,'base64'));frames++;}
   }
   if(wanted.length&&q.age!=null&&q.age>=wanted[0]){
    const mark=wanted.shift();const name='age-'+mark+'.jpg';const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:88});writeFileSync(join(dir,name),Buffer.from(im.data,'base64'));stills.push({mark,actual:q.age,file:name});

   }
   if(q.done){assert.ok(q.done>0,'native action failed');if(!done){done=n;row.after=await p.evaluate(snapExpr);}if(n>=done+tailFrames)break;}
  }
  assert.ok(active!==null&&done>0,'native cast did not finish');assert.ok(stills.length>=6,'native markers captured');
  assert.ok(row.after&&n>=done+tailFrames,'full recovery and tail');row.afterTail=await p.evaluate(snapExpr);row.hpSteps=hpSteps;row.stills=stills;row.activeMs=Math.round(active-wall0);
  row.peakBytes=peakBytes;if(cfg.ios)assert.ok(peakBytes<=row.definedBudget,'actual iPhone-path decode peak '+peakBytes+' within '+row.definedBudget);row.completed=true;row.ages=ages.filter((_,i)=>i%20===0);row.doneFromActive=Math.round((await p.evaluate('window.__castDone'))-active);
  row.cues=await p.evaluate('window.__cues');row.releaseCue=row.cues.find(x=>x[1]==='tieu-linh-ultimate')?.[0]??null;row.hitCue=row.cues.find(x=>x[1]==='tieu-linh-ultimate-hit')?.[0]??null;row.cueGap=row.releaseCue!=null&&row.hitCue!=null?Math.round(row.hitCue-row.releaseCue):null;
  const hpd=row.before.map(a=>{const b=row.after.find(x=>x.id===a.id);return [a.id,b.hp-a.hp]});row.hpDelta=hpd;
  row.shieldDelta=row.before.map(a=>[a.id,row.after.find(b=>b.id===a.id).shield-a.shield]);
  row.oldDraws=await p.evaluate('__tlOld');row.oldCrops=await p.evaluate('__tlCrops');row.oldLingers=await p.evaluate('__tlLingers');row.newDraws=await p.evaluate('__tlNew');row.newCrops=await p.evaluate('__tlNewCrops');row.drawErrors=await p.evaluate('__tlErrors');assert.deepEqual(row.drawErrors,[]);
  for(const k of ['vfx-basic-fe412f5e.webp','vfx-ultimate-72edc3f3.webp','ultimate-0-4073820c.webp'])assert.ok(row.oldDraws[k]>0,'old actual source paint '+k);
  assert.ok(row.oldLingers>0,'old cached lingering crop rendered on main canvas');
  assert.deepEqual(row.nativePlan.hits,[3140]);assert.equal(row.nativePlan.targets.length,cfg.n);assert.deepEqual(row.nativePlan.plan,[{targets:row.targets,index:0}]);
  assert.ok(row.lingerPlan?.length===cfg.n&&row.lingerPlan.every(x=>x.ms===2600&&x.battle===true),'actual native linger plan covers every target, full duration');
  row.oldClock=await p.evaluate('__tlOldClock');assert.ok(Object.keys(row.oldClock).length>15,'actual old source-age signatures collected');
  const rawLingers=await p.evaluate('__tlLingerTrace');row.lingerTrace=Object.entries(rawLingers).map(([t,n])=>[Math.round(Number(t)-row.hitCue),n]).sort((a,b)=>a[0]-b[0]);
  assert.ok(row.lingerTrace.every(([t,n])=>n>=cfg.n&&n%cfg.n===0),'every renderer tick paints the full target count, any duplicate is a full pass');
  const ticks=row.lingerTrace.map(t=>t[0]),start=ticks[0],end=ticks.at(-1),maxGap=Math.max(...ticks.slice(1).map((t,i)=>t-ticks[i]));
  row.lingerEnvelope={start,end,maxGap,ticks:ticks.length};
  assert.ok(start>=290&&start<=410&&end>=2790&&end<=3020&&end-start>=2450&&maxGap<=100,'full original wall-time linger interval and no missing segment: '+JSON.stringify(row.lingerEnvelope));

  const basic=Object.keys(row.oldCrops['vfx-basic-fe412f5e.webp']).map(c=>c.split(',').map(Number));
  const full=basic.filter(c=>c[2]===492&&c[3]===169).map(([x,y])=>x/492+y/169*8);
  assert.ok(full.some(x=>x>=2&&x<=7),'old sweep source frame painted');assert.ok(full.some(x=>x>=9&&x<=13),'old strike source frame painted');
  assert.ok(basic.some(c=>c[3]<169),'old linger crop material extracted');
  row.admission=(await p.evaluate('__tlAdmission')).map(([t,k,im,ready])=>[Math.round(t-wall0),k,im,ready]);
  row.nativeProof=await p.evaluate('__HV_VFX_TIMING_PROOF.filter(x=>x.actor==="me")');assert.equal(row.nativeProof.filter(x=>x.marker==='release').length,1);
  if(label==='candidate'&&!cfg.fallback){
   assert.equal(Object.keys(row.newDraws).length,1,'one actual new atlas');
   const crops=Object.values(row.newCrops)[0],frames=Object.keys(crops).filter(k=>{const a=k.split(',').map(Number);return a[2]===288&&a[3]===216}).map(k=>{const [x,y]=k.split(',').map(Number);return x/288+y/216*8;});
   for(const [lo,hi] of [[0,5],[6,11],[12,18],[19,24],[25,28]])assert.ok(frames.some(f=>f>=lo&&f<=hi),'actual new material group '+lo);
   assert.ok(Object.keys(crops).some(k=>k.split(',').map(Number)[3]<216),'real screen petal extraction');
  }
  if(cfg.fallback&&label==='candidate'){
   assert.deepEqual(row.newDraws,{},'all new material missing, old full native effect retained');assert.ok(row.activeMs>=4000&&row.activeMs<=8000,'bounded real blocked atlas wait');
   const timeout=await p.evaluate('window.__HV_AUTHORED_LAST_TIMEOUT');assert.equal(timeout.hero,'tieu_linh');assert.ok(timeout.keys.includes('vfx-tieu-full-grove'));
   const req=p.events.filter(e=>e.method==='Network.requestWillBeSent'&&e.params?.request?.url?.includes('vfx-tieu-full-grove-'));const ids=new Set(req.map(e=>e.params.requestId));const failed=p.events.filter(e=>e.method==='Network.loadingFailed'&&ids.has(e.params.requestId));const finished=p.events.filter(e=>e.method==='Network.loadingFinished'&&ids.has(e.params.requestId));
   row.blockedNetwork={distinctIds:ids.size,inspectorBlocked:failed.filter(x=>x.params.blockedReason==='inspector').length,encodedBytes:finished.reduce((z,x)=>z+Number(x.params.encodedDataLength||0),0)};assert.ok(row.blockedNetwork.inspectorBlocked>0);assert.equal(row.blockedNetwork.encodedBytes,0);
  }
  if(cfg.shield)assert.ok(row.before.some(a=>a.id.startsWith('foe')&&a.statuses.some(s=>s.type==='poison')&&row.shieldDelta.some(([id,d])=>id===a.id&&d<0)),'real native shield absorbed the poison burst');
  if(cfg.clip){
   const shot=await p.send('Page.captureScreenshot',{format:'jpeg',quality:85});writeFileSync(join(dir,'aftermath.jpg'),Buffer.from(shot.data,'base64'));
   row.video=encode(dir,cfg.name,frames,row.cues,t0);for(const f of ['ultimate.wav','ultimate-vfx.wav','ultimate-hit.wav','passive.wav'])copyFileSync(join('assets/audio/sfx/tieu-linh',f),join(dir,f));if(!row.video.rawFrames)rmSync(join(dir,'frames'),{recursive:true,force:true});
  }
  if(!cfg.cold)assert.ok(hpd.some(([id,d])=>id.startsWith('foe')&&d<0)||row.shieldDelta.some(([id,d])=>id.startsWith('foe')&&d<0),'real poison burst reduced enemy HP or shield');
  assert.ok(row.after.filter(a=>a.id.startsWith('foe')).some(a=>a.statuses.some(s=>s.type==='confusion')),'native confusion applied (existing resistances can block individual debuffs)');
  assert.ok(row.after.filter(a=>!a.id.startsWith('foe')).every(a=>a.statuses.some(s=>s.type==='attackUp')),'native team buff');
  if(!cfg.cold)assert.ok(hpd.some(([id,d])=>!id.startsWith('foe')&&d>0),'real injured ally healed');
  row.assets=await p.evaluate(`(()=>{const c=__HV_NATIVE_ATLAS_CACHE?.inspect?.();return {entries:(c?.entries||[]).filter(e=>/tieu-linh.*vfx-tieu-full-grove/.test(e.key)),bytes:c?.bytes,maxBytes:c?.maxBytes};})()`);
  if(label==='candidate'&&!cfg.fallback){assert.ok(row.assets.entries.length<=1,'bounded one atlas');assert.ok(row.assets.entries.every(e=>!e.loading&&!e.active),'all scoped atlas leases released');assert.ok(row.assets.bytes<=row.assets.maxBytes,'native cache under cap');}
  row.exceptions=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,8);
  row.missing=br.requestLog.slice(requestFrom).filter(e=>/tieu-linh.*\.(?:webp|wav)$/.test(e.url));assert.equal(row.exceptions.length,0,'runtime errors');assert.equal(row.missing.filter(r=>!(cfg.fallback&&/vfx-tieu-full-grove-/.test(r.url))).length,0,'unexpected missing owned files');
  if(cfg.fallback&&label==='candidate'){
   await p.send('Network.setBlockedURLs',{urls:[]});
   await p.evaluate(`(()=>{window.__tlNew={};window.__tlOld={};window.__tlCrops={};window.__tlNewCrops={};window.__tlLingers=0;window.__tlErrors=[];window.__retryDone=0;window.__retryBefore=${snapExpr};__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>window.__retryDone=ok?performance.now():-1,e=>window.__retryDone=-1);})()`);
   let d=0,j=0,peak=0;for(;j<1600;j++){await sleep(frameStep);const q=await p.evaluate(`(async()=>{await __FC.step(${frameStep});const c=__HV_NATIVE_ATLAS_CACHE.inspect();return {done:__retryDone,bytes:c.bytes,max:c.maxBytes}})()`);assert.ok(q.done>=0);peak=Math.max(peak,q.bytes);assert.ok(q.bytes<=q.max);if(q.done){if(!d)d=j+1;if(j>=d+tailFrames)break;}}
   assert.ok(d&&j>=d+tailFrames,'same actor retry full recovery');
   row.retry={before:await p.evaluate('__retryBefore'),after:await p.evaluate(snapExpr),old:await p.evaluate('__tlOld'),newDraws:await p.evaluate('__tlNew'),lingers:await p.evaluate('__tlLingers'),peak};for(const k of ['vfx-basic-fe412f5e.webp','vfx-ultimate-72edc3f3.webp','ultimate-0-4073820c.webp'])assert.ok(row.retry.old[k]>0);
   assert.ok(row.retry.lingers>0&&Object.values(row.retry.newDraws).some(x=>x>0),'same actor restored new and full old native material');assert.deepEqual(await p.evaluate('__tlErrors'),[]);
  }
  console.log('TL_CASE',cfg.name,JSON.stringify({hpDelta:row.hpDelta,cueGap:row.cueGap,targets:row.targets,doneFromActive:row.doneFromActive,video:row.video?.info,exceptions:row.exceptions}));
 }catch(e){row.error=String(e.stack||e);console.error('TL_ERR',cfg.name,row.error);try{await p.screenshot(join(dir,'failure.png'));}catch{}}
 finally{if(!row.video?.rawFrames&&!row.error)rmSync(join(dir,'frames'),{recursive:true,force:true});await p.close().catch(()=>{});}
}
await br.close();writeFileSync(builtPath,builtOriginal);const report={label,scope:'Native full built game Chromium responsive and iPhone-UA built low-memory path; deterministic QA cast, not physical iPhone. SFX cues from actual native traces, no BGM.',results};writeFileSync(join(OUT,'report.json'),JSON.stringify(report,null,2));
console.log('HV_TL_REPORT:'+JSON.stringify(report));
if(results.some(r=>r.error||!r.completed))process.exitCode=1;
