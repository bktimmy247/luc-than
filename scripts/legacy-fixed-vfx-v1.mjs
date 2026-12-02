import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Applied last: earlier installers own the legacy action and audio anchors.
export function patchLegacyFixedVfx(input){
 let s=input;
 const once=(a,b,label)=>{const n=s.split(a).length-1;if(n!==1)throw Error(`Fixed VFX anchor ${label}: ${n}`);s=s.replace(a,()=>b);};
 if(s.includes('  const COMBAT_VFX_TIME_SCALE = 0.74;')) once('  const COMBAT_VFX_TIME_SCALE = 0.74;\n  const combatVfxMs = milliseconds => Math.max(1, Math.round((Number(milliseconds) || 0) * COMBAT_VFX_TIME_SCALE));', '  const combatVfxMs = milliseconds => Math.max(1, Math.round(Number(milliseconds) || 0));', 'remove legacy scale');
 once('duration:combatVfxMs(duration)};}\n  /* HV_ENEMY_VFX_DIRECTION_V1 */','duration:Math.max(1,duration)};}\n  /* HV_ENEMY_VFX_DIRECTION_V1 */','dinh effect duration');
 once('team:actor?.team,started:performance.now(),duration:combatVfxMs(duration)});}', 'team:actor?.team,started:performance.now(),duration:Math.max(1,duration)});}', 'luc effect duration');
 const helper=`  function beginLegacyFixedVfx(actor,hero,action,lead,sourceDuration){
    const clock=makeVfxClock(hero,action,lead,lead+sourceDuration,Number(state.speed)||1);
    const item={clock,started:performance.now(),lead,sourceDuration};actor._legacyFixedVfx=item;return item;
  }
  async function waitLegacyFixedVfx(item,sourceTime,battleId){
    return sleepVisualMilliseconds(Math.max(0,vfxClockWall(item.clock,sourceTime)-(performance.now()-item.started)),battleId);
  }
  function legacyFixedDuration(item,sourceDuration){return sourceDuration/item.clock.rate;}
  function legacyFixedAge(unit,time){const item=unit._legacyFixedVfx;return item?vfxClockAge(item.clock,Math.max(0,time-item.started)):null;}
`;
 once('  let dinhLoiFx=null;',helper+'  let dinhLoiFx=null;','legacy helper');
 once('const elapsed=key==="idle"?time:Math.max(0,time-(unit.stateStarted||time));\n    const frame=key==="idle"?dinhLoiFrame(time,true)', 'const elapsed=key==="idle"?time:((["attack","ultimate"].includes(key)?legacyFixedAge(unit,time):null)??Math.max(0,time-(unit.stateStarted||time)));\n    const frame=key==="idle"?dinhLoiFrame(time,true)','dinh body');
 once('elapsed=rawElapsed*(unit.hp<=0?(unit.defeatFallPlaybackRate||lucAnhPlaybackRate()):lucAnhPlaybackRate()),frame=lucAnhFrame(key,elapsed,loop);','elapsed=(unit.hp>0&&["attack","skill1","ultimate"].includes(key)?legacyFixedAge(unit,time):null)??rawElapsed*(unit.hp<=0?(unit.defeatFallPlaybackRate||lucAnhPlaybackRate()):lucAnhPlaybackRate()),frame=lucAnhFrame(key,elapsed,loop);','luc body');
 const start=s.indexOf('    if(usesLucAnh){\n',s.indexOf('async function performAction('));
 const end=s.indexOf('    } else if (usesBachDien) {',start);
 if(start<0||end<0)throw Error('Fixed VFX action boundaries missing');
 const replacement=`    if(usesLucAnh){
      if(!await __hvSkillMovement.approach(actor,action,target,battleId))return;
      if(action==='ultimate'){setStatus(actor.name+' khai Độc Vân Phủ Thế');window.__playLucAnhUltimateVoiceGuaranteed?.();if(!await sleep(LUC_ANH_SPATIAL.timing.ultimate.voiceLead,battleId))return;}
      const lead=action==='basic'?460:action==='skill'?520:LUC_ANH_SPATIAL.timing.basic.projectileTravel;
      const source=action==='basic'?890:action==='skill'?980:LUC_ANH_SPATIAL.timing.ultimate.vfxDuration;
      const contact=action==='basic'?470:action==='skill'?390:LUC_ANH_SPATIAL.timing.ultimate.impactHold;
      const item=beginLegacyFixedVfx(actor,'luc-anh',action,lead,source);
      setUnitState(actor,action==='basic'?'attack':action==='skill'?'skill1':'ultimate',lead+source);
      void __hvScheduleAuthoredSfx(actor,action,item.started+vfxClockWall(item.clock,lead),'release:first-vfx',phase1ActionId,__hvActionAssets?.signal||null,'onset');
      if(!await waitLegacyFixedVfx(item,lead,battleId))return;
      startLucAnhFx(action==='basic'?'basicProjectile':action==='skill'?'skill1Vfx':'ultimateVfx',actor,action==='basic'?target:null,legacyFixedDuration(item,action==='basic'?contact:source));
      if(!await waitLegacyFixedVfx(item,lead+contact,battleId))return;
      if(action==='basic')startLucAnhFx('basicImpact',actor,target,legacyFixedDuration(item,source-contact));
    } else if(usesDinhLoi){
      const destination=referenceCombatAnchor(actor,target,action),move=action==='basic'?TIMING.approach:dinhLoiCastMoveMs;
      setUnitState(actor,'run',move);if(!await tweenUnit(actor,destination.x,destination.y,move,battleId))return;
      const lead=action==='basic'?1550:1250,contact=action==='basic'?650:1900,tail=action==='basic'?800:850;
      const item=beginLegacyFixedVfx(actor,'dinh-loi',action,lead,contact+tail);
      setUnitState(actor,action==='basic'?'attack':'ultimate',DINH_LOI_ACTION_MS);
      void __hvScheduleAuthoredSfx(actor,action,item.started+vfxClockWall(item.clock,lead),'release:first-vfx',phase1ActionId,__hvActionAssets?.signal||null,'onset');
      if(!await waitLegacyFixedVfx(item,lead,battleId))return;
      startDinhLoiFx(action==='basic'?'basicProjectile':'ultimateVfx',actor,action==='basic'?target:null,legacyFixedDuration(item,contact));
      if(!await waitLegacyFixedVfx(item,lead+contact,battleId))return;
      startDinhLoiFx(action==='basic'?'basicImpact':'ultimateImpact',actor,action==='basic'?target:null,legacyFixedDuration(item,tail));
`;
 s=s.slice(0,start)+replacement+s.slice(end);
 once('const hitStop = usesLinhDong || usesBachDien ? 0 :', 'const hitStop = usesLinhDong || usesBachDien || usesDinhLoi || usesLucAnh || usesThayMoAuthored ? 0 :','special hitstop');
 once('    } else if (usesDinhLoi) {\n      if(!await sleepVisualMilliseconds(action==="ultimate"?760:920,battleId))return;', `    } else if (usesLucAnh) {
      const item=actor._legacyFixedVfx;if(item&&!await waitLegacyFixedVfx(item,item.lead+item.sourceDuration,battleId))return;delete actor._legacyFixedVfx;
    } else if (usesDinhLoi) {
      const item=actor._legacyFixedVfx;if(item&&!await waitLegacyFixedVfx(item,item.lead+item.sourceDuration,battleId))return;delete actor._legacyFixedVfx;`, 'legacy recovery');
 once('      playActionSound(actor, action);\n      if (!await sleep(TIMING.windup, battleId)) return;\n      actor.stateStarted = performance.now();', '      if (!await sleep(TIMING.windup, battleId)) return;\n      playActionSound(actor, action);\n      actor.stateStarted = performance.now();', 'common release sound');
 // S+ fallback shares launchWeaponEffect with legacy, so it must create and
 // finish the same phase instead of dereferencing an absent phase or skipping its tail.
 once('    const releaseDuration=weaponFlightDuration(actor);\n    setUnitState(actor,\'attack\',TIMING.windup+releaseDuration);', '    const releaseDuration=weaponFlightDuration(actor);\n    actor._commonVfxPhase=commonVfxPhase(actor.sourceId||actor.id,action,releaseDuration,actor.weapon===\'bow\'&&action===\'ultimate\'?4:0,REDUCED_MOTION);\n    setUnitState(actor,\'attack\',TIMING.windup+releaseDuration);', 'splus fallback phase');
 once('    playActionSound(actor,action);\n    if(!await sleep(TIMING.windup,battleId))return;\n    presentationTrace?.marker(\'release\',{actionId:presentationId});', '    if(!await sleep(TIMING.windup,battleId))return;\n    playActionSound(actor,action);\n    actor.stateStarted=performance.now();actor.stateDuration=actor._commonVfxPhase.duration;\n    presentationTrace?.marker(\'release\',{actionId:presentationId});', 'splus fallback release');
 once('    const origin=fallbackPresentation?.origin||{x:actor.baseX,y:actor.baseY};', '    if(actor._commonVfxPhase&&!await sleepVisualMilliseconds(actor._commonVfxPhase.hitStop+actor._commonVfxPhase.impactHold,battleId))return;\n    delete actor._commonVfxPhase;\n    const origin=fallbackPresentation?.origin||{x:actor.baseX,y:actor.baseY};', 'splus fallback tail');
 once('    if(actor._hvAssetLease===__hvSplusAssets)delete actor._hvAssetLease;', '    delete actor._commonVfxPhase;\n    if(actor._hvAssetLease===__hvSplusAssets)delete actor._hvAssetLease;', 'splus fallback cleanup');
 once('startLinhDongFx(info.action,getUnit(info.actorId),getUnit(info.targetId),info);return true;', 'startLinhDongFx(info.action,getUnit(info.actorId),getUnit(info.targetId),info);if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:info.actorId,hero:"linh-dong",kind:info.action,marker:"release",at:performance.now()});return true;', 'linh proof release');
 once('function finishLinhDongAction(info){\n  if(!info)return;', 'function finishLinhDongAction(info){\n  if(!info)return;\n  if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:info.actorId,hero:"linh-dong",kind:info.action,marker:"vfx-end",at:performance.now()});', 'linh proof end');
 // Bạch Diện has its own S+ bridge: its renderer and markers must share the
 // same two-phase clock as the canonical branch, including the 900ms override.
 once('  info.assetSignal=actor._hvAssetLease?.signal;\n  void playBachDienSfx(normalized,info);', '  info.phase=makeVfxClock("bach-dien",normalized==="atk"?"basic":"ultimate",timeline.releaseMs,timeline.recoveryEndMs,info.playbackRate);\n  info.assetSignal=actor._hvAssetLease?.signal;\n  void playBachDienSfx(normalized,info);', 'bach clock');
 once('const elapsed=info.clock.advance(Math.max(0,performance.now()-info.startedAt)*(info.playbackRate||1));\n    const remaining=targetMs-elapsed;', 'const wall=Math.max(0,performance.now()-info.startedAt);\n    const elapsed=info.clock.advance(vfxClockAge(info.phase,wall));\n    const remaining=vfxClockWall(info.phase,targetMs)-wall;', 'bach marker');
 once('Math.min(remaining/(info.playbackRate||1),40)', 'Math.min(remaining,40)', 'bach marker wait');
 once('startedAt:info?.startedAt??performance.now(),playbackRate:info?.playbackRate||1,releaseMs:timeline.releaseMs', 'startedAt:info?.startedAt??performance.now(),phase:info?.phase||makeVfxClock("bach-dien",normalized==="atk"?"basic":"ultimate",timeline.releaseMs,timeline.recoveryEndMs,1),releaseMs:timeline.releaseMs', 'bach renderer phase');
 once('fx.clock.advance(Math.max(0,performance.now()-fx.startedAt)*(fx.playbackRate||1))', 'fx.clock.advance(vfxClockAge(fx.phase,Math.max(0,performance.now()-fx.startedAt)))', 'bach renderer clock');
 once("const vfxDuration=fx.kind==='atkVfx'?Math.min(560,Math.max(1,fx.recoveryEndMs-fx.releaseMs)):combatVfxMs(sourceVfxDuration);", 'const vfxDuration=Math.max(1,fx.recoveryEndMs-fx.releaseMs);', 'bach renderer duration');
 return s;
}
export function installLegacyFixedVfx(root){const p=join(root,'dist','battle.html');writeFileSync(p,patchLegacyFixedVfx(readFileSync(p,'utf8')));}
