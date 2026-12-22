import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startBrowser } from './qa-battle-readiness-browser.mjs';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Result screen v7 (#538, 2026-12-15) hides the v6 wing card (.irv-card) and
// puts the hero on the arena between the baked title and the MVP plaque. The
// v6 wing-crest measurements (accepted 2026-12-15, before v7 landed) no longer
// apply. A hero must now stand clear of both: its drawn pixels start below the
// title and end above the "Xuất sắc nhất phe ta" label over the plaque.
const CLEAR_PX = 2;
const heroClearV7 = l => !!l && l.v7 === true && l.opaqueSamples > 0 &&
  Number.isFinite(l.titleBottom) && Number.isFinite(l.labelTop) &&
  l.opaqueTop >= l.titleBottom - CLEAR_PX && l.opaqueBottom <= l.labelTop + CLEAR_PX &&
  l.opaqueTop >= l.viewportTop && l.opaqueBottom <= l.viewportBottom;

export async function run() {
  const out = resolve('evidence/result-motion');
  mkdirSync(out, { recursive: true });
  const browser = await startBrowser();
  const report = { scope: 'Generated result overlay with real runtime result snapshot and authored motion assets; Chromium only, not physical iPhone.', runs: [], requests: [], ok: false };
  try {
    for (const [name, width, height, dpr] of [['desktop', 1280, 800, 1], ['mobile', 390, 844, 2]]) {
      const page = await browser.page(width, height, dpr);
      const run = { name, width, height, dpr, screenshots: [], errors: [] };
      report.runs.push(run);
      try {
        await page.send('Page.navigate', { url: browser.origin + '/battle.html?linhDongQa=1&bachDienQa=1' });
        await page.wait('!!window.__HON_VIET__ && !!window.__showIntegratedResultV6 && !!window.__HV_RESULT_MOTION_QA');
        // A standalone battle.html starts its own battle 300 ms after boot (setTimeout(beginBattle,300)), and
        // beginBattle hides the result screen. Show the result only after that start, or it can be wiped mid-run.
        await page.wait('window.__HON_VIET__.getState().mode !== "intro"');

        await page.evaluate('__HON_VIET__.qaShowResult(true)');
        await page.wait('__HV_RESULT_MOTION_QA.state().supported === true');
        await page.wait('__HV_RESULT_MOTION_QA.state().phase === "run" && __HV_RESULT_MOTION_QA.state().runFrames >= 3');
        run.victoryRun = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
        await page.screenshot(resolve(out, name + '-victory-run.png'));
        run.screenshots.push(name + '-victory-run.png');

        await page.wait('__HV_RESULT_MOTION_QA.state().phase === "idle" && __HV_RESULT_MOTION_QA.state().idleFrames >= 3 && Number(getComputedStyle(document.querySelector("#integratedResultV6 .irv-hero.idle")).opacity) > 0.9', 10000);
        run.victoryIdle = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
        run.victoryRoot = await page.evaluate(`(()=>{const r=document.getElementById('integratedResultV6');const c=r?.querySelector('.irv-hero.idle');const b=r?.querySelector('[data-result-action="confirm"]');return {classes:r?.className||'',idleOpacity:c?getComputedStyle(c).opacity:null,confirmText:b?.textContent?.trim()||'',confirmRect:b?(()=>{const x=b.getBoundingClientRect();return {w:x.width,h:x.height}})():null};})()`);
        await page.screenshot(resolve(out, name + '-victory-idle.png'));
        run.screenshots.push(name + '-victory-idle.png');

        await page.click('#integratedResultV6 [data-result-action="confirm"]');
        await page.wait('__HON_VIET__.getState().mode === "battle" && !document.getElementById("integratedResultV6").classList.contains("show")', 10000);
        run.victoryConfirm = await page.evaluate('({mode:__HON_VIET__.getState().mode,visible:document.getElementById("integratedResultV6").classList.contains("show")})');
        await page.screenshot(resolve(out, name + '-after-victory-confirm.png'));
        run.screenshots.push(name + '-after-victory-confirm.png');

        await page.evaluate('__HON_VIET__.qaShowResult(false)');
        await page.wait('__HV_RESULT_MOTION_QA.state().phase === "fall" && __HV_RESULT_MOTION_QA.state().fallFrames >= 3', 12000);
        run.defeatFall = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
        await page.screenshot(resolve(out, name + '-defeat-fall.png'));
        run.screenshots.push(name + '-defeat-fall.png');

        await page.wait('__HV_RESULT_MOTION_QA.state().phase === "fall-hold"', 15000);
        const heldA = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
        const expectedLast = heldA.expectedFallLast;
        await sleep(550);
        const heldB = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
        run.defeatHold = { first: heldA, after550ms: heldB, expectedLast };
        run.defeatRoot = await page.evaluate(`(()=>{const r=document.getElementById('integratedResultV6');const v=r?.querySelector('.irv-viewport');const card=r?.querySelector('.irv-card');const c=r?.querySelector('.irv-hero.fall');const b=r?.querySelector('[data-result-action="confirm"]');const vr=v?.getBoundingClientRect(),cr=card?.getBoundingClientRect();return {classes:r?.className||'',transform:c?getComputedStyle(c).transform:null,cardBottomGap:vr&&cr?Math.max(0,vr.bottom-cr.bottom):null,cardTop:cr?.top??null,cardBottom:cr?.bottom??null,viewportBottom:vr?.bottom??null,confirmText:b?.textContent?.trim()||'',confirmRect:b?(()=>{const x=b.getBoundingClientRect();return {w:x.width,h:x.height}})():null};})()`);
        await page.screenshot(resolve(out, name + '-defeat-hold.png'));
        run.screenshots.push(name + '-defeat-hold.png');

        await page.click('#integratedResultV6 [data-result-action="confirm"]');
        await page.wait('__HON_VIET__.getState().mode === "battle" && !document.getElementById("integratedResultV6").classList.contains("show")', 10000);
        run.defeatConfirm = await page.evaluate('({mode:__HON_VIET__.getState().mode,visible:document.getElementById("integratedResultV6").classList.contains("show")})');

        // Prove the real authored Run/Idle/Fall atlases, not only the generic
        // default-roster fallback. Lục Ảnh covers the compact atlas path;
        // Linh Đồng covers the large-atlas readiness/resized path.
        run.authored = {};
        const authoredCases = [
          ['luc-anh', { id:'luc_anh', sourceId:'luc_anh', name:'Lục Ảnh', damage:9999, kills:3, hp:100, maxHp:100, alive:true, slot:0 }, 'luc_anh'],
          ['linh-dong', { id:'linh_dong', sourceId:'hero_splus_linh_dong', name:'Linh Đồng', damage:9999, kills:3, hp:100, maxHp:100, alive:true, slot:0 }, 'linh_dong']
        ];
        for (const [caseName, hero, expectedHero] of authoredCases) {
          const snapshot = { player:[hero], enemy:[], rewards:[] };
          const encoded = JSON.stringify(snapshot);
          const item = { screenshots:[] };
          run.authored[caseName] = item;

          await page.evaluate('window.__hideIntegratedResultV6?.()');
          await page.evaluate('window.__showIntegratedResultV6(true,' + encoded + ')');
          await page.wait(`(()=>{const q=__HV_RESULT_MOTION_QA.state(),c=document.querySelector("#integratedResultV6 .irv-hero.run"),root=document.querySelector("#integratedResultV6 .irv-viewport");if(q.hero!==${JSON.stringify(expectedHero)}||q.generic||q.phase!=="run"||q.runFrames<8||!c||!root)return false;const r=c.getBoundingClientRect(),rr=root.getBoundingClientRect(),overlap=Math.max(0,Math.min(r.right,rr.right)-Math.max(r.left,rr.left))/Math.max(1,r.width);return overlap>=.65&&r.bottom>rr.top&&r.top<rr.bottom;})()`, 12000);
          item.victoryRun = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
          item.runRect = await page.evaluate(`(()=>{const c=document.querySelector("#integratedResultV6 .irv-hero.run"),r=c.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,opacity:getComputedStyle(c).opacity,viewport:[innerWidth,innerHeight]};})()`);
          await page.screenshot(resolve(out, name + '-' + caseName + '-victory-run.png'));
          item.screenshots.push(name + '-' + caseName + '-victory-run.png');

          await page.wait(`__HV_RESULT_MOTION_QA.state().hero===${JSON.stringify(expectedHero)} && __HV_RESULT_MOTION_QA.state().phase==="idle" && __HV_RESULT_MOTION_QA.state().idleFrames>=4`, 12000);
          item.victoryIdle = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
          item.victoryLayout = await page.evaluate(`(()=>{const hero=document.querySelector("#integratedResultV6 .irv-hero.idle"),card=document.querySelector("#integratedResultV6 .irv-card"),copy=document.querySelector("#integratedResultV6 .irv-result");if(!hero||!card||!copy)return null;const h=hero.getBoundingClientRect(),cr=card.getBoundingClientRect(),r=copy.getBoundingClientRect(),ctx=hero.getContext("2d"),data=ctx.getImageData(0,0,hero.width,hero.height).data;let minY=hero.height,maxY=-1,opaque=0;for(let y=0;y<hero.height;y++){for(let x=0;x<hero.width;x+=2){if(data[(y*hero.width+x)*4+3]>16){minY=Math.min(minY,y);maxY=Math.max(maxY,y);opaque++;}}}const opaqueTop=maxY>=0?h.top+(minY/hero.height)*h.height:h.top,opaqueBottom=maxY>=0?h.top+((maxY+1)/hero.height)*h.height:h.bottom;const v7=!!document.querySelector("#integratedResultV6.irv-v7"),tt=document.querySelector("#integratedResultV6 .rv7-title"),lb=document.querySelector("#integratedResultV6 .irv-result small"),vp=document.querySelector("#integratedResultV6 .irv-viewport"),tr=tt?.getBoundingClientRect(),lr=lb?.getBoundingClientRect(),vr=vp.getBoundingClientRect();return {cardTop:cr.top,opaqueTop,opaqueBottom,wingOverlap:cr.top-opaqueTop,copyGap:r.top-opaqueBottom,opaqueSamples:opaque,v7,titleBottom:tr?tr.bottom:null,labelTop:lr&&lr.height>0?lr.top:null,viewportTop:vr.top,viewportBottom:vr.bottom};})()`);
          await page.screenshot(resolve(out, name + '-' + caseName + '-victory-idle.png'));
          item.screenshots.push(name + '-' + caseName + '-victory-idle.png');

          await page.evaluate('window.__hideIntegratedResultV6?.()');
          await page.evaluate('window.__showIntegratedResultV6(false,' + encoded + ')');
          await page.wait(`__HV_RESULT_MOTION_QA.state().hero===${JSON.stringify(expectedHero)} && !__HV_RESULT_MOTION_QA.state().generic && __HV_RESULT_MOTION_QA.state().phase==="fall" && __HV_RESULT_MOTION_QA.state().fallFrames>=5`, 12000);
          item.defeatFall = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
          await page.screenshot(resolve(out, name + '-' + caseName + '-defeat-fall.png'));
          item.screenshots.push(name + '-' + caseName + '-defeat-fall.png');

          await page.wait(`__HV_RESULT_MOTION_QA.state().hero===${JSON.stringify(expectedHero)} && __HV_RESULT_MOTION_QA.state().phase==="fall-hold"`, 15000);
          const authoredHeldA = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
          await sleep(550);
          const authoredHeldB = await page.evaluate('__HV_RESULT_MOTION_QA.state()');
          item.defeatHold = { first:authoredHeldA, after550ms:authoredHeldB };
          item.defeatLayout = await page.evaluate(`(()=>{const hero=document.querySelector("#integratedResultV6 .irv-hero.fall"),card=document.querySelector("#integratedResultV6 .irv-card"),copy=document.querySelector("#integratedResultV6 .irv-result");if(!hero||!card||!copy)return null;const h=hero.getBoundingClientRect(),cr=card.getBoundingClientRect(),r=copy.getBoundingClientRect(),ctx=hero.getContext("2d"),data=ctx.getImageData(0,0,hero.width,hero.height).data;let minY=hero.height,maxY=-1,opaque=0;for(let y=0;y<hero.height;y++){for(let x=0;x<hero.width;x+=2){if(data[(y*hero.width+x)*4+3]>16){minY=Math.min(minY,y);maxY=Math.max(maxY,y);opaque++;}}}const opaqueTop=maxY>=0?h.top+(minY/hero.height)*h.height:h.top,opaqueBottom=maxY>=0?h.top+((maxY+1)/hero.height)*h.height:h.bottom;const v7=!!document.querySelector("#integratedResultV6.irv-v7"),tt=document.querySelector("#integratedResultV6 .rv7-title"),lb=document.querySelector("#integratedResultV6 .irv-result small"),vp=document.querySelector("#integratedResultV6 .irv-viewport"),tr=tt?.getBoundingClientRect(),lr=lb?.getBoundingClientRect(),vr=vp.getBoundingClientRect();return {canvasBottom:h.bottom,cardTop:cr.top,resultTop:r.top,gap:r.top-opaqueBottom,wingOverlap:cr.top-opaqueTop,opaqueTop,opaqueBottom,opaqueSamples:opaque,v7,titleBottom:tr?tr.bottom:null,labelTop:lr&&lr.height>0?lr.top:null,viewportTop:vr.top,viewportBottom:vr.bottom};})()`);
          await page.screenshot(resolve(out, name + '-' + caseName + '-defeat-hold.png'));
          item.screenshots.push(name + '-' + caseName + '-defeat-hold.png');
          await page.evaluate('window.__hideIntegratedResultV6?.()');

          item.checks = {
            runNotGeneric: item.victoryRun.generic === false,
            runFrames8: item.victoryRun.runFrames >= 8,
            runOnScreen: item.runRect.right > 0 && item.runRect.left < item.runRect.viewport[0],
            idle4: item.victoryIdle.phase === 'idle' && item.victoryIdle.idleFrames >= 4,
            victoryClearV7: heroClearV7(item.victoryLayout),
            fallNotGeneric: authoredHeldA.generic === false,
            fallOneCycle: authoredHeldA.fallCycles === 1,
            fallEndsOnLastFrame: authoredHeldA.lastFallFrame === authoredHeldA.expectedFallLast,
            fallHeld: authoredHeldB.fallFrames === authoredHeldA.fallFrames && authoredHeldB.lastFallFrame === authoredHeldA.lastFallFrame,
            defeatClearV7: heroClearV7(item.defeatLayout),
            defeatGap: item.defeatLayout?.gap >= 4
          };
          item.ok = Object.values(item.checks).every(Boolean);
        }

        run.exceptions = page.events.filter(event => event.method === 'Runtime.exceptionThrown');
        run.httpErrors = page.events.filter(event => event.method === 'Network.responseReceived' && event.params.response.status >= 400).map(event => ({ url: event.params.response.url, status: event.params.response.status }));
        run.resultAssetErrors = run.httpErrors.filter(item => /result-|characters|battle-runtime/.test(item.url));
        run.checks = {
          victoryRunFrames: run.victoryRun.runFrames >= 3,
          victoryIdle: run.victoryIdle.phase === 'idle' && run.victoryIdle.idleFrames >= 3,
          victoryIdleOpaque: Number(run.victoryRoot.idleOpacity) > 0.9,
          victoryConfirmSize: run.victoryRoot.confirmRect?.w >= 44 && run.victoryRoot.confirmRect?.h >= 44,
          defeatOneCycle: heldA.fallCycles === 1,
          defeatEndsOnLastFrame: heldA.lastFallFrame === expectedLast,
          defeatHeld: heldB.fallFrames === heldA.fallFrames && heldB.lastFallFrame === heldA.lastFallFrame,
          defeatTransform: heldA.generic ? run.defeatRoot.transform !== 'none' : run.defeatRoot.transform === 'none',
          defeatV7CardHidden: /\birv-v7\b/.test(run.defeatRoot.classes) && run.defeatRoot.cardTop === 0 && run.defeatRoot.cardBottom === 0,
          defeatConfirmSize: run.defeatRoot.confirmRect?.w >= 44 && run.defeatRoot.confirmRect?.h >= 44,
          confirmBackToBattle: run.victoryConfirm.mode === 'battle' && run.defeatConfirm.mode === 'battle',
          authored: Object.values(run.authored).every(item => item.ok),
          noExceptions: run.exceptions.length === 0,
          noResultAssetErrors: run.resultAssetErrors.length === 0
        };
        run.ok = Object.values(run.checks).every(Boolean);
        if (!run.ok) {
          const failed = Object.keys(run.checks).filter(key => !run.checks[key]);
          for (const [caseName, item] of Object.entries(run.authored)) for (const key of Object.keys(item.checks || {})) if (!item.checks[key]) failed.push(caseName + '.' + key);
          run.failedChecks = failed;
          run.errors.push('Result motion or interaction acceptance failed: ' + failed.join(', ') + '; inspect report and screenshots.');
        }
      } catch (error) {
        run.ok = false;
        run.errors.push(String(error.stack || error));
        run.exceptions = page.events.filter(event => event.method === 'Runtime.exceptionThrown');
        try { await page.screenshot(resolve(out, name + '-failure.png')); run.screenshots.push(name + '-failure.png'); } catch (_error) {}
      } finally {
        await page.close();
        writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
      }
    }
    report.requests = browser.requestLog;
    report.ok = report.runs.every(run => run.ok);
    writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ ok: report.ok, runs: report.runs.map(run => ({ name: run.name, ok: run.ok, victory: run.victoryIdle?.hero, defeat: run.defeatHold?.first?.hero, errors: run.errors, failedChecks: run.failedChecks, layouts: Object.fromEntries(Object.entries(run.authored || {}).map(([k, v]) => [k, { victory: v.victoryLayout, defeat: v.defeatLayout }])), defeatRoot: run.defeatRoot, exceptions: run.exceptions?.length, resultAssetErrors: run.resultAssetErrors?.length })) }, null, 2));
    if (!report.ok) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
