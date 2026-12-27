import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { authoredVisualCueTimes, pairAuthoredAudioToVisual } from '../src/combat-domain/authored-audio-visual-timing.mjs';
import { playWithRetakes } from './qa-skill-test-rules.mjs';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const HEROES = [
  ['luc-anh','Lục Ảnh','qa-luc-anh'],
  ['dinh-loi','Đình Lôi','qa-dinh-loi'],
  ['ong-pho','Ông Phở','ong-pho-gif-test'],
  ['thay-mo','Thầy Mo','qa-thay-mo'],
  ['linh-dong','Linh Đồng','qa-linh-dong'],
  ['bach-dien','Bạch Diện','qa-bach-dien']
];
const ACTIONS = ['basic','skill','ultimate'];
// Dinh Loi has no separate skill since 16947b94 (fix(dinh-loi): remove obsolete
// skill). The QA no longer waits for a cast that can never start; it asserts the
// real runtime refuses that skill instead (fails if the skill ever comes back).
const REMOVED_ACTIONS = { 'dinh-loi': ['skill'] };
const SPEEDS = [1,2,3];
const TIMING_LIMIT_MS = 50;
const EXPECTED_EVENT = {
  'linh-dong': action => action === 'ultimate' ? 'linh-dong-ult' : 'linh-dong-atk',
  'bach-dien': action => action === 'ultimate' ? 'bach-dien-ult' : 'bach-dien-atk',
  // Đình Lôi and Thầy Mo play their own authored sounds (audio-sfx-runtime.js:
  // dinh-loi/atk.m4a, dinh-loi ultimate, thay-mo/ultimate.m4a), so the combat
  // timing events carry those names, as owner-visual-review.js maps them.
  'dinh-loi': action => action === 'ultimate' ? 'dinh-loi-ultimate' : action === 'basic' ? 'dinh-loi-atk' : null,
  'thay-mo': action => action === 'ultimate' ? 'thay-mo-ultimate' : null
};
function ongPhoContactPose(pose) {
  const atlas = JSON.parse(readFileSync(new URL('../src/runtime/ong-pho-poses.js', import.meta.url), 'utf8').match(/ATLAS=(\{.*\});/)[1]);
  return { src: '/' + atlas.src, crop: atlas.poses[pose].slice(0, 4).join(',') };
}
const VISUAL_CUE_SPEC = {
  'luc-anh': {
    basic:{src:'/assets/characters/luc-anh/basic_projectile-atlas.webp'},
    skill:{src:'/assets/characters/luc-anh/skill1_vfx-atlas.webp'},
    ultimate:{src:'/assets/characters/luc-anh/ultimate_vfx-atlas.webp'}
  },
  'dinh-loi': {
    basic:{src:'/assets/characters/dinh-loi/basic-projectile-atlas.png'},
    skill:{src:'/assets/characters/dinh-loi/skill1-wave-atlas.png'},
    ultimate:{src:'/assets/characters/dinh-loi/ultimate-vfx-atlas.png'}
  },
  'ong-pho': {
    // sheet frames 42 / 36 / 45 of the old sheets: the poses that land the blow (src/runtime/ong-pho-poses.js)
    basic:ongPhoContactPose('smash'),
    skill:ongPhoContactPose('smash'),
    ultimate:ongPhoContactPose('slam')
  },
  'thay-mo': {
    basic:{src:'/assets/characters/thay-mo/skill1-wave-v3205-atlas.png'},
    skill:{src:'/assets/characters/thay-mo/skill1-wave-v3205-atlas.png'},
    ultimate:{src:'/assets/characters/thay-mo/ultimate-vfx-v3212-atlas.png'}
  },
  'linh-dong': {
    basic:{src:'/assets/characters/linh-dong/ready-v1/skill1_vfx-atlas.webp'},
    ultimate:{src:'/assets/characters/linh-dong/ready-v1/ultimate_vfx-atlas.webp'}
  },
  'bach-dien': {
    basic:{src:'/assets/characters/bach-dien/skill1_vfx-atlas.webp'},
    ultimate:{src:'/assets/characters/bach-dien/ultimate_vfx-atlas.webp'}
  }
};
// Built atlases now carry a content hash (basic-projectile-atlas.0333a740865e69cb.png).
// Match the spec's file to the drawn file with the hash, and only that file.
function resolveVisualSpec(evidence, spec) {
  if (!spec?.src) return spec;
  const draws = evidence?.draws || {};
  if (draws[spec.src]) return spec;
  const dot = spec.src.lastIndexOf('.');
  const stem = spec.src.slice(0, dot), ext = spec.src.slice(dot);
  const hashed = Object.keys(draws).filter(key => key.startsWith(stem + '.') && key.endsWith(ext) && /^\.[0-9a-f]{8,}$/.test(key.slice(stem.length, key.length - ext.length)));
  return hashed.length === 1 ? { ...spec, src: hashed[0] } : spec;
}
function timingContract(row) {
  const evidence = row.result?.evidence;
  const all = Array.isArray(evidence?.audioTiming) ? evidence.audioTiming : [];
  const scoped = all.filter(item => item?.group === 'combat' && (
    item.actionId === row.actionId || String(item.actionId || '').startsWith(row.actionId + ':')
  ));
  const keys = scoped.map(item => [item.actionId,item.event,item.cue].join('|'));
  const duplicates = keys.filter((key,index) => keys.indexOf(key) !== index);
  const expectedEvent = EXPECTED_EVENT[row.hero]?.(row.canonicalAction) || (row.canonicalAction === 'ultimate' ? 'ultimate' : row.canonicalAction === 'skill' ? 'skill' : 'basic');
  const expectedCuePrefix = row.hero === 'ong-pho' ? 'contact:' : 'release:';
  const bad = scoped.filter(item =>
    item.event !== expectedEvent ||
    !String(item.cue || '').startsWith(expectedCuePrefix) ||
    !Number.isFinite(Number(item.cuePerformanceMs)) ||
    !Number.isFinite(Number(item.decodedReadyPerformanceMs)) ||
    !Number.isFinite(Number(item.signedCueOffsetMs)) ||
    Math.abs(Number(item.signedCueOffsetMs)) > TIMING_LIMIT_MS ||
    (row.hero === 'ong-pho' ? item.sampleCue !== 'dominant' : item.sampleCue !== 'onset') ||
    item.clockMapping !== 'output-timestamp' ||
    item.timingBasis !== 'web-audio-output-scheduled' ||
    item.audibleCueBasis !== 'decoded-buffer-envelope'
  );
  const visualSpec = resolveVisualSpec(evidence, VISUAL_CUE_SPEC[row.hero]?.[row.canonicalAction] || null);
  const visualTimes = authoredVisualCueTimes(evidence,visualSpec);
  const {cues:visualCues,bad:visualBad} = pairAuthoredAudioToVisual(scoped,visualTimes,TIMING_LIMIT_MS,visualSpec);
  const voice = Array.isArray(evidence?.audio) ? evidence.audio.filter(item => String(item.kind || '').startsWith('voice') && item.played === true) : [];
  const voiceOk = row.hero !== 'luc-anh' || row.canonicalAction !== 'ultimate' || voice.length > 0;
  return {
    ok: scoped.length > 0 && duplicates.length === 0 && bad.length === 0 && visualSpec !== null && visualBad.length === 0 && voiceOk,
    limitMs: TIMING_LIMIT_MS,
    expectedEvent,
    expectedCuePrefix,
    count: scoped.length,
    duplicates,
    bad,
    visualSpec,
    visualTimes,
    visualBad,
    visualCues,
    voiceOk,
    voice,
    cues: scoped.map(item => ({
      actionId:item.actionId,event:item.event,cue:item.cue,sampleCue:item.sampleCue,
      cuePerformanceMs:item.cuePerformanceMs,decodedReadyPerformanceMs:item.decodedReadyPerformanceMs,
      audibleLeadInMs:item.audibleLeadInMs,dominantCueMs:item.dominantCueMs,
      sourceScheduledPerformanceMs:item.sourceScheduledPerformanceMs,
      expectedAudiblePerformanceMs:item.expectedAudiblePerformanceMs,
      expectedCuePerformanceMs:item.expectedCuePerformanceMs,
      signedCueOffsetMs:item.signedCueOffsetMs,
      clockMapping:item.clockMapping,
      performanceClockDomain:item.performanceClockDomain,
      parentPerformanceOffsetMs:item.parentPerformanceOffsetMs,
      outputTimestampContextTime:item.outputTimestampContextTime,
      outputTimestampPerformanceMs:item.outputTimestampPerformanceMs,
      estimatedOutputLatencyMs:item.estimatedOutputLatencyMs,
      contextBaseLatencyMs:item.contextBaseLatencyMs,
      contextOutputLatencyMs:item.contextOutputLatencyMs,
      timingBasis:item.timingBasis,
      audibleCueBasis:item.audibleCueBasis,
      analysisMethod:item.analysisMethod
    }))
  };
}

