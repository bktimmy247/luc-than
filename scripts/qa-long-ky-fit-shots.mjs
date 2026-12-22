// Screenshots for "vòng thương ulti Long Kỳ Lệnh Chủ vừa màn" (owner 22/12/2026: "các vòng thương đang bị to quá nên vượt
// mép trên bản web e co nhỏ các vòng lại đảm bảo nhìn thấy toàn bộ các vòng"). The real battle page (headless Chrome,
// production build; the opt-in qaPhase01 hook only picks who acts), run once on main (truoc) and once on the branch (sau).
// For every viewport x caster slot: one ultimate, screenshots every ~90 ms. The cast's own camera push (feel.push, from
// 470 ms of the clip) marks the clock: the shots at push + 1.45 s (burst wheel at its widest), + 2.2 s (spinning tube) and
// + 2.75 s (first spears) are kept and, with HV_EMIT_FRAMES=1, written as HV_FIT lines for the job log.
// Usage: node scripts/qa-long-ky-fit-shots.mjs <label>     Output: evidence/long-ky-fit/<label>/
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, rmSync, appendFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/long-ky-fit',label);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const VIEWS=(process.env.HV_FIT_VIEWS||'web1920:1920:940:1,web1366:1366:657:1,web1280:1280:720:1,iphone-ngang:844:390:2,iphone-doc:390:844:2')
  .split(',').map(s=>{const [n,w,h,d]=s.split(':');return {n,w:+w,h:+h,d:+d};});
