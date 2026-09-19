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
    await page.wait("typeof P!=='undefined' && typeof ST!=='undefined' && !!document.querySelector('#hvLoginContinue')",30000);
    const loginVisible=await page.evaluate("(()=>{const root=document.querySelector('#hvLoginRoot'),btn=document.querySelector('#hvLoginContinue');if(!btn)return false;const r=btn.getBoundingClientRect();return root?.hidden!==true&&r.width>0&&r.height>0;})()");
    if(loginVisible){
      await page.click('#hvLoginContinue');
      await page.wait("document.querySelector('#hvLoginRoot')?.hidden === true",20000);
    }
    const sessionId='qa-victory-'+action+'-'+Date.now().toString(36);
    const expr="(()=>{P.unlockedChapters=Array.from(new Set([0,...(P.unlockedChapters||[])]));P.clearedChapters=(P.clearedChapters||[]).filter(x=>x!==0);P.campaignStages=P.campaignStages||{};P.campaignStages[0]=0;persist();const heroes=[];const team=[['luc_anh','Lục Ảnh',9000,500],['linh_dong','Linh Đồng',80,180],['bach_dien','Bạch Diện',80,170],['ong_hang_pho','Ông Phở',80,160],['dinh_loi','Đình Lôi',80,150],['thay_mo','Thầy Mo',80,140]];team.forEach(([id,name,atk,speed],slot)=>heroes.push({id,sourceId:id,team:'player',slot,name,hp:2400,atk,def:300,speed,energy:100}));for(let i=0;i<6;i++)heroes.push({id:'qa-e'+i,sourceId:'qa-e'+i,team:'enemy',slot:i,name:'Địch '+(i+1),hp:120,atk:1,def:0,speed:20-i,energy:0});const c={embedded:true,sessionId:"+JSON.stringify(sessionId)+",battleId:'qa-victory-choice',heroes,timingScale:0.02,referenceSimple:true,qaMode:true,playerTeamName:'Lạc Việt',enemyTeamName:'Hắc Triều'};sessionStorage.setItem('hvBattleHostLease',JSON.stringify({sessionId:c.sessionId,battleId:c.battleId,mode:'campaign',chapterIdx:0,campaignBattleIndex:0}));window.name='hvBattleConfig:'+encodeURIComponent(JSON.stringify(c));return c;})()";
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
    await new Promise(resolve=>setTimeout(resolve,2550));
    rec.labels=await page.evaluate("Array.from(document.querySelectorAll('#integratedResultV6 [data-result-action]'),b=>({action:b.dataset.resultAction,text:b.textContent.trim()}))");
    await page.screenshot(join(out,'victory-'+action+'-before.png'));
    await page.click('#integratedResultV6 [data-result-action="'+action+'"]');
    await page.wait("location.pathname.endsWith('/index.html') || location.pathname==='/'",30000);
    await page.wait("typeof P!=='undefined' && Number(P.campaignStages?.[0]||0)===1",30000);
    if(action==='next'){
      await page.wait("ST.mode==='campaign'",30000);
      await page.wait("document.body.innerText.includes('Đang vào trận') || Boolean(window.HonVietMetaBridge?.isActive?.())",30000);
    }else{
      await page.wait("ST.mode!=='campaign' && document.body.innerText.includes('Chinh chiến') && !!document.querySelector('[data-screen=campaign],#campaignScreen,.campaign-screen,#chList')",10000);
    }
    rec.after=await page.evaluate("({stage:Number(P.campaignStages?.[0]||0),mode:ST.mode,screen:document.querySelector('.screen.active')?.id||'',battleActive:Boolean(window.HonVietMetaBridge?.isActive?.()),loginHidden:document.querySelector('#hvLoginRoot')?.hidden===true,loadingNext:document.body.innerText.includes('Đang vào trận'),campaignVisible:document.body.innerText.includes('Chinh chiến')})");
    await page.screenshot(join(out,'victory-'+action+'-after.png'));
    rec.ok=rec.labels.some(x=>x.action==='confirm'&&x.text==='Xác nhận')&&rec.labels.some(x=>x.action==='next'&&x.text==='Ải sau')&&rec.after.stage===1&&(action==='next'?(rec.after.mode==='campaign'&&(rec.after.loadingNext||rec.after.battleActive)):(rec.after.mode!=='campaign'&&rec.after.campaignVisible));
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
