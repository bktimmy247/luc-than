// Screen recording for Long Kỳ Lệnh Chủ (owner 21/12/2026: "e hãy cho nó vào hệ thuỷ và ghép 2 vfx atk ulti mà e làm vào
// cho tướng nhé"). The real battle page (headless Chrome, production build; the opt-in qaPhase01 hook only picks who acts),
// run once on main (truoc) and once on the branch (sau). Scenes, each a fresh battle with healthy foes:
//  danh-thuong  two basics (banner-spear thrust + cyan ring burst)
//  ulti         one ultimate (14 banner-spears: wheel -> spinning tube -> each spear pierces a foe and flies off-screen)
// Sounds are not captured by a screencast: HonVietSfx.play is wrapped to log each cue so it can be mixed back offline.
// Usage: node scripts/qa-long-ky-recording.mjs <label>
// Output: evidence/long-ky/<label>/<clip>.mp4, report.json and, with HV_EMIT_FRAMES=1, hv_rec.txt.
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, writeSync, rmSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/long-ky',label);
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
async function openBattle(scene,foeHp={}){
  const page=await browser.page(W,Hh,1);
  const session='longky-'+scene+'-'+label;
  const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
    objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
    heroes:[unit('qa-actor','long_ky_lenh_chu','player',1,{speed:400}),unit('qa-ally-0','luc_anh','player',0),unit('qa-ally-2','dinh_loi','player',2),
      ...FOES.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10,hp:foeHp[i]}))]};
  await page.send('Page.navigate',{url:browser.origin+'/__longky_blank'});await sleep(400);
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
  await page.send('Page.startScreencast',{format:'jpeg',quality:72,maxWidth:W,maxHeight:Hh,everyNthFrame:1});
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
async function scene(name,foes,run){
  let page;
  try{page=await openBattle(name,foes);await record(page,name,()=>run(page));}
  catch(error){report.errors.push(name+': '+String(error.stack||error));}
  finally{if(page){report.clips[name]??={};report.clips[name].exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);await page.close().catch(()=>{});}}
}
// A step: run the action, then let the recovery and the floating numbers play out.
async function steps(page,list){
  const done=[];
  for(const a of list){const before=await foeHp(page);const ok=await act(page,a);await sleep(a==='ultimate'?1600:900);done.push({action:a,ok,before,after:await foeHp(page)});}
  return {steps:done};
}

await scene('danh-thuong',{},async page=>{await sleep(500);return steps(page,['basic','basic']);});
await scene('ulti',{},async page=>{await sleep(500);return steps(page,['ultimate']);});
// Owner 22/12/2026 "cái vòng thương thứ nhất đang bị bỏ qua": the same ultimate at the x2 battle speed players use.
await scene('ulti-x2',{},async page=>{
  const speed=await page.evaluate(`(()=>{const b=document.getElementById('embeddedSpeedBadge')||document.querySelector('[aria-label^="Tốc độ trận đấu"]');if(b)b.click();const s=__HON_VIET__.getState();return s&&s.speed;})()`).catch(e=>String(e));
  await sleep(500);return {speed,...await steps(page,['ultimate'])};
});
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
writeSync(1,'HV_REPORT '+JSON.stringify({...report,clips:Object.fromEntries(Object.entries(report.clips).map(([k,v])=>[k,{...v,sfx:(v.sfx||[]).length}]))})+'\n');
await browser.close().catch(()=>{});
process.exit(0);
