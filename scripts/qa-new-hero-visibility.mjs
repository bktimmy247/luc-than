import assert from 'node:assert/strict';
import {startBrowser} from './qa-battle-readiness-browser.mjs';
const browser=await startBrowser(),runs=[];
try {
  for(const [width,height] of [[390,844],[1280,800]]) for(const slug of ['ky-van','tieu-phong']) {
    const page=await browser.page(width,height,1);
    try {
      await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`
        window.__bodyQA={blocked:false,live:0,backup:0};
        const natural=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'naturalWidth');
        Object.defineProperty(HTMLImageElement.prototype,'naturalWidth',{configurable:true,get(){
          return window.__bodyQA.blocked&&this.src.includes('/${slug}/')?0:natural.get.call(this);
        }});
        const draw=CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(image instanceof HTMLImageElement&&image.src.includes('/${slug}/')){
            this.canvas.__heroBody=true;window.__bodyQA.live++;
          }
          if(image instanceof HTMLCanvasElement&&image.__heroBody)window.__bodyQA.backup++;
          return draw.call(this,image,...args);
        };`});
      await page.send('Page.navigate',{url:browser.origin+'/'+slug+'-test.html'});
      await page.wait('window.__SKILL_TEST_QA__?.ready');
      const state="document.getElementById('battleFrame').contentWindow.__bodyQA";
      await page.wait(state+'.live>12');
      const visible=await page.evaluate(`(()=>{const w=document.getElementById('battleFrame').contentWindow,c=w.document.querySelector('canvas'),r=c.getBoundingClientRect();return r.width>0&&r.height>0&&w.getComputedStyle(c).visibility!=='hidden'&&w.getComputedStyle(c).display!=='none';})()`);
      assert.equal(visible,true,'battle canvas must be visible before image-loss evidence');
      await page.evaluate(state+'.blocked=true');
      await page.wait(state+'.backup>12');
      const blocked=await page.evaluate('JSON.parse(JSON.stringify('+state+'))');
      const shot=await page.send('Page.captureScreenshot',{format:'jpeg',quality:65});
      console.log('HERO_VISIBILITY_IMAGE:'+slug+'-'+width+':'+shot.data);
      await page.evaluate(state+'.blocked=false');
      await page.wait(state+'.live>'+ (blocked.live+12));
      await page.click('[data-action="ultimate"]');
      await page.wait('window.__SKILL_TEST_QA__?.lastRun?.phase==="complete"',30000);
      const session=await page.evaluate('window.__SKILL_TEST_QA__.sessionIndex');
      await page.click('#resetBattle');
      await page.wait('window.__SKILL_TEST_QA__?.ready&&window.__SKILL_TEST_QA__.sessionIndex>'+session);
      await page.wait(state+'.live>12');
      await page.click('[data-action="basic"]');
      await page.wait('window.__SKILL_TEST_QA__?.lastRun?.phase==="complete"',30000);
      const exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown');
      const assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&e.params.response.url.includes('/assets/'));
      assert.equal(exceptions.length,0);assert.equal(assetErrors.length,0);
      runs.push({slug,width,height,blocked,ultimate:'complete',resetAndBasic:'complete',exceptions:0,assetErrors:0});
    } finally {await page.close();}
  }
} finally {await browser.close();}
console.log('HERO_VISIBILITY_REPORT:'+JSON.stringify({runs,physicalIOS:'NOT_RUN'}));
