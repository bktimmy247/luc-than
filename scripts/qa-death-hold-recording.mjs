// Screen recording for "Tướng chết sau khi đòn diễn xong" (owner 21/12/2026): the real battle page (headless Chrome, production
// build; the opt-in qaPhase01 hook only picks who acts). Run once on main (truoc) and once on the branch (sau) with this script.
// Scenes, each a fresh battle (foe HP sized from a probe of the same action on the same side, so both sides show the kill):
//  nyx-ulti     NYX's three-slash ultimate; slash 1 kills the target (main: it vanishes and slashes 2-3 cut air), then truy kích
//  khiet-dan    Khiết Đan's six-hit AOE ultimate; one foe dies on the first hit, the rest stay up
// Copied from scripts/qa-nyx-recording.mjs; only the actor and the scenes differ.
// Scenes, each a fresh battle:
//  danh-thuong        healthy foes, four basics (each roll may add the extra slash)
//  ulti               healthy foes, one ultimate (the three slashes)
//  truy-kich-ulti     the ultimate's target dies on the burst, the next foe is low, the one after is healthy
//  truy-kich-danh-thuong  the basic's target (back line) dies to the strike, the next back-line foe is healthy
// The two kill scenes size the foes' HP from a probe of the same action on the same side (hp is all we set), so main
// and the branch both show a kill. Sounds are not captured by a screencast: HonVietSfx.play is wrapped to log each cue
// (no audio is played) so the cues can be mixed back onto the video offline.
// Usage: node scripts/qa-nyx-recording.mjs <label>
// Output: evidence/nyx/<label>/<clip>.mp4, report.json (sfx logs) and, with HV_EMIT_FRAMES=1, hv_rec.txt.
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, writeSync, rmSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/death-hold',label);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Headless Chrome on the production build; battle page driven by its qaPhase01 hook; not a phone',clips:{},probes:{},errors:[]};
const W=Number(process.env.HV_REC_W)||1280,Hh=Number(process.env.HV_REC_H)||720;
const unit=(id,sourceId,team,slot,extra={})=>({id,sourceId,name:sourceId,team,slot,hp:extra.hp||900000,atk:220,def:80,speed:extra.speed||120,
  accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6,rarity:5});
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','thach_thai_mau'];
const SFX_LOG=`(()=>{const S=window.HonVietSfx;if(!S||S.__qaLog)return !!S;window.__sfxLog=[];
  S.play=(cue,o={})=>{window.__sfxLog.push({cue,date:Date.now(),now:performance.now(),gain:o.gain??null,accent:o.accent||null,at:o.cuePerformanceMs??null});return Promise.resolve(false);};
  S.prepare=()=>Promise.resolve(true);S.__qaLog=1;return true;})()`;

