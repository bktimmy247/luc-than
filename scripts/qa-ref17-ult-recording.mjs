// Screen recording for the 17/12/2026 ulti flourishes (owner: "Làm cả 5"): each changed hero casts its
// real ultimate in the real battle page (headless Chrome, production build, nothing mocked; the opt-in
// qaPhase01 hook only picks who acts), plus the hero detail level-up in the real hub.
// Run once on main (before) and once on this branch (after) with the same script.
// Usage: node scripts/qa-ref17-ult-recording.mjs <label>
// Output: evidence/ref17/<label>/<clip>.mp4 and, with HV_EMIT_FRAMES=1, HV_REC lines in the job log
// (artifacts can't be fetched where the videos are put together).
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/ref17',label);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
// HV_REC_HEROES (comma list) picks the heroes for another branch; the default is the first flourish round
const HEROES=process.env.HV_REC_HEROES?process.env.HV_REC_HEROES.split(',').map(x=>x.trim()).filter(Boolean):['bich_diep_thuyen_phu','thiet_phien_ke_nu','lang_chan','nguyet_diep','lang_tieu','qua_nhan_khong_mat','tinh_mac'];
// the battle's own default enemy line (two swapped for heroes not under test)
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','thach_thai_mau'];
const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Headless Chrome on the production build; battle page driven by its qaPhase01 hook; not a phone',clips:{},errors:[]};

const unit=(id,sourceId,team,slot,extra={})=>({id,sourceId,name:sourceId,team,slot,hp:extra.hp||900000,atk:220,def:80,speed:extra.speed||120,
  accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6,rarity:5});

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
  await page.send('Page.startScreencast',{format:'jpeg',quality:62,maxWidth,maxHeight,everyNthFrame:1});
  let info={};
  try{info=await run()||{};}finally{on=false;await page.send('Page.stopScreencast').catch(()=>{});await sleep(200);clearInterval(pump);}
  const row={...info,frames:frames.length,seconds:frames.length?+(frames.at(-1).t-frames[0].t).toFixed(2):0};
  if(frames.length>1){
    const lines=[];for(let i=0;i<frames.length;i++){lines.push(`file '${frames[i].file}'`);lines.push('duration '+Math.max(.001,(frames[i+1]?.t??frames[i].t+1/30)-frames[i].t).toFixed(4));}
    lines.push(`file '${frames.at(-1).file}'`);writeFileSync(join(out,clip,'frames.txt'),lines.join('\n'));
    try{execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(out,clip,'frames.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','22',join(out,clip+'.mp4')]);}catch(e){row.ffmpeg=String(e.message||e);}
    if(process.env.HV_EMIT_FRAMES==='1')for(let i=0;i<frames.length;i++)console.log('HV_REC:'+label+':'+clip+':'+i+':'+(frames[i].t-frames[0].t).toFixed(4)+':'+readFileSync(frames[i].file).toString('base64'));
  }
  report.clips[clip]=row;
  console.log('CLIP',clip,JSON.stringify(row));
}