async function runViewport(browser,out,name,width,height,dpr,targetBase) {
  const page = await browser.page(width,height,dpr);
  const run = { name,width,height,dpr,actions:[],screenshots:[],errors:[] };
  try {
    await page.send('Page.navigate',{url:targetBase+'/skill-test.html'});
    await page.wait('window.__SKILL_TEST_QA__?.ready===true',30000);
    await page.screenshot(resolve(out,name+'-initial.png'));
    run.screenshots.push(name+'-initial.png');
    run.initial = await page.evaluate(`(()=>{
      const q=window.__SKILL_TEST_QA__, f=document.querySelector('#battleFrame'), r=f.getBoundingClientRect();
      return {ready:q.ready,selectedHero:q.selectedHero,frame:{x:r.x,y:r.y,w:r.width,h:r.height},body:{w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,clientW:document.documentElement.clientWidth,clientH:document.documentElement.clientHeight}};
    })()`);
    if (run.initial.body.w>run.initial.body.clientW+1) throw new Error('skill-test page overflows horizontally');
    if (run.initial.frame.w<300 || run.initial.frame.h<300) throw new Error('battle iframe too small for direct testing');

    const setBattleSpeed = async speed => {
      const actual = await page.evaluate(`(()=>{
        const w=document.querySelector('#battleFrame').contentWindow;
        const button=w.document.querySelector('#speedButton');
        let guard=0;
        while(w.__HON_VIET__?.getState?.().speed!==${speed} && guard++<4) button?.click();
        return w.__HON_VIET__?.getState?.().speed;
      })()`);
      if (actual!==speed) throw new Error('Cannot set battle speed to '+speed+'x; actual='+actual);
      return actual;
    };

    const retakeState = { retakenMoves:0 };
    for (const speed of SPEEDS) {
      await setBattleSpeed(speed);
      for (const [heroKey,heroName,heroId] of HEROES) {
      await page.click(`[data-hero-tab="${heroKey}"]`);
      await page.wait(`window.__SKILL_TEST_QA__.selectedHero===${JSON.stringify(heroKey)}`);
      for (const action of ACTIONS) {
        if (REMOVED_ACTIONS[heroKey]?.includes(action)) {
          const refused = await page.evaluate(`(async()=>{const w=document.querySelector('#battleFrame').contentWindow,a=w.__HON_VIET__;const before=a.getState().actionCount;const r=await a.qaForceDinhLoiAction(${JSON.stringify(action)});return {returned:r,actionCount:a.getState().actionCount,before};})()`);
          const row = { hero:heroKey,heroName,action,speed,removed:true,refused };
          row.ok = refused.returned===false && refused.actionCount===refused.before;
          run.actions.push(row);
          if (!row.ok) throw new Error(heroKey+' '+action+' must stay removed (16947b94) but the runtime accepted it');
          continue;
        }
        // Plays the move once, with a fresh battle at 1x, and scores it. A retake goes through exactly the same steps.
        await playWithRetakes(async () => {
        const retake = run.actions.at(-1)?.hero===heroKey && run.actions.at(-1)?.action===action && run.actions.at(-1)?.speed===speed;
        let temperature = 'warm';
        if (speed===1) {
          const previousSession = await page.evaluate('window.__SKILL_TEST_QA__.sessionIndex');
          await page.evaluate('window.__SKILL_TEST_QA__.reset()');
          await page.wait(`window.__SKILL_TEST_QA__.ready===true&&window.__SKILL_TEST_QA__.sessionIndex>${previousSession}`,30000);
          await setBattleSpeed(1);
          temperature = 'cold-decode';
        }
        const sessionIndex = await page.evaluate('window.__SKILL_TEST_QA__.sessionIndex');
        const row = { hero:heroKey,heroName,action,speed,temperature,sessionIndex };
        if (!retake) run.actions.push(row);
        row.movementStart = await page.evaluate(`document.querySelector('#battleFrame').contentWindow.__HV_SKILL_MOVEMENT_QA?.events().length ?? 0`);
        await page.wait(`!document.querySelector('[data-action="${action}"]').disabled`);
        await page.click(`[data-action="${action}"]`);
        await page.wait(`window.__SKILL_TEST_QA__.lastRun?.hero===${JSON.stringify(heroKey)}&&window.__SKILL_TEST_QA__.lastRun?.action===${JSON.stringify(action)}&&window.__SKILL_TEST_QA__.lastRun?.started===true`,15000);
        row.actionId = await page.evaluate('window.__SKILL_TEST_QA__.lastRun.actionId');
        await page.wait('window.__SKILL_TEST_QA__.lastRun?.impact===true',20000);
        const shot = name+'-'+speed+'x-'+heroKey+'-'+action+(retake?'-retake':'')+'-impact.png';
        await page.screenshot(resolve(out,shot));
        if (!run.screenshots.includes(shot)) run.screenshots.push(shot);
        await page.wait('window.__SKILL_TEST_QA__.lastRun?.complete===true',30000);
        row.result = await page.evaluate(`(()=>{
          const q=window.__SKILL_TEST_QA__, w=document.querySelector('#battleFrame').contentWindow;
          const u=w.__HON_VIET__.getUnits().find(item=>item.id===${JSON.stringify(heroId)});
          const movement=w.__HV_SKILL_MOVEMENT_QA?.events().slice(${row.movementStart})||[];
          return {lastRun:q.lastRun,status:document.querySelector('#status').dataset.phase,home:u?Math.hypot(u.x-u.baseX,u.y-u.baseY):9999,hp:u?.hp||0,movement,evidence:window.SkillTestEvidence?.last?.()||null};
        })()`);
        row.canonicalAction = row.result.lastRun?.canonicalAction || action;
        row.ok = row.result.lastRun.started===true && row.result.lastRun.impact===true && row.result.lastRun.complete===true && row.result.home<=2 && row.result.hp>0;
        row.timing = timingContract(row);
        row.timingOk = row.timing.ok;
        row.okExceptTiming = row.ok;
        row.ok = row.ok && row.timingOk;
        const voiceEntries = Array.isArray(row.result.evidence?.audio) ? row.result.evidence.audio.filter(item => String(item.kind || '').startsWith('voice')) : [];
        if (voiceEntries.length) {
          // The voice must lead the visual: voiceStartMs is the observed voice
          // graph/media start; voiceLeadMs compares it with the actual first
          // Ultimate VFX draw of the same run (>= 0 keeps it a lead).
          const started = voiceEntries.find(item => item.played === true) || voiceEntries[0];
          row.voiceStartMs = Number.isFinite(Number(started.playingMs)) ? Number(started.playingMs)
            : Number.isFinite(Number(started.resolvedMs)) ? Number(started.resolvedMs)
            : Number(started.requestedMs);
          const ultimateVfx = row.result.evidence?.draws?.[VISUAL_CUE_SPEC[heroKey]?.ultimate?.src];
          row.voiceLeadMs = Number.isFinite(row.voiceStartMs) && ultimateVfx
            ? Math.round((ultimateVfx.firstMs - row.voiceStartMs) * 100) / 100
            : null;
          if (heroKey === 'luc-anh' && action === 'ultimate') {
            if (!Number.isFinite(row.voiceStartMs)) throw new Error('Lục Ảnh Ultimate voice start was not observed by the evidence collector');
            if (!(row.voiceLeadMs >= 0)) throw new Error('Lục Ảnh voice must remain a lead; voiceLeadMs=' + row.voiceLeadMs);
          }
        }
        if (heroKey==='luc-anh') {
          const snap=row.result.movement.find(event=>event.type==='approach:snap'&&event.actorId===heroId);
          row.snapApproach=!!snap;
          row.snapPosition=snap?.position||null;
          row.snapDestination=snap?.destination||null;
          const snapped = row.snapApproach && JSON.stringify(row.snapPosition)===JSON.stringify(row.snapDestination);
          row.okExceptTiming = row.okExceptTiming && snapped;
          row.ok = row.ok && snapped;
        }
        if (!(row.result.lastRun.started===true && row.result.lastRun.impact===true && row.result.lastRun.complete===true && row.result.home<=2 && row.result.hp>0)) {
          throw new Error(heroName+' '+action+' failed direct skill-test interaction contract');
        }
        await sleep(180);
        return row;
        }, retakeState);
      }
      }
    }

    run.lifecycle = { muteUnmute:null, exit:null, ultimateNoVoice:null };
    const resetLifecycleSession = async () => {
      const previousSession = await page.evaluate('window.__SKILL_TEST_QA__.sessionIndex');
      await page.evaluate('window.__SKILL_TEST_QA__.reset()');
      await page.wait(`window.__SKILL_TEST_QA__.ready===true&&window.__SKILL_TEST_QA__.sessionIndex>${previousSession}`,30000);
      await page.click('[data-hero-tab="luc-anh"]');
      await page.wait('window.__SKILL_TEST_QA__.selectedHero==="luc-anh"');
      await setBattleSpeed(1);
      const sound = await page.evaluate(`(()=>{
        const w=document.querySelector('#battleFrame').contentWindow;
        if(!w.__HON_VIET__?.getState?.().sound) w.document.querySelector('#soundButton')?.click();
        return {sound:w.__HON_VIET__?.getState?.().sound,enabled:w.document.documentElement.dataset.sfxCombatEnabled};
      })()`);
      if(sound.sound!==true) throw new Error('Lifecycle QA could not enable combat sound');
    };
    const startLifecycleBasic = async () => {
      await page.wait('!document.querySelector(\'[data-action="basic"]\').disabled');
      await page.click('[data-action="basic"]');
      await page.wait('window.__SKILL_TEST_QA__.lastRun?.hero==="luc-anh"&&window.__SKILL_TEST_QA__.lastRun?.action==="basic"&&window.__SKILL_TEST_QA__.lastRun?.started===true',15000);
      const actionId=await page.evaluate('window.__SKILL_TEST_QA__.lastRun.actionId');
      await page.wait(`(()=>{
        const w=document.querySelector('#battleFrame').contentWindow;
        return w.HonVietSfx?.timingEvents?.().some(item=>item.actionId===${JSON.stringify(actionId)});
      })()`,5000);
      return actionId;
    };

    const voiceOwnerState = async () => page.evaluate(`(()=>{
      const w=document.querySelector('#battleFrame').contentWindow;
      const owner=(w.parent&&w.parent!==w&&w.parent.HonVietAudio)?w.parent:w;
      return {
        active:owner.document.documentElement.dataset.voiceCombatActive||'0',
        sound:w.__HON_VIET__?.getState?.().sound,
        owner:owner===w?'iframe':'parent'
      };
    })()`);
    // Owner 2026-10-24: ultimates carry no voice-over any more (the brush
    // calligraphy name announces them; voice files are for the hero screen
    // only, see playLucAnhUltimateVoice in battle.html). The old voice
    // mute/exit lifecycle can never start, so this checks the rule itself:
    // a whole Lục Ảnh ultimate, sound on, must never start a combat voice.
    const runLifecycleUltimateNoVoice = async () => {
      await page.wait('!document.querySelector(\'[data-action="ultimate"]\').disabled');
      await page.click('[data-action="ultimate"]');
      await page.wait('window.__SKILL_TEST_QA__.lastRun?.hero==="luc-anh"&&window.__SKILL_TEST_QA__.lastRun?.action==="ultimate"&&window.__SKILL_TEST_QA__.lastRun?.started===true',15000);
      const actionId=await page.evaluate('window.__SKILL_TEST_QA__.lastRun.actionId');
      const start=await voiceOwnerState();
      let maxActive=Number(start.active)||0,samples=1,complete=false;
      const deadline=Date.now()+30000;
      while(Date.now()<deadline){
        const st=await voiceOwnerState();
        maxActive=Math.max(maxActive,Number(st.active)||0);samples++;
        complete=await page.evaluate('window.__SKILL_TEST_QA__.lastRun?.complete===true');
        if(complete)break;
        await sleep(100);
      }
      const end=await voiceOwnerState();
      maxActive=Math.max(maxActive,Number(end.active)||0);
      return {actionId,start,end,maxActive,samples,complete};
    };

    await resetLifecycleSession();
    const mutedActionId = await startLifecycleBasic();
    await page.evaluate(`document.querySelector('#battleFrame').contentWindow.document.querySelector('#soundButton')?.click()`);
    await page.wait(`document.querySelector('#battleFrame').contentDocument.documentElement.dataset.sfxCombatEnabled==='false'`,5000);
    await page.wait(`(()=>{
      const w=document.querySelector('#battleFrame').contentWindow;
      return w.HonVietSfx?.timingEvents?.().some(item=>item.actionId===${JSON.stringify(mutedActionId)}&&item.cancelReason==='combat-stop');
    })()`,5000);
    await page.wait('window.__SKILL_TEST_QA__.lastRun?.complete===true',30000);
    const mutedEvidence = await page.evaluate(`(()=>{
      const w=document.querySelector('#battleFrame').contentWindow;
      const item=w.HonVietSfx?.timingEvents?.().find(entry=>entry.actionId===${JSON.stringify(mutedActionId)});
      return {sound:w.__HON_VIET__?.getState?.().sound,active:w.document.documentElement.dataset.sfxActive||'0',timing:item||null};
    })()`);
    await page.evaluate(`document.querySelector('#battleFrame').contentWindow.document.querySelector('#soundButton')?.click()`);
    await page.wait(`document.querySelector('#battleFrame').contentDocument.documentElement.dataset.sfxCombatEnabled==='true'`,5000);
    const resumedActionId = await startLifecycleBasic();
    await page.wait('window.__SKILL_TEST_QA__.lastRun?.complete===true',30000);
    const resumedEvidence = await page.evaluate(`(()=>{
      const w=document.querySelector('#battleFrame').contentWindow;
      const item=w.HonVietSfx?.timingEvents?.().find(entry=>entry.actionId===${JSON.stringify(resumedActionId)});
      return {sound:w.__HON_VIET__?.getState?.().sound,active:w.document.documentElement.dataset.sfxActive||'0',timing:item||null};
    })()`);
    run.lifecycle.muteUnmute = {
      mutedActionId,resumedActionId,mutedEvidence,resumedEvidence,
      ok: mutedEvidence.sound===false && mutedEvidence.timing?.cancelReason==='combat-stop' &&
        Number.isFinite(Number(mutedEvidence.timing?.cancelledPerformanceMs)) &&
        resumedEvidence.sound===true && !!resumedEvidence.timing && !resumedEvidence.timing.cancelReason
    };
    if(!run.lifecycle.muteUnmute.ok) throw new Error('Mute/unmute scheduled-audio lifecycle failed');

    await resetLifecycleSession();
    const exitActionId = await startLifecycleBasic();
    await page.evaluate(`document.querySelector('#battleFrame').contentWindow.document.querySelector('#exitBattleButton')?.click()`);
    await page.wait(`(()=>{
      const w=document.querySelector('#battleFrame').contentWindow;
      return w.HonVietSfx?.timingEvents?.().some(item=>item.actionId===${JSON.stringify(exitActionId)}&&item.cancelReason==='combat-stop');
    })()`,5000);
    const exitEvidence = await page.evaluate(`(()=>{
      const w=document.querySelector('#battleFrame').contentWindow;
      const item=w.HonVietSfx?.timingEvents?.().find(entry=>entry.actionId===${JSON.stringify(exitActionId)});
      return {active:w.document.documentElement.dataset.sfxActive||'0',timing:item||null};
    })()`);
    run.lifecycle.exit = {
      actionId:exitActionId,evidence:exitEvidence,
      ok: exitEvidence.active==='0' && exitEvidence.timing?.cancelReason==='combat-stop' &&
        Number.isFinite(Number(exitEvidence.timing?.cancelledPerformanceMs))
    };
    if(!run.lifecycle.exit.ok) throw new Error('Battle exit did not synchronously cancel scheduled combat audio');

    await resetLifecycleSession();
    const ultimateNoVoice = await runLifecycleUltimateNoVoice();
    run.lifecycle.ultimateNoVoice = {
      ...ultimateNoVoice,
      ok: ultimateNoVoice.complete===true && ultimateNoVoice.maxActive===0 && ultimateNoVoice.start.sound===true
    };
    if(!run.lifecycle.ultimateNoVoice.ok) throw new Error('Lục Ảnh ultimate must finish with sound on and no combat voice (owner 2026-10-24)');

    const beforeReset = await page.evaluate('window.__SKILL_TEST_QA__.sessionIndex');
    await page.click('#resetBattle');
    await page.wait(`window.__SKILL_TEST_QA__.ready===true&&window.__SKILL_TEST_QA__.sessionIndex>${beforeReset}`,30000);
    run.afterReset = await page.evaluate('({sessionIndex:window.__SKILL_TEST_QA__.sessionIndex,resetCount:window.__SKILL_TEST_QA__.resetCount,ready:window.__SKILL_TEST_QA__.ready})');
    await page.screenshot(resolve(out,name+'-reset.png'));
    run.screenshots.push(name+'-reset.png');

    run.exceptions = page.events.filter(event=>event.method==='Runtime.exceptionThrown');
    run.httpErrors = page.events.filter(event=>event.method==='Network.responseReceived'&&event.params.response.status>=400).map(event=>({url:event.params.response.url,status:event.params.response.status}));
    run.criticalHttpErrors = run.httpErrors.filter(item=>!item.url.includes('/favicon.ico'));
    // Name what failed to load, so a red run says which file it was.
    const sentEvents = page.events.filter(event=>event.method==='Network.requestWillBeSent');
    const requestUrl = new Map(sentEvents.map(event=>[event.params.requestId,event.params.request?.url]));
    const eventIndex = new Map(page.events.map((event,index)=>[event,index]));
    const requestSent = new Map(sentEvents.map(event=>[event.params.requestId,{frameId:event.params.frameId,loaderId:event.params.loaderId,ts:event.params.timestamp,index:eventIndex.get(event)}]));
    // Each session reset reloads the battle iframe. The browser then cancels whatever the old
    // document still had in flight (an SFX fetch, a sprite page). Such a cancel says nothing
    // about whether the file loads, so it is torn-down, not failed. Every request carries the
    // loaderId of the document that sent it, and the frame reports each new document it commits
    // (Page.frameNavigated). So a request is torn down by a navigation when: it was canceled with
    // ERR_ABORTED; after it was sent, its frame committed a document with another loaderId; and it
    // was canceled between that navigation's start and 1 s after the commit. Any other failure,
    // canceled or not, stays critical. This holds however late the old document still sent the
    // request (on a slow CI box it keeps running well after frame.src changed).
    const topFrameId = sentEvents.find(event=>event.params.type==='Document')?.params.frameId;
    const navStart = new Map(sentEvents.filter(event=>event.params.type==='Document').map(event=>[event.params.loaderId||event.params.requestId,event.params.timestamp]));
    const commits = [];
    page.events.forEach((event,index)=>{
      if (event.method!=='Page.frameNavigated' || !event.params?.frame) return;
      // frameNavigated has no clock, so take the next stamped event as its time.
      let ts = null;
      for (let next=index+1; next<page.events.length && next<index+400; next++) {
        const stamp = page.events[next].params?.timestamp;
        if (Number.isFinite(stamp)) { ts = stamp; break; }
      }
      commits.push({frameId:event.params.frame.id,loaderId:event.params.frame.loaderId,index,ts,startTs:navStart.get(event.params.frame.loaderId)??null});
    });
    const docNavs = commits;
    const navFor = item=>{
      const sent = requestSent.get(item.requestId);
      if (!sent || !Number.isFinite(item.timestamp)) return null;
      return commits.find(nav=>nav.frameId===sent.frameId && nav.loaderId!==sent.loaderId && nav.index>sent.index && (!Number.isFinite(nav.startTs) || nav.startTs<=item.timestamp+0.05))||null;
    };
    const tornDownByNavigation = item=>{
      if (item.canceled!==true || item.errorText!=='net::ERR_ABORTED') return false;
      const nav = navFor(item);
      if (!nav) return false;
      const committed = Number.isFinite(nav.ts) ? nav.ts : (Number.isFinite(nav.startTs) ? nav.startTs+10 : null);
      return committed!==null && item.timestamp<=committed+1;
    };
    const describeFailure = item=>{
      const nav = navFor(item);
      const sent = requestSent.get(item.requestId);
      const from = nav && Number.isFinite(nav.startTs) ? nav.startTs : null;
      return {url:item.url,type:item.type,errorText:item.errorText,canceled:item.canceled,topFrame:!!sent&&sent.frameId===topFrameId,sentAfterNavMs:from!==null&&sent?Math.round((sent.ts-from)*1000):null,sinceNavMs:from!==null?Math.round((item.timestamp-from)*1000):null,navCommitMs:from!==null&&Number.isFinite(nav.ts)?Math.round((nav.ts-from)*1000):null};
    };
    run.networkFailures = page.events.filter(event=>event.method==='Network.loadingFailed').map(event=>({...event.params,url:requestUrl.get(event.params.requestId)||null}));
    run.navigationCancels = run.networkFailures.filter(item=>!(item.canceled===true && item.type==='Media') && tornDownByNavigation(item)).map(describeFailure);
    run.criticalNetworkFailures = run.networkFailures.filter(item=>!(item.canceled===true && item.type==='Media') && !tornDownByNavigation(item)).map(item=>({...item,...describeFailure(item)}));
    // Raw timing of every failed load and every document load, so a red run can be read back.
    run.loadFailureTrace = {topFrameId,docNavs,failures:run.networkFailures.map(item=>{
      const sentEvent = sentEvents.find(event=>event.params.requestId===item.requestId);
      return {url:item.url,type:item.type,errorText:item.errorText,canceled:item.canceled,requestId:item.requestId,loaderId:sentEvent?.params.loaderId??null,frameId:sentEvent?.params.frameId??null,sentTs:sentEvent?.params.timestamp??null,failedTs:item.timestamp,initiator:sentEvent?.params.initiator?.type??null,initiatorUrl:sentEvent?.params.initiator?.url??sentEvent?.params.initiator?.stack?.callFrames?.[0]?.url??null};
    })};
    run.qaErrors = await page.evaluate('window.__SKILL_TEST_QA__.errors');
    run.ok = run.actions.every(item=>item.ok) && run.lifecycle.muteUnmute?.ok===true && run.lifecycle.exit?.ok===true && run.lifecycle.ultimateNoVoice?.ok===true && run.afterReset.ready===true && run.afterReset.resetCount>=1 && run.exceptions.length===0 && run.criticalHttpErrors.length===0 && run.criticalNetworkFailures.length===0 && run.qaErrors.length===0;
    if (!run.ok) run.errors.push('Direct skill-test browser acceptance failed.');
  } catch (error) {
    run.ok=false;
    run.errors.push(String(error.stack||error));
    run.exceptions=page.events.filter(event=>event.method==='Runtime.exceptionThrown');
    try { await page.screenshot(resolve(out,name+'-failure.png')); run.screenshots.push(name+'-failure.png'); } catch {}
  } finally {
    await page.close();
  }
  return run;
}

