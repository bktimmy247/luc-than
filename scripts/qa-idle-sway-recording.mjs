// Real-battle recording for the shared idle rhythm of 22/12/2026 (src/runtime/idle-sway.js). The production battle page runs
// at 1/SLOW speed (its clocks and timers are stretched) and the clip is sped back up, so a software renderer still gives a
// smooth video. Bé An (the reference) stands among several body types; the field idles, then heroes swing, take hits and
// return to idle. Usage: node scripts/qa-idle-sway-recording.mjs <label> [width height dpr]   Output: evidence/idle-sway/<label>.mp4
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run',W=Number(process.argv[3])||1280,H=Number(process.argv[4])||720,DPR=Number(process.argv[5])||1;
const SLOW=Number(process.env.HV_SLOW)||6,IDLE=Number(process.env.HV_IDLE_MS)||8600,ACTS=(process.env.HV_ACTS??'qa-1:basic,qa-6:basic,qa-4:ultimate').split(',').filter(Boolean);
const out=resolve('evidence/idle-sway'),dir=join(out,label+'-frames');rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
const TEAM=(process.env.HV_TEAM||'tho_a,be_an,hau_tho_dia_mau,ong_hang_pho,long_ky_lenh_chu,lang_van,dinh_loi,hoa_tinh_lan,van_tuong_son_nhan,tam_lo_hong_nu,nghiep_hoa_tu_la,hong_thuong').split(',');
const heroes=TEAM.map((sourceId,i)=>({id:'qa-'+i,sourceId,name:sourceId,team:i<6?'player':'enemy',slot:i%6,hp:900000,atk:300,def:80,speed:i===0?400:10,accuracy:10000,evasion:0,crit:0,energy:i===4?100:0,level:30,stars:6,rarity:5}));
const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:'idle-sway',battleId:'idle-sway',objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
const browser=await startBrowser(),page=await browser.page(W,H,DPR);
await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{let k=1,base=performance.now(),at=base;const p=performance.now.bind(performance),d=Date.now.bind(Date),d0=d(),p0=p();
  const now=()=>at+(p()-base)/k;performance.now=now;Date.now=()=>d0+(now()-p0);
  const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(()=>f(now()));
  const st=setTimeout.bind(window),si=setInterval.bind(window);window.setTimeout=(f,ms,...a)=>st(f,(Number(ms)||0)*k,...a);window.setInterval=(f,ms,...a)=>si(f,(Number(ms)||0)*k,...a);
  window.__qaSlow=n=>{at=now();base=p();k=n;};})()`});
await page.send('Page.navigate',{url:browser.origin+'/__blank'});await sleep(300);
await page.evaluate(`sessionStorage.setItem('hvBattleConfig:idle-sway',${JSON.stringify(JSON.stringify(cfg))})`);
await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session=idle-sway'+(process.env.HV_QUERY||'')});
await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
await sleep(6000);await page.evaluate(`window.__qaSlow(${SLOW}),1`);await sleep(500);
const frames=[];let on=true;
const pump=setInterval(()=>{const l=page.events;for(let i=0;i<l.length;i++){const e=l[i];if(e.method!=='Page.screencastFrame')continue;l.splice(i--,1);
  if(on){const file=join(dir,String(frames.length).padStart(5,'0')+'.jpg');writeFileSync(file,Buffer.from(e.params.data,'base64'));frames.push({file,t:e.params.metadata.timestamp});}
  page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});}},5);
await page.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:W*DPR,maxHeight:H*DPR,everyNthFrame:1});
await sleep(IDLE*SLOW);
for(const act of ACTS){const [id,kind]=act.split(':');
  await page.evaluate(`window.__qaDone=false;__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(id)},${JSON.stringify(kind)}).finally(()=>{window.__qaDone=true}),1`,false);
  await page.wait('window.__qaDone===true',90000).catch(()=>{});await sleep(1500*SLOW);}
on=false;await page.send('Page.stopScreencast');clearInterval(pump);
const list=[];for(let i=0;i<frames.length;i++)list.push(`file '${frames[i].file}'`,'duration '+Math.max(.001,((frames[i+1]?.t??frames[i].t+.1)-frames[i].t)/SLOW).toFixed(5));
writeFileSync(join(dir,'list.txt'),list.join('\n'));
execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(dir,'list.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','19',join(out,label+'.mp4')]);
const errors=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);
console.log(JSON.stringify({label,frames:frames.length,seconds:+((frames.at(-1).t-frames[0].t)/SLOW).toFixed(1),errors}));
await browser.close().catch(()=>{});process.exit(0);
