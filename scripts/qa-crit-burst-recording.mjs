// Screen recording of real BẠO KÍCH damage numbers in the real game, the way a
// phone sees them: production shell -> guest -> Chinh chiến -> battle iframe,
// iPhone user agent (so the battle runs its low-memory 30 fps path), 390x844 @3x
// and a throttled CPU. Nothing in the game is mocked. The served HTML gets two
// read-only probes (frame times and each crit number drawn) and, so a short clip
// shows several crits, a crit-rate floor; how a crit looks is untouched.
// Usage: node scripts/qa-crit-burst-recording.mjs <label>
// Output: evidence/crit-burst/<label>/{recording.mp4,report.json,frames/}
import { startBrowser, enterCampaignScene } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/crit-burst',label),framesDir=join(out,'frames');
rmSync(out,{recursive:true,force:true});mkdirSync(framesDir,{recursive:true});
const throttle=Number(process.env.HV_CPU_THROTTLE||4);
const seconds=Number(process.env.HV_RECORD_SECONDS||60);
const IPHONE_UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

const PROBES=[
  // every painted battle frame (after the low-memory 30 fps gate)
  ['__hvBattlePaintAt=time;','__hvBattlePaintAt=time;(window.__hvFrames||(window.__hvFrames=[])).push(performance.timeOrigin+performance.now());'],
  // every crit damage number drawn, with the animation age it was drawn at
  ['drawCompactDamageFloater(context,floater,age,visibleFloaterBounds);',
   'if(!floater.__hvSeen){floater.__hvSeen=1;(window.__hvAllDamage||(window.__hvAllDamage=[])).push([performance.timeOrigin+performance.now(),String(floater.text),floater.isCrit?1:0]);}if(floater.isCrit){floater.__q??=(window.__hvQ=(window.__hvQ||0)+1);(window.__hvCritProbe||(window.__hvCritProbe=[])).push([performance.timeOrigin+performance.now(),floater.__q,String(floater.text),age,typeof floater.anim==="number"?floater.anim:-1,floater.held?1:0]);}drawCompactDamageFloater(context,floater,age,visibleFloaterBounds);'],
  // crit-rate floor (legacy and S+ damage paths) so the clip has crits to show
  ['const critical = critRoll < critChance(attacker, target);','const critical = critRoll < Math.max(.45,critChance(attacker, target));'],
  ["let critChance=legacyStat(source,'crit',n(source.crit))/100","let critChance=.45+legacyStat(source,'crit',n(source.crit))/100"],
];

const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Real shell + battle iframe in headless Chrome, iPhone UA (low-memory 30 fps path), 390x844@3x, CPU throttled; not a physical iPhone',
  cpuThrottle:throttle,probes:{},errors:[]};
