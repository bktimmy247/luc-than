// Native Cân Hồn review: before/after one single source skill, actual battle, no gameplay mocks.
// Existing QA action hook chooses target; deterministic presentation clock only makes screenshots reproducible.
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'review',out=resolve('evidence/can-hon',label);mkdirSync(out,{recursive:true});
const STEP=1000/60,FOES=['thiet_thi_ma_quan','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','thiet_phien_ke_nu'];
const FC=`(()=>{const rp=performance.now.bind(performance),rst=window.setTimeout.bind(window),rct=window.clearTimeout.bind(window),rraf=window.requestAnimationFrame.bind(window),rd=Date.now;
let fr=false,now=0,id=1e8,ts=new Map(),rafs=new Map();const d0=rd()-rp();performance.now=()=>fr?now:rp();Date.now=()=>d0+performance.now();
window.setTimeout=(f,ms,...a)=>{if(!fr)return rst(f,ms,...a);const i=++id;ts.set(i,{at:now+Math.max(0,+ms||0),f,a});return i;};window.clearTimeout=i=>{ts.delete(i);rct(i);};
window.requestAnimationFrame=f=>{const i=++id;rafs.set(i,f);if(!fr)rraf(()=>{const g=rafs.get(i);if(g&&!fr){rafs.delete(i);g(performance.now());}});return i;};window.cancelAnimationFrame=i=>rafs.delete(i);
const an=[],ea=Element.prototype.animate;Element.prototype.animate=function(...a){const x=ea.apply(this,a);if(fr){x.pause();an.push([x,now]);}return x;};
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
window.__FC={freeze(){now=rp();fr=true;},async step(ms){now+=ms;for(let k=0;k<12;k++){const due=[...ts].filter(([i,t])=>t.at<=now).sort((a,b)=>a[1].at-b[1].at);for(const [i,t] of due)if(ts.delete(i))try{t.f(...t.a);}catch(e){console.error(e);}await tick();if(!due.length&&k>2)break;}
 const q=[...rafs];rafs.clear();for(const [i,f] of q)try{f(now);}catch(e){console.error(e);}await tick();await tick();for(const [x,t] of an)try{x.currentTime=now-t;}catch(e){}return now;}};})();`;
