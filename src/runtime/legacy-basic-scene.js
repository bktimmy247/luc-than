// Painted basic attacks for the heroes that still run on their own battle code (Bach Dien, Be An, Co Nuong ...; owner
// 24/12/2026: "e lam atk cac tuong con lai"). Data: assets/characters/<slug>/basic-scene.json (LEGACY_BASIC_SCENES, made by
// scripts/hero/atk-scene/install.mjs). Only the drawing and the timing of the BASIC change here: the combat engine resolves
// the same action, with the same number of contacts, and every other state of the hero stays with its own runtime.
var legacySceneCast={
 deferBeAn:{contacts:2,hit:(e,a,c,t,i)=>e.resolveBeAnImpact(a,c,t,i),end:(e,a,c)=>e.finishBeAnCast(a,c),memory:'sealCast'},
 deferCoNuong:{contacts:12,hit:(e,a,c,t,i)=>e.resolveCoNuongImpact(a,c,t,i),end:(e,a,c)=>e.finishCoNuongCast(a,c),memory:'harpCast'},
 deferHongThuong:{contacts:3,hit:(e,a,c,t,i)=>e.resolveHongThuongHit(a,c,t,i),end:(e,a,c)=>e.finishHongThuongCast(a,c),memory:'spearCast'}
};
function legacySceneDef(u){return u&&typeof LEGACY_BASIC_SCENES!=='undefined'&&LEGACY_BASIC_SCENES[u.sourceId]||null;}
function legacySceneTakes(actor,action){return (action==='basic'||action==='atk')&&!!legacySceneDef(actor);}
// Opens the painted scene of `actor` on the first target (the others get the same blow, one drawing each).
// hit(i) plays the cues of beat i and resolves on its marker, done() on the last frame, close() always puts him back home.
// Each of them answers false once the battle has moved on.
async function openLegacyScene(actor,targetIds,battleId){
 const def=legacySceneDef(actor),kind='basic',spec=def.battle.actions.basic,speed=authoredSpeed();
 const info={actor,def,spec,kind,battleId,speed,start:0,targets:targetIds.slice(),plan:null,abort:new AbortController()};
 const current=()=>state.battleId===battleId&&!info.abort.signal.aborted;
 const wait=async at=>{while(current()){if(__hvIsSkipping())return true;const left=vfxClockWall(info.clock,at)-(performance.now()-info.start);if(left<=0)return true;if(!await sleepVisualMilliseconds(Math.min(40,left),battleId))return false;}return false;};
 const sc=authoredSceneData(spec.scene.src),duration=Math.max(spec.recovery,spec.vfxEnd);let home=null;
 const close=()=>{
  if(info.abort.signal.aborted)return;
  if(home&&state.battleId===battleId){actor.x=home.x;actor.y=home.y;}
  info.abort.abort();authoredActions.delete(info);
  if(authoredMotions.get(actor.id)?.start===info.start)authoredMotions.delete(actor.id);
 };
 if(!__hvIsSkipping()){
  await Promise.race([sc.promise,new Promise(r=>setTimeout(r,2500))]);
  await awaitAuthoredClips(def,[spec.scene.vfx,...(spec.scene.clips||[])],battleId);
  // long sheets are split over several pages: have every page the poses use decoded before the first frame
  const poses=(sc.data?.frames||[]).map(f=>authoredPage(def,f[1],Math.floor(f[2]/(def.clips[f[1]]?.pageFrames||1))));
  for(let i=0;i<50&&current()&&poses.some(im=>im&&!authoredReady(im));i++)await new Promise(r=>setTimeout(r,40));
  if(state.sound)await Promise.all((spec.sfx||[]).map(s=>window.HonVietSfx?.prepare?.(s.cue,{signal:info.abort.signal,timeoutMs:3000})));
 }
 if(current()){
  info.scenic=authoredScenePlan(info);home=info.scenic&&info.scenic.home;
  info.clock=makeVfxClock('legacy-basic-scene',kind,spec.release,duration,speed,duration-spec.release,null);
  info.clock.duration=info.clock.original;info.clock.rate=1; // the scene is painted for its own length, like every other painted basic
  info.start=performance.now();authoredActions.add(info);
  authoredMotions.set(actor.id,{kind,start:info.start,speed,duration,clock:info.clock,scenic:info.scenic?info:null,legacyScene:true});
  setUnitState(actor,'attack',duration/speed);
 }
 return {hits:spec.hits.length,close,done:()=>current()?wait(duration):Promise.resolve(false),hit:async hit=>{
  if(!current())return false;
  const cues=(spec.sfx||[]).filter(s=>s.hit==null||Number(s.hit)===hit).sort((a,b)=>(Number(b.lead)||0)-(Number(a.lead)||0));
  for(const s of cues){if(!await wait(Math.max(0,spec.hits[hit]-(Number(s.lead)||0))))return false;authoredPlay(s.cue,info.abort.signal,info.clock.rate);}
  if(!await wait(spec.hits[hit]))return false;
  if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'legacy-scene-hit',hit,at:performance.now()});
  if(info.scenic)authoredSceneImpact(info,hit);
  return true;
 }};
}
async function performLegacySceneBasic(actor,target,e,battleId){
 const def=legacySceneDef(actor),before=beginActionDamageTotal(actor),rule=legacySceneCast[def.cast]||null;
 state.locked=true;state.selectedAction='basic';clearTargets();updateActorHud(actor);
 const legal=e.targets(actor.id,'basic').filter(Boolean),aim=legal.find(u=>u.id===target?.id)||legal[0];
 const title=globalThis.SPLUS42?.catalog?.find(h=>h.id===actor.sourceId)?.actions?.basic?.name||'basic';
 setStatus(actor.name+' · '+title);dom.phaseLabel.textContent=title;
 const trace=window.__HV_BATTLE_PHASE1_TRACE,presentationId=battleId+':'+def.slug+':'+state.actionCount+':'+actor.id;
 trace?.begin({actionId:presentationId,roundId:state.round,actorId:actor.id,targetIds:aim?[aim.id]:[],skillId:'basic',position:{x:actor.x,y:actor.y}});
 const present=fn=>{const totals=new Map();splusPresentation=totals;try{return fn();}finally{flushSplusPresentation();splusPresentation=null;updateTeamCounters();splusStateView();}};
 let cast=null,ended=false,done=false,scene=null;
 const end=()=>{if(ended||!cast?.ok)return;ended=true;if(rule)present(()=>rule.end(e,actor.id,cast.castId));};
 const strike=(hit,hits)=>{
  trace?.marker('impact',{actionId:presentationId,hit,targetId:aim?.id||null});
  present(()=>{
   if(!rule){if(hit===hits-1)cast=e.act(actor.id,'basic',aim?.id);return;} // one contact: it lands with the last, heaviest blow
   if(!cast){cast=e.act(actor.id,'basic',aim?.id,{[def.cast]:true});if(cast.ok)cast.ids=(cast.targetIds||e.unit(actor.id)?.splus?.memory?.[rule.memory]?.targets||[aim?.id]).slice();}
   if(!cast.ok)return;
   const from=Math.floor(hit*rule.contacts/hits),to=Math.floor((hit+1)*rule.contacts/hits);
   for(let i=from;i<to;i++)for(const id of cast.ids)rule.hit(e,actor.id,cast.castId,id,i);
  });
 };
 try{
  if(!aim)return;
  scene=await openLegacyScene(actor,[aim.id],battleId);
  for(let hit=0;hit<scene.hits;hit++){if(!await scene.hit(hit))return;strike(hit,scene.hits);}
  (typeof deathHold!=='undefined')&&deathHold.release();end();
  if(!await scene.done())return;
  scene.close();
  if(cast?.ok){state.actionCount++;state.actionBreakdown.basic=(state.actionBreakdown.basic||0)+1;const rec=intelUnit(actor);if(rec)rec.actions++;addLog(actor.name+' · '+title);}
  updateTeamCounters();splusStateView();updateActorHud(actor);
  finishActionDamageTotal(before);
  setUnitState(actor,'idle',800);state.currentId=null;state.locked=false;
  trace?.marker('recovery',{actionId:presentationId,position:{x:actor.x,y:actor.y}});trace?.complete({actionId:presentationId,position:{x:actor.x,y:actor.y}});
  if(battleHasWinner()){if(!await waitForDefeatExit(battleId))return;if(checkBattleEnd()){splusStateView();return;}}
  done=true;void advanceTurn();
 }finally{
  scene?.close();
  if(state.battleId===battleId){end();if(!done&&state.locked&&state.currentId===actor.id){state.currentId=null;state.locked=false;if(!battleHasWinner())void advanceTurn();}}
 }
}
// Called by drawUnit before a legacy hero paints itself. True = everything about this unit is on the canvas.
var legacyScenePass=false;
function drawLegacySceneUnit(ctx,u,time){
 if(legacyScenePass||!authoredActions.size||isAuthoredHero(u)||authoredBodyOnlyPass)return false;
 const m=authoredMotions.get(u.id);
 if(m?.legacyScene&&m.scenic&&authoredSceneLive(m.scenic)&&m.scenic.scenic.age!=null){
  const sc=m.scenic.scenic;if(!sc.far){authoredSceneLayer(ctx,m.scenic,'mid');drawAuthoredSceneBody(ctx,m.scenic);}
  if(u.hp>0)drawUnitHud(ctx,Object.assign(Object.create(u),{y:u.y-Math.min(sc.lift||0,authoredBodyHeight(u)*.35)}),time,1);
  return true;
 }
 // a hero on his own battle code who is the one being hit: same back layer and same press as every other victim
 drawAuthoredSceneBack(ctx,u);
 const sq=authoredScenePress(u);if(!sq)return false;
 legacyScenePass=authoredBodyOnlyPass=true;ctx.save();
 try{
  ctx.translate(u.x+sq.dx,u.y+(sq.dy||0));if(sq.rot){const hh=authoredBodyHeight(u)*.5;ctx.translate(0,-hh);ctx.rotate(sq.rot);ctx.translate(0,hh);}
  ctx.transform(1,0,sq.sk,1,0,0);ctx.scale(sq.sx,sq.sy);ctx.translate(-u.x,-u.y);drawUnit(ctx,u,time);
 }finally{ctx.restore();legacyScenePass=authoredBodyOnlyPass=false;}
 if(u.hp>0)drawUnitHud(ctx,u,time,1);
 return true;
}
