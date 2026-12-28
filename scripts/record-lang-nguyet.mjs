// Recording-only browser harness: capture every second actual engine frame at the exact native x1 clock.
// No game source or saves modified; no new art; sound is the three original SFX files at measured native cues.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';
const [repo,out]=process.argv.slice(2),side='player',speed='1',size='390x804',marks='3200,3700,4110,4380,4510,4535,4700,5100,5510,5970';
const R=resolve(repo),O=resolve(out);mkdirSync(O,{recursive:true});process.chdir(R);
const {startBrowser}=await import(pathToFileURL(join(R,'scripts/qa-battle-readiness-browser.mjs')));
const qa=readFileSync(join(R,'scripts/qa-atk-ba-tuong.mjs'),'utf8'),i=qa.indexOf('const FC=`'),j=qa.indexOf('`;',i+10);if(i<0||j<0)throw Error('QA frame clock missing');const FC=qa.slice(i+10,j);
const [w,h]=size.split('x').map(Number),S=+speed,AT=marks.split(',').map(Number),other=side==='player'?'enemy':'player',outcome=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const L=['tho_a','bach_ho_sat_than','nyx','tieu_linh','khiet_dan','da_diep'],E=['cu_luc','tuyet_vo_ngan','tan_nguyet','ky_nuong','long_ky_lenh_chu','hau_tho_dia_mau'];
const unit=(id,s,team,slot,spd,energy)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:id==='me'?2200:900,def:80,speed:spd,accuracy:10000,evasion:0,crit:0,energy,level:30,stars:6,rarity:5});
const heroes=[...L.map((s,k)=>unit(k===1?'me':'ally'+k,k===1?'lang_nguyet':s,side,k,k===1?400:90-k,k===1?100:0)),...E.map((s,k)=>unit('foe'+k,s,other,k,10-k,0))];
const b=await startBrowser(),p=await b.page(w,h,w<500?2:1);let fail;
try{
 if(w<500)await p.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
 const session='lang-shot-'+size+'-'+side+'-'+speed,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,combatSeed:'lang-nguyet-stills-20261228-'+side,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});await p.send('Page.navigate',{url:b.origin+'/__blank'});await sleep(300);
 await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await p.send('Page.navigate',{url:b.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
 await p.evaluate('(()=>{const a=__HON_VIET__;if(a.getState().mode!=="battle")a.start();if(a.getState().auto)a.toggleAuto?.()})()');await p.wait('__HON_VIET__.getState().mode==="battle"',60000);
 for(let q=0;q<4&&Number(await p.evaluate('__HON_VIET__.getState().speed'))!==S;q++)await p.evaluate('document.getElementById("speedButton")?.click()');
 if(+await p.evaluate('__HON_VIET__.getState().speed')!==S)throw Error('wrong speed');
 await p.evaluate('(()=>{window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const f=S.play.bind(S),w=(c,o)=>{__cues.push([performance.now(),c]);return f(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==="play"?w:typeof t[k]==="function"?t[k].bind(t):t[k]});}__FC.freeze()})()');
 for(let k=0;k<4;k++)await p.evaluate('__FC.step(16.6666667)',true);
 const t0=await p.evaluate('(()=>{const t=performance.now();window.__done=0;__HON_VIET__.qaForceAuthoredAction("me","ultimate").then(()=>window.__done=performance.now(),e=>{window.__done=-1;__cues.push([performance.now(),"ERR "+e])});return t})()');
 // The entry bootstrap's pre-freeze fallback is real-clock driven. The original
 // accepted QA cast is already armed, but its source clock remains frozen until
 // the actual entry veil is gone; no DOM/CSS is hidden by the harness.
 await p.wait('!document.documentElement.classList.contains("hv-entry-boot")',20000);
 const hps=[],frames=[];let n=0,done=0,m=0,prevAge=-1;
 for(;n<600;n++){
  const q=await p.evaluate('(async()=>{await __FC.step(16.6666667);const a=__HV_AUTHORED_QA().actions.find(x=>x.actor==="me"&&x.kind==="ultimate");return {done:window.__done,age:a?.age??null,wall:performance.now(),hp:__HON_VIET__.getUnits().filter(u=>u.id.startsWith("foe")).map(u=>u.hp),state:__HON_VIET__.getState().mode,targets:a?.targets||[],log:__HV_AUTHORED_QA().log}})()',true);
  const key=q.hp.join();if(hps.at(-1)?.[1]!==key)hps.push([Math.round(q.wall-t0),key,q.age]);
  if(q.age!=null&&q.age>=0){prevAge=q.age;while(m<AT.length&&q.age>=AT[m]){if(await p.evaluate('document.documentElement.classList.contains("hv-entry-boot")'))throw Error('entry veil still visible at actual capture');const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:92});writeFileSync(join(O,String(AT[m]).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));outcome.push({requested:AT[m],actual:q.age,wall:Math.round(q.wall-t0),hp:q.hp,targets:q.targets});m++;}}
  // Continuous 30 fps from the engine's actual 60-step simulation, not a still montage.
  if(n%2===0){const {data}=await p.send('Page.captureScreenshot',{format:'jpeg',quality:87});writeFileSync(join(O,'f'+String(frames.length).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));frames.push({wall:q.wall-t0,age:q.age,hp:q.hp});}
  if(q.done<0)throw Error('Actual cast failed');
  if(q.done){done=done||n;if(n>done+42)break;}
 }
 const cues=await p.evaluate('__cues');const errs=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300));
 if(hps[0]?.[1]!=='90000,90000,90000,90000,90000,90000')throw Error('first actual cast must start with six full-HP foes '+JSON.stringify(hps));
 const browserProfile=await p.evaluate('({userAgent:navigator.userAgent,deviceMemory:navigator.deviceMemory||null})');
 const report={revision:process.env.HV_LANG_REVISION||'local',side,speed:S,size,browserProfile,shots:outcome,hps,cues:cues.map(([t,c])=>[Math.round(t-t0),c]),frames,done,prevAge,errors:errs};writeFileSync(join(O,'meta.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(m!==AT.length||!done||errs.length||frames.length<180||hps.length!==2)throw Error('Incomplete or mismatched real capture');
 if(frames.some((x,i)=>i>0&&Math.abs(x.wall-frames[i-1].wall-100/3)>.1))throw Error('Video clock discontinuity');
}catch(e){fail=e;console.error(String(e.stack||e));console.error('Capture state',await p.evaluate('JSON.stringify({mode:__HON_VIET__?.getState?.().mode,units:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp]),age:window.__HV_AUTHORED_QA?.().actions,errors:window.__mgErrs})').catch(()=>''));}finally{await b.close();}if(fail)process.exitCode=1;

// Mux only the original game SFX, never a BGM track. Cue deltas are measured from the actual authored cast.
import {spawnSync} from 'node:child_process';
import {statSync,existsSync} from 'node:fs';
if(!fail){
 const meta=JSON.parse(readFileSync(join(O,'meta.json'),'utf8')),expected=['lang-nguyet-ultimate','lang-nguyet-ultimate-vfx','lang-nguyet-ultimate-hit','lang-nguyet-ultimate-v8-earth'];
 const cues=meta.cues.filter(([,c])=>expected.includes(c));if(cues.length!==4||cues.some(([,c],i)=>c!==expected[i])||Math.abs(cues[2][0]-cues[0][0]-467)>2||cues[3][0]!==cues[2][0])throw Error('Unexpected actual SFX '+JSON.stringify(cues));
 const ff=(exe,a)=>{const r=spawnSync(exe,a,{encoding:'utf8',maxBuffer:20*1024*1024});if(r.status!==0)throw Error(exe+' '+r.stderr);return r.stdout;};
 const clips=['ultimate.wav','ultimate-vfx.wav','ultimate-hit.wav','v8-earth-break.wav'].map(s=>join(R,'assets/audio/sfx/lang-nguyet',s));if(clips.some(s=>!existsSync(s)))throw Error('Original native SFX missing');
 for(const clip of clips)copyFileSync(clip,join(O,clip.split('/').at(-1)));
 if(process.env.HV_RECORD_CAPTURE_ONLY==='1'){console.log('CAPTURE_ONLY native frames and original SFX ready');process.exit(0);}
 const delay=cues.map(([t])=>Math.max(0,Math.round(t-meta.frames[0].wall))),duration=meta.frames.length/30;
 const audioFilter=delay.map((d,i)=>'['+(i+1)+':a]adelay='+d+':all=1,volume=0.65[a'+i+']').join(';')+';[a0][a1][a2][a3]amix=inputs=4:normalize=0,alimiter=limit=0.9,apad[a]';
 const video=join(O,'lang-nguyet-v8-in-game.mp4');
 for(const [scale,crf] of [['540:-2','23'],['540:-2','26'],['480:-2','26']]){
  ff('ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate','30','-i',join(O,'f%04d.jpg'),...clips.flatMap(s=>['-i',s]),'-filter_complex',audioFilter,'-map','0:v:0','-map','[a]','-vf','scale='+scale+':flags=lanczos','-c:v','libx264','-preset','medium','-crf',crf,'-pix_fmt','yuv420p','-c:a','aac','-b:a','112k','-movflags','+faststart','-t',String(duration),video]);if(statSync(video).size<=4.8*1024*1024)break;
 }
 const probe=JSON.parse(ff('ffprobe',['-v','error','-show_streams','-show_format','-of','json',video]));
 if(statSync(video).size>4.8*1024*1024||!probe.streams.some(x=>x.codec_name==='h264'&&x.avg_frame_rate==='30/1')||!probe.streams.some(x=>x.codec_name==='aac')||Math.abs(+probe.format.duration-duration)>.1)throw Error('Unexpected video encoding');
 ff('ffmpeg',['-v','error','-i',video,'-f','null','-']);
 const audioCheck=spawnSync('ffmpeg',['-hide_banner','-i',video,'-af','volumedetect','-vn','-f','null','-'],{encoding:'utf8'});if(!/max_volume: -?[0-9]+\.?[0-9]* dB/.test(audioCheck.stderr))throw Error('Audio level not verified');
 writeFileSync(join(O,'video-report.json'),JSON.stringify({revision:meta.revision,source:'Continuous native browser frames at exact 1x cadence. Three original native SFX and approved original V8 earth-impact layer, aligned to measured runtime cue times. No BGM.',frameCount:meta.frames.length,duration,delay,originalSfx:clips.map(x=>x.split('/').at(-1)),bytes:statSync(video).size,probe,audioLevels:audioCheck.stderr.split('\n').filter(x=>x.includes('_volume'))},null,2));
}