const browser=await startBrowser(),page=await browser.page(390,844,3);
let recording=false;const frames=[];
const pump=setInterval(async()=>{
  // Chrome sends the next screencast frame only after the previous one is acked.
  const list=page.events;for(let i=0;i<list.length;i++){const e=list[i];
    if(e.method!=='Page.screencastFrame')continue;list.splice(i--,1);
    if(recording){const file=join(framesDir,String(frames.length).padStart(5,'0')+'.jpg');writeFileSync(file,Buffer.from(e.params.data,'base64'));frames.push({file,t:e.params.metadata.timestamp});}
    page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});
  }
  if(list.length>4000)list.splice(0,list.length-500);
},8);
async function click(selector,inFrame=false){
  const p=await page.evaluate(`(()=>{const frame=document.getElementById('hvBattleFrame');const doc=${inFrame?'frame?.contentDocument':'document'};const el=doc?.querySelector(${JSON.stringify(selector)});if(!el)return null;el.scrollIntoView({block:'center',inline:'center'});const r=el.getBoundingClientRect(),o=${inFrame?'frame.getBoundingClientRect()':'{x:0,y:0}'};return {x:o.x+r.x+r.width/2,y:o.y+r.y+r.height/2,w:r.width,h:r.height,disabled:!!el.disabled};})()`);
  if(!p||!p.w||!p.h||p.disabled)throw new Error('Control unavailable: '+selector);
  await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
  await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
  await sleep(200);
}
// iPhone may run the battle in the iframe or as a top-level page (Safari transport).
const W=`(document.getElementById('hvBattleFrame')?.contentWindow?.__HON_VIET__?document.getElementById('hvBattleFrame').contentWindow:window)`;
try{
  await page.send('Emulation.setUserAgentOverride',{userAgent:IPHONE_UA,platform:'iPhone'});
  await page.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.send('Fetch.enable',{patterns:[{urlPattern:'*.html*',requestStage:'Response'}]});
  const fetchPump=setInterval(async()=>{
    const list=page.events;for(let i=0;i<list.length;i++){const e=list[i];if(e.method!=='Fetch.requestPaused')continue;list.splice(i--,1);
      try{
        const body=await page.send('Fetch.getResponseBody',{requestId:e.params.requestId});
        let html=body.base64Encoded?Buffer.from(body.body,'base64').toString('utf8'):body.body;
        const name=new URL(e.params.request.url).pathname;
        for(const [from,to] of PROBES)if(html.includes(from)){html=html.split(from).join(to);(report.probes[name]??=[]).push(from.slice(0,40));}
        await page.send('Fetch.fulfillRequest',{requestId:e.params.requestId,responseCode:e.params.responseStatusCode||200,responseHeaders:(e.params.responseHeaders||[]).filter(h=>!/^content-length$/i.test(h.name)),body:Buffer.from(html).toString('base64')});
      }catch(error){report.errors.push('fetch:'+error.message);page.send('Fetch.continueRequest',{requestId:e.params.requestId}).catch(()=>{});}
    }
  },5);
  await page.send('Page.navigate',{url:browser.origin+'/'});
  await page.wait('!!document.querySelector("#hvLoginContinue")',60000);
  await click('#hvLoginContinue');
  await page.wait('document.querySelector("#hvLoginRoot")?.hidden === true',30000);
  await page.wait('!window.HV_BOOT||(window.HV_BOOT_DONE===true&&!document.getElementById("hvBoot"))',240000);
  await enterCampaignScene(page);
  await click('#hvCampaignScene [data-hv-afk-challenge]');
  await page.wait(`${W}?.__HON_VIET__?.getState().mode === "battle"`,90000);
  await page.send('Fetch.disable');clearInterval(fetchPump);
  report.lowMemory=await page.evaluate(`${W}.eval('typeof __HV_BATTLE_LOW_MEMORY!=="undefined"&&__HV_BATTLE_LOW_MEMORY')`);
  report.reducedMotion=await page.evaluate(`${W}.matchMedia('(prefers-reduced-motion: reduce)').matches`);
  if(throttle>1)await page.send('Emulation.setCPUThrottlingRate',{rate:throttle});
  await page.send('Page.startScreencast',{format:'jpeg',quality:72,maxWidth:540,maxHeight:1170,everyNthFrame:1});
  recording=true;
  const began=Date.now();
  while(Date.now()-began<seconds*1000){
    const mode=await page.evaluate(`${W}?.__HON_VIET__?.getState().mode||null`).catch(()=>null);
    if(mode!=='battle')break;
    await sleep(500);
  }
  recording=false;await page.send('Page.stopScreencast');await sleep(300);
  if(throttle>1)await page.send('Emulation.setCPUThrottlingRate',{rate:1});
  report.battleMode=await page.evaluate(`${W}?.__HON_VIET__?.getState().mode||null`).catch(()=>null);
  const probe=await page.evaluate(`({frames:${W}.__hvFrames||[],crit:${W}.__hvCritProbe||[],all:${W}.__hvAllDamage||[]})`);
  // every damage number drawn: how many read in 1000-9999, and whether any starts with 0
  const values=probe.all.map(([,text,crit])=>{const m=/[−-]\s*(\d+)/.exec(text);return m&&{digits:m[1],crit};}).filter(Boolean);
  report.damageDigits={numbers:values.length,
    under1000:values.filter(v=>v.digits.length<4).length,fourDigits:values.filter(v=>v.digits.length===4).length,over9999:values.filter(v=>v.digits.length>4).length,
    leadingZero:values.filter(v=>v.digits.length>1&&v.digits[0]==='0').length,
    critUnder1000:values.filter(v=>v.crit&&v.digits.length<4).length,
    smallest:values.map(v=>+v.digits).sort((a,b)=>a-b).slice(0,8),largest:values.map(v=>+v.digits).sort((a,b)=>b-a).slice(0,5)};
  report.units=await page.evaluate(`(()=>{try{const s=${W}.__HON_VIET__?.getState?.();const list=s?.units||s?.heroes||[];return list.map(u=>({team:u.team,name:u.name,maxHp:u.maxHp,atk:u.atk,def:u.def,statScale:u.statScale}));}catch(e){return String(e);}})()`).catch(e=>String(e));
  report.recordedSeconds=frames.length?frames.at(-1).t-frames[0].t:0;
  report.screencastFrames=frames.length;
  // battle paint rate while recording
  const t0=frames[0]?.t*1000||0,paints=probe.frames.filter(t=>t>=t0);
  const gaps=paints.slice(1).map((t,i)=>t-paints[i]).sort((a,b)=>a-b),q=p=>gaps.length?+gaps[Math.min(gaps.length-1,Math.floor(p*gaps.length))].toFixed(1):null;
  report.paint={frames:paints.length,fps:paints.length>1?+((paints.length-1)/((paints.at(-1)-paints[0])/1000)).toFixed(1):0,gapMsMedian:q(.5),gapMsP90:q(.9),gapMsMax:q(1)};
  // per crit number: frames drawn while it was still popping (first 0.16 s of its
  // own animation), and the frames between two lines of the same burst
  const rows=new Map();
  for(const [t,id,text,age,anim,held] of probe.crit){if(held)continue;const a=anim>=0?anim:age;const r=rows.get(id)||{id,text,first:t,ages:[]};r.ages.push(+a.toFixed(3));rows.set(id,r);}
  const list=[...rows.values()].filter(r=>r.first>=t0).sort((a,b)=>a.first-b.first);
  for(const r of list){r.popFrames=r.ages.filter(a=>a<.16).length;r.firstAge=r.ages[0];}
  const bursts=[];for(const r of list){const b=bursts.at(-1);if(b&&r.first-b.rows.at(-1).first<400)b.rows.push(r);else bursts.push({rows:[r]});}
  report.crit={numbers:list.length,bursts:bursts.length,
    popFramesMedian:list.length?list.map(r=>r.popFrames).sort((a,b)=>a-b)[Math.floor(list.length/2)]:null,
    numbersWithNoPopFrame:list.filter(r=>r.popFrames===0).length,
    firstDrawnAgeMedian:list.length?list.map(r=>r.firstAge).sort((a,b)=>a-b)[Math.floor(list.length/2)]:null,
    burstLinesOnSameFrame:bursts.filter(b=>b.rows.length>1).map(b=>b.rows.length-new Set(b.rows.map(r=>r.first.toFixed(0))).size).reduce((s,n)=>s+n,0),
    multiLineBursts:bursts.filter(b=>b.rows.length>1).length,
    samples:bursts.slice(0,12).map(b=>({at:+((b.rows[0].first-t0)/1000).toFixed(2),lines:b.rows.map(r=>({text:r.text,popFrames:r.popFrames,firstAge:r.firstAge,afterMs:+(r.first-b.rows[0].first).toFixed(0)}))}))};
  report.critTimes=bursts.map(b=>+((b.rows[0].first-t0)/1000).toFixed(2));
  // Frames around each crit burst go to the job log (HV_CRIT_FRAME lines) so the
  // video can be rebuilt with their real timing where artifacts can't be fetched.
  if(process.env.HV_EMIT_FRAMES==='1'&&frames.length){
    const t0s=frames[0].t,keep=new Set();
    for(const at of report.critTimes)frames.forEach((f,i)=>{const dt=f.t-t0s-at;if(dt>=-.6&&dt<=2.4)keep.add(i);});
    report.emittedFrames=keep.size;
    for(const i of [...keep].sort((a,b)=>a-b))console.log('HV_CRIT_FRAME:'+label+':'+i+':'+(frames[i].t-t0s).toFixed(4)+':'+readFileSync(frames[i].file).toString('base64'));
  }
  // mp4 at real time: each frame shown until the next one arrived
  let ffmpeg=false;try{execFileSync('ffmpeg',['-version'],{stdio:'ignore'});ffmpeg=true;}catch{}
  if(ffmpeg&&frames.length>1){
    const lines=[];for(let i=0;i<frames.length;i++){lines.push(`file '${frames[i].file}'`);lines.push('duration '+Math.max(.001,(frames[i+1]?.t??frames[i].t+1/30)-frames[i].t).toFixed(4));}
    lines.push(`file '${frames.at(-1).file}'`);writeFileSync(join(out,'frames.txt'),lines.join('\n'));
    execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(out,'frames.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','22',join(out,'recording.mp4')]);
    writeFileSync(join(out,'frame-times.json'),JSON.stringify(frames.map(f=>+(f.t-frames[0].t).toFixed(4))));
  }
  report.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,10);
}catch(error){
  report.errors.push(String(error.stack||error));
  try{await page.screenshot(join(out,'failure.png'));}catch{}
}finally{
  clearInterval(pump);
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({label,damageDigits:report.damageDigits,units:report.units,paint:report.paint,crit:report.crit&&{...report.crit,samples:undefined},probes:report.probes,lowMemory:report.lowMemory,reducedMotion:report.reducedMotion,errors:report.errors},null,2));
  await page.close().catch(()=>{});await browser.close();
}