export async function run() {
  const out=resolve('evidence/skill-test');
  mkdirSync(out,{recursive:true});
  const browser=await startBrowser();
  const targetBase=(process.env.SKILL_TEST_BASE_URL||browser.origin).replace(/\/+$/,'');
  const report={targetBase,scope:'Direct skill-test.html controller over real generated 6v6 battle runtime; six authored owners, 16 canonical actions plus Linh Đồng/Bạch Diện Skill→ATK aliases; fresh-frame cold-decode at 1x and warm-cache timing at 2x/3x on desktop/mobile, plus Reset. Audio timing uses WebAudio output timestamp scheduling and decoded-buffer envelope cues; no microphone/loopback acoustic measurement. Chromium only; not physical iPhone/iPad/Safari.',revision:process.env.GITHUB_SHA||'local',runs:[],ok:false};
  try {
    for (const viewport of [['desktop',1280,800,1],['mobile',390,844,2]]) {
      report.runs.push(await runViewport(browser,out,...viewport,targetBase));
      writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));
    }
    report.ok=report.runs.every(item=>item.ok);
    writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify({ok:report.ok,runs:report.runs.map(item=>({name:item.name,ok:item.ok,actions:item.actions.map(row=>({hero:row.hero,action:row.action,speed:row.speed,temperature:row.temperature,sessionIndex:row.sessionIndex,ok:row.ok,timingOk:row.timingOk,actionId:row.actionId,snapApproach:row.snapApproach,maxOffsetMs:row.timing?.visualCues?.length?Math.max(...row.timing.visualCues.map(c=>Math.abs(Number(c.visualSignedOffsetMs)||0))):null,visualOffsetsMs:(row.timing?.visualCues||[]).map(c=>Number.isFinite(Number(c.visualSignedOffsetMs))?Math.round(Number(c.visualSignedOffsetMs)):null),presentLagMs:(row.result?.evidence?.authoredAudioCues||[]).filter(e=>e?.actionId===row.actionId).map(e=>Number.isFinite(Number(e.presentLagMs))?Math.round(Number(e.presentLagMs)):null),retakes:row.retakes,leadInSkippedMs:(row.result?.evidence?.audioTiming||[]).filter(e=>e?.actionId===row.actionId||String(e?.actionId||'').startsWith(row.actionId+':')).map(e=>e.leadInSkippedMs??null),schedulerOffsetMs:row.timing?.cues?.length?Math.max(...row.timing.cues.map(c=>Math.abs(Number(c.signedCueOffsetMs)||0))):null,timingCount:row.timing?.count||0})),lifecycle:item.lifecycle,afterReset:item.afterReset,errors:item.errors,exceptions:item.exceptions?.length,httpErrors:item.httpErrors?.length,criticalHttpErrors:item.criticalHttpErrors?.length,networkFailures:item.networkFailures?.length,criticalNetworkFailures:item.criticalNetworkFailures?.length,criticalNetworkFailureList:(item.criticalNetworkFailures||[]).map(f=>({url:f.url,type:f.type,errorText:f.errorText,canceled:f.canceled,topFrame:f.topFrame,sentAfterNavMs:f.sentAfterNavMs,sinceNavMs:f.sinceNavMs,navCommitMs:f.navCommitMs})),navigationCancelList:item.navigationCancels||[],qaErrors:item.qaErrors?.length}))},null,2));
    if(!report.ok) process.exitCode=1;
  } finally {
    await browser.close();
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run();
