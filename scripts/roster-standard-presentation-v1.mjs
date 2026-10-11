import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
export const STANDARD_ACTION_MS=Object.freeze({basic:900,skill:900,ultimate:2700});
export function patchRosterStandard(input,runtime){
 if(input.includes('/* HV_ROSTER_STANDARD_V1 */'))return input;
 let s=input;
 const once=(a,b)=>{if(s.split(a).length!==2)throw Error('Roster pace anchor: '+a.slice(0,90));s=s.replace(a,()=>b);};
 const body=(name,next,edit)=>{const a=s.indexOf('function '+name+'('),b=s.indexOf('function '+next+'(',a+1);if(a<0||b<a)throw Error('Roster pace function '+name);s=s.slice(0,a)+edit(s.slice(a,b))+s.slice(b);};
 once('  async function performAction(actor, action, target) {','/* HV_ROSTER_STANDARD_V1 */\n'+runtime+'\n  async function performActionUnpaced(actor, action, target) {');
 once('  function setUnitState(unit, nextState, duration = 800) {', '  function setUnitState(unit, nextState, duration = 800) {\n    if(unit?._hvPace&&["attack","skill1","ultimate"].includes(nextState))unit._hvPace.castStarted=performance.now();');
 once('if(!await sleepVisualMilliseconds(action==="ultimate"?760:920,battleId))return;', 'if(!await sleepVisualMilliseconds(action==="ultimate"?760:920,battleId))return;\n      if(!await hvWaitCastEnd(actor,battleId))return;');
 const recovery=s.indexOf("phase1Trace?.marker('recovery',{actionId:phase1ActionId,position:{x:actor.x,y:actor.y}});");
 const returnStart=s.lastIndexOf('    if (actor.hp > 0) {',recovery);
 if(recovery<0||returnStart<0)throw Error('Roster pace recovery owner missing');
 s=s.slice(0,returnStart)+'    if(!await hvWaitCastEnd(actor,battleId))return;\n'+s.slice(returnStart);
 // Ordinary waits consume source milliseconds. Marker controllers already
 // compute wall milliseconds and use the existing skip-aware wall wait below.
 once('const scaled = milliseconds * EMBED_TIMING_SCALE;','const scaled = milliseconds * EMBED_TIMING_SCALE / hvPaceMotionFactor();');
 once('function sleepVisualMilliseconds(milliseconds, battleId = state.battleId) { return __hvSkipWait(Math.max(0, Number(milliseconds) || 0),battleId); }','function sleepVisualMilliseconds(milliseconds, battleId = state.battleId) { return __hvSkipWait(Math.max(0, Number(milliseconds) || 0)/hvPaceRate(),battleId); }');
 for(const hero of ['LinhDong','BachDien']){
  body('begin'+hero+'Action','wait'+hero+'Marker',b=>{
    // The audio scheduler executes before the authored clock is constructed.
    // Store the cast's immutable rate on info BEFORE scheduling the cue; both
    // WebAudio buffer playback and animation must read the same snapshot.
    const audio='void play'+hero+'Sfx(normalized,info);';
    if(b.split(audio).length!==2)throw Error('Roster S+ audio clock missing '+hero);
    let out=b.replace(audio,'info.playbackRate=hvPaceRate(actor,action);\\n  '+audio);
    const original='playbackRate:(typeof QA_SLOW_MOTION!=="undefined"&&QA_SLOW_MOTION)?0.05:([1,2,3].includes(Number(state.speed))?Number(state.speed):1),';
    if(out.split(original).length!==2)throw Error('Roster S+ animation clock missing '+hero);
    return out.replace(original,'playbackRate:info.playbackRate,');
  });
  body('wait'+hero+'Marker','emit'+hero+'Release',b=>b.replaceAll('sleepVisualMilliseconds(', '__hvSkipWait('));
  body('play'+hero+'Sfx','start'+hero+'Fx',b=>b.replace("sampleCue:'onset'","sampleCue:'onset',playbackRate:item.playbackRate||1"));
 }
 for(const [name,cap] of [['KyVan','KY_VAN'],['TieuPhong','TIEU_PHONG']]){
  body('begin'+name+'Action','wait'+name+'Marker',b=>b.replace('battleId,speed,target,','battleId,speed:speed*hvPaceFactor(actor,normalized),target,').replace('durationMs/speed','durationMs/(speed*hvPaceFactor(actor,normalized))').replace("{group:'combat',signal:info.abort.signal}","{group:'combat',signal:info.abort.signal,playbackRate:hvPaceFactor(actor,normalized)}"));
  const next=name==='KyVan'?'finishKyVanAction':'finishTieuPhongAction';
  body('wait'+name+'Marker',next,b=>b.replaceAll('sleepVisualMilliseconds(', '__hvSkipWait('));
 }
 // Lục Ảnh's source-time frame and FX owners already share this rate.
 once('function lucAnhPlaybackRate(){const v=Number(state?.speed)||1;return v===2||v===3?v:1;}', 'function lucAnhPlaybackRate(){return hvPaceRate();}');
 // Existing lucAnhDelayMs arguments are wall time; unwrap only wait calls.
 s=s.replace(/sleepVisualMilliseconds\(lucAnhDelayMs\(([^()]*(?:\([^()]*\)[^()]*)*)\),battleId\)/g,'sleepVisualMilliseconds($1,battleId)');
 body('waitThayMoAuthoredMarker','thayMoAuthoredTargetIds',b=>b.replace('at-(performance.now()-item.started)','at-(performance.now()-item.started)*hvPaceRate(getUnit(item.actorId))'));
 once('const item={visualAction,action,targetId:', 'const item={actorId:actor.id,visualAction,action,targetId:');
 body('drawThayMoAuthoredHero','drawThayMoAuthoredSkill1Fx',b=>b.replace('const e=Math.max(0,time-item.started);','const e=Math.max(0,time-item.started)*hvPaceRate(unit);'));
 body('drawThayMoAuthoredFx','drawThayMoIdleQa',b=>b.replace('const e=Math.max(0,time-item.started);','const e=Math.max(0,time-item.started)*hvPaceRate(actor);'));
 body('drawDinhLoiHero','startDinhLoiFx',b=>b.replace('const frame=key===',"const pace=['attack','skill1','ultimate'].includes(key)&&typeof hvPaceRate==='function'?hvPaceRate(unit):1;\n    const pacedElapsed=elapsed*pace;\n    const frame=key===").replace('Math.floor(elapsed/Math.max(1,duration)','Math.floor(pacedElapsed/Math.max(1,duration)'));
 body('startDinhLoiFx','drawDinhLoiFx',b=>b.replace('duration:combatVfxMs(duration)','duration:combatVfxMs(duration)/hvPaceRate(actor)'));
 body('drawOngPhoGifHero','drawGeneratedHero',b=>b.replaceAll('const elapsed = Math.max(0, performance.now() - unit.stateStarted);','const elapsed = Math.max(0, performance.now() - unit.stateStarted)*hvPaceRate(unit);'));
 // Future audio cues use the same conversion as the visual wait. The buffer
 // owner accounts for the playback rate when offsetting authored silence.
 once("    const event=eventOverride||(action==='ultimate'?'ultimate':action==='skill'?'skill':'basic');","    const rate=hvPaceRate(actor,action);\n    cuePerformanceMs=performance.now()+Math.max(0,cuePerformanceMs-performance.now())/rate;\n    const event=eventOverride||(action==='ultimate'?'ultimate':action==='skill'?'skill':'basic');");
 once("{group:'combat',signal,cuePerformanceMs,sampleCue,actionId:item.actionId,cue}","{group:'combat',signal,cuePerformanceMs,sampleCue,actionId:item.actionId,cue,playbackRate:rate}");
 // Remove the pre-scaled portion of these future cue expressions: the shared
 // scheduler above converts the complete source-time offset exactly once.
 s=s.replace(/__hvOngPho(\w+)AudioStart\+dashDelay\+motionDuration\(dashMs\)/g,'__hvOngPho$1AudioStart+dashDelay+dashMs');
 s=s.replace('__hvOngPhoUltAudioStart+dashStartAt+motionDuration(dashEndAt-dashStartAt)','__hvOngPhoUltAudioStart+dashStartAt+(dashEndAt-dashStartAt)');
 s=s.replace('performance.now()+lucAnhDelayMs(LUC_ANH_SPATIAL.timing.basic.projectileTravel),"release:first-vfx"','performance.now()+LUC_ANH_SPATIAL.timing.basic.projectileTravel,"release:first-vfx"');
 return s;
}
export function installRosterStandard(root){const p=join(root,'dist/battle.html');writeFileSync(p,patchRosterStandard(readFileSync(p,'utf8'),readFileSync(join(root,'src/runtime/roster-standard-presentation.js'),'utf8')));}
