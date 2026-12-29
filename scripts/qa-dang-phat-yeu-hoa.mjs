// Real production battle page, isolated QA fixture; only actor selection + deterministic render clock are controlled.
// Native ultimate engine, target plan, body, SFX and damage all execute. No replacement renderer or fake HP.
// Usage from a built baseline/candidate working tree: node <candidate>/scripts/qa-dang-phat-yeu-hoa.mjs <label>
// Continuous 60fps mobile native frame capture; SFX mux from the exact native cue-call timeline & owner WAVs.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),STEP=1000/60,[,,label='run']=process.argv,OUT=resolve('evidence/dang-phat-yeu-hoa',label);
// Read the exact final built native cache budget, not the unrelated persistent atlas helper.
// The iOS owner patch reserves its real persistent-page window from separate platform budgets.
const builtBattle=readFileSync(resolve('dist','battle.html'),'utf8');
const budgetMatch=builtBattle.match(/maxBytes=\(__hvNativeLowMemoryIOS\?(\d+)\*1024\*1024:(\d+)\*1024\*1024\)-(\d+)/);
if(!budgetMatch)throw Error('native cache budget declaration missing from built battle owner');
const budgetForIos=ios=>Number(budgetMatch[ios?1:2])*1024*1024-Number(budgetMatch[3]);

const FC=`(()=>{const rp=performance.now.bind(performance),rst=window.setTimeout.bind(window),rct=window.clearTimeout.bind(window),rraf=window.requestAnimationFrame.bind(window),rd=Date.now;
let fr=false,now=0,id=1e8,ts=new Map(),rafs=new Map();const d0=rd()-rp();performance.now=()=>fr?now:rp();Date.now=()=>d0+performance.now();
window.setTimeout=(f,ms,...a)=>{if(!fr)return rst(f,ms,...a);const i=++id;ts.set(i,{at:now+Math.max(0,+ms||0),f,a});return i;};window.clearTimeout=i=>{ts.delete(i);rct(i);};
window.requestAnimationFrame=f=>{const i=++id;rafs.set(i,f);if(!fr)rraf(()=>{const g=rafs.get(i);if(g&&!fr){rafs.delete(i);g(performance.now());}});return i;};window.cancelAnimationFrame=i=>rafs.delete(i);
const an=[],ea=Element.prototype.animate;Element.prototype.animate=function(...a){const x=ea.apply(this,a);if(fr){x.pause();an.push([x,now]);}return x;};
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
window.__FC={freeze(){now=rp();fr=true;},async step(ms){now+=ms;for(let k=0;k<12;k++){const due=[...ts].filter(([i,t])=>t.at<=now).sort((a,b)=>a[1].at-b[1].at);for(const [i,t] of due)if(ts.delete(i))try{t.f(...t.a);}catch(e){console.error(e);}await tick();if(!due.length&&k>2)break;}
 const q=[...rafs];rafs.clear();for(const [i,f] of q)try{f(now);}catch(e){console.error(e);}await tick();await tick();for(const [x,t] of an)try{x.currentTime=now-t;}catch(e){}return now;}};})();`;
