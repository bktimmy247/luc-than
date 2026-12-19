// Screen recording for the HP bar drop (19/12/2026, owner's reference video "thanh máu rút có lực hơn"):
// the real battle page (headless Chrome, production build; the opt-in qaPhase01 hook only picks who acts).
// One hero hits the same enemy line several times, two enemies hit back, then Tiểu Linh heals her team,
// so the clip shows damage trails, low-HP colour and the heal. Run once on main (truoc) and once on the
// branch (sau) with the same script.
// Usage: node scripts/qa-hp-bar-recording.mjs <label>
// Output: evidence/hp-bar/<label>/<clip>.mp4 and, with HV_EMIT_FRAMES=1, HV_REC lines in the job log.
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, writeSync, rmSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/hp-bar',label);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Headless Chrome on the production build; battle page driven by its qaPhase01 hook; not a phone',clips:{},errors:[],steps:[]};
const unit=(id,sourceId,team,slot,extra={})=>({id,sourceId,name:sourceId,team,slot,hp:extra.hp||1400,atk:extra.atk||220,def:80,speed:extra.speed||120,
  accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6,rarity:5});
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','khaos','thach_thai_mau','mo_bia_kiem_khach'];

const browser=await startBrowser();
async function record(page,clip,run,{maxWidth,maxHeight}){ // frames come in at device pixels (dpr 2)
  const dir=join(out,clip,'frames');mkdirSync(dir,{recursive:true});
  const frames=[];let on=true;
  const pump=setInterval(()=>{
    const list=page.events;for(let i=0;i<list.length;i++){const e=list[i];if(e.method!=='Page.screencastFrame')continue;list.splice(i--,1);
      if(on){const file=join(dir,String(frames.length).padStart(5,'0')+'.jpg');writeFileSync(file,Buffer.from(e.params.data,'base64'));frames.push({file,t:e.params.metadata.timestamp});}
      page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});}
    if(list.length>4000)list.splice(0,list.length-500);
  },8);
  await page.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth,maxHeight,everyNthFrame:1});
  let info={};
  try{info=await run()||{};}finally{on=false;await page.send('Page.stopScreencast').catch(()=>{});await sleep(200);clearInterval(pump);}
  const row={...info,frames:frames.length,seconds:frames.length?+(frames.at(-1).t-frames[0].t).toFixed(2):0};
  if(frames.length>1){
    const lines=[];for(let i=0;i<frames.length;i++){lines.push(`file '${frames[i].file}'`);lines.push('duration '+Math.max(.001,(frames[i+1]?.t??frames[i].t+1/30)-frames[i].t).toFixed(4));}
    lines.push(`file '${frames.at(-1).file}'`);writeFileSync(join(out,clip,'frames.txt'),lines.join('\n'));
    try{execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(out,clip,'frames.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','20',join(out,clip+'.mp4')]);}catch(e){row.ffmpeg=String(e.message||e);}
    if(process.env.HV_EMIT_FRAMES==='1'){
      // only the strip where the HP bars sit, at full device pixels, so the bars are readable when zoomed
      let sharp=null;try{sharp=createRequire(join(process.cwd(),'package.json'))('sharp');}catch(e){row.sharpError=String(e.message||e).slice(0,200);}
      row.cropped=!!sharp;try{if(sharp)row.frameWidth=(await sharp(readFileSync(frames[0].file)).metadata()).width;}catch{}
      for(let i=0;i<frames.length;i++){
        let buf=readFileSync(frames[i].file);
        if(sharp&&!VIEW){try{const m=await sharp(buf).metadata(),k=m.width/960;buf=await sharp(buf).extract({left:Math.round(250*k),top:Math.round(80*k),width:Math.round(560*k),height:Math.round(240*k)}).jpeg({quality:74}).toBuffer();}catch(e){row.cropError=String(e.message||e);}}
        writeSync(1,'HV_REC:'+label+':'+clip+':'+i+':'+(frames[i].t-frames[0].t).toFixed(4)+':'+buf.toString('base64')+'\n');
      }
    }
  }
  report.clips[clip]=row;
  console.log('CLIP',clip,JSON.stringify(row));
}

const page=await browser.page(960,540,2);
// screencast frames come at CSS size; ask Chrome to scale the view image so the 4px bar keeps its device pixels
const VIEW={x:250,y:80,width:560,height:240,scale:1.7}; // the strip where both front lines and their HP bars sit
const zoomView=()=>page.send('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:2,mobile:false,viewport:VIEW}).catch(e=>report.errors.push('viewport: '+e.message));
try{
  const session='hpbar-'+label;
  const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
    objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
    heroes:[unit('qa-actor','kinh_ho_yeu','player',1,{speed:400,hp:2200}),unit('qa-ally-0','dinh_loi','player',0,{hp:2200}),unit('qa-healer','tieu_linh','player',2,{hp:2200}),
      ...FOES.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10,atk:i<2?520:220}))]};
  cfg.heroes[0].atk=380;
  await page.send('Page.navigate',{url:browser.origin+'/__hpbar_blank'});await sleep(400);
  await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
  await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===9',60000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle'){const b=document.getElementById('startBattle');if(b&&b.offsetParent)b.click();else a.start();}})()`);
  await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
  await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=6',20000).catch(()=>{});
  await sleep(3500);
  const hpOf=()=>page.evaluate(`__HON_VIET__.getUnits().map(u=>u.id+':'+Math.round(u.hp)+'/'+Math.round(u.maxHp)).join(' ')`).catch(e=>String(e));
  const act=async(id,action,pause)=>{
    const ok=await page.evaluate(`__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(id)},${JSON.stringify(action)}).then(r=>r,e=>String(e))`,true).catch(e=>String(e));
    await sleep(pause);report.steps.push({id,action,ok,hp:await hpOf()});
  };
  await zoomView();await sleep(300);
  await record(page,'thanh-mau',async()=>{
    await sleep(500);
    for(let i=0;i<4;i++)await act('qa-actor','basic',1500);
    await act('qa-foe-0','basic',1500);
    await act('qa-foe-1','basic',1500);
    await act('qa-healer','ultimate',3500);
    return {start:report.steps[0]?.hp,end:await hpOf()};
  },{maxWidth:1920,maxHeight:1080});
}catch(error){report.errors.push(String(error.stack||error));}
finally{report.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);await page.close().catch(()=>{});}
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
writeSync(1,'HV_REPORT '+JSON.stringify(report)+'\n');
await browser.close().catch(()=>{});
process.exit(0);
