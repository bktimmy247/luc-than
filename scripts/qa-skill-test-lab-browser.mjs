import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startBrowser } from './qa-battle-readiness-browser.mjs';

const VIEWPORTS = [
  ['desktop', 1280, 800, 1],
  ['mobile', 390, 844, 2]
];

const CASES = [
  { hero:'luc-anh', action:'basic', label:'Lục Ảnh' },
  { hero:'dinh-loi', action:'ultimate', label:'Đình Lôi' },
  { hero:'ong-pho', action:'skill', label:'Ông Phở' }
];

export async function run(){
  const out=resolve('evidence/skill-test-lab');
  mkdirSync(out,{recursive:true});
  const browser=await startBrowser();
  const report={scope:'Manual skill-test lab UI backed by real 6v6 battle runtime and production performAction QA hooks. Chromium only; not physical iPhone.',revision:process.env.GITHUB_SHA||'local',runs:[],ok:false};
  try{
    for(const [name,width,height,dpr] of VIEWPORTS){
      const page=await browser.page(width,height,dpr);
      const row={name,width,height,dpr,shots:[],cases:[],errors:[]};
      report.runs.push(row);
      try{
        await page.send('Page.navigate',{url:browser.origin+'/skill-test.html'});
        await page.wait('document.readyState==="complete"');
        await page.wait('document.getElementById("loading")?.hidden===true',50000);
        await page.wait('document.querySelector("button[data-action=basic]")?.disabled===false',5000);
        row.initialStatus=await page.evaluate('document.getElementById("status")?.textContent||""');
        await page.screenshot(join(out,name+'-initial.png'));
        row.shots.push(name+'-initial.png');

        for(const testCase of CASES){
          await page.click('button[data-hero="'+testCase.hero+'"]');
          await page.click('button[data-action="'+testCase.action+'"]');
          await page.wait('document.getElementById("status")?.textContent?.includes("hoàn tất")',45000);
          const status=await page.evaluate('document.getElementById("status")?.textContent||""');
          const frame=await page.evaluate(`(()=>{const f=document.getElementById('battle');const w=f?.contentWindow;return {status:document.getElementById('status')?.textContent||'',state:w?.__HON_VIET__?.getState?.()||null,units:w?.__HON_VIET__?.getUnits?.()||[],trace:w?.__HV_BATTLE_PHASE1_TRACE?.events?.().slice(-24)||[]};})()`);
          const file=name+'-'+testCase.hero+'-'+testCase.action+'.png';
          await page.screenshot(join(out,file));
          row.shots.push(file);
          row.cases.push({hero:testCase.hero,action:testCase.action,status,frame});
          if(!status.includes(testCase.label)||!status.includes(testCase.action.toUpperCase())||!status.includes('đã về vị trí')){
            throw new Error('Skill lab status mismatch for '+testCase.hero+' '+testCase.action+': '+status);
          }
        }

        row.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown');
        row.httpErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400).map(e=>({url:e.params.response.url,status:e.params.response.status}));
        row.networkFailures=page.events.filter(e=>e.method==='Network.loadingFailed').map(e=>e.params);
        row.ok=row.cases.length===CASES.length&&row.exceptions.length===0&&row.httpErrors.length===0&&row.networkFailures.length===0;
        if(!row.ok)row.errors.push('Skill test lab runtime/network acceptance failed.');
      }catch(error){
        row.ok=false;
        row.errors.push(String(error.stack||error));
        row.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown');
        try{
          await page.screenshot(join(out,name+'-failure.png'));
          row.shots.push(name+'-failure.png');
        }catch{}
      }finally{
        await page.close();
        writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
      }
    }
    report.requests=browser.requestLog;
    report.ok=report.runs.every(r=>r.ok);
    writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify({ok:report.ok,runs:report.runs.map(r=>({name:r.name,ok:r.ok,cases:r.cases.map(c=>({hero:c.hero,action:c.action,status:c.status})),errors:r.errors,exceptions:r.exceptions?.length,httpErrors:r.httpErrors?.length,networkFailures:r.networkFailures?.length}))},null,2));
    if(!report.ok)process.exitCode=1;
  }finally{
    await browser.close();
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run();
