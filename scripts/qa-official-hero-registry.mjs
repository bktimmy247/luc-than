import assert from 'node:assert/strict';
import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {OFFICIAL_HERO_IDS} from '../src/domain/hero/official-roster.mjs';
const browser=await startBrowser(),runs=[];
try{for(const [width,height] of [[390,844],[1280,800]]){
  const page=await browser.page(width,height,1);
  try{
    await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`
      window.__registryDetailDraws={};
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(this.canvas.id==='kyVanDetailIdle'||this.canvas.id==='tieuPhongDetailIdle')
          window.__registryDetailDraws[this.canvas.id]=(window.__registryDetailDraws[this.canvas.id]||0)+1;
        return draw.call(this,image,...args);
      };`});
    await page.send('Page.navigate',{url:browser.origin+'/'});
    await page.wait('!!document.getElementById("hvLoginContinue")');
    await page.click('#hvLoginContinue');
    await page.wait('document.getElementById("hvLoginRoot").hidden');
    const registration=await page.evaluate(`(()=>{
      const fresh=defaultPlayer(),saved=JSON.parse(JSON.stringify(fresh));
      saved.gold=12345;saved.gems=456;saved.heroes.ky_van.owned=false;saved.heroes.tieu_phong.owned=false;
      const migrated=migrateSave(saved);
      return {ids:OFFICIAL_HERO_IDS,alias:OFFICIAL_HERO_IDS===OFFICIAL_ROSTER_12_IDS,frozen:Object.isFrozen(OFFICIAL_HERO_IDS),
        fresh:OFFICIAL_HERO_IDS.filter(id=>fresh.heroes[id]?.owned),migrated:OFFICIAL_HERO_IDS.filter(id=>migrated.heroes[id]?.owned),
        current:OFFICIAL_HERO_IDS.filter(id=>P.heroes[id]?.owned),gold:migrated.gold,gems:migrated.gems};
    })()`);
    assert.deepEqual(registration.ids,Array.from(OFFICIAL_HERO_IDS));
    for(const key of ['fresh','migrated','current'])assert.deepEqual(registration[key],registration.ids,key);
    assert.equal(registration.alias,true);assert.equal(registration.frozen,true);
    assert.equal(registration.gold,12345);assert.equal(registration.gems,456);
    const details=[];
    for(const id of ['ky_van','tieu_phong']){
      await page.evaluate("navTo('heroes')");
      await page.wait('!!document.querySelector("#hvHeroRosterV4.is-open [data-hero-id='+id+']")');
      await page.evaluate(`document.querySelector('#hvHeroRosterV4 [data-hero-id="${id}"]').scrollIntoView({block:'center'})`);
      await page.click('#hvHeroRosterV4 [data-hero-id="'+id+'"]');
      await page.wait('!!document.querySelector("#hdBody .hstage[data-hero-id='+id+']")');
      const canvasId=id==='ky_van'?'kyVanDetailIdle':'tieuPhongDetailIdle';
      await page.wait('window.__registryDetailDraws["'+canvasId+'"]>3');
      details.push(id);
      const shot=await page.send('Page.captureScreenshot',{format:'jpeg',quality:65});
      console.log('HERO_REGISTRY_IMAGE:'+id+'-'+width+':'+shot.data);
      await page.click('#hvHeroDetailRoot [data-hd-close]');
    }
    const errors=page.events.filter(e=>e.method==='Runtime.exceptionThrown');
    const assets=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&e.params.response.url.includes('/assets/'));
    assert.equal(errors.length,0);assert.equal(assets.length,0);
    runs.push({width,height,registration,details,exceptions:0,assetErrors:0});
  }finally{await page.close();}
}}finally{await browser.close();}
console.log('HERO_REGISTRY_REPORT:'+JSON.stringify({runs,physicalIOS:'NOT_RUN'}));
