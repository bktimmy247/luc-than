// Screen recording for "đòn đánh thường có lực" (owner 19/12/2026 "e chuyển qua rà soát làm atk có lực hơn"): the
// real battle page (headless Chrome, production build; the opt-in qaPhase01 hook only picks who acts). Each hero
// throws two basic attacks into the enemy line. Run once on main (truoc) and once on the branch (sau) with the same
// script. Copy of qa-dash-recording.mjs with its own plan and output folder.
// Usage: node scripts/qa-atk-recording.mjs <label>
// Output: evidence/atk/<label>/<clip>.mp4 and, with HV_EMIT_FRAMES=1, HV_REC lines in the job log.
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, writeSync, rmSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/atk',label);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Headless Chrome on the production build; battle page driven by its qaPhase01 hook; not a phone',clips:{},errors:[]};
const unit=(id,sourceId,team,slot,extra={})=>({id,sourceId,name:sourceId,team,slot,hp:extra.hp||900000,atk:220,def:80,speed:extra.speed||120,
  accuracy:extra.accuracy??10000,evasion:extra.evasion??0,crit:0,energy:100,level:30,stars:6,rarity:5});
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','thach_thai_mau'];
// hero id -> actions to force, in order
// hero:actions[:flags]  flags: shield (every foe starts with a big shield), dodge (the actor's accuracy is low, foes evade)
const PLAN=(process.env.HV_ATK_PLAN||'mo_bia_kiem_khach:basic+basic,bach_ho_sat_than:basic+basic,kinh_ho_yeu:basic+basic,khaos:basic+basic,thiet_thi_ma_quan:basic+basic+basic:shield,xich_nhat_dao_dong:ultimate,chu_tuoc_hoa_than:ultimate,lang_van:ultimate,hoa_tinh_lan:basic+basic+basic:dodge')
  .split(',').filter(Boolean).map(s=>{const [h,a,f]=s.split(':');return {hero:h,actions:(a||'basic').split('+'),flags:(f||'').split('+').filter(Boolean)};});

// main has no qaSetShield yet: add the same QA-only hook to the build under test so both sides can show shielded hits.
{const f=resolve('dist/battle.html');try{let h=readFileSync(f,'utf8');if(!h.includes('qaSetShield')){h=h.replace('qaForceAuthoredAction: async(id,action=',
 "qaSetShield:(ids,amount)=>{if(!new URLSearchParams(location.search).has('qaPhase01'))return false;for(const id of [].concat(ids)){const u=getUnit(id);if(u&&u.hp>0)u.shield=Math.max(0,Number(amount)||0);}return true;},\n    qaForceAuthoredAction: async(id,action=");writeFileSync(f,h);report.qaShieldHookInjected=true;}}catch(e){report.errors.push('shield hook: '+e.message);}}