// ---- battle: every changed hero casts its ultimate into six enemies
for(const hero of HEROES){
  const page=await browser.page(960,540,1);
  try{
    const session='ref17-'+hero;
    const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
      objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
      heroes:[unit('qa-actor',hero,'player',1,{speed:400}),unit('qa-ally-0',hero==='luc_anh'?'thay_mo':'luc_anh','player',0),unit('qa-ally-2','dinh_loi','player',2),
        ...FOES.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10}))]};
    await page.send('Page.navigate',{url:browser.origin+'/__ref17_blank'});await sleep(400);
    await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
    await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
    await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===9',60000);
    await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle'){const b=document.getElementById('startBattle');if(b&&b.offsetParent)b.click();else a.start();}})()`);
    await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
    await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
    // let every hero's idle art decode before the cast
    await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=6',20000).catch(()=>{});
    await sleep(3500);
    await record(page,'ult-'+hero,async()=>{
      await sleep(400);
      const before=await page.evaluate('(window.__HV_BATTLE_PHASE1_TRACE?.events()||[]).length');
      const ok=await page.evaluate(`__HON_VIET__.qaForceAuthoredAction('qa-actor','ultimate').then(()=>true,e=>String(e))`,true).catch(e=>String(e));
      const evs=await page.evaluate(`(window.__HV_BATTLE_PHASE1_TRACE?.events()||[]).slice(${before}).filter(e=>e.actorId==='qa-actor').map(e=>({type:e.type,targets:e.targetIds||null}))`).catch(()=>[]);
      const events=evs.map(e=>e.type),targets=(evs.find(e=>e.targets)||{}).targets||null;
      const diag=()=>page.evaluate(`(()=>{try{const q=window.__HV_FLOURISH_QA,c=window.__HV_NATIVE_ATLAS_CACHE?.inspect?.();return {lingers:q?q.lingers():'none',cells:q?q.cells().map(c=>{let ink=-1;try{const d=c.cv.getContext('2d').getImageData(0,0,c.w,c.h).data;ink=0;for(let i=3;i<d.length;i+=16)if(d[i]>40)ink++;}catch(e){ink=String(e).slice(0,60);}return c.key+':'+c.w+'x'+c.h+':ink'+ink;}):'none',vfxPages:c?c.entries.filter(e=>/vfx/.test(e.key)).map(e=>e.key.split('/').pop()+(e.loading?':loading':'')):'none',pinned:c?c.pinnedKeys.filter(k=>/vfx/.test(k)).map(k=>k.split('/').pop()):'none'};}catch(e){return String(e)}})()`).catch(e=>String(e));
      const lingerAfterCast=await diag();
      await sleep(1200);const lingerLater=await diag();
      await sleep(1400); // the lingering fire/ice outlives the action
      return {forced:ok,events:[...new Set(events)],targets,lingerAfterCast,lingerLater};
    },{maxWidth:960,maxHeight:540});
  }catch(error){report.errors.push(hero+': '+String(error.stack||error));}
  finally{report.clips['ult-'+hero]??={};report.clips['ult-'+hero].exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);await page.close().catch(()=>{});}
}

// ---- hub: hero detail, press Nâng cấp twice (the real level-up command)
{
  const page=await browser.page(430,932,2);
  try{
    await page.send('Page.navigate',{url:browser.origin+'/'});
    await page.wait('!!document.querySelector("#hvLoginContinue")',60000);
    await page.evaluate('document.querySelector("#hvLoginContinue").click()');
    await page.wait('document.querySelector("#hvLoginRoot")?.hidden === true',30000);
    await waitBootReady(page);
    // the guest's first owned hero; enough silver for two levels so the clip has something to show
    const id=await page.evaluate(`(()=>{const id=Object.keys(P.heroes)[0];P.gold=Math.max(P.gold,500000);refreshResbar?.();renderHeroDetail(id);showScreen('heroDetail');return id;})()`);
    await sleep(2500);
    const press=async()=>{
      const p=await page.evaluate(`(()=>{const el=document.querySelector('.vc-primary-upgrade:not([disabled])')||document.getElementById('lvBtn');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width};})()`);
      if(!p||!p.w)throw new Error('upgrade button unavailable');
      await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
      await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
    };
    await record(page,'upgrade-pillar',async()=>{
      const lv0=await page.evaluate(`heroLevel(${JSON.stringify(id)})`);
      await sleep(500);await press();await sleep(2200);await press();await sleep(2400);
      const lv1=await page.evaluate(`heroLevel(${JSON.stringify(id)})`);
      return {hero:id,levelBefore:lv0,levelAfter:lv1,pillarScript:await page.evaluate('!!window.__hvUpgradePillar')};
    },{maxWidth:430,maxHeight:932});
  }catch(error){report.errors.push('upgrade: '+String(error.stack||error));try{await page.screenshot(join(out,'upgrade-failure.png'));}catch{}}
  finally{await page.close().catch(()=>{});}
}
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,clips:Object.fromEntries(Object.entries(report.clips).map(([k,v])=>[k,{...v}]))},null,2));
await browser.close();
