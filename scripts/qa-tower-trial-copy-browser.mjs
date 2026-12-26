// Actual built guest Tower screen, not a mock. The fixture only unlocks Tower
// and gives the local guest the requested squad size; trial selection is a real UI click.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const out=resolve('evidence/tower-trial-copy');
mkdirSync(out,{recursive:true});
const browser=await startBrowser();
const report={revision:process.env.GITHUB_SHA||'local',
  scope:'Real built local guest Tower UI, chapter unlock and squad-size fixtures only; select/deselect/reselect and copy, not battles or physical iPhone.',runs:[]};
const copy='#hvTowerRoot.is-open:not([hidden]) .hv-tower-copy';
const intact='#hvTowerRoot.is-open:not([hidden]) [data-tower-trial="intact"]';
const expected='Thắng với ít nhất 5 tướng sống; nếu đội dưới 5 tướng, tất cả phải sống.';
const expect=(ok,message)=>{if(!ok)throw new Error(message);};
const snap=`(()=>{const p=document.querySelector('${copy}'),b=document.querySelector('${intact}');const r=p.getBoundingClientRect(),s=getComputedStyle(p);const range=document.createRange();range.selectNodeContents(p);const text=range.getBoundingClientRect(),root=p.closest('#hvTowerRoot');const controls=[...root.querySelectorAll('[data-tower-trial],[data-tower-team],[data-tower-climb]')].map(el=>{const a=el.getBoundingClientRect(),hit=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return {key:el.dataset.towerTrial||((el.hasAttribute('data-tower-team'))?'team':'climb'),visible:a.left>=-1&&a.right<=innerWidth+1&&a.top>=-1&&a.bottom<=innerHeight+1&&a.width>0&&a.height>0,hit:!!hit&&el.contains(hit)};});return {controls,lines:range.getClientRects().length,screen:ST.screen,copy:p.textContent.trim(),aria:b.getAttribute('aria-label'),pressed:b.getAttribute('aria-pressed'),selected:P.tower.selectedTrial,squad:normalizeSquad(P.squad,P,true).length,stamina:P.stamina,gold:P.gold,sigils:P.tower.sigils,receipts:Object.keys(P.receipts||{}).filter(id=>id.startsWith('tower.trial:')),copyDisplay:s.display,powerHint:root.querySelector("[data-tower-power-hint]")?.textContent.trim(),rect:{left:r.left,top:r.top,right:r.right,bottom:r.bottom},textRect:{left:text.left,top:text.top,right:text.right,bottom:text.bottom},clipped:p.scrollHeight>p.clientHeight+1||p.scrollWidth>p.clientWidth+1||text.left<r.left-1||text.right>r.right+1||text.top<r.top-1||text.bottom>r.bottom+1,visible:s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1,broken:[...root.querySelectorAll('img')].filter(el=>el.complete&&!el.naturalWidth).map(el=>el.getAttribute('src'))};})()`;
writeFileSync(resolve('dist/qa-tower-copy-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
try{
  for(const [name,width,height,total] of [['mobile-small',390,844,1],['mobile-narrow-full',320,740,6],['desktop-full',1280,800,6]]){
    const run={name,width,height,total,errors:[]};report.runs.push(run);
    const page=await browser.page(width,height,1);
    try{
      await page.send('Page.navigate',{url:browser.origin+'/qa-tower-copy-reset.html'});
      await page.wait('document.documentElement.dataset.reset==="1"');
      await page.send('Page.navigate',{url:browser.origin+'/'});
      await page.wait('typeof navTo==="function" && !!document.getElementById("hvLoginContinue")',60000);
      await page.click('#hvLoginContinue');
      await page.wait('document.getElementById("hvLoginRoot").hidden',45000);
      await waitBootReady(page);
      run.fixture=await page.evaluate(`(()=>{const ids=['be_an',...Object.keys(DATA.heroes).filter(id=>id!=='be_an'&&P.heroes[id])].slice(0,${total});for(const id of ids)P.heroes[id].owned=true;P.squad=normalizeSquad(ids.map((id,i)=>({id,row:i<3?'front':'back'})),P,false);P.clearedChapters=[0];if(typeof persist==='function')persist();renderHub();return {squad:normalizeSquad(P.squad,P,true).map(x=>x.id),locked:featLocked('tower')};})()`);
      expect(!run.fixture.locked&&run.fixture.squad.length===total,'fixture must actually unlock Tower and select squad');
      const landmark='#hubScreen [data-art-go="tower"]';
      await page.wait('!!document.querySelector('+JSON.stringify(landmark)+')');
      await page.evaluate('document.querySelector('+JSON.stringify(landmark)+').scrollIntoView({block:"center"})');
      await page.click(landmark);
      await page.wait('!!document.querySelector('+JSON.stringify(copy)+')',40000);
      await page.evaluate('document.querySelector('+JSON.stringify(copy)+').scrollIntoView({block:"center"})');
      run.before=await page.evaluate(snap);
      expect(run.before.screen==='tower'&&run.before.squad===total&&run.before.selected===null&&run.before.copy.includes('Lực chiến chỉ để tham khảo'),'default hall text incorrect');
      expect(run.before.copyDisplay==='none'&&!run.before.visible&&run.before.powerHint?.includes('đề xuất'),'default approved backdrop or visible power hint changed');
      await page.screenshot(join(out,name+'-before.png'));
      async function tapTrial(pressed){
        await page.evaluate('document.querySelector('+JSON.stringify(intact)+').scrollIntoView({block:"center"})');
        await page.click(intact);
        await page.wait('document.querySelector('+JSON.stringify(intact)+')?.getAttribute("aria-pressed")==="'+pressed+'"',40000);
        await page.evaluate('document.querySelector('+JSON.stringify(copy)+').scrollIntoView({block:"center"})');
        await page.wait('Array.from(document.querySelectorAll("#hvTowerRoot img")).every(i=>i.complete)',30000);
        return page.evaluate(snap);
      }
      run.firstSelection=await tapTrial('true');
      run.deselected=await tapTrial('false');
      run.after=await tapTrial('true');
      expect(run.deselected.selected===null&&run.deselected.copy===run.before.copy&&run.deselected.copyDisplay==='none'&&!run.deselected.visible&&run.deselected.receipts.length===run.before.receipts.length+2,'intentional deselection did not restore default copy');
      for(const [step,state] of [run.firstSelection,run.after].entries()){
        expect(state.selected==='intact'&&state.copy===expected&&state.aria.includes(expected)&&state.squad===total,'actual selected copy must match at select and reselect');
        expect(state.visible&&!state.clipped&&!state.broken.length,'condition clipped/offscreen or broken image');
        expect(state.controls.length===5&&state.controls.every(c=>c.visible&&c.hit),'selection obscured a Tower control');
        if(width<=320)expect(state.lines>=2,'narrow screen must wrap condition text');
        expect(state.receipts.length===run.before.receipts.length+1+step*2,'selection and reselection need distinct durable receipts');
      }
      for(const state of [run.firstSelection,run.deselected,run.after])
        expect(state.gold===run.before.gold&&state.sigils===run.before.sigils&&state.stamina===run.before.stamina,'toggling trial must not change resources');
      const screenshot=join(out,name+'-selected.png');await page.screenshot(screenshot);
      const thumb=await sharp(screenshot).resize({width:440,height:560,fit:'inside'}).jpeg({quality:75}).toBuffer();
      console.log('TOWER_TRIAL_COPY_IMAGE '+name+' '+thumb.toString('base64'));
      run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
      run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
      expect(!run.exceptions.length&&!run.assetErrors.length,'runtime/asset errors');
      run.ok=true;
    }catch(error){run.ok=false;run.errors.push(String(error.stack||error));try{await page.screenshot(join(out,name+'-failure.png'));}catch{}}
    finally{await page.close();}
  }
}finally{
  report.ok=report.runs.length===3&&report.runs.every(run=>run.ok);
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
  console.log('TOWER_TRIAL_COPY_REPORT '+JSON.stringify(report));
  await browser.close();
}
if(!report.ok)process.exitCode=1;