const browser=await startBrowser();
async function record(page,clip,run,{maxWidth,maxHeight}){
  const dir=join(out,clip,'frames');mkdirSync(dir,{recursive:true});
  const frames=[];let on=true;
  const pump=setInterval(()=>{
    const list=page.events;for(let i=0;i<list.length;i++){const e=list[i];if(e.method!=='Page.screencastFrame')continue;list.splice(i--,1);
      if(on){const file=join(dir,String(frames.length).padStart(5,'0')+'.jpg');writeFileSync(file,Buffer.from(e.params.data,'base64'));frames.push({file,t:e.params.metadata.timestamp});}
      page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});}
    if(list.length>4000)list.splice(0,list.length-500);
  },8);
  await page.send('Page.startScreencast',{format:'jpeg',quality:72,maxWidth,maxHeight,everyNthFrame:1});
  let info={};
  try{info=await run()||{};}finally{on=false;await page.send('Page.stopScreencast').catch(()=>{});await sleep(200);clearInterval(pump);}
  const row={...(report.clips[clip]||{}),...info,frames:frames.length,seconds:frames.length?+(frames.at(-1).t-frames[0].t).toFixed(2):0};
  if(frames.length>1){
    const lines=[];for(let i=0;i<frames.length;i++){lines.push(`file '${frames[i].file}'`);lines.push('duration '+Math.max(.001,(frames[i+1]?.t??frames[i].t+1/30)-frames[i].t).toFixed(4));}
    lines.push(`file '${frames.at(-1).file}'`);writeFileSync(join(out,clip,'frames.txt'),lines.join('\n'));
    try{execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(out,clip,'frames.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','20',join(out,clip+'.mp4')]);}catch(e){row.ffmpeg=String(e.message||e);}
    // Frame lines go to a file the workflow prints in its own step: writing ~15 MB straight to the job's stdout
    // pipe failed with EAGAIN and lost every clip after the first two.
    if(process.env.HV_EMIT_FRAMES==='1')for(let i=0;i<frames.length;i++)appendFileSync(join(out,'hv_rec.txt'),'HV_REC:'+label+':'+clip+':'+i+':'+(frames[i].t-frames[0].t).toFixed(4)+':'+readFileSync(frames[i].file).toString('base64')+'\n');
  }
  report.clips[clip]=row;
  console.log('CLIP',clip,JSON.stringify(row));
}

for(const {hero,actions,flags} of PLAN){
  const clip='atk-'+hero+(flags.length?'-'+flags.join('-'):'');
  const page=await browser.page(960,540,1); // dpr 1: dpr 2 gave only ~14 fps on the runner, too few for a 240 ms dash
  try{
    const session='atk-'+hero+'-'+label;
    const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
      objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
      heroes:[unit('qa-actor',hero,'player',1,{speed:400,...(flags.includes('dodge')?{accuracy:55}:{})}),unit('qa-ally-0','luc_anh','player',0),unit('qa-ally-2','dinh_loi','player',2),
        ...FOES.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10,...(flags.includes('dodge')?{evasion:45}:{})}))]};
    await page.send('Page.navigate',{url:browser.origin+'/__atk_blank'});await sleep(400);
    await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
    await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
    await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===9',60000);
    await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle'){const b=document.getElementById('startBattle');if(b&&b.offsetParent)b.click();else a.start();}})()`);
    await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
    await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
    await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=6',20000).catch(()=>{});
    await sleep(3500);
    // warm the action pages once off camera, so the recorded dash never waits on a decode
    for(const a of new Set(actions.filter(x=>x==="basic"))){await page.evaluate(`__HON_VIET__.qaForceAuthoredAction('qa-actor',${JSON.stringify(a)}).then(()=>true,e=>String(e))`,true).catch(()=>{});await sleep(900);}
    if(flags.includes('shield'))report.clips[clip]={shieldSet:await page.evaluate(`__HON_VIET__.qaSetShield?.(${JSON.stringify(FOES.map((_,i)=>'qa-foe-'+i))},400000)??'no hook'`).catch(e=>String(e))};
    await record(page,clip,async()=>{
      await sleep(500);
      const steps=[];
      for(const a of actions){
        const ok=await page.evaluate(`__HON_VIET__.qaForceAuthoredAction('qa-actor',${JSON.stringify(a)}).then(()=>true,e=>String(e))`,true).catch(e=>String(e));
        steps.push({action:a,ok});await sleep(a==='ultimate'?1200:900);
      }
      return {steps,basicFeel:await page.evaluate('JSON.stringify(window.__HV_BASIC_FEEL_LOG||null)').catch(()=>null)};
    },{maxWidth:960,maxHeight:540});
  }catch(error){report.errors.push(hero+': '+String(error.stack||error));}
  finally{report.clips[clip]??={};report.clips[clip].exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);await page.close().catch(()=>{});}
}
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
writeSync(1,'HV_REPORT '+JSON.stringify(report)+'\n');
await browser.close().catch(()=>{});
process.exit(0);
