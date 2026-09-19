import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const out=resolve('evidence/victory-choice');
mkdirSync(out,{recursive:true});
const browser=await startBrowser();
const report={cases:[],errors:[]};

async function runCase(action){
  const page=await browser.page(390,844,2);
  const rec={action};
  report.cases.push(rec);
  try{
    await page.send('Page.navigate',{url:browser.origin+'/'});
    await page.wait("typeof P!=='undefined' && typeof ST!=='undefined'",30000);
    const sessionId='qa-victory-'+action+'-'+Date.now().toString(36);
    const expr="(()=>{P.unlockedChapters=Array.from(new Set([0,...(P.unlockedChapters||[])]));P.clearedChapters=(P.clearedChapters||[]).filter(x=>x!==0);P.campaignStages=P.campaignStages||{};P.campaignStages[0]=0;persist();const heroes=[];for(let i=0;i<6;i++)heroes.push({id:'qa-p'+i,sourceId:'qa-p'+i,team:'player',slot:i,name:'Quan Ta '+(i+1),hp:2400,atk:2600,def:300,speed:220-i,energy:100});for(let i=0;i<6;i++)heroes.push({id:'qa-e'+i,sourceId:'qa-e'+i,team:'enemy',slot:i,name:'Dich '+(i+1),hp:40,atk:1,def:0,speed:20-i,energy:0});const c={embedded:true,sessionId:"+JSON.stringify(sessionId)+",battleId:'qa-victory-choice',heroes,timingScale:0.02,referenceSimple:true,qaMode:true,playerTeamName:'Lac Viet',enemyTeamName:'Hac Trieu'};sessionStorage.setItem('hvBattleHostLease',JSON.stringify({sessionId:c.sessionId,battleId:c.battleId,mode:'campaign',chapterIdx:0,campaignBattleIndex:0}));window.name='hvBattleConfig:'+encodeURIComponent(JSON.stringify(c));return c;})()";
    const config=await page.evaluate(expr);
    rec.sessionId=config.sessionId;
    await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&session='+encodeURIComponent(sessionId)});
    await page.wait("!!window.__HON_VIET__",30000);
    const startReady="(()=>{const mode=__HON_VIET__.getState().mode;if(mode==='battle'||mode==='result')return true;const el=document.querySelector('#startBattle');if(!el)return false;const r=el.getBoundingClientRect(),cs=getComputedStyle(el);return r.width>0&&r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'&&cs.opacity!=='0';})()";
    await page.wait(startReady,10000);
    let mode=await page.evaluate("__HON_VIET__.getState().mode");
    if(mode!=='battle'&&mode!=='result') await page.click('#startBattle');
    await page.wait("['battle','result'].includes(__HON_VIET__.getState().mode)",10000);
    mode=await page.evaluate("__HON_VIET__.getState().mode");
    if(mode==='battle'){try{await page.click('#embeddedSpeedBadge');await page.click('#embeddedSpeedBadge');}catch{}}
    await page.wait("__HON_VIET__.getState().mode==='result' && !!document.querySelector('#integratedResultV6 [data-result-action=confirm]') && !!document.querySelector('#integratedResultV6 [data-result-action=next]')",45000);
    rec.labels=await page.evaluate("Array.from(document.querySelectorAll('#integratedResultV6 [data-result-action]'),b=>({action:b.dataset.resultAction,text:b.textContent.trim()}))");
    await page.screenshot(join(out,'victory-'+action+'-before.png'));
    await page.click('#integratedResultV6 [data-result-action="'+action+'"]');
    await page.wait("location.pathname.endsWith('/index.html') || location.pathname==='/'",30000);
    await page.wait("typeof P!=='undefined' && Number(P.campaignStages?.[0]||0)===1",30000);
    if(action==='next') await page.wait("ST.mode==='campaign'",30000);
    else await page.wait("ST.mode!=='campaign'",10000);
    rec.after=await page.evaluate("({stage:Number(P.campaignStages?.[0]||0),mode:ST.mode,screen:document.querySelector('.screen.active')?.id||'',battleActive:Boolean(window.HonVietMetaBridge?.isActive?.())})");
    await page.screenshot(join(out,'victory-'+action+'-after.png'));
    rec.ok=rec.labels.some(x=>x.action==='confirm'&&x.text==='Xác nhận')&&rec.labels.some(x=>x.action==='next'&&x.text==='Ải sau')&&rec.after.stage===1&&(action==='next'?rec.after.mode==='campaign':rec.after.mode!=='campaign');
  }catch(error){
    rec.ok=false;
    rec.error=String(error.stack||error);
    try{await page.screenshot(join(out,'victory-'+action+'-failure.png'));}catch{}
  }finally{
    await page.close();
  }
}

try{
  await runCase('confirm');
  await runCase('next');
  report.ok=report.cases.every(x=>x.ok);
}finally{
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  await browser.close();
}
if(!report.ok)process.exitCode=1;