const options=[
 ['mobile-player-x1-6',390,844,1.4,'player',1,[0,1,2,3,4,5],true],
 ['mobile-player-x3-6',320,568,1,'player',3,[0,1,2,3,4,5],false],
 ['mobile-player-x2-2',390,844,1,'player',2,[1,4],false],
 ['mobile-enemy-x1-2',390,844,1,'enemy',1,[1,4],false],
 ['landscape-enemy-x3-6',960,540,1,'enemy',3,[0,1,2,3,4,5],false],
 ['missing-canopy-x3-2',320,568,1,'player',3,[1,4],false],
 ['ios-player-x1-6',390,844,1.4,'player',1,[0,1,2,3,4,5],false],
 ['ios-enemy-x3-6',320,568,1,'enemy',3,[0,1,2,3,4,5],false]
];
const unit=(id,s,team,slot,speed,energy=20)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:2200,def:80,speed,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','thach_thai_mau'];
function snapCode(){return `(()=>__HON_VIET__.getUnits().map(u=>({id:u.id,slot:u.slot,hp:u.hp,max:u.maxHp,shield:u.shield,energy:u.energy,statuses:u.statuses.map(x=>{let o={...x};for(const k of ['at','time','startAt','endsAt','createdAt','expiresAt'])delete o[k];return o;}),x:u.x,y:u.y})))()`;}
function mux(dir,row){
 // The WAVs are the existing authorized game assets. No music, no new audio generation.
 const src=resolve('assets/audio/sfx/dang-phat-yeu-co'),input=join(dir,'f%05d.jpg'),dest=join(OUT,label+'-dang-phat-yeu-co.mp4');
 const cues=row.cues.filter(x=>['dang-phat-yeu-co-ultimate','dang-phat-yeu-co-ultimate-vfx','dang-phat-yeu-co-ultimate-hit'].includes(x.cue));
 const files=cues.map(x=>join(src,x.cue.slice('dang-phat-yeu-co-'.length)+'.wav'));
 const args=['-y','-hide_banner','-loglevel','error','-framerate','60','-i',input];
 for(const f of files)args.push('-i',f);
 if(files.length){
  const streams=files.map((_,i)=>'['+(i+1)+':a]aresample=48000,volume=0.48,adelay='+Math.max(0,Math.round(cues[i].ms+row.preRoll))+'|'+Math.max(0,Math.round(cues[i].ms+row.preRoll))+'[s'+i+']').join(';');
  const mix=files.map((_,i)=>'[s'+i+']').join('')+'amix=inputs='+files.length+':normalize=0,alimiter=limit=.75:level=false,apad[a]';
  args.push('-filter_complex',streams+';'+mix,'-map','0:v:0','-map','[a]','-c:a','aac','-b:a','128k','-shortest');
 }else args.push('-an');
 args.push('-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-preset','fast','-crf','22','-pix_fmt','yuv420p','-movflags','+faststart',dest);
 execFileSync('ffmpeg',args,{stdio:'inherit'});const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration,size:stream=codec_type,width,height,r_frame_rate,nb_frames','-of','json',dest],{encoding:'utf8'}));
 if(+meta.format.size>5*1024*1024)throw new Error('Mobile review clip exceeds 5 MiB');
 row.video={file:dest.split('/').at(-1),size:+meta.format.size,duration:+meta.format.duration,streams:meta.streams,frames:row.framesRecorded,cues:cues.length,sound:'Existing game WAVs aligned to intercepted native cue invocation timestamps, no BGM.'};
 rmSync(dir,{recursive:true,force:true});
}
rmSync(OUT,{recursive:true,force:true});mkdirSync(OUT,{recursive:true});
const browser=await startBrowser(),report={
 label,scope:'Full game build, deterministic clock/cast selector only, real native engine and visuals. Chromium not physical iPhone. Actual 60fps compositor capture for mobile case.',revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),cases:[],errors:[]
};
try{
 for(const [name,W,H,D,side,speed,slots,video] of options){
  const page=await browser.page(W,H,D),row={name,viewport:[W,H,D],side,speed,slots,errors:[]},F=join(OUT,name+'-frames');report.cases.push(row);
  try{
   if(video)mkdirSync(F,{recursive:true});
   const session='dp-v2-'+name,foe=side==='player'?'enemy':'player',heroes=[unit('me','dang_phat_yeu_co',side,1,400,100),unit('ally0','luc_anh',side,0,80),unit('ally1','dinh_loi',side,5,78),...slots.map((s,i)=>unit('foe'+s,FOES[i],foe,s,10-i))];
   if(name.startsWith('ios-')){heroes.push(unit('ally2','can_hon_phan_quan',side,2,74),unit('ally3','nguyet_diep',side,3,72),unit('ally4','xich_nhat_dao_dong',side,4,70));await page.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',platform:'iPhone'});await page.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});}
   const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,combatSeed:'dang-phat-yeu-co-native-stable-20261228:'+name,sessionId:session,battleId:session,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
   await page.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});
   if(label==='after'&&name.startsWith('missing-'))await page.send('Network.setBlockedURLs',{urls:['*vfx-ult-dp2-canopy-*.webp']});
   await page.send('Page.navigate',{url:browser.origin+'/__dp_test'});await sleep(200);
   await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
   await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
   await page.wait(`!!window.__HON_VIET__&&__HON_VIET__.getUnits().length===${heroes.length}`,60000);
   await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
   await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
   await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
   await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',60000).catch(()=>{});
   await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).some(n=>n>0)',30000).catch(()=>{});
   await sleep(2200);
   for(let q=0;q<4&&Number(await page.evaluate('__HON_VIET__.getState().speed'))!==speed;q++)await page.evaluate(`document.getElementById('speedButton')?.click()`);
   if(Number(await page.evaluate('__HON_VIET__.getState().speed'))!==speed)throw new Error('wrong speed');
   // Real click enables sound if disabled. Test fixture never touches a user account or save.
   if(!await page.evaluate('__HON_VIET__.getState().sound'))await page.click('#soundButton');
   await page.evaluate(`(()=>{window.__dpCues=[];const S=window.HonVietSfx;if(S?.play){const old=S.play.bind(S),fn=(cue,o)=>{__dpCues.push({at:performance.now(),cue:String(cue)});return old(cue,o)};try{S.play=fn;}catch(_){}if(S.play!==fn)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==='play'?fn:typeof t[k]==='function'?t[k].bind(t):t[k]});}window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];window.__dpDone=0;window.__dpError=null;__FC.freeze();})()`);
   let frames=0;const shot=async(dir,i)=>{const im=await page.send('Page.captureScreenshot',{format:'jpeg',quality:83});writeFileSync(join(dir,'f'+String(i).padStart(5,'0')+'.jpg'),Buffer.from(im.data,'base64'));};
   if(video)for(let i=0;i<15;i++){await page.evaluate(`__FC.step(${STEP})`,true);await shot(F,frames++);}
   row.preRoll=frames*STEP;row.before=await page.evaluate(snapCode());
   const traceStart=await page.evaluate('(window.__HV_BATTLE_PHASE1_TRACE?.events()||[]).length');
   const t0=await page.evaluate(`(()=>{const t=performance.now();__HON_VIET__.qaForceAuthoredAction('me','ultimate').then(ok=>{window.__dpDone=ok?performance.now():-1},e=>{window.__dpDone=-1;window.__dpError=String(e)});return t;})()`);
   const samples=[],hpEvents=[],scenes=[];let last=JSON.stringify(row.before.map(u=>[u.id,u.hp,u.shield,u.energy])),doneAt=null,screenshotTimes=new Set();
   for(let n=0;n<780;n++){
    const q=await page.evaluate(`(async()=>{await __FC.step(${STEP});const a=window.__HV_AUTHORED_QA?.().actions.find(x=>x.actor==='me'&&x.kind==='ultimate');return {done:window.__dpDone,err:window.__dpError,now:performance.now(),age:a?.age??null,dpScene:a?.dpScene??null,units:${snapCode()}}})()`,true);
    if(q.done<0)throw Error(q.err||'qaForceAuthoredAction returned false');
    const changes=q.units.map(u=>[u.id,u.hp,u.shield,u.energy]),k=JSON.stringify(changes);
    if(!doneAt&&k!==last){hpEvents.push({ms:Math.round(q.now-t0),age:q.age,units:changes});last=k;}
    if(q.dpScene)scenes.push(q.dpScene);
    if(q.age!=null){samples.push([Math.round(q.now-t0),q.age]);for(const marker of [500,1040,1490,1800,1890,2000,2400,3200,3600])if(!screenshotTimes.has(marker)&&q.age>=marker){const im=await page.send('Page.captureScreenshot',{format:'jpeg',quality:87});writeFileSync(join(OUT,name+'-'+marker+'.jpg'),Buffer.from(im.data,'base64'));screenshotTimes.add(marker);}}
    if(video)await shot(F,frames++);
    if(q.done>0&&!doneAt){doneAt=q.done;row.after=q.units;row.done=Math.round(doneAt-t0);}
    if(doneAt&&(!video||q.now-doneAt>520))break;
   }
   if(!doneAt)throw Error('native cast timeout');row.framesRecorded=frames;
   row.hpEvents=hpEvents;
   row.cues=await page.evaluate(`__dpCues.filter(e=>e.at>=${t0}&&e.at<=${doneAt}).map(e=>({ms:Math.round(e.at-${t0}),cue:e.cue}))`);
   row.proof=await page.evaluate(`(window.__HV_VFX_TIMING_PROOF||[]).filter(e=>e.actor==='me'&&e.kind==='ultimate'&&e.at<=${doneAt}).map(e=>({...e,at:Math.round(e.at-${t0})}))`);
   row.trace=await page.evaluate(`(window.__HV_BATTLE_PHASE1_TRACE?.events()||[]).slice(${traceStart}).filter(e=>e.actorId==='me'||String(e.actionId||'').includes('dang-phat-yeu-co')).map(e=>({type:e.type,marker:e.marker,hit:e.hit,targetId:e.targetId,targetIds:e.targetIds,amount:e.amount}))`);
   row.samples=samples;row.dpScene=scenes;row.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
   row.httpErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&/\/assets\//.test(e.params.response.url)).map(e=>({url:e.params.response.url,status:e.params.response.status}));
   row.cache=await page.evaluate(`(()=>{const c=window.__HV_NATIVE_ATLAS_CACHE?.inspect?.();return c?{bytes:c.bytes,maxBytes:c.maxBytes,configuredMaxBytes:c.configuredMaxBytes,pinned:c.pinnedKeys?.length,ua:navigator.userAgent,touch:navigator.maxTouchPoints}:null;})()`);
   row.totalDamage=row.before.filter(x=>x.id.startsWith('foe')).reduce((n,x)=>n+x.hp-(row.after.find(q=>q.id===x.id)?.hp??x.hp),0);
   const a0=row.before.find(u=>u.id==='me'),a1=row.after.find(u=>u.id==='me');
   if(!samples.length||row.totalDamage<=0||row.exceptions.length||row.httpErrors.length||!row.proof.some(e=>e.marker==='release')||!row.proof.some(e=>e.marker==='vfx-end')||!row.cues.some(x=>x.cue==='dang-phat-yeu-co-ultimate-hit')||a0.x!==a1.x||a0.y!==a1.y)throw Error('native proof/damage/SFX/position/assets failed');
   if(label==='after'){const missing=name.startsWith('missing-');if(!scenes.length||!scenes.every(x=>x.active===!missing&&x.legacy===missing))throw Error('wrong material/fallback selection');if(!row.cache||row.cache.bytes>row.cache.maxBytes)throw Error('cache over cap');const p=scenes.at(-1)?.paints||{};if(!missing&&!['vfx-ult-dp2-canopy','vfx-ult-dp2-floor','vfx-ult-dp2-plant','vfx-ult-dp2-eruption','vfx-ult-dp3-roots','vfx-ult-dp3-vine','vfx-ult-dp3-bloom','vfx-ult-dp3-glow'].every(k=>p[k]>0))throw Error('material flag without actual source image draws '+JSON.stringify(p));if(missing&&Object.keys(p).length)throw Error('fallback painted the rejected new scene');}
   const ios=name.startsWith('ios-'),expectedBudget=budgetForIos(ios);
   if(!row.cache||row.cache.bytes>row.cache.maxBytes||row.cache.configuredMaxBytes!==expectedBudget||row.cache.maxBytes!==expectedBudget||row.cache.pinned!==0)throw Error('native cache budget/lease mismatches exact built owner: '+JSON.stringify({expectedBudget,actual:row.cache}));
   if(ios&&(!/iPhone/.test(row.cache.ua)||row.cache.touch<2))throw Error('iPhone UA and touch profile was not activated');
   if(video)mux(F,row);
   row.ok=true;
  }catch(e){row.ok=false;row.errors.push(String(e.stack||e));report.errors.push(name+': '+String(e.message||e));try{await page.screenshot(join(OUT,name+'-failure.png'));}catch{}}
  finally{await page.close().catch(()=>{});writeFileSync(join(OUT,'report.json'),JSON.stringify(report,null,2));console.log('DP_CASE',JSON.stringify({name,ok:row.ok,totalDamage:row.totalDamage,proof:row.proof,hpEvents:row.hpEvents?.length,cues:row.cues?.length,dpScene:row.dpScene?.at(-1),cache:row.cache,video:row.video,errors:row.errors}));}
 }
 report.ok=report.cases.every(r=>r.ok);writeFileSync(join(OUT,'report.json'),JSON.stringify(report,null,2));
}finally{await browser.close();}
if(!report.ok)process.exitCode=1;

