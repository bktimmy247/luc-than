// Screen recording for the hero shields of 22/12/2026 (owner, with two frames from another turn-based game: "khiên của họ
// làm rất hay và đúng kiểu e hãy học họ để tuỳ biến cho khiên các tướng của mình! trừ khiên Thổ A và Đình Lôi a đã ưng và
// duyệt"). The real battle page (headless Chrome, production build; the opt-in qaPhase01 hook only picks who acts).
// Run once on main (truoc) and once on the branch (sau). One fresh battle per shield hero:
//   the hero casts its ultimate (who it shields is the game's own rule), the field idles so the shields are seen at rest,
//   then the enemies swing one after another, so the shields shudder, crack and break.
// Desktop 960x540 for every hero; two heroes again on a phone-sized page (390x844) to check nothing runs off the frame.
// Usage: node scripts/qa-hero-shields-recording.mjs <label>   Output: evidence/hero-shields/<label>/<clip>.mp4, report.json
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, writeSync, rmSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/hero-shields',label);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Headless Chrome on the production build; battle page driven by its qaPhase01 hook; not a phone',clips:{},probes:{},errors:[]};
const unit=(id,sourceId,team,slot,extra={})=>({id,sourceId,name:sourceId,team,slot,hp:extra.hp||2400,atk:extra.atk||220,def:80,speed:extra.speed||120,
  accuracy:10000,evasion:0,crit:0,energy:extra.energy??100,level:30,stars:6,rarity:5});
// enemies at 0 energy so no enemy ultimate cuts in; they only swing when the script says so
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','kinh_ho_yeu'];

const browser=await startBrowser();
async function openBattle(scene,actor,W,H){
  const page=await browser.page(W,H,1);
  const session='hs-'+scene+'-'+label;
  const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
    objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
    // a full six on our side, front row (0-2) and back row (3-5), so overlapping shields and their paint order show
    heroes:[unit('qa-actor',actor,'player',1,{speed:400}),unit('qa-ally-0','luc_anh','player',0),unit('qa-ally-2','hong_thuong','player',2),
      unit('qa-ally-3','linh_dong','player',3),unit('qa-ally-4','bach_dien','player',4),unit('qa-ally-5','ky_van','player',5),
      ...FOES.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10,hp:900000,atk:260,energy:0}))]};
  await page.send('Page.navigate',{url:browser.origin+'/__hs_blank'});await sleep(400);
  await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
  await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle'){const b=document.getElementById('startBattle');if(b&&b.offsetParent)b.click();else a.start();}})()`);
  await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
  await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=6',20000).catch(()=>{});
  await sleep(2500);
  return page;
}
const act=(page,id,a)=>page.evaluate(`__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(id)},${JSON.stringify(a)}).then(()=>true,e=>String(e))`,true).catch(e=>String(e));
// what protects whom (engine) and what is painted (new runtime probe, or the old shield objects on main)
const shields=page=>page.evaluate(`JSON.stringify({units:__HON_VIET__.getUnits().filter(u=>u.team==='player').map(u=>({id:u.id,shield:Math.round(u.shield||0),
  layers:(u.statuses||[]).filter(s=>s.shieldRemaining>0||s.type==='guard').map(s=>[s.type,s.sourceHeroId,Math.round(s.shieldRemaining||0)])})),
  painted:window.__HV_HERO_SHIELDS||window.__HV_TANK_SHIELDS||[],paints:window.__HV_HERO_SHIELD_PAINTS||window.__HV_TANK_ARMOR_PAINTS||0,
  error:window.__HV_HERO_SHIELD_ERROR||null})`).then(JSON.parse).catch(e=>({error:String(e)}));