const SLOTS=(process.env.HV_FIT_SLOTS||'0,1,3').split(',').map(Number);
const KEEP=[['vong-no',1450],['ong-xoay',2200],['phong-giao',2750]];
const unit=(id,sourceId,team,slot,extra={})=>({id,sourceId,name:sourceId,team,slot,hp:900000,atk:220,def:80,speed:extra.speed||120,
  accuracy:10000,evasion:0,crit:0,energy:100,level:30,stars:6,rarity:5});
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','thach_thai_mau'];
const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Headless Chrome on the production build; battle page driven by its qaPhase01 hook; not a phone',scenes:{},errors:[]};
const browser=await startBrowser();
for(const v of VIEWS)for(const slot of SLOTS){
  const name=`${v.n}-o${slot+1}`,dir=join(out,name);mkdirSync(dir,{recursive:true});
  let page;
  try{
    page=await browser.page(v.w,v.h,v.d);
    const session='lkfit-'+name+'-'+label,others=[0,1,2,3,4,5].filter(s=>s!==slot);
    const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
      objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
      heroes:[unit('qa-actor','long_ky_lenh_chu','player',slot,{speed:400}),unit('qa-ally-0','luc_anh','player',others[0]),unit('qa-ally-2','dinh_loi','player',others[1]),
        ...FOES.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10}))]};
    await page.send('Page.navigate',{url:browser.origin+'/__lkfit_blank'});await sleep(400);
    await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
    await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
    await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===9',60000);
    await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle'){const b=document.getElementById('startBattle');if(b&&b.offsetParent)b.click();else a.start();}})()`);
    await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
    await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
    await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=6',20000).catch(()=>{});
    // warm the ultimate pages once off camera, then let the field settle
    await page.evaluate(`__HON_VIET__.qaForceAuthoredAction('qa-actor','ultimate').then(()=>true,e=>String(e))`,true).catch(()=>{});
    await sleep(2500);
    const done=page.evaluate(`__HON_VIET__.qaForceAuthoredAction('qa-actor','ultimate').then(()=>true,e=>String(e))`,true).catch(e=>String(e));
    if(process.env.HV_FIT_VIDEO==='1'){
      // x1 video: the page's own screencast frames (compositor timestamps), so motion plays at the real game speed.
      const from=page.events.length,frames=[],clocks=[];
      await page.send('Page.startScreencast',{format:'jpeg',quality:Number(process.env.HV_FIT_Q)||62,maxWidth:Math.min(v.w,Number(process.env.HV_FIT_W)||960),maxHeight:v.h,everyNthFrame:1});
      const done=page.evaluate(`__HON_VIET__.qaForceAuthoredAction('qa-actor','ultimate').then(()=>true,e=>String(e))`,true).catch(e=>String(e));
      let seen=from;const t0=Date.now();
      while(Date.now()-t0<Number(process.env.HV_FIT_MS||7500)){
        for(;seen<page.events.length;seen++){const e=page.events[seen];if(e.method!=='Page.screencastFrame')continue;
          frames.push({ts:e.params.metadata.timestamp,data:e.params.data});page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});}
        const c=await page.evaluate(`(()=>{try{const a=(typeof authoredActions!=='undefined'?authoredActions:[]).find(i=>i.spec&&i.spec.spearTube);return a&&a.clock?{rate:a.clock.rate,duration:a.clock.duration,original:a.clock.original,speed:a.clock.speed}:null;}catch(_){return null}})()`).catch(()=>null);
        if(c)clocks.push(c);
        await sleep(15);
      }
      await page.send('Page.stopScreencast').catch(()=>{});
      const ok=await done;
      const base=frames.length?frames[0].ts:0;
      for(const f of frames)appendFileSync(join(out,'hv_fit.txt'),`HV_VID:${label}:${name}:${Math.round((f.ts-base)*1000)}:${f.data}\n`);
      report.scenes[name]={view:v,slot,ok,frames:frames.length,spanMs:frames.length?Math.round((frames.at(-1).ts-base)*1000):0,clock:clocks[0]||null};
      console.log('SCENE',name,JSON.stringify(report.scenes[name]));
      continue;
    }
    const t0=Date.now(),shots=[];
    while(Date.now()-t0<6500){
      const z=await page.evaluate(`Number(document.querySelector('canvas')?.dataset?.cameraZoom||0)`).catch(()=>0);
      const t=Date.now()-t0,img=await page.send('Page.captureScreenshot',{format:'jpeg',quality:72,clip:{x:0,y:0,width:v.w,height:v.h,scale:Math.min(1,(Number(process.env.HV_FIT_W)||960)/v.w)/v.d*Math.max(1,v.w<600?2:1)}});
      const file=join(dir,String(shots.length).padStart(3,'0')+'.jpg');writeFileSync(file,Buffer.from(img.data,'base64'));shots.push({t,z,file});
      await sleep(60);
    }
    if(process.env.HV_EMIT_FRAMES==='1'&&process.env.HV_FIT_ALL==='1')for(const s of shots)appendFileSync(join(out,'hv_fit.txt'),`HV_FIT:${label}:${name}-f${String(s.t).padStart(5,'0')}:${readFileSync(s.file).toString('base64')}\n`);
    const ok=await done,push=shots.find(s=>s.z>0.001)?.t??null,keep={};
    for(const [k,ms] of KEEP){
      if(push==null)break;
      const want=push+ms,s=shots.reduce((a,b)=>Math.abs(b.t-want)<Math.abs(a.t-want)?b:a);
      const dst=join(out,`${name}-${k}.jpg`);
      writeFileSync(dst,readFileSync(s.file));
      keep[k]={file:dst,t:s.t,offset:s.t-push};
      if(process.env.HV_EMIT_FRAMES==='1')appendFileSync(join(out,'hv_fit.txt'),`HV_FIT:${label}:${name}-${k}:${readFileSync(dst).toString('base64')}\n`);
    }
    report.scenes[name]={view:v,slot,ok,shots:shots.length,pushAt:push,keep:Object.fromEntries(Object.entries(keep).map(([k,x])=>[k,{t:x.t,offset:x.offset}])),
      exceptions:page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5)};
    console.log('SCENE',name,JSON.stringify(report.scenes[name]));
  }catch(error){report.errors.push(name+': '+String(error.stack||error));console.log('ERROR',name,String(error));}
  finally{if(page)await page.close().catch(()=>{});rmSync(dir,{recursive:true,force:true});}
}
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
console.log('HV_FIT_REPORT '+JSON.stringify(report));
await browser.close();
