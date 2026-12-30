// Real built game, isolated qaPhase01 roster and native action owner. No battle logic or art mocked.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync,readFileSync,rmSync,copyFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [,,label='candidate']=process.argv,OUT=resolve('evidence/hoa-nghiet-full',label),STEP=1000/60;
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
const source=['cu_luc','ky_nuong','khiet_dan','tuyet_vo_ngan','tan_nguyet','lang_van'];
// Full six targets on one side and sparse two-target slots on the other, both speeds and view orientations.
const cases=[
 {name:'player-x1-mobile6',side:'player',speed:1,n:6,w:390,h:844,dpr:1.4,clip:true},
 {name:'enemy-x3-mobile2',side:'enemy',speed:3,n:2,w:320,h:568,dpr:1.4},
 {name:'player-x3-landscape2',side:'player',speed:3,n:2,w:960,h:540,dpr:1},
 {name:'enemy-x1-landscape6',side:'enemy',speed:1,n:6,w:960,h:540,dpr:1},
 {name:'player-x1-shield2',side:'player',speed:1,n:2,w:390,h:844,dpr:1,shield:true},
 {name:'enemy-x1-iphone6-first',side:'enemy',speed:1,n:6,w:390,h:844,dpr:1.4,cold:true,ios:true},
 {name:'player-x1-missing-page6',side:'player',speed:1,n:6,w:390,h:844,dpr:1.4,cold:true,missing:true,ios:true}
];
// The built game encloses native action variables in an IIFE. Instrument only the disposable
// QA dist copy at its existing read-only QA anchor. The inverse is asserted byte-exact;
// no production source, action plan, state, clock, scheduling, rendering or assets are changed.
const builtPath=resolve('dist','battle.html'),builtOriginal=readFileSync(builtPath,'utf8'),probeAnchor='window.__HV_AUTHORED_QA=()=>';
assert.equal(builtOriginal.split(probeAnchor).length,2,'unique existing QA anchor');
const probe="window.__HV_HOAN_NATIVE_PLAN_QA=()=>{const i=[...authoredActions].find(x=>x.actor.id==='me'&&x.kind==='ultimate');return i?.stagePlan?.hits?.length?{hits:i.stagePlan.hits.map(h=>[h.id,h.at]),rate:i.clock?.rate}:null;};\n";
const instrumented=builtOriginal.replace(probeAnchor,probe+probeAnchor);assert.equal(instrumented.replace(probe,''),builtOriginal,'read-only probe is the entire build delta');writeFileSync(builtPath,instrumented);
const br=await startBrowser();const results=[];
const snapExpr=`__HON_VIET__.getUnits().map(x=>({id:x.id,hp:x.hp,maxHp:x.maxHp,atk:x.atk,energy:x.energy,shield:x.shield||0,x:x.x,y:x.y,statuses:(x.statuses||[]).map(s=>({type:s.type,turns:s.turns??s.duration??null,power:s.power??s.value??null,stacks:s.stacks??null,shieldRemaining:s.shieldRemaining??null,sourceId:s.sourceId??null})).sort((a,b)=>a.type.localeCompare(b.type))})).sort((a,b)=>a.id.localeCompare(b.id))`;
const WAV={'hoa-nghiet-nu-ultimate':'assets/audio/sfx/hoa-nghiet-nu/ultimate.wav','hoa-nghiet-nu-ultimate-vfx':'assets/audio/sfx/hoa-nghiet-nu/ultimate-vfx.wav','hoa-nghiet-nu-ultimate-hit':'assets/audio/sfx/hoa-nghiet-nu/ultimate-hit.wav','hoa-nghiet-nu-hit':'assets/audio/sfx/hoa-nghiet-nu/hit.wav'};
function emitFile(path){const b=readFileSync(path),sha=createHash('sha256').update(b).digest('hex'),chunk=18000,total=Math.ceil(b.length/chunk),name=path.split('/').at(-1);console.log('HV_HOAN_FILE_META:'+JSON.stringify({name,size:b.length,sha,total}));for(let i=0;i<total;i++)console.log('HV_HOAN_FILE:'+name+':'+i+':'+b.subarray(i*chunk,(i+1)*chunk).toString('base64'));}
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
 if(label==='candidate'&&process.env.HV_HOAN_EMIT_VIDEO==='1'){emitFile(clip);for(const n of ['age-1930.jpg','age-2490.jpg'])emitFile(join(dir,n));}
 return {clip:name+'.mp4',frames:count,cues:selected.map(({cue,delay,start,ms,gain})=>({cue,delay,start,ms,gain})),info};
}
for(const cfg of cases){
 const row={...cfg};results.push(row);const dir=join(OUT,cfg.name);mkdirSync(dir,{recursive:true});
 const p=await br.page(cfg.w,cfg.h,cfg.dpr);let c0=0;const requestStart=br.requestLog.length;
 try{
  const foe=cfg.side==='player'?'enemy':'player',session='hoan-full-'+label+'-'+cfg.name;
  const roster={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:'hoan-full-qa-'+cfg.name,combatSeed:'hoan-full-qa-'+cfg.name,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
   heroes:[unit('me','hoa_nghiet_nu',cfg.side,1,400),unit('pal0','khac_an_lao_tuong',cfg.side,0,83),unit('pal1','lang_nguyet',cfg.side,5,82),
    unit('pal2','tieu_linh',cfg.side,2,81),unit('pal3','xich_nhat_dao_dong',cfg.side,3,80),unit('pal4','nguyet_diep',cfg.side,4,79),
    ...source.slice(0,cfg.n).map((s,i)=>unit('foe'+i,cfg.shield&&i===1?'thach_thai_mau':s,foe,cfg.n===2?[1,4][i]:i,10-i,i===0?22000:2200))]};
  // Only the disposable QA fixture uses a seeded randomness stream; no runtime data edits.
  if(cfg.cold)await p.send('Network.setCacheDisabled',{cacheDisabled:true});
  if(cfg.ios){await p.send('Network.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});}
  if(cfg.missing&&label==='candidate')await p.send('Network.setBlockedURLs',{urls:['*vfx/hoa-nghiet-nu/vfx-hoan-full-crimson-*']});
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:'(()=>{globalThis.__HV_TURN_HOLD=true;let z=481723;Math.random=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);})();'+FC+(cfg.ios?'Object.defineProperty(navigator,"maxTouchPoints",{get:()=>5});':'')});
  await p.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(250);
  await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(roster))})`);
  await p.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length==='+roster.heroes.length,60000);
  await p.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
  await p.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await p.evaluate('if(__HON_VIET__.getState().auto)__HON_VIET__.toggleAuto()');await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',90000).catch(()=>{});
  await sleep(2500);
  // Prepare via real authored basic actions, not edited HP/statuses.
  if(!cfg.cold){assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('foe0','basic')"),true);await sleep(500);
  assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('me','basic')"),true);await sleep(500);
  // Separate shield case: native opposing Thạch Thai Mẫu ultimate creates real shield layers before the AOE.
  if(cfg.shield){assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('foe1','ultimate')"),true);await sleep(500);}}else{const st=await p.evaluate('__HON_VIET__.getState()');assert.equal(st.actionCount,0,'legal cold cast, no previous action');assert.equal(st.currentId,null,'no scheduler turn');}
  // The previous real basic's native action-total receipt has a 1.8-second timer. Let it expire naturally, before the QA clock freezes.
  await p.wait("document.getElementById('actionTotal')?.hidden===true",10000);row.previousReceiptHidden=await p.evaluate("document.getElementById('actionTotal')?.hidden===true");assert.equal(row.previousReceiptHidden,true,'native preceding receipt expired without UI edit');
  row.before=await p.evaluate(snapExpr);
  row.map=await p.evaluate('new URL(window.__HV_BATTLE_MAPS.source()).pathname');assert.ok(row.map.includes('/backgrounds-v1/'),'real map selected');
  if(cfg.shield)assert.ok(row.before.filter(x=>x.id.startsWith('foe')).every(x=>x.shield>0),'actual enemy team received native shield');
  if(!cfg.cold)assert.ok(row.before.some(x=>x.id.startsWith('pal')&&x.hp<x.maxHp),'native opposing AOE strike injured an actual ally other than caster');
  for(let q=0;q<4&&String(await p.evaluate('__HON_VIET__.getState().speed'))!==String(cfg.speed);q++)await p.evaluate("document.getElementById('speedButton')?.click()");
  assert.equal(String(await p.evaluate('__HON_VIET__.getState().speed')),String(cfg.speed));
  row.sound=await p.evaluate('__HON_VIET__.getState().sound');
  await p.evaluate(`(()=>{window.__cues=[];window.__cdDraws={};window.__hoanNewCrops={};window.__cdOriginalDraws=0;window.__cdOldPages={};window.__cdOldCrops={};window.__hoanDrawErrors=[];window.__hoanAdmission=[];window.__hoanFlowerBounds=[];
 const old=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...args){const path=String(im?.src||'');let out;try{out=old.call(this,im,...args)}catch(e){__hoanDrawErrors.push({path,error:String(e)});throw e;}if(path.includes('/hoa-nghiet-nu/')){const m=path.match(/vfx-hoan-full-crimson-[^/]+?\\.webp/);if(m){__cdDraws[m[0]]=(__cdDraws[m[0]]||0)+1;if(args.length===8){const key=args.slice(0,4).join(',');__hoanNewCrops[key]=(__hoanNewCrops[key]||0)+1;const [sx,sy,sw,sh,dx,dy,dw,dh]=args,cell=sy/216*8+sx/288;
 if(cell>=0&&cell<13&&Number.isInteger(cell)&&this.canvas.isConnected){const b=[[25,269,29,180],[25,269,29,180],[25,269,29,180],[25,269,25,180],[25,269,21,180],[25,269,21,180],[67,216,62,187],[67,216,50,187],[67,216,36,187],[67,216,35,187],[67,216,45,187],[67,216,79,187],[67,216,70,187]][cell],T=this.getTransform(),xs=[],ys=[];for(const x of [b[0],b[1]])for(const y of [b[2],b[3]]){const px=dx+dw*x/sw,py=dy+dh*y/sh;xs.push(T.a*px+T.c*py+T.e);ys.push(T.b*px+T.d*py+T.f);}__hoanFlowerBounds.push({x0:Math.min(...xs)/this.canvas.width,x1:Math.max(...xs)/this.canvas.width,y0:Math.min(...ys)/this.canvas.height,y1:Math.max(...ys)/this.canvas.height,cell});}
 } }if(path.includes('vfx-ultimate-52f51e0a.webp'))__cdOriginalDraws++;const known=path.match(/(?:vfx-ultimate-52f51e0a|vfx-basic-91127ea8|ultimate-0-0597bdf8)\\.webp/);if(known){const key=known[0];__cdOldPages[key]=(__cdOldPages[key]||0)+1;if(args.length===8){const crop=args.slice(0,4).join(',');const t=__cdOldCrops[key]||(__cdOldCrops[key]={});t[crop]=(t[crop]||0)+1;}}}return out;};
 const cache=window.__HV_NATIVE_ATLAS_CACHE,ensure=cache.ensure.bind(cache);cache.ensure=(k,c)=>{const im=ensure(k,c);if(k.includes('vfx-hoan-full-crimson'))__hoanAdmission.push([performance.now(),k,!!im,!!(im?.complete&&im.naturalWidth)]);return im;};
 window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];const S=window.HonVietSfx;if(S&&S.play){const base=S.play.bind(S);const w=(c,o)=>{__cues.push([performance.now(),c,{accent:o?.accent||null,cuePerformanceMs:o?.cuePerformanceMs??null,gain:o?.gain??1,sampleCue:o?.sampleCue||null}]);return base(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==='play'?w:typeof t[k]==='function'?t[k].bind(t):t[k]});}__FC.freeze();})()`);
  for(let i=0;i<4;i++)await p.evaluate(`__FC.step(${STEP})`);
  const wall0=await p.evaluate(`(()=>{const t=performance.now();window.__castDone=0;window.__castStartDate=Date.now();__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>window.__castDone=ok?performance.now():-1,e=>{window.__castDone=-1;__cues.push([performance.now(),'ERR '+e]);});return t;})()`);
  let active=null,n=0,done=0,frames=0,t0=null;const wanted=[460,1000,1480,1690,1850,1930,2130,2280,2330,2490,2700,2890,3100,3580,3880],stills=[],hpSteps=[],ages=[],flashSamples=[],maskPath=[];
  if(cfg.clip){mkdirSync(join(dir,'frames'),{recursive:true});const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(join(dir,'frame-before.jpg'),Buffer.from(im.data,'base64'));}
  const maxFrames=cfg.missing&&label==='candidate'?1600:1200;let peak=0,maxBytes=0;
  for(;n<maxFrames;n++){
   if(cfg.missing)await sleep(STEP);
   const q=JSON.parse(await p.evaluate(`(async()=>{await __FC.step(${STEP});const a=(__HV_AUTHORED_QA().actions||[]).find(x=>x.actor==='me');const hp=__HON_VIET__.getUnits().map(u=>[u.id,u.hp,u.shield||0]);return JSON.stringify({done:window.__castDone,age:a?.age??null,t:performance.now(),hp,a:a?.targets||[],preflight:a?.preflight??null,cache:(()=>{const z=__HV_NATIVE_ATLAS_CACHE.inspect();return [z.bytes,z.maxBytes]})()});})()`));
   peak=Math.max(peak,q.cache[0]);maxBytes=q.cache[1];assert.ok(q.cache[0]<=q.cache[1]);
   if(q.age!=null&&active==null){active=q.t;t0=q.t;row.targets=q.a;}
   const k=JSON.stringify(q.hp);if(hpSteps.at(-1)?.hp!==k)hpSteps.push({wall:Math.round(q.t-wall0),age:q.age,hp:k});
   if(q.preflight)row.preflight=q.preflight;
   // Observe the actual native stage plan before recovery deletes the action.
   // No setter, no changed clock or gameplay: the scheduled H.at values are not sampled render ages.
   if(q.age!=null&&!row.plannedStage){const plan=await p.evaluate('window.__HV_HOAN_NATIVE_PLAN_QA()');if(plan){row.plannedStage=plan.hits;row.sourceRate=plan.rate;}}

   if(active!==null){
    ages.push([Math.round(q.t-active),q.age]);
    if(cfg.clip){const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:80});writeFileSync(join(dir,'frames','f'+String(frames).padStart(5,'0')+'.jpg'),Buffer.from(im.data,'base64'));frames++;}
   }
   if(wanted.length&&q.age!=null&&q.age>=wanted[0]){
    const mark=wanted.shift();const name='age-'+mark+'.jpg';const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:88});writeFileSync(join(dir,name),Buffer.from(im.data,'base64'));stills.push({mark,actual:q.age,file:name});
    if(mark===2330&&label==='candidate'&&!cfg.missing){
     row.assetsAtPeak=await p.evaluate(`(()=>{const c=__HV_NATIVE_ATLAS_CACHE?.inspect?.();return {entries:(c?.entries||[]).filter(e=>/hoa-nghiet-nu.*vfx-hoan-full-crimson/.test(e.key)),bytes:c?.bytes,maxBytes:c?.maxBytes};})()`);
     assert.equal(row.assetsAtPeak.entries.length,1,'new material atlas resident at peak');
     assert.ok(row.assetsAtPeak.entries.every(e=>!e.loading),'decoded by peak');assert.ok(row.assetsAtPeak.bytes<=row.assetsAtPeak.maxBytes,'cache cap');
    }
   }
   if(q.done){assert.ok(q.done>0,'native action failed');if(!done){done=n;row.after=await p.evaluate(snapExpr);}if(n>=done+190)break;}
  }
  assert.ok(active!==null&&done>0,'native cast did not finish');assert.ok(stills.length>=6,'native markers captured');
  assert.ok(row.after,'cast completion snapshot');assert.ok(row.plannedStage?.length===cfg.n&&Number.isFinite(row.sourceRate)&&row.sourceRate>0,'read-only native planned source hits and post-release rate');assert.ok(n>=done+190,'full aftermath sampled');row.afterTail=await p.evaluate(snapExpr);row.hpSteps=hpSteps;row.stills=stills;row.activeMs=Math.round(active-wall0);
  row.peak=peak;row.maxBytes=maxBytes;assert.ok(peak<=maxBytes&&maxBytes>0);row.completed=true;row.ages=ages.filter((_,i)=>i%20===0);row.maskPath=maskPath.filter((_,i)=>i%8===0);row.nativeStage=await p.evaluate('window.__HV_VFX_TIMING_PROOF.filter(x=>x.actor==="me"&&x.marker==="stage-hit")');assert.equal(new Set(row.nativeStage.map(x=>x.target)).size,cfg.n,'one real staged hit per enemy');row.stageOffsets=row.nativeStage.map(x=>[x.target,Math.round(x.at-row.nativeStage[0].at)]);assert.deepEqual(row.plannedStage.map(x=>x[0]),row.nativeStage.map(x=>x.target),'exact native hits follow captured source plan');row.doneFromActive=Math.round((await p.evaluate('window.__castDone'))-active);
  row.cues=await p.evaluate('window.__cues');row.nativeAudio=await p.evaluate(`(()=>window.HonVietSfx?.timingEvents?.().filter(x=>x.event?.startsWith('hoa-nghiet-nu-ultimate')).map(x=>({event:x.event,accent:x.accent,cuePerformanceMs:x.cuePerformanceMs,requestedPerformanceMs:x.requestedPerformanceMs,dominantCueMs:x.dominantCueMs,gain:x.gain})))()`);row.releaseCue=row.cues.find(x=>x[1]==='hoa-nghiet-nu-ultimate')?.[0]??null;row.hitCue=row.cues.find(x=>x[1]==='hoa-nghiet-nu-ultimate-hit')?.[0]??null;row.cueGap=row.releaseCue!=null&&row.hitCue!=null?Math.round(row.hitCue-row.releaseCue):null;
  const hpd=row.before.map(a=>{const b=row.after.find(x=>x.id===a.id);return [a.id,b.hp-a.hp]});row.hpDelta=hpd;
  const healed=row.after.filter(x=>!x.id.startsWith('foe')).map(x=>[x.id,x.hp-row.before.find(y=>y.id===x.id).hp]);
  row.healed=healed; if(!cfg.cold)assert.ok(healed.some(([id,d])=>id.startsWith('pal')&&d>0),'real wounded ally gained HP from native Hoa Nghiệt heal');
  assert.ok(row.after.filter(x=>!x.id.startsWith('foe')).every(x=>x.statuses.some(s=>s.type==='lifesteal'&&s.power===.15&&s.turns===2)),'actual 15% two-turn lifesteal applied to every allied unit');
  
  row.shieldDelta=row.before.map(a=>[a.id,row.after.find(b=>b.id===a.id).shield-a.shield]);
  row.victimFlashPeak=flashSamples.length?Math.max(...flashSamples):null;
  row.actualNewDraws=await p.evaluate('window.__cdDraws');row.actualOldDraws=await p.evaluate('window.__cdOriginalDraws');row.actualOldPages=await p.evaluate('window.__cdOldPages');row.actualOldCrops=await p.evaluate('window.__cdOldCrops');assert.ok(row.actualOldDraws>0,'actual original owner flower frames remain visible');
  assert.ok(row.actualOldPages['ultimate-0-0597bdf8.webp']>0,'old original caster animation drawn');assert.ok(row.actualOldPages['vfx-basic-91127ea8.webp']>0,'original owner sweep and linger painted');
  row.drawErrors=await p.evaluate('__hoanDrawErrors');assert.deepEqual(row.drawErrors,[],'zero underlying canvas exceptions');
  const B=await p.evaluate('__hoanFlowerBounds');if(label==='candidate'&&!cfg.missing){row.flowerBounds={};for(const [name,items] of [['canopy',B.filter(x=>x.cell<6)],['maw',B.filter(x=>x.cell>=6)]]){assert.ok(items.length>0,'real '+name+' opaque bounds captured');const bounds={draws:items.length,x0:Math.min(...items.map(x=>x.x0)),x1:Math.max(...items.map(x=>x.x1)),y0:Math.min(...items.map(x=>x.y0)),y1:Math.max(...items.map(x=>x.y1))};row.flowerBounds[name]=bounds;assert.ok(bounds.x0>=-.005&&bounds.x1<=1.005&&bounds.y0>=-.005&&bounds.y1<=1.005,'fully framed opaque '+name+' in native viewport: '+JSON.stringify(bounds));}}
  row.admission=(await p.evaluate('__hoanAdmission')).map(([t,k,im,ready])=>[Math.round(t-wall0),k,im,ready]);
  if(label==='candidate'&&!cfg.missing){
   row.actualNewCrops=await p.evaluate('window.__hoanNewCrops');
   const frames=Object.keys(row.actualNewCrops).map(k=>{const [x,y,w,h]=k.split(',').map(Number);assert.equal(w,288);assert.equal(h,216);return y/216*8+x/288;});
   for(const [lo,hi] of [[0,5],[6,12],[13,18],[19,23]])assert.ok(frames.some(f=>f>=lo&&f<=hi),'actual material group '+lo+'..'+hi);
   assert.ok(Object.values(row.actualNewDraws).some(n=>n>0),'actual new material draws');
  }
  if(cfg.missing&&label==='candidate'){
   assert.deepEqual(row.actualNewDraws,{},'missing one page: no partial new scene');assert.ok(row.activeMs>=4000&&row.activeMs<=8000,'actual bounded original image wait + SFX preflight');
   row.timeout=await p.evaluate(`(()=>{const x=window.__HV_AUTHORED_LAST_TIMEOUT;return x?{hero:x.hero,keys:x.keys,elapsed:x.at-window.__castStartDate}:null})()`);
   assert.equal(row.timeout?.hero,'hoa_nghiet_nu');assert.ok(row.timeout.keys.includes('vfx-hoan-full-crimson'));assert.ok(row.timeout.elapsed>=4000&&row.timeout.elapsed<=4100);assert.ok(row.admission.length>0,'genuine optional atlas admission attempt');
   const req=p.events.filter(e=>e.method==='Network.requestWillBeSent'&&e.params?.request?.url?.includes('vfx-hoan-full-crimson-'));const ids=new Set(req.map(e=>e.params.requestId));const failed=p.events.filter(e=>e.method==='Network.loadingFailed'&&ids.has(e.params.requestId));const finished=p.events.filter(e=>e.method==='Network.loadingFinished'&&ids.has(e.params.requestId));row.blockedNetwork={requestEvents:req.length,distinctIds:ids.size,failed:failed.length,inspectorBlocked:failed.filter(x=>x.params.blockedReason==='inspector').length,finished:finished.length,encodedBytes:finished.reduce((z,x)=>z+Number(x.params.encodedDataLength||0),0)};assert.equal(row.blockedNetwork.encodedBytes,0,'blocked page transferred no payload before retry');
  }
  if(cfg.shield)assert.ok(row.shieldDelta.some(([id,d])=>id.startsWith('foe')&&d<0),'real native shield absorbed AOE damage');
  if(cfg.clip){
   const shot=await p.send('Page.captureScreenshot',{format:'jpeg',quality:85});writeFileSync(join(dir,'aftermath.jpg'),Buffer.from(shot.data,'base64'));
   row.frameStart=t0;row.frameCount=frames;row.video=encode(dir,cfg.name,frames,row.cues,t0);for(const f of ['ultimate.wav','ultimate-vfx.wav','ultimate-hit.wav','hit.wav'])copyFileSync(join('assets/audio/sfx/hoa-nghiet-nu',f),join(dir,f));if(!row.video.rawFrames)rmSync(join(dir,'frames'),{recursive:true,force:true});
  }
  assert.ok(hpd.some(([id,d])=>id.startsWith('foe')&&d<0)||row.shieldDelta.some(([id,d])=>id.startsWith('foe')&&d<0),'real AOE hit reduced enemy HP or shield');

  row.assets=await p.evaluate(`(()=>{const c=__HV_NATIVE_ATLAS_CACHE?.inspect?.();return {entries:(c?.entries||[]).filter(e=>/hoa-nghiet-nu.*vfx-hoan-full-crimson/.test(e.key)),bytes:c?.bytes,maxBytes:c?.maxBytes};})()`);
  if(label==='candidate'&&!cfg.missing){assert.ok(row.assetsAtPeak?.entries?.length===1,'new atlas actually loaded at peak');assert.ok(row.assets.entries.every(e=>!e.loading&&!e.active),'remaining scoped atlas leases released; normal post-cast eviction permitted');assert.ok(row.assets.bytes<=row.assets.maxBytes,'native cache under cap');}
  if(label==='candidate'&&process.env.HV_HOAN_EMIT_VIDEO==='1'&&cfg.name==='enemy-x3-mobile2'){const im=join(dir,'mobile320-age-2330.jpg');copyFileSync(join(dir,'age-2330.jpg'),im);emitFile(im);}
  row.exceptions=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,8);
  row.missing=br.requestLog.slice(requestStart).filter(e=>e.status>=400&&!(e.status===404&&['/__blank','/favicon.ico'].includes(e.url)));assert.equal(row.exceptions.length,0,'runtime errors');assert.equal(row.missing.length,0,'missing owned files');
  if(cfg.missing&&label==='candidate'){
   await p.send('Network.setBlockedURLs',{urls:[]});
   await p.evaluate(`(()=>{window.__cdDraws={};window.__hoanNewCrops={};window.__cdOldPages={};window.__cdOldCrops={};window.__hoanDrawErrors=[];window.__HV_VFX_TIMING_PROOF=[];window.__hoanFirstTimeout=window.__HV_AUTHORED_LAST_TIMEOUT;window.__retryDone=0;window.__retryBefore=${snapExpr};__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>window.__retryDone=ok?performance.now():-1,e=>{window.__retryDone=-1;});})()`);
   let d=0,j=0,retryPeak=0;
   for(;j<1600;j++){await sleep(STEP);const q=await p.evaluate(`(async()=>{await __FC.step(${STEP});const c=__HV_NATIVE_ATLAS_CACHE.inspect();return {done:window.__retryDone,bytes:c.bytes,max:c.maxBytes}})()`);assert.ok(q.done>=0);retryPeak=Math.max(retryPeak,q.bytes);assert.ok(q.bytes<=q.max);if(q.done){if(!d)d=j+1;if(j>=d+190)break;}}
   assert.ok(d&&j>=d+190,'real same-actor retry and 190-frame tail');const before=await p.evaluate('__retryBefore'),after=await p.evaluate(snapExpr),old=await p.evaluate('__cdOldPages'),newDraws=await p.evaluate('__cdDraws'),hits=await p.evaluate('window.__HV_VFX_TIMING_PROOF.filter(x=>x.actor==="me"&&x.marker==="stage-hit")');
   assert.equal(hits.length,cfg.n);assert.ok(after.filter(x=>x.id.startsWith('foe')).every(x=>x.hp<before.find(z=>z.id===x.id).hp));for(const k of ['vfx-ultimate-52f51e0a.webp','vfx-basic-91127ea8.webp','ultimate-0-0597bdf8.webp'])assert.ok(old[k]>0,k+' old actual page in restored next cast');assert.ok(Object.values(newDraws).some(x=>x>0),'same hero retries optional page and paints new effect');assert.deepEqual(await p.evaluate('__hoanDrawErrors'),[]);assert.equal(await p.evaluate('window.__HV_AUTHORED_LAST_TIMEOUT===window.__hoanFirstTimeout'),true);assert.deepEqual(p.events.filter(e=>e.method==='Runtime.exceptionThrown'),[]);
   row.retry={before,after,old,newDraws,contacts:hits.length,tail:j-d,cachePeak:retryPeak};
  }
  console.log('HOAN_CASE',cfg.name,JSON.stringify({hpDelta:row.hpDelta,cueGap:row.cueGap,targets:row.targets,doneFromActive:row.doneFromActive,video:row.video?.info,exceptions:row.exceptions}));
 }catch(e){row.error=String(e.stack||e);console.error('HOAN_ERR',cfg.name,row.error);try{await p.screenshot(join(dir,'failure.png'));}catch{}}
 finally{if(!row.video?.rawFrames&&!row.error)rmSync(join(dir,'frames'),{recursive:true,force:true});await p.close().catch(()=>{});}
}
await br.close();writeFileSync(builtPath,builtOriginal);const report={label,scope:'Native full built game Chromium responsive; deterministic QA cast, not physical iPhone. SFX cues from actual native traces, no BGM.',results};writeFileSync(join(OUT,'report.json'),JSON.stringify(report,null,2));
console.log('HV_HOAN_FULL_REPORT:'+JSON.stringify(report));
if(results.some(r=>r.error||!r.completed))process.exitCode=1;
