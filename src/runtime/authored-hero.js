// Shared battle presentation for every hero described by assets/characters/<slug>/hero.json.
// Injected once into the battle closure by scripts/authored-hero-install.mjs together with
// AUTHORED_HEROES (sourceId -> descriptor). The combat domain alone decides damage/statuses;
// this file only schedules animation, VFX and SFX on the engine's markers.
//
// Lessons baked in (do not regress):
//  * Atlases go through the battle-wide cache (window.__HV_NATIVE_ATLAS_CACHE) with its decoded
//    byte budget. A private 3-page LRU re-created Image objects every frame and made heroes vanish.
//  * Every SFX cue of every authored hero on the field is decoded once per battle before it can
//    be needed; play() then never waits on the network, so maxDelayMs cannot expire the cue.
//  * Clip pages needed by an action are decoded before the engine resolves the action.
// var + function declarations only: earlier battle code may call these hooks (reset, config,
// draw) before this block runs, and a const would throw from its temporal dead zone.
var authoredMotions=new Map(),authoredActions=new Set(),authoredBursts=[],authoredWarmBattles=new Set();
function isAuthoredHero(u){return !!(u&&AUTHORED_HEROES&&AUTHORED_HEROES[u.sourceId]);}
function authoredDef(u){return u&&AUTHORED_HEROES&&AUTHORED_HEROES[u.sourceId]||null;}
// Some action clips were rendered from a slightly wider camera than the idle one, so the hero shrank during the
// action (Lăng Vân: idle 193 px tall, basic 174 px, ultimate 170 px — the owner saw the ultimate "bé hơn bình thường").
// runtime-meta may carry `scaleFix` per clip to cancel that; 1 means "same as idle".
function authoredClipFix(def,kind){
 const c=def&&def.clips?def.clips[kind]:null;
 const f=Number(c?.scaleFix);
 return Number.isFinite(f)&&f>0?f:1;
}
function authoredSpeed(){return Math.max(1,Math.min(3,Number(state.speed)||1));}
function authoredCache(){return window.__HV_NATIVE_ATLAS_CACHE||null;}
function authoredPage(def,key,index,pageOverride,clipOverride){
 const c=clipOverride||def.clips[key],p=pageOverride||(c&&c.pages[index]);if(!p)return null;
 const cache=authoredCache();
 if(!cache){let im=authoredPage.fallback.get(p.src);if(!im){im=new Image();im.decoding='async';im.src=p.src;authoredPage.fallback.set(p.src,im);}return im;}
 return cache.ensure('authored:'+p.src,{src:p.src,cols:p.cols,rows:p.rows,cellW:c.cellW,cellH:c.cellH,atlasWidth:p.atlasWidth,atlasHeight:p.atlasHeight});
}
authoredPage.fallback=new Map();
function authoredReady(im){return !!(im&&im.complete&&im.naturalWidth);}
// Owner 2026-10-24: six full idle pages (~39 MiB) plus the action pages do not fit the ~44.7 MiB an iPhone gives
// decoded images, so idle pages were evicted and re-decoded while the heroes stood there - the flicker. Every idle
// clip now ships a half-size page as well (`lite`); a phone draws a hero at ~40 px, so it uses that one and scales it
// back up at draw time. Desktop keeps the full page, so nothing looks softer there.
function authoredSprite(ctx,def,key,frame,x,y,scale,mirror,opts={}){
 const c=def.clips[key];if(!c)return false;
 frame=Math.max(0,Math.min(c.frames-1,Math.floor(frame)));
 const pageIndex=Math.floor(frame/c.pageFrames),page=c.pages[pageIndex],local=frame-pageIndex*c.pageFrames;
 if(c.pages.length>1)authoredPage(def,key,(pageIndex+1)%c.pages.length,undefined,c);
 const image=authoredPage(def,key,pageIndex,page,c);if(!authoredReady(image))return false;
 ctx.save();ctx.translate(x,y);if(opts.rotate)ctx.rotate(opts.rotate);ctx.scale(mirror?-scale:scale,scale);
 if(c.blend)ctx.globalCompositeOperation=c.blend;if(opts.alpha!=null)ctx.globalAlpha*=opts.alpha;
 if(Number.isFinite(opts.clipRight)){ctx.beginPath();ctx.rect(-c.pivot,-c.foot,Math.max(0,Math.min(c.cellW,opts.clipRight)),c.cellH);ctx.clip();}
 ctx.drawImage(image,local%page.cols*c.cellW,Math.floor(local/page.cols)*c.cellH,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);
 ctx.restore();return true;
}
function authoredScale(u){return typeof battleCharacterScale==='function'&&typeof battleCharacterDepthScale==='function'?battleCharacterScale(u)*battleCharacterDepthScale(u):(innerWidth<600?.34:.74)*(.83+((u.baseY??u.homeAnchor?.y??u.y)-290)/1500);}
function authoredBodyHeight(u){
 try{if(typeof battleCharacterBody==='function'){const b=battleCharacterBody(u);if(b&&b.height>0)return b.height;}}catch(_){}
 const d=authoredDef(u);return d?d.clips.idle.body*authoredScale(u):120*authoredScale(u);
}
function authoredFacing(u){return u.team===TEAM_ENEMY?-1:1;}
function authoredHoverOffset(u,hover,elapsed,duration){
 if(!hover)return 0;
 const h=authoredBodyHeight(u),rise=Math.min(1,Math.max(0,elapsed/(Number(hover.riseMs)||1200))),drop=Math.min(1,Math.max(0,(duration-elapsed)/(Number(hover.landMs)||350)));
 const top=(typeof view!=='undefined'&&view.scale>0)?Math.max(0,-view.offsetY/view.scale):0;
 // Keep the whole body inside the visible world: a target in the top row cannot
 // accommodate two full body heights without the hovering actor disappearing.
 const visibleMax=Math.max(0,u.y-top-h*1.15);
 return Math.min(h*(Number(hover.height)||0)*Math.min(rise,drop),visibleMax);
}
// Decode everything the side can need before it is needed: idle/hit/fall pages and all SFX cues.
function warmAuthoredBattle(){
 const battleId=state.battleId;if(authoredWarmBattles.has(battleId))return;authoredWarmBattles.add(battleId);
 const defs=[...new Set(units.filter(isAuthoredHero).map(u=>u.sourceId))].map(id=>AUTHORED_HEROES[id]);
 for(const d of defs)authoredPage(d,'idle',0);
 const cues=[...new Set(defs.flatMap(d=>d.sfxCues))];
 for(const cue of cues)void window.HonVietSfx?.prepare?.(cue,{timeoutMs:8000});
 window.__HV_AUTHORED_WARM={battleId,heroes:defs.map(d=>d.id),cues};
}
async function awaitAuthoredClips(def,keys,battleId,timeoutMs=4000){
 const started=performance.now();
 while(state.battleId===battleId){
  let ready=true;
  for(const key of keys){const c=def.clips[key];if(!c)continue;for(let i=0;i<Math.min(2,c.pages.length);i++)if(!authoredReady(authoredPage(def,key,i)))ready=false;}
  if(ready)return true;
  if(performance.now()-started>timeoutMs){window.__HV_AUTHORED_LAST_TIMEOUT={hero:def.id,keys,at:Date.now()};return true;}
  await new Promise(r=>setTimeout(r,40));
 }
 return false;
}
function authoredPlay(cue,signal,speed){
 if(!cue||!state.sound||__hvIsSkipping())return;
 void window.HonVietSfx?.play(cue,{group:'combat',signal,playbackRate:speed,maxDelayMs:600});
}
function authoredHeroFallMs(u){const d=authoredDef(u),c=d?.clips['fall-die'];return c?c.durationMs/Math.max(1,Number(d.battle.reactions?.tempo)||2):1600;}
function authoredClipProgress(def,m,elapsed){
 const c=def.clips[m.kind]||def.clips.idle;
 let progress=elapsed/(c.durationMs||1);
 if(m.kind==='ultimate'&&m.clock&&typeof vfxClockWall==='function'&&Number.isFinite(c.durationMs)){
  const total=vfxClockWall(m.clock,c.durationMs);
  if(Number.isFinite(total)&&total>1)progress=vfxClockWall(m.clock,Math.min(elapsed,c.durationMs))/total;
 }
 return progress;
}
// Owner 02/12/2026 (Hoả Tinh Lân): "nhảy lên cao chút phải cao gấp 2 lần địch thì lúc nện xuống mới uy lực".
// hero.json battle.actions.<kind>.jump = {from,peak,hold,land,heightTargets}: frame indices of the clip.
// The sprite rises fast (ease-out) from `from` to `peak`, floats until `hold`, then slams straight down
// (ease-in) so the feet touch the ground exactly when frame `land` (the punch-down) appears.
// Peak height = heightTargets x the battle body height of the struck enemy (min 2.0x).
function authoredJumpLift(j,fp){
 if(!j)return 0;const from=+j.from,peak=+j.peak,hold=+j.hold,land=+j.land;
 if(!(fp>from)||fp>=land)return 0;
 if(fp<peak){const p=(fp-from)/(peak-from);return 1-(1-p)*(1-p);}
 if(fp<hold)return 1;
 const p=(fp-hold)/(land-hold);return 1-p*p;
}
function authoredJumpOffset(def,m,elapsed,target){
 const j=def.battle.actions?.[m.kind]?.jump;if(!j)return 0;
 const c=def.clips[m.kind];if(!c)return 0;
 const lift=authoredJumpLift(j,authoredClipProgress(def,m,elapsed)*c.frames);if(lift<=0)return 0;
 const th=target?authoredBodyHeight(target):authoredBodyHeight(m.actor||{});
 return lift*Math.max(2,Number(j.heightTargets)||2)*th;
}
function authoredBodyFrame(def,m,elapsed){
 const c=def.clips[m.kind]||def.clips.idle;
 let progress=elapsed/(c.durationMs||1);
 // Owner 30/11/2026 (Hoả Tinh Lân): with a VFX clock the fixed phase squeezes the
 // post-release frames (rate ~2.07x at x1), so the punch-down and the explosion tail
 // flashed by in ~110ms while the lead-in crawled at 279ms — 6 of 18 frames never
 // landed. Stretch the ULTIMATE clip uniformly across the motion's own wall time
 // instead: every frame keeps an equal share, all 18 always play, and the hit/shake
 // markers (mapped by the same clock) stay on the punch frame.
 if(m.kind==='ultimate'&&m.clock&&typeof vfxClockWall==='function'&&Number.isFinite(c.durationMs)){
  const total=vfxClockWall(m.clock,c.durationMs);
  if(Number.isFinite(total)&&total>1)progress=vfxClockWall(m.clock,Math.min(elapsed,c.durationMs))/total;
 }
 const frame=Math.min(c.frames-1,Math.floor(progress*c.frames));
 const basic=def.battle.actions?.basic,hover=basic?.hover,last=hover?.lastFrame;
 if(m.kind==='basic'&&Number.isInteger(hover?.afterReleaseFrame)&&elapsed>=basic.release){
  const flight=Number(basic.projectile?.flight)||0,windup=Number(hover.throwWindupMs)||200;
  const next=(basic.hits||[]).map(hit=>hit-flight).find(at=>elapsed<at&&elapsed>=at-windup);
  return next!=null?last:hover.afterReleaseFrame;
 }
 return m.kind==='basic'&&Number.isInteger(last)?Math.min(frame,last):frame;
}
// A melee hero walks up to the target BEFORE acting, the way Đinh Lỗi does: the anchor sits one formation gap in
// front of the target (the spacing between two teammates), so the body reads as standing face to face with it.
function authoredTeamSpacing(u){
 // One formation gap: the typical horizontal distance between two teammates. Teammates stacked in the same column
 // give a ~0 gap, so only real column steps count (and the median keeps one odd pair from skewing it).
 const list=(typeof state!=='undefined'&&Array.isArray(state.units))?state.units:[];
 const steps=[];
 for(const m of list){if(m===u||m.team!==u.team||!Number.isFinite(m.x))continue;const d=Math.abs(m.x-u.x);if(d>24)steps.push(d);}
 if(!steps.length)return Math.max(96,(typeof WORLD!=='undefined'?WORLD.width:600)*0.12);
 steps.sort((a,b)=>a-b);
 return steps[Math.floor(steps.length/2)];
}
function authoredMeleeAnchor(actor,target,lunge={}){
 // Owner 2026-10-23 (Hồng Thương reference): standing exactly ON the enemy hides the whole animation, so she
 // stops one shoulder-width to the side — beside the victim, not inside it.
 const gap=authoredBodyHeight(target)*(Number(lunge.distanceBodies)||0.45);
 const forward=target.x>=actor.x?1:-1;
 return {x:target.x-forward*gap,y:target.y};
}
function drawAuthoredHero(ctx,u,time){
 warmAuthoredBattle();
 const def=authoredDef(u);
 let m=authoredMotions.get(u.id),elapsed=m?(m.clock?vfxClockAge(m.clock,time-m.start):(time-m.start)*m.speed):0;
 if(m&&elapsed>=m.duration&&m.kind!=='fall-die'){authoredMotions.delete(u.id);m=null;}
 if(u.hp<=0&&m?.kind!=='fall-die')return;
 const idle=def.clips.idle,scale=authoredScale(u),mirror=u.team===TEAM_ENEMY;
 const kind=m?m.kind:'idle';
 const frame=m?authoredBodyFrame(def,m,elapsed):Math.floor(time*idle.frames/idle.durationMs)%idle.frames;
 const hover=m?.kind==='basic'?def.battle.actions?.basic?.hover:null;
 const hoverY=hover?authoredHoverOffset(u,hover,elapsed,m.duration):0;
 const clipRight=hover&&frame===hover.afterReleaseFrame?hover.afterReleaseClipRight:undefined;
 const jumpY=m&&def.battle.actions?.[kind]?.jump&&typeof authoredJumpOffset==='function'?authoredJumpOffset(def,m,elapsed,m.lungeId&&typeof getUnit==='function'?getUnit(m.lungeId):null):0;
 let painted=authoredSprite(ctx,def,def.clips[kind]?kind:'idle',frame,u.x,u.y-hoverY-jumpY,scale*authoredClipFix(def,kind),mirror,{clipRight});
 // While an action page is still decoding keep the idle pose instead of an empty slot.
 if(!painted&&kind!=='idle')painted=authoredSprite(ctx,def,'idle',Math.floor(time*idle.frames/idle.durationMs)%idle.frames,u.x,u.y,scale*authoredClipFix(def,'idle'),mirror);
 // No opaque portrait fallback (it rendered as a white card on iPhone). While the idle page
 // is still decoding the slot shows only its HUD; pages are small enough to arrive in <1 s.
 if(!painted)window.__HV_AUTHORED_UNPAINTED=(window.__HV_AUTHORED_UNPAINTED||0)+1;
 if(u.hp>0)drawUnitHud(ctx,u,time,1);
}
// Ultimate clones: some heroes split into a copy of themselves at every standing enemy and play the same clip
// there (Lang Van's storm). Opt-in per hero through battle.actions.ultimate.clones.
function authoredCloneTargets(u){
 // The battle keeps its roster in `units` (a page-level let). `state` has no units field at all — reading
 // state.units silently produced an empty list, which is why the clones never appeared.
 let list=[];
 try{if(typeof units!=='undefined'&&Array.isArray(units))list=units;}catch{}
 if(!list.length){try{if(Array.isArray(state?.units))list=state.units;}catch{}}
 return list.filter(v=>v&&v.team!==u.team&&v.hp>0);
}
// Drawn once per frame AFTER every unit (see drawAuthoredClones call in the battle render loop): a copy of the hero
// at each standing enemy, playing the same ultimate clip. Drawing it inside drawAuthoredHero put the copies behind
// the enemy sprites, which is why they were invisible on screen.
// 1 = paint after every normal unit (front layer). Opt-in per hero through battle.drawOnTop, and only while that
// hero is actually performing, so idle positioning keeps the normal depth order.
function authoredDrawPriority(u){
 // Legacy Tịch Dao uses its own runtime but must still render over the target while lunging.
 if(typeof isTichDao==='function'&&isTichDao(u)&&u._tichDaoAction){
  const k=u._tichDaoAction.action;
  return (k==='basic'||k==='ultimate')?1:0;
 }
 const def=authoredDef(u);
 if(!def||def.battle?.drawOnTop!==true)return 0;
 const m=authoredMotions.get(u.id);
 if(!m)return 0;
 return (m.kind==='idle'||m.kind==='hit'||m.kind==='fall-die')?0:1;
}
function drawAuthoredClones(ctx,time){
 const list=(typeof units!=='undefined'&&Array.isArray(units))?units:[];
 for(const u of list){
  if(!u||u.hp<=0)continue;
  const def=authoredDef(u);
  if(!def||!def.battle.actions?.ultimate?.clones)continue;
  const m=authoredMotions.get(u.id);
  if(!m||m.kind!=='ultimate')continue;
  const elapsed=m.clock?vfxClockAge(m.clock,time-m.start):(time-m.start)*m.speed;
  if(elapsed<0||elapsed>=m.duration)continue;
  const frame=authoredBodyFrame(def,m,elapsed),mirror=u.team===TEAM_ENEMY;
  // The enemy she is actually attacking already has HER standing next to it — a copy there would fight itself.
  for(const v of authoredCloneTargets(u))if(v.id!==m.lungeId)authoredSprite(ctx,def,'ultimate',frame,v.x,v.y,authoredScale(v)*authoredClipFix(def,'ultimate'),mirror);
 }
}
function authoredHeroEvent(event){
 if(!authoredBursts)return;
 const target=getUnit(event.targetId),source=getUnit(event.sourceId);
 for(const def of new Set([authoredDef(source),authoredDef(target)].filter(Boolean))){
  const spec=def.battle.events?.[event.type];
  if(spec&&target){authoredBursts.push({def,spec,target,start:performance.now(),speed:authoredSpeed(),battleId:state.battleId});authoredPlay(spec.sfx,null,authoredSpeed());}
 }
 if(!isAuthoredHero(target))return;
 const def=authoredDef(target),tempo=Math.max(1,Number(def.battle.reactions?.tempo)||2),speed=authoredSpeed()*tempo;
 if(event.type==='death')authoredMotions.set(target.id,{kind:'fall-die',start:performance.now(),speed,duration:def.clips['fall-die']?.durationMs||1});
 else if(event.type==='damage'&&target.hp>0&&!authoredMotions.has(target.id)){
  authoredMotions.set(target.id,{kind:'hit',start:performance.now(),speed,duration:def.clips.hit?.durationMs||1});
  // The reaction clip is a motion, not a cue: play the hero's own hit sound once per reaction.
  if(def.battle.reactions?.hitCue)authoredPlay(def.battle.reactions.hitCue,null,speed);
 }
}
// hero.json hitTargets: 'sequential' = hit i lands on target i only (chained projectiles);
// 'rows' = targets split front row then back row, spec.waves hits per row; default = every target every hit.
function authoredHitPlan(spec,targetIds){
 const n=spec.hits.length,mode=spec.hitTargets;
 if(mode==='sequential')return spec.hits.map((_,i)=>({targets:targetIds[i]?[targetIds[i]]:[],index:0}));
 // 'slotOrder': swords fall one by one in spec.order (formation slots), repeated spec.waves times;
 // occupied slots are packed first so no beat is spent on an empty slot.
 if(mode==='slotOrder'){
  const waves=Math.max(1,Number(spec.waves)||1),order=spec.order||[0,1,2,5,4,3],units=targetIds.map(getUnit).filter(Boolean),steps=[];
  for(let w=0;w<waves;w++)for(const slot of order){const u=units.find(x=>x.slot===slot);if(u)steps.push({targets:[u.id],index:w});}
  return spec.hits.map((_,i)=>steps[i]||{targets:[],index:0});
 }
 if(mode==='rows'){
  const waves=Math.max(1,Number(spec.waves)||1),units=targetIds.map(getUnit).filter(Boolean);
  const groups=[units.filter(u=>u.slot<3),units.filter(u=>u.slot>=3)].filter(g=>g.length).map(g=>g.map(u=>u.id));
  return spec.hits.map((_,i)=>({targets:groups[Math.floor(i/waves)]||[],index:i%waves}));
 }
 return spec.hits.map((_,i)=>({targets:targetIds.slice(),index:i}));
}
// hero.json area.anchor: "body" (default) centres a VFX clip on the target's mid-body, which suits
// explosions. A creature VFX (Bach Ho's white tiger) has to STAND on the ground line instead of
// sinking into it, so "ground" plants the clip's lowest row on `groundY` (owner 2026-12-01).
function authoredVfxGroundY(def,key,groundY,heightPx){
 const c=def.clips[key];if(!c)return groundY;
 const s=heightPx/c.cellH;
 return groundY-(c.cellH-(Number(c.foot)||0))*s;
}
// Point just inside the side facing the attacker, using measured idle silhouette when available.
function authoredBiteTarget(t,attacker){
 const h=authoredBodyHeight(t),body=typeof battleCharacterBody==='function'?battleCharacterBody(t):null;
 const d=authoredDef(t),bounds=d?.bodyBounds,mirror=t.team===TEAM_ENEMY;
 let left=(body?.centerX??t.x)-h*.28,right=(body?.centerX??t.x)+h*.28;
 if(bounds){const s=authoredScale(t),a=(mirror?-bounds.rightPx:bounds.leftPx)*s,b=(mirror?-bounds.leftPx:bounds.rightPx)*s;left=t.x+a;right=t.x+b;}
 const forward=attacker.x<=t.x?1:-1;
 return {x:forward>0?left+(right-left)*.12:right-(right-left)*.12,y:(body?.footY??t.y)-h*.575,forward,left,right};
}
function authoredBitePlacement(def,key,t,attacker,heightPx){
 const c=def.clips[key],a=c?.biteAnchor;if(!a)return null;
 const target=authoredBiteTarget(t,attacker),s=heightPx/c.cellH,mirror=attacker.team===TEAM_ENEMY;
 return {...target,mirror,xDraw:target.x-(mirror?-1:1)*(a.x-c.pivot)*s,yDraw:target.y-(a.y-c.foot)*s};
}
// Bite layering (owner 2026-12-02: clipping the tiger at the bite plane left a hard straight edge).
// The tiger is drawn whole, then the bitten unit's body sprite is drawn again on top of it with the exact
// drawUnit path (same frame, position, scale and hit tint) while HUD and foot shadow are suppressed; the
// victim's HUD is deferred and painted once after that, and drawEffects (damage numbers) still runs later.
var authoredBodyOnlyPass=false,authoredBiteHudPass=false;
function authoredBiteLayers(time){
 const out=[];
 if(typeof authoredActions==='undefined'||!authoredActions||typeof state==='undefined')return out;
 for(const info of authoredActions){
  if(info.battleId!==state.battleId||!info.start)continue;
  const spec=info.spec,a=spec?.area;if(!a||a.anchor!=='bite'||a.single||a.drop||a.rain)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  if(age<spec.release||age>spec.vfxEnd)continue;
  for(const id of info.targets||[]){const t=getUnit(id);if(!t||(t.hp<=0&&!a.persistOnDefeat))continue;out.push({info,t,age});}
 }
 return out;
}
// Gate used by drawUnitHud / drawBattleFootShadow (patched in by authored-hero-install.mjs).
function authoredHudGate(u,time){
 if(authoredBodyOnlyPass)return false;
 if(authoredBiteHudPass)return true;
 return !authoredBiteLayers(Number.isFinite(time)?time:performance.now()).some(l=>l.t===u);
}
function drawAuthoredBiteLayer(ctx,time){
 const layers=authoredBiteLayers(time);if(!layers.length)return;
 const bitten=[];
 for(const {info,t,age} of layers){
  const def=info.def,spec=info.spec,a=spec.area,u=info.actor,h=authoredBodyHeight(t),hp=h*(a.scale||1);
  const bite=authoredBitePlacement(def,a.vfx,t,u,hp);
  if(a.white){ctx.save();ctx.filter='grayscale(1) brightness(1.25)';ctx.globalAlpha*=.85;}
  drawAuthoredVfxClip(ctx,def,a.vfx,age-spec.release,bite?.xDraw??t.x,bite?.yDraw??(t.y-h*.5),hp,{mirror:bite?.mirror??(u.team===TEAM_ENEMY)});
  if(a.white)ctx.restore();
  if(!bitten.includes(t))bitten.push(t);
 }
 authoredBodyOnlyPass=true;
 try{for(const t of bitten)if(typeof drawUnit==='function')drawUnit(ctx,t,time);}finally{authoredBodyOnlyPass=false;}
 authoredBiteHudPass=true;
 try{for(const t of bitten)if(t.hp>0&&typeof drawUnitHud==='function')drawUnitHud(ctx,t,time,1);}finally{authoredBiteHudPass=false;}
 if(typeof window!=='undefined')window.__HV_BITE_LAYER={time,targets:bitten.map(t=>t.id),redraws:(window.__HV_BITE_LAYER?.redraws||0)+bitten.length};
}
function drawAuthoredVfxClip(ctx,def,key,age,x,y,heightPx,opts={}){
 const c=def.clips[key];if(!c)return;
 const frame=c.frames<=1?0:Math.min(c.frames-1,Math.floor(age/(c.frameMs||60)));
 authoredSprite(ctx,def,key,frame,x,y,heightPx/c.cellH,!!opts.mirror,opts);
}
// ---- ultimate cinematic (opt-in: hero.json battle.actions.<kind>.cinematic) ----------------------------------
// Owner 2026-12-01 (Hoả Tinh Lân): the ulti dims the screen with the backdrop colour of the source clip and the
// camera pushes in on the enemies. Painted over the arena BEFORE units are drawn (installer hook), so every hero
// and the VFX stay bright on top of the tint. Ramp: from -> full (fade in), hold to `to`, fade out over `out` ms.
function authoredQuakeFrames(j){return [{transform:'translate(0,0)'},{transform:`translate(${j}px,${-j*.6}px)`},{transform:`translate(${-j*.8}px,${j*.5}px)`},{transform:`translate(${j*.4}px,0)`},{transform:'translate(0,0)'}];}
function authoredCinematicLevel(c,age){
 if(!c)return 0;const from=Number(c.from)||0,full=Math.max(from+1,Number(c.full)||from+1),to=Number(c.to)||full,out=Math.max(1,Number(c.out)||260);
 if(age<from||age>to+out)return 0;if(age<full)return (age-from)/(full-from);if(age<=to)return 1;return 1-(age-to)/out;
}
function drawAuthoredCinematic(ctx,time){
 if(typeof authoredActions==='undefined'||!authoredActions)return;
 for(const info of authoredActions){
  const cin=info.spec?.cinematic;if(!cin||!info.start||info.battleId!==state.battleId)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  const dl=authoredCinematicLevel(cin.dim,age);
  if(dl>0){ctx.save();ctx.globalAlpha=Math.min(1,dl*(Number(cin.dim.alpha)||.7));ctx.fillStyle=cin.dim.color||'#000';ctx.fillRect(-200,-200,WORLD.width+400,WORLD.height+400);ctx.restore();}
  const zl=authoredCinematicLevel(cin.zoom,age);
  if(zl>0&&typeof cameraZoom!=='undefined'&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)){
   const list=(cin.zoom.focus==='enemies'?info.targets.map(getUnit):[info.actor]).filter(Boolean);
   if(list.length){cameraFocus={x:list.reduce((n,u)=>n+u.x,0)/list.length,y:list.reduce((n,u)=>n+u.y,0)/list.length-42};}
   cameraZoom=Math.max(cameraZoom,zl*(Number(cin.zoom.amount)||.08));
  }
 }
}
// ---- ultimate name banner -----------------------------------------------------------------------------------
// Owner 2026-10-24 ("cái chữ hiện ra theo ulti này rất đáng học hỏi"): when an ultimate fires, the skill name is
// written over the field in a tall, brush-flavoured face, off-white, glowing softly, with no box behind it, and it
// melts away on its own. Syllables stack vertically like the reference; each line is written a beat after the one
// above it so it reads like brush strokes appearing.
const authoredBanners=[];
const BANNER_HOLD=1100, BANNER_IN=170, BANNER_OUT=320, BANNER_STAGGER=70;
// Owner 2026-10-24 (screenshot with a blue box drawn on it): the name is written vertically like the reference
// game, but ONLY inside the empty band above the gate - centred, above the first row of heroes - so it never
// covers the fight. Box measured from that screenshot as fractions of the battle canvas.
const BANNER_BOX={x0:.38,x1:.62,y0:.045,y1:.25,minH:.13};
function bannerColumns(text){
 const phrases=String(text).split(/\s*[—–:]\s*|\s+-\s+/).map(s=>s.trim()).filter(Boolean);
 let cols=phrases.map(s=>s.split(/\s+/).filter(Boolean));
 if(cols.length>2)cols=[cols.slice(0,-1).flat(),cols[cols.length-1]];
 if(cols.length===1&&cols[0].length>5){const w=cols[0],h=Math.ceil(w.length/2);cols=[w.slice(0,h),w.slice(h)];}
 return cols.map(c=>c.slice(0,6));
}
function authorBanner(text,start,speed){
 try{document.fonts?.load('400 64px "HV Brush"').catch(()=>{});}catch(_){}
 const cols=bannerColumns(text);if(!cols.length)return;
 authoredBanners.push({cols,start,speed:Math.max(.4,Number(speed)||1),battleId:state.battleId,spoken:false});
 if(authoredBanners.length>4)authoredBanners.shift();
}
function drawAuthoredBanner(ctx,time){
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION){authoredBanners.length=0;return;}
 for(let i=authoredBanners.length-1;i>=0;i--){
  const b=authoredBanners[i];
  if(b.battleId!==state.battleId){authoredBanners.splice(i,1);continue;}
  const cells=b.cols.reduce((n,c)=>n+c.length,0);
  const total=BANNER_STAGGER*cells+BANNER_IN+BANNER_HOLD+BANNER_OUT;
  const age=(time-b.start)*b.speed;
  if(age>total){authoredBanners.splice(i,1);continue;}
  if(age<0)continue;
  if(!b.spoken){
   b.spoken=true;
   if(state.sound&&!(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))void window.HonVietSfx?.play('ulti-name',{group:'combat',playbackRate:1,maxDelayMs:200});
  }
  const W=ctx.canvas.width,H=ctx.canvas.height;
  // The box never reaches the heroes: its bottom stops above the highest head on screen (with the HP bar),
  // measured through the camera transform that is still on the context here.
  let headTop=Infinity;
  try{
   const m=ctx.getTransform();
   for(const u of (typeof units!=='undefined'&&Array.isArray(units)?units:[])){
    if(!u||u.hp<=0)continue;
    const hx=u.x,hy=u.y-authoredBodyHeight(u)-22;
    const sy=m.b*hx+m.d*hy+m.f;
    if(Number.isFinite(sy))headTop=Math.min(headTop,sy);
   }
  }catch(_){}
  const bx0=W*BANNER_BOX.x0,bx1=W*BANNER_BOX.x1,by0=H*BANNER_BOX.y0;
  const by1=Math.max(by0+H*BANNER_BOX.minH,Math.min(H*BANNER_BOX.y1,headTop-H*.01));
  const nCols=b.cols.length,maxLines=Math.max(...b.cols.map(c=>c.length));
  const colW=(bx1-bx0)/nCols,lineH=(by1-by0)/maxLines;
  const maxChars=Math.max(...b.cols.flat().map(w=>w.length));
  const size=Math.max(12,Math.min(lineH*.94,colW/(maxChars*.6)));
  const outAlpha=age>total-BANNER_OUT?Math.max(0,1-(age-(total-BANNER_OUT))/BANNER_OUT):1;
  ctx.save();
  // The battle canvas carries the camera transform while units are drawn; the box is in screen pixels.
  ctx.setTransform(1,0,0,1,0,0);
  ctx.textAlign='center';ctx.textBaseline='middle';
  // Owner 2026-10-25 (b): 'sau chữ tuyệt kỹ ko để sương đen nữa' - the mist is gone; the text keeps its
  // heavier outline + double fill, which is what makes it readable.
  ctx.font=`400 ${size}px "HV Brush", "Times New Roman", Georgia, serif`;
  ctx.lineJoin='round';ctx.miterLimit=2;
  let n=0;
  b.cols.forEach((col,ci)=>{
   const cx=bx0+colW*(ci+.5);
   const top=by0+((by1-by0)-lineH*col.length)/2;
   col.forEach((word,li)=>{
    const local=age-(n++)*BANNER_STAGGER;
    if(local<0)return;
    const k=Math.min(1,local/BANNER_IN),a=k*outAlpha;
    const y=top+lineH*(li+.5)-(1-k)*size*.25;
    ctx.globalAlpha=a;
    // Owner 2026-10-25: 'cho nét chữ đậm hơn chút'. At this size the brush face is thin, so the outline is heavier
    // and the ink itself is stroked as well as filled: bolder letters, same brush edge.
    ctx.shadowColor='rgba(8,5,2,.9)';ctx.shadowBlur=size*.36;
    ctx.lineWidth=Math.max(2,size*.055);ctx.strokeStyle='rgba(12,6,2,.92)';
    ctx.strokeText(word,cx,y);
    ctx.shadowColor='rgba(255,236,190,.75)';ctx.shadowBlur=size*.42;
    ctx.lineWidth=Math.max(1,size*.032);ctx.strokeStyle='#f6efdb';ctx.strokeText(word,cx,y);
    ctx.fillStyle='#fdf9ee';ctx.fillText(word,cx,y);ctx.fillText(word,cx,y);
   });
  });
  ctx.restore();
 }
}
// Owner 2026-12-01: the white shield + smoke belongs to the ALLY'S STANDING SLOT, not to the moving body.
// While that ally runs, lunges, casts or gets shoved the aura is hidden; it returns the moment the ally is
// idle on its slot again. Shield mechanics (absorption, 30% reflect, 2 turns) are untouched — this is only
// whether the aura is painted this frame.
// Must work for every ally renderer (authored hero.json, source-body atlases, dedicated runtimes), so it
// reads the engine-wide per-unit state instead of one renderer's private clip map:
//  * unit.state — setUnitState() is what every renderer (authored, Be An, Lục Ảnh, Đinh Lỗi, Linh Động,
//    Ông Phỗ, source-body) switches to run/attack/skill1/ultimate/hurt/knockdown during an action.
//  * displacement from homeAnchor — the lunge tween moves unit.x/y BEFORE the action state is set
//    (performAuthoredAction), and skill-cast-movement slides a unit with only 'run' in between.
//  * runtimes that animate an overlay without touching state (Tịch Đạo, Hồng Thương, Kỳ Vân, Tiêu Phong).
function authoredShieldShownAtIdleSlot(u){
 if(!u||u.hp<=0)return false;
 // A flinch keeps the aura (the ally never leaves its slot); everything that moves or casts hides it.
 const st=u.state||'idle';
 if(st!=='idle'&&st!=='hurt')return false;
 try{
  const m=(typeof authoredMotions!=='undefined'&&authoredMotions)?authoredMotions.get(u.id):null;
  // Ignore stale entries: only a motion that is still running can hide the aura, and a hit
  // reaction is a flinch on the same slot, not an action away from it.
  if(m&&m.kind!=='idle'&&m.kind!=='hit'&&m.kind!=='fall-die'&&(performance.now()-m.start)*m.speed<m.duration)return false;
 }catch(_){}
 for(const flag of ['_tichDaoAction','_hongThuongAction','_kyVanAction','_tieuPhongAction'])if(u[flag])return false;
 const h=u.homeAnchor;
 if(h&&Number.isFinite(h.x)&&Number.isFinite(u.x)&&Math.abs(u.x-h.x)>2)return false;
 if(h&&Number.isFinite(h.y)&&Number.isFinite(u.y)&&Math.abs(u.y-h.y)>2)return false;
 return true;
}
// The authored runtime is injected inside the S+ runtime IIFE, while the legacy battle script (Đinh Lôi's
// guard aura) lives in its own <script>. Publish the one predicate so every renderer shares it instead of
// keeping a second, drifting copy of the idle-slot decision.
if(typeof window!=='undefined')window.authoredShieldShownAtIdleSlot=authoredShieldShownAtIdleSlot;
function drawAuthoredHeroVfx(ctx,time){
 // Render the actual live shield layer, not a cast timer: absorption, expiry,
 // removal and death therefore remove the visual at the same time as protection.
 for(const u of (typeof units==='undefined'?[]:units)){
  if(u.hp<=0)continue;
  // Hidden while the shielded ally is away from its slot or mid-action (owner 2026-12-01).
  if(!authoredShieldShownAtIdleSlot(u))continue;
  for(const layer of u.statuses||[]){
   if(layer.type!=='shieldLayer'||!(layer.shieldRemaining>0))continue;
   const source=getUnit(layer.sourceId),def=authoredDef(source),shield=def?.battle?.actions?.ultimate?.persistentShield,c=def?.clips?.[shield?.vfx];
   if(!c)continue;
   const h=authoredBodyHeight(u)*(Number(shield.scale)||1),s=h/c.cellH,face=authoredFacing(u),x=u.x+face*h*(Number(shield.frontOffset)||0),y=u.y-(Number(shield.bottom)-c.foot)*s;
   // Owner 2026-11-30: pure-white shield must keep billowing smoke, not freeze on one frame.
   // Loop the whole vfx-passive clip continuously while the layer is alive.
   const loopFrame=c.frames>1?Math.floor(time/(c.frameMs||60))%c.frames:0;
   ctx.save();ctx.filter='grayscale(1) brightness(1.25)';
   authoredSprite(ctx,def,shield.vfx,loopFrame,x,y,s,face<0);
   if(typeof window!=='undefined'){window.__HV_SHIELD_PAINTS=(window.__HV_SHIELD_PAINTS||0)+1;(window.__HV_SHIELD_LAST=window.__HV_SHIELD_LAST||{})[u.id]=time;} // QA counter: aura actually painted this frame
   ctx.restore();
  }
 }
 for(let i=authoredBursts.length-1;i>=0;i--){
  const b=authoredBursts[i],c=b.def.clips[b.spec.vfx],age=(time-b.start)*b.speed;
  if(b.battleId!==state.battleId||!c||age>c.frames*(c.frameMs||60)){authoredBursts.splice(i,1);continue;}
  const h=authoredBodyHeight(b.target);drawAuthoredVfxClip(ctx,b.def,b.spec.vfx,age,b.target.x,b.target.y-h*.5,h*(b.spec.scale||1));
 }
 for(const info of authoredActions){
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;if(info.battleId!==state.battleId)continue;
  const def=info.def,spec=info.spec,u=info.actor,victims=info.targets.map(getUnit).filter(Boolean);
  if(spec.roar){const r=spec.roar,c=def.clips[r.vfx],local=age-(Number(r.at)||0);if(c&&local>=0&&local<c.frames*(c.frameMs||60)){const h=authoredBodyHeight(u);drawAuthoredVfxClip(ctx,def,r.vfx,local,u.x,u.y-h*.5,h*(r.scale||1),{mirror:u.team===TEAM_ENEMY});}}
  // Owner 2026-10-25 (Lăng Chân): 'atk cho bóng màu trắng di chuyển từ vị trí idle bay đến địch, cú đánh cuối của cái
  // bóng có vòng âm dương đập vào địch, lặp lại 1 lần nữa để có 2 lần đánh'. The hero no longer dashes: a bright copy of
  // him flies to the target for each hit (hero.json basic.shadow), and the impact VFX (the yin-yang ring) lands there.
  if(spec.shadow&&victims.length){
   const sh=spec.shadow,lead=Math.max(120,Number(sh.lead)||620),clipKey=sh.clip||'basic',c=def.clips[clipKey];
   if(c){
    const fm=c.frameMs||60,ho=spec.hits;
    for(let i=0;i<ho.length;i++){
     const from=ho[i]-lead,p=(age-from)/lead;
     if(p<0||p>1)continue;
     const t=victims[Math.min(i,victims.length-1)],bh=authoredBodyHeight(u);
     const x=u.x+(t.x-u.x)*p,y=u.y+(t.y-u.y)*p-bh*(Number(sh.lift)||.1)*Math.sin(Math.PI*p);
     const frame=Math.max(0,Math.min(c.frames-1,Math.floor((age-from)/fm)));
     ctx.save();
     ctx.globalCompositeOperation=sh.tint||'lighter';
     ctx.globalAlpha=(Number(sh.alpha)||.9)*(1-Math.max(0,p-.92)*6);
     authoredSprite(ctx,def,clipKey,frame,x,y,authoredScale(u)*(Number(sh.scale)||1),t.x<u.x);
     ctx.restore();
    }
   }
  }
  if(spec.projectile?.passes&&victims[0]){const pr=spec.projectile,t=victims[0],bh=authoredBodyHeight(u),th=authoredBodyHeight(t),f=authoredFacing(u);
   const D=Math.max(bh,Math.hypot(t.x-u.x,t.y-u.y))*(Number(pr.reach)||1),O=D*(Number(pr.overshoot)||.45),ang=(Number(pr.angle)||45)*Math.PI/180;
   const cx=t.x,cy=t.y-th*.5,ux=-f*Math.cos(ang),uy=-Math.sin(ang),P=[cx+ux*D,cy+uy*D],Q=[cx-ux*O,cy-uy*O],F=Number(pr.flight)||300;
   for(let i=0;i<Math.min(Number(pr.passes),spec.hits.length);i++){const down=i%2===0,A=down?P:Q,B=down?Q:P,cross=(down?D:O)/(D+O),from=spec.hits[i]-F*cross,p=(age-from)/F;if(p<0||p>1)continue;
    const x=A[0]+(B[0]-A[0])*p,y=A[1]+(B[1]-A[1])*p,dx=B[0]-A[0],dy=B[1]-A[1],mirror=dx<0,angle=Math.atan2(dy,Math.abs(dx))*(mirror?-1:1);
    const c=def.clips[pr.vfx],frames=pr.frames||[0,(c?.frames||1)-1],fr=Math.round(frames[0]+(frames[1]-frames[0])*p);
    drawAuthoredVfxClip(ctx,def,pr.vfx,fr*(c?.frameMs||60),x,y,bh*(pr.scale||1),{mirror,rotate:angle});}
 }
 const flights=spec.projectile&&!spec.projectile.passes?(spec.projectile.perTarget&&info.plan?spec.hits.map((h,i)=>({t:getUnit(info.plan[i].targets[0]),from:h-(Number(spec.projectile.flight)||400),to:h})):[{t:(spec.projectile.through&&victims.length?victims.slice().sort((a,b)=>Math.abs(b.x-u.x)-Math.abs(a.x-u.x))[0]:victims[0]),from:spec.release,to:spec.hits[0]}]):[];
  for(const fl of flights)if(fl.t&&age>=fl.from&&age<=fl.to){
   const t=fl.t,p=Math.max(0,Math.min(1,(age-fl.from)/Math.max(1,fl.to-fl.from)));
   const bh=authoredBodyHeight(u),th=authoredBodyHeight(t),f=authoredFacing(u);
   const hoverY=spec.hover?authoredHoverOffset(u,spec.hover,age,spec.recovery):0;
   const sx=u.x+f*bh*spec.projectile.from[0],sy=u.y-hoverY-bh*spec.projectile.from[1],ex=t.x,ey=t.y-th*.5;
   // hero.json projectile.arc: 0 = straight line (owner 2026-10-24, Lăng Tiêu "1 đường thẳng bay về phía địch").
   // The runtime used to ignore it and always hop .25 body heights. `animate` plays the VFX clip along the flight
   // instead of freezing frame 0.
   const pr=spec.projectile,arcK=Number.isFinite(Number(pr.arc))?Number(pr.arc):.25;
   const x=sx+(ex-sx)*p,y=sy+(ey-sy)*p-bh*arcK*4*p*(1-p),dx=ex-sx,dy=ey-sy;
   const mirror=dx<0,angle=Math.atan2(dy-bh*arcK*4*(1-2*p),Math.abs(dx))*(mirror?-1:1);
   drawAuthoredVfxClip(ctx,def,pr.vfx,pr.animate?Math.max(0,age-fl.from):0,x,y,bh*(pr.scale||1),{mirror,rotate:angle});
  }
  if(spec.area?.drop?.center&&victims.length){const a=spec.area,c=def.clips[a.vfx],fm=c?.frameMs||60,dms=Number(a.drop.ms)||380,ff=a.drop.fallFrames||[0,0],land=Number(a.drop.landFrame)||0,local=age-spec.hits[0];
   if(c&&local>=-dms&&local<=(c.frames-land)*fm){const h=Math.max(...victims.map(authoredBodyHeight)),size=h*(a.scale||1),cx=victims.reduce((v,t)=>v+t.x,0)/victims.length,gy=victims.reduce((v,t)=>v+t.y,0)/victims.length-h*.5;
    if(local<0){const q=1+local/dms,fy=-size*.8+(gy+size*.8)*q*q;drawAuthoredVfxClip(ctx,def,a.vfx,(ff[0]+(ff[1]-ff[0])*q)*fm,cx,fy,size);}
    else drawAuthoredVfxClip(ctx,def,a.vfx,land*fm+local,cx,gy,size);}
  }
  else if(spec.area?.drop&&info.plan){const a=spec.area,c=def.clips[a.vfx],fm=c?.frameMs||60,dms=Number(a.drop.ms)||380,ff=a.drop.fallFrames||[0,0],land=Number(a.drop.landFrame)||0;
   for(let i=0;i<spec.hits.length;i++){const local=age-spec.hits[i];if(!c||local<-dms||local>(c.frames-land)*fm)continue;
    for(const id of info.plan[i].targets){const t=getUnit(id);if(!t)continue;const h=authoredBodyHeight(t),size=h*(a.scale||1),gy=t.y-h*.5;
     if(local<0){const q=1+local/dms,fy=-size*.6+(gy+size*.6)*q*q;drawAuthoredVfxClip(ctx,def,a.vfx,(ff[0]+(ff[1]-ff[0])*q)*fm,t.x,fy,size);}
     else drawAuthoredVfxClip(ctx,def,a.vfx,land*fm+local,t.x,gy,size);}}
  }
  else if(spec.area?.rain&&victims.some(t=>t.team!==u.team)){
   // Generic "meteor rain" area VFX, opt-in per hero through hero.json battle.actions.ultimate.area.rain
   // (owner 2026-11-30, Khiết Đan: "nhân lên nhiều cái và có thể mirror để tạo màn mưa sao băng"). Spawns
   // Presentation covers all six opposing formation slots, even empty ones; combat targets are unchanged.
   // Anchoring to the formation also avoids following a lunging enemy onto the actor's side.
   const a=spec.area,r=a.rain,dur=spec.vfxEnd-spec.release,targets=victims.filter(t=>t.team!==u.team);
   const viewport=typeof battleViewportSize==='function'?battleViewportSize():{width:innerWidth,height:innerHeight};
   const positions=typeof battleFormationForViewport==='function'?battleFormationForViewport(viewport.width,viewport.height):POSITIONS;
   const slots=positions[u.team===TEAM_PLAYER?TEAM_ENEMY:TEAM_PLAYER];
   const centerX=(positions[TEAM_PLAYER][0].x+positions[TEAM_ENEMY][0].x)/2;
   if(!info.rainMeteors){
    // Deterministic seeded RNG so the same cast always reads the same (reviewable, no flaky QA screenshots).
    let seed=((Number(r.seed)||0)^(info.start|0)^ (info.targets.length*2654435761))>>>0;
    const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const n=Math.max(6,Math.round(Number(r.count)||42)),opening=Math.min(n,24),tailCount=n-opening;
    const fallRange=Array.isArray(r.fallMs)?r.fallMs:[800,1050],scaleRange=Array.isArray(r.scale)?r.scale:[0.75,1.15];
    const meteors=[];
    for(let i=0;i<n;i++){
     const slot=i%6,wave=Math.floor(i/6);
     const fallMs=fallRange[0]+rand()*(fallRange[1]-fallRange[0]);
     // Four closely-spaced full-formation waves, followed by individual scattered meteors.
     const tailSpan=Math.max(0,dur-fallRange[1]-650);
     const start=i<opening?wave*110+rand()*80:500+(i-opening)*tailSpan/Math.max(1,tailCount-1)+rand()*60;
     const scale=scaleRange[0]+rand()*(scaleRange[1]-scaleRange[0]);
     const mirror=u.team===TEAM_ENEMY;
     const bright=0.85+rand()*0.3;
     meteors.push({slot,start,fallMs,scale,mirror,bright});
    }
    info.rainMeteors=meteors;
   }
   const h=Math.max(...targets.map(authoredBodyHeight)),topY=Math.min(...slots.map(t=>t.y))-h*2.2;
   const c=def.clips[a.vfx],fm=c?.frameMs||70,streakDur=c?c.frames*fm:1;
   const ic=r.impactVfx&&def.clips[r.impactVfx],ifm=ic?.frameMs||55,impactDur=ic?ic.frames*ifm:0;
   for(const m of info.rainMeteors){
    const point=slots[m.slot];if(!point)continue;
    const x=point.x,gy=point.y-h*.08;
    const local=age-spec.release-m.start;
    if(local<0)continue;
    if(local<=m.fallMs){
     const p=local/m.fallMs,y=topY+(gy-topY)*p,flightX=centerX+(x-centerX)*p;
     const f=(local%streakDur);
     ctx.save();ctx.globalAlpha=m.bright;
     drawAuthoredVfxClip(ctx,def,a.vfx,f,flightX,y,h*m.scale,{mirror:m.mirror});
     ctx.restore();
    }else if(ic&&local-m.fallMs<=impactDur){
     ctx.save();ctx.globalAlpha=1;
     drawAuthoredVfxClip(ctx,def,r.impactVfx,local-m.fallMs,x,gy,h*m.scale*0.65,{mirror:m.mirror});
     ctx.restore();
    }
   }
  }
  else if(spec.area&&age>=spec.release&&age<=spec.vfxEnd){
   const a=spec.area;
   if(a.single&&victims.length){
    // One storm for the whole enemy team (owner 2026-10-24: "chỉ cần 1 vfx để phủ chung cả team địch"), centred on
    // their formation and sized by heightFactor (3 = three bodies tall). `loop` keeps it alive for the whole window.
    const h=Math.max(...victims.map(authoredBodyHeight)),xs=victims.map(t=>t.x),ys=victims.map(t=>t.y);
    const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=Math.min(...ys),c=def.clips[a.vfx],dur=c?c.frames*(c.frameMs||60):0;
    let f=age-spec.release;
    if(a.loop&&dur>0)f=f%dur;
    drawAuthoredVfxClip(ctx,def,a.vfx,f,cx,cy-h*.5,h*(a.heightFactor||a.scale||1),{mirror:u.team===TEAM_ENEMY});
   }else for(const t of victims){
    if(t.hp<=0&&!a.persistOnDefeat)continue;const h=authoredBodyHeight(t),hp=h*(a.scale||1);
    const ay=a.anchor==='ground'?authoredVfxGroundY(def,a.vfx,t.y,hp):t.y-h*.5;
    // Bite-anchored areas are painted by drawAuthoredBiteLayer (before drawEffects) so the bitten body can be
    // redrawn over the whole tiger instead of clipping the tiger at a hard edge.
    if(a.anchor==='bite')continue;
    if(a.white){ctx.save();ctx.filter='grayscale(1) brightness(1.25)';ctx.globalAlpha*=.85;}
    drawAuthoredVfxClip(ctx,def,a.vfx,age-spec.release,t.x,ay,hp,{mirror:u.team===TEAM_ENEMY});
    if(a.white)ctx.restore();
   }
  }
  if(spec.impact)for(const hit of spec.hits){
   const local=age-hit,c=def.clips[spec.impact.vfx];if(!c||local<0||local>c.frames*(c.frameMs||60))continue;
   const hitIdx=spec.hits.indexOf(hit),onto=info.plan&&spec.hitTargets?info.plan[hitIdx].targets.map(getUnit).filter(Boolean):victims;
   for(const t of onto){const h=authoredBodyHeight(t);drawAuthoredVfxClip(ctx,def,spec.impact.vfx,local+(Number(spec.impact.startFrame)||0)*(c.frameMs||60),t.x,t.y-h*.5,h*(spec.impact.scale||1));}
  }
 }
}
// QA probe (read-only): which authored action is in flight and at which step.
window.__HV_AUTHORED_QA=()=>({battleId:state.battleId,locked:state.locked,currentId:state.currentId,warm:window.__HV_AUTHORED_WARM||null,
 actions:[...authoredActions].map(i=>({actor:i.actor.id,kind:i.kind,stage:i.stage,age:i.start?Math.round(i.clock?vfxClockAge(i.clock,performance.now()-i.start):(performance.now()-i.start)*i.speed):0,targets:i.targets})),
 pending:authoredPending.map(i=>({actor:i.actor.id,kind:i.kind,stage:i.stage})),log:authoredLog.slice(-12),
 units:units.map(u=>({id:u.id,sourceId:u.sourceId,team:u.team,slot:u.slot,x:Math.round(u.x),y:Math.round(u.y),hp:u.hp,range:u.range,
  // owner 2026-12-01: shield aura visibility is idle-slot only; expose the decision so QA can assert it.
  state:u.state||'idle',homeX:u.homeAnchor?.x,homeY:u.homeAnchor?.y,shieldIdle:authoredShieldShownAtIdleSlot(u),
  shields:(u.statuses||[]).filter(s=>s.type==='shieldLayer'&&s.shieldRemaining>0).length}))});