const unit=(id,sourceId,team,slot,speed)=>({id,sourceId,name:sourceId,team,slot,hp:90000,atk:2200,def:80,speed,accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6,rarity:5});
const cases=[];
for(const side of ['player','enemy'])for(const speed of [1,3])for(const count of [2,6]){
 const primary=side==='player'&&speed===1&&count===6;
 const [w,h,dpr]=primary?[390,844,1.4]:count===2?[320,568,1]:side==='enemy'&&speed===1?[1280,800,1]:[320,740,1];
 cases.push({name:side+'-x'+speed+'-'+count,side,speed,count,w,h,dpr,primary});
}
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const report={label,revision,cases:[],scope:'Native game dist, same fake wall clock before/after, Chromium responsive; not physical iPhone'};
const br=await startBrowser();
function addSound(framesFile,video,cues,offsetMs,seconds){
 const paths={'can-hon-phan-quan-ultimate':'ultimate.wav','can-hon-phan-quan-ultimate-vfx':'ultimate-vfx.wav','can-hon-phan-quan-ultimate-hit':'ultimate-hit.wav'};
 const src=cues.filter(e=>paths[e[1]]).map(([t,c])=>({at:Math.max(0,Math.round(t+offsetMs)),path:resolve('dist/assets/audio/sfx/can-hon-phan-quan',paths[c])}));
 const tmp=video.replace(/\.mp4$/,'.silent.mp4');
 execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','30','-i',framesFile,'-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','21','-movflags','+faststart',tmp]);
 if(src.length===0||src.some(s=>!existsSync(s.path))){throw Error('native original SFX cues or files missing');}
 const args=['-y','-loglevel','error','-i',tmp];for(const s of src)args.push('-i',s.path);
 const filter=src.map((s,i)=>'['+(i+1)+':a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay='+s.at+'|'+s.at+'[a'+i+']').join(';')+';'+src.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+src.length+':normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]';
 execFileSync('ffmpeg',[...args,'-filter_complex',filter,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',seconds.toFixed(4),'-movflags','+faststart',video]);rmSync(tmp);
 return src.map(s=>({at:s.at,file:s.path.split('/').at(-1)}));
}
async function one(c){
 const dir=join(out,c.name);mkdirSync(dir,{recursive:true});const page=await br.page(c.w,c.h,c.dpr);
 const row={name:c.name,side:c.side,speed:c.speed,count:c.count,viewport:[c.w,c.h,c.dpr],screens:[],errors:[]};report.cases.push(row);
 try{
  const other=c.side==='player'?'enemy':'player',session='can-hon-'+c.name;
  const heroes=[unit('qa-actor','can_hon_phan_quan',c.side,1,400),unit('qa-pal-a','nguyet_diep',c.side,0,90),unit('qa-pal-b','lang_nguyet',c.side,2,89),...FOES.slice(0,c.count).map((s,i)=>unit('qa-foe-'+i,s,other,i,10-i))];
  const config={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'can-hon-native-'+c.name,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});
  await page.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(300);
  await page.evaluate('sessionStorage.setItem('+JSON.stringify('hvBattleConfig:'+session)+','+JSON.stringify(JSON.stringify(config))+')');
  await page.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await page.wait('!!window.__HON_VIET__&&__HON_VIET__.getUnits().length==='+heroes.length,60000);
  await page.evaluate('(()=>{if(__HON_VIET__.getState().mode!=="battle")__HON_VIET__.start();})()');
  await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await page.evaluate('(()=>{if(__HON_VIET__.getState().auto)__HON_VIET__.toggleAuto();})()');
  await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',60000).catch(()=>{});
  // The referenceSimple HUD hides #soundButton; use a genuine pointer gesture on empty near-sky canvas.
  // This follows the game's global firstGesture Web Audio unlock, no mock sound recording.
  const touch=await page.evaluate('(()=>{const c=[...document.querySelectorAll("canvas")].map(e=>e.getBoundingClientRect()).filter(r=>r.width>50&&r.height>50).sort((a,b)=>b.width*b.height-a.width*a.height)[0];return c?{x:c.left+c.width*.50,y:c.top+c.height*.12}:null})()');
  assert.ok(touch,'visible native battle canvas missing');
  await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:touch.x,y:touch.y,button:'left',clickCount:1});
  await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:touch.x,y:touch.y,button:'left',clickCount:1});
  if(!await page.evaluate('__HON_VIET__.getState().sound'))await page.evaluate('document.getElementById("soundButton").click()');
  assert.equal(await page.evaluate('__HON_VIET__.getState().sound'),true,'native sound was not enabled');
  await sleep(2300);
  for(let i=0;i<4&&Number(await page.evaluate('__HON_VIET__.getState().speed'))!==c.speed;i++)await page.evaluate('document.getElementById("speedButton")?.click()');
  assert.equal(Number(await page.evaluate('__HON_VIET__.getState().speed')),c.speed);
  await page.evaluate('(()=>{window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const p=S.play.bind(S);const w=(c,o)=>{__cues.push([performance.now(),c]);return p(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==="play"?w:typeof t[k]==="function"?t[k].bind(t):t[k]});}__FC.freeze();})()');
  for(let i=0;i<4;i++)await page.evaluate('__FC.step('+STEP+')',true);
  const units=()=>page.evaluate('JSON.stringify(__HON_VIET__.getUnits().sort((a,b)=>a.id.localeCompare(b.id)).map(x=>[x.id,x.hp,x.energy,x.shield,(x.statuses||[]).map(s=>[s.type,s.stacks??null,s.duration??s.turns??null]).sort()]))').then(JSON.parse);
  row.before=await units();
  const grab=async(file)=>{
   const im=await page.send('Page.captureScreenshot',{format:'jpeg',quality:82});
   writeFileSync(file,Buffer.from(im.data,'base64'));
  };
  let frame=0;const framesDir=join(dir,'frames');if(c.primary)mkdirSync(framesDir,{recursive:true});
  const frameFile=()=>join(framesDir,String(frame++).padStart(5,'0')+'.jpg');
  if(c.primary)for(let i=0;i<6;i++){await grab(frameFile());await page.evaluate('__FC.step('+STEP*2+')',true);}
  const t0=await page.evaluate('(()=>{window.__done=0;window.__forced=null;const t=performance.now();window.__HON_VIET__.qaForceAuthoredAction("qa-actor","ultimate").then(v=>{__forced=v;__done=performance.now()},e=>{__forced=String(e);__done=-1});return t;})()');
  const marks=[1840,2200,2440,2630,2800,2840,3000,3300,3750,4000],seen=new Set(),hp=[],meta=[];let firstRelease=null,firstHit=null,done=null,post=0;const paints=[];
  let prior=row.before.filter(x=>x[0].startsWith('qa-foe')).map(x=>x[1]).join(',');
  for(let i=0;i<480;i++){
   const q=JSON.parse(await page.evaluate('(async()=>{await __FC.step('+STEP+');const Q=__HV_AUTHORED_QA(),a=Q.actions.find(x=>x.actor==="qa-actor");return JSON.stringify([performance.now(),window.__done,window.__forced,a?.age??-1,a?.targets??null,__HON_VIET__.getUnits().filter(x=>x.id.startsWith("qa-foe")).sort((a,b)=>a.id.localeCompare(b.id)).map(x=>x.hp),a?.judgement??null]);})()',true));
   const wall=Math.round(q[0]-t0),age=q[3],hps=q[5],key=hps.join(',');
   if(firstRelease==null&&age>=2440)firstRelease=wall;
   if(done==null&&key!==prior){prior=key;hp.push({wall,age,hps});if(firstHit==null)firstHit=wall;}
   if(age>=0)meta.push([wall,age,q[4]]);if(q[6])paints.push({age,...q[6]});
   if(c.primary&&i%2===0)await grab(frameFile());
   for(const m of marks)if(age>=m&&!seen.has(m)){seen.add(m);const name='age-'+m+'.jpg';await grab(join(dir,name));row.screens.push({name,actual:age,wall});}
   if(q[1]){if(q[1]<0||q[2]!==true)throw Error('native force failed '+JSON.stringify(q));if(done==null){done=Math.round(q[1]-t0);row.after=await units();}post++;if(post>=(c.primary?36:1))break;}
  }
  row.hpChanges=hp;row.releaseWall=firstRelease;row.hitWall=firstHit;row.doneWall=done;row.meta=meta;
  row.judgement=paints.reduce((m,p)=>({active:m.active||p.active,legacy:m.legacy||p.legacy,rear:Math.max(m.rear,p.rear),front:Math.max(m.front,p.front),balance:Math.max(m.balance,p.balance||0)}),{active:false,legacy:false,rear:0,front:0,balance:0});
  if(label==='after'){assert.equal(row.judgement.active,true,'new material painter never selected after native preflight');assert.equal(row.judgement.legacy,false,'legacy flat overlay must not stack with new painter');assert.ok(row.judgement.rear>10&&row.judgement.front>10,'new material scene needs actual under/over paint calls');assert.ok(row.judgement.balance>8,'full-size original skull scale must actually paint during windup');}
  row.after??=await units();row.cues=JSON.parse(await page.evaluate('JSON.stringify(window.__cues||[])')).map(([t,cue])=>[Math.round(t-t0),cue]);
  row.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);
  row.unpainted=await page.evaluate('window.__HV_AUTHORED_UNPAINTED||0');
  assert.ok(done!=null&&firstRelease!=null&&firstHit!=null,'native release/hit/finish missing');
  assert.equal(hp.length,1,'single-target ulti must settle one HP event');
  assert.equal(hp[0].hps.filter((x,i)=>x!==row.before.filter(y=>y[0].startsWith('qa-foe'))[i][1]).length,1,'only one foe hurt');
  assert.ok(row.cues.some(x=>x[1]==='can-hon-phan-quan-ultimate-hit'),'native hit SFX cue absent');
  assert.deepEqual(row.exceptions,[],'browser exceptions');
  assert.ok(row.screens.length>=7,'missing source-age evidence');
  if(c.primary){row.frames=frame;row.fps=30;row.seconds=frame/30;row.audio=addSound(join(framesDir,'%05d.jpg'),join(dir,'can-hon-'+label+'.mp4'),row.cues,200,row.seconds);rmSync(framesDir,{recursive:true,force:true});}
  row.ok=true;console.log('CAN_HON_CASE '+JSON.stringify({name:row.name,revision,release:row.releaseWall,hit:row.hitWall,done:row.doneWall,hp:row.hpChanges,frames:row.frames??null,judgement:row.judgement,cues:row.cues,ok:row.ok}));
 }catch(e){row.ok=false;row.errors.push(String(e.stack||e));console.log('CAN_HON_ERROR '+c.name+' '+String(e.stack||e));}
 finally{await page.close().catch(()=>{});}
}
try{for(const c of cases)await one(c);}finally{await br.close();}
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
if(report.cases.length!==8||report.cases.some(c=>!c.ok))process.exitCode=1;
