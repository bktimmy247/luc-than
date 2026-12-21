// Measure battle-entry time (Khiêu chiến launch tap -> battle mode + first painted frame) at several DPRs.
// Usage: node scripts/perf-battle-entry.mjs [dprs=1,2,3] [runs=1]
import { startBrowser, waitBootReady, enterCampaignScene } from './qa-battle-readiness-browser.mjs';
const dprs=(process.argv[2]||'1,2,3').split(',').map(Number);
const runs=Number(process.argv[3]||1);
const browser=await startBrowser();
const ready="(()=>{const f=document.getElementById('hvBattleFrame');const api=f?.contentWindow?.__HON_VIET__||window.__HON_VIET__;return !!api&&api.getState().mode==='battle';})()";
const act="(()=>{const f=document.getElementById('hvBattleFrame');const api=f?.contentWindow?.__HON_VIET__||window.__HON_VIET__;return !!api&&api.getState().actionCount>=1;})()";
const out={};
for(const dpr of dprs){
  out[dpr]=[];
  for(let r=0;r<runs;r++){
    const page=await browser.page(390,796,dpr);
    await page.send('Page.addScriptToEvaluateOnNewDocument',{source:"window.__hvCanv=[];setInterval(()=>{if(window.__hvCanv.length<6)window.__hvCanv.push({t:Math.round(performance.timeOrigin+performance.now()),c:[...document.querySelectorAll('canvas')].filter(c=>c.width*c.height>40000).map(c=>(c.id||c.className||'?')+':'+c.width+'x'+c.height+(c.offsetParent?'':'(hidden)')).join(',')});},2000);if(location.pathname.endsWith('battle.html')){const T=()=>Math.round(performance.timeOrigin+performance.now());window.__hvT={start:T()};document.addEventListener('DOMContentLoaded',()=>__hvT.dcl=T());addEventListener('load',()=>__hvT.load=T());let n=0;const f=()=>{n++;if(n===1)__hvT.raf1=T();if(n===10)__hvT.raf10=T();const a=window.__HON_VIET__;if(a&&!__hvT.api)__hvT.api=T();if(a&&a.getState().mode==='battle'&&!__hvT.battle)__hvT.battle=T();requestAnimationFrame(f)};requestAnimationFrame(f);setInterval(()=>{const a=window.__HON_VIET__;if(a&&a.getState().mode==='battle'&&!__hvT.battleTimer)__hvT.battleTimer=T();},50);}"});    await page.send('Page.navigate',{url:browser.origin+'/'});
    await page.wait('!!document.getElementById("hvLoginContinue")',30000);
    if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',15000);}
    await waitBootReady(page);
    await page.wait('!!document.querySelector("#hubScreen [data-art-go=campaign]")',10000);
    await enterCampaignScene(page);
    if(process.env.PROF==String(dpr)){await page.send('Profiler.enable');await page.send('Profiler.setSamplingInterval',{interval:1000});await page.send('Profiler.start');}
    let traceDone=null;if(process.env.TRACE==String(dpr)){const chunks=[];traceDone=new Promise(r=>{page.__tr={chunks,r};});await page.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,toplevel,cc,gpu,viz,blink,v8',transferMode:'ReportEvents'});setTimeout(async()=>{await page.send('Tracing.end');},Number(process.env.TRACE_MS||20000));}
    const t0=Date.now();globalThis.__t0=t0;
    if(process.env.CANV){setTimeout(async()=>{try{console.log('  canvases@3s',await page.evaluate("JSON.stringify([...document.querySelectorAll('canvas')].filter(c=>c.width*c.height>40000).map(c=>({id:c.id||c.className,w:c.width,h:c.height,vis:!!c.offsetParent})))"));}catch(e){console.log(e.message)}},3000);}
    await page.click('#hvCampaignScene [data-hv-afk-challenge]');
    if(await page.evaluate('!!document.querySelector(".cs-prepare")&&!document.querySelector(".cs-prepare").hidden'))await page.click('[data-scene-action="launch"]');
    await page.wait(ready,400000);const tReady=Date.now()-t0;
    await page.wait(act,180000);const tAct=Date.now()-t0;
    if(process.env.TRACE==String(dpr)){for(let i=0;i<100&&!page.events.some(e=>e.method==='Tracing.tracingComplete');i++)await new Promise(r=>setTimeout(r,200));const evs=page.events.filter(e=>e.method==='Tracing.dataCollected').flatMap(e=>e.params.value);(await import('node:fs')).writeFileSync('artifacts/trace-'+dpr+'.json',JSON.stringify({traceEvents:evs}));console.log('trace events',evs.length);}
    if(process.env.PROF==String(dpr)){const {profile}=await page.send('Profiler.stop');(await import('node:fs')).writeFileSync('artifacts/entry-'+dpr+'.cpuprofile',JSON.stringify(profile));}
    const fps=await page.evaluate("new Promise(res=>{let n=0;const s=performance.now();const f=()=>{n++;if(performance.now()-s<2000)requestAnimationFrame(f);else res(n/((performance.now()-s)/1000));};requestAnimationFrame(f);})",true).catch(()=>null);
    {const ev=page.events.filter(e=>e.method==='Network.responseReceived'||e.method==='Network.loadingFinished'||e.method==='Network.requestWillBeSent');const req=new Map();for(const e of ev){const id=e.params.requestId;const r=req.get(id)||{};if(e.method==='Network.requestWillBeSent'){r.url=e.params.request.url;r.t0=e.params.timestamp;}if(e.method==='Network.loadingFinished'){r.t1=e.params.timestamp;r.bytes=e.params.encodedDataLength;}req.set(id,r);}const list=[...req.values()].filter(r=>r.t0);const base=Math.min(...list.map(r=>r.t0));(await import('node:fs')).writeFileSync('artifacts/net-'+dpr+'.json',JSON.stringify(list.map(r=>({u:r.url.replace(browser.origin,''),s:+(r.t0-base).toFixed(2),e:r.t1?+(r.t1-base).toFixed(2):null,b:r.bytes})).sort((a,b)=>a.s-b.s)));}
    {const tt=await page.evaluate("JSON.stringify(document.getElementById('hvBattleFrame')?.contentWindow?.__hvT||null)");const o=JSON.parse(tt||'null');const cv=JSON.parse(await page.evaluate("JSON.stringify({top:window.__hvCanv,frame:document.getElementById('hvBattleFrame')?.contentWindow?.__hvCanv})"));for(const k of ['top','frame'])for(const x of (cv[k]||[]))console.log('  ',k,x.t-t0,x.c);if(o)console.log('  frame timeline:',Object.entries(o).map(([k,v])=>k+'='+(v-t0)).join(' '));}
    out[dpr].push({ready:tReady,firstAction:tAct,fps:fps&&Math.round(fps)});
    console.log(`dpr${dpr} run${r}: ready=${tReady}ms firstAction=${tAct}ms fps=${fps&&fps.toFixed?.(1)}`);
    await page.close?.();
  }
}
await browser.close?.();
console.log(JSON.stringify(out));
process.exit(0);
