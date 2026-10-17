import assert from 'node:assert/strict';
import {startBrowser} from './qa-battle-readiness-browser.mjs';
const browser=await startBrowser(),reports=[];
async function snap(page,label){const s=await page.send('Page.captureScreenshot',{format:'jpeg',quality:70});console.log('CODEX_IMAGE:'+label+':'+s.data);}
async function tap(page,selector){
 await page.evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'nearest',inline:'nearest'})`);
 await page.wait(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`);
 await page.click(selector);
}
try{
 for(const [label,w,h] of [['mobile',390,844],['reference',620,930],['desktop',1280,800]]){
  const page=await browser.page(w,h),report={label,groups:[]};reports.push(report);
  try{
   await page.send('Page.navigate',{url:browser.origin+'/'});
   await page.wait('!!document.getElementById("hvLoginContinue")',60000);
   await tap(page,'#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',30000);
   // Isolated QA player: exercise locked presentation even when preview unlocks all heroes.
   await page.evaluate("P.heroes[OFFICIAL_ROSTER_12_IDS.at(-1)].owned=false;navTo('heroes')");
   await page.wait('document.querySelector("#hvHeroRosterV4.is-open .v4-card")');
   await snap(page,label+'-owned-before');
   const save=await page.evaluate('JSON.stringify({heroes:P.heroes,gold:P.gold,gems:P.gems,squad:P.squad})');
   await tap(page,'[data-roster-scope="all"]');
   for(const key of ['all','kim','soul','thuy','hoa','moc','mong','phong','tho']){
    await tap(page,`[data-roster-element="${key}"]`);
    await page.wait('[...document.querySelectorAll(".lt-codex img")].every(i=>i.complete&&i.naturalWidth>0)');
    await page.evaluate('new Promise(r=>setTimeout(r,400))');
    const info=await page.evaluate(`(()=>{const r=document.getElementById('hvHeroRosterV4'),g=r.querySelector('.v4-grid');return {key:${JSON.stringify(key)},focus:r.querySelector('[data-codex-focus]')?.dataset.codexFocus,count:r.querySelectorAll('.v4-card').length,overflow:g.scrollWidth>g.clientWidth+1,peerCount:r.querySelectorAll('.lt-codex-peer').length}})()`);
    assert.equal(info.overflow,false);assert.ok(info.peerCount<=4);report.groups.push(info);
    if(['all','kim','soul','moc','thuy','hoa','mong'].includes(key))await snap(page,label+'-'+key);
   }
   await tap(page,'[data-roster-element="kim"]');
   const peer=await page.evaluate('document.querySelector("[data-codex-select]")?.dataset.codexSelect');
   assert.ok(peer);await tap(page,`[data-codex-select="${peer}"]`);
   assert.equal(await page.evaluate('document.querySelector("[data-codex-focus]").dataset.codexFocus'),peer);
   await tap(page,'[data-roster-element="all"]');
   const owned=await page.evaluate('OFFICIAL_ROSTER_12_IDS.find(id=>P.heroes[id]?.owned)');
   await tap(page,`.v4-card[data-hero-id="${owned}"]`);
   assert.equal(await page.evaluate('document.querySelector("[data-codex-focus]").dataset.codexFocus'),owned);
   await tap(page,'.lt-codex-open');await page.wait("ST.screen==='heroDetail'");
   assert.equal(await page.evaluate('ST._heroDetailId'),owned);
   await snap(page,label+'-detail');
   await tap(page,'[data-hd-close]');await page.wait('document.querySelector("#hvHeroRosterV4.lt-codex-active.is-open")');
   assert.equal(await page.evaluate('document.querySelector("[data-codex-focus]").dataset.codexFocus'),owned);
   const locked=await page.evaluate('OFFICIAL_ROSTER_12_IDS.find(id=>!P.heroes[id]?.owned)');
   assert.ok(locked);await tap(page,`.v4-card[data-hero-id="${locked}"]`);assert.equal(await page.evaluate('document.querySelector(".lt-codex-open").disabled'),true);
   assert.equal(await page.evaluate('JSON.stringify({heroes:P.heroes,gold:P.gold,gems:P.gems,squad:P.squad})'),save,'browsing preserves player save');
   await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
   assert.equal(await page.evaluate('getComputedStyle(document.querySelector(".lt-codex-focus img")).animationName'),'none');
   await tap(page,'[data-roster-scope="owned"]');assert.equal(await page.evaluate('!!document.querySelector(".lt-codex")'),false);
   await tap(page,'[data-roster-nav="hub"]');await page.wait("ST.screen==='hub'");
   report.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails);
   assert.deepEqual(report.exceptions,[]);report.ok=true;
  }catch(e){report.error=e.stack;report.layout=await page.evaluate(`[...document.querySelectorAll('.lt-codex,.lt-codex-caption,.lt-codex-open,.v4-grid')].map(e=>({class:e.className,rect:e.getBoundingClientRect().toJSON(),scrollTop:e.scrollTop,display:getComputedStyle(e).display,rows:getComputedStyle(e).gridTemplateRows}))`);await snap(page,label+'-failure');throw e;}finally{await page.close();}
 }
 // This harness serves dist only. The optional backend health probe has no handler;
 // retain it in evidence separately, while every missing game asset remains fatal.
 const expectedApiProbes=browser.requestLog.filter(x=>x.url==='/api/health');
 console.log('CODEX_STATIC_API_PROBES:'+JSON.stringify(expectedApiProbes));
 const missing=browser.requestLog.filter(x=>!['/favicon.ico','/api/health'].includes(x.url));assert.deepEqual(missing,[]);
}finally{console.log('CODEX_REPORT:'+JSON.stringify({revision:process.env.GITHUB_SHA,reports}));await browser.close();}