// optional (HV_SHIELD_PROFILE=1): where the page's main thread spends its time, and how many frames it paints
async function profile(page,ms){
  try{
    await page.evaluate('window.__hsRaf=0;(function f(){window.__hsRaf++;requestAnimationFrame(f);})();true');
    await page.send('Profiler.enable');await page.send('Profiler.setSamplingInterval',{interval:250});await page.send('Profiler.start');
    const r0=await page.evaluate('window.__hsRaf');await sleep(ms);const r1=await page.evaluate('window.__hsRaf');
    const {profile:p}=await page.send('Profiler.stop');const total={};let all=0;
    for(const n of p.nodes){const c=n.callFrame;const k=(c.functionName||'(anon)')+'@'+String(c.url||'').split('/').pop().split('?')[0]+':'+c.lineNumber;total[k]=(total[k]||0)+(n.hitCount||0);all+=n.hitCount||0;}
    return {fps:+((r1-r0)/(ms/1000)).toFixed(1),samples:all,top:Object.entries(total).sort((a,b)=>b[1]-a[1]).slice(0,25)};
  }catch(e){return {error:String(e)};}
}
async function record(page,clip,W,H,run){
  const dir=join(out,clip,'frames');mkdirSync(dir,{recursive:true});
  const frames=[];let on=true;
  const pump=setInterval(()=>{
    const list=page.events;for(let i=0;i<list.length;i++){const e=list[i];if(e.method!=='Page.screencastFrame')continue;list.splice(i--,1);
      if(on){const file=join(dir,String(frames.length).padStart(5,'0')+'.jpg');writeFileSync(file,Buffer.from(e.params.data,'base64'));frames.push({file,t:e.params.metadata.timestamp});}
      page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});}
    if(list.length>4000)list.splice(0,list.length-500);
  },8);
  await page.send('Page.startScreencast',{format:'jpeg',quality:80,maxWidth:W,maxHeight:H,everyNthFrame:1});
  let info={};
  try{info=await run()||{};}finally{on=false;await page.send('Page.stopScreencast').catch(()=>{});await sleep(200);clearInterval(pump);}
  const row={...info,frames:frames.length,seconds:frames.length?+(frames.at(-1).t-frames[0].t).toFixed(2):0};
  if(frames.length>1){
    const lines=[];for(let i=0;i<frames.length;i++){lines.push(`file '${frames[i].file}'`);lines.push('duration '+Math.max(.001,(frames[i+1]?.t??frames[i].t+1/30)-frames[i].t).toFixed(4));}
    lines.push(`file '${frames.at(-1).file}'`);writeFileSync(join(out,clip,'frames.txt'),lines.join('\n'));
    try{execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(out,clip,'frames.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','20',join(out,clip+'.mp4')]);}catch(e){row.ffmpeg=String(e.message||e);}
    // the job log has a size limit: print the first 13 s of each clip (cast, rest, every hit and the break)
    if(process.env.HV_EMIT_FRAMES==='1')for(let i=0;i<frames.length&&frames[i].t-frames[0].t<=13;i++)appendFileSync(join(out,'hv_rec.txt'),'HV_REC:'+label+':'+clip+':'+i+':'+(frames[i].t-frames[0].t).toFixed(4)+':'+readFileSync(frames[i].file).toString('base64')+'\n');
  }
  report.clips[clip]=row;
  console.log('CLIP',clip,JSON.stringify(row).slice(0,600));
}
async function scene(name,actor,W,H){
  let page;
  try{
    page=await openBattle(name,actor,W,H);
    await record(page,name,W,H,async()=>{
      await sleep(500);
      const calm=process.env.HV_SHIELD_PROFILE==='1'?await profile(page,2500):null;
      const ok=await act(page,'qa-actor','ultimate');await sleep(3800);
      const raised=await shields(page);
      const shielded=process.env.HV_SHIELD_PROFILE==='1'?await profile(page,2500):null;
      // the enemies swing one by one: shudder, crack, break
      const hits=[];for(const id of ['qa-foe-0','qa-foe-1','qa-foe-2','qa-foe-3']){hits.push(await act(page,id,'basic'));await sleep(1700);}
      const after=await shields(page);await sleep(600);
      return {ok,hits,raised,after,calm,shielded};
    });
  }catch(error){report.errors.push(name+': '+String(error.stack||error));}
  finally{if(page){report.clips[name]??={};report.clips[name].exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);await page.close().catch(()=>{});}}
}
const HEROES=[['thiet-thi','thiet_thi_ma_quan'],['da-diep','da_diep'],['be-an','be_an'],['ong-pho','ong_hang_pho'],['huong-hoa','huong_hoa_vo_dau_tang'],
  ['thach-thai-mau','thach_thai_mau'],['thach-dien-phat-tu','thach_dien_phat_tu'],['dao-ngau','dao_ngau_tuong_quan'],['van-tuong','van_tuong_son_nhan']];
const only=(process.env.HV_SHIELD_ONLY||'').split(',').filter(Boolean);
for(const [name,actor] of HEROES)if(!only.length||only.includes(name))await scene(name,actor,Number(process.env.HV_REC_W)||960,Number(process.env.HV_REC_H)||540);
for(const [name,actor] of [['mobile-thach-thai-mau','thach_thai_mau'],['mobile-thiet-thi','thiet_thi_ma_quan']])
  if(!only.length||only.includes(name))await scene(name,actor,390,844);

writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
writeSync(1,'HV_REPORT '+JSON.stringify(report)+'\n');
await browser.close().catch(()=>{});
process.exit(0);