var authoredPending=[],authoredLog=[];
function authoredTrace(info,stage){info.stage=stage;authoredLog.push(info.actor.id+':'+info.kind+':'+stage);if(authoredLog.length>60)authoredLog.splice(0,20);}
// Explicitly consume a turn the S+ engine says cannot act (hard control). Never leave the
// scheduler locked: that was the "battle freezes when a new hero joins" symptom.
async function authoredSkipTurn(actor){
 const battleId=state.battleId;actor._talentSkillActive=false;
 state.currentId=null;state.selectedAction=null;state.locked=true;updateTurnOrder();updateActorHud(null);
 addLog(actor.name+' bị khống chế, mất lượt.');if(typeof addFloater==='function')addFloater(actor,'MẤT LƯỢT','#ffd36e',true);
 if(checkBattleEnd())return;if(await sleep(TIMING.turnRest,battleId))void advanceTurn();
}
function cancelAuthoredHeroes(){if(!authoredActions)return;for(const i of authoredActions)i.abort.abort();authoredActions.clear();authoredMotions.clear();authoredBursts.length=0;}
async function performAuthoredAction(actor,action,target,e,battleId){
 const def=authoredDef(actor),kind=action==='ultimate'?'ultimate':'basic',spec=def.battle.actions[kind];
 const speed=authoredSpeed()*(Number(def.battle.tempo?.[kind])||1);
 const info={actor,def,spec,kind,battleId,speed,start:0,targets:[],abort:new AbortController()};
 const current=()=>state.battleId===battleId&&!info.abort.signal.aborted;
 const wait=async at=>{while(current()){if(__hvIsSkipping())return true;const left=vfxClockWall(info.clock,at)-(performance.now()-info.start);if(left<=0)return true;if(!await sleepVisualMilliseconds(Math.min(40,left),battleId))return false;}return false;};
 const trace=window.__HV_BATTLE_PHASE1_TRACE,presentationId=battleId+':'+def.slug+':'+state.actionCount+':'+actor.id;
 state.locked=true;state.selectedAction=action;clearTargets();updateActorHud(actor);
 const before=Number(intelUnit(actor)?.damage)||0;let cast,completed=false;
 try{
  authoredPending.push(info);authoredTrace(info,'decode');
  const vfxKeys=[spec.projectile?.vfx,spec.impact?.vfx,spec.area?.vfx,spec.roar?.vfx,spec.persistentShield?.vfx].filter(Boolean);
  if(!await awaitAuthoredClips(def,[spec.clip,...vfxKeys],battleId))return;
  authoredTrace(info,'sfx');
  if(state.sound)await Promise.all((spec.sfx||[]).map(s=>window.HonVietSfx?.prepare?.(s.cue,{signal:info.abort.signal,timeoutMs:3000})));
  if(!current())return;
  authoredTrace(info,'act');
  cast=e.act(actor.id,kind,target?.id,{deferAuthored:true});if(!cast.ok){authoredTrace(info,'act-failed:'+(cast.reason||''));return;}
  info.targets=cast.targetIds;info.plan=authoredHitPlan(spec,info.targets);trace?.begin({actionId:presentationId,roundId:state.round,actorId:actor.id,targetIds:info.targets,skillId:kind,position:{x:actor.x,y:actor.y}});
  // Walk up to the target first, then the action animation plays from there.
  // Owner 2026-10-26: tướng đánh xa đứng tại chỗ ra đòn, không lao tới mục tiêu.
  const rangedActor=String(actor?.range||'').toLowerCase()==='ranged';
  const lungeSpec=rangedActor?null:spec.lunge,lungeTarget=lungeSpec&&info.targets[0]?getUnit(info.targets[0]):null;
  let lungeOrigin=null;
  if(lungeTarget){
   const anchor=authoredMeleeAnchor(actor,lungeTarget,lungeSpec);
   lungeOrigin={x:actor.x,y:actor.y};info.lungeTargetId=lungeTarget.id;
   const dashMs=Math.max(120,Number(lungeSpec.dashMs??240));
   authoredTrace(info,'lunge');
   if(!await tweenUnit(actor,anchor.x,anchor.y,dashMs,battleId)){actor.x=lungeOrigin.x;actor.y=lungeOrigin.y;return;}
   if(!current()){actor.x=lungeOrigin.x;actor.y=lungeOrigin.y;return;}
  }
  const duration=Math.max(spec.recovery,spec.vfxEnd||0,...spec.hits);
  const originalVfxMs=Math.max(1,(Number(spec.vfxEnd||duration)-spec.release)/(Number(def.battle.tempo?.[kind])||1));
  info.clock=makeVfxClock(def.slug,kind,spec.release,Math.max(spec.release+1,Number(spec.vfxEnd)||duration),speed,originalVfxMs);
  info.start=performance.now();authoredActions.add(info);
  authoredMotions.set(actor.id,{kind:spec.clip,start:info.start,speed,duration,clock:info.clock,
   lungeId:info.lungeTargetId||null});
  setUnitState(actor,kind==='basic'?'attack':'ultimate',duration/speed);
  const title=(globalThis.SPLUS42?.catalog||[]).find(h=>h.id===actor.sourceId)?.actions?.[kind]?.name||kind;
  setStatus(actor.name+' · '+title);dom.phaseLabel.textContent=title;
  // Ultimate name banner (see drawAuthoredBanner): stacks the skill name over the battlefield like the reference
  // clip the owner sent - brush-ish calligraphy, off-white strong glow, no panel, fading out by itself.
  // The catalog does not always carry a display name (Bạch Y Vân Phong fell back to the raw kind), so prefer the
  // hero definition's own kit name and only then the catalog label.
  if(kind==='ultimate'&&typeof authorBanner==='function'){
   const skillName=(def.kit&&def.kit.ultimate&&def.kit.ultimate.name)||title;
   // release is measured in action time; the banner clock runs in real time, so divide by the playing speed or the
   // name lands after the hit instead of on it.
   if(skillName)authorBanner(skillName,info.start+spec.release/Math.max(0.2,speed),speed);
  }
  const releaseCues=(spec.sfx||[]).filter(s=>s.at==='release'),hitCues=(spec.sfx||[]).filter(s=>s.at==='hit');
  const lead=Math.max(0,...releaseCues.map(s=>Number(s.lead)||0));
  if(!await wait(Math.max(0,spec.release-lead)))return;
  for(const s of releaseCues)authoredPlay(s.cue,info.abort.signal,info.clock.rate);
  if(!await wait(spec.release))return;
  trace?.marker('release',{actionId:presentationId});authoredTrace(info,'release');
  if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'release',at:performance.now()});
  for(let hit=0;hit<spec.hits.length;hit++){
   const cuesHere=hitCues.filter(s=>s.hit==null||Number(s.hit)===hit),early=cuesHere.filter(s=>Number(s.lead)>0).sort((a,b)=>Number(b.lead)-Number(a.lead));
   for(const s of early){if(!await wait(Math.max(0,spec.hits[hit]-Number(s.lead))))return;authoredPlay(s.cue,info.abort.signal,info.clock.rate);}
   if(!await wait(spec.hits[hit]))return;
   trace?.marker('impact',{actionId:presentationId,hit});
   if(info.plan&&spec.hitTargets&&!info.plan[hit].targets.length)continue;
   for(const s of cuesHere)if(!(Number(s.lead)>0))authoredPlay(s.cue,info.abort.signal,info.clock.rate);
   // hero.json impact.shake (px): short canvas jolt so a heavy hit lands with weight.
   const jolt=Number(spec.impact?.shake||spec.area?.shake)||0,cv=jolt&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)?document.querySelector('canvas'):null;
   // hero.json quake = {hit,shake,ms,repeat}: Hoả Tinh Lân's OWN ground-shake branch (owner 02/12/2026 forbade
   // sharing shake code with Nguyet Diep). Params are a copy of her ultimate (5px x 190ms), repeated `repeat`
   // times from the frame-13 slam, but it goes through authoredQuakeFrames and never touches Nguyet Diep's path.
   const qk=spec.quake;
   if(qk&&hit===(Number(qk.hit)||0)&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)){const canvas=document.querySelector('canvas'),q=authoredQuakeFrames(Number(qk.shake)||5);if(canvas?.animate)canvas.animate(q,{duration:Number(qk.ms)||190,iterations:Math.max(1,Number(qk.repeat)||1),easing:'ease-out'});if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'quake',hit,at:performance.now()});}
   if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${jolt}px,${-jolt*.6}px)`},{transform:`translate(${-jolt*.8}px,${jolt*.5}px)`},{transform:`translate(${jolt*.4}px,0)`},{transform:'translate(0,0)'}],{duration:190,easing:'ease-out'});
   const step=info.plan[hit];for(const id of step.targets)e.resolveAuthoredImpact(actor.id,cast.castId,id,step.index);
   updateTeamCounters();splusStateView();
  }
  e.finishAuthoredCast(actor.id,cast.castId);state.actionCount++;state.actionBreakdown[kind]=(state.actionBreakdown[kind]||0)+1;
  const record=intelUnit(actor);if(record){record.actions++;if(kind==='ultimate')record.ultimates++;}
  addLog(actor.name+' · '+title);
  authoredTrace(info,'recovery');
  if(window.__HV_VFX_TIMING_PROOF_ENABLED){
   if(!await wait(Number(spec.vfxEnd)||duration))return;
   (window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'vfx-end',at:performance.now()});
  }
  if(!await wait(duration))return;
  if(typeof showActionTotal==='function')showActionTotal(Math.max(0,(Number(intelUnit(actor)?.damage)||0)-before));
  // Own action total above; keep the spaced form so action-damage-total-v1 only owns legacy/Co Nuong.
  if(lungeOrigin&&state.battleId===battleId)await tweenUnit(actor,lungeOrigin.x,lungeOrigin.y,180,battleId);
  setUnitState(actor, 'idle', 800);state.currentId=null;state.locked=false;
  if(battleHasWinner()){if(!await waitForDefeatExit(battleId))return;if(checkBattleEnd()){splusStateView();return;}}
  trace?.marker('recovery',{actionId:presentationId,position:{x:actor.x,y:actor.y}});trace?.complete({actionId:presentationId,position:{x:actor.x,y:actor.y}});
  completed=true;authoredTrace(info,'done');void advanceTurn();
 }finally{
  if(!completed)authoredTrace(info,'aborted');
  authoredPending.splice(authoredPending.indexOf(info)>>>0,1);
  info.abort.abort();authoredActions.delete(info);
  if(authoredMotions.get(actor.id)?.start===info.start)authoredMotions.delete(actor.id);
  if(cast?.ok&&!completed)e.finishAuthoredCast?.(actor.id,cast.castId);
  if(!completed&&state.battleId===battleId){state.currentId=null;state.locked=false;if(!battleHasWinner())void advanceTurn();}
 }
}