const browser=await startBrowser();
async function openBattle(scene,foeHp={},actor='nyx'){
  const page=await browser.page(W,Hh,1);
  const session='dh-'+scene+'-'+label;
  const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
    objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
    heroes:[unit('qa-actor',actor,'player',1,{speed:400}),unit('qa-ally-0','luc_anh','player',0),unit('qa-ally-2','dinh_loi','player',2),
      ...FOES.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10,hp:foeHp[i]}))]};
  await page.send('Page.navigate',{url:browser.origin+'/__dh_blank'});await sleep(400);
  await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
  await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===9',60000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle'){const b=document.getElementById('startBattle');if(b&&b.offsetParent)b.click();else a.start();}})()`);
  await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
  await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=6',20000).catch(()=>{});
  await page.evaluate(SFX_LOG);
  await sleep(3500);
  return page;
}
const foeHp=page=>page.evaluate(`__HON_VIET__.getUnits().filter(u=>/^qa-foe-/.test(u.id)).sort((a,b)=>a.id.localeCompare(b.id)).map(u=>Math.round(u.hp))`);
const act=(page,a)=>page.evaluate(`__HON_VIET__.qaForceAuthoredAction('qa-actor',${JSON.stringify(a)}).then(()=>true,e=>String(e))`,true).catch(e=>String(e));
async function record(page,clip,run){
  const dir=join(out,clip,'frames');mkdirSync(dir,{recursive:true});
  const frames=[];let on=true;
  const pump=setInterval(()=>{
    const list=page.events;for(let i=0;i<list.length;i++){const e=list[i];if(e.method!=='Page.screencastFrame')continue;list.splice(i--,1);
      if(on){const file=join(dir,String(frames.length).padStart(5,'0')+'.jpg');writeFileSync(file,Buffer.from(e.params.data,'base64'));frames.push({file,t:e.params.metadata.timestamp});}
      page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});}
    if(list.length>4000)list.splice(0,list.length-500);
  },8);
  await page.evaluate('window.__sfxLog&&(window.__sfxLog.length=0)').catch(()=>{});
  await page.send('Page.startScreencast',{format:'jpeg',quality:80,maxWidth:W,maxHeight:Hh,everyNthFrame:1});
  let info={};
  try{info=await run()||{};}finally{on=false;await page.send('Page.stopScreencast').catch(()=>{});await sleep(200);clearInterval(pump);}
  const sfx=await page.evaluate('JSON.stringify(window.__sfxLog||[])').then(JSON.parse).catch(()=>[]);
  const row={...info,frames:frames.length,t0:frames[0]?.t??null,seconds:frames.length?+(frames.at(-1).t-frames[0].t).toFixed(2):0,sfx};
  if(frames.length>1){
    const lines=[];for(let i=0;i<frames.length;i++){lines.push(`file '${frames[i].file}'`);lines.push('duration '+Math.max(.001,(frames[i+1]?.t??frames[i].t+1/30)-frames[i].t).toFixed(4));}
    lines.push(`file '${frames.at(-1).file}'`);writeFileSync(join(out,clip,'frames.txt'),lines.join('\n'));
    try{execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(out,clip,'frames.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','20',join(out,clip+'.mp4')]);}catch(e){row.ffmpeg=String(e.message||e);}
    if(process.env.HV_EMIT_FRAMES==='1')for(let i=0;i<frames.length;i++)appendFileSync(join(out,'hv_rec.txt'),'HV_REC:'+label+':'+clip+':'+i+':'+(frames[i].t-frames[0].t).toFixed(4)+':'+readFileSync(frames[i].file).toString('base64')+'\n');
  }
  report.clips[clip]=row;
  console.log('CLIP',clip,JSON.stringify({...row,sfx:row.sfx.length}));
}
async function scene(name,foes,run,actor='nyx'){
  let page;
  try{page=await openBattle(name,foes,actor);await record(page,name,()=>run(page));}
  catch(error){report.errors.push(name+': '+String(error.stack||error));}
  finally{if(page){report.clips[name]??={};report.clips[name].exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);await page.close().catch(()=>{});}}
}
// A step: run the action, then let the recovery, the fall and the floating numbers play out.
async function steps(page,list){
  const done=[];
  for(const a of list){const before=await foeHp(page);const ok=await act(page,a);await sleep(2600);
    const trace=await page.evaluate('JSON.stringify(window.__HV_DEATH_HOLD?window.__HV_DEATH_HOLD.trace():null)').then(JSON.parse).catch(e=>String(e));
    console.log('DH_TRACE',JSON.stringify(trace));done.push({action:a,ok,before,after:await foeHp(page),trace});}
  return {steps:done};
}
// Probe (off camera, fresh battle): how much the first ultimate of this actor deals to each foe.
async function probe(actor){
  const page=await openBattle('probe-'+actor,{},actor);
  try{const before=await foeHp(page);await act(page,'ultimate');await sleep(1500);const after=await foeHp(page);
    const lost=before.map((h,i)=>h-after[i]);const slot=lost.indexOf(Math.max(...lost));
    return {slot,lost,scale:before[slot]/900000,before,after};}
  finally{await page.close().catch(()=>{});}
}
try{
  const p=await probe('nyx');report.probes.nyx=p;const k=1/(p.scale||1),hp={};
  // slash 1 carries about a quarter of the ultimate: 8% of the probe dies to it on both sides
  hp[p.slot]=Math.max(30,Math.round(p.lost[p.slot]*0.08*k));
  await scene('nyx-ulti',hp,async page=>{await sleep(500);return steps(page,['ultimate']);},'nyx');
}catch(error){report.errors.push('nyx: '+String(error.stack||error));}
try{
  const p=await probe('khiet_dan');report.probes.khiet_dan=p;const k=1/(p.scale||1),hp={};
  const hitSlots=p.lost.map((v,i)=>v>0?i:-1).filter(i=>i>=0);const weak=hitSlots.includes(1)?1:hitSlots[0];
  // one of six hits: 6% of that foe's total dies to the first hit
  if(weak!=null)hp[weak]=Math.max(30,Math.round(p.lost[weak]*0.06*k));
  await scene('khiet-dan',hp,async page=>{await sleep(500);return steps(page,['ultimate']);},'khiet_dan');
}catch(error){report.errors.push('khiet_dan: '+String(error.stack||error));}

writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
writeSync(1,'HV_REPORT '+JSON.stringify({...report,clips:Object.fromEntries(Object.entries(report.clips).map(([k,v])=>[k,{...v,sfx:(v.sfx||[]).length}]))})+'\n');
await browser.close().catch(()=>{});
process.exit(0);
