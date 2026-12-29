// Real built game, isolated qaPhase01 roster and native action owner. No battle logic or art mocked.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync,readFileSync,rmSync,copyFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [,,label='candidate']=process.argv,OUT=resolve('evidence/tieu-linh-peach',label),STEP=1000/60;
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
 {name:'enemy-x1-iPhone6v6',side:'enemy',speed:1,n:6,w:390,h:844,dpr:1.4,ios:true,clip:true},
 {name:'player-x3-landscape2',side:'player',speed:3,n:2,w:960,h:540,dpr:1},
 {name:'enemy-x1-landscape6',side:'enemy',speed:1,n:6,w:960,h:540,dpr:1},
 {name:'player-x1-fallback2',side:'player',speed:1,n:2,w:390,h:844,dpr:1,fallback:true},
 {name:'player-x1-shield2',side:'player',speed:1,n:2,w:390,h:844,dpr:1,shield:true}
];
const br=await startBrowser();const results=[];
const snapExpr=`__HON_VIET__.getUnits().map(x=>({id:x.id,hp:x.hp,maxHp:x.maxHp,energy:x.energy,shield:x.shield||0,x:x.x,y:x.y,statuses:(x.statuses||[]).map(s=>({type:s.type,turns:s.turns??s.duration??null,power:s.power??s.value??null,stacks:s.stacks??null,shieldRemaining:s.shieldRemaining??null,sourceId:s.sourceId??null})).sort((a,b)=>a.type.localeCompare(b.type))})).sort((a,b)=>a.id.localeCompare(b.id))`;
const WAV={'tieu-linh-ultimate':'assets/audio/sfx/tieu-linh/ultimate.wav','tieu-linh-ultimate-vfx':'assets/audio/sfx/tieu-linh/ultimate-vfx.wav','tieu-linh-ultimate-hit':'assets/audio/sfx/tieu-linh/ultimate-hit.wav','tieu-linh-passive':'assets/audio/sfx/tieu-linh/passive.wav'};
function emitFile(path){const b=readFileSync(path),sha=createHash('sha256').update(b).digest('hex'),chunk=18000,total=Math.ceil(b.length/chunk),name=path.split('/').at(-1);console.log('HV_TL_FILE_META:'+JSON.stringify({name,size:b.length,sha,total}));for(let i=0;i<total;i++)console.log('HV_TL_FILE:'+name+':'+i+':'+b.subarray(i*chunk,(i+1)*chunk).toString('base64'));}
function encode(dir,name,count,cues,t0){
 const clip=join(dir,name+'.mp4'),args=['-hide_banner','-loglevel','error','-y','-framerate','60','-i',join(dir,'frames','f%05d.jpg')];
 const selected=cues.filter(([t,c])=>WAV[c]&&t>=t0-8&&t<=t0+1000*count/60+100).map(([t,c])=>({delay:Math.max(0,Math.round(t-t0)),cue:c}));
 for(const {cue} of selected)args.push('-i',resolve('dist',WAV[cue]));
 if(selected.length){
  const f=selected.map((s,i)=>`[${i+1}:a]volume=0.60,adelay=${s.delay}:all=1[a${i}]`);
  f.push(selected.map((_,i)=>'[a'+i+']').join('')+`amix=inputs=${selected.length}:normalize=0,alimiter=limit=0.82,apad[a]`);
  args.push('-filter_complex',f.join(';'),'-map','0:v','-map','[a]','-c:a','aac','-b:a','96k','-shortest');
 }else args.push('-an');
 args.push('-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','24','-pix_fmt','yuv420p','-preset','veryfast','-movflags','+faststart',clip);
 execFileSync('ffmpeg',args,{stdio:'inherit'});
 const size=readFileSync(clip).length;assert.ok(size<5*1024*1024,'mobile clip limit '+size);
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,r_frame_rate','-of','json',clip],{encoding:'utf8'}));
 execFileSync('ffmpeg',['-v','error','-i',clip,'-f','null','-'],{stdio:'inherit'});
 if(process.env.HV_TL_EMIT_VIDEO==='1'){emitFile(clip);for(const n of ['age-3140.jpg','age-3800.jpg'])emitFile(join(dir,n));}
 return {clip:name+'.mp4',frames:count,cues:selected,info};
}
for(const cfg of cases){
 const row={...cfg};results.push(row);const dir=join(OUT,cfg.name);mkdirSync(dir,{recursive:true});
 const p=await br.page(cfg.w,cfg.h,cfg.dpr);const requestFrom=br.requestLog.length;
 try{
  const foe=cfg.side==='player'?'enemy':'player',session='peach-'+label+'-'+cfg.name;
  const roster={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'peach-qa-'+cfg.name,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
   heroes:[unit('me','tieu_linh',cfg.side,1,400),unit('pal0','khac_an_lao_tuong',cfg.side,0,83),unit('pal1','lang_nguyet',cfg.side,5,82),...(cfg.ios?[unit('pal2','can_hon_phan_quan',cfg.side,2,81),unit('pal3','nguyet_diep',cfg.side,3,80),unit('pal4','xich_nhat_dao_dong',cfg.side,4,79)]:[]),
    ...source.slice(0,cfg.n).map((s,i)=>unit('foe'+i,cfg.shield&&i===1?'thach_thai_mau':s,foe,cfg.n===2?[1,4][i]:i,10-i,i===0?22000:2200))]};
  // Only the disposable QA fixture uses a seeded randomness stream; no runtime data edits.
  if(cfg.ios){await p.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1',platform:'iPhone'});await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});}
  await p.send('Page.addScriptToEvaluateOnNewDocument',{source:'(()=>{globalThis.__HV_TURN_HOLD=true;let z=481723;Math.random=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);})();'+FC});
  await p.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(250);
  await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(roster))})`);
  if(cfg.fallback&&label==='candidate'){await p.send('Network.enable',{});await p.send('Network.setBlockedURLs',{urls:['*vfx-peach-root-*']});}
  await p.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length==='+roster.heroes.length,60000);
  await p.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
  await p.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await p.evaluate('if(__HON_VIET__.getState().auto)__HON_VIET__.toggleAuto()');await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',90000).catch(()=>{});
  await sleep(2500);
  // Prepare via real authored basic actions, not edited HP/statuses.
  assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('foe0','basic')"),true);await sleep(500);
  assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('me','basic')"),true);await sleep(500);
  // Separate shield case: native opposing Thạch Thai Mẫu ultimate creates real shield layers AFTER poison is applied.
  if(cfg.shield){assert.equal(await p.evaluate("__HON_VIET__.qaForceAuthoredAction('foe1','ultimate')"),true);await sleep(500);}
  row.before=await p.evaluate(snapExpr);row.definedBudget=await p.evaluate('__HV_NATIVE_ATLAS_CACHE.inspect().configuredMaxBytes');if(cfg.ios){row.ua=await p.evaluate('navigator.userAgent');assert.match(row.ua,/iPhone/);const live=readFileSync(resolve('dist/battle.html'),'utf8').match(/maxBytes=\(__hvNativeLowMemoryIOS\?(\d+)\*1024\*1024:128\*1024\*1024\)-(\d+)/);assert.ok(live,'actual dist cache policy');assert.equal(row.definedBudget,Number(live[1])*1024*1024-Number(live[2]),'actual UA selects built low-memory budget');}
  if(cfg.shield)assert.ok(row.before.some(x=>x.id.startsWith('foe')&&x.shield>0&&x.statuses.some(s=>s.type==='poison')),'actual poisoned target received native shield');
  assert.ok(row.before.some(x=>x.id.startsWith('foe')&&x.statuses.some(s=>s.type==='poison')),'native Tiểu Linh basic must apply poison');
  for(let q=0;q<4&&String(await p.evaluate('__HON_VIET__.getState().speed'))!==String(cfg.speed);q++)await p.evaluate("document.getElementById('speedButton')?.click()");
  assert.equal(String(await p.evaluate('__HON_VIET__.getState().speed')),String(cfg.speed));
  row.sound=await p.evaluate('__HON_VIET__.getState().sound');
  await p.evaluate(`(()=>{window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const base=S.play.bind(S);const w=(c,o)=>{__cues.push([performance.now(),c]);return base(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==='play'?w:typeof t[k]==='function'?t[k].bind(t):t[k]});}__FC.freeze();})()`);
  for(let i=0;i<4;i++)await p.evaluate(`__FC.step(${STEP})`);
  const wall0=await p.evaluate(`(()=>{const t=performance.now();window.__castDone=0;__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>window.__castDone=ok?performance.now():-1,e=>{window.__castDone=-1;__cues.push([performance.now(),'ERR '+e]);});return t;})()`);
  let active=null,n=0,done=0,frames=0,t0=null;const wanted=[1800,2440,2850,3140,3370,3800,4500,5500],stills=[],hpSteps=[],ages=[],flashSamples=[];let peakBytes=0;
  if(cfg.clip){mkdirSync(join(dir,'frames'),{recursive:true});const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(join(dir,'frame-before.jpg'),Buffer.from(im.data,'base64'));}
  for(;n<(cfg.fallback?900:480);n++){
   const q=JSON.parse(await p.evaluate(`(async()=>{await __FC.step(${STEP});const a=(__HV_AUTHORED_QA().actions||[]).find(x=>x.actor==='me');const hp=__HON_VIET__.getUnits().map(u=>[u.id,u.hp]);return JSON.stringify({done:window.__castDone,age:a?.age??null,t:performance.now(),hp,a:a?.targets||[],cache:__HV_NATIVE_ATLAS_CACHE.inspect().bytes,flash:a?.age>=3140&&a?.age<3400&&window.__HV_TL_PEACH_QA?window.__HV_TL_PEACH_QA()?.flash??null:null});})()`));
   peakBytes=Math.max(peakBytes,q.cache);if(q.age!=null&&active==null){active=q.t;t0=q.t;row.targets=q.a;}
   const k=JSON.stringify(q.hp);if(hpSteps.at(-1)?.hp!==k)hpSteps.push({wall:Math.round(q.t-wall0),age:q.age,hp:k});
   if(q.flash!=null)flashSamples.push(q.flash);
   if(active!==null){
    ages.push([Math.round(q.t-active),q.age]);
    if(cfg.clip){const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:80});writeFileSync(join(dir,'frames','f'+String(frames).padStart(5,'0')+'.jpg'),Buffer.from(im.data,'base64'));frames++;}
   }
   if(wanted.length&&q.age!=null&&q.age>=wanted[0]){
    const mark=wanted.shift();const name='age-'+mark+'.jpg';const im=await p.send('Page.captureScreenshot',{format:'jpeg',quality:88});writeFileSync(join(dir,name),Buffer.from(im.data,'base64'));stills.push({mark,actual:q.age,file:name});
    if(mark===3800&&label==='candidate'){
     row.visualSeal=await p.evaluate('window.__HV_TL_PEACH_QA(true)?.seal??null');row.peachLive=await p.evaluate('window.__HV_TL_PEACH_QA()?.live??null');row.painted=await p.evaluate('window.__HV_TL_PEACH_QA()?.painted??{}');
    }
   }
   if(q.done){assert.ok(q.done>0,'native action failed');done=done||n;if(n>=done+12)break;}
  }
  assert.ok(active!==null&&done>0,'native cast did not finish');assert.ok(stills.length>=6,'native markers captured');
  row.after=await p.evaluate(snapExpr);row.hpSteps=hpSteps;row.stills=stills;row.activeMs=Math.round(active-wall0);
  row.peakBytes=peakBytes;if(cfg.ios)assert.ok(peakBytes<=row.definedBudget,'actual iPhone-path decode peak '+peakBytes+' within '+row.definedBudget);row.completed=true;row.ages=ages.filter((_,i)=>i%20===0);row.doneFromActive=Math.round((await p.evaluate('window.__castDone'))-active);
  row.cues=await p.evaluate('window.__cues');row.releaseCue=row.cues.find(x=>x[1]==='tieu-linh-ultimate')?.[0]??null;row.hitCue=row.cues.find(x=>x[1]==='tieu-linh-ultimate-hit')?.[0]??null;row.cueGap=row.releaseCue!=null&&row.hitCue!=null?Math.round(row.hitCue-row.releaseCue):null;
  const hpd=row.before.map(a=>{const b=row.after.find(x=>x.id===a.id);return [a.id,b.hp-a.hp]});row.hpDelta=hpd;
  row.shieldDelta=row.before.map(a=>[a.id,row.after.find(b=>b.id===a.id).shield-a.shield]);
  row.victimFlashPeak=flashSamples.length?Math.max(...flashSamples):null;
  if(label==='candidate'&&!cfg.fallback){
   assert.equal(row.peachLive,true,'all art decoded; new scene active');for(const k of ['vfx-peach-tree','vfx-peach-root','vfx-peach-pressure'])assert.ok(row.painted[k]>0,'real Canvas sprite draw '+k);
   assert.ok(flashSamples.length>0,'native flash window sampled');
   assert.equal(row.victimFlashPeak,0,'Tiểu Linh new victim flash is disabled, original knock retained');
   assert.ok(row.visualSeal,'real feathered source drawn at age 3800');assert.ok(row.visualSeal.painted>500,'actual seal pixels at peak');assert.equal(row.visualSeal.edgeMax,0,'zero alpha on all four real source edges');assert.equal(row.visualSeal.white,0,'no bright white legacy cloud pixels');
  }
  if(cfg.fallback&&label==='candidate')assert.equal(row.peachLive,false,'missing root art must select legacy scene');
  if(cfg.shield)assert.ok(row.before.some(a=>a.id.startsWith('foe')&&a.statuses.some(s=>s.type==='poison')&&row.shieldDelta.some(([id,d])=>id===a.id&&d<0)),'real native shield absorbed the poison burst');
  if(cfg.clip){
   const shot=await p.send('Page.captureScreenshot',{format:'jpeg',quality:85});writeFileSync(join(dir,'aftermath.jpg'),Buffer.from(shot.data,'base64'));
   row.video=encode(dir,cfg.name,frames,row.cues,t0);rmSync(join(dir,'frames'),{recursive:true,force:true});
  }
  assert.ok(hpd.some(([id,d])=>id.startsWith('foe')&&d<0)||row.shieldDelta.some(([id,d])=>id.startsWith('foe')&&d<0),'real poison burst reduced enemy HP or shield');
  assert.ok(row.after.filter(a=>a.id.startsWith('foe')).some(a=>a.statuses.some(s=>s.type==='confusion')),'native confusion applied (existing resistances can block individual debuffs)');
  assert.ok(row.after.filter(a=>!a.id.startsWith('foe')).every(a=>a.statuses.some(s=>s.type==='attackUp')),'native team buff');
  assert.ok(hpd.some(([id,d])=>!id.startsWith('foe')&&d>0),'real injured ally healed');
  row.assets=await p.evaluate(`(()=>{const c=__HV_NATIVE_ATLAS_CACHE?.inspect?.();return {entries:(c?.entries||[]).filter(e=>/tieu-linh.*vfx-peach/.test(e.key)),bytes:c?.bytes,maxBytes:c?.maxBytes};})()`);
  if(label==='candidate'&&!cfg.fallback){if(!cfg.ios)assert.equal(row.assets.entries.length,8,'eight scoped painted atlases loaded');assert.ok(row.assets.entries.every(e=>!e.loading&&!e.active),'all scoped atlas leases released');assert.ok(row.assets.bytes<=row.assets.maxBytes,'native cache under cap');}
  row.exceptions=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,8);
  row.missing=br.requestLog.slice(requestFrom).filter(e=>/tieu-linh.*\.(?:webp|wav)$/.test(e.url));assert.equal(row.exceptions.length,0,'runtime errors');assert.equal(row.missing.filter(r=>!(cfg.fallback&&/vfx-peach-root-/.test(r.url))).length,0,'unexpected missing owned files');
  console.log('TL_CASE',cfg.name,JSON.stringify({hpDelta:row.hpDelta,cueGap:row.cueGap,targets:row.targets,doneFromActive:row.doneFromActive,video:row.video?.info,exceptions:row.exceptions}));
 }catch(e){row.error=String(e.stack||e);console.error('TL_ERR',cfg.name,row.error);try{await p.screenshot(join(dir,'failure.png'));}catch{}}
 finally{rmSync(join(dir,'frames'),{recursive:true,force:true});await p.close().catch(()=>{});}
}
await br.close();const report={label,scope:'Native full built game Chromium responsive and iPhone-UA built low-memory path; deterministic QA cast, not physical iPhone. SFX cues from actual native traces, no BGM.',results};writeFileSync(join(OUT,'report.json'),JSON.stringify(report,null,2));
console.log('HV_TL_REPORT:'+JSON.stringify(report));
if(results.some(r=>r.error||!r.completed))process.exitCode=1;

