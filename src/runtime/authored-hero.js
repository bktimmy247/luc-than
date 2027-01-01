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
// Owner 2026-12-07: at DPR 3 the battle is raster-bound; the per-sprite
// save/translate/scale/drawImage-from-atlas/restore forced a state flush per sprite per frame.
// Cut each atlas cell once into its own offscreen canvas (keyed by source rect + mirror) and
// blit that 1:1, so the per-frame path is a single drawImage with no transform state.
// Falls back to the old path wherever `document`/getTransform is unavailable (unit tests, vm stubs).
var authoredCellCache=new Map();
function authoredCellCached(image,sx,sy,cw,ch,mirror){
 if(typeof document==='undefined'||!document.createElement)return null;
 if(!image||!image.src)return null;
 const key=image.src+'|'+sx+','+sy+'|'+cw+'x'+ch+'|'+(mirror?1:0);
 const hit=authoredCellCache.get(key);if(hit)return hit;
 if(authoredCellCache.size>=96)authoredCellCache.clear();
 let cv=null;
 try{
  cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(cw));cv.height=Math.max(1,Math.round(ch));
  const g=cv.getContext('2d');if(!g)return null;
  if(mirror){g.translate(cv.width,0);g.scale(-1,1);}
  g.drawImage(image,sx,sy,cw,ch,0,0,cw,ch);
 }catch(_){return null;}
 authoredCellCache.set(key,cv);return cv;
}
function authoredSprite(ctx,def,key,frame,x,y,scale,mirror,opts={}){
 const c=def.clips[key];if(!c)return false;
 // Edge-filled VFX clips (owner 19-20/12/2026: the effect's own mirror fills what its cell border cut) carry margins
 // padTop/padBottom around the painted cell; callers size the clip by cellH, so scale back to the painted cell.
 if(c.padTop||c.padBottom)scale*=c.cellH/(c.cellH-(Number(c.padTop)||0)-(Number(c.padBottom)||0));
 frame=Math.max(0,Math.min(c.frames-1,Math.floor(frame)));
 const pageIndex=Math.floor(frame/c.pageFrames),page=c.pages[pageIndex],local=frame-pageIndex*c.pageFrames;
 if(c.pages.length>1)authoredPage(def,key,(pageIndex+1)%c.pages.length,undefined,c);
 const image=authoredPage(def,key,pageIndex,page,c);if(!authoredReady(image))return false;
 if(typeof idleSway!=='undefined'&&idleSway.bending(ctx)&&!opts.rotate&&!c.blend&&opts.alpha==null&&!Number.isFinite(opts.clipRight)){
  ctx.save();ctx.translate(x,y);ctx.scale(mirror?-scale:scale,scale);
  const bent=idleSway.paint(ctx,image,local%page.cols*c.cellW,Math.floor(local/page.cols)*c.cellH,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);ctx.restore();if(bent)return true;
 }
 if(typeof authoredCellCached==='function'&&typeof document!=='undefined'&&!opts.rotate&&!c.blend&&opts.alpha==null&&!Number.isFinite(opts.clipRight)){
  const bmp=authoredCellCached(image,local%page.cols*c.cellW,Math.floor(local/page.cols)*c.cellH,c.cellW,c.cellH,!!mirror);
  if(bmp){const w=c.cellW*scale,h=c.cellH*scale,dx=mirror?x-(c.cellW-c.pivot)*scale:x-c.pivot*scale,dy=y-c.foot*scale;ctx.drawImage(bmp,dx,dy,w,h);return true;}
 }
 ctx.save();ctx.translate(x,y);if(opts.rotate)ctx.rotate(opts.rotate);ctx.scale(mirror?-scale:scale,scale);
 if(opts.blend)ctx.globalCompositeOperation=opts.blend;else if(c.blend)ctx.globalCompositeOperation=c.blend;if(opts.alpha!=null)ctx.globalAlpha*=opts.alpha;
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
// Before the first turn: every authored body on the field has a decoded idle page. Asking the shared cache again
// each time keeps its one-at-a-time decode on iPhone. Bounded, so a broken or slow file never blocks the fight.
const AUTHORED_BODY_WAIT_MS=6000;
function authoredBodiesPending(){
 const now=performance.now();authoredBodiesPending.since??=now;
 if(now-authoredBodiesPending.since>AUTHORED_BODY_WAIT_MS)return false;
 let pending=false;
 for(const id of new Set(units.filter(isAuthoredHero).map(u=>u.sourceId)))if(!authoredReady(authoredPage(AUTHORED_HEROES[id],'idle',0)))pending=true;
 return pending;
}
// Decode everything the side can need before it is needed: idle/hit/fall pages and all SFX cues.
function warmAuthoredBattle(){
 const battleId=state.battleId;if(authoredWarmBattles.has(battleId))return;authoredWarmBattles.add(battleId);
 const defs=[...new Set(units.filter(isAuthoredHero).map(u=>u.sourceId))].map(id=>AUTHORED_HEROES[id]);
 for(const d of defs)authoredPage(d,'idle',0);
 for(const d of defs){const sc=d.battle?.actions?.basic?.scene;if(sc&&typeof authoredSceneData==='function')authoredSceneData(sc.src);}
 // preload the solar noise atlas at battle start so its one-off decode/typed-array build never lands on a visible beat
 for(const d of defs){const so=d.battle?.actions?.ultimate?.solar;if(so)authoredSolarNoiseData(d,so.noise||'vfx-solar-noise');}
 // ultimate backdrop atlases (cinematic.backdrop.art): decode at battle start, not on the cast
 for(const d of defs)for(const key of d.battle?.actions?.ultimate?.cinematic?.backdrop?.art||[])if(d.clips[key])authoredPage(d,key,0);
 for(const d of defs)for(const key of d.battle?.actions?.ultimate?.cinematic?.spectacle?.art||[])if(d.clips[key])authoredPage(d,key,0);
 // The scene belongs to the canonical hero on either side. Warm only the
 // current roster's compressed pages, in the background; the native cache
 // still admits/decodes pages one at a time on iPhone.
 if(typeof fetch==='function')for(const d of defs){
  const u=d.battle?.actions?.ultimate,keys=[...(u?.cinematic?.spectacle?.art||[]),...(u?.cinematic?.backdrop?.art||[])];
  for(const key of new Set(keys))for(const page of d.clips?.[key]?.pages||[])void fetch(page.src,{priority:'low'}).then(r=>r.ok&&r.blob()).catch(()=>{});
 }

 // clips that an event or a status can call at any moment (Tử Điệp Tiên's perched butterfly, the reviving cocoon)
 for(const d of defs)for(const key of [d.battle?.perch?.vfx,d.battle?.healGrain,...Object.values(d.battle?.events||{}).flatMap(e=>[e.vfx,e.then]),...Object.values(d.battle?.healArt||{}).map(a=>a.vfx),...Object.values(d.battle?.form?.clips||{}),d.battle?.healBloom?.vfx,d.battle?.healBloom?.front,d.battle?.strings?.vfx,d.battle?.strings?.cut,d.battle?.strings?.note])if(key&&d.clips[key])authoredPage(d,key,0);
 if(typeof ultActing!=='undefined')ultActing.warm(defs);
 const cues=[...new Set(defs.flatMap(d=>d.sfxCues))];
 for(const cue of cues)void window.HonVietSfx?.prepare?.(cue,{timeoutMs:8000});
 window.__HV_AUTHORED_WARM={battleId,heroes:defs.map(d=>d.id),cues};
}
// Retain the exact pages needed for a bounded multi-layer cast, not the
// whole roster. The existing shared cache owns eviction and its configured
// budget; a zero-byte lease only pins keys, never increases that budget.
// Applies identically to an owned hero and an NPC with the same sourceId.
const AUTHORED_CAST_LEASE_LIMIT=28*1024*1024;
function authoredCastPreflight(def,spec,kind,keys){
 const cache=authoredCache();
 const complex=kind==='ultimate'&&(spec.acting?.scene||spec.cinematic?.spectacle?.art?.length||spec.cinematic?.backdrop?.art?.length);
 if(!complex||typeof cache?.retain!=='function'||typeof cache?.inspect!=='function')return null;
 const pages=new Map();
 for(const key of new Set(keys)){const c=def.clips?.[key];if(!c)continue;
  for(const p of (c.pages||[]).slice(0,2)){
   const bytes=(p.atlasWidth||p.cols*c.cellW)*(p.atlasHeight||p.rows*c.cellH)*4;
   if(!p.src||!Number.isFinite(bytes)||bytes<=0)return null;
   pages.set('authored:'+p.src,bytes);
  }
 }
 const info=cache.inspect(),cap=Number(info.configuredMaxBytes||info.maxBytes),bytes=[...pages.values()].reduce((a,b)=>a+b,0);
 if(!pages.size||!Number.isFinite(cap)||bytes>Math.min(cap,AUTHORED_CAST_LEASE_LIMIT))return null;
 // A healthy cold decode can legitimately exceed four seconds on iPhone
 // (one decoder slot). Wait for the actual pages, with a bounded deadline
 // and skip/abort escape; don't select the obsolete scene just because a
 // still-loading atlas missed a fixed four-second cutoff.
 const timeoutMs=Math.max(4000,Math.min(12000,pages.size*1100));
 const release=cache.retain([...pages.keys()],0);
 return {release,report:{pages:pages.size,bytes,budget:cap,timeoutMs,ready:false,skipped:false,elapsedMs:0}};
}
async function awaitAuthoredClips(def,keys,battleId,timeoutMs=4000,report=null){
 const started=performance.now();
 while(state.battleId===battleId){
  let ready=true;
  for(const key of keys){const c=def.clips[key];if(!c)continue;for(let i=0;i<Math.min(2,c.pages.length);i++)if(!authoredReady(authoredPage(def,key,i)))ready=false;}
  if(ready){if(report){report.ready=true;report.elapsedMs=Math.round(performance.now()-started);}return true;}
  if(report&&typeof __hvIsSkipping==='function'&&__hvIsSkipping()){report.skipped=true;return true;}
  if(performance.now()-started>timeoutMs){if(report)report.elapsedMs=Math.round(performance.now()-started);window.__HV_AUTHORED_LAST_TIMEOUT={hero:def.id,keys,at:Date.now()};return true;}
  await new Promise(r=>setTimeout(r,report?16:40));
 }
 return false;
}
function authoredPlay(cue,signal,speed,priority){
 if(!cue||!state.sound||__hvIsSkipping())return;
 // priority 0 marks a victim's own hit reaction: the SFX pool merges simultaneous reactions and never stops the
 // caster's cues to make room for one (audio-sfx-runtime.js, 14/12/2026).
 void window.HonVietSfx?.play(cue,{group:'combat',signal,playbackRate:speed,maxDelayMs:600,...(priority===undefined?{}:{priority})});
}
function authoredHeroFallMs(u){const d=authoredDef(u),c=d?.clips['fall-die'];return c?c.durationMs/Math.max(1,Number(d.battle.reactions?.tempo)||2):1600;}
// ---- Opt-in "knocked down" reaction (owner 03/12/2026) --------------------------------------------
// A hit topples a hero when the ATTACKER declares battle.reactions.fallOnHit (NYX drops every enemy) or, failing
// that, when the victim itself declares it (its own timings — the pre-existing behaviour); every other hero keeps the
// old hit-recoil exactly as before. Measured on the authored clips: frames 0-8 are a stagger, the body only goes
// down from frame 9, so the fall plays the COLLAPSE segment (frames 9-15 of 18) over fallMs, then holds the last
// frame for `fallHoldMs` (300 ms) and is drawn idle again — death still uses the whole clip untouched.
// Owner 03/12/2026 (final): "mỗi lần chém là 1 lần ngã … ngã dở chứng rồi lại giật lên chút rồi ngã tiếp".
// So the topple is no longer restarted from 0 when a new hit lands mid-fall: the progress is pulled back by
// `fallJerkBack` (default 0.2 of the collapse) across `fallJerkMs` (130 ms) — the body jerks up — and then keeps
// rising to 1 at the same rate. Only a hit that arrives when the fall is already >= 0.9 restarts from frame 0
// (a brand-new topple, capped by `fallRepeat`). The unit stands up only after `fallHoldMs` with no new hit.
function authoredFallProgress(m,elapsed){
 if(!m||!m.fall)return 0;
 const segs=m.fallSegs;
 if(!Array.isArray(segs)||!segs.length){
  const ms=Math.max(1,Number(m.frameMs)||Number(m.duration)||600);
  return Math.max(0,Math.min(1,elapsed/ms));
 }
 if(elapsed<=0)return Math.max(0,Math.min(1,segs[0].p0));
 for(const s of segs){
  if(elapsed<=s.end){
   if(elapsed<=s.start)return Math.max(0,Math.min(1,s.p0));
   const k=(elapsed-s.start)/Math.max(1,s.end-s.start);
   return Math.max(0,Math.min(1,s.p0+(s.p1-s.p0)*k));
  }
 }
 return 1;
}
function authoredFallFrame(m,elapsed){
 if(!m||!m.fall)return -1;
 if(elapsed>=Number(m.duration))return -1;
 const from=Number.isFinite(m.frameFrom)?m.frameFrom:9,to=Number.isFinite(m.frameTo)?m.frameTo:15;
 if(Number(m.delayMs)>0&&elapsed<Number(m.delayMs))return Math.max(0,Math.min(from,Math.round(elapsed/Number(m.delayMs)*from)));
 const p=authoredFallProgress(m,elapsed),span=Math.max(1,to-from);
 return Math.min(to,from+Math.round(p*span));
}
// 0..1 triangle across the jerk window: the body is lifted (drawn `fallJerkLift` of its height higher) exactly
// while the collapse progress is rolling backwards, then settles again.
function authoredFallJerk(m,elapsed){
 if(!m||!m.fall||!Number.isFinite(m.jerkAt))return 0;
 const t=elapsed-m.jerkAt,jm=Math.max(1,Number(m.jerkMs)||80);
 if(t<0||t>jm)return 0;
 return 1-Math.abs(2*t/jm-1);
}
// Add one jerk to a running fall: truncate the current segment at `elapsed`, dip 0.2 down over `ms` (owner
// 03/12/2026: 80 ms, a sharp snap, not a 130 ms wobble), then rise back to 1 at the original rate. The collapse
// speed is `frameMs`, so the remaining fall takes (1-down)*frameMs again. Duration re-grows as jerk + fall + hold
// + stand so the stand-up still ends the whole reaction.
function authoredFallAddJerk(m,elapsed,back,ms){
 const p=authoredFallProgress(m,elapsed),kept=[];
 for(const s of m.fallSegs||[]){
  if(s.start>=elapsed)continue;
  kept.push(s.end>elapsed?{start:s.start,end:elapsed,p0:s.p0,p1:p}:s);
 }
 if(!kept.length)kept.push({start:0,end:elapsed,p0:0,p1:p});
 const jerkMs=Math.max(60,Math.min(160,Number(ms)||80)),down=Math.max(0,p-back),rate=Math.max(1,Number(m.frameMs)||600);
 const resume=elapsed+jerkMs,end=resume+(1-down)*rate;
 kept.push({start:elapsed,end:resume,p0:p,p1:down});
 kept.push({start:resume,end,p0:down,p1:1});
 m.fallSegs=kept;m.jerkAt=elapsed;m.jerkMs=jerkMs;m.jerkFrom=p;m.jerkTo=down;m.fallEnd=end;
 m.duration=end+Math.max(0,Number(m.holdMs)||300)+Math.max(0,Number(m.standMs)||0);
 m.fallCount=(Number(m.fallCount)||1)+1;
 return m;
}
// The knockdown is declared EITHER by the unit that lands the hit OR by the victim itself (back-compat):
// 1. attacker declares fallOnHit -> the victim topples with the ATTACKER's timings (NYX drops every enemy);
// 2. else the victim declares fallOnHit -> old behaviour, the victim topples with its OWN timings
//    (Nguyet Diep / Bach Y Van Phong keep falling whoever hits them, and sourceless legacy ticks still fall);
// 3. neither declares -> no topple, plain hit recoil (unchanged).
// `fallOnHitSelf:false` lets a hero publish fall timings for its attacks without toppling when it is hit by a
// named unit (NYX must never fall to Hoa Tinh Lan, who declares nothing). Sourceless legacy ticks still honour it.
function authoredFallConfig(def,attackerDef){
 const atk=attackerDef&&attackerDef.battle&&attackerDef.battle.reactions;
 if(atk&&atk.fallOnHit)return atk;
 const own=def&&def.battle&&def.battle.reactions;
 if(!own||!own.fallOnHit)return null;
 if(attackerDef&&own.fallOnHitSelf===false)return null;
 return own;
}
// Return the next reaction motion for a damage event, or null to keep whatever is playing.
function authoredReactionMotion(def,prev,now,r){
 r=(r===undefined)?authoredFallConfig(def,null):r;
 if(!r||!r.fallOnHit)return null;
 if(prev&&!prev.fall)return null;
 const maxRepeat=Math.max(1,Number(r.fallRepeat)||2);
 let count=0,restarts=0;
 if(prev&&prev.fall){
  const elapsed=Math.max(0,(now-prev.start)*(Number(prev.speed)||1));
  const p=authoredFallProgress(prev,elapsed);
  if(elapsed<Number(prev.duration)&&p<0.9){
   // Still going down: a new slash jerks the body up a little and it keeps falling from where it was.
   return authoredFallAddJerk(prev,elapsed,Number.isFinite(r.fallJerkBack)?r.fallJerkBack:0.2,Number(r.fallJerkMs)||130);
  }
  // Already flat (or the motion is over): this hit starts a brand-new topple from frame 0.
  count=Number(prev.fallCount)||1;restarts=(Number(prev.fallRestarts)||0)+1;
  if(restarts>maxRepeat)return null;
 }
 const clip=def.clips&&def.clips['fall-die'],frames=clip&&clip.frames>0?clip.frames:18;
 // Owner 03/12/2026 (final): the whole reaction must be quick and decisive — 350 ms down, 350 ms flat, 250 ms
 // back up (950 ms), with an optional short stagger (`fallDelayMs`) showing frames 0..9 before the drop so a
 // second slash at the attack cadence lands inside the collapse instead of after the body is already standing.
 const fallMs=Math.max(120,Number(r.fallMs)||600),holdMs=Math.max(0,Number(r.fallHoldMs)||300);
 const standMs=Math.max(0,Number(r.fallStandMs)||0),delayMs=Math.max(0,Number(r.fallDelayMs)||0);
 const from=Number.isFinite(r.fallFrameFrom)?r.fallFrameFrom:Math.floor(frames*0.5);
 const to=Number.isFinite(r.fallFrameTo)?r.fallFrameTo:Math.min(frames-1,Math.floor(frames*0.85));
 const segs=[];
 if(delayMs>0)segs.push({start:0,end:delayMs,p0:0,p1:0});
 segs.push({start:delayMs,end:delayMs+fallMs,p0:0,p1:1});
 if(holdMs>0)segs.push({start:delayMs+fallMs,end:delayMs+fallMs+holdMs,p0:1,p1:1});
 if(standMs>0)segs.push({start:delayMs+fallMs+holdMs,end:delayMs+fallMs+holdMs+standMs,p0:1,p1:0});
 const duration=delayMs+fallMs+holdMs+standMs;
 return {kind:'fall-die',start:now,speed:1,duration,fall:true,fallCount:count+1,fallRestarts:restarts,holdMs,standMs,delayMs,frameMs:fallMs,frameFrom:from,frameTo:Math.max(from,to),
  fallSegs:segs,fallEnd:delayMs+fallMs};
}
// A falling reaction clears itself; the real death clip stays on screen forever.
function authoredMotionExpired(m,elapsed){return !!m&&elapsed>=m.duration&&(m.kind!=='fall-die'||!!m.fall)&&!m.followActive&&!(m.follow&&typeof authoredFollowLive==='function'&&authoredFollowLive(m,performance.now()));}
function authoredClipProgress(def,m,elapsed){
 const c=def.clips[m.kind]||def.clips.idle;
 let progress=elapsed/(c.durationMs||1);
 if(m.kind==='ultimate'&&m.clock&&typeof vfxClockWall==='function'&&Number.isFinite(c.durationMs)){
  // `true` = ignore an opt-in slow-motion window, so the body really slows down inside it (clock.slow is unset for
  // every hero without cinematic.slowmo, where this is the exact old mapping).
  const total=vfxClockWall(m.clock,c.durationMs,true);
  if(Number.isFinite(total)&&total>1)progress=vfxClockWall(m.clock,Math.min(elapsed,c.durationMs),true)/total;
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
// Lấy đà (owner 22/12/2026 "Soi tướng nào thiếu đà", "quay lại việc tạo đòn có lực"): the basic clip of these heroes runs on
// its own schedule. frames = [[source ms, drawing], ...]: the near-still opening goes by quicker, the cocked pose is held,
// the blow is fast and a thrown shot has left the hand by release. pull = while the pose is held the body slides back from
// the foe (share of its height). Source ms on the action clock, so release, hits, sound and the total length stay as they are.
// Kept here like AUTHORED_BASIC_IMPACT_START: hero.json stays exactly as authored.
var AUTHORED_BASIC_WINDUP={
 'tieu-linh':{frames:[[0,0],[190,1],[381,2],[571,3],[746,4],[905,5],[1024,6],[1425,7],[1600,8],[1819,9],[2038,10],[2258,11],[2477,12],[2697,13],[2916,14],[3136,15],[3355,16],[3574,17]],pull:{from:1024,to:1400,back:0.035}},
 'qua-nhan-khong-mat':{frames:[[0,0],[144,1],[288,2],[432,3],[576,4],[720,5],[864,6],[1008,7],[1152,8],[1312,9],[1472,10],[1648,11],[1824,12],[2048,13],[2272,14],[2750,15],[2998,16],[3245,17],[3642,0],[3779,1],[3917,2]],pull:{from:2272,to:2724,back:0.035}},
 'tam-ti-lao-mau':{frames:[[0,0],[144,1],[288,2],[432,3],[576,4],[720,5],[864,6],[1008,7],[1152,8],[1312,9],[1456,10],[1632,11],[1824,12],[2016,13],[2208,14],[2733,15],[2833,16],[3258,17],[3697,0],[3834,1],[3971,2]],pull:{from:2208,to:2715,back:0.035}},
 'thanh-de-xuan-than':{frames:[[0,0],[224,1],[448,2],[672,3],[896,4],[1120,5],[1344,6],[1568,7],[1888,8],[2595,9],[2672,10],[2750,11],[2822,13],[3039,14],[3286,15],[3533,16],[3779,17]],pull:{from:1888,to:2578,back:0.035}},
 'mong-diep-lang':{frames:[[0,0],[192,1],[384,2],[576,3],[768,4],[928,5],[1088,6],[1248,7],[1408,8],[1568,9],[1728,10],[1920,11],[2564,12],[2718,13],[3013,14],[3287,15],[3547,16],[3808,17]],pull:{from:1920,to:2546,back:0.035}},
 'ho-lo-thon-thien-dong':{frames:[[0,0],[160,1],[320,2],[480,3],[640,4],[800,5],[960,6],[1120,7],[1280,8],[1456,9],[1664,10],[2251,11],[2478,12],[2738,13],[2999,14],[3259,15],[3520,16],[3781,17]],pull:{from:1664,to:2234,back:0.035}},
 'nghiep-hoa-tu-la':{frames:[[0,0],[208,1],[416,2],[624,3],[832,4],[1040,5],[1248,6],[1412,7],[1584,8],[2038,9],[2168,10],[2408,11],[2655,12],[2902,13],[3135,14],[3360,15],[3585,16],[3808,17]],pull:{from:1584,to:2024,back:0.035}},
 'dinh-ba-hai-tac-cam':{frames:[[0,0],[256,1],[512,2],[768,3],[963,4],[1101,5],[1239,6],[1678,7],[1890,8],[2096,9],[2302,10],[2507,11],[2713,12],[2919,13],[3136,14],[3360,15],[3584,16],[3808,17]],pull:{from:1239,to:1664,back:0.035}}
};
function authoredBodyFrame(def,m,elapsed){
 const c=def.clips[m.kind]||def.clips.idle;
 // Opt-in fall reaction (battle.reactions.fallOnHit): only the first half of the fall-die clip is used, spread
 // across fallMs, so the target topples over and is back on its feet before the clip would show it lying dead.
 if(m.fall){
  const f=authoredFallFrame(m,elapsed);
  if(f>=0)return f;
 }
 // Thổ A volley ultimate (hero.json battle.actions.ultimate.volley, owner 15/12/2026): the ATK clip played on its
 // own frame schedule (throw poses on each wave). Heroes without `volley` never reach this line.
 if(m.volley&&typeof authoredVolleyFrame==='function')return authoredVolleyFrame(m.volley,elapsed,c.frames);
 // NYX follow-up strike (authoredRunFollowUps): her slash frames replay on their own wall schedule.
 if(m.follow){const ff=authoredFollowFrame(m,performance.now());if(ff>=0)return Math.min(c.frames-1,ff);}
 const ch=m.kind==='ultimate'?def.battle.actions?.ultimate?.castHold:null;
 // castHold.from (optional, owner 22/12/2026 Long Kỳ "chỉ đứng yên chỉ giáo ra trước còn bỏ frame bước đi"): start at that frame, so
 // the drawings before it (the steps in place) are never shown.
 if(ch)return Math.max(0,Math.min(Number(ch.frame)||0,c.frames-1,(Number(ch.from)||0)+Math.floor(elapsed/Math.max(1,Number(ch.frameMs)||100))));
 // Own schedule of the basic clip, see AUTHORED_BASIC_WINDUP.
 const bf=m.kind==='basic'?def.battle.actions?.basic?.act?.frames||(typeof AUTHORED_BASIC_WINDUP!=='undefined'?AUTHORED_BASIC_WINDUP[def.slug]?.frames:null):null;
 if(Array.isArray(bf)&&bf.length){
  let f=bf[0][1];for(const [at,n] of bf){if(elapsed<at)break;f=n;}
  return Math.max(0,Math.min(c.frames-1,Number(f)||0));
 }
 let progress=elapsed/(c.durationMs||1);
 // Owner 30/11/2026 (Hoả Tinh Lân): with a VFX clock the fixed phase squeezes the
 // post-release frames (rate ~2.07x at x1), so the punch-down and the explosion tail
 // flashed by in ~110ms while the lead-in crawled at 279ms — 6 of 18 frames never
 // landed. Stretch the ULTIMATE clip uniformly across the motion's own wall time
 // instead: every frame keeps an equal share, all 18 always play, and the hit/shake
 // markers (mapped by the same clock) stay on the punch frame.
 if(m.kind==='ultimate'&&m.clock&&typeof vfxClockWall==='function'&&Number.isFinite(c.durationMs)){
  // `true` = ignore an opt-in slow-motion window, so the body really slows down inside it (clock.slow is unset for
  // every hero without cinematic.slowmo, where this is the exact old mapping).
  const total=vfxClockWall(m.clock,c.durationMs,true);
  if(Number.isFinite(total)&&total>1)progress=vfxClockWall(m.clock,Math.min(elapsed,c.durationMs),true)/total;
 }
 // NYX basic strike hold (battle.actions.basic.strikeHold, action/source ms): the 18 frames used to spread evenly
 // over the 1.10 s wall, so the two extended-blade frames flashed by in 61 ms each and the screencast dropped them.
 // The strike window [from..to] is stretched across `ms` around the impact (`at`), the other frames share the rest
 // of the same wall: every frame still plays, and the blade stays in the slash pose for 2-3 captured frames.
 const sh=m.kind==='basic'?def.battle.actions?.basic?.strikeHold:null;
 if(sh&&Number.isFinite(m.duration)&&c.frames>1&&Number(c.durationMs)>1){
  const endF=c.frames-1,total=Number(c.durationMs);
  const first=Math.max(0,Math.min(endF,Math.floor(Number(sh.from)||0)));
  const toF=Math.max(first,Math.min(endF,Math.floor(Number(sh.to)||0)));
  const ms=Math.max(1,Math.min(total-1,Number(sh.ms)||0));
  const at=Math.max(0,Math.min(total-ms,Number(sh.at)||0));
  if(toF>first){
   let f;
   if(elapsed<=at)f=first*elapsed/Math.max(1,at);
   else if(elapsed<at+ms)f=first+(toF-first+1)*(elapsed-at)/ms;
   else f=toF+(endF-toF+1)*(elapsed-at-ms)/Math.max(1,total-at-ms);
   return Math.max(0,Math.min(endF,Math.floor(f)));
  }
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
function authoredMeleeAnchor(actor,target,lunge={}){
 // Owner 2026-10-23 (Hồng Thương reference): standing exactly ON the enemy hides the whole animation, so she
 // stops one shoulder-width to the side — beside the victim, not inside it.
 const gap=authoredBodyHeight(target)*(Number(lunge.distanceBodies)||0.45);
 const forward=target.x>=actor.x?1:-1;
 return {x:target.x-forward*gap,y:target.y};
}
// Blink afterimages live OUTSIDE the motion record: the origin ghost must keep fading for the full afterimageMs
// even though the body has already jumped to the target, and the target ghost must outlive the ulti clip record.
var authoredGhosts=new Map(); // unitId -> [{x,y,at,ms,kind,frame,dirX,scale}]
// Ghost frames are baked once into an offscreen canvas with a solid purple tint, then blitted. A per-frame
// ctx.filter with two drop-shadows cost ~500 ms per painted frame on the software canvas: the ghost only got
// 2-3 paints in its whole 1100 ms life, so the owner never saw the afterimage. A baked copy is a plain drawImage.
var authoredGhostTint=new Map();
// Owner 03/12/2026 (final): the afterimage must read as a *human silhouette* of the idle pose, not a blob of smoke.
// The old source-atop plate kept 38% of the sprite's own shading, so at battle size the armoured idle pose looked
// like a dark smoke cloud. The plate is now built in exactly the frame's own pixel box (clip cellW x cellH), then
// flattened to a solid violet silhouette with `source-in` (alpha of the sprite is preserved, colour is thrown away),
// plus one 0.35 violet `source-atop` layer at most. No ctx.filter, no radial gradient, no additive alpha: the figure
// is a crisp purple cut-out of head/shoulders/torso/legs. One plate, no offset copies.
function authoredGhostSprite(def,key,frame,tint){
 const c=def.clips[key]||def.clips.idle,kk=def.slug+'|'+key+'|'+frame+'|'+(tint||'');
 let e=authoredGhostTint.get(kk);
 if(e)return e;
 const pageIndex=Math.floor(frame/c.pageFrames),page=c.pages[pageIndex],local=frame-pageIndex*c.pageFrames;
 const img=authoredPage(def,key,pageIndex,page,c);
 if(!authoredReady(img))return null;
 // The bake canvas MUST be the frame's real pixel box, and the cell is drawn 1:1 at 0,0 with no scaling: a bigger or
 // smaller canvas delivered a squashed or cropped silhouette (that is what made the ghost look tiny and smokey).
 const cv=document.createElement('canvas');cv.width=c.cellW;cv.height=c.cellH;
 const g2=cv.getContext('2d');
 g2.drawImage(img,local%page.cols*c.cellW,Math.floor(local/page.cols)*c.cellH,c.cellW,c.cellH,0,0,c.cellW,c.cellH);
 const hx=String(tint||'#8f2bff').replace('#','');
 const cr=parseInt(hx.slice(0,2),16)||143,cg=parseInt(hx.slice(2,4),16)||43,cb=parseInt(hx.slice(4,6),16)||255;
 // Hard silhouette: source-in keeps the sprite alpha and fills every sprite pixel with the violet (no shading left).
 g2.globalCompositeOperation='source-in';
 g2.fillStyle=`rgb(${cr},${cg},${cb})`;
 g2.fillRect(0,0,c.cellW,c.cellH);
 // At most 25% of the original shading, painted as flat violet on top; never more than that, or it turns to smoke.
 g2.globalCompositeOperation='source-atop';
 g2.fillStyle=`rgba(${cr},${cg},${cb},0.35)`;
 g2.fillRect(0,0,c.cellW,c.cellH);
 e={canvas:cv,clip:c,cellW:c.cellW,cellH:c.cellH};
 if(authoredGhostTint.size>48)authoredGhostTint.clear();
 authoredGhostTint.set(kk,e);
 return e;
}
function authoredPushGhost(u,g){if(!u||!g)return;window.__HV_GHOST_PUSH=(window.__HV_GHOST_PUSH||0)+1;let list=authoredGhosts.get(u.id);if(!list){list=[];authoredGhosts.set(u.id,list);}list.push(g);}
// QA surface for the afterimage (measured by scripts/QA, no gameplay use): lets a probe bake the ghost sheet and
// draw it next to the real body on a clean canvas so the silhouette, the scale and the foot line can be compared.
window.__HV_GHOST_DEBUG={sprite:authoredGhostSprite,draw:drawAuthoredGhosts,scale:authoredScale,def:authoredDef,clipFix:authoredClipFix,spriteBody:authoredSprite,push:authoredPushGhost,clear:id=>authoredGhosts.delete(id),count:()=>authoredGhosts.size,motions:()=>authoredMotions,units:()=>{try{return units.slice();}catch(_){return [];}}};
function drawAuthoredGhosts(ctx,u,scale,mirror,back){
 const list=authoredGhosts.get(u.id);if(!list||!list.length)return;
 const def=authoredDef(u),now=performance.now();
 for(let i=list.length-1;i>=0;i--){
  const g=list[i];
  // Two layers: the arrival ghost sits `back` (painted before the body at the target, so the heroine stays
  // readable), the origin/return echoes sit in front so a nearer ally cannot cover their legs.
  if(!!g.back!==!!back)continue;
  // The afterimage must be *seen* for afterimageMs. Decoding a fresh sprite page can stall one frame by hundreds of
  // ms (measured 535 ms on the first ultimate); the fade used to be spent between two painted frames, so the origin
  // ghost reached the screen already invisible. The first paint is therefore shown at full strength and the fade
  // clock only starts on the next painted frame - bounded, so a slow renderer cannot keep a ghost alive for ever.
  if(!g.seen)g.seen=1;
  else if(!g.started){g.started=1;g.at=now;}
  // Hold-then-fade: a plain linear fade from the first frame left only ~39 purple pixels 400 ms after the
  // vanish (alpha 0.28 -> under the on-screen visibility threshold), so the afterimage was invisible in the
  // video. The ghost now keeps its FULL strength for g.holdMs and only then ramps to 0 across the rest of g.ms.
  const age=g.started?now-g.at:0,hold=g.holdMs>0?g.holdMs:0;
  const k=!g.started?1:(age<=hold?1:Math.max(0,1-(age-hold)/Math.max(1,g.ms-hold)));
  if(k<=0){list.splice(i,1);continue;}
  const tint=g.tint||'#8f2bff',kind=g.kind||'idle';
  const gs=authoredGhostSprite(def,kind,Math.max(0,Math.floor(g.frame||0)),tint);
  if(gs){
   // EXACT body geometry: the same clip fix, the same foot/pivot and the same baseline the real sprite uses
   // (drawAuthoredHero paints the body at u.y - hoverY - jumpY). No extra offset, so the feet stay on the same
   // ground line as hers; the ghost is never scaled by anything but the body's own scale.
   const base=(g.scale||scale)*authoredClipFix(def,kind);
   const al=k*(g.alpha>0?g.alpha:0.65);
   window.__HV_GHOST_DRAW=(window.__HV_GHOST_DRAW||0)+1;
   // Measurement log for the QA pass: bake canvas size vs the idle frame's own cell, the body scale in use, and the
   // ghost/body world coordinates (body is logged at its idle slot from the same frame).
   window.__HV_GHOST_LAST={x:g.x,y:g.y,bodyX:u.x,bodyY:u.y,base,alpha:al,kind,frame:g.frame,tint,
    bakeW:gs.canvas.width,bakeH:gs.canvas.height,frameW:gs.clip.cellW,frameH:gs.clip.cellH,
    pivot:gs.clip.pivot,foot:gs.clip.foot,age:Math.round(age),ms:g.ms,hold:g.holdMs};
   ctx.save();
   ctx.translate(g.x,g.y);ctx.scale(mirror?-base:base,base);
   ctx.globalAlpha*=al;
   // No blur, no glow, no gradient: a crisp solid plate so the silhouette keeps head, shoulders, torso and legs.
   ctx.drawImage(gs.canvas,-gs.clip.pivot,-gs.clip.foot,gs.clip.cellW,gs.clip.cellH);
   ctx.restore();
  }
 }
 if(!list.length)authoredGhosts.delete(u.id);
}
// ---- Bạch Hổ "pounce" lunge (opt-in: hero.json battle.actions.<kind>.lunge.mode:"pounce") -------------------
// Owner 12/12/2026 ("lao đến cắn tự nhiên"): the white tiger must LUNGE and BITE with natural motion —
// anticipation crouch, accelerating dash with stretch + afterimages + dust, jaws-snap impact, ease-out
// spring back. Only a hero that declares mode:"pounce" enters this path; every other lunging hero keeps
// the old tweenUnit slide. All particles are procedural (no new art); the bite itself stays the owner's
// giant-tiger VFX through the existing bite layer.
var authoredPounceDust=[],authoredPounceFx=[];
function authoredPouncePuff(x,y,n,spread,up){
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return;
 for(let i=0;i<n;i++){const sp=(spread||26)*(0.4+Math.random()*0.8);
  authoredPounceDust.push({x:x+(Math.random()-0.5)*14,y:y-2,vx:sp*(Math.random()<0.5?-1:1),vy:-(up||18)*(0.3+Math.random()*0.7),r:2.5+Math.random()*3.5,at:performance.now(),ms:380+Math.random()*220});}
 if(authoredPounceDust.length>160)authoredPounceDust.splice(0,authoredPounceDust.length-160);
}
function authoredPounceEmbers(x,y,n){
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return;
 for(let i=0;i<n;i++)authoredPounceFx.push({kind:'ember',x:x+(Math.random()-0.5)*30,y:y-10-Math.random()*20,vx:(Math.random()-0.5)*14,vy:-22-Math.random()*26,r:1.2+Math.random()*1.6,at:performance.now(),ms:700+Math.random()*400});
}
function authoredPounceBite(x,y,forward){
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return;
 // Cream flash CORE at the jaws: tiny (radius ~16 px), ~90 ms (≤2 painted frames) — never a full-screen flash.
 authoredPounceFx.push({kind:'core',x,y,at:performance.now(),ms:90,r:16});
 // Three orange/gold claw arcs raking across the bite point (coloured glow, white only in the tiny core).
 for(let i=0;i<3;i++)authoredPounceFx.push({kind:'arc',x,y,forward,at:performance.now()+i*40,ms:220,r:20+i*8,seed:i});
}
function drawAuthoredPounceLayer(ctx,time){
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION){authoredPounceDust.length=0;authoredPounceFx.length=0;return;}
 const now=performance.now();
 for(let i=authoredPounceDust.length-1;i>=0;i--){
  const p=authoredPounceDust[i],age=now-p.at;if(age>p.ms){authoredPounceDust.splice(i,1);continue;}
  const k=age/p.ms,dt=age/1000;
  ctx.save();ctx.globalAlpha=0.34*(1-k);
  ctx.fillStyle='rgb(186,168,138)';
  ctx.beginPath();ctx.arc(p.x+p.vx*dt,p.y+p.vy*dt+14*dt*dt,p.r*(1+k*1.6),0,Math.PI*2);ctx.fill();ctx.restore();
 }
 for(let i=authoredPounceFx.length-1;i>=0;i--){
  const f=authoredPounceFx[i],age=now-f.at;
  if(age<0)continue;
  if(age>f.ms){authoredPounceFx.splice(i,1);continue;}
  const k=age/f.ms;
  ctx.save();
  if(f.kind==='core'){
   const a=0.85*(1-k),r=f.r*(0.7+0.5*k);
   const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,r);
   g.addColorStop(0,`rgba(246,231,196,${a})`);g.addColorStop(0.55,`rgba(240,214,160,${a*0.55})`);g.addColorStop(1,'rgba(240,214,160,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,r,0,Math.PI*2);ctx.fill();
  }else if(f.kind==='arc'){
   ctx.globalAlpha=0.8*(1-k);
   ctx.strokeStyle=f.seed===1?'#d9a441':'#e8862a';
   ctx.lineWidth=3-1.6*k;ctx.lineCap='round';
   const dir=f.forward||1,a0=(-0.6+f.seed*0.45)*dir,a1=a0+1.5*dir;
   ctx.beginPath();ctx.arc(f.x,f.y,f.r*(0.8+0.45*k),Math.min(a0,a1),Math.max(a0,a1));ctx.stroke();
  }else if(f.kind==='ember'){
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=0.7*(1-k);
   ctx.fillStyle='#e8b34a';
   ctx.beginPath();ctx.arc(f.x+f.vx*age/1000,f.y+f.vy*age/1000,f.r*(1-k*0.5),0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
}
// Accelerating dash (ease-in p²): the crouch stores the energy, the body drives forward — never a
// constant-speed slide. Run-pose afterimages + a low dust streak spawn along the path. ease:'out' is the
// spring-back (fast leave, soft landing). Resolves false when the battle changed mid-tween.
function authoredPounceTween(actor,from,to,ms,battleId,opts={}){
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION){actor.x=to.x;actor.y=to.y;return Promise.resolve(battleId===state.battleId);}
 const dur=Math.max(1,typeof motionDuration==='function'?motionDuration(ms):ms),t0=performance.now();
 const nG=Number(opts.ghosts)||0,out=opts.ease==='out';let gIdx=0,lastDust=0;
 const forward=to.x>=from.x?1:-1;
 return new Promise(resolve=>{
  function step(now){
   if(battleId!==state.battleId)return resolve(false);
   const p=(typeof __hvIsSkipping==='function'&&__hvIsSkipping())?1:Math.min(1,(now-t0)/dur);
   const e=out?1-Math.pow(1-p,2.4):p*p;
   actor.x=from.x+(to.x-from.x)*e;actor.y=from.y+(to.y-from.y)*e;
   if(nG&&gIdx<nG&&p>=0.12+0.66*gIdx/nG){
    authoredPushGhost(actor,{x:actor.x,y:actor.y,at:now,ms:Number(opts.ghostMs)||420,holdMs:70,kind:'run',frame:(gIdx*4)%18,dirX:forward,scale:authoredScale(actor),tint:opts.ghostTint||'#e8d9b0',alpha:0.4});
    gIdx++;
   }
   if(!out&&now-lastDust>45&&p<0.95){lastDust=now;authoredPouncePuff(actor.x-forward*10,actor.y,2,16,10);}
   if(p>=1)return resolve(true);
   requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
 });
}
// ---- Cú lướt có lực (owner 19/12/2026, video tham khảo "cách làm cú lướt nhanh và mạnh hơn") ----------------
// Every generic lunge (hero.json battle.actions.<kind>.lunge with no mode) and NYX's ultimate blink get six
// procedural layers, all coloured with the hero's own host.col and never white (owner rule 17/12/2026):
//  1 stretch + forward lean on the first dash frame, easing out over the dash;
//  2 a short colour body flash (the reference's white flash, recoloured) + a ground ring at the start spot;
//  3 a few short tinted afterimages along the path;
//  4 dust + floor streaks thrown backwards from the feet;
//  5 a tapered slash from the start spot to the body, fading right after arrival;
//  6 a hard stop: narrow/tall squash leaning forward, then a damped spring back to the normal pose.
// Path, dashMs, hits, damage and every marker are unchanged; the dash curve only front-loads its speed (ease-out)
// so the body leaves hard and still lands on time. Bạch Hổ's pounce and Tu La's step keep their own code paths.
// Opt-out per action: lunge.dashFeel:false. Off under reduced motion.
var authoredDashPose=new Map(),authoredDashFx=[];
function authoredDashReduced(){return typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;}
// Hero colour, optionally lifted toward its own pale shade; channels are capped at 235 so it never reads white.
function authoredDashTint(def,lift){
 // def is the battle descriptor (AUTHORED_HEROES row): its col is hero.json host.col (battleDescriptor).
 const hx=String(def?.col||def?.host?.col||'#c9a641').replace('#','');
 let rgb=[0,2,4].map(i=>parseInt(hx.slice(i,i+2),16));
 if(!rgb.every(Number.isFinite))rgb=[201,166,65];
 const L=Math.max(0,Math.min(0.5,Number(lift)||0));
 rgb=rgb.map(c=>Math.min(235,Math.round(c+(235-c)*L)));
 return {r:rgb[0],g:rgb[1],b:rgb[2],hex:'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')};
}
function authoredDashRgba(c,a){return `rgba(${c.r},${c.g},${c.b},${Math.max(0,Math.min(1,a)).toFixed(3)})`;}
function authoredDashKick(x,y,dir,h,col,n){
 const now=performance.now();
 for(let i=0;i<n;i++)authoredDashFx.push({kind:'dust',x:x-dir*Math.random()*10,y:y-1,vx:-dir*(40+Math.random()*90),vy:-(12+Math.random()*30),r:2+Math.random()*3.2,at:now,ms:320+Math.random()*200});
 for(let i=0;i<Math.ceil(n/2);i++)authoredDashFx.push({kind:'streak',x:x-dir*4,y:y-1-Math.random()*Math.max(3,h*0.05),vx:-dir*(170+Math.random()*120),len:14+Math.random()*26,at:now+i*18,ms:200+Math.random()*80,col});
 if(authoredDashFx.length>220)authoredDashFx.splice(0,authoredDashFx.length-220);
}
// Layers 1, 2, 4 and the live slash (5) at the first dash frame.
// trail (lunge.trail, a clip of the hero's own): the painted streak takes the place of the code-drawn ring and slash.
function authoredDashStart(actor,def,from,to,ms,trail){
 if(authoredDashReduced()||!actor)return;
 const now=performance.now(),dir=to.x>=from.x?1:-1,h=authoredBodyHeight(actor),col=authoredDashTint(def,0),pale=authoredDashTint(def,0.42);
 authoredDashPose.set(actor.id,{at:now,ms:Math.max(1,ms),dir,stopped:false,stopAt:0,col});
 if(trail&&def?.clips?.[trail])authoredDashFx.push({kind:'slash',paint:trail,def,actor,x0:from.x,y0:from.y-h*0.42,dir,h,at:now,live:Math.max(1,ms),fade:130});
 else{
 authoredDashFx.push({kind:'ring',x:from.x,y:from.y,at:now,ms:320,r0:h*0.08,r1:h*0.55,col});
 authoredDashFx.push({kind:'slash',actor,x0:from.x,y0:from.y-h*0.45,dir,h,at:now,live:Math.max(1,ms),fade:120,col:pale,core:col});
 }
 authoredDashKick(from.x,from.y,dir,h,col,7);
}
// Layer 6 on arrival (and the slash stops following the body).
function authoredDashStop(actor){
 const p=actor&&authoredDashPose.get(actor.id);if(!p)return;
 const now=performance.now();p.stopped=true;p.stopAt=now;
 for(const f of authoredDashFx)if(f.kind==='slash'&&f.actor===actor&&!f.end)f.end={x:actor.x,y:actor.y,at:now};
 authoredDashKick(actor.x,actor.y,-p.dir,authoredBodyHeight(actor),p.col,3);
}
function authoredDashAbort(actor){if(actor)authoredDashPose.delete(actor.id);}
// Generic lunge tween: same from/to/ms as tweenUnit, ease-out cubic (hard start, soft landing on time), with
// afterimages and running dust. Resolves false when the battle changed mid-dash.
function authoredDashTween(actor,to,ms,battleId,def,trail){
 if(authoredDashReduced()||(typeof __hvIsSkipping==='function'&&__hvIsSkipping())){actor.x=to.x;actor.y=to.y;return Promise.resolve(battleId===state.battleId);}
 const from={x:actor.x,y:actor.y},dur=Math.max(1,typeof motionDuration==='function'?motionDuration(ms):ms),t0=performance.now();
 authoredDashStart(actor,def,from,to,dur,trail);
 const dir=to.x>=from.x?1:-1,ghostAt=[0.18,0.42,0.66];let gi=0,lastDust=t0;
 return new Promise(resolve=>{
  function step(now){
   if(battleId!==state.battleId){authoredDashAbort(actor);return resolve(false);}
   const p=(typeof __hvIsSkipping==='function'&&__hvIsSkipping())?1:Math.min(1,(now-t0)/dur);
   const e=1-Math.pow(1-p,3);
   actor.x=from.x+(to.x-from.x)*e;actor.y=from.y+(to.y-from.y)*e;
   const pose=authoredDashPose.get(actor.id);
   if(gi<ghostAt.length&&p>=ghostAt[gi]&&pose){
    authoredPushGhost(actor,{x:actor.x,y:actor.y,at:now,ms:150,holdMs:0,kind:pose.kind||'idle',frame:pose.frame||0,dirX:actor.team===TEAM_ENEMY?-1:1,scale:authoredScale(actor),tint:pose.col.hex,alpha:0.34-gi*0.07});
    gi++;
   }
   if(now-lastDust>50&&p<0.9){lastDust=now;authoredDashKick(actor.x,actor.y,dir,authoredBodyHeight(actor),pose?.col||authoredDashTint(def,0),2);}
   if(p>=1){authoredDashStop(actor);return resolve(true);}
   requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
 });
}
// NYX ultimate blink has no tween: ring + dust where she vanishes, the slash drawn straight to where she appears,
// and the hard stop on arrival.
function authoredDashBlinkOut(actor,def,origin,anchor){
 if(authoredDashReduced()||!actor)return;
 const now=performance.now(),dir=anchor.x>=origin.x?1:-1,h=authoredBodyHeight(actor),col=authoredDashTint(def,0);
 authoredDashFx.push({kind:'ring',x:origin.x,y:origin.y,at:now,ms:320,r0:h*0.08,r1:h*0.55,col});
 authoredDashKick(origin.x,origin.y,dir,h,col,7);
}
function authoredDashBlinkIn(actor,def,origin,anchor){
 if(authoredDashReduced()||!actor)return;
 const now=performance.now(),dir=anchor.x>=origin.x?1:-1,h=authoredBodyHeight(actor),col=authoredDashTint(def,0);
 authoredDashFx.push({kind:'slash',actor,x0:origin.x,y0:origin.y-h*0.45,dir,h,at:now,live:1,fade:220,col:authoredDashTint(def,0.42),core:col,end:{x:anchor.x,y:anchor.y,at:now}});
 authoredDashPose.set(actor.id,{at:now,ms:1,dir,stopped:true,stopAt:now,col});
 authoredDashKick(anchor.x,anchor.y,-dir,h,col,4);
}
// Body pose for drawAuthoredHero: {sx,sy,sk,flash} or null. Also remembers the painted clip/frame for the ghosts.
function authoredDashTransform(u,now,kind,frame){
 const p=authoredDashPose.get(u.id);if(!p)return null;
 p.kind=kind;p.frame=frame;
 if(!p.stopped){
  const t=now-p.at,k=Math.min(1,t/p.ms),a=Math.pow(1-k,1.6);
  return {sx:1+0.24*a,sy:1-0.15*a,sk:-p.dir*0.2*a,flash:t<60?0.38*(1-t/60):0,col:p.col};
 }
 const s=now-p.stopAt;
 if(s>340){authoredDashPose.delete(u.id);return null;}
 const w=Math.exp(-s/95)*Math.cos(s/150*Math.PI*2);
 return {sx:1-0.15*w,sy:1+0.12*w,sk:-p.dir*0.08*w,flash:0,col:p.col};
}
// Colour silhouette over the body (source-over, never additive, so it cannot burn to white).
function authoredDashFlash(ctx,def,kind,frame,x,y,scale,mirror,alpha,col){
 const key=def.clips[kind]?kind:'idle',g=authoredGhostSprite(def,key,Math.floor(frame),col.hex);if(!g)return;
 const c=g.clip,w=c.cellW*scale,h=c.cellH*scale,dx=mirror?x-(c.cellW-c.pivot)*scale:x-c.pivot*scale,dy=y-c.foot*scale;
 ctx.save();ctx.globalAlpha*=Math.min(1,alpha);
 if(mirror){ctx.translate(dx+w,dy);ctx.scale(-1,1);ctx.drawImage(g.canvas,0,0,w,h);}else ctx.drawImage(g.canvas,dx,dy,w,h);
 ctx.restore();
}
// Front layer (drawAuthoredClones): rings, slashes, dust and floor streaks.
function drawAuthoredDashLayer(ctx){
 if(authoredDashReduced()){authoredDashFx.length=0;authoredDashPose.clear();return;}
 if(!authoredDashFx.length)return;
 const now=performance.now();
 for(let i=authoredDashFx.length-1;i>=0;i--){
  const f=authoredDashFx[i],age=now-f.at;
  if(age<0)continue;
  ctx.save();
  if(f.kind==='ring'){
   if(age>f.ms){ctx.restore();authoredDashFx.splice(i,1);continue;}
   const k=age/f.ms,e=1-Math.pow(1-k,2.2),r=f.r0+(f.r1-f.r0)*e;
   ctx.strokeStyle=authoredDashRgba(f.col,0.85*(1-k));ctx.lineWidth=Math.max(0.6,4.2*(1-k));
   ctx.beginPath();ctx.ellipse(f.x,f.y-2,r,r*0.32,0,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle=authoredDashRgba(f.col,0.45*(1-k));ctx.lineWidth=Math.max(0.5,2*(1-k));
   ctx.beginPath();ctx.ellipse(f.x,f.y-2,r*0.62,r*0.2,0,0,Math.PI*2);ctx.stroke();
  }else if(f.kind==='slash'){
   const endAt=f.end?f.end.at:0,fadeK=f.end?(now-endAt)/f.fade:0;
   if(fadeK>=1||(!f.end&&age>f.live+600)){ctx.restore();authoredDashFx.splice(i,1);continue;}
   const tip=f.end||f.actor,tx=tip.x-f.dir*f.h*0.16,ty=tip.y-f.h*0.45;
   const len=Math.hypot(tx-f.x0,ty-f.y0);
   if(len>4&&f.paint){
    const c=f.def.clips[f.paint],n=c.frames,fr=f.end?Math.min(n-1,1+Math.floor(fadeK*(n-1))):0,L=len+f.h*.5;
    ctx.translate((f.x0+tx)/2-f.dir*f.h*.1,(f.y0+ty)/2);ctx.rotate(Math.atan2(ty-f.y0,Math.abs(tx-f.x0))*f.dir);ctx.scale(L/c.cellW*f.dir,f.h*.17/c.cellH);ctx.globalAlpha*=.85*(1-Math.max(0,fadeK));authoredSprite(ctx,f.def,f.paint,fr,0,0,1,false);
   }else if(len>4){
    const a=0.8*(1-Math.max(0,fadeK)),wid=f.h*0.085*(1-0.5*Math.max(0,fadeK)),nx=-(ty-f.y0)/len,ny=(tx-f.x0)/len;
    const g=ctx.createLinearGradient(f.x0,f.y0,tx,ty);
    g.addColorStop(0,authoredDashRgba(f.col,0));g.addColorStop(0.55,authoredDashRgba(f.col,a*0.55));g.addColorStop(1,authoredDashRgba(f.col,a));
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(f.x0,f.y0);ctx.lineTo(tx+nx*wid,ty+ny*wid);
    ctx.quadraticCurveTo(tx+f.dir*wid*1.2,ty,tx-nx*wid,ty-ny*wid);ctx.closePath();ctx.fill();
    // thin saturated core line so the slash keeps the hero's hue at its brightest point
    const g2=ctx.createLinearGradient(f.x0,f.y0,tx,ty);
    g2.addColorStop(0,authoredDashRgba(f.core,0));g2.addColorStop(1,authoredDashRgba(f.core,a*0.9));
    ctx.strokeStyle=g2;ctx.lineWidth=Math.max(0.8,wid*0.35);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(f.x0+(tx-f.x0)*0.25,f.y0+(ty-f.y0)*0.25);ctx.lineTo(tx,ty);ctx.stroke();
   }
  }else if(f.kind==='dust'){
   if(age>f.ms){ctx.restore();authoredDashFx.splice(i,1);continue;}
   const k=age/f.ms,dt=age/1000;
   ctx.globalAlpha=0.36*(1-k);ctx.fillStyle='rgb(176,160,134)';
   ctx.beginPath();ctx.arc(f.x+f.vx*dt*(1-k*0.4),f.y+f.vy*dt+40*dt*dt,f.r*(1+k*1.4),0,Math.PI*2);ctx.fill();
  }else if(f.kind==='streak'){
   if(age>f.ms){ctx.restore();authoredDashFx.splice(i,1);continue;}
   const k=age/f.ms,dt=age/1000,x=f.x+f.vx*dt,l=f.len*(1-k*0.6);
   ctx.strokeStyle=authoredDashRgba(f.col,0.75*(1-k));ctx.lineWidth=Math.max(0.6,1.8*(1-k));ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(x,f.y);ctx.lineTo(x-Math.sign(f.vx)*l,f.y);ctx.stroke();
  }
  ctx.restore();
 }
}
// One idle cell per hero on the field (a small canvas of its own, renewed about twice a second).
var authoredSpares=new Map();
function authoredSpareKeep(def,frame,u,time){
 if(typeof document==='undefined'||!document.createElement)return;
 const old=authoredSpares.get(u.id);if(old&&old.def===def&&time>=old.at&&time-old.at<450)return;
 const c=def.clips.idle,i=Math.floor(frame/c.pageFrames),page=c.pages[i],local=frame-i*c.pageFrames,im=authoredPage(def,'idle',i,page,c);if(!authoredReady(im))return;
 try{
  const cv=old&&old.def===def?old.cv:document.createElement('canvas');if(cv.width!==c.cellW||cv.height!==c.cellH){cv.width=c.cellW;cv.height=c.cellH;}
  const g=cv.getContext('2d');if(!g)return;
  g.clearRect(0,0,c.cellW,c.cellH);g.drawImage(im,local%page.cols*c.cellW,Math.floor(local/page.cols)*c.cellH,c.cellW,c.cellH,0,0,c.cellW,c.cellH);
  authoredSpares.set(u.id,{def,cv,at:time});
 }catch(_){}
}
function authoredSpareDraw(ctx,def,u,scale,mirror){
 const k=authoredSpares.get(u.id);if(!k||k.def!==def||u.hp<=0)return false;
 const c=def.clips.idle;window.__HV_AUTHORED_SPARED=(window.__HV_AUTHORED_SPARED||0)+1;
 ctx.save();ctx.translate(u.x,u.y);ctx.scale(mirror?-scale:scale,scale);ctx.drawImage(k.cv,-c.pivot,-c.foot,c.cellW,c.cellH);ctx.restore();return true;
}
function drawAuthoredHero(ctx,u,time){
 warmAuthoredBattle();
 const def=authoredDef(u);
 let m=authoredMotions.get(u.id),elapsed=m?(m.clock?vfxClockAge(m.clock,time-m.start):(time-m.start)*m.speed):0;
 if(m&&authoredMotionExpired(m,elapsed)){authoredMotions.delete(u.id);m=null;}
 const idle=def.clips.idle,scale=authoredScale(u),mirror=u.team===TEAM_ENEMY;
 if(u.hp<=0&&m?.kind!=='fall-die')return;
 if(m?.acting&&drawAuthoredActingBody(ctx,u,def,m,elapsed,time))return;
 // Khaos on his wave: the body is painted over the roster (drawAuthoredSurfOver); the HUD rises with him.
 if(m?.surf&&authoredSurfLive(m.surf)){if(u.hp>0)drawUnitHud(ctx,Object.assign(Object.create(u),{y:u.y-Math.min(m.surf.surf.lift||0,authoredBodyHeight(u)*.35)}),time,1);return;}
 // Painted basic scenes: the victim's back layer goes under him; the caster's body follows the scene.
 if(typeof drawAuthoredSceneBack==='function'&&authoredActions.size)drawAuthoredSceneBack(ctx,u);
 if(m?.scenic&&authoredSceneLive(m.scenic)&&m.scenic.scenic.age!=null){const sc=m.scenic.scenic;if(!sc.far){authoredSceneLayer(ctx,m.scenic,'mid');drawAuthoredSceneBody(ctx,m.scenic);}if(u.hp>0)drawUnitHud(ctx,Object.assign(Object.create(u),{y:u.y-Math.min(sc.lift||0,authoredBodyHeight(u)*.35)}),time,1);return;}
 let kind=m?m.kind:'idle';
 // Idle frames run on the roster's shared idle rhythm (idle-sway.js); actions keep their own clock.
 const idleTime=typeof idleSway!=='undefined'&&idleSway?idleSway.elapsed(u,time,idle.durationMs):time;
 const frame=m?authoredBodyFrame(def,m,elapsed):Math.floor(idleTime*idle.frames/idle.durationMs)%idle.frames;
 const hover=m?.volley?null:(m?.kind==='basic'?def.battle.actions?.basic?.hover:null);
 // volley (Thổ A ultimate): own hover window and its own crop of the spear already drawn flying in the ATK frames.
 const hoverY=m?.volley?authoredVolleyHover(u,m.volley,elapsed,m.duration):hover?authoredHoverOffset(u,hover,elapsed,m.duration):0;
 const clipRight=m?.volley?authoredVolleyClipRight(m.volley,frame):hover&&frame===hover.afterReleaseFrame?hover.afterReleaseClipRight:undefined;
 const jumpY=m&&def.battle.actions?.[kind]?.jump&&typeof authoredJumpOffset==='function'?authoredJumpOffset(def,m,elapsed,m.lungeId&&typeof getUnit==='function'?getUnit(m.lungeId):null):0;
 // Knocked-down jerk: while the collapse is being cut short the body is drawn a little higher (10-15% of its
 // height) on top of the frame roll-back, so the stutter reads as "giật lên chút rồi ngã tiếp".
 const jerkY=m&&m.fall?authoredFallJerk(m,elapsed)*authoredBodyHeight(u)*0.10:0;
 // Pounce pose modifiers (opt-in, see authoredPounceTween): anticipation lean-back + squash, dash stretch
 // along the motion, and the body hides while the giant-tiger bite VFX owns the target (it IS the tiger).
 const pn=m?.pounce;
 let pnX=0,pnY=0,pnSX=1,pnSY=1,pnHide=false,pnGlint=false;
 if(pn){
  if(elapsed<pn.dashFrom){const k=Math.min(1,elapsed/Math.max(1,pn.dashFrom));pnX=-pn.forward*5*k;pnY=3*k;pnSX=1+0.03*k;pnSY=1-0.05*k;pnGlint=elapsed>pn.dashFrom-180;}
  else if(elapsed<pn.dashTo){pnSX=1+(pn.stretch||0.12);pnSY=1-(pn.stretch||0.12)*0.6;}
  else if(elapsed<pn.returnFrom)pnHide=true;
 }
 if(m){m.lastFrame=frame;m.lastKind=kind;}
 // NYX blink (see performAuthoredAction): the body is hidden between blink-out and arrival, and a purple afterimage
 // of the same frame fades at the origin (blink-out) and at the target (blink-in). Heroes without blink never reach this.
 const bl=m?.blink;
 if(bl){
  // The origin streak stands on the IDLE slot NYX just left (outPos is stamped at outAt, before the teleport), never
  // at her current position: painting it at u.x drew a dash trail behind the body at the target instead.
  // The afterimage pose is FIXED at the first idle frame: a frame from the running idle clock made the ghost a
  // different pose every time and it read as a puff of smoke rather than her standing silhouette.
  if(bl.vanishedAt&&!bl.ghostOut){bl.ghostOut=1;const o=bl.outPos||bl.origin;authoredPushGhost(u,{x:o.x,y:o.y,at:bl.vanishedAt,ms:bl.afterimageMs,holdMs:bl.afterimageHoldMs,kind:'idle',frame:0,dirX:(bl.anchor.x<o.x?-1:1),scale,tint:bl.tint,alpha:Number(bl.alpha)||0.65});}
  // The target-side afterimage uses the IDLE pose too: the first ultimate frames are an empty wind-up
  // (measured: only ~12 purple pixels), so the arrival ghost was invisible in the video.
  if(bl.arrivedAt&&!bl.ghostIn){bl.ghostIn=1;authoredPushGhost(u,{x:bl.anchor.x,y:bl.anchor.y,at:bl.arrivedAt,ms:bl.afterimageMs,holdMs:bl.afterimageHoldMs,kind:'idle',frame:0,dirX:(bl.anchor.x>=bl.origin.x?1:-1),scale,tint:bl.tint,alpha:Number(bl.alpha)||0.65,back:1});}
 }
 // Origin/return echoes draw on the front layer (see drawAuthoredClones); the arrival echo draws back here, before
 // the body, so the real heroine at the target is never covered by her own afterimage.
 drawAuthoredGhosts(ctx,u,scale,mirror,true);
 if(bl&&bl.vanishedAt&&!bl.arrived)return;
 // Pounce bite window: the body is the giant-tiger VFX now (drawn by drawAuthoredBiteLayer); hide the slot
 // body so the two tigers never overlap. Ghosts still fade above (drawAuthoredClones).
 if(pnHide)return;
 // Pounce lean/squash/stretch is a transform around the foot; the body draw call below stays byte-identical
 // for every non-pounce hero (NYX guards that exact line).
 const pnActive=!!pn&&(pnSX!==1||pnSY!==1||pnX!==0||pnY!==0);
 // cinematic.feel victim knock-back (opt-in, set only by an attacker's feel block): offsets the whole draw.
 let kn=typeof authoredFeel!=='undefined'&&authoredFeel.knocks.size?authoredFeelKnock(u,time):null;
 if(typeof ultActing!=='undefined')kn=ultActing.victim(u,time,kn);
 // Đòn đánh thường có lực: the attacker drives into the blow (melee) or kicks back on release (ranged).
 const bp=(typeof authoredBasicPush!=='undefined'&&authoredBasicPush.size?authoredBasicPushOffset(u,time):0)+(m&&typeof authoredWindupOffset==='function'?authoredWindupOffset(u,def,m,elapsed):0);
 if(bp){ctx.save();ctx.translate(bp,0);}
 const sq=(typeof authoredSurfPress==='function'?authoredSurfPress(u):null)||(typeof authoredScenePress==='function'?authoredScenePress(u):null);
 if(sq){ctx.save();ctx.translate(u.x+sq.dx,u.y+(sq.dy||0));if(sq.rot){const hh=authoredBodyHeight(u)*.5;ctx.translate(0,-hh);ctx.rotate(sq.rot);ctx.translate(0,hh);}ctx.transform(1,0,sq.sk,1,0,0);ctx.scale(sq.sx,sq.sy);ctx.translate(-u.x,-u.y);}
 if(kn){ctx.save();ctx.translate(kn.dx,kn.dy);if(kn.sx){ctx.translate(u.x,u.y);ctx.transform(1,0,kn.sk,1,0,0);ctx.scale(kn.sx,kn.sy);ctx.translate(-u.x,-u.y);}
  if(kn.rot){const hh=authoredBodyHeight(u)*.45;ctx.translate(u.x,u.y-hh);ctx.rotate(kn.rot*Math.PI/180);ctx.translate(-u.x,-u.y+hh);}}
 const ab=typeof authoredActBody==='function'?authoredActBody(u,def,m,elapsed):null;
 if(ab){ctx.save();ctx.translate(u.x+ab.x,u.y+ab.y);ctx.transform(1,0,ab.sk,1,0,0);ctx.scale(ab.sx,ab.sy);ctx.translate(-u.x,-u.y);}
 if(pnActive){ctx.save();ctx.translate(u.x+pnX,u.y+pnY);ctx.scale(pnSX,pnSY);ctx.translate(-u.x,-u.y);}
 // Cú lướt (see authoredDashTransform): stretch/lean on the dash, squash-and-spring on the stop, around the foot.
 const dsh=!pnActive&&authoredDashPose.size?authoredDashTransform(u,performance.now(),def.clips[kind]?kind:'idle',frame):null;
 if(dsh){ctx.save();ctx.translate(u.x,u.y);ctx.transform(1,0,dsh.sk,1,0,0);ctx.scale(dsh.sx,dsh.sy);ctx.translate(-u.x,-u.y);}
 if(typeof authoredFormClip==='function')kind=authoredFormClip(u,def,def.clips[kind]?kind:'idle');
 let painted=authoredSprite(ctx,def,def.clips[kind]?kind:'idle',frame,u.x,u.y-hoverY-jumpY-jerkY,scale*authoredClipFix(def,kind),mirror,{clipRight});
 if(dsh){if(dsh.flash>0.01&&painted)authoredDashFlash(ctx,def,kind,frame,u.x,u.y-hoverY-jumpY-jerkY,scale*authoredClipFix(def,kind),mirror,dsh.flash,dsh.col);ctx.restore();}
 if(pnActive)ctx.restore();
 if(ab)ctx.restore();
 if(kn){if(kn.flash>0.01&&painted)authoredFeelFlash(ctx,def,kind,frame,u.x,u.y-hoverY-jumpY-jerkY,scale*authoredClipFix(def,kind),mirror,kn.flash,kn.color);ctx.restore();}
 if(sq)ctx.restore();
 if(bp)ctx.restore();
 // While an action page is still decoding keep the idle pose instead of an empty slot.
 if(!painted&&kind!=='idle')painted=authoredSprite(ctx,def,'idle',Math.floor(idleTime*idle.frames/idle.durationMs)%idle.frames,u.x,u.y,scale*authoredClipFix(def,'idle'),mirror);
 // The page cache may evict a page that is on screen when an action needs room, and it takes a few frames to come
 // back: hold the last idle cell meanwhile, so nobody blinks out of the field.
 if(painted){if(kind==='idle')authoredSpareKeep(def,frame,u,time);}
 else painted=authoredSpareDraw(ctx,def,u,scale*authoredClipFix(def,'idle'),mirror);
 // No opaque portrait fallback (it rendered as a white card on iPhone). While the idle page
 // is still decoding the slot shows only its HUD; pages are small enough to arrive in <1 s.
 if(!painted)window.__HV_AUTHORED_UNPAINTED=(window.__HV_AUTHORED_UNPAINTED||0)+1;
 // Anticipation eye glint: a tiny coloured (gold) additive dot at the head, last 180 ms of the crouch.
 if(pnGlint){const ph=authoredBodyHeight(u);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=0.75;ctx.fillStyle='#e8b34a';ctx.beginPath();ctx.arc(u.x+pn.forward*ph*0.16,u.y-ph*0.72,2.6,0,Math.PI*2);ctx.fill();ctx.restore();}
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
 // Pounce dust / claw arcs / embers paint on the front layer, after every unit (opt-in particles only).
 drawAuthoredPounceLayer(ctx,time);
 // Cú lướt rings / slashes / dust / floor streaks (generic lunges and NYX blink).
 drawAuthoredDashLayer(ctx);
 // Blink afterimages paint here, on the front layer, after every unit: drawn inside drawAuthoredHero they sat in
 // NYX's depth slot, so a nearer ally painted over the ghost's legs and the afterimage looked sunk into the floor.
 for(const u of list){
  if(!u||!authoredGhosts.has(u.id))continue;
  drawAuthoredGhosts(ctx,u,authoredScale(u),u.team===TEAM_ENEMY,false);
 }
 // Owner 03/12/2026: a drawOnTop attacker (NYX) paints after every unit while she stands beside the victim, and
 // that hid the victim's topple. Repaint that victim's own body above her for the whole fall. Opt-in: only when
 // the attacker declares battle.drawOnTop, so every other hero keeps the normal depth order.
 for(const v of list){
  if(!v||(v.hp<=0&&!v.deathHeld))continue; // a body held up by the death hold (owner 21/12/2026) still topples on top
  const m=authoredMotions.get(v.id);if(!m||!m.fall||!m.by)continue;
  const a=typeof getUnit==='function'?getUnit(m.by):null;if(!a||a.id===v.id)continue;
  const ad=authoredDef(a);if(!ad||ad.battle?.drawOnTop!==true)continue;
  if(authoredDrawPriority(a)<1)continue;
  const vd=authoredDef(v);if(!vd||!vd.clips['fall-die'])continue;
  const el=m.clock?vfxClockAge(m.clock,time-m.start):(time-m.start)*m.speed;
  if(el<0||el>=m.duration)continue;
  const fr=authoredBodyFrame(vd,m,el);if(fr<0)continue;
  const jerk=authoredFallJerk(m,el)*authoredBodyHeight(v)*0.10;
  window.__HV_FALL_REPAINT=(window.__HV_FALL_REPAINT||0)+1;
  authoredSprite(ctx,vd,'fall-die',fr,v.x,v.y-jerk,authoredScale(v)*authoredClipFix(vd,'fall-die'),v.team===TEAM_ENEMY);
 }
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
// ---- Tướng chết sau khi đòn diễn xong (owner 21/12/2026: "Tướng chết thì phải đợi đòn đánh diễn hoạt xong mới được biến
// mất khỏi trận") -----------------------------------------------------------------------------------------------------
// The battle's death hold (DEATH_HOLD_V1 in battle.html) keeps a foe killed mid-action standing until the action's last
// strike on it. These are the authored hooks: the hit plan says when a held body is spent, and a held body still plays
// its own hit reaction (hit clip, or the attacker's fallOnHit topple) on every strike that reaches it. Presentation only.
function authoredDeathHold(){return typeof deathHold!=='undefined'&&deathHold?deathHold:null;}
function authoredHeldHit(target,source){
 if(!target||!isAuthoredHero(target)||!(target.deathHeld))return false;
 authoredHeroEvent({type:'damage',targetId:target.id,sourceId:source?source.id:null,amount:0,heldDeath:true});
 return true;
}
function authoredHeldRelease(ids){const h=authoredDeathHold();if(h)h.release(ids);}
function authoredHeroEvent(event){
 if(!authoredBursts)return;
 const target=getUnit(event.targetId),source=getUnit(event.sourceId);
 for(const def of new Set([authoredDef(source),authoredDef(target)].filter(Boolean))){
  const spec=def.battle.events?.[event.type];
  if(spec&&target){
   // One event landing on a whole team in the same beat is one sound, not one copy per body.
   const now=performance.now(),heard=authoredBursts.some(b=>b.spec===spec&&b.type===event.type&&now-b.start<60);
   authoredBursts.push({def,spec,type:event.type,target,start:now,speed:authoredSpeed(),battleId:state.battleId});if(!heard)authoredPlay(spec.sfx,null,authoredSpeed());
  }
 }
 if((event.type==='damage'||event.type==='shieldAbsorb')&&typeof authoredLegacyBasicHit==='function')authoredLegacyBasicHit(event,source,target);
 if(!isAuthoredHero(target))return;
 const def=authoredDef(target),tempo=Math.max(1,Number(def.battle.reactions?.tempo)||2),speed=authoredSpeed()*tempo;
 if(event.type==='death')authoredMotions.set(target.id,{kind:'fall-die',start:performance.now(),speed,duration:def.clips['fall-die']?.durationMs||1});
 else if(event.type==='miss'&&target.hp>0&&source&&source.id!==target.id)authoredDodge(target,source);
 // a hit fully eaten by a shield is still a hit: the body reacts the same (only the number differs)
 else if((event.type==='damage'||event.type==='shieldAbsorb')&&(target.hp>0||event.heldDeath)&&authoredAoeReaction(target,source,def))return;
 else if((event.type==='damage'||event.type==='shieldAbsorb')&&(target.hp>0||event.heldDeath)){
  const prev=authoredMotions.get(target.id);
  // Opt-in fall (owner 03/12/2026): every slash while the target is still going down adds a jerk (progress pulls
  // back a little, then continues — never swallowed, never restarted mid-fall); a slash that lands when the body
  // is already flat replays the topple from frame 0, capped by fallRepeat. The attacker's hero.json wins when it
  // declares fallOnHit (NYX knocks down any enemy); otherwise the victim's own fallOnHit still applies, so heroes
  // like Nguyet Diep / Bach Y Van Phong keep the exact behaviour they had before.
  const attacker=(event.sourceId&&event.sourceId!==target.id)?source:null;
  const attackerDef=attacker?authoredDef(attacker):null;
  const fall=authoredReactionMotion(def,prev||null,performance.now(),authoredFallConfig(def,attackerDef));
  if(prev&&prev.fall&&!fall)return;
  if(fall){
   // Remember WHO knocked the victim down: the renderer repaints this victim above that attacker when the
   // attacker is a drawOnTop hero standing on the same square (see drawAuthoredClones).
   if(attacker)fall.by=attacker.id;
   authoredMotions.set(target.id,fall);
   if(def.battle.reactions?.hitCue)authoredPlay(def.battle.reactions.hitCue,null,speed,0);
   return;
  }
  if(prev)return;
  authoredMotions.set(target.id,{kind:'hit',start:performance.now(),speed,duration:def.clips.hit?.durationMs||1});
  // The reaction clip is a motion, not a cue: play the hero's own hit sound once per reaction.
  if(def.battle.reactions?.hitCue)authoredPlay(def.battle.reactions.hitCue,null,speed,0);
 }
}
// ---- AOE reactions in sync (owner 19/12/2026: "đồng bộ animation hit và fall nếu 1 tướng có skill AOE thì toàn bộ hoặc
// 1 phần team địch chịu ảnh hưởng bởi skill đó sẽ cùng đồng bộ animation hit hoặc là fall trừ khi nhân vật né được thì
// sẽ chỉ lùi và trở lại vị trí đầu") ------------------------------------------------------------------------------------
// Before: in one AOE each victim reacted on its own terms: a hero with its own fallOnHit toppled while the rest played
// a hit clip at their own tempo (2x of clips of different lengths), a victim still inside the hit clip of the previous
// pass did not react to the next one, and a dodge showed nothing. Now, when an authored action has two or more victims:
//  - the ATTACKER decides the reaction for all of them: its reactions.fallOnHit makes every victim fall (the fall path
//    and its jerk/restart rules), otherwise every victim plays its hit clip (a victim's own fallOnHit waits for a
//    single-target hit);
//  - every hit clip lasts the same AUTHORED_AOE_HIT_MS and restarts on every pass, so the line moves as one;
//  - a victim that dodges (engine 'miss') does not take the hit: it steps back from the attacker and slides home, with
//    no flash and no hit pose (authoredDodge), and shows NÉ like the legacy path.
// Victims of an area.stage / sweep wave still react when the wave reaches them (the hit itself travels).
var AUTHORED_AOE_HIT_MS=520;
function authoredActionOf(source){
 if(!source||!authoredActions)return null;
 for(const i of authoredActions)if(i.actor===source&&i.battleId===state.battleId)return i;
 return null;
}
function authoredAoeReaction(target,source,def){
 const info=authoredActionOf(source);
 if(!info||!Array.isArray(info.targets)||info.targets.length<2||!info.targets.includes(target.id))return false;
 const now=performance.now(),prev=authoredMotions.get(target.id),atk=authoredDef(source);
 const r=atk&&atk.battle&&atk.battle.reactions&&atk.battle.reactions.fallOnHit?atk.battle.reactions:null;
 if(r){
  const fall=authoredReactionMotion(def,prev||null,now,r);
  if(fall){fall.by=source.id;authoredMotions.set(target.id,fall);if(def.battle.reactions?.hitCue)authoredPlay(def.battle.reactions.hitCue,null,authoredSpeed(),0);}
  return true;
 }
 if(prev&&(prev.fall||(prev.kind!=='hit'&&prev.kind!=='idle')))return true; // already down, or busy with its own action
 const clip=def.clips.hit;if(!clip)return true;
 const wall=AUTHORED_AOE_HIT_MS/authoredSpeed();
 authoredMotions.set(target.id,{kind:'hit',start:now,speed:clip.durationMs/wall,duration:clip.durationMs,aoe:info});
 if(def.battle.reactions?.hitCue&&!(prev&&prev.aoe===info))authoredPlay(def.battle.reactions.hitCue,null,authoredSpeed(),0);
 return true;
}
// A dodge: step back away from the attacker and slide home, nothing that reads as a hit.
var AUTHORED_DODGE={step:.16,outMs:150,backMs:360};
function authoredDodge(target,source){
 if(typeof authoredFeel==='undefined')return;
 const h=authoredBodyHeight(target),dir=target.x>=source.x?1:-1,D=AUTHORED_DODGE;
 const prev=authoredFeel.knocks.get(target.id),now=performance.now();
 if(prev&&prev.battleId===state.battleId&&!prev.dodge&&now-prev.at<prev.delay+prev.knockMs+prev.recoverMs)return;
 authoredFeel.knocks.set(target.id,{at:now,dir,h,flash:0,flashMs:1,knock:D.step*h,lift:0,delay:0,knockMs:D.outMs,recoverMs:D.backMs,battleId:state.battleId,dodge:true});
 if(typeof addFloater==='function')addFloater(target,'NÉ','#9fe8ff',true);
}
// ---- hero.json area.stage (owner 14/12/2026: "thiên biến vạn hoá các ulti ... rất nhiều tướng có ulti kiểu nhân ra
// nhiều vfx ở mỗi tướng địch ... nhìn rất đơn điệu") ------------------------------------------------------------------
// An AOE ultimate that used to play the SAME painted clip on every victim plays it ONCE as one signature event, and
// the hit travels from that event to each victim in turn. Opt-in per hero; heroes without area.stage never reach it.
//   mode  erupt : one big clip in the middle of the enemy formation, glowing fissures race out to each victim
//         fall  : the clip drops from the sky onto the middle of the formation, a ground ring rolls outwards
//         pull  : one vortex in the middle, the farthest victims are dragged in first (tendrils)
//         volley: the clip covers the formation from the caster's side, front row is hit first, back row last
//         wave  : the clip itself travels across the enemy line and hits each victim as it passes
//         chain : the clip lands on the nearest victim, then the hit jumps victim to victim (layered arc)
//   scale  clip height in body heights (default per mode), spread ms between first and last victim,
//   color  glow colour (default cinematic.feel.scorch.glow / impact.flashColor), streaks (volley, default true),
//   lift   body heights to raise the clip, fallMs (fall), lead (wave: ms of travel before the first victim),
//   impactFrame  the painted frame of the clip's own impact: the clip is started so that frame lands on hits[0]
//          (the old per-target draw started it at release, so most painted impacts came 700-1000 ms after the hit).
// Pure planner (tests call it). Times are on the action clock, like spec.hits.
// ---- Ultimate wave rhythm (owner 15/12/2026 "tập trung vào cải thiện tối đa vfx sfx") -------------------------------
// An area.stage ultimate reaches the victims wave after wave (authoredStagePlan / stageVariant), but its sound rang
// once, on hits[0]; the later waves landed in silence. Each LATER wave now re-strikes the hero's OWN ultimate-hit cue:
// only its loudest moment (AUDIO accent slice, dominant peak on the wave), a little quieter each time, plus a short
// camera jolt - the repeated-impact rhythm of Hồng Thương's attack that the owner liked. No new sound file.
// hero.json area.stage.rhythm:false turns it off for one hero.
var AUTHORED_RHYTHM={gap:110,max:5,gain:.8,decay:.88,before:90,after:240,jolt:2,ahead:160,
 // stageVariant kinds whose pieces land with an impact of their own: their landings are waves too (travelling and
 // converging kinds only count the victim hits).
 landing:['satellites','scatter','sprout','grow','rain','waves','salvo','pillars','gaze','hop','fork','strings']};
// The cue to re-strike: the hit cue named *ultimate-hit with no lead, else the first hit cue with no lead.
function authoredRhythmCue(spec){const hc=(spec&&spec.sfx||[]).filter(s=>s&&s.at==='hit'&&!(Number(s.lead)>0)&&s.cue);return (hc.find(s=>/ultimate-hit$/.test(s.cue))||hc[0]||{}).cue||null;}
// Pure: the waves after hits[0] that get a strike - victim hits and landing pieces more than `gap` after hit0 and after
// the previous strike, at most `max`; each strike is quieter by `decay`. [{at,gain}]
function authoredRhythmPlan(spec,plan,cfg=AUTHORED_RHYTHM){
 if(!spec||!plan||spec.area?.stage?.rhythm===false||!authoredRhythmCue(spec))return [];
 const hit0=Number(spec.hits?.[0])||0,out=[];
 const lands=cfg.landing&&cfg.landing.includes(plan.variant)?(plan.spawns||[]).map(p=>Number(p&&p.t)):[];
 for(const t of (plan.hits||[]).map(h=>Number(h&&h.at)).concat(lands).filter(Number.isFinite).sort((a,b)=>a-b)){
  if(out.length>=cfg.max)break;
  const prev=out.length?out[out.length-1].at:hit0;
  if(t-prev>=cfg.gap)out.push({at:t,gain:+(cfg.gain*Math.pow(cfg.decay,out.length)).toFixed(3)});
 }
 return out;
}
function authoredRhythmStrike(info,cue,r,wallAt){
 if(!cue||typeof state==='undefined'||!state.sound||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 // priority .6: below the caster's own cues (1), above victims' merged hit reactions (0).
 void window.HonVietSfx?.play(cue,{group:'combat',signal:info.abort?.signal,maxDelayMs:400,priority:.6,gain:r.gain,
  accent:{before:AUTHORED_RHYTHM.before,after:AUTHORED_RHYTHM.after},sampleCue:'dominant',cuePerformanceMs:wallAt,cue:'ult-rhythm'});
 const j=AUTHORED_RHYTHM.jolt,reduced=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION,cv=!reduced?document.querySelector('canvas'):null;
 if(cv?.animate){const d=Math.max(0,wallAt-performance.now());setTimeout(()=>cv.animate([{transform:'translate(0,0)'},{transform:`translate(${j}px,${-j*.6}px)`},{transform:`translate(${-j*.6}px,${j*.4}px)`},{transform:'translate(0,0)'}],{duration:120,easing:'ease-out'}),d);}
}
function authoredStageOn(spec){return !!(spec&&spec.area&&spec.area.stage&&!spec.area.sweep&&Array.isArray(spec.hits)&&spec.hits.length===1);}
var AUTHORED_STAGE_SCALE={erupt:2.8,fall:2.6,pull:2.6,volley:2.6,wave:2.1,chain:2.0};
function authoredStagePlan(spec,actor,victims,clip){
 const st=spec.area.stage,mode=AUTHORED_STAGE_SCALE[st.mode]?st.mode:'erupt',hit0=Number(spec.hits?.[0])||0;
 const vs=victims.filter(Boolean);if(!vs.length)return null;
 const h=Math.max(...vs.map(authoredBodyHeight)),f=(vs.reduce((v,t)=>v+t.x,0)/vs.length)>=actor.x?1:-1;
 const room=Math.max(0,(Number(spec.vfxEnd)||hit0+900)-hit0-320);
 const spread=Math.max(0,Math.min(room,Number.isFinite(Number(st.spread))?Number(st.spread):(mode==='chain'?520:mode==='wave'?560:mode==='volley'?460:380)));
 const cx=vs.reduce((v,t)=>v+t.x,0)/vs.length,cy=vs.reduce((v,t)=>v+t.y,0)/vs.length;
 const size=h*(Number(st.scale)||AUTHORED_STAGE_SCALE[mode]),lift=(Number(st.lift)||0)*h;
 const fm=Number(clip?.frameMs)||60,imp=Number(st.impactFrame);
 const clipStart=Number.isFinite(imp)?hit0-imp*fm:(Number(spec.release)||0),clipEnd=clipStart+(Number(clip?.frames)||1)*fm;
 // drawFrom: never before release, the caster is still winding up; an early impactFrame just skips the clip's
 // own lead-in frames (the release pose is the anticipation).
 const drawFrom=Math.max(Number(spec.release)||0,clipStart);
 const plan={mode,hit0,h,dir:f,spread,clipStart,clipEnd,drawFrom,origin:{x:cx,y:cy},clip:{x:cx,y:cy-h*.5-lift,size},hits:[],color:st.color||null};
 const ofs=(arr,key)=>{const ks=arr.map(key),lo=Math.min(...ks),hi=Math.max(...ks),span=Math.max(1e-6,hi-lo);return arr.map((t,i)=>({t,at:hit0+(hi>lo?(ks[i]-lo)/span:0)*spread}));};
 let order;
 if(mode==='erupt'||mode==='fall')order=ofs(vs,t=>Math.hypot(t.x-cx,(t.y-cy)*1.6));
 else if(mode==='pull')order=ofs(vs,t=>-Math.hypot(t.x-cx,(t.y-cy)*1.6));
 else if(mode==='volley'){order=ofs(vs,t=>Math.hypot(t.x-actor.x,(t.y-actor.y)*.5));plan.from={x:actor.x+f*h*.35,y:actor.y-h*.75};plan.streaks=st.streaks!==false;}
 else if(mode==='wave'){
  const xs=vs.map(t=>t.x*f),x0=Math.min(...xs)*f,x1=Math.max(...xs)*f;order=ofs(vs,t=>t.x*f);
  const lead=Number(st.lead)||420,v=spread>0?(x1-x0)/spread:h*1.6/400;
  plan.path={x0,x1,lead,v:Number.isFinite(v)&&Math.abs(v)>1e-6?v:f*h*1.6/400,y:cy-h*.5-lift};
 }else{ // chain: nearest to the caster first, then nearest neighbour
  const left=vs.slice(),seq=[];let cur={x:actor.x,y:actor.y};
  while(left.length){left.sort((a,b)=>Math.hypot(a.x-cur.x,a.y-cur.y)-Math.hypot(b.x-cur.x,b.y-cur.y));cur=left.shift();seq.push(cur);}
  const step=seq.length>1?spread/(seq.length-1):0;order=seq.map((t,i)=>({t,at:hit0+i*step}));
  plan.clip={x:seq[0].x,y:seq[0].y-authoredBodyHeight(seq[0])*.5-lift,size};
 }
 order.sort((a,b)=>a.at-b.at);
 plan.hits=order.map(({t,at},i)=>({id:t.id,at:Math.round(at),x:t.x,y:t.y,h:authoredBodyHeight(t),i}));
 if(mode==='fall')plan.fallMs=Math.max(120,Number(st.fallMs)||420);
 return spec.area.stageVariant?authoredStageVariant(plan,spec,actor,vs,clip):plan;
}
// ---- hero.json area.stageVariant (owner 14/12/2026: "làm vfx phong phú hơn ... rơi từ trời xuống thì ... có thể rơi
// nhiều đợt hoặc 1 đợt nhưng nhiều cái bao phủ sân địch để tạo cảm giác hoành tráng có lực") ---------------------------
// A separate, additive block next to area.stage (area.stage stays byte-identical). It turns the one signature event of
// area.stage into a composition of several instances ("pieces") of the SAME painted clip, each with its own landing
// time, size, entry motion and place, so every hero inside a staging family reads differently. The pieces never land
// together on every victim (that was the monotonous per-victim copy the owner rejected): their landing times are at
// least AUTHORED_STAGE_GAP ms apart, sizes vary, and some cover empty ground. Damage still lands once per victim.
//   kind  erupt/fall: satellites | scatter | sprout | grow | pulse | rain | waves | colossal
//         wave      : lanes | wall | ranks | drift | cross | trail
//         volley    : salvo | pillars | rain | gaze
//         chain     : hop | fork | web | strings
//         pull      : implode | orbit | ring | mirror
//   optional tuning (all have per-kind defaults): n, fill, size, step, delay, lift, fallMs, riseMs, weave, alternate,
//   color (rings and floor glow of the pieces)
// Pure planner (tests call it); spawns and hits are on the action clock.
var AUTHORED_STAGE_GAP=30,AUTHORED_STAGE_MAX_PIECES=12;
function authoredStageVariant(plan,spec,actor,vs,clip){
 const sv=spec.area.stageVariant;if(!plan||!sv||!sv.kind)return plan;
 if(sv.color)plan.color=sv.color; // owner 17/12/2026: rings and glows in the element colour, never near-white
 const hit0=plan.hit0,h=plan.h,f=plan.dir,O=plan.origin,rel=Number(spec.release)||0,kind=String(sv.kind);
 const room=Math.max(0,(Number(spec.vfxEnd)||hit0+900)-hit0-320);
 const fm=Number(clip?.frameMs)||60,lead=hit0-plan.clipStart;
 const rnd=authoredRng((hit0*31+vs.length*977+rel*7+kind.length*131)|0);
 const num=(k,d)=>Number.isFinite(Number(sv[k]))?Number(sv[k]):d;
 const range=(k,d)=>Array.isArray(sv[k])&&sv[k].length===2?sv[k].map(Number):d;
 const xs=vs.map(t=>t.x),ys=vs.map(t=>t.y);
 const box={x0:Math.min(...xs)-h*.55,x1:Math.max(...xs)+h*.55,y0:Math.min(...ys)-h*.22,y1:Math.max(...ys)+h*.12};
 const spawns=[],links=[];let hits=[];
 const add=o=>{const s=Object.assign({x:O.x,y:O.y,size:1,alpha:1,lift:num('lift',0),mirror:false,move:null,main:false,ring:false,shadow:false},o);spawns.push(s);return s;};
 const hitOn=(t,s,extra)=>hits.push({t,s,extra:extra||0});
 const hitAt=(t,at)=>hits.push({t,s:null,at});
 const pick=a=>a[0]+(a[1]-a[0])*rnd();
 const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.6);
 const order=(how)=>{const a=vs.slice();
  if(how==='random'){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  if(how==='caster')return a.sort((p,q)=>dist(p,actor)-dist(q,actor));
  if(how==='front')return a.sort((p,q)=>(p.x-q.x)*f||p.y-q.y);
  if(how==='rows')return a.sort((p,q)=>(p.y-q.y)||(p.x-q.x)*f);
  return a.sort((p,q)=>dist(p,O)-dist(q,O));};
 const fillPts=(n)=>{const out=[];for(let i=0;i<n*6&&out.length<n;i++){const p={x:box.x0+(box.x1-box.x0)*rnd(),y:box.y0+(box.y1-box.y0)*rnd()};
  if(vs.every(t=>dist(t,p)>h*.45)&&out.every(q=>dist(q,p)>h*.5))out.push(p);}return out;};
 // ---- pieces: an optional main piece + one piece per victim (or per group of victims) + filler pieces ----
 const pieces=cfg=>{
  const seq=order(cfg.order||'ripple'),nPer=cfg.group?Math.min(cfg.group,seq.length):seq.length;
  const slots=(cfg.main?0:0)+nPer+(cfg.fill||0);
  const step=Math.max(AUTHORED_STAGE_GAP,Math.min(num('step',cfg.step||110),room/Math.max(1,slots)));
  let k=0,t=hit0;
  if(cfg.main){const m=add(Object.assign({t:hit0,main:true,ring:true},cfg.main));hitOn(seq[0],m);if(!cfg.group){seq.shift();t=hit0+step;}}
  if(cfg.group){
   const chunk=Math.ceil(seq.length/nPer),sz=cfg.size||[.7,1];
   for(let g=0;g<nPer;g++){const grp=seq.slice(g*chunk,(g+1)*chunk);if(!grp.length)continue;
    const cx=grp.reduce((v,q)=>v+q.x,0)/grp.length,cy=grp.reduce((v,q)=>v+q.y,0)/grp.length;
    const s=add({t:hit0+g*step*(cfg.groupGap||2),x:cx,y:cy,size:sz[0]+(sz[1]-sz[0])*(nPer>1?g/(nPer-1):1),move:cfg.move,ring:true,shadow:!!cfg.shadow});
    const d0=Math.min(...grp.map(q=>dist(q,s)));for(const q of grp)hitOn(q,s,Math.min(70,(dist(q,s)-d0)/h*45));}
  }else{
   const sz=cfg.size||[.42,.6],fills=fillPts(cfg.fill||0),slotsT=seq.map(q=>({q})).concat(fills.map(p=>({p})));
   // fillers are interleaved after the first victim piece, so the first landing is always a real hit
   const head=slotsT.length&&slotsT[0].q?[slotsT.shift()]:[],rest=slotsT;
   for(let i=rest.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]];}
   for(const it of head.concat(rest)){const P=it.q||it.p,jx=it.q?(rnd()-.5)*h*.3:0,jy=it.q?(rnd()-.5)*h*.08:0;
    const s=add({t:t+k*step,x:P.x+jx,y:P.y+jy,size:pick(sz),move:cfg.move,ring:true,shadow:!!cfg.shadow,mirror:cfg.alternate?!!(k%2):(rnd()<.35)});
    if(it.q)hitOn(it.q,s);k++;}
  }
 };
 // ---- travellers: copies of the clip that cross the enemy line (wave family) ----
 const P=plan.path,v=P?P.v:f*h*1.6/400,front=f>0?Math.min(...xs):Math.max(...xs);
 const passAt=(s,q)=>s.t+((q.x-s.x)/(s.move.vx||v));
 const travel=(o)=>add(Object.assign({x:front,y:O.y,move:{kind:'travel',vx:v,lead:P?P.lead:420}},o));
 const lanesY=n=>{const out=[];for(let j=0;j<n;j++)out.push(n===1?O.y:box.y0+h*.1+(box.y1-box.y0-h*.1)*j/(n-1));return out;};
 const byLane=(L)=>{for(const q of vs){let best=L[0];for(const s of L)if(Math.abs(s.y-q.y)<Math.abs(best.y-q.y))best=s;hitAt(q,passAt(best,q));}};
 switch(kind){
  // erupt / fall
  case 'satellites':pieces({main:{size:num('mainSize',1),move:plan.mode==='fall'?{kind:'fall',ms:num('fallMs',plan.fallMs||420)}:null,shadow:plan.mode==='fall'},order:'ripple',size:range('size',[.42,.52]),move:{kind:'rise',ms:num('riseMs',140)},step:130});plan.carry={fissure:true,ring:true,glow:true};break;
  case 'scatter':pieces({main:{size:num('mainSize',.95)},order:'random',size:range('size',[.42,.58]),move:{kind:'fall',ms:num('fallMs',110)},fill:num('fill',2),step:70});plan.carry={glow:true};break;
  case 'sprout':pieces({main:{size:num('mainSize',.8),lift:num('mainLift',0)},order:'random',size:range('size',[.34,.5]),move:{kind:'rise',ms:num('riseMs',170)},fill:num('fill',4),step:95});plan.carry={glow:true};break;
  case 'grow':pieces({main:{size:num('mainSize',1.3),move:{kind:'rise',ms:Math.max(200,hit0-rel+num('riseMs',140))}},order:'ripple',size:range('size',[.34,.44]),move:{kind:'rise',ms:200},step:150});plan.carry={fissure:true,ring:true,glow:true};break;
  case 'pulse':{const n=Math.max(2,Math.min(4,num('n',3))),gap=Math.min(num('step',150),(hit0-rel-60)/(n-1));
   for(let i=0;i<n;i++){const last=i===n-1;add({t:hit0-(n-1-i)*gap,size:last?num('mainSize',1.15):.5+.25*i,alpha:last?1:.55+.15*i,main:last,ring:true});}
   for(const H of plan.hits)hitAt(vs.find(q=>q.id===H.id),H.at);plan.carry={fissure:true,ring:true,glow:true};break;}
  case 'rain':pieces({order:plan.mode==='volley'?'caster':'random',size:range('size',[.42,.66]),move:{kind:'fall',ms:num('fallMs',380)},fill:num('fill',3),step:num('step',100),shadow:true});plan.carry={glow:true};break;
  case 'waves':pieces({group:num('n',3),order:'rows',size:range('size',[.62,1.05]),move:{kind:'fall',ms:num('fallMs',300)},step:num('step',90),groupGap:2,shadow:true});plan.carry={glow:true};break;
  case 'colossal':{const s=add({t:hit0,size:num('mainSize',1.5),main:true,ring:true,shadow:true,move:{kind:'fall',ms:Math.min(hit0-rel+200,num('fallMs',680)),from:1.9}});
   for(const H of plan.hits)hitAt(vs.find(q=>q.id===H.id),H.at);plan.aftershock=true;plan.carry={fissure:true,ring:true,glow:true};void s;break;}
  // volley
  case 'salvo':pieces({group:num('n',3),order:'caster',size:range('size',[.72,.95]),step:num('step',110),groupGap:2});plan.carry={};break;
  case 'pillars':pieces({order:'caster',size:range('size',[.46,.62]),move:{kind:'rise',ms:num('riseMs',110)},fill:num('fill',2),step:num('step',85)});plan.carry={glow:true};break;
  case 'gaze':pieces({main:{size:num('mainSize',.85),lift:num('mainLift',.7)},order:'random',size:range('size',[.3,.42]),move:{kind:'rise',ms:num('riseMs',150)},fill:num('fill',3),step:90});for(const s of spawns)if(!s.main)s.lift=num('lift',.95);plan.carry={};break;
  // wave
  case 'lanes':case 'wall':case 'drift':{const n=Math.max(2,Math.min(4,num('n',kind==='wall'?3:kind==='drift'?3:2)));
   const dl=num('delay',kind==='wall'?45:kind==='drift'?110:130),sz=range('size',kind==='wall'?[.78,.9]:kind==='drift'?[.48,.62]:[.72,.82]);
   const wv=kind==='drift'?{amp:h*.16,ms:760}:(num('weave',0)?{amp:h*num('weave',0),ms:900}:null);
   const L=lanesY(n).map((y,j)=>travel({t:hit0+j*dl,y,size:sz[0]+(sz[1]-sz[0])*(n>1?((j*7)%n)/(n-1):0),mirror:kind==='drift'&&j%2===1,main:j===0}));
   for(const s of L)if(wv)s.move.weave=Object.assign({ph:rnd()*6.28},wv);
   byLane(L);plan.carry={wave:true};break;}
  case 'ranks':{const n=Math.max(2,Math.min(4,num('n',3))),dl=num('delay',170),sz=range('size',[.95,.7]);
   const R=[];for(let j=0;j<n;j++)R.push(travel({t:hit0+j*dl,size:sz[0]+(sz[1]-sz[0])*j/(n-1),alpha:1-j*.12,main:j===0}));
   for(const q of vs)hitAt(q,passAt(R[0],q));plan.carry={wave:true};break;}
  case 'cross':{const back=f>0?Math.max(...xs):Math.min(...xs),span=Math.abs(back-front)||h,vv=Math.sign(v)*Math.max(Math.abs(v),span/Math.max(160,room*.7));
   const A=travel({t:hit0,y:O.y-h*.1,size:num('mainSize',.8),main:true}),B=add({t:hit0+num('delay',50),x:back,y:O.y+h*.1,size:num('mainSize',.8),mirror:true,move:{kind:'travel',vx:-vv,lead:A.move.lead}});A.move.vx=vv;
   for(const q of vs)hitAt(q,Math.min(passAt(A,q),passAt(B,q)));plan.carry={wave:true};break;}
  case 'trail':{const A=travel({t:hit0,size:num('mainSize',1),main:true});
   const seen=new Map();for(const q of vs){const at=passAt(A,q),col=Math.round(q.x);const k=seen.get(col)||0;seen.set(col,k+1);hitAt(q,at);
    add({t:at+90+k*60,x:q.x+(rnd()-.5)*h*.25,y:q.y,size:pick(range('size',[.36,.48])),move:{kind:'rise',ms:num('riseMs',220)},ring:true,mirror:rnd()<.5});}
   plan.carry={wave:true,glow:true};break;}
  // chain
  case 'hop':{const m=add({t:hit0,x:plan.clip.x,y:plan.hits[0].y,size:num('mainSize',1),main:true,ring:true});void m;
   plan.hits.forEach((H,i)=>{const q=vs.find(t=>t.id===H.id);hitAt(q,H.at);if(i>0)add({t:H.at,x:q.x,y:q.y,size:pick(range('size',[.48,.6])),move:{kind:'rise',ms:num('riseMs',100)},mirror:num('alternate',0)?!!(i%2):false,ring:true});});
   plan.carry={chain:true};break;}
  case 'fork':{const first=plan.hits[0],q0=vs.find(t=>t.id===first.id),stepL=Math.max(AUTHORED_STAGE_GAP*2,Math.min(num('step',190),room/3));
   add({t:hit0,x:plan.clip.x,y:q0.y,size:num('mainSize',1),main:true,ring:true});hitAt(q0,hit0);
   const left=vs.filter(t=>t!==q0);let level=[q0],L=1;
   while(left.length){const next=[];let j=0;for(const p of level){for(let b=0;b<2&&left.length;b++){left.sort((a,c)=>dist(a,p)-dist(c,p));const c=left.shift();const at=hit0+L*stepL+j*AUTHORED_STAGE_GAP*1.4;j++;hitAt(c,at);links.push({a:p.id,b:c.id,at});
     add({t:at,x:c.x,y:c.y,size:pick(range('size',[.4,.5])),move:{kind:'rise',ms:90},ring:true,mirror:rnd()<.5});next.push(c);}}level=next;L++;}
   plan.carry={chain:true};break;}
  case 'web':{const m=add({t:hit0,x:plan.clip.x,y:plan.hits[0].y,size:num('mainSize',.9),main:true,ring:true});void m;
   for(const H of plan.hits)hitAt(vs.find(t=>t.id===H.id),H.at);
   const last=plan.hits[plan.hits.length-1].at;
   for(const a of vs){const nb=vs.filter(b=>b!==a).sort((p,q)=>dist(p,a)-dist(q,a)).slice(0,2);for(const b of nb)if(!links.some(l=>(l.a===b.id&&l.b===a.id)))links.push({a:a.id,b:b.id,at:last+60,web:true});}
   add({t:last+AUTHORED_STAGE_GAP*2,size:num('finaleSize',.85),ring:true});plan.carry={chain:true};break;}
  case 'strings':{const lift=num('mainLift',1.25),m=add({t:hit0,size:num('mainSize',.75),main:true,lift});
   const seq=order('random'),step=Math.max(AUTHORED_STAGE_GAP*2,Math.min(num('step',120),room/Math.max(1,seq.length-1)));
   seq.forEach((q,i)=>{const at=hit0+i*step;hitAt(q,at);links.push({a:'main',b:q.id,at,string:true});
    if(i>0)add({t:at,x:q.x,y:q.y,size:pick(range('size',[.3,.38])),move:{kind:'rise',ms:80},alpha:.85});});
   plan.puppet=m;plan.carry={};break;}
  // pull
  case 'implode':{const m=add({t:hit0,size:num('mainSize',1),main:true});const last=plan.hits[plan.hits.length-1].at;m.shrink={from:last-200,to:last};
   add({t:last,size:num('burstSize',1.4),ring:true});for(const H of plan.hits)hitAt(vs.find(t=>t.id===H.id),H.at);plan.carry={tendrils:true,ring:true,glow:true};plan.burstAt=last;break;}
  case 'orbit':{add({t:hit0,size:num('mainSize',1),main:true});const n=Math.max(2,Math.min(5,num('n',3))),last=plan.hits[plan.hits.length-1].at;
   for(let i=0;i<n;i++)add({t:hit0+(i+1)*45,size:pick(range('size',[.4,.5])),move:{kind:'orbit',r0:h*1.7,r1:h*.35,a0:i*Math.PI*2/n,w:.0042*f,from:hit0-260,to:last+120,flat:.42},mirror:i%2===1,alpha:.9});
   for(const H of plan.hits)hitAt(vs.find(t=>t.id===H.id),H.at);plan.carry={tendrils:true};break;}
  case 'ring':{add({t:hit0,size:num('mainSize',1),main:true});const n=Math.max(3,Math.min(6,num('n',5)));
   for(let i=0;i<n;i++){const a=i*Math.PI*2/n+.3,t=hit0+(i+1)*40;add({t,size:pick(range('size',[.42,.52])),move:{kind:'converge',x0:O.x+Math.cos(a)*(box.x1-box.x0)*.62,y0:O.y+Math.sin(a)*(box.y1-box.y0)*.7,from:t-420,to:t+260},mirror:Math.cos(a)<0,alpha:.88});}
   for(const H of plan.hits)hitAt(vs.find(t=>t.id===H.id),H.at);plan.carry={tendrils:true};break;}
  case 'mirror':{add({t:hit0,size:num('mainSize',1),main:true});const off=h*num('spreadX',1.05);
   add({t:hit0+num('delay',55),x:O.x-off,y:O.y-h*.12,size:.72,alpha:.55,mirror:true});add({t:hit0+num('delay',55)*2,x:O.x+off,y:O.y+h*.12,size:.72,alpha:.55,mirror:true});
   for(const H of plan.hits)hitAt(vs.find(t=>t.id===H.id),H.at);plan.carry={tendrils:true};break;}
  default:return plan;
 }
 // ---- settle times: first hit on hits[0], last hit inside the window, spawns moved with their hits ----
 spawns.sort((a,b)=>a.t-b.t);
 for(let i=1;i<spawns.length;i++)if(spawns[i].t-spawns[i-1].t<AUTHORED_STAGE_GAP)spawns[i].t=spawns[i-1].t+AUTHORED_STAGE_GAP;
 hits=hits.filter(x=>x.t).map(x=>({t:x.t,at:x.s?x.s.t+x.extra:x.at}));
 const seen=new Set();hits=hits.filter(x=>!seen.has(x.t.id)&&seen.add(x.t.id));
 for(const q of vs)if(!seen.has(q.id))hits.push({t:q,at:hit0});
 const lo=Math.min(...hits.map(x=>x.at)),hi=Math.max(...hits.map(x=>x.at));
 const k=hi-lo>room&&hi>lo?room/(hi-lo):1,map=t=>hit0+(t-lo)*(t>=lo?k:1);
 for(const s of spawns){s.t=map(s.t);if(s.move&&s.move.kind==='travel')s.move.vx/=k;
  if(s.move&&(s.move.kind==='orbit'||s.move.kind==='converge')){s.move.from=map(s.move.from);s.move.to=map(s.move.to);}
  if(s.shrink){s.shrink.from=map(s.shrink.from);s.shrink.to=map(s.shrink.to);}}
 for(const l of links)l.at=map(l.at);
 hits=hits.map(x=>({t:x.t,at:Math.round(map(x.at))})).sort((a,b)=>a.at-b.at);
 if(hits.length>1&&hits[hits.length-1].at===hits[0].at)hits[hits.length-1].at=Math.min(hit0+room,hit0+AUTHORED_STAGE_GAP);
 // pieces never land together: at least AUTHORED_STAGE_GAP ms between any two landings
 spawns.sort((a,b)=>a.t-b.t);
 for(let i=1;i<spawns.length;i++)if(spawns[i].t-spawns[i-1].t<AUTHORED_STAGE_GAP)spawns[i].t=spawns[i-1].t+AUTHORED_STAGE_GAP;
 const ids=new Map(hits.map((x,i)=>[x.t.id,i]));
 plan.hits=hits.map((x,i)=>({id:x.t.id,at:x.at,x:x.t.x,y:x.t.y,h:authoredBodyHeight(x.t),i}));
 plan.links=links.map(l=>({a:l.a,b:l.b,at:l.web?plan.hits[plan.hits.length-1].at+60:(hits[ids.get(l.b)]?.at??l.at),web:!!l.web,string:!!l.string}));
 plan.spawns=spawns.slice(0,AUTHORED_STAGE_MAX_PIECES).map(s=>Object.assign(s,{clipStart:s.t-lead}));
 plan.variant=kind;plan.carry=plan.carry||{};if(kind==='rain'||kind==='gaze')plan.streaks=false;
 plan.drawFrom=Math.max(rel,Math.min(...plan.spawns.map(s=>s.clipStart)));
 return plan;
}
// x of the travelling clip (wave) at action time `age`.
function authoredStageWaveX(plan,age){
 const P=plan.path,first=plan.hits[0];if(!P||!first)return plan.clip.x;
 const d=age-plan.hit0;return first.x+P.v*d;
}
function authoredStageColor(spec,plan){
 const c=plan.color||spec.cinematic?.feel?.scorch?.glow||spec.cinematic?.impact?.flashColor||'#ffd36e';
 const m=/^#?([0-9a-f]{6})$/i.exec(String(c));const n=m?parseInt(m[1],16):0xffd36e;
 return [(n>>16)&255,(n>>8)&255,n&255];
}
function authoredStageRgba(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+Math.max(0,Math.min(1,a)).toFixed(3)+')';}
// Jagged polyline from A to B, deterministic per seed; `ground` flattens the jitter onto the floor plane.
function authoredStagePath(ax,ay,bx,by,seed,amp,n,ground){
 const rnd=authoredRng(seed),pts=[[ax,ay]],dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
 for(let i=1;i<n;i++){const p=i/n,j=(rnd()-.5)*2*amp*Math.sin(Math.PI*p);pts.push([ax+dx*p+nx*j,ay+dy*p+ny*j*(ground?.45:1)]);}
 pts.push([bx,by]);return pts;
}
// Stroke the first `p` (0..1) of a polyline in three passes: dark bed (optional), wide glow, hot core.
function authoredStageStroke(ctx,pts,p,col,w,alpha,bed){
 if(!(p>0)||!(alpha>0.01))return;
 const n=pts.length-1,end=Math.min(n,p*n),k=Math.floor(end),fr=end-k;
 const trace=()=>{ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<=k;i++)ctx.lineTo(pts[i][0],pts[i][1]);
  if(k<n&&fr>0)ctx.lineTo(pts[k][0]+(pts[k+1][0]-pts[k][0])*fr,pts[k][1]+(pts[k+1][1]-pts[k][1])*fr);};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(bed){ctx.globalAlpha=alpha*.7;ctx.strokeStyle='rgba(12,8,6,1)';ctx.lineWidth=w*1.1;trace();ctx.stroke();}
 ctx.globalCompositeOperation='lighter';
 ctx.globalAlpha=alpha*.28;ctx.strokeStyle=authoredStageRgba(col,1);ctx.lineWidth=w*3.2;trace();ctx.stroke();
 ctx.globalAlpha=alpha*.75;ctx.lineWidth=w;trace();ctx.stroke();
 ctx.globalAlpha=alpha*.9;ctx.strokeStyle='rgba(255,250,235,1)';ctx.lineWidth=Math.max(1,w*.32);trace();ctx.stroke();
 ctx.restore();
}
function authoredStageGlow(ctx,x,y,r,col,alpha,flat){
 if(!(alpha>0.01)||!(r>0))return;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,alpha);
 if(flat){ctx.translate(x,y);ctx.scale(1,flat);ctx.translate(-x,-y);}
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,248,230,.95)');g.addColorStop(.25,authoredStageRgba(col,.8));g.addColorStop(1,authoredStageRgba(col,0));
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
}
// Ground ring rolling out from the origin (erupt / fall): soft halo, bright rim, thin white core, perspective-flat.
function authoredStageRing(ctx,x,y,r,col,alpha,h){
 if(!(alpha>0.01)||!(r>2))return;ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(x,y);ctx.scale(1,.34);
 const pass=(a,w,s)=>{ctx.globalAlpha=alpha*a;ctx.strokeStyle=s;ctx.lineWidth=w;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();};
 pass(.22,h*.34,authoredStageRgba(col,1));pass(.55,h*.1,authoredStageRgba(col,1));pass(.8,Math.max(1.5,h*.025),'rgba(255,250,235,1)');
 ctx.restore();
}
// area.stageVariant draw helpers: where a piece is, how big, and how opaque at action time `age` (null = hidden).
function authoredStagePieceAt(plan,s,age,rel,fm,frames){
 const m=s.move,O=plan.origin,h=plan.h,S=plan.clip.size*s.size,pre=s.main?Math.max(0,s.t-s.clipStart):Math.min(Math.max(0,s.t-s.clipStart),260);
 let from=Math.max(rel,s.t-pre),x=s.x,y=s.y,k=1,a=s.alpha;
 if(m&&(m.kind==='fall'||m.kind==='rise'))from=Math.max(rel,Math.min(from,s.t-m.ms));
 if(m&&m.kind==='travel')from=Math.max(rel,s.t-(m.lead||420)-200);
 if(m&&(m.kind==='orbit'||m.kind==='converge'))from=Math.max(rel,Math.min(from,m.from));
 const end=Math.max(s.clipStart+frames*fm,s.t+200);
 if(age<from||age>end)return null;
 const yOf=(gy)=>gy-h*.5*Math.min(1,.45+s.size*.55)-(s.lift||0)*h;
 let yd=yOf(y);
 if(m){
  if(m.kind==='fall'&&age<s.t){const q=Math.max(0,1-(s.t-age)/m.ms),top=-S*(m.from||.6);yd=top+(yd-top)*q*q;a*=Math.min(1,q*2.5);}
  else if(m.kind==='rise'&&age<s.t){const q=Math.max(0,1-(s.t-age)/m.ms),e=q*q*(3-2*q);k=.22+.78*e;a*=Math.min(1,q*2);}
  else if(m.kind==='travel'){x=s.x+m.vx*(age-s.t);if(m.weave)yd+=Math.sin((age/m.weave.ms)*Math.PI*2+m.weave.ph)*m.weave.amp;const q=Math.min(1,(age-from)/200);a*=q;}
  else if(m.kind==='orbit'){const p=Math.max(0,Math.min(1,(age-m.from)/Math.max(1,m.to-m.from))),r=m.r0+(m.r1-m.r0)*p,ang=m.a0+m.w*(age-m.from);x=O.x+Math.cos(ang)*r;y=O.y+Math.sin(ang)*r*(m.flat||.4);yd=yOf(y);a*=Math.min(1,(age-from)/160)*(age>m.to?Math.max(0,1-(age-m.to)/200):1);}
  else if(m.kind==='converge'){const p=Math.max(0,Math.min(1,(age-m.from)/Math.max(1,m.to-m.from))),e=p*p;x=m.x0+(O.x-m.x0)*e;y=m.y0+(O.y-m.y0)*e;yd=yOf(y);k=1-.45*e;a*=Math.min(1,(age-from)/140)*(p>=1?Math.max(0,1-(age-m.to)/160):1);}
 }
 if(s.shrink&&age>s.shrink.from){const q=Math.min(1,(age-s.shrink.from)/Math.max(1,s.shrink.to-s.shrink.from));k*=1-q*q;if(q>=1)return null;}
 if(!(a>0.01)||!(k>0.01))return null;
 return {x,y,yd,size:S*k,alpha:Math.min(1,a)};
}
function drawAuthoredStagePieces(ctx,info,age,plan,col,drawClipAt){
 const spec=info.spec,def=info.def,c=def.clips[spec.area.vfx],fm=Number(c?.frameMs)||60,frames=Number(c?.frames)||1,rel=Number(spec.release)||0,h=plan.h;
 // a late piece fades out before the action ends instead of being cut mid-clip
 const tail=Math.max(Number(spec.recovery)||0,Number(spec.vfxEnd)||0),fadeOut=Math.max(0,Math.min(1,(tail-age)/260));if(!(fadeOut>0))return;
 const vis=[];
 for(const s of plan.spawns){
  // ground marks first: falling shadow, landing ring + glow
  if(s.shadow&&s.move&&s.move.kind==='fall'&&age<s.t&&age>=s.t-s.move.ms){const q=1-(s.t-age)/s.move.ms;
   ctx.save();ctx.globalAlpha=.34*q;ctx.fillStyle='rgba(10,6,4,1)';ctx.translate(s.x,s.y);ctx.scale(1,.3);ctx.beginPath();ctx.arc(0,0,h*(.25+.55*q)*Math.min(1.6,s.size+.2),0,Math.PI*2);ctx.fill();ctx.restore();}
  if(s.ring&&age>=s.t&&age<=s.t+520){const p=(age-s.t)/520;authoredStageRing(ctx,s.x,s.y,h*(.35+1.05*Math.pow(p,.6))*Math.min(1.5,s.size+.25),col,(1-p)*.8,h*Math.min(1,s.size+.2));
   if(p<.6)authoredStageGlow(ctx,s.x,s.y,h*.75*Math.min(1.5,s.size+.3),col,Math.sin(Math.PI*p/.6)*.7,.36);}
  const P=authoredStagePieceAt(plan,s,age,rel,fm,frames);if(P){P.alpha*=fadeOut;vis.push({s,P});}
 }
 if(plan.aftershock){const p=(age-plan.hit0-220)/700;if(p>0&&p<1){const O=plan.origin;authoredStageRing(ctx,O.x,O.y,h*(1.2+3.4*Math.pow(p,.7)),col,(1-p)*.7,h*1.2);}}
 vis.sort((A,B)=>A.P.y-B.P.y);
 for(const {s,P} of vis)drawClipAt(age-s.clipStart,P.x,P.yd,P.size,P.alpha<.999?P.alpha:undefined,s.mirror,s.main);
}
// links between victims (fork / web) and puppet strings, drawn under the pieces.
function drawAuthoredStageLinks(ctx,age,plan,col){
 if(!plan.links||!plan.links.length)return;
 const h=plan.h,byId=new Map(plan.hits.map(H=>[H.id,H]));
 for(const l of plan.links){
  const B=byId.get(l.b);if(!B)continue;
  if(l.string){const M=plan.puppet;if(!M)continue;const ax=M.x,ay=M.y-h*.5*Math.min(1,.45+M.size*.55)-(M.lift||0)*h+h*.15,bx=B.x,by=B.y-B.h*.62;
   const from=l.at-160,p=(age-from)/160,fade=age>l.at?1-(age-l.at)/700:1;if(p<=0||fade<=0)continue;
   const pts=[];for(let i=0;i<=10;i++){const s=i/10;pts.push([ax+(bx-ax)*s,ay+(by-ay)*s+Math.sin(Math.PI*s)*h*.12]);}
   authoredStageStroke(ctx,pts,Math.min(1,p),col,Math.max(1.2,h*.012),.9*fade,false);if(p>=1)authoredStageGlow(ctx,bx,by,h*.32,col,.6*fade);continue;}
  const A=byId.get(l.a);if(!A)continue;
  const span=l.web?260:140,from=l.at-span,p=(age-from)/span,fade=age>l.at?1-(age-l.at)/(l.web?520:420):1;if(p<=0||fade<=0)continue;
  const seed=(String(l.a).length*7919+String(l.b).length*104729+(l.web?0:Math.floor(age/55)*31))|0;
  const pts=authoredStagePath(A.x,A.y-A.h*.5,B.x,B.y-B.h*.5,seed,h*(l.web?.06:.2),l.web?6:11,false);
  authoredStageStroke(ctx,pts,Math.min(1,p),col,h*(l.web?.022:.045),fade*(l.web?.8:1),false);
  if(!l.web&&p>=1)authoredStageGlow(ctx,B.x,B.y-B.h*.5,h*.5,col,.8*fade);
 }
}
function drawAuthoredStage(ctx,info,age){
 const spec=info.spec,def=info.def,a=spec.area,plan=info.stagePlan,u=info.actor;if(!plan||!plan.hits)return;
 // The new judgment painter owns only pixels when every requested page is resident; the native stage plan remains for contact scheduling.
 if(spec.cinematic?.spectacle?.kind==='judgement'&&info.judgementActive!==false&&authoredJudgementReady(info))return;
 const col=authoredStageColor(spec,plan),h=plan.h,mirror=u.team===TEAM_ENEMY,last=plan.hits[plan.hits.length-1]?.at??plan.hit0;
 const clipAge=age-plan.clipStart,c=def.clips[a.vfx],bl=spec.cinematic?.feel?.bloom;
 const drawClip=(x,y,size,alpha)=>{
  drawAuthoredVfxClip(ctx,def,a.vfx,clipAge,x,y,size,{mirror,alpha:alpha==null?undefined:alpha});
  if(bl){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=Number(bl.alpha)||.3;const bs=Number(bl.scale)||1.15;drawAuthoredVfxClip(ctx,def,a.vfx,clipAge,x,y+(bs-1)*size*.25,size*bs,{mirror});ctx.restore();}
 };
 // area.stageVariant: several pieces of the same clip, each on its own clock (bloom only on the main piece).
 const V=plan.spawns?plan.carry||{}:null;
 const drawPiece=(ca,x,y,size,alpha,flip,main)=>{
  drawAuthoredVfxClip(ctx,def,a.vfx,ca,x,y,size,{mirror:flip?!mirror:mirror,alpha});
  if(bl&&main){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=(Number(bl.alpha)||.3)*(alpha==null?1:alpha);const bs=Number(bl.scale)||1.15;drawAuthoredVfxClip(ctx,def,a.vfx,ca,x,y+(bs-1)*size*.25,size*bs,{mirror:flip?!mirror:mirror});ctx.restore();}
 };
 // ---- carriers under the clip ----
 if(plan.mode==='erupt'||plan.mode==='fall'){
  const O=plan.origin,start=plan.mode==='fall'?plan.hit0:plan.hit0-120;
  for(const H of plan.hits){
   const p=(age-start)/Math.max(60,H.at-start),fade=age>H.at?1-(age-H.at)/700:1;
   if(p<=0||fade<=0)continue;
   if(V&&!V.fissure)break;
   const pts=authoredStagePath(O.x,O.y,H.x,H.y,(H.i+1)*7919+(info.start|0),h*.16,9,true);
   authoredStageStroke(ctx,pts,Math.min(1,p),col,h*.05,Math.min(1,p*3)*fade,true);
   if(p>=1)authoredStageGlow(ctx,H.x,H.y,h*.6,col,.7*fade,.36);
  }
  const rp=(age-plan.hit0)/Math.max(200,last-plan.hit0+260);
  if(rp>0&&rp<1&&(!V||V.ring)){const far=Math.max(h,...plan.hits.map(H=>Math.hypot(H.x-O.x,(H.y-O.y)*2.9)))+h*.6;authoredStageRing(ctx,O.x,O.y,far*Math.pow(rp,.7),col,(1-rp)*.9,h);}
  const g=(age-plan.hit0+160)/420;if(g>0&&g<1&&(!V||V.fissure))authoredStageGlow(ctx,O.x,O.y,h*1.4,col,Math.sin(Math.PI*g)*.8,.36);
 }
 if(plan.mode==='wave'&&V&&V.wave){
  // one floor glow + wake per travelling piece
  for(const s of plan.spawns){const m=s.move;if(!m||m.kind!=='travel')continue;const a0=s.t-(m.lead||420);if(age<a0||age>last+500)continue;
   const x=s.x+m.vx*(age-s.t),gy=s.y,q=Math.min(1,(age-a0)/220)*(age>last?1-(age-last)/500:1)*Math.min(1,s.size+.2),dir=Math.sign(m.vx)||plan.dir;
   authoredStageGlow(ctx,x,gy,h*1.1*Math.min(1.2,s.size+.2),col,.5*q,.3);
   for(let i=1;i<=4;i++)authoredStageGlow(ctx,x-dir*h*.34*i,gy+(i%2?-1:1)*h*.04,h*(.8-i*.1),col,.28*q*(1-i/5),.28);}
 }
 if(plan.mode==='wave'&&!V&&age>=plan.hit0-plan.path.lead&&age<=last+500){
  const x=authoredStageWaveX(plan,age),q=Math.min(1,(age-plan.hit0+plan.path.lead)/220)*(age>last?1-(age-last)/500:1);
  authoredStageGlow(ctx,x,plan.origin.y,h*1.25,col,.55*q,.3);
  // wake: a fading strip of floor light behind the travelling clip
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=1;i<=6;i++){const bx=x-plan.dir*h*.32*i;authoredStageGlow(ctx,bx,plan.origin.y+(i%2?-1:1)*h*.05,h*(.9-i*.08),col,.32*q*(1-i/7),.28);}
  ctx.restore();
 }
 if(plan.mode==='pull'){
  const O=plan.origin;
  for(const H of plan.hits){
   const from=H.at-520,p=(age-from)/520,fade=age>H.at?1-(age-H.at)/380:1;if(p<=0||fade<=0)continue;
   const sx=H.x,sy=H.y-H.h*.5,cx=O.x,cy=O.y-h*.55,pts=[];
   for(let i=0;i<=14;i++){const s=i/14,w=Math.sin(s*Math.PI*2.2+age*.012+H.i)*h*.14*(1-s);pts.push([sx+(cx-sx)*s,sy+(cy-sy)*s+w-Math.sin(Math.PI*s)*h*.25]);}
   authoredStageStroke(ctx,pts,Math.min(1,p*1.3),col,h*.035,Math.min(1,p*2)*fade,false);
  }
 }
 if(V)drawAuthoredStageLinks(ctx,age,plan,col);
 if(plan.mode==='chain'&&(!V||plan.variant==='hop'||plan.variant==='web')){
  for(let k=1;k<plan.hits.length;k++){
   const A=plan.hits[k-1],B=plan.hits[k],from=B.at-140,p=(age-from)/140,fade=age>B.at?1-(age-B.at)/420:1;if(p<=0||fade<=0)continue;
   const seed=(k*104729+Math.floor(age/55)*31)|0,pts=authoredStagePath(A.x,A.y-A.h*.5,B.x,B.y-B.h*.5,seed,h*.22,11,false);
   authoredStageStroke(ctx,pts,Math.min(1,p),col,h*.045,fade,false);
   if(p>=1)authoredStageGlow(ctx,B.x,B.y-B.h*.5,h*.55,col,.8*fade);
  }
 }
 // ---- the painted pieces (stageVariant) or the one painted clip ----
 if(V)drawAuthoredStagePieces(ctx,info,age,plan,col,drawPiece);
 else if(age>=plan.drawFrom&&age<=plan.clipEnd&&c){
  if(plan.mode==='fall'){
   const land=plan.hit0,t0=land-plan.fallMs;
   if(age<land){if(age>=Math.max(t0,plan.drawFrom)){const q=(age-t0)/plan.fallMs,y=-plan.clip.size*.6+(plan.clip.y+plan.clip.size*.6)*q*q;drawClip(plan.clip.x,y,plan.clip.size,Math.min(1,q*2.5));}}
   else drawClip(plan.clip.x,plan.clip.y,plan.clip.size);
  }else if(plan.mode==='wave'){
   const x=authoredStageWaveX(plan,age),a0=plan.hit0-plan.path.lead;
   if(age>=a0-200)drawClip(x,plan.path.y,plan.clip.size,Math.min(1,(age-a0+200)/200));
  }else drawClip(plan.clip.x,plan.clip.y,plan.clip.size);
 }
 // ---- volley streaks over the clip ----
 if(plan.mode==='volley'&&plan.streaks){
  const F=plan.from;
  for(const H of plan.hits){
   const fl=380,from=H.at-fl,p=(age-from)/fl;if(p<0||p>1.2)continue;
   const tx=H.x,ty=H.y-H.h*.5,arc=h*1.1;
   const pos=s=>[F.x+(tx-F.x)*s,F.y+(ty-F.y)*s-arc*4*s*(1-s)];
   if(p<=1){for(let i=0;i<8;i++){const s=Math.max(0,p-i*.045),[x,y]=pos(s);authoredStageGlow(ctx,x,y,h*(.16-i*.014),col,.85*(1-i/8));}}
   else authoredStageGlow(ctx,tx,ty,h*.7,col,(1.2-p)*4);
  }
 }
}
// hero.json area.sweep (Chu Tước Hoả Thần, owner 12/12/2026 "bay qua rồi thiêu đốt"): ONE phoenix flies across
// every living target left->right (in the caster's facing) at body height; each target is hit the moment the
// bird passes it. Opt-in: heroes without area.sweep never reach this code. Pure, so tests can call it.
// Returns [{id,x,y,at}] sorted by hit time plus the flight line {x0,x1,y,from,to}.
function authoredSweepPlan(spec,actor,victims,allies){
 const sw=spec.area.sweep,f=actor.team===TEAM_ENEMY?-1:1,fly=Math.max(200,Number(sw.flyMs)||1070),from=Number(spec.release)||0;
 const list=victims.filter(Boolean).map(t=>({id:t.id,x:t.x,y:t.y-authoredBodyHeight(t)*.55}));
 if(!list.length)return {hits:[],line:null};
 const xs=list.map(t=>t.x*f),pad=Math.max(160,Number(sw.pad)||260);
 // Phase 2 (owner 12/12): the bird starts IN FRONT of our line (never across allies' bodies).
 const front=Math.max(actor.x*f,...(allies||[]).filter(Boolean).map(a=>a.x*f));
 const x0=Math.min(front+40,Math.min(...xs)-60),x1=Math.max(...xs)+pad;
 const y=list.reduce((v,t)=>v+t.y,0)/list.length;
 const hits=list.map(t=>({...t,at:Math.round(from+fly*(t.x*f-x0)/(x1-x0))})).sort((a,b)=>a.at-b.at||a.y-b.y||String(a.id).localeCompare(String(b.id)));
 // Same column (hits within 30 ms): stagger top->bottom by sweep.staggerMs (default 60) so they read sequential.
 const stg=Number.isFinite(Number(sw.staggerMs))?Number(sw.staggerMs):60;
 for(let i=1;i<hits.length;i++)if(hits[i].at-hits[i-1].at<30)hits[i].at=hits[i-1].at+stg;
 const summon=Math.max(0,Number(sw.summonMs)||0);
 return {hits,line:{x0:x0*f,x1:x1*f,y,from,to:from+fly,dir:f,summonFrom:from-summon,ax:actor.x,ay:actor.y}};
}
// area.sweep burn (Chu Tuoc, owner 12/12/2026 second rejection: "chỉ 3-5 ngọn, boxy, cháy core") — the flames are
// now the APPROVED demo's own pixels, pre-baked by scripts/hero/build-chu-tuoc-demo-flames.py from
// projects/vfx-battle-phoenix/render_battle_v3.py (tongues / ground_fire / smoke_col / embers), so this code only
// PLACES them: 9 tongues along the hit enemy's own alpha outline (torso->head), ground flare at the feet, brown
// smoke column above the head, gold embers. Normal source-over, no additive layer anywhere (no blow-out on the
// light arena floor). Timing = demo burn(): ignite 4 frames, hold to 14, die down over 46 (30 fps).
var authoredSweepBurns=[],authoredBurnSil=new Map();
function authoredSm(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);}
function authoredSweepBurnAmt(d){return d<0?0:authoredSm(d/4)*(1-authoredSm((d-14)/46));}
function authoredSweepScorchAmt(d){return d<0?0:authoredSm(d/6)*(1-authoredSm((d-20)/60));}
// Demo v3 dark beat (measured from battle_phoenix_v3.mp4: whole-frame mean 97.9 idle -> ~32 at peak, bg darkens
// ~0.82). Ease in at ignite, hold, ease out with the burn fade. Dark overlay on bg+units; flames drawn ADDITIVELY
// after it; HUD/damage numbers stay above it. A sustained darkening, not a flash.
function authoredSweepGradeAmt(d){return d<0?0:authoredSm(d/5)*(1-authoredSm((d-20)/40))*0.66;}
function authoredSweepSmokeAmt(d){return d<2?0:authoredSm((d-2)/10)*(1-authoredSm((d-30)/40));}
function authoredRng(seed){let s=(seed>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
if(typeof window!=='undefined')window.__HV_SWEEP_BURNS=()=>authoredSweepBurns.map(b=>{const S=authoredBurnSil.get(b.id)||{};return {id:b.id,age:performance.now()-b.at,sil:!!authoredBurnSil.get(b.id),anchors:(S.anchors||[]).length,k:+(S.k||0).toFixed(3),bhW:Math.round(S.bhW||0),footDx:Math.round(S.footDx||0),footDy:Math.round(S.footDy||0),topDy:Math.round(S.topDy||0),bhDev:Math.round(S.bhDev||0),renderer:'procedural-additive',bw:S.bw,bhh:S.bhh,bhSil:S.bhSil,dpr:window.devicePixelRatio,rect:(()=>{const c=document.querySelector('canvas'),r=c&&c.getBoundingClientRect();return r?{x:r.left,y:r.top,sx:r.width/c.width,sy:r.height/c.height}:null;})(),dbg:S.dbg||null};});
// Procedural per-frame demo flames (port of render_battle_v2.py tongues/ground_fire/embers) drawn ADDITIVELY on the
// dark grade. The silhouette + tongues live in a WORLD-space offscreen buffer blitted through the CURRENT camera
// transform, so they track camera shake/zoom and unit motion (the world-space anchoring fix). No static stamps.
if(typeof window!=='undefined')window.__HV_BURN_DUMP=()=>{const S=authoredBurnSil.get('e-0');if(!S)return null;const tg=S.lastTg,W=S.bw,H=S.bhh,bh=S.bhSil;const fBX=S.footOx+W/2,fBY=S.footOy+(H-S.bhW*0.4);let tgor=0,tgn=0,tgmax=0,tgsum=0;if(tg){const cx=Math.round(fBX),cy=Math.round(fBY-0.55*bh),h=Math.round(0.18*bh);for(let y=cy-h;y<cy+h;y++)for(let x=cx-h;x<cx+h;x++){if(x<0||y<0||x>=W||y>=H)continue;const q=(y*W+x)*3;const r=tg[q],gg=tg[q+1],b=tg[q+2];tgn++;tgsum+=r;if(r>tgmax)tgmax=r;if(r*255>160&&gg*255>60&&b*255<120)tgor++;}}
return {keep:S.keep.toDataURL(),anchors:S.anchors,bh:S.bhSil,k:S.k,bw:S.bw,bhh:S.bhh,footOx:S.footOx,footOy:S.footOy,topOy:S.topOy,ox0:S.ox0,oy0:S.oy0,bhW:S.bhW,f:S.lastF,amt:S.lastAmt,tgTorsoOrangePct:tgn?+(tgor/tgn*100).toFixed(2):null,tgMax:+tgmax.toFixed(3),tgMean:+(tgsum/(tgn||1)).toFixed(4)};};
function authoredBurnSilhouette(ctx,t,time,seed){
 if(typeof document==='undefined'||typeof drawUnit!=='function')return null;
 const bhW=authoredBodyHeight(t);if(!(bhW>20))return null;
 let k=Math.max(.25,bhW/330); // provisional (buffer size only); replaced by silhouette-measured k below
 const bw=Math.max(48,Math.ceil(bhW*2.4)),bhh=Math.max(48,Math.ceil(bhW*2.2));
 const ox0=-bw/2,oy0=-(bhh-bhW*0.4);           // buffer top-left as a world offset from (t.x,t.y)
 const off=document.createElement('canvas');off.width=bw;off.height=bhh;const o=off.getContext('2d',{willReadFrequently:true});
 o.setTransform(1,0,0,1,bw/2-t.x,(bhh-bhW*0.4)-t.y);
 const prev=authoredBodyOnlyPass;authoredBodyOnlyPass=true;try{drawUnit(o,t,time);}catch(_){}finally{authoredBodyOnlyPass=prev;}
 const px=o.getImageData(0,0,bw,bhh).data,m=new Uint8Array(bw*bhh);let top=bhh,bot=-1,sxsum=0,cnt=0;
 for(let y=0;y<bhh;y++)for(let x=0;x<bw;x++){const a=px[(y*bw+x)*4+3];if(a>150){m[y*bw+x]=1;if(y<top)top=y;if(y>bot)bot=y;sxsum+=x;cnt++;}}
 if(cnt<50)return null;
 const bh=bot-top,cxm=sxsum/cnt;
 k=Math.max(.25,bh/247); // demo scale: k=1 <=> measured silhouette height 247 px (render_battle_v3 enemy0). All px constants follow the SAME body height as tongue length.
 // edge = mask minus erosion (demo MinFilter(13) -> radius 6 at demo scale)
 const r=Math.max(2,Math.round(6*k)),tmp=new Uint8Array(bw*bhh),er=new Uint8Array(bw*bhh);
 for(let y=0;y<bhh;y++){let run=0;for(let x=0;x<bw;x++){run=m[y*bw+x]?run+1:0;tmp[y*bw+x]=run;}}
 for(let y=0;y<bhh;y++)for(let x=0;x<bw;x++){const xr=x+r;tmp[y*bw+x]=(x-r>=0&&xr<bw&&tmp[y*bw+xr]>=2*r+1)?1:0;}
 for(let x=0;x<bw;x++){let run=0;const col=[];for(let y=0;y<bhh;y++){run=tmp[y*bw+x]?run+1:0;col.push(run);}for(let y=0;y<bhh;y++){const yr=y+r;er[y*bw+x]=(y-r>=0&&yr<bhh&&col[yr]>=2*r+1)?1:0;}}
 const ex=[],ey=[];
 for(let y=Math.round(top+.08*bh);y<top+.65*bh;y++)for(let x=0;x<bw;x++)if(m[y*bw+x]&&!er[y*bw+x]){ex.push(x);ey.push(y);}
 const rand=new NumpyRng(40+seed),anchors=[],NT=9;
 for(let i=0;i<NT;i++){
  const y0=top+(.08+.57*i/NT)*bh,y1=top+(.08+.57*(i+1)/NT)*bh,idx=[];
  for(let j=0;j<ey.length;j++)if(ey[j]>=y0&&ey[j]<y1)idx.push(j);
  let pool=idx;
  if(!pool.length){ // fallback: nearest edge pixel to the band centre (keep all 9 tongues on narrow sprites)
   const yc=(y0+y1)/2;let best=-1,bd=1e9;for(let j=0;j<ey.length;j++){const dd=Math.abs(ey[j]-yc);if(dd<bd){bd=dd;best=j;}}
   if(best<0)continue;pool=[best];
  }
  const j=pool[rand.integers(pool.length)];
  anchors.push({x:ex[j]+(ex[j]<cxm?6:-6)*k,y:ey[j]+6*k,ph:rand.random(),hot:i<3?1:0});
 }
 // keep = dilated (MaxFilter 41 -> r20) + feathered (blur 10 then 2) silhouette, as in the demo
 const sil=document.createElement('canvas');sil.width=bw;sil.height=bhh;const sc=sil.getContext('2d');const id=sc.createImageData(bw,bhh);
 for(let q=0;q<bw*bhh;q++)if(px[q*4+3]>102){id.data[q*4]=id.data[q*4+1]=id.data[q*4+2]=255;id.data[q*4+3]=255;}
 sc.putImageData(id,0,0);
 const dil=document.createElement('canvas');dil.width=bw;dil.height=bhh;const dc=dil.getContext('2d');const R=20*k;
 dc.drawImage(sil,0,0);for(let a=0;a<16;a++)for(const f of[.5,1]){dc.drawImage(sil,Math.cos(a*Math.PI/8)*R*f,Math.sin(a*Math.PI/8)*R*f);}
 const keep=document.createElement('canvas');keep.width=bw;keep.height=bhh;const kc=keep.getContext('2d');
 if('filter'in kc){kc.filter=`blur(${(10*k+2).toFixed(1)}px)`;}kc.drawImage(dil,0,0);
 let bx=0,bn=0;for(let x=0;x<bw;x++)if(m[bot*bw+x]){bx+=x;bn++;}
 const footBufX=bn?bx/bn:bw/2;
 const footOx=footBufX-bw/2,footOy=bot-(bhh-bhW*0.4),topOy=top-(bhh-bhW*0.4);
 const M=ctx.getTransform(),mscale=(Math.abs(M.a)+Math.abs(M.d))/2||1;
 const wfx=t.x+footOx,wfy=t.y+footOy;
 const keepA=new Float32Array(bw*bhh);{const kd=keep.getContext('2d',{willReadFrequently:true}).getImageData(0,0,bw,bhh).data;for(let q=0;q<bw*bhh;q++)keepA[q]=kd[q*4+3]/255;}
 return {keep,keepA,anchors,bw,bhh,k,bhW,bhSil:bh,ox0,oy0,footOx,footOy,topOy,unitX:t.x,unitY:t.y,buf:null,
  footDx:M.a*wfx+M.c*wfy+M.e,footDy:M.b*wfx+M.d*wfy+M.f,topDy:M.b*(t.x)+M.d*(t.y+topOy)+M.f,bhDev:bh*mscale};
}
// Exact demo fire (src/runtime/authored-fire.js core) rendered per-pixel into a WORLD-space buffer and
// blitted through the CURRENT camera transform. Layer split = demo v3: tongue occlusion + smoke NORMAL,
// ground/tongues/embers ADDITIVE. Constants/RNG/colour ramp are the demo's (see parity/PARITY-TABLE.md).
function authoredFireCanvas(W,H){const c=document.createElement('canvas');c.width=W;c.height=H;return c;}
// 18/12 perf: one ImageData per buffer canvas, reused every frame (every pixel is rewritten), and the pixel array is
// read once instead of through id.data on every write. `mul` (optional) scales the layer as the old Float32Array copy
// did (Math.fround = the same float32 rounding), so the output bytes are identical.
function authoredImageData(cv,c,W,H){let id=cv.__hvId;if(!id||id.width!==W||id.height!==H){id=c.createImageData(W,H);cv.__hvId=id;}return id;}
function authoredPutRGB(cv,rgb,W,H,mul){const c=cv.getContext('2d'),id=authoredImageData(cv,c,W,H),D=id.data,n=W*H,sc=mul!==undefined;
 for(let q=0;q<n;q++){const o=q*4,i=q*3;const r=sc?Math.fround(rgb[i]*mul):rgb[i],g=sc?Math.fround(rgb[i+1]*mul):rgb[i+1],b=sc?Math.fround(rgb[i+2]*mul):rgb[i+2];
  D[o]=Math.min(255,Math.max(0,Math.round(r*255)));D[o+1]=Math.min(255,Math.max(0,Math.round(g*255)));D[o+2]=Math.min(255,Math.max(0,Math.round(b*255)));D[o+3]=255;}
 c.putImageData(id,0,0);}
function authoredPutA(cv,a,W,H,r,g,b,mul){const c=cv.getContext('2d'),id=authoredImageData(cv,c,W,H),D=id.data,n=W*H;for(let q=0;q<n;q++){const o=q*4;D[o]=r;D[o+1]=g;D[o+2]=b;let al=a[q]*mul;al=al<0?0:al>1?1:al;D[o+3]=Math.round(al*255);}c.putImageData(id,0,0);}
// later-turn flicker: tongues only, additive (demo hot tongues at low strength)
function authoredDrawTongues(ctx,S,f,amt,alpha,t,subset){
 const W=S.bw,H=S.bhh,k=S.k,anchors=(subset||S.anchors).map(A=>[A.x,A.y,A.ph,A.hot]);
 const T=authoredTongues(W,H,anchors,S.keepA,S.bhSil,f,amt,k);
 if(!S.tgCv)S.tgCv=authoredFireCanvas(W,H);
 authoredPutRGB(S.tgCv,T.tg,W,H,alpha);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(S.tgCv,t.x+S.ox0,t.y+S.oy0,W,H);ctx.restore();
}
function authoredDrawDemoBurn(ctx,S,d,seed,t){
 const W=S.bw,H=S.bhh,k=S.k;
 const amt=authoredSweepBurnAmt(d),sc=authoredSweepScorchAmt(d),sa=authoredSweepSmokeAmt(d);
 const f=d+[145,156,152][seed%3],tt=f/30;            // demo absolute-frame phase per enemy
 const fx=S.footOx-S.ox0,fy=S.footOy-S.oy0;          // foot in buffer-local px
 const N1=authoredNoise2(1,40,24,W,H),N2=authoredNoise2(2,90,50,W,H);
 // 18/12 perf: per-burn buffers are kept on S and reused (zeroed) instead of allocated every frame; the scorch
 // radial only depends on this silhouette (W,H,foot,k), so it is computed once per burn. Same numbers, same order.
 const N3=W*H*3;if(!S.fireBuf||S.fireBuf.length!==N3){S.fireBuf=new Float32Array(N3);S.flBuf=new Float32Array(N3);S.fbBuf=new Float32Array(N3);S.layBuf=new Float32Array(N3);S.smokeBuf=new Float32Array(W*H);S.radialBuf=null;}
 const fire=S.fireBuf;fire.fill(0);
 if(sc>0){const r=S.radialBuf||(S.radialBuf=authoredRadial(W,H,fx,fy-8*k,170*k,38*k,[.5,.17,.03],1.4));for(let i=0;i<fire.length;i++)fire[i]+=r[i]*sc*.8;}
 let th=null,tg5=null;
 if(amt>0){
  const fl=authoredGroundFire(W,H,fx,fy-2*k,165*k,tt+seed*1.7,amt*1.7,S.flBuf);
  const fb=authoredGroundFire(W,H,fx+6*k*Math.sin(tt*9+seed),fy-95*k,95*k,tt*1.3+seed,amt*1.25,S.fbBuf);
  const anchors=S.anchors.map(A=>[A.x,A.y,A.ph,A.hot]);
  const T=authoredTongues(W,H,anchors,S.keepA,S.bhSil,f,amt,k);th=T.th;S.lastTg=T.tg;S.lastTh=T.th;S.lastF=f;S.lastAmt=amt;
  for(let q=0;q<W*H;q++){const o=q*3;fire[o]+=fl[o]+fb[o]*.15+T.tg[o]*.35;fire[o+1]+=fl[o+1]+fb[o+1]*.15+T.tg[o+1]*.35;fire[o+2]+=fl[o+2]+fb[o+2]*.15+T.tg[o+2]*.35;}
  if(!S.tg5Cv)S.tg5Cv=authoredFireCanvas(W,H);
  authoredPutRGB(S.tg5Cv,T.tg,W,H,.5);tg5=S.tg5Cv;
 }
 const ea=Math.max(amt,sc*.6)*.8;
 if(ea>0){const lay=S.layBuf;lay.fill(0);authoredEmbersGold(W,H,lay,tt*.8+seed*.37,[fx-120*k,fy-330*k,fx+120*k,fy],ea,[1,.78,.3],70,2.2,k);for(let i=0;i<fire.length;i++)fire[i]+=lay[i];}
 if(!S.fireCv){S.fireCv=authoredFireCanvas(W,H);S.occCv=authoredFireCanvas(W,H);S.smokeCv=authoredFireCanvas(W,H);S.baseCv=authoredFireCanvas(W,H);}
 {let pk=0,kn=0;for(let i=0;i<fire.length;i++)if(fire[i]>pk)pk=fire[i];if(S.keepSum===undefined){for(let q=0;q<W*H;q++)kn+=S.keepA[q];S.keepSum=kn;}kn=S.keepSum;const M=ctx.getTransform();
  S.dbg={d:+d.toFixed(1),f:+f.toFixed(1),amt:+amt.toFixed(3),k:+k.toFixed(3),W,H,bhSil:S.bhSil,peakFire:+pk.toFixed(3),keepMean:+(kn/(W*H)).toFixed(4),ctxA:+M.a.toFixed(3),cw:ctx.canvas.width,gA:ctx.globalAlpha,gco:ctx.globalCompositeOperation,filter:ctx.filter||'',shadowBlur:ctx.shadowBlur,grade:+authoredSweepGradeAmt(d).toFixed(3),anch:S.anchors.map(A=>[Math.round(A.x),Math.round(A.y),A.hot])};}
 if(th)authoredPutA(S.occCv,th,W,H,0,0,0,.3);else S.occCv.getContext('2d').clearRect(0,0,W,H);
 if(sa>0&&d>=2){const al=authoredSmokeCol(W,H,fx+(10+.5*d)*k,fy-60*k,360*k,60*k,tt+seed,sa*.8,N1,N2,S.smokeBuf);authoredPutA(S.smokeCv,al,W,H,43,28,20,1);}else S.smokeCv.getContext('2d').clearRect(0,0,W,H);
 const bx=t.x+S.ox0,by=t.y+S.oy0;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.drawImage(S.occCv,bx,by,W,H);ctx.drawImage(S.smokeCv,bx,by,W,H);ctx.restore();
 if(amt<=0&&sc<=0)return;
 if(tg5){ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(tg5,bx,by,W,H);ctx.restore();}
 // Demo-exact final composite (render_battle_v3): out = fr + add*(1-0.35*fr), soft-knee .74->.97.
 // fr is read back from the live canvas (occ+smoke+paint already applied), so the grade matches the demo.
 const M=ctx.getTransform(),dx=M.a*bx+M.e,dy=M.d*by+M.f,dw=M.a*W,dh=M.d*H;
 const bc=S.baseCv.getContext('2d',{willReadFrequently:true});
 bc.setTransform(1,0,0,1,0,0);bc.drawImage(ctx.canvas,dx,dy,dw,dh,0,0,W,H);
 const bd=bc.getImageData(0,0,W,H).data,fc=S.fireCv.getContext('2d'),id=authoredImageData(S.fireCv,fc,W,H),D=id.data;
 const KN=.74,TOP=.97,SPAN=TOP-KN;
 for(let q=0;q<W*H;q++){const o=q*3,p=q*4;
  for(let c=0;c<3;c++){const b=bd[p+c]/255;let v=b+fire[o+c]*(1-.35*b);if(v>KN)v=KN+(1-Math.exp(-(v-KN)/SPAN))*SPAN;D[p+c]=Math.round(Math.min(1,Math.max(0,v))*255);}
  D[p+3]=255;}
 fc.putImageData(id,0,0);
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.drawImage(S.fireCv,bx,by,W,H);ctx.restore();
}function drawAuthoredSweepBurns(ctx,time){
 if(typeof document==='undefined')return;
 // dark beat: strongest active burn drives a scene-wide grade (bg+units already painted); flames go on top additive
 let grade=0;
 for(const b of authoredSweepBurns){const fz=window.__HV_BURN_FREEZE_D,d=Number.isFinite(fz)?fz:(time-b.at)*b.speed/(1000/30);if(d>=0&&d<=62)grade=Math.max(grade,authoredSweepGradeAmt(d));}
 if(grade>0.01&&!window.__HV_BURN_ISOLATE){
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';
  ctx.globalAlpha=Math.min(.8,grade);ctx.fillStyle='#050302';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();
 }
 for(let i=authoredSweepBurns.length-1;i>=0;i--){
  const b=authoredSweepBurns[i],t=getUnit(b.id);
  if(!t||b.battleId!==state.battleId){authoredSweepBurns.splice(i,1);continue;}
  const fz=typeof window!=='undefined'?window.__HV_BURN_FREEZE_D:null; // QA-only: pin burn age for numeric pipeline parity
  const d=Number.isFinite(fz)?fz:(time-b.at)*b.speed/(1000/30);if(d>90){authoredSweepBurns.splice(i,1);continue;}if(d<0)continue;
  let S=authoredBurnSil.get(b.id);
  if(!S||S.castAt!==b.at){S=authoredBurnSilhouette(ctx,t,time,b.seed);if(!S)continue;S.castAt=b.at;authoredBurnSil.set(b.id,S);}
  authoredDrawDemoBurn(ctx,S,d,b.seed,t);
 }
 // Later turns: while the Chu Tuoc burn status remains, a small flicker of the same procedural tongues (no ground fire).
 for(const u of (typeof units==='undefined'?[]:units)){
  if(!u||u.hp<=0||authoredSweepBurns.some(b=>b.id===u.id))continue;
  const st=(u.statuses||[]).find(x=>x.type==='burn'&&String(x.sourceHeroId||'').includes('chu_tuoc'));if(!st)continue;
  let S=authoredBurnSil.get(u.id);
  if(!S||Math.abs(S.unitX-u.x)>2||Math.abs(S.unitY-u.y)>2){S=authoredBurnSilhouette(ctx,u,time,7);if(!S)continue;authoredBurnSil.set(u.id,S);}
  authoredDrawTongues(ctx,S,time/(1000/30),.18,.55+.15*Math.sin(time/160),u,S.anchors.slice(0,3));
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
// Dạ Điệp (owner 03/12/2026): her ultimate clip is a FULL 1280x720 frame. Drawn on a unit standing near the
// arena edge it ran past the world rectangle and the slash looked chopped at the left edge. Slide the drawing
// inside the world instead, and only for her (no other hero's placement changes).
function authoredVfxFitX(def,key,x,heightPx){
 if(!def||def.slug!=='da-diep')return x;
 const c=def.clips[key];if(!c)return x;
 const s=heightPx/c.cellH,pivot=Number.isFinite(c.pivot)?c.pivot:c.cellW/2;
 const left=pivot*s,right=(c.cellW-pivot)*s,m=8,lo=left+m,hi=WORLD.width-right-m;
 if(!(hi>lo))return WORLD.width/2;
 return Math.max(lo,Math.min(hi,x));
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
 if(typeof drawAuthoredSolar==='function')drawAuthoredSolar(ctx,time); // opt-in ultimate.solar (Kim Ô)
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
// Mirror fill for a painted clip whose effect runs into its OWN cell border (owner 16/12/2026, Tu La ultimate:
// "cái bánh xe to nó xuất hiện ở mép frame em mirro nửa còn lại ... ko bị dính mép frame như thế nữa").
// The owner's vfx-ultimate clip paints a big wheel that reaches the left border of its cell in frames 0..3 and is
// cut there by a straight line in the middle of the field. The atlas stays byte-identical: at draw time the missing
// part of the wheel is filled with the mirror image of the visible part, reflected about the wheel's own vertical
// axis. Per frame: [disc centre x, disc centre y, radius] in cell pixels, measured on the atlas (frames 4+ hold a
// whole disc and are not listed). Opt-in by hero slug + clip key, so every other hero/clip takes no new path.
var AUTHORED_VFX_MIRROR={'nghiep-hoa-tu-la|vfx-ultimate':[[-1,106,66],[20,105,66],[42,104,66],[65,106,67]]};
// Geometry of the fill in VISUAL cell pixels: vertical axis of the disc, the band left of the cut border to fill
// (lo..hi, outside the cell on the clipped side) and the rows of the disc (y0..y1). null = nothing to fill.
function authoredVfxMirrorGeo(def,key,frame,mirror){
 const t=def&&AUTHORED_VFX_MIRROR[def.slug+'|'+key];if(!t)return null;
 const g=t[frame];if(!g)return null;
 const c=def.clips[key];if(!c)return null;
 const rad=Math.max(1,g[2]),axis=mirror?c.cellW-g[0]:g[0];
 const lo=mirror?c.cellW:Math.min(0,axis-rad),hi=mirror?Math.max(c.cellW,axis+rad):0;
 if(!(hi>lo+.5))return null;
 return {axis,rad,y0:g[1]-rad,y1:g[1]+rad,lo,hi};
}
function authoredVfxMirrorFill(ctx,def,key,frame,heightPx,x,y,mirror,opts,c){
 const gp=authoredVfxMirrorGeo(def,key,frame,mirror);if(!gp)return false;
 const pageIndex=Math.floor(frame/c.pageFrames),page=c.pages[pageIndex],local=frame-pageIndex*c.pageFrames;
 const image=authoredPage(def,key,pageIndex,page,c);if(!authoredReady(image))return false;
 const bmp=authoredCellCached(image,local%page.cols*c.cellW,Math.floor(local/page.cols)*c.cellH,c.cellW,c.cellH,!!mirror);
 if(!bmp)return false;
 const s=heightPx/c.cellH,dx=mirror?x-(c.cellW-c.pivot)*s:x-c.pivot*s,dy=y-c.foot*s;
 ctx.save();
 ctx.beginPath();ctx.rect(dx+gp.lo*s,dy+gp.y0*s,(gp.hi-gp.lo)*s,(gp.y1-gp.y0)*s);ctx.clip();
 // clip to the disc itself so the fill has a round edge (no straight seam across the field)
 ctx.beginPath();ctx.arc(dx+gp.axis*s,dy+(gp.y0+gp.y1)*.5*s,Math.max(1,gp.rad*s),0,Math.PI*2);ctx.clip();
 if(opts.blend)ctx.globalCompositeOperation=opts.blend;else if(c.blend)ctx.globalCompositeOperation=c.blend;
 if(opts.alpha!=null)ctx.globalAlpha*=opts.alpha;
 ctx.translate(dx+gp.axis*s,dy);ctx.scale(-1,1);
 ctx.drawImage(bmp,-gp.axis*s,0,c.cellW*s,c.cellH*s);
 ctx.restore();return true;
}
// Owner 17/12/2026 ("e ko được dùng chớp trắng nữa"): a few painted clips hold frames that are a near-white flash (a
// white star core, white comic speed lines). Those frames are drawn as a neighbouring frame of the same clip instead,
// wherever the clip is drawn. The atlas stays byte-identical. Opt-in by hero slug + clip key: {frame: shown frame}.
var AUTHORED_VFX_HOLD={
 'hau-tho-dia-mau|vfx-ultimate':{9:8,10:8,11:8,12:15,13:15,14:15},
 'mong-diep-lang|vfx-ultimate':{20:19,21:22},
 'thach-dien-phat-tu|vfx-ultimate':{6:5,7:5,8:5,9:11,10:11,14:13,15:13,16:13},
 // round 2 (owner 17/12/2026 "Làm cả 7", after "tiếp tục đề xuất làm tướng khác"): the star/core bursts of seven more ultis
 'nam-doc-tieu-vu|vfx-ultimate':{5:6},
 'toa-lien-tu-nu|vfx-ultimate':{16:15,20:22,21:22},
 'kinh-ho-yeu|vfx-ultimate':{20:19,21:22},
 'toan-ban-thuong-nhan|vfx-ultimate':{8:7,9:10},
 // round 3 (owner 17/12/2026 "Làm cả 7", after "Đề xuất tiếp"): the star/core bursts of the last seven team ultis
 'bach-y-van-phong|vfx-ultimate':{18:17,19:20},
 'chi-dien-hon-su|vfx-ultimate':{20:19},
 'huong-hoa-vo-dau-tang|vfx-ultimate':{17:16,18:20,19:20},
 'kho-lau-cham-nu|vfx-ultimate':{9:11,10:11},
 'sa-lau-lao-quy|vfx-ultimate':{5:4,18:17,19:21,20:21},
 'tam-lo-hong-nu|vfx-ultimate':{10:9,12:13,15:14},
 'tam-ti-lao-mau|vfx-ultimate':{19:18,20:22,21:22},
 // round 4 (owner 17/12/2026 "Làm cả 5", after "Đề xuất tiếp"): white star/core frames of Tiểu Linh, Lăng Nguyệt, Thiết Hạc, Xích Nhật
 'tieu-linh|vfx-ultimate':{16:15,17:18},
 'lang-nguyet|vfx-ultimate':{7:8},
 // round 5 (owner 18/12/2026 "Gộp, làm cả 6"): white star/core frames of Mộ Bia, Trúc Nhân, Hoa Nghiệt, Chúc Long
 'hoa-nghiet-nu|vfx-ultimate':{20:19},
 'chuc-long-hoa-dong|vfx-ultimate':{12:11,13:14}
};
function authoredHoldFrame(def,key,frame){const t=def&&AUTHORED_VFX_HOLD[def.slug+'|'+key];if(!t)return frame;const f=t[frame];return Number.isInteger(f)?f:frame;}
// Basic-attack edges (owner 19/12/2026 "ko để chiếu bị dính mép frame"): a few painted frames still run into their own cell
// border after the corner/right-edge fills. Like AUTHORED_VFX_HOLD, such a frame is drawn as its clean neighbour, but only
// where the clip is drawn as a projectile/impact (drawAuthoredVfxClip); frame 0 of a static projectile is the first whole
// frame of the thrown object. Opt-in by hero slug + clip key: {frame: shown frame}.
var AUTHORED_VFX_EDGE_FRAME={
 'can-hon-phan-quan|vfx-basic':{11:10},
 'chi-dien-hon-su|vfx-basic':{0:3},
 'cot-luan-thiet-nu|vfx-basic':{0:4},
 'dang-lung-ngu-nu|vfx-basic':{0:5},
 'dao-ngau-tuong-quan|vfx-basic':{12:13},
 'ho-lo-thon-thien-dong|vfx-basic':{12:11},
 'hoa-nghiet-nu|vfx-basic':{8:9},
 'khac-an-lao-tuong|vfx-basic':{0:4},
 'kim-o-chien-than|vfx-basic':{0:1},
 'lang-nguyet|vfx-basic':{0:1,9:8,13:14},
 'lang-tieu|vfx-basic':{0:1},
 'mong-diep-lang|vfx-basic':{0:4},
 'nam-doc-tieu-vu|vfx-basic':{0:2},
 'ngu-cot-kiem-co|vfx-basic':{0:3},
 'thanh-de-xuan-than|vfx-basic':{0:3,9:8,11:12},
 'thiet-thi-ma-quan|vfx-basic':{0:2},
 'trieu-cot-ba-bong|vfx-basic':{0:2},
 'trung-co-dong-tu|vfx-basic':{7:6}
};
// Where a basic attack's impact clip opens with the painted strike still travelling in from its cell border (the art
// enters from the edge of the frame), the impact starts on the first whole frame instead: the projectile or the lunge
// has already brought the strike to the victim. Same rule as hero.json impact.startFrame, which wins when it is set.
var AUTHORED_BASIC_IMPACT_START={'can-hon-phan-quan':2,'chi-dien-hon-su':3,'cot-luan-thiet-nu':4,'dang-lung-ngu-nu':5,'dao-ngau-tuong-quan':5,'khac-an-lao-tuong':4,'kim-o-chien-than':1,'lang-nguyet':1,'lang-tieu':1,'mong-diep-lang':4,'nam-doc-tieu-vu':2,'nghiep-hoa-tu-la':3,'ngu-cot-kiem-co':3,'tam-ti-lao-mau':2,'thanh-de-xuan-than':3,'thiet-hac-dao-nhan':2,'thiet-thi-ma-quan':2,'trieu-cot-ba-bong':2,'trung-co-dong-tu':6};
function authoredEdgeFrame(def,key,frame){const t=def&&AUTHORED_VFX_EDGE_FRAME[def.slug+'|'+key];if(!t)return frame;const f=t[frame];return Number.isInteger(f)?f:frame;}
function drawAuthoredVfxClip(ctx,def,key,age,x,y,heightPx,opts={}){
 const c=def.clips[key];if(!c)return;
 const frame=authoredEdgeFrame(def,key,authoredHoldFrame(def,key,c.frames<=1?0:Math.min(c.frames-1,Math.floor(age/(c.frameMs||60)))));
 authoredSprite(ctx,def,key,frame,x,y,heightPx/c.cellH,!!opts.mirror,opts);
 if(def&&AUTHORED_VFX_MIRROR[def.slug+'|'+key])authoredVfxMirrorFill(ctx,def,key,frame,heightPx,x,y,!!opts.mirror,opts,c);
}
// The painted frame as a flat silhouette in `tint` (alpha kept, colour replaced), placed like drawAuthoredVfxClip.
function drawAuthoredTintedClip(ctx,def,key,age,x,y,heightPx,mirror,tint,alpha){
 const c=def.clips[key];if(!c)return;
 const frame=authoredHoldFrame(def,key,c.frames<=1?0:Math.min(c.frames-1,Math.floor(age/(c.frameMs||60))));
 const g=authoredGhostSprite(def,key,frame,tint);if(!g)return;
 const s=heightPx/c.cellH;
 ctx.save();if(alpha!=null)ctx.globalAlpha*=alpha;ctx.translate(x,y);ctx.scale(mirror?-s:s,s);
 ctx.drawImage(g.canvas,0,0,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);
 ctx.restore();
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
 if(typeof drawAuthoredPerches==='function')drawAuthoredPerches(ctx,time,true);
 if(typeof drawAuthoredStrings==='function')drawAuthoredStrings(ctx,time,true);
 if(typeof drawAuthoredShells==='function')drawAuthoredShells(ctx,time,true);
 if(typeof authoredActions==='undefined'||!authoredActions)return;
 if(typeof authoredFeel!=='undefined'&&authoredFeel.scorch.length)drawAuthoredFeelFloor(ctx,time);
 if(authoredLingers.length)drawAuthoredFlourishLingers(ctx,time);
 if(typeof drawAuthoredSurfUnder==='function')drawAuthoredSurfUnder(ctx,time);
 if(typeof drawAuthoredSceneUnder==='function')drawAuthoredSceneUnder(ctx,time);
 for(const info of authoredActions)if(info.board&&info.start&&info.battleId===state.battleId)authoredBoardStep(info,info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed);
 for(const info of authoredActions){
  const cin=info.spec?.cinematic;if(!cin||!info.start||info.battleId!==state.battleId)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  const dl=authoredCinematicLevel(cin.dim,age);
  if(dl>0){ctx.save();ctx.globalAlpha=Math.min(1,dl*(Number(cin.dim.alpha)||.7));ctx.fillStyle=cin.dim.color||'#000';ctx.fillRect(-200,-200,WORLD.width+400,WORLD.height+400);ctx.restore();}
  if(info.acting)drawAuthoredActingLayers(ctx,info,age,'floor');
  if(cin.wash&&!authoredFlourishSkip())drawAuthoredFlourishWashGround(ctx,cin.wash,authoredCinematicLevel(cin.wash,age));
  if(cin.linger)authoredFlourishLingerPush(info,cin.linger,age);
  if(cin.backdrop)drawAuthoredBackdrop(ctx,info,cin.backdrop,age);
  if(cin.strike)drawAuthoredFlourishStrikes(ctx,info,age,'under');
  if(cin.spectacle)drawAuthoredSpectacle(ctx,info,cin.spectacle,age,true);
  // cut-in band as the ultimate's backdrop (cutin.layer "behind"): screen space, painted before the heroes
  if(cin.cutin&&cin.cutin.layer==='behind'&&!(typeof __hvIsSkipping==='function'&&__hvIsSkipping())){
   ctx.save();ctx.setTransform(1,0,0,1,0,0);
   try{drawAuthoredUltCutin(ctx,info,cin.cutin,age,ctx.canvas.width,ctx.canvas.height,typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION);}finally{ctx.restore();}
  }
  const zl=authoredCinematicLevel(cin.zoom,age);
  if(zl>0&&typeof cameraZoom!=='undefined'&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)){
   const list=(cin.zoom.focus==='enemies'?info.targets.map(getUnit):[info.actor]).filter(Boolean);
   if(list.length){cameraFocus={x:list.reduce((n,u)=>n+u.x,0)/list.length,y:list.reduce((n,u)=>n+u.y,0)/list.length-42};}
   cameraZoom=Math.max(cameraZoom,zl*(Number(cin.zoom.amount)||.08));
  }
  if(cin.feel&&typeof drawAuthoredFeelUnder==='function')drawAuthoredFeelUnder(ctx,info,cin.feel,age,time);
 }
 if(typeof drawAuthoredWheelsUnder==='function')drawAuthoredWheelsUnder(ctx,time);
}
// ---- ultimate backdrop (opt-in: hero.json battle.actions.ultimate.cinematic.backdrop) ----------------------------
// Owner 14/12/2026 ("ulti nào nên có background để hoành tráng hơn", "Làm cả 6 đi", then "học Kim Ô ... làm cho thật"):
// the same recipe as the Kim Ô solar ultimate. Every scene-fixed pixel is painted offline by our own renderer
// (scripts/hero/build-ult-backdrops.py: lit fbm smoke, god rays, ground fissures, caustics, canopy, sprites) and
// shipped as hashed atlases in the hero's VFX pack (clips vfx-bd-*). At run time the arena is colour-graded with one
// multiply pass (the floor keeps its own texture), then the baked layers are moved, faded and crossed: drifting smoke,
// additive light, ground light, and a few dozen painted sprites. World space, drawn right after cinematic.dim and
// before any unit, so heroes and the ulti VFX stay on top. No ctx.filter, no shadowBlur, no per-pixel loops.
// Reduced motion freezes drift and particles; skipping hides the layer like the cut-in.
//  backdrop {theme, from, full, to, out, alpha, ground, art[], source}
//   theme  rockfall | lantern-night | eyes | firesky | abyss | spring | ink-void (Khaos, owner 18/12/2026)
//   ramp   from -> full fade in, hold to `to`, fade out over `out` (same as dim)
//   alpha  smoke/canopy opacity (default .9); ground: floor layer opacity (default 1)
//   art    VFX clip keys the scene needs (awaited before the cast and warmed at battle start)
const AUTHORED_BACKDROP_ART=['vfx-bd-cloud','vfx-bd-light','vfx-bd-ground','vfx-bd-sprites','vfx-bd-extra','vfx-bd-splash'];
function authoredBackdropRand(i,s){const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v);}
function authoredBackdropSm(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function authoredBackdropImg(def,key){const c=def&&def.clips&&def.clips[key];if(!c)return null;const im=authoredPage(def,key,0);return authoredReady(im)?im:null;}
// one cell of a backdrop clip into a world rect
function authoredBackdropCell(k,key,i,x,y,w,h,alpha,blend){
 if(!(alpha>0.003))return;const c=k.def.clips[key],im=authoredBackdropImg(k.def,key);if(!im)return;
 const p=c.pages[0],cols=p.cols||1,sx=(i%cols)*c.cellW,sy=Math.floor(i/cols)*c.cellH,ctx=k.ctx;
 ctx.globalAlpha=Math.min(1,alpha);ctx.globalCompositeOperation=blend||'source-over';ctx.drawImage(im,sx,sy,c.cellW,c.cellH,x,y,w,h);
}
// a sprite cell centred at x,y with rotation and per-axis scale
function authoredBackdropSprite(k,key,i,x,y,w,h,rot,alpha,blend){
 if(!(alpha>0.003))return;const ctx=k.ctx;ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);
 authoredBackdropCell(k,key,i,-w/2,-h/2,w,h,alpha,blend);ctx.restore();
}
function authoredBackdropGrade(k,rgb,amt){
 if(!(amt>0.003))return;const ctx=k.ctx;ctx.globalCompositeOperation='multiply';ctx.globalAlpha=Math.min(1,amt);
 ctx.fillStyle='rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')';ctx.fillRect(-200,-200,k.W+400,k.H+400);
}
// two drifting smoke/canopy cells over the whole frame (slightly oversized so the drift never shows an edge)
function authoredBackdropSmoke(k,a0,a1,speed){
 const {W,H,t}=k,m=90,d0=Math.sin(t*speed*.00021)*m*.8,d1=Math.cos(t*speed*.00017+1)*m*.8;
 authoredBackdropCell(k,'vfx-bd-cloud',1,-m+d1,-m*.6,W+2*m,H+1.2*m,a1*k.a,'source-over');
 authoredBackdropCell(k,'vfx-bd-cloud',0,-m+d0,-m*.6-Math.sin(t*.0003)*10,W+2*m,H+1.2*m,a0*k.a,'source-over');
}
function authoredBackdropLight(k,a){authoredBackdropCell(k,'vfx-bd-light',0,0,0,k.W,k.H,a,'lighter');}
// ground cells are baked around world (1150,560); move them under the real foes
function authoredBackdropGround(k,i,a,blend){const dx=k.fx-1150,dy=k.fy+40-560;authoredBackdropCell(k,'vfx-bd-ground',i,dx,dy,k.W,k.H,a,blend);}
const AUTHORED_BACKDROPS={
 rockfall(k){ // Thạch Thai Mẫu: dust storm, boulders crash onto the foes, the ground splits and glows
  const {ctx,t,lv,hit,age,fx,fy}=k,after=age-hit;
  authoredBackdropGrade(k,[.5,.38,.3],lv);
  if(after>0){const r=authoredBackdropSm(after/380);
   ctx.save();ctx.beginPath();ctx.ellipse(fx,fy+40,40+r*640,(40+r*640)*.42,0,0,Math.PI*2);ctx.clip();
   authoredBackdropGround(k,0,lv*k.g,'source-over');
   const glow=Math.min(1,after/120)*(.62+.38*Math.exp(-after/900))*(.9+.1*Math.sin(t*.03));
   authoredBackdropGround(k,1,lv*glow,'lighter');ctx.restore();}
  authoredBackdropLight(k,lv*(.88+.12*Math.sin(t*.004)));
  // boulders falling out of the storm, staggered around the hit, each landing in a puff of dust
  for(let i=0;i<9;i++){const R=n=>authoredBackdropRand(i,n),land=hit-560+i*70,f=(age-(land-620))/620;if(f<0)continue;
   const tx=fx+(R(1)-.5)*620,ty=fy+(R(2)-.5)*300,sz=70+R(3)*80,cell=i%6;
   if(f<1){const y=ty-(1-f*f)*900,x=tx-(1-f)*160*(R(4)-.3);
    for(let g=3;g>=1;g--)authoredBackdropSprite(k,'vfx-bd-sprites',cell,x+g*12*(R(4)-.3),y-g*34*f,sz,sz,R(5)*6+f*2,lv*.18/g,'source-over');
    authoredBackdropSprite(k,'vfx-bd-sprites',cell,x,y,sz,sz,R(5)*6+f*2,lv,'source-over');}
   else{const g=age-land,fade=1-authoredBackdropSm((g-900)/600);
    authoredBackdropSprite(k,'vfx-bd-sprites',cell,tx,ty,sz*.8,sz*.8,R(5)*6+2,lv*fade*.9,'source-over');
    const pf=authoredBackdropSm(g/700);authoredBackdropSprite(k,'vfx-bd-sprites',6+(i&1),tx+pf*30*(R(6)-.5),ty-20-pf*40,sz*(1.2+pf*2.4),sz*(.8+pf*1.4),R(7)*3,lv*(1-pf)*.85,'source-over');}}
  authoredBackdropSmoke(k,.95,.5,1);
  for(let i=0;i<14;i++){const R=n=>authoredBackdropRand(i+40,n),x=(R(1)*1700+t*(.02+R(2)*.04))%1700-50,y=60+R(3)*360+Math.sin(t*.001+i)*20,s=26+R(4)*40;
   authoredBackdropSprite(k,'vfx-bd-sprites',6+(i&1),x,y,s,s*.7,R(5)*3,lv*.35,'source-over');}
 },
 'lantern-night'(k){ // Đăng Lung Ngư Nữ: moonlit night, hundreds of lanterns rise, the wet stones mirror them
  const {ctx,t,lv,age,full}=k,rise=authoredBackdropSm((age-full+400)/900);
  authoredBackdropGrade(k,[.3,.38,.62],lv);
  authoredBackdropGround(k,0,lv*k.g,'source-over');authoredBackdropCell(k,'vfx-bd-ground',1,0,0,k.W,k.H,lv*rise*k.g,'lighter');
  authoredBackdropLight(k,lv);
  authoredBackdropSprite(k,'vfx-bd-extra',0,1290,150-40*lv,300,300,0,lv,'lighter');
  const lantern=(i,front)=>{const R=n=>authoredBackdropRand(i,n),z=.45+R(1)*.55;if((z>.75)!==front)return;
   const life=5200+R(2)*2400,p=((age-k.from+R(3)*life)%life)/life,y=900-p*1150,x=R(4)*1700-50+Math.sin(t*.0009+i)*26*z+p*60*(R(5)-.5);
   const s=(34+R(6)*30)*z,a=lv*Math.min(1,p*6)*Math.min(1,(1-p)*5)*(.75+.25*Math.sin(t*.012+i*3)),cell=i&1;
   authoredBackdropSprite(k,'vfx-bd-sprites',2,x,y,s*3.4,s*3.4,0,a*.75,'lighter');
   authoredBackdropSprite(k,'vfx-bd-sprites',cell,x,y,s,s,Math.sin(t*.0015+i)*.08,a,'source-over');
   if(y>320)authoredBackdropSprite(k,'vfx-bd-sprites',2,x,Math.min(860,2*320+(y-320)*.25+260),s*1.2,s*3,0,a*.28,'lighter');};
  for(let i=0;i<30;i++)lantern(i,false);
  authoredBackdropSmoke(k,.9,.55,.7);
  for(let i=0;i<30;i++)lantern(i,true);
  for(let i=0;i<16;i++){const R=n=>authoredBackdropRand(i+90,n),tw=.5+.5*Math.sin(t*(.004+R(1)*.006)+i*2);
   authoredBackdropSprite(k,'vfx-bd-sprites',3,R(2)*1600,R(3)*240,30,30,0,lv*tw*.8,'lighter');}
 },
 eyes(k){ // Bách Nhãn Đồng Nhân: a miasma closes in, a hundred eyes open in it and stare at the foes
  const {ctx,t,lv,age,full,hit,fx,fy}=k,flash=Math.exp(-Math.max(0,age-hit)/260)*(age>=hit?1:0);
  authoredBackdropGrade(k,[.36,.28,.42],lv);
  const img=authoredBackdropImg(k.def,'vfx-bd-ground');
  if(img){ctx.save();ctx.translate(fx,fy+30);ctx.scale(1,.42);ctx.rotate(t*.00018);
   authoredBackdropCell(k,'vfx-bd-ground',0,-470,-470,940,940,lv*k.g*(.55+.25*Math.sin(t*.003)+.5*flash),'lighter');ctx.restore();}
  authoredBackdropLight(k,lv*(.85+.6*flash));
  authoredBackdropSmoke(k,.97,.6,.6);
  const eye=(x,y,w,i,delay)=>{const o=authoredBackdropSm((age-full+500-delay)/320),blink=Math.max(0,Math.sin(t*.0011+i*1.7)-.985)*60;
   const open=Math.max(0,o-Math.min(1,blink)),f=Math.min(3,Math.round(open*3)),gaze=x<fx-120?2:x>fx+120?0:1;
   authoredBackdropSprite(k,'vfx-bd-sprites',gaze*4+f,x,y,w,w*.5,0,lv*Math.min(1,o*3),'source-over');};
  for(let i=0;i<20;i++){const R=n=>authoredBackdropRand(i+7,n),side=i%3,
   x=side===0?40+R(1)*240:side===1?1330+R(1)*240:160+R(1)*1280,y=side===2?20+R(2)*150:120+R(2)*560;
   eye(x,y,70+R(3)*90,i,i*45);}
  const o=authoredBackdropSm((age-full+300)/450),fr=Math.min(3,Math.floor(o*3.999));
  authoredBackdropSprite(k,'vfx-bd-extra',fr,fx,110,560*(1+.04*flash),280*(1+.04*flash),0,lv*Math.min(1,o*4),'source-over');
 },
 firesky(k){ // Chúc Long Hoả Đồng: a dusk sky catches fire at the hit, smoke underlit, embers and flames
  const {ctx,t,lv,age,hit,fx,fy}=k,f=authoredBackdropSm((age-(hit-260))/320),flare=f*Math.exp(-Math.max(0,age-hit)/500);
  const g0=[.34,.24,.34],g1=[.62,.3,.2];authoredBackdropGrade(k,g0.map((v,i)=>v+(g1[i]-v)*f),lv);
  authoredBackdropGround(k,0,lv*f*k.g,'source-over');authoredBackdropGround(k,1,lv*f*(.75+.25*Math.sin(t*.02))*k.g,'lighter');
  authoredBackdropLight(k,lv*(.22+.78*f+.5*flare));
  for(let i=0;i<12;i++){const R=n=>authoredBackdropRand(i+60,n),edge=i%3,
   x=edge===0?R(1)*220:edge===1?1380+R(1)*220:R(1)*1600,y=edge===2?880:420+R(2)*460,s=(.7+R(3)*.8)*f;
   const fl=Math.floor(t*.012+i)%3,j=1+.12*Math.sin(t*.03+i*5);
   authoredBackdropSprite(k,'vfx-bd-extra',fl,x,y-80*s*j,96*s*1.6,160*s*1.6*j,Math.sin(t*.004+i)*.08,lv*.85,'lighter');}
  authoredBackdropSmoke(k,.97,.6,1.2);
  for(let i=0;i<46;i++){const R=n=>authoredBackdropRand(i+120,n),life=1600+R(1)*1800,p=((age+R(2)*life)%life)/life;
   const x0=R(3)<.5?fx+(R(4)-.5)*700:R(4)*1600,x=x0+Math.sin(t*.003+i)*30+p*80*(R(5)-.5),y=(R(6)<.5?fy+80:900)-p*(500+R(7)*400);
   const s=(8+R(8)*16)*(1-p*.6);authoredBackdropSprite(k,'vfx-bd-sprites',i&3,x,y,s*2.6,s*2.6,0,lv*f*Math.min(1,(1-p)*3)*(.6+.4*Math.sin(t*.02+i)),'lighter');}
 },
 abyss(k){ // Hải Nhãn Đồng Tử: the field sinks under the sea: light shafts, caustics on the floor, jellyfish, bubbles
  const {ctx,t,lv,age,fx,fy}=k;
  authoredBackdropGrade(k,[.2,.42,.56],lv);
  // caustics on the floor in perspective; three bands so the far edge fades in instead of cutting off
  if(authoredBackdropImg(k.def,'vfx-bd-ground'))for(const [b0,b1,ba] of [[190,240,.25],[240,290,.6],[290,k.H+60,1]]){
   ctx.save();ctx.beginPath();ctx.rect(-200,b0,k.W+400,b1-b0);ctx.clip();ctx.translate(0,300);ctx.scale(1,.45);
   const T=440,ly0=(b0-300)/.45,ly1=(b1-300)/.45;
   for(const [ox,oy,a] of [[t*.018,t*.011,.42],[-t*.013+170,t*.016+90,.32]]){const x0=(ox%T)-T,y0=(oy%T)-T;
    for(let y=y0;y<ly1;y+=T)if(y+T>ly0)for(let x=x0;x<k.W+T;x+=T)authoredBackdropCell(k,'vfx-bd-ground',0,x,y,T,T,lv*a*ba*k.g,'lighter');}
   ctx.restore();}
  authoredBackdropLight(k,lv*(.7+.15*Math.sin(t*.0023)));
  ctx.save();ctx.translate(Math.sin(t*.0011)*14,0);authoredBackdropLight(k,lv*(.25+.15*Math.sin(t*.0031+1)));ctx.restore();
  authoredBackdropSmoke(k,.92,.55,.5);
  for(let i=0;i<4;i++){const R=n=>authoredBackdropRand(i+200,n),x=200+R(1)*1200+Math.sin(t*.0004+i)*60,y=70+R(2)*130-((t*.012*(.5+R(3)))%80),
   pulse=1+.12*Math.sin(t*.004+i*2),s=90+R(4)*70;authoredBackdropSprite(k,'vfx-bd-extra',i&1,x,y,s,s*pulse,Math.sin(t*.001+i)*.1,lv*.85,'lighter');}
  for(let i=0;i<34;i++){const R=n=>authoredBackdropRand(i+240,n),life=2600+R(1)*2600,p=((age+R(2)*life)%life)/life,
   x=(R(3)<.6?fx+(R(4)-.5)*700:R(4)*1600)+Math.sin(t*.004+i*3)*10,y=880-p*900,s=8+R(5)*20;
   authoredBackdropSprite(k,'vfx-bd-sprites',i%4===3?3:0,x,y,s,s,0,lv*Math.min(1,p*5)*Math.min(1,(1-p)*4),'lighter');}
  for(let i=0;i<40;i++){const R=n=>authoredBackdropRand(i+300,n),x=(R(1)*1600+t*.01*(R(2)-.5))%1600,y=(R(3)*870+t*.012*(.3+R(4)))%870;
   authoredBackdropSprite(k,'vfx-bd-sprites',1,x,y,10+R(5)*10,10+R(5)*10,0,lv*.45,'lighter');}
 },
 'ink-void'(k){ // Khaos: the field drains into an ink-wash void. Drops of ink climb into the sky, a black hole opens
  // under the foes and turns faster and faster, the brush writes across them on each hit, the hole caves in and
  // bursts on the last one, flinging ink that stays on the floor until the scene fades. Violet light, never white.
  // Owner 18/12/2026 ("damage nảy tương ứng", then "các vết mực thuỷ mặc vẩy lên đội hình địch"): on each of the four
  // hits a volley of ink is flicked off the brush onto every foe (vfx-bd-splash), each burst on its damage pop; the
  // biggest volley lands with the hole's burst.
  const {ctx,t,lv,age,from,full,hit,fx,fy}=k,hs=(k.hits||[]).filter(h=>h>=hit),last=hs.length>1?hs[hs.length-1]:hit+500;
  const h2=last,hb=hs.length>1?hs[1]:last,SQ=.54,cx=Math.max(520,Math.min(fx,k.W-520)),cy=fy+40;
  authoredBackdropGrade(k,[.34,.27,.47],lv);
  const open=authoredBackdropSm((age-(full-300))/700),pulse=age>=hit?Math.exp(-(age-hit)/220):0;
  const cave=age<h2?authoredBackdropSm((age-(h2-240))/240):0,burst=age>=h2?1-Math.exp(-(age-h2)/170):0;
  const flare=age>=h2?Math.exp(-(age-h2)/380):0,settle=age>=h2?authoredBackdropSm((age-h2-350)/900):0;
  const scale=open*(1+.08*pulse)*(1-.3*cave)*(age>=h2?.7+.5*burst:1),D=1200*scale;
  if(D>4&&authoredBackdropImg(k.def,'vfx-bd-ground')){
   const spin=t*.0005+authoredBackdropSm((age-hit)/500)*1.4+burst*.8;
   ctx.save();ctx.translate(cx,cy);ctx.scale(1,SQ);ctx.rotate(-spin);
   authoredBackdropCell(k,'vfx-bd-ground',0,-D/2,-D/2,D,D,lv*k.g*open*(1-.4*settle),'source-over');
   authoredBackdropCell(k,'vfx-bd-ground',1,-D/2,-D/2,D,D,lv*open*Math.min(1,.5+.15*Math.sin(t*.006)+.35*pulse+.6*flare)*(1-.5*settle),'lighter');
   ctx.restore();}
  authoredBackdropLight(k,lv*(.35+.45*open+.2*pulse));
  if(flare>.01)authoredBackdropLight(k,lv*.55*flare);
  // ink flung out of the hole: a ring on the first hit, a bigger one on the burst; it lands and stays as stains
  const splat=(i,T,n0,d0,d1,s0,s1)=>{if(age<T)return;const R=q=>authoredBackdropRand(i+n0,q),a=R(1)*Math.PI*2,dist=d0+R(2)*(d1-d0);
   const f=authoredBackdropSm((age-T)/(150+R(3)*120)),x=Math.max(60,Math.min(k.W-60,cx+Math.cos(a)*dist*f)),y=cy+Math.sin(a)*dist*SQ*f-Math.sin(f*Math.PI)*(30+R(4)*50);
   const s=s0+(s1-s0)*R(5),sz=s*(.4+.6*f)*(f<1?1:1+.06*Math.min(1,(age-T-300)/600));
   authoredBackdropSprite(k,'vfx-bd-sprites',[3,6,7][i%3],x,y,sz,sz*(f<1?1:.55),R(6)*6,lv*Math.min(1,(age-T)/60),'source-over');};
  for(let i=0;i<10;i++)splat(i,hit,500,150,380,44,76);
  for(let i=0;i<18;i++)splat(i,h2,520,220,560,64,124);
  // drops of ink climbing from the floor into the sky while the void gathers, gone after the burst
  const rise=authoredBackdropSm((age-from)/600)*(1-authoredBackdropSm((age-h2)/350));
  if(rise>.01)for(let i=0;i<26;i++){const R=q=>authoredBackdropRand(i+560,q),life=1300+R(1)*1000,p=((age+R(2)*life)%life)/life;
   const x=(R(3)<.55?fx+(R(4)-.5)*760:80+R(4)*1440)+Math.sin(t*.003+i)*12,y=860-p*(620+R(5)*240),s=14+R(6)*22;
   authoredBackdropSprite(k,'vfx-bd-sprites',i%3,x,y,s,s*(1.2+p*.8),Math.PI,lv*rise*Math.min(1,p*6)*Math.min(1,(1-p)*3),'source-over');}
  // violet sparks sucked into the hole along its spiral, faster as the hits come
  const suck=open*(1-burst);
  if(suck>.01)for(let i=0;i<22;i++){const R=q=>authoredBackdropRand(i+600,q),life=900-300*authoredBackdropSm((age-hit)/400)+R(1)*300,p=((age+R(2)*life)%life)/life;
   const r=(1-p)*(340+R(3)*300)*scale,a=R(4)*Math.PI*2+(1-p)*2.6+t*.0005,s=(14+R(5)*22)*(.5+.5*(1-p));
   authoredBackdropSprite(k,'vfx-bd-sprites',4+(i&1),cx+Math.cos(a)*r,cy+Math.sin(a)*r*SQ,s*2,s*2,0,lv*suck*Math.min(1,p*4)*Math.min(1,(1-p)*5),'lighter');}
  // after the burst, violet motes drift up out of the hole
  if(age>=h2)for(let i=0;i<14;i++){const R=q=>authoredBackdropRand(i+640,q),p=Math.min(1,(age-h2-R(1)*300)/(900+R(2)*700));if(p<=0)continue;
   const a=R(3)*Math.PI*2,r=60+R(4)*300,x=cx+Math.cos(a)*r+Math.sin(t*.003+i)*14,y=cy+Math.sin(a)*r*SQ-p*(160+R(5)*200),s=16+R(6)*20;
   authoredBackdropSprite(k,'vfx-bd-sprites',4+(i&1),x,y,s*2,s*2,0,lv*Math.min(1,p*5)*(1-p),'lighter');}
  // the brush writes across the foes: one stroke on the first hit, the crossing one just before the burst
  const stroke=(cell,T,x,y,len,th,ang,mir)=>{const p=(age-T)/170;if(p<=0)return;
   const out=1-authoredBackdropSm((age-h2-500)/700);if(out<=0)return;
   ctx.save();ctx.translate(x,y);ctx.rotate(ang);if(mir)ctx.scale(-1,1);
   ctx.beginPath();ctx.rect(-len/2,-th,len*Math.min(1,p),th*2);ctx.clip();
   authoredBackdropCell(k,'vfx-bd-extra',cell,-len/2,-th/2,len,th,lv*out,'source-over');ctx.restore();};
  const sx=Math.max(560,Math.min(fx,k.W-560));
  stroke(0,hit-140,sx-20,fy-110,1100,230,.45,false);
  stroke(1,hb-150,sx+20,fy-100,1100,240,-.45,true);
  authoredInkFling(k,false);
  authoredBackdropSmoke(k,.95,.6,.8);
 },
 spring(k){ // Thanh Đế Xuân Thần: a sunlit canopy blooms over the field; light through the leaves, petals fall
  const {ctx,t,lv,age,full}=k,bloom=authoredBackdropSm((age-full+500)/700);
  authoredBackdropGrade(k,[.9,.92,.74],lv);
  const sw=Math.sin(t*.0012)*12;
  authoredBackdropCell(k,'vfx-bd-ground',0,sw*.5,0,k.W,k.H,lv*k.g,'source-over');
  authoredBackdropCell(k,'vfx-bd-ground',1,sw,0,k.W,k.H,lv*k.g*(.85+.15*Math.sin(t*.002)),'lighter');
  authoredBackdropLight(k,lv*(.85+.15*Math.sin(t*.0017)));
  const m=70;authoredBackdropCell(k,'vfx-bd-cloud',1,-m-sw,-m*.5,k.W+2*m,k.H+m,lv*k.a*.6*bloom,'source-over');
  authoredBackdropCell(k,'vfx-bd-cloud',0,-m+sw,-m*.5-Math.abs(sw)*.4,k.W+2*m,k.H+m,lv*k.a*bloom,'source-over');
  for(let i=0;i<46;i++){const R=n=>authoredBackdropRand(i+400,n),life=3800+R(1)*2600,p=((age+R(2)*life)%life)/life;
   const x=R(3)*1700-150+p*260+Math.sin(t*.002+i)*40,y=-30+p*940,s=18+R(4)*16,spin=t*.003*(R(5)+.4)+i;
   ctx.save();ctx.translate(x,y);ctx.rotate(spin);ctx.scale(Math.cos(t*.004*(R(6)+.5)+i),1);
   authoredBackdropCell(k,'vfx-bd-sprites',i&3,-s/2,-s/2,s,s,lv*bloom*Math.min(1,p*8)*Math.min(1,(1-p)*6),'source-over');ctx.restore();}
  for(let i=0;i<18;i++){const R=n=>authoredBackdropRand(i+470,n),x=R(1)*1600+Math.sin(t*.0013+i)*30,y=80+R(2)*600+Math.cos(t*.001+i)*20;
   authoredBackdropSprite(k,'vfx-bd-sprites',4,x,y,24,24,0,lv*bloom*(.4+.4*Math.sin(t*.005+i*2)),'lighter');}
 }
};
// Khaos's four falling brush words (owner 18/12/2026, "chữ ... rơi liên tục vài lần xuống team địch"), in two passes.
// Over the units (over=true): each word drops from above the frame onto the foes and stamps down on its own hit, then
// fades within ~400 ms so the foes are covered only for that instant. Under the units (over=false): the floor shadow
// grows as it falls, and from the landing on the word stays behind the foes as a glowing ink stamp with a ring of ink;
// earlier stamps dim as the next lands and all dissolve after the burst. Violet bloom, never white.
function authoredInkFling(k,over){
 // owner 18/12/2026: "ko thích chữ nữa mà thích là các vết mực thuỷ mặc vẩy lên đội hình địch ... giống các giọt
 // mực bay ra từ đầu bút lông vậy đó e gây damage": on each hit a volley of ink gobs is flicked off Khaos's brush tip,
 // arcs over the field and bursts on every foe right on the damage pop: the blot hits the body (over the units, it
 // fades fast so the foes stay visible) and a stain stays on the floor under them until the scene fades.
 const {ctx,lv,age,hit}=k;if(!authoredBackdropImg(k.def,'vfx-bd-splash'))return;
 const hs=(k.hits||[]).filter(h=>h>=hit),h2=hs.length>1?hs[hs.length-1]:hit+500,SQ=.54;
 const foes=k.foes&&k.foes.length?k.foes:[{x:k.fx,y:k.fy}],nf=foes.length,dir=k.fx>=k.ax?1:-1;
 const tx=k.ax+dir*110,ty=k.ay-80,go=1-authoredBackdropSm((age-h2-250)/550);if(go<=0)return;
 for(let i=0;i<4;i++){const T=i<hs.length?hs[i]:hit+i*300,last=i===3,n=last?nf*2:Math.max(nf,5);
  for(let j=0;j<n;j++){const R=q=>authoredBackdropRand(900+i*40+j,q),f=foes[(j+i)%nf];
   const fly=230+R(1)*70,arr=T-30+R(2)*45,t0=arr-fly;if(age<t0)continue;
   const ex=f.x+(R(3)-.5)*(j<nf?70:150),ey=f.y-70+(R(4)-.5)*(j<nf?60:120),mx=(tx+ex)/2,my=Math.min(ty,ey)-(200+R(5)*180);
   const ang0=Math.atan2(ey-my,ex-mx),land=age-arr;
   if(land<0){if(!over)continue;  // the gob in flight
    const p=Math.pow((age-t0)/fly,.85),q=1-p,x=q*q*tx+2*q*p*mx+p*p*ex,y=q*q*ty+2*q*p*my+p*p*ey;
    const vx=2*q*(mx-tx)+2*p*(ex-mx),vy=2*q*(my-ty)+2*p*(ey-my),L=(70+R(6)*40)*(last?1.25:1)*(1+.6*p);
    authoredBackdropSprite(k,'vfx-bd-splash',6+(j&1),x,y,L,L*.55,Math.atan2(vy,vx),lv*go*Math.min(1,(age-t0)/40),'source-over');
    for(let d=1;d<=2;d++){const pp=Math.max(0,p-d*.07),qq=1-pp,s=14-d*4;
     authoredBackdropSprite(k,'vfx-bd-splash',7,q*0+qq*qq*tx+2*qq*pp*mx+pp*pp*ex,qq*qq*ty+2*qq*pp*my+pp*pp*ey,s*2,s,Math.atan2(vy,vx),lv*go*.8,'source-over');}
    continue;}
   const S=(150+R(7)*80)*(last?1.3:1)*(j<nf?1:.7),pop=Math.min(1,land/70),ob=1+.18*Math.sin(pop*Math.PI)*(1-pop*.5);
   const sc=(.45+.55*pop)*ob,cell=(i*3+j)%6;
   if(over){const a=lv*go*(1-authoredBackdropSm((land-140)/260));
    if(a>.003)authoredBackdropSprite(k,'vfx-bd-splash',cell,ex,ey,S*sc,S*sc*.8,ang0*.5,a,'source-over');continue;}
   const st=authoredBackdropSm(land/180),gy=f.y+28+(R(8)-.5)*30,gx=ex+dir*(20+R(9)*40);  // the stain it leaves on the floor
   authoredBackdropSprite(k,'vfx-bd-splash',cell,gx,gy,S*1.1*(.5+.5*st),S*1.1*SQ*.55*(.5+.5*st),(R(10)-.5)*.6,lv*go*.85*st,'source-over');
  }}
}
// Khiết Đan — Khiết Đan Băng Toàn V3: fractured winter moon, six weighted meteor waves, pools under feet.
// This painter owns pixels only. The combat engine keeps all six native impacts, the timing clock,
// the original body/reactions, and the original rain definition (fail-safe if new atlases are unavailable).
const AUTHORED_NIGHT_METEOR_ART=Object.freeze(['sky','meteor','pool','cloud','blast','shards'].map(k=>'vfx-bd-night-'+k));
const nightMeteorSm=v=>{const p=Math.max(0,Math.min(1,v));return p*p*(3-2*p);};
function authoredNightMeteorPlan(k){
 const hits=k.hits,slots=k.slots,dir=k.fx>=k.ax?1:-1,body=k.body,flights=[];
 const maxH=Math.max(body,...slots.map(s=>s.h));
 const ySky=Math.max(k.crop.top+maxH*.30,Math.min(...slots.map(s=>s.y-s.h))-maxH*.65),midY=slots.reduce((n,s)=>n+s.y,0)/slots.length;
 // 42 visual arrivals, six primary target contacts per real marker and one
 // scenic body. The fifth wave contracts and the sixth gets one dominant object.
 const leads=slots.some(s=>s.real)?slots.map((s,i)=>({s,i})).filter(v=>v.s.real):slots.map((s,i)=>({s,i}));
 const middle=leads.reduce((m,v)=>Math.abs(v.s.y-midY)<Math.abs(m.s.y-midY)?v:m,leads[0]).i;
 const sequence=[leads[0].i,leads.at(-1).i,middle,leads[Math.floor(leads.length/2)].i,leads[0].i,middle];
 for(let wave=0;wave<hits.length;wave++)for(let j=0;j<slots.length+1;j++){
  const s=slots[j%slots.length],R=n=>authoredBackdropRand(1127+wave*13+j,n),extra=j===slots.length;
  const h=s.h||body,lead=j===sequence[wave]&&!extra,large=wave===hits.length-1&&lead;
  const pad=extra?(j%2?-.48:.48)*h:0,ox=(R(1)-.5)*(extra?.32:.10)*h+pad;
  let ex=s.x+dir*ox,ey=s.y-h*.025+(extra?(R(2)-.5)*h*.35:0);
  ex=Math.max(k.crop.left+h*.12,Math.min(k.crop.right-h*.12,ex));
  ey=Math.max(k.crop.top+h*.25,Math.min(k.crop.bottom-h*.15,ey));
  const land=hits[wave]+(extra?25+(R(5)-.5)*50:0);
  const span=lead?[370,380,400,360,270,550][wave]:180+R(3)*170;
  const launch=Math.max(k.release,land-span),sy=Math.min(ey-h*(lead?2.4:1.55),ySky-(.04+R(6)*.4)*h);
  const volley=[-.64,.64,-.77,.53,-.48,.58][wave],slope=(large?.83:Math.abs(volley)+.16*(R(4)-.5))*Math.sign(volley)*dir,sx=ex-(ey-sy)*slope;
  const scale=large?5.25:lead?[3.12,3.30,3.60,3.05,2.35][wave]:extra?.88+R(7)*.40:1.34+R(7)*.69,len=h*scale;
  flights.push({slot:j%slots.length,wave,extra,lead,large,launch,land,sx,sy,ex,ey,len,h,width:len*(lead?.48:.42+.09*R(8)),variant:(j+wave*3)%4,tilt:Math.atan2(ey-sy,ex-sx)-Math.PI/2});
 }
 return {flights,skyY:ySky,maxH,slots,middle};
}
function authoredNightMeteorCell(k,key,fr,x,y,w,h,a,rot=0,tip=false){
 if(!(a>.003&&w>0&&h>0))return;
 const name='vfx-bd-night-'+key,c=k.def.clips[name],im=k.nightImages[name];if(!c||!im)return;
 fr=Math.max(0,Math.min(c.frames-1,Math.floor(fr)));
 const cols=c.pages[0].cols||c.cols||1,sx=fr%cols*c.cellW,sy=Math.floor(fr/cols)*c.cellH;
 const g=k.ctx;
 g.save();g.translate(x,y);if(rot)g.rotate(rot);
 g.globalCompositeOperation='source-over';g.globalAlpha=Math.min(1,a);
 g.drawImage(im,sx,sy,c.cellW,c.cellH,-w/2,-h*(tip?.91:.5),w,h);
 g.restore();
}
function authoredNightMeteorCycle(k,key,phase,x,y,w,h,a){
 if(a<=.003)return;
 const n=k.def.clips['vfx-bd-night-'+key].frames,p=((phase%n)+n)%n,f=Math.floor(p),u=p-f;
 authoredNightMeteorCell(k,key,f,x,y,w,h,a*(1-u));authoredNightMeteorCell(k,key,(f+1)%n,x,y,w,h,a*u);
}
function authoredNightMeteorLatest(k){let i=-1;for(let j=0;j<k.hits.length;j++)if(k.age>=k.hits[j])i=j;return i;}
function authoredNightMeteorUnder(k){
 const {age,lv,body:H,plan,crop,fx}=k;if(!plan||!plan.slots.length)return;
 const last=k.hits.at(-1),first=k.hits[0],latest=authoredNightMeteorLatest(k),on=nightMeteorSm((age-k.from)/650);
 const pressure=latest<0?0:Math.exp(-(age-k.hits[latest])/103),calm=age>k.hits[4]+80&&age<last?nightMeteorSm((age-k.hits[4]-80)/120):0;
 authoredBackdropGrade(k,[.12,.20,.46],lv*(.95+.05*calm));
 // A sculpted, cratered moon dominates the canopy. Source aspect ratio
 // preserved, so portrait cropping cannot deform it into an ellipse.
 const gateX=Math.max(crop.left+crop.width*.39,Math.min(crop.right-crop.width*.39,.55*fx+.45*k.ax));
 const wide=crop.width/crop.height>1.35,span=Math.min(crop.width*(wide?.86:1.66),H*7.0);
 const gateY=Math.max(crop.top+span*.21,plan.skyY+H*.34),moonFade=1-nightMeteorSm((age-last+260)/360),pulse=(.86+.14*on)+.05*pressure-.045*calm;
 authoredNightMeteorCell(k,'cloud',1,gateX-H*.05,gateY+H*.15,span*1.04,span*.31,lv*.83*on);
 authoredNightMeteorCycle(k,'sky',k.reduced?2:age*.0017,gateX,gateY,span*pulse,span*pulse*272/600,lv*on*moonFade);
 // Moon fractures into the same material as the meteors; fragments separate
 // while the main body dissolves into the last advancing meteor.
 if(!k.reduced&&age>last-260&&age<last+180){
  const d=nightMeteorSm((age-last+260)/440);
  for(let j=0;j<9;j++){const R=v=>authoredBackdropRand(589+j,v),a=R(1)*Math.PI*2,r=span*(.085+.16*d);
   authoredNightMeteorCell(k,'shards',j%6,gateX+Math.cos(a)*r,gateY+Math.sin(a)*r*.66+d*H*.28,H*(.18+.23*R(2)),H*(.18+.23*R(2)),lv*(1-d)*.9,R(3)*6+d*1.2);}
 }
 const gather=nightMeteorSm((age-(k.release-800))/500)*(1-nightMeteorSm((age-k.release)/220));
 if(gather>.01){
  authoredNightMeteorCycle(k,'pool',k.reduced?0:age*.008,k.ax,k.ay+.03*H,H*(1.3+.22*gather),H*.56,lv*gather*.98);
  authoredNightMeteorCell(k,'cloud',0,k.ax,k.ay-H*.35,H*1.68,H*.94,lv*gather*.56);
 }
 const footOn=nightMeteorSm((age-first+350)/290),end=nightMeteorSm((age-last-140)/460);
 for(const [j,s] of plan.slots.entries()){
  const h=s.h||H,scale=s.real?1:.74,glow=footOn*(1-end)*lv,pulse=.92+.23*pressure-.14*calm;
  authoredNightMeteorCycle(k,'pool',k.reduced?3:age*.003+j*.61,s.x,s.y+h*.02,h*1.64*scale*pulse,h*.67*scale*pulse,glow*(s.real?.96:.48));
  if(latest>=0&&age-k.hits[latest]<330){const d=(age-k.hits[latest])/330,r=nightMeteorSm(d);
   authoredNightMeteorCell(k,'pool',(j+latest)%8,s.x,s.y+h*.035,h*(1.15+1.15*r)*scale,h*(.50+.49*r)*scale,lv*(1-r)*.66);}
 }
 if(!k.reduced)for(const f of plan.flights){
  if(age<f.launch||age>=f.land)continue;
  const p=(age-f.launch)/Math.max(1,f.land-f.launch),q=.64*p+.36*p*p,x=f.sx+(f.ex-f.sx)*q,y=f.sy+(f.ey-f.sy)*q;
  const near=nightMeteorSm((p-(f.lead?.57:.78))/(f.lead?.43:.22)),alpha=lv*nightMeteorSm(p*8)*(f.extra?.58:f.lead?1:.89);
  authoredNightMeteorCell(k,'meteor',f.variant,x,y,f.width,f.len,alpha*(1-near),f.tilt,true);
 }
 const t=age-last;
 if(t>=0&&t<565){
  const p=nightMeteorSm(t/565),a=lv*(1-p)*.93,focus=plan.slots[plan.middle],ys=[...new Set(plan.slots.map(q=>q.y))].sort((a,b)=>a-b);
  for(const [i,y] of ys.entries()){const r=p*(1+.12*i);
   authoredNightMeteorCell(k,'pool',(i*2+6)%8,focus.x,y+H*.04,H*(2.35+3.0*r),H*(.68+.38*r),a);
   authoredNightMeteorCell(k,'cloud',i%3,focus.x+(k.fx>=k.ax?1:-1)*H*.42*r,y+H*.10,H*(2.9+2.10*r),H*.58,a*.74);}
 }
 const fog=(1-nightMeteorSm((age-last-100)/500))*lv*footOn;
 for(let j=0;j<3;j++){const s=plan.slots[(j*2)%plan.slots.length],h=s.h||H;
  authoredNightMeteorCell(k,'cloud',j,s.x+h*.36*Math.sin((k.reduced?0:age)*.0018+j),s.y+.07*h,h*2.0,h*.48,fog*(.44+.17*pressure));}
}
function authoredNightMeteorOver(k){
 const {age,lv,body:H,plan}=k;if(!plan||!plan.slots.length)return;
 const last=k.hits.at(-1);
 for(const f of plan.flights){
  if(age<f.launch||age>f.land+(f.large?560:460))continue;
  const d=age-f.land,p=d<0?(age-f.launch)/Math.max(1,f.land-f.launch):1;
  const q=.64*p+.36*p*p,x=f.sx+(f.ex-f.sx)*q,y=f.sy+(f.ey-f.sy)*q;
  const alpha=lv*nightMeteorSm(p*8)*(f.extra?.58:f.lead?1:.89),near=nightMeteorSm((p-(f.lead?.57:.78))/(f.lead?.43:.22));
  if(d<0&&!k.reduced){
   // Tip, not the middle of the image, is positioned on the trajectory. A tapered
   // transparent tail points opposite velocity, and the last frames accelerate down.
   authoredNightMeteorCell(k,'meteor',f.variant,x,y,f.width,f.len,alpha*near,f.tilt,true);
  }else if(d>=0){
   const t=Math.max(0,d),lifetime=f.large?520:f.lead?410:290,z=Math.min(1,t/lifetime),size=f.h*(f.large?4.0:f.lead?2.35:f.extra?.8:1.42)*(1+.61*nightMeteorSm(z));
   const embed=f.large?112:f.lead?88:50;
   if(t<embed&&!k.reduced)authoredNightMeteorCell(k,'meteor',f.variant,f.ex,f.ey,f.width,f.len,lv*(1-nightMeteorSm(t/embed))*.94,f.tilt,true);
   // Bloom rises from the planted point, coloured cyan; fades after the hit
   // rather than covering the target's face throughout the cast.
   if(t<lifetime)authoredNightMeteorCell(k,'blast',Math.min(7,Math.floor(z*8)),f.ex,f.ey-size*.20,size,size*.78,lv*(1-z*z)*(f.extra?.30:f.large?1:f.lead?.92:.67));
   if(f.lead&&t>35&&t<lifetime)authoredNightMeteorCell(k,'cloud',f.variant%3,f.ex+f.h*.24*z*Math.sin(f.tilt),f.ey+.08*f.h,size*1.03,size*.25,lv*(1-z)*.89);
   if(!k.reduced&&!f.extra&&t<430){
    const n=f.large?16:f.lead?7:4;
    for(let j=0;j<n;j++){
     const R=v=>authoredBackdropRand(f.wave*97+f.slot*15+j,v),u=t/(300+R(3)*100+(f.large?80:0));if(u>=1)continue;
     const theta=R(1)*Math.PI*2,span=f.h*(.32+.79*R(2))*(f.large?2.05:f.lead?1.22:1),r=(1-(1-u)**2)*span;
     const xx=f.ex+Math.cos(theta)*r+Math.sin(f.tilt)*r*.35,yy=f.ey+Math.sin(theta)*r*.27-f.h*(.14+.39*R(4))*(f.large?1.5:1)*4*u*(1-u);
     const s=f.h*(.07+.13*R(5))*(f.large?1.72:f.lead?1.18:1);
     authoredNightMeteorCell(k,'shards',(j+f.variant)%6,xx,yy,s,s,lv*(1-u)**.68,R(6)*6+u*5);
    }
   }
  }
 }
 // Near light is restricted to ankle level and evaporates after the final big hit.
 const d=age-last,linger=nightMeteorSm((d+40)/130)*(1-nightMeteorSm((d-150)/440));
 if(linger>.01)authoredNightMeteorCell(k,'cloud',2,k.fx,k.fy+.58*H,H*4.0,H*.50,lv*linger*.56);
}

// themes with a second pass over the units (drawn from drawAuthoredSpectacles)
AUTHORED_BACKDROPS['night-meteor']=authoredNightMeteorUnder;
const AUTHORED_BACKDROP_OVER={'ink-void':k=>authoredInkFling(k,true),'night-meteor':authoredNightMeteorOver};
function drawAuthoredBackdrop(ctx,info,bd,age,over){
 const lv=authoredCinematicLevel(bd,age),theme=(over?AUTHORED_BACKDROP_OVER:AUTHORED_BACKDROPS)[bd&&bd.theme];if(lv<=0||!theme||!info.def)return;
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 const W=WORLD.width,H=WORLD.height,reduced=typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 const foes=(info.targets||[]).map(id=>typeof getUnit==='function'?getUnit(id):null).filter(Boolean);
 const fx=foes.length?foes.reduce((n,u)=>n+u.x,0)/foes.length:W*.72,fy=foes.length?foes.reduce((n,u)=>n+u.y,0)/foes.length:H*.6;
 const h0=info.spec&&info.spec.hits&&info.spec.hits[0],hit=Number(h0&&h0.at!=null?h0.at:h0)||Number(bd.full)||0;
 const k={ctx,def:info.def,W,H,foes:foes.map(u=>({x:u.x,y:u.y})),ax:info.actor?info.actor.x:W*.28,ay:info.actor?info.actor.y:H*.6,t:reduced?0:age,age:reduced?Math.max(age,hit+400):age,lv,hit,hits:((info.spec&&info.spec.hits)||[]).map(h=>Number(h&&h.at!=null?h.at:h)||0),from:Number(bd.from)||0,full:Number(bd.full)||0,fx,fy,
  a:Math.min(1,bd.alpha==null?.9:Number(bd.alpha)),g:Math.min(1,bd.ground==null?1:Number(bd.ground))};
 if(bd.theme==='night-meteor'){
  // Build only this hero's cast-local visual layout. Physical battle positions,
  // home anchors, and HP belong to the original engine and are read, never moved.
  if(info.nightMeteorMode==='fallback')return;
  const nightImages={};for(const key of AUTHORED_NIGHT_METEOR_ART)nightImages[key]=authoredBackdropImg(info.def,key);
  info.nightMeteorActive=AUTHORED_NIGHT_METEOR_ART.every(key=>!!nightImages[key]);
  if(!info.nightMeteorActive){
   // Once release is reached, this cast must stay on either the full scene
   // or the original visuals; never allow a late-loaded page to replace the
   // original rain halfway through a native hit wave.
   if(info.nightMeteorMode==='scene'||age>=(Number(info.spec.release)||0))info.nightMeteorMode='fallback';
   return;
  }
  info.nightMeteorMode='scene';
  const z=typeof battleViewportSize==='function'?battleViewportSize():{width:W,height:H};
  const crop=typeof battleWorldCropForViewport==='function'?battleWorldCropForViewport(z.width,z.height):{left:0,right:W,top:0,bottom:H,width:W,height:H};
  const F=typeof battleFormationForViewport==='function'?battleFormationForViewport(z.width,z.height):null;
  const positions=F?.[info.actor?.team==='player'?'enemy':'player']||F?.[info.actor?.team===TEAM_PLAYER?TEAM_ENEMY:TEAM_PLAYER];
  const body=Math.max(42,...foes.map(u=>typeof authoredBodyHeight==='function'?authoredBodyHeight(u):90));
  const homes=info.nightMeteorHomes||=(Array.isArray(positions)&&positions.length===6?positions:foes.map(u=>({x:u.homeAnchor?.x??u.x,y:u.homeAnchor?.y??u.y}))).map((p,n)=>{
   const u=foes.find(t=>Number(t.slot)===n)||(!positions?foes[n]:null);return {x:p.x,y:p.y,h:u&&typeof authoredBodyHeight==='function'?authoredBodyHeight(u):body,real:!!u};
  });
  if(!homes.length)return;
  Object.assign(k,{nightImages,crop,body,slots:homes,reduced,age,t:reduced?0:age,release:Number(info.spec.release)||0});
  if(!info.nightMeteorPlan)info.nightMeteorPlan=authoredNightMeteorPlan(k);
  k.plan=info.nightMeteorPlan;
 }
 ctx.save();try{theme(k);}finally{ctx.restore();}
}
// ---- ultimate spectacle (opt-in: hero.json battle.actions.ultimate.cinematic.spectacle) --------------------------
// Owner 15/12/2026 (second reference video, then "làm 2,3,4"; after the before/after videos the owner kept only
// Bạch Hổ Sát Thần's spirit tigers and dropped the crescent blade, the fire qilin and the mirror gate).
// Like the backdrops, every pixel is painted offline (scripts/hero/build-ult-spectacles.py) into the hero's VFX
// pack as vfx-sp-main / vfx-sp-spark / vfx-sp-ground; here the baked cells are only moved, scaled and faded.
//  kind  herd      spectral beasts (vfx-sp-main flipbook) charge through every enemy row, staggered around the hit
//  count (herd) how many beasts, default 5; lead (herd) ms the first beast sets off before the hit, default 420
//  alpha overall opacity, default 1; art: the three clip keys
// Two passes: the ground light runs under the units (drawAuthoredCinematic), the set piece over them
// (drawAuthoredHeroVfx), so the hero's own animation and the per-target VFX stay visible. Purely visual: hits,
// release, damage and sfx are untouched. Everything is placed and clamped so nothing leaves the frame: paths end
// short of the edge and sparks fade out before it. No ctx.filter, no shadowBlur, no per-pixel work. Reduced motion
// and skipping draw nothing; nothing is drawn until the art is decoded.
const AUTHORED_SPECTACLE_ART=['vfx-sp-main','vfx-sp-spark','vfx-sp-ground'];
function authoredSpectacleKit(ctx,info,sp,age){
 if(!sp||!info.def||!info.spec)return null;
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return null;
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return null;
 for(const key of AUTHORED_SPECTACLE_ART)if(!authoredBackdropImg(info.def,key))return null;
 const h0=info.spec.hits&&info.spec.hits[0],hit=Number(h0&&h0.at!=null?h0.at:h0)||0;
 if(age<hit-(Number(sp.lead)>420?Number(sp.lead):420)-500||age>hit+1400)return null;
 const W=WORLD.width,H=WORLD.height,foes=(info.targets||[]).map(id=>typeof getUnit==='function'?getUnit(id):null).filter(Boolean);
 const fx=foes.length?foes.reduce((n,u)=>n+u.x,0)/foes.length:W*.72,fy=foes.length?foes.reduce((n,u)=>n+u.y,0)/foes.length:H*.6;
 const body=foes.length&&typeof authoredBodyHeight==='function'?authoredBodyHeight(foes[0]):230;
 const ys=foes.length?foes.map(u=>u.y):[fy],xs=foes.length?foes.map(u=>u.x):[fx];
 const lanes=[];for(const y of [...ys].sort((a,b)=>a-b))if(!lanes.length||y-lanes[lanes.length-1]>40)lanes.push(y);
 if(lanes.length<2){lanes.length=0;for(const o of [-150,0,150])lanes.push(Math.min(H-40,Math.max(body+40,fy+o)));}
 return {ctx,def:info.def,sp,age,hit,W,H,fx,fy,body,lanes,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys),
  a:Math.min(1,sp.alpha==null?1:Number(sp.alpha))};
}
// 1 well inside the frame, 0 once a sprite of half-size r would touch the edge
function authoredSpectacleEdge(k,x,y,r){return authoredBackdropSm((Math.min(x,k.W-x,y,k.H-y)-r-8)/60);}
// a cell of vfx-sp-spark, faded out near the frame edge
function authoredSpectacleSpark(k,i,x,y,s,rot,alpha){
 const e=authoredSpectacleEdge(k,x,y,s*.75);if(e<=0)return;authoredBackdropSprite(k,'vfx-sp-spark',i%4,x,y,s,s,rot,alpha*e,'lighter');
}
function authoredSpectacleHerd(k,under){
 const c=k.def.clips['vfx-sp-main'],n=Math.max(1,Math.min(8,Number(k.sp.count)||5)),D=560,lo=k.lanes[0],hi=k.lanes[k.lanes.length-1];
 const order=[];for(let i=0;i<n;i++)order.push(i);
 order.sort((a,b)=>k.lanes[a%k.lanes.length]-k.lanes[b%k.lanes.length]);   // back rows first
 for(const i of order){
  const tb=k.hit-(k.sp.lead==null?420:Number(k.sp.lead))+i*85,t=k.age-tb;if(t<0||t>D)continue;
  const lane=k.lanes[i%k.lanes.length]+(authoredBackdropRand(i,5.3)-.5)*36,depth=hi>lo?(lane-lo)/(hi-lo):.5;
  const dh=k.body*(1.3+.3*depth),dw=dh*c.cellW/c.cellH,foot=(Number(c.foot)||c.cellH*.78)/c.cellH;
  const x0=12,x1=Math.min(k.W-12-dw,k.maxX+260-dw),u=t/D,e=1-(1-u)*(1-u)*.5-(1-u)*.5,x=x0+(x1-x0)*e,y=Math.min(k.H-12-dh,lane-dh*foot);
  const al=Math.min(1,u/.12)*(u>.7?Math.max(0,1-(u-.7)/.3):1)*k.a;if(al<=0)continue;
  if(under){
   authoredBackdropCell(k,'vfx-sp-ground',0,x+dw*.25,lane-dh*.16,dw*.7,dh*.32,.5*al,'lighter');
   const tl=Math.max(12,x0+dw*.4),tr=Math.min(k.W-12,x+dw*.8);
   if(tr>tl+20)authoredBackdropCell(k,'vfx-sp-ground',1,tl,lane-dh*.09,tr-tl,dh*.18,.6*al,'lighter');
   continue;
  }
  authoredBackdropCell(k,'vfx-sp-main',Math.floor(t/70)%Math.max(1,c.frames),x,y,dw,dh,al,'lighter');
  for(let j=0;j<5;j++){
   const r1=authoredBackdropRand(i*7+j,2.9),r2=authoredBackdropRand(i*7+j,8.1),sx=x+dw*(.35+r1*.3)-u*r2*60,sy=y+dh*(.3+r2*.45)-u*40*r1;
   authoredSpectacleSpark(k,j+i,sx,sy,18+r2*22,0,al*.8);
  }
 }
}
const AUTHORED_SPECTACLES={herd:authoredSpectacleHerd};
// Canonical Cân Hồn Phán Quan's skull balance, not a new skill. The large exact owner atlas is composed behind
// the selected unit, and the soul, tilted judgment, rupture and dust run on the existing source-action clock.
// No damage, status, position, hit schedule or SFX is written from here. Reduced motion/skip/missing art fall
// back to the original stage; only this hero's named scene uses the opt-in.
const AUTHORED_JUDGEMENT_ART=['vfx-judgement-veil','vfx-judgement-floor','vfx-judgement-soul','vfx-judgement-shard','vfx-judgement-balance'];
function authoredJudgementReady(info){
 if(info?.def?.slug!=='can-hon-phan-quan'||info.spec?.cinematic?.spectacle?.kind!=='judgement')return false;
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return false;
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return false;
 // Touch pages every draw, even the inactive layers, to preserve shared iOS cache residency.
 const keys=[...AUTHORED_JUDGEMENT_ART,'vfx-ultimate'];
 // Missing metadata, including a legacy stage without a paged clip, is a non-ready scene.
 if(!keys.every(key=>!!info.def.clips?.[key]?.pages?.[0]))return false;
 return keys.map(key=>!!authoredBackdropImg(info.def,key)).every(Boolean);
}
function authoredJudgementLayout(info){
 const targetId=info.targets?.[0],unit=targetId==null?null:getUnit(targetId),seed=info.stagePlan?.hits?.[0];
 if(!unit&&!seed)return null;
 const x=seed?.x??unit.x,y=seed?.y??unit.y,h=Math.max(30,seed?.h??authoredBodyHeight(unit));
 let crop={left:0,right:WORLD.width,top:0,bottom:WORLD.height,width:WORLD.width,height:WORLD.height};
 if(typeof battleWorldCropForViewport==='function'&&typeof battleViewportSize==='function'){const z=battleViewportSize();crop=battleWorldCropForViewport(z.width,z.height)||crop;}
 const vw=crop.right-crop.left,vh=crop.bottom-crop.top,face=info.actor.team===TEAM_ENEMY?-1:1;
 const c=info.def.clips['vfx-judgement-balance'],aspect=c.cellW/c.cellH,w=Math.max(24,Math.min(vw*.87,h*5.8,vh*.52*aspect)),H=w/aspect;
 const orig=info.def.clips['vfx-ultimate'],originalAspect=orig.cellW/orig.cellH;
 const inset=Math.min(8,vw*.01),cx=Math.max(crop.left+w*.56+inset,Math.min(crop.right-w*.56-inset,x-face*w*.22));
 const cy=Math.max(crop.top+H*.60,Math.min(crop.bottom-H*.60,y-h*1.74-H*.13));
 return {target:unit,x,y,h,crop,face,w,H,cx,cy,originalAspect,panX:cx+face*w*.29,panY:cy+H*.20};
}
function drawAuthoredJudgement(ctx,info,age,under){
 if(info.judgementActive===false||!authoredJudgementReady(info))return;
 const P=authoredJudgementLayout(info);if(!P)return;
 const hit=Number(info.spec.hits[0]),d=age-hit;
 if(d<-1230||d>Math.min(1192,info.spec.vfxEnd-hit))return;
 // Probe exposes actual drawn passes, not merely the requested scene metadata.
 if(under)info.judgementRear=(info.judgementRear||0)+1;else info.judgementFront=(info.judgementFront||0)+1;
 const A=authoredBackdropSm,cap=v=>Math.max(0,Math.min(1,v)),env=(at,up,out,end)=>A((d-at)/up)*(1-A((d-out)/(end-out)));
 const opacity=env(-1230,360,680,1192),pre=env(-1100,220,-100,70),slam=env(-110,110,115,520);
 const {x,y,h,crop,face,w,H,cx,cy,panX,panY,target,originalAspect}=P;
 const k={ctx,def:info.def,W:WORLD.width,H:WORLD.height},asset=(key,i,X,Y,W,HH,rot,al)=>authoredBackdropSprite(k,key,i,X,Y,W,HH,rot,cap(al),'source-over');
 // Interpolate adjacent baked cloud cells; preserve the rear/foreground phases without a sudden 4-frame jump.
 const cycle=(key,phase,X,Y,W,HH,rot,a)=>{
  const n=info.def.clips[key].frames,t=((phase%n)+n)%n,i=Math.floor(t),z=t-i;
  asset(key,i,X,Y,W,HH,rot,a*(1-z));
  if(z>.005)asset(key,(i+1)%n,X,Y,W,HH,rot,a*z);
 };
 const cropW=crop.right-crop.left;
 if(!under){
  // Final native rupture replaces the squeezed balance only for a short hit window, the actual struck body still
  // has its original hit-reaction. After the first 330ms leave ash/shards and pressure instead of a second hit.
  if(d>=0&&d<390){
   const f=Math.min(23,19+Math.floor(d/47)),b=1.0+.30*A(d/95),a=(1-A((d-190)/200))*.98;
   const bw=Math.min((crop.right-crop.left)*.97,w*b),bh=bw/originalAspect,xx=Math.max(crop.left+bw*.50,Math.min(crop.right-bw*.50,x));
   ctx.save();ctx.translate(xx,y-h*.48);ctx.scale(face,1);
   authoredBackdropCell(k,'vfx-ultimate',f,-bw*.5,-bh*.5,bw,bh,a,'source-over');ctx.restore();
  }
  if(d>=-630&&d<100){
   const u=cap((d+630)/630),v=env(-630,120,0,100),X=x+(panX-x)*u*.42,Y=y-h*.48+(panY-y+h*.48)*u*.66;
   const len=Math.hypot(panX-x,panY-(y-h*.48));
   cycle('vfx-judgement-soul',age/46+2,X+(panX-X)*.2,Y+(panY-Y)*.24,h*.64,Math.max(h*.8,len*(.66+.38*u)),Math.atan2(panY-Y,panX-X)+Math.PI/2,v*.93);
   // The target's soul is pulled along an accelerating curved path. The original opponent stays planted.
   for(let j=0;j<4;j++){const t=cap((d+630-j*64)/630),q=t*t,px=x+(panX-x)*q+face*h*.37*Math.sin(Math.PI*q),py=y-h*.54+(panY-y+h*.54)*q;const o=env(-630+j*64,100,5,100)*(1-.15*j);cycle('vfx-judgement-soul',age/60+j,px,py,h*(.25+.10*(1-q)),h*(.62+.16*(1-q)),face*(q-.5)*.68,o*.62);}
  }
  // Small, asymmetrical spectral fragments fly off the one native contact in the plane of the scale.
  if(d>=0&&d<1000){
   for(let i=0;i<18;i++){
    const R=n=>authoredBackdropRand(i+42,n),lag=R(1)*100,q=cap((d-lag)/820);if(d<lag||q>=1)continue;
    const ang=R(2)*Math.PI*2,dist=h*(.20+1.25*R(3))*A(q),sx=x+Math.cos(ang)*dist,sy=y-h*.52+Math.sin(ang)*dist*.45-h*.65*Math.sin(Math.PI*q)*R(4),sz=h*(.06+.10*R(5));
    if(sx<crop.left+sz||sx>crop.right-sz||sy<crop.top+sz||sy>crop.bottom-sz)continue;
    asset('vfx-judgement-shard',i%6,sx,sy,sz,sz,R(2)*3+d*.004*(i%2?-1:1),(1-A((q-.38)/.62))*.78);
   }
   const q=A(d/700),a=env(0,50,310,760);
   cycle('vfx-judgement-soul',d/42,x,y-h*.12,h*(1.16+.72*q),h*(.56+.90*q),0,a*.76);
   // Matter, not a light beam: two oblique smoke fronts are thrown away from the single contact.
   for(const s of [-1,1])cycle('vfx-judgement-veil',d/92+s,x+s*h*(.18+q*.72),y-h*.16-h*q*.34,h*(1.25+q*1.3),h*(.94+q*.45),s*(.16+q*.52),a*.56);
  }
  return;
 }
 // World grade and the heavy rear atmosphere. The original native caster/foe sprite draw is between these passes.
 authoredBackdropGrade(k,[.29,.11,.37],opacity*.72);
 const W=Math.max(w*.82,Math.min(cropW*.98,w*1.34,2*Math.min(cx-crop.left,crop.right-cx)-4)),V=Math.min((crop.bottom-crop.top)*.76,H*1.62);
 cycle('vfx-judgement-veil',age/100,cx,cy+h*.14,W,V,-face*.07,opacity*.98);
 cycle('vfx-judgement-veil',age/140+3,cx,cy+h*.48,W*.98,V*.72,face*.14,opacity*.68);
 const floorW=Math.max(24,Math.min(cropW*.88,h*(3.15+1.50*slam))),floorH=floorW*.39;
 const fx=Math.max(crop.left+floorW*.48,Math.min(crop.right-floorW*.48,x));
 cycle('vfx-judgement-floor',age/85,fx,y+floorH*.12,floorW,floorH,0,opacity*.94);
 // Read the source skull balance in deliberate poses before the source hit. The target is never cloned into extra
 // gameplay units; the ghost is an authored alpha silhouette of the real victim, shrinking into the balance's pan.
 if(d<0&&d>=-1230){
  // Portal/chains precede the fully materialized original skull balance. Crop before scale-up so the
  // owner's bronze sculpture is recognizable on narrow phones, not hidden inside an empty alpha rectangle.
  const op=A((d+1230)/160);
  if(d<-1040){
   const f=Math.floor(cap((d+1230)/190)*5),bw=w*(.64+.23*op),bh=bw/originalAspect;
   asset('vfx-ultimate',f,cx,y-h*.35,bw,bh,0,op*.82);
  }else{
   const p=cap((d+1040)/1040),f=Math.min(12,Math.floor(p*13));
   const charge=.57+.43*A((d+1040)/360),tight=1-.10*A((d+130)/130),r=charge*tight;
   // Both genuine source plates and engraved crossbeam tip with gravity already baked by the artist;
   // the whole material object weighs into its chain path before snapping at the native hit.
   const lean=.035*Math.sin(d*.010)*A((d+750)/240)-.10*A((d+620)/490)+.07*A((d+85)/85);
   ctx.save();ctx.translate(cx,cy+h*.40*(1-A((d+1040)/400)));ctx.scale(face,1);ctx.rotate(lean);
   authoredBackdropCell(k,'vfx-judgement-balance',f,-w*r*.5,-H*r*.5,w*r,H*r,Math.max(.004,A((d+1040)/140)*(1-A((d+35)/35)*.08)),'source-over');ctx.restore();
   info.judgementBalance=(info.judgementBalance||0)+1;
  }
 }
 if(d>=-630&&d<=60&&target&&typeof authoredDef==='function'&&typeof authoredGhostSprite==='function'){
  const vd=authoredDef(target),c=vd?.clips?.idle;
  if(c){
   const g=authoredGhostSprite(vd,'idle',0,'#9660ce'),q=Math.pow(cap((d+630)/630),1.7),a=env(-630,120,-40,60)*.94;
   if(g&&a>.005){
    const cx2=x+(panX-x)*q+face*h*.25*Math.sin(Math.PI*q),cy2=y+(panY-y)*q-h*.19*Math.sin(Math.PI*q),ss=h/Math.max(1,Number(c.body)||c.cellH*.8)*(1-.56*q),m=target.team===TEAM_ENEMY?-1:1;
    ctx.save();ctx.translate(cx2,cy2-h*.1);ctx.rotate(face*.14*q);ctx.scale(m*ss,ss);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=a;
    ctx.drawImage(g.canvas,0,0,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);ctx.restore();
   }
  }
 }
 // A staccato dark pressure beat, no light flash. Residual on the floor survives the rupture.
 if(slam>.005)cycle('vfx-judgement-floor',age/51,fx,y+floorH*.03,floorW*(1+.30*slam),floorH*(1+.30*slam),0,slam*.85);
}
// Hero-scoped painter source, assembled into the native authored runtime by its owner.
// Additive presentation only. Legacy funeral scene, stage and flourishes remain active; every new impulse uses native stage hits.
const AUTHORED_THEATRE_ART=['vfx-theatre-beam','vfx-theatre-mask','vfx-theatre-puppet','vfx-theatre-broken','vfx-theatre-silk','vfx-theatre-curtain','vfx-theatre-floor','vfx-theatre-rupture','vfx-theatre-shards'];
function authoredTheatreReady(info){
 if(info?.def?.slug!=='chi-dien-hon-su'||info.kind!=='ultimate'||info.spec?.cinematic?.spectacle?.kind!=='soul-theatre')return false;
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return false;
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return false;
 if(!AUTHORED_THEATRE_ART.every(k=>info.spec.cinematic.spectacle.art?.includes(k)&&info.def.clips?.[k]?.pages?.length===1))return false;
 // Touch every page on the common atlas cache; a metadata-only scene never displaces the old painter.
 return [...AUTHORED_THEATRE_ART,'vfx-ultimate'].map(k=>!!authoredBackdropImg(info.def,k)).every(Boolean);
}
function authoredTheatrePaint(info){return info?.theatreActive===true&&authoredTheatreReady(info);}
function drawAuthoredTheatre(ctx,info,age,under){
 if(!authoredTheatrePaint(info)||!Number.isFinite(age)||age<350||age>=info.spec.recovery)return;
 const P=info.stagePlan?.hits?.filter(H=>Number.isFinite(H.x+H.y+H.at));if(!P?.length)return;
 const actor=info.actor,def=info.def,plan=info.stagePlan,h=Math.max(37,Math.min(250,plan.h)),face=authoredFacing(actor),first=P[0].at,last=P[P.length-1].at,release=info.spec.release,end=info.spec.recovery;
 if(!Number.isFinite(h+first+last+release+end))return;
 let crop={left:0,right:WORLD.width,top:0,bottom:WORLD.height};if(typeof battleWorldCropForViewport==='function'&&typeof battleViewportSize==='function'){const v=battleViewportSize(),p=battleWorldCropForViewport(v.width,v.height);if(p&&Number.isFinite(p.left+p.right+p.top+p.bottom)&&p.right>p.left&&p.bottom>p.top)crop=p;}
 const vw=crop.right-crop.left,vh=crop.bottom-crop.top,cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,p)=>a+(b-a)*p,sm=(a,b,t=age)=>authoredBackdropSm(cap((t-a)/Math.max(.001,b-a))),env=(a,b,c,d,t=age)=>sm(a,b,t)*(1-sm(c,d,t)),rng=(i,k)=>authoredBackdropRand(i,k);
 const O=plan.origin,ymin=Math.min(...P.map(H=>H.y)),ymax=Math.max(...P.map(H=>H.y)),xmin=Math.min(...P.map(H=>H.x)),xmax=Math.max(...P.map(H=>H.x));
 // Above the top row, fit the material to the visible mobile crop with a gutter.
 const bw=Math.min(vw*.70,h*4.9),bh=Math.min(vh*.36,bw*.66),destX=cap(O.x-face*h*.18,crop.left+bw*.56+4,crop.right-bw*.56-4),by=cap(ymin-h*1.66,crop.top+bh*.60+4,crop.bottom-bh*.58-4);
 const maxMH=Math.min(vh*.31,vw*.48*370/400),dh=Math.min(Math.max(h*.85,(ymin-crop.top)*.66),h*2.65,maxMH),dw=dh*400/370,
  dx=cap(destX,crop.left+dw*.60+4,crop.right-dw*.60-4),dy=cap(ymin-h*.68-dh*.47,crop.top+dh*.58+4,crop.bottom-dh*.57-4);
 const flight=sm(release-670,release+30),vacuum=env(release+30,first-75,first+6,first+140),
  ghostH=mix(h*.56,dh*.84,flight)*(1-.105*vacuum),ghostW=ghostH*400/370,
  mx=cap(mix(actor.x+face*.08*h,dx,flight),crop.left+ghostW*.58,crop.right-ghostW*.58),my=cap(mix(actor.y-authoredBodyHeight(actor)*.82,dy,flight)-Math.sin(flight*Math.PI)*h*.69,crop.top+ghostH*.58,crop.bottom-ghostH*.58);
 const beamA=env(release-800,release-200,last+18,Math.min(end-95,last+210)),maskA=env(release-790,release-440,last+180,end-60),
  baseA=env(355,release-110,last+620,end-36),boardDrop=(1-sm(release-690,release+20))*bh*.40;
 let jerk=0;for(const H of P){const t=age-H.at;if(t>=0&&t<270)jerk+=(H.i%2?1:-1)*Math.sin(t*.035)*Math.exp(-t/100);}
 const boardY=cap(by-boardDrop+jerk*h*.05,crop.top+bh*.55,crop.bottom-bh*.55);
 const fore=info.theatrePaints||(info.theatrePaints={});fore[under?'rear':'front']=(fore[under?'rear':'front']||0)+1;
 info.theatreVisual={age,flight,mask:{x:mx,y:my,w:ghostW,h:ghostH},beam:{x:destX,y:boardY,w:bw,h:bh},bounds:{...crop}};
 const k={ctx,def,W:WORLD.width,H:WORLD.height};
 const art=(key,frame,x,y,w,hh,rot,a,mirror=false)=>{
  key='vfx-theatre-'+key;const c=def.clips[key];if(a<=.004||w<.5||hh<.5||![x,y,w,hh,rot,a].every(Number.isFinite)||!c)return;
  const f=cap(Math.floor(frame),0,c.frames-1);ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);if(mirror)ctx.scale(-1,1);
  authoredBackdropCell(k,key,f,-w/2,-hh/2,w,hh,cap(a),'source-over');ctx.restore();fore[key]=(fore[key]||0)+1;
 };
 const cycle=(key,phase,x,y,w,hh,rot,a,mirror=false)=>{
  const n=def.clips['vfx-theatre-'+key].frames,f=((phase%n)+n)%n,i=Math.floor(f),z=f-i;
  art(key,i,x,y,w,hh,rot,a*(1-z),mirror);if(z>.015)art(key,(i+1)%n,x,y,w,hh,rot,a*z,mirror);
 };
 const anchor=H=>{const u=getUnit(H.id);if(!u)return null;const th=Math.max(28,H.h||h);const kn=typeof authoredFeelKnock==='function'?authoredFeelKnock(u,performance.now()):null;
  const ux=Number(u.x)+(kn?.dx||0),uy=Number(u.y)+(kn?.dy||0);if(!Number.isFinite(ux+uy))return null;
  return{x:ux,y:uy,h:th};
 };
 // Bezier physical silk strand joining a controller hook to each real target. Raster braid strips, not light lines.
 const rope=(H,T,front)=>{
  const i=P.indexOf(H),side=i%2?1:-1,dx=T.x+side*.18*T.h,dy=T.y-T.h*.54,
   attach=destX+(i/Math.max(1,P.length-1)-.5)*bw*.70,ay=boardY+bh*.22,
   t=age-H.at,reach=sm(H.at-425,H.at-22),tension=sm(H.at-110,H.at-8),
   a=env(H.at-425,H.at-185,H.at+100,H.at+430)*baseA;
  if(a<=.004||reach<=.004)return;
  const sag=h*(.72*(1-tension)+(t>=0?.20*Math.sin(t*.047)*Math.exp(-t/115):.025)),cx=attach+(dx-attach)*.28+side*sag,cy=ay+(dy-ay)*.25+sag*.37,
    ex=attach+(dx-attach)*.73-side*sag*.55,ey=ay+(dy-ay)*.73+sag*.17;
  const curve=p=>{const m=1-p;return{x:m*m*m*attach+3*m*m*p*cx+3*m*p*p*ex+p*p*p*dx,y:m*m*m*ay+3*m*m*p*cy+3*m*p*p*ey+p*p*p*dy};};
  const p0=front?Math.min(reach,.79):0,p1=front?Math.min(reach,.985):reach;if(p1-p0<.01)return;
  const n=front?2:5;for(let j=0;j<n;j++){const A=curve(mix(p0,p1,j/n)),B=curve(mix(p0,p1,(j+1)/n)),len=Math.hypot(B.x-A.x,B.y-A.y);if(len<.2)continue;
   const th=T.h*(front?.055:.105)*(1+.27*tension)*(t>=0&&t<110?1.18:1);
   art('silk',(i+j+Math.floor(age/70))%3,(A.x+B.x)*.5,(A.y+B.y)*.5,th,len*1.16,Math.atan2(B.y-A.y,B.x-A.x)-Math.PI/2,a*(front?.84:1),false);
  }
 };
 if(under){
  // 1. Change the world, without flat rings: dark marionette wings over the back of the native courtyard.
  // The original funeral scene already grades the courtyard, keep its color and light untouched.
  const cw=Math.min(vw*.63,h*5.8),ch=Math.min(vh*.64,h*4.8),wingY=cap(ymin-h*.12,crop.top+ch*.5,crop.bottom-ch*.5),lx=cap(destX-cw*.42,crop.left+cw*.5,crop.right-cw*.5),rx=cap(destX+cw*.40,crop.left+cw*.5,crop.right-cw*.5);
  cycle('curtain',age/138,lx,wingY,cw,ch,-.10,baseA*.48,face<0);cycle('curtain',age/162+2,rx,wingY+h*.42,cw*.96,ch*.92,.13,baseA*.44,face>0);
  // 2. Each native target occupies its own paper/ink pressure pool. Stagger contact, not combat.
  for(const H of P){const T=anchor(H);if(!T)continue;const a=env(H.at-670,H.at-220,H.at+700,Math.min(end-50,H.at+1330))*baseA;
   if(a>.005){const p=sm(H.at-40,H.at+95),w=T.h*(1.88+.48*p);art('floor',Math.min(3,Math.floor(p*4)),T.x,T.y+T.h*.10,w,w*.43,0,a*.93,face<0);}
  }
  // 3. Solid puppet controller descends; mask, with separate flight and weight, hangs underneath it.
  art('beam',0,destX,boardY,bw,bh,jerk*.035,beamA*baseA,face<0);
  for(const H of P){const T=anchor(H);if(T)rope(H,T,false);}
  // The effigies accelerate into the live target's depth plane and are checked by their cords at the hit.
  for(const H of [...P].sort((a,b)=>a.y-b.y)){const T=anchor(H);if(!T)continue;const q=cap((age-H.at+275)/275),dt=age-H.at,
   a=env(H.at-275,H.at-155,H.at+105,H.at+420)*baseA;
   if(a<=.005)continue;const drop=age<H.at?(1-(.30*q+.70*q*q*q))*T.h*1.7:Math.sin(Math.min(1,dt/190)*Math.PI)*T.h*.31,
    s=(H.i%2?1:-1),ww=T.h*(1.28+.58*sm(H.at-125,H.at+25)),hh=ww*310/360,
    px=cap(T.x+s*T.h*.20,crop.left+ww*.52,crop.right-ww*.52),py=cap(T.y-T.h*.50-drop,crop.top+hh*.50,crop.bottom-hh*.50);
   art('puppet',0,px,py,ww,hh,s*(.36*(1-q)-.09)+Math.sin(Math.max(0,dt)*.045)*.035,a*.92,s<0);

  }
  art('mask',0,mx,my,ghostW,ghostH,(face*(1-flight)*-.28)+jerk*.022,maskA,face<0);
  // 4. Final native contact breaks the material controller into a recoiling coil, not another artificial hit.
  const br=env(last-30,last+100,last+330,Math.min(end-70,last+755))*baseA,q=sm(last,last+360);
  if(br>.005){const w=Math.min(vw*.36,bw*.72),hh=w*270/240,x=cap(destX+face*h*.42*q,crop.left+w*.56,crop.right-w*.56),y=cap(boardY+h*.47*q,crop.top+hh*.55,crop.bottom-hh*.55);
   art('broken',0,x,y,w,hh,face*(.12+q*.32),br,face>0);}
  return;
 }
 // 5. At the actual authoritative native hit, taut front braid snaps and coarse paper/ink blows out beside the body.
 for(const H of P){const T=anchor(H);if(!T)continue;rope(H,T,true);const dt=age-H.at,hitA=env(H.at-38,H.at+28,H.at+170,H.at+460)*baseA;
  const n=typeof __HV_BATTLE_LOW_MEMORY!=='undefined'&&__HV_BATTLE_LOW_MEMORY?4:6;
  if(hitA>.005){const q=sm(H.at,H.at+265),s=H.i%2?1:-1,ww=T.h*(1.14+.90*q),hh=ww*.57,px=cap(T.x+s*T.h*.20,crop.left+ww*.52,crop.right-ww*.52),py=cap(T.y-T.h*.25,crop.top+hh*.52,crop.bottom-hh*.52);
   art('rupture',Math.min(7,Math.max(0,Math.floor(Math.max(0,dt)/55))),px,py,ww,hh,s*.16,hitA,face<0);
  }
  for(let j=0;j<n;j++){const t=(age-H.at-j*18)/(430+rng(j+H.i*10,8)*390);if(t<0||t>=1)continue;
   const s=j%2?1:-1,w=T.h*(.12+.12*rng(j+H.i*7,9)),speed=.53+.75*rng(j+H.i*8,10),
    x=T.x+s*T.h*speed*(.14+.86*(1-(1-t)**2)),y=T.y-T.h*.30-T.h*(.24+.66*rng(j+H.i*6,12))*4*t*(1-t)+T.h*.23*t;
   if(x-w*.5<crop.left||x+w*.5>crop.right||y-w*.5<crop.top||y+w*.5>crop.bottom)continue;
   art('shards',j%6,x,y,w,w*.86,s*(t*3+j*.30),env(0,.08,.65,1,t)*baseA,face<0);
  }
 }
 // Near fragments from the controller only at the last native snap: material leaves the screen through fading, not cropping.
 const dt=age-last;for(let j=0;j<11;j++){const t=(dt-j*11)/(680+rng(j,18)*300);if(t<0||t>=1)continue;const s=j%2?1:-1,w=h*(.16+.16*rng(j,19)),x=destX+s*bw*(.11+.45*rng(j,20))*sm(0,1,t),y=boardY+h*.42+h*(1.1+rng(j,21))*t*t-h*.55*4*t*(1-t);
  if(x-w*.6<crop.left||x+w*.6>crop.right||y-w*.6<crop.top||y+w*.6>crop.bottom)continue;
  art('shards',j%6,x,y,w,w*.86,s*t*4+j*.2,env(0,.06,.69,1,t)*baseA,face>0);
 }
}

function drawAuthoredSpectacle(ctx,info,sp,age,under){
 if(sp?.kind==='soul-theatre'){ctx.save();try{drawAuthoredTheatre(ctx,info,age,under);}finally{ctx.restore();}return;}
 if(sp?.kind==='judgement'){ctx.save();try{drawAuthoredJudgement(ctx,info,age,under);}finally{ctx.restore();}return;}
 const draw=AUTHORED_SPECTACLES[sp&&sp.kind];if(!draw)return;
 const k=authoredSpectacleKit(ctx,info,sp,age);if(!k)return;
 ctx.save();try{draw(k,under);}finally{ctx.restore();}
}
// the over-units pass, called at the end of drawAuthoredHeroVfx
function drawAuthoredSpectacles(ctx,time){
 if(typeof authoredActions==='undefined'||!authoredActions)return;
 for(const info of authoredActions){
  const cin=info.spec?.cinematic;if(!cin||!info.start||info.battleId!==state.battleId)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  if(cin.backdrop&&AUTHORED_BACKDROP_OVER[cin.backdrop.theme])drawAuthoredBackdrop(ctx,info,cin.backdrop,age,true);
  if(cin.spectacle)drawAuthoredSpectacle(ctx,info,cin.spectacle,age,false);
 }
}
// ---- full-screen ultimate overlay (opt-in: hero.json battle.actions.<kind>.cinematic.{cutin,storm,impact,slowmo,freeze}) ----
// Owner 12/12/2026 ("vfx toàn màn hình đẹp đẹp kiểu game đánh theo lượt", mẫu Lăng Tiêu): one reusable layer, every
// look comes from hero.json, so another hero only adds a cinematic block with its own colours.
//  cutin  {from,to,in,out,art?,label?,name?,color,glow,band:[c0,c1,c2],eye:[x,y]} - the screen goes dark, a tilted
//         colour band sweeps across, the hero's art slides in and the skill name lands beside it. Replaces the
//         vertical name banner for that action (the name is not written twice) and plays the 'ulti-name' cue.
//         Set `name` to the skill's name: the battle descriptor does not carry hero.json's kit.
//         Owner 13/12/2026 (iPhone screenshot: "ko cần thiết có màn này ... chỉ có chữ chạy ... bỏ nhân vật bỏ chữ để
//         đoạn này làm nền diễn ra ulti"): `art:false` drops the hero art, `text:false` drops the name (the usual
//         running name banner then plays, like every other hero), and `layer:"behind"` paints the band in the
//         world pass behind the heroes, so it is the backdrop the ultimate plays out on rather than a panel over it.
//         `dark` sets how much the field behind the band is darkened (default .82).
//  storm  {from,to,color,core,bolts,leadFrom,sparks} - after the cut-in: tinted vignette, drifting motes, thin
//         leader bolts, then full bolts from the top of the screen onto every target at the impact hit.
//  impact {hit,flash,flashMs,shake,shakeMs,ring} - big screen shake + shock ring on that hit marker. Owner 17/12/2026
//         ("e ko được dùng chớp trắng nữa rất khó chịu"): the full-screen flash is gone; flash/flashMs/flashColor are
//         kept in hero.json untouched and no longer painted.
//  slowmo {at,ms,factor} - handled by the action clock (vfx-clock.js), so body, VFX and markers slow together.
// Cost: plain fills, gradients and cached glow sprites in screen space, no shadowBlur and no per-frame allocations
// beyond a few arrays; motes/sparks are capped (halved on narrow screens). REDUCED_MOTION drops the motion parts.
var authoredUltArt=new Map(),authoredUltGlow=new Map();
function authoredUltImage(src){
 if(!src||typeof Image==='undefined')return null;
 let im=authoredUltArt.get(src);if(!im){im=new Image();im.decoding='async';im.src=src;authoredUltArt.set(src,im);}
 return im;
}
async function authoredUltPrepare(def,spec){
 const cut=spec&&spec.cinematic&&spec.cinematic.cutin;if(!cut||cut.art===false)return;
 const im=authoredUltImage(cut.art||def.portrait);
 if(im&&!authoredReady(im)&&im.decode){try{await Promise.race([im.decode(),new Promise(r=>setTimeout(r,1500))]);}catch(_){}}
}
function authoredUltSprite(color){
 let c=authoredUltGlow.get(color);if(c)return c;
 if(typeof document==='undefined'||!document.createElement)return null;
 c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');if(!g)return null;
 const r=g.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.22,color);r.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=r;g.fillRect(0,0,64,64);authoredUltGlow.set(color,c);return c;
}
function authoredUltEase(t){t=Math.min(1,Math.max(0,t));return 1-Math.pow(1-t,3);}
function authoredUltBack(t){t=Math.min(1,Math.max(0,t));const k=1.6;return 1+(k+1)*Math.pow(t-1,3)+k*Math.pow(t-1,2);}
// Jagged bolt from (x0,y0) to (x1,y1): midpoint displacement, deterministic for a seed so a bolt holds its shape
// for one flicker step instead of crawling every frame.
function authoredUltBolt(x0,y0,x1,y1,seed,rough,depth){
 const rnd=authoredRng(seed),pts=[[x0,y0],[x1,y1]];let off=rough;
 for(let d=0;d<depth;d++){
  for(let i=pts.length-1;i>0;i--){
   const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
   const k=(rnd()-.5)*2*off;pts.splice(i,0,[(a[0]+b[0])/2-dy/len*k,(a[1]+b[1])/2+dx/len*k]);
  }
  off*=.55;
 }
 return pts;
}
function authoredUltStroke(ctx,pts,widths,colors,alpha){
 ctx.lineJoin='round';ctx.lineCap='round';
 for(let w=0;w<widths.length;w++){
  ctx.globalAlpha=alpha*(w===widths.length-1?1:.55);ctx.strokeStyle=colors[w];ctx.lineWidth=widths[w];
  ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke();
 }
}
function authoredUltTargets(info,m){
 const out=[];
 for(const id of info.targets||[]){
  const u=typeof getUnit==='function'?getUnit(id):null;if(!u)continue;
  const h=authoredBodyHeight(u),x=u.x,y=u.y-h*.5;
  out.push({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f,foot:m.b*u.x+m.d*u.y+m.f,h:h*Math.abs(m.d||1)});
 }
 return out;
}
function drawAuthoredUltCutin(ctx,info,cut,age,W,H,reduced){
 const from=Number(cut.from)||0,to=Number(cut.to)||from+2000,tin=Math.max(1,Number(cut.in)||320),tout=Math.max(1,Number(cut.out)||380);
 if(age<from||age>to)return;
 const behind=cut.layer==='behind',showArt=cut.art!==false,showText=cut.text!==false;
 if(showText&&!info.ultCue){info.ultCue=true;if(state.sound&&!(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))void window.HonVietSfx?.play('ulti-name',{group:'combat',playbackRate:1,maxDelayMs:200});}
 const a=age-from,len=to-from,pin=authoredUltEase(a/tin),pout=a>len-tout?authoredUltEase((a-(len-tout))/tout):0,vis=Math.min(pin*1.4,1)*(1-pout);
 const L=Math.min(W,H),def=info.def,color=cut.color||'#8f6bff',glow=cut.glow||'#c9b2ff',band=cut.band||['#12062b',color,'#12062b'];
 ctx.globalCompositeOperation='source-over';
 // 1. darken the whole field (the vignette of the storm takes over when the cut-in leaves)
 ctx.globalAlpha=(Number.isFinite(Number(cut.dark))?Number(cut.dark):.82)*vis;ctx.fillStyle=cut.backdrop||'#05020c';ctx.fillRect(0,0,W,H);
 // 2. tilted band, swept in from the left, thrown out to the right
 const tilt=-(Number(cut.tilt)||7)*Math.PI/180,bh=H*(Number(cut.height)||.46),cy=H*(Number(cut.y)||.52);
 const slide=reduced?0:(1-authoredUltEase(a/(tin*1.1)))*-W*1.3+pout*W*1.3;
 ctx.save();ctx.translate(W/2+slide,cy);ctx.rotate(tilt);
 const g=ctx.createLinearGradient(0,-bh/2,0,bh/2);g.addColorStop(0,band[0]);g.addColorStop(.5,band[1]);g.addColorStop(1,band[2]);
 ctx.globalAlpha=.94*Math.min(1,pin*1.2);ctx.fillStyle=g;ctx.fillRect(-W,-bh/2,W*2,bh);
 ctx.globalAlpha=.9*Math.min(1,pin*1.2);ctx.fillStyle=glow;ctx.fillRect(-W,-bh/2-L*.006,W*2,L*.006);ctx.fillRect(-W,bh/2,W*2,L*.006);
 // speed lines racing right-to-left inside the band
 ctx.beginPath();ctx.rect(-W,-bh/2,W*2,bh);ctx.clip();
 ctx.globalCompositeOperation='lighter';
 const lines=W<600?14:24,rl=authoredRng(7);
 for(let i=0;i<lines;i++){
  const y=(rl()-.5)*bh,sp=1.2+rl()*1.8,lw=W*(.12+rl()*.3),x=W-((a*sp*W/900+rl()*W*2)%(W*2.4));
  ctx.globalAlpha=(.12+rl()*.25)*vis;ctx.fillStyle=i%3?'#ffffff':glow;ctx.fillRect(x-W,y,lw,Math.max(1,L*(.002+rl()*.004)));
 }
 // crackling bolts along the band
 if(!reduced)for(let i=0;i<2;i++){
  const step=Math.floor(age/70),y=(i?.28:-.3)*bh;
  const pts=authoredUltBolt(-W,y,W,y*.6,step*13+i*101+1,bh*.18,5);
  authoredUltStroke(ctx,pts,[L*.02,L*.008,L*.0025],[color,glow,'#ffffff'],.55*vis);
 }
 ctx.restore();
 ctx.globalCompositeOperation='source-over';
 // 3. the hero's art, sliding in from the left with a short afterimage
 const im=showArt?authoredUltImage(cut.art||def.portrait):null;
 if(showArt&&authoredReady(im)){
  const ih=Math.min(H*(Number(cut.artHeight)||.78),W*.62*im.naturalHeight/im.naturalWidth),iw=ih*im.naturalWidth/im.naturalHeight;
  const tx=W*(Number(cut.artX)||.04),ty=cy-ih*.55;
  const enter=reduced?1:authoredUltBack(a/(tin*1.25)),drift=reduced?0:(a/len)*W*.025;
  const x=tx+(1-enter)*-W*.7+drift+pout*W*.9;
  if(!reduced&&enter<1){ctx.globalAlpha=.35*vis;ctx.drawImage(im,x-W*.08*(1-enter),ty,iw,ih);}
  ctx.globalAlpha=vis;ctx.drawImage(im,x,ty,iw,ih);
  // eye glint: a four-point flare on the glowing eyes once the art has landed
  const eye=cut.eye;
  if(Array.isArray(eye)&&!reduced){
   const k=Math.max(0,Math.min(1,(a-tin*1.3)/260)),fade=k*(1-Math.max(0,(a-tin*1.3-520)/400));
   if(fade>0){
    const ex=x+iw*eye[0],ey=ty+ih*eye[1],r=L*.09*fade,spr=authoredUltSprite(glow);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade*vis;
    if(spr)ctx.drawImage(spr,ex-r*.5,ey-r*.5,r,r);
    ctx.fillStyle='#ffffff';ctx.fillRect(ex-r*1.4,ey-L*.0018,r*2.8,L*.0036);ctx.fillRect(ex-L*.0018,ey-r*.8,L*.0036,r*1.6);
    ctx.globalCompositeOperation='source-over';
   }
  }
 }
 // 4. skill name, landing from the right
 const name=showText?String(cut.name||def.kit?.ultimate?.name||'').toLocaleUpperCase('vi'):'';
 if(name){
  const label=String(cut.label||'TUYỆT KỸ'),boxW=W*.5,x1=W*.95;
  let size=Math.min(H*.11,L*.13);ctx.font=`italic 900 ${size}px "HV Brush", "Times New Roman", Georgia, serif`;
  const tw=ctx.measureText(name).width;if(tw>boxW)size*=boxW/tw;
  const land=reduced?1:authoredUltEase((a-tin*.6)/(tin*.9)),ox=(1-land)*W*.5+pout*W*.6,ny=cy+bh*.06;
  ctx.textAlign='right';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.globalAlpha=vis*land;
  ctx.font=`700 ${Math.max(10,size*.32)}px "Times New Roman", Georgia, serif`;
  ctx.fillStyle=glow;ctx.fillText(label.split('').join(' '),x1+ox,ny-size*.8);
  ctx.font=`italic 900 ${size}px "HV Brush", "Times New Roman", Georgia, serif`;
  ctx.lineWidth=Math.max(3,size*.16);ctx.strokeStyle=band[0];ctx.strokeText(name,x1+ox,ny);
  ctx.lineWidth=Math.max(2,size*.07);ctx.strokeStyle=color;ctx.strokeText(name,x1+ox,ny);
  ctx.fillStyle='#ffffff';ctx.fillText(name,x1+ox,ny);
  // a quick white sheen sweeping over the letters once they land
  const sheen=(a-tin*1.5)/420;
  if(sheen>0&&sheen<1&&!reduced){
   ctx.save();ctx.beginPath();const sx=x1+ox-size*name.length*.6*(1-sheen)-size;ctx.rect(sx,ny-size,size*.8,size*2);ctx.clip();
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.8*vis;ctx.fillStyle=glow;ctx.fillText(name,x1+ox,ny);ctx.restore();
  }
 }
 // 5. the exit wipe used to be a white flash; owner 17/12/2026: no white flash, so the panel just slides away
 ctx.globalAlpha=1;
}
function drawAuthoredUltStorm(ctx,info,st,imp,age,W,H,m,reduced){
 const from=Number(st.from)||0,to=Number(st.to)||from+2000;if(age<from||age>to)return;
 const a=age-from,len=to-from,vis=Math.min(1,a/220)*Math.min(1,(to-age)/360),L=Math.min(W,H);
 const color=st.color||'#8f6bff',core=st.core||'#efe6ff',spr=authoredUltSprite(color),targets=authoredUltTargets(info,m);
 // tinted vignette: the field keeps its centre, the edges glow in the element colour
 const r=ctx.createRadialGradient(W/2,H*.55,L*.25,W/2,H*.55,Math.hypot(W,H)*.62);
 r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,st.edge||'rgba(40,10,90,.72)');
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=vis;ctx.fillStyle=r;ctx.fillRect(0,0,W,H);
 if(reduced)return;
 ctx.globalCompositeOperation='lighter';
 // drifting motes over the whole screen
 const n=Math.round((Number(st.motes)||50)*(W<600?.5:1)),rm=authoredRng(31);
 if(spr)for(let i=0;i<n;i++){
  const x0=rm()*W,sp=.04+rm()*.09,ph=rm(),y=H-((ph*H+a*sp*H/600)%(H*1.1)),x=x0+Math.sin(a/500+i)*L*.02,s=L*(.012+rm()*.03);
  ctx.globalAlpha=vis*(.25+.5*rm());ctx.drawImage(spr,x-s/2,y-s/2,s,s);
 }
 const hit=Number(imp&&imp.at)||Infinity,lead=Number(st.leadFrom)||hit-350,step=Math.floor(age/60);
 const widths=[L*.03,L*.012,L*.004],cols=[color,st.mid||'#b99bff',core];
 // leader bolts: thin, flickering, before the strike
 if(age>=lead&&age<hit)for(let i=0;i<targets.length;i++){
  if(((step+i)%3)===2)continue;const t=targets[i];
  const pts=authoredUltBolt(t.x+(i%2?-1:1)*L*.12,-L*.05,t.x,t.y,step*7+i*17+3,L*.09,5);
  authoredUltStroke(ctx,pts,[L*.008,L*.003],[color,core],.6*vis);
 }
 // strike bolts: one heavy bolt per target from the top edge, plus forks, for `bolts` ms after the hit
 const boltMs=Number(st.boltMs)||420;
 if(age>=hit&&age<hit+boltMs){
  const k=1-(age-hit)/boltMs;
  for(let i=0;i<targets.length;i++){
   const t=targets[i],sx=t.x+(i%2?-1:1)*L*.06;
   const pts=authoredUltBolt(sx,-L*.08,t.x,t.y,step*11+i*29+5,L*.12,6);
   authoredUltStroke(ctx,pts,widths,cols,Math.min(1,k*1.6)*vis);
   const fork=pts[Math.floor(pts.length*.55)],fp=authoredUltBolt(fork[0],fork[1],fork[0]+(i%2?1:-1)*L*.14,fork[1]+L*.12,step*5+i,L*.05,4);
   authoredUltStroke(ctx,fp,[L*.012,L*.003],[color,core],.7*k*vis);
   if(spr){const s=L*.34*(.8+.2*Math.sin(age/30+i));ctx.globalAlpha=k*vis;ctx.drawImage(spr,t.x-s/2,t.y-s/2,s,s);}
  }
 }
 // spark bursts + shock ring at every target after the hit (analytic, no particle state to keep)
 if(age>=hit&&spr){
  const d=age-hit,life=Number(st.sparkMs)||700;
  if(d<life){
   const per=Math.round((Number(st.sparks)||16)*(W<600?.6:1));
   for(let i=0;i<targets.length;i++){
    const t=targets[i],rs=authoredRng(97+i*13);
    for(let j=0;j<per;j++){
     const ang=rs()*Math.PI*2,sp=L*(.25+rs()*.55)/1000,tt=d*(.7+rs()*.3),x=t.x+Math.cos(ang)*sp*tt,y=t.y+Math.sin(ang)*sp*tt+L*.25*(tt/1000)*(tt/1000);
     const s=L*(.018+rs()*.02)*(1-d/life);ctx.globalAlpha=vis*(1-d/life);ctx.drawImage(spr,x-s/2,y-s/2,s,s);
    }
    if(imp&&imp.ring!==false){
     const rr=L*(.04+.32*authoredUltEase(d/(life*.6))),ra=(1-d/(life*.6));
     if(ra>0){ctx.globalAlpha=ra*.85*vis;ctx.strokeStyle=core;ctx.lineWidth=L*.012*ra+1;ctx.beginPath();ctx.ellipse(t.x,t.foot,rr,rr*.32,0,0,Math.PI*2);ctx.stroke();}
    }
   }
  }
 }
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
// ---- freeze-and-shatter ultimate (opt-in: hero.json battle.actions.<kind>.cinematic.freeze) ------------------------
// Owner 13/12/2026 on Lang Van's first cut ("cảm giác e làm giống kiểu lăng tiêu ko có sự sáng tạo gì khác"): his ult
// gets its own idea instead of Lang Tieu's band. Song Thương Loạn Vân Phá freezes and shatters, so the screen itself
// does: frost grows in from the edges and the colour drains out of the field (time stops), a streak runs from Lang
// Van to every enemy and his clones spin their twin spears there, cracks race across the screen outward from each
// clone, and on the hit the frozen frame breaks like a pane of glass: its shards (a copy of that frame) fly apart and
// fall, and the live battle shows through in full colour. No band, no hero art, no title, no lightning.
//  freeze {from,full,crack,hit,fall,desat,tint,frost,color,core,spin,streak}
//   from..full  frost growth and colour drain; crack: when the cracks start (they reach the far corners on the hit)
//   hit         index into hits: the shatter; fall: how long the shards take to fly off (action-clock ms)
//   spin        when the twin-spear whirls start at each target; streak: [from,to] of the dash lines
// Cost: geometry is built once per action (jittered triangle grid, frost branches); one copy of the canvas at the
// shatter, freed when the shards are gone. REDUCED_MOTION: no growth, no whirl, no shards; the frost just fades.
function authoredUltFreezeGeo(W,H,targets){
 const L=Math.min(W,H),rnd=authoredRng(4242),C=Math.max(4,Math.round(W/L*3.5)),R=Math.max(4,Math.round(H/L*3.5));
 const P=[];for(let j=0;j<=R;j++){const row=[];for(let i=0;i<=C;i++){
  const jx=i>0&&i<C?(rnd()-.5)*.76:0,jy=j>0&&j<R?(rnd()-.5)*.76:0;row.push([(i+jx)/C*W,(j+jy)/R*H]);}P.push(row);}
 const pts=targets.length?targets.map(t=>[t.x,t.y]):[[W/2,H/2]];
 const near=(x,y)=>{let b=Infinity,k=0;for(let i=0;i<pts.length;i++){const d=Math.hypot(x-pts[i][0],y-pts[i][1]);if(d<b){b=d;k=i;}}return [b,k];};
 const maxd=Math.hypot(W,H)||1,tris=[],edges=[],seen=new Set();
 const addEdge=(p,q)=>{const k=p.join()+'|'+q.join(),k2=q.join()+'|'+p.join();if(seen.has(k)||seen.has(k2))return;seen.add(k);
  const [da]=near(p[0],p[1]),[db]=near(q[0],q[1]),a0=da<=db?p:q,a1=da<=db?q:p;
  edges.push({x0:a0[0],y0:a0[1],x1:a1[0],y1:a1[1],n:Math.min(1,Math.min(da,db)/(maxd*.75))});};
 for(let j=0;j<R;j++)for(let i=0;i<C;i++){
  const a=P[j][i],b=P[j][i+1],c=P[j+1][i+1],d=P[j+1][i],flip=rnd()<.5;
  const cut=flip?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]];
  for(const t of cut){
   const cx=(t[0][0]+t[1][0]+t[2][0])/3,cy=(t[0][1]+t[1][1]+t[2][1])/3,[dn,k]=near(cx,cy);
   let dx=cx-pts[k][0],dy=cy-pts[k][1];const dl=Math.hypot(dx,dy)||1;dx/=dl;dy/=dl;
   const sp=L*(.35+rnd()*.6)/1000;
   tris.push({p:t,cx,cy,vx:dx*sp,vy:dy*sp-L*.18/1000,w:(rnd()<.5?-1:1)*(.6+rnd()*1.8)/1000,delay:Math.min(1,dn/(maxd*.75))*90,
    x0:Math.max(0,Math.floor(Math.min(t[0][0],t[1][0],t[2][0]))),y0:Math.max(0,Math.floor(Math.min(t[0][1],t[1][1],t[2][1]))),
    x1:Math.min(W,Math.ceil(Math.max(t[0][0],t[1][0],t[2][0]))),y1:Math.min(H,Math.ceil(Math.max(t[0][1],t[1][1],t[2][1])))});
  }
  addEdge(a,b);addEdge(b,c);addEdge(c,d);addEdge(d,a);addEdge(flip?a:b,flip?c:d);
 }
 // frost: branching crystals rooted on the screen edges, growing inward; s..e is each segment's share of the growth
 const frost=[],per=2*(W+H),nSeed=Math.max(12,Math.round(per/(L*.2)));
 const grow=(x,y,ang,len,depth,s)=>{const e=Math.min(1,s+(depth===0?.4:.3));
  const x1=x+Math.cos(ang)*len,y1=y+Math.sin(ang)*len;frost.push({x0:x,y0:y,x1,y1,s,e,w:depth});
  if(depth>=2)return;
  grow(x1,y1,ang+(rnd()-.5)*.5,len*.7,depth+1,e);
  grow(x1,y1,ang+(rnd()<.5?-1:1)*(.6+rnd()*.45),len*.45,depth+1,e);};
 for(let i=0;i<nSeed;i++){
  const u=(i+rnd()*.8)/nSeed*per;let x,y,n;
  if(u<W){x=u;y=0;n=Math.PI/2;}else if(u<W+H){x=W;y=u-W;n=Math.PI;}else if(u<2*W+H){x=W-(u-W-H);y=H;n=-Math.PI/2;}else{x=0;y=H-(u-2*W-H);n=0;}
  grow(x,y,n+(rnd()-.5)*.9,L*(.07+rnd()*.12),0,0);
 }
 return {W,H,tris,edges,frost,pts};
}
function drawAuthoredUltFreeze(ctx,info,fz,age,W,H,m,reduced){
 const hits=info.spec.hits||[],at=Number(hits[Number(fz.hit)||0])||Number(fz.at)||2000;
 const from=Number(fz.from)||0,full=Math.max(from+1,Number(fz.full)||at-300),fall=Math.max(1,Number(fz.fall)||1200);
 const end=at+(reduced?420:fall+120);
 if(age<from||age>end){if(age>end&&info.__fz){info.__fz.snap=null;}return;}
 const L=Math.min(W,H),color=fz.color||'#5fb8d8',core=fz.core||'#f2fcff',frostC=fz.frost||'#dff6ff',live=authoredUltTargets(info,m);
 let G=info.__fz;if(!G||G.W!==W||G.H!==H){G=info.__fz=authoredUltFreezeGeo(W,H,live);}
 const spr=authoredUltSprite(color);
 const frozen=age<at||(!reduced&&!G.snap);
 if(frozen){
  const t=Math.min(age,at),g=reduced?1:authoredUltEase((t-from)/(full-from)),k=Math.min(1,(t-from)/220);
  const fade=reduced&&age>at?Math.max(0,1-(age-at)/420):1;
  // 1. time stops: the colour drains out of the whole field, then a cold tint
  ctx.globalCompositeOperation='saturation';ctx.globalAlpha=k*fade*(Number(fz.desat)||.8);ctx.fillStyle='#808080';ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=k*fade;ctx.fillStyle=fz.tint||'rgba(120,190,225,.14)';ctx.fillRect(0,0,W,H);
  // 2. frost on the glass: pale glow on the edges and crystals growing in from them
  const r=ctx.createRadialGradient(W/2,H/2,L*.3,W/2,H/2,Math.hypot(W,H)*.6);
  r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,fz.edge||'rgba(205,238,252,.42)');
  ctx.globalAlpha=g*fade;ctx.fillStyle=r;ctx.fillRect(0,0,W,H);
  for(let pass=0;pass<2;pass++){
   ctx.beginPath();
   for(const f of G.frost){if(g<=f.s)continue;const q=Math.min(1,(g-f.s)/(f.e-f.s));ctx.moveTo(f.x0,f.y0);ctx.lineTo(f.x0+(f.x1-f.x0)*q,f.y0+(f.y1-f.y0)*q);}
   ctx.globalAlpha=fade*(pass?.75:.28);ctx.strokeStyle=pass?frostC:color;ctx.lineWidth=pass?Math.max(1,L*.0025):L*.009;ctx.lineCap='round';ctx.stroke();
  }
  if(!reduced){
   // 3. the dash: a streak from Lang Van to every enemy as the clones appear
   const st=Array.isArray(fz.streak)?fz.streak:[1550,1820],a=info.actor;
   if(a&&age>=st[0]&&age<st[1]){
    const h=typeof authoredBodyHeight==='function'?authoredBodyHeight(a):100,ax=m.a*a.x+m.c*(a.y-h*.5)+m.e,ay=m.b*a.x+m.d*(a.y-h*.5)+m.f;
    const p=(age-st[0])/(st[1]-st[0]),hd=authoredUltEase(p*1.8),tl=authoredUltEase(Math.max(0,p*1.8-.8));
    ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(const t of live){const x0=ax+(t.x-ax)*tl,y0=ay+(t.y-ay)*tl,x1=ax+(t.x-ax)*hd,y1=ay+(t.y-ay)*hd;
     for(const [lw,c,al] of [[L*.018,color,.35],[L*.004,core,.95]]){ctx.globalAlpha=al*(1-p*.5);ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();}}
   }
   // 4. each clone's twin spears whirl at its enemy: two crescents and their trails, spinning faster to the hit
   const sp0=Number(fz.spin)||1550;
   if(age>=sp0){
    const d=Math.min(age,at)-sp0,ang=d*d*.00004+d*.006,grow=authoredUltEase(d/180);
    ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let i=0;i<live.length;i++){const t=live[i],rx=L*.085*grow,ry=rx*.4;
     for(let s=0;s<2;s++)for(let tr=0;tr<4;tr++){const a0=ang+s*Math.PI-tr*.22;
      ctx.globalAlpha=(tr?.5/tr:1)*grow;ctx.strokeStyle=tr?color:core;ctx.lineWidth=Math.max(1,L*(tr?.012:.006));
      ctx.beginPath();ctx.ellipse(t.x,t.y,rx,ry,0,a0-.8,a0);ctx.stroke();}
     if(spr){const s=L*.22*grow*(.85+.15*Math.sin(age/40+i));ctx.globalAlpha=.55*grow;ctx.drawImage(spr,t.x-s/2,t.y-s/2,s,s);}
    }
   }
   // 5. cracks race over the glass outward from the clones and reach the far corners on the hit
   const c0=Number(fz.crack)||1650;
   if(age>=c0){
    const span=Math.max(1,at-c0);
    for(let pass=0;pass<2;pass++){ctx.beginPath();
     for(const e of G.edges){const q=Math.min(1,Math.max(0,(Math.min(age,at)-c0-e.n*span*.8)/(span*.25)));if(q<=0)continue;
      ctx.moveTo(e.x0,e.y0);ctx.lineTo(e.x0+(e.x1-e.x0)*q,e.y0+(e.y1-e.y0)*q);}
     ctx.globalCompositeOperation=pass?'source-over':'lighter';ctx.globalAlpha=pass?.9:.45;ctx.strokeStyle=pass?core:color;ctx.lineWidth=pass?Math.max(1,L*.0022):L*.01;ctx.stroke();}
   }
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  // 6. the hit: copy the frozen frame once, it becomes the shards
  if(!reduced&&age>=at&&!G.snap&&typeof document!=='undefined'&&document.createElement){
   const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g2=cv.getContext&&cv.getContext('2d');
   if(g2){g2.drawImage(ctx.canvas,0,0);G.snap=cv;}else G.snap=true;
  }
  if(!(age>=at&&!reduced))return;
 }
 if(reduced)return;
 // 7. shatter: every shard of the frozen frame flies away from the clone nearest to it and falls, the battle
 // underneath is already back in colour
 const d=age-at,snap=G.snap&&G.snap!==true?G.snap:null,gy=L*2.4/1e6;
 for(const s of G.tris){
  const td=Math.max(0,d-s.delay),k=td/fall;if(k>=1)continue;
  const ox=s.vx*td,oy=s.vy*td+gy*td*td,rot=s.w*td,al=1-Math.pow(k,1.5),sc=1-.25*k;
  ctx.save();ctx.translate(s.cx+ox,s.cy+oy);ctx.rotate(rot);ctx.scale(sc,sc);ctx.translate(-s.cx,-s.cy);
  ctx.beginPath();ctx.moveTo(s.p[0][0],s.p[0][1]);ctx.lineTo(s.p[1][0],s.p[1][1]);ctx.lineTo(s.p[2][0],s.p[2][1]);ctx.closePath();
  if(snap&&s.x1>s.x0&&s.y1>s.y0){ctx.save();ctx.clip();ctx.globalAlpha=al;ctx.drawImage(snap,s.x0,s.y0,s.x1-s.x0,s.y1-s.y0,s.x0,s.y0,s.x1-s.x0,s.y1-s.y0);ctx.restore();}
  else{ctx.globalAlpha=al*.35;ctx.fillStyle=frostC;ctx.fill();}
  ctx.globalAlpha=al*.8;ctx.strokeStyle=core;ctx.lineWidth=Math.max(1,L*.0025);ctx.stroke();
  ctx.restore();
 }
 // a cold burst where each clone broke the glass
 if(spr&&d<360){ctx.globalCompositeOperation='lighter';for(const t of live){const s=L*(.2+.5*authoredUltEase(d/360));ctx.globalAlpha=1-d/360;ctx.drawImage(spr,t.x-s/2,t.y-s/2,s,s);}}
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
function drawAuthoredUltOverlay(ctx,time){
 if(typeof authoredActions==='undefined'||!authoredActions||!authoredActions.size)return;
 const reduced=typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 for(const info of authoredActions){
  const cin=info.spec&&info.spec.cinematic;if(!cin||!(cin.cutin||cin.storm||cin.impact||cin.ashfire||cin.freeze||cin.wash||cin.slashes)||!info.start||info.battleId!==state.battleId)continue;
  if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  let m;try{m=ctx.getTransform();}catch(_){m={a:1,b:0,c:0,d:1,e:0,f:0};}
  const W=ctx.canvas.width,H=ctx.canvas.height,imp=cin.impact?{...cin.impact,at:info.spec.hits[Number(cin.impact.hit)||0]}:null;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  try{
   if(cin.freeze)drawAuthoredUltFreeze(ctx,info,cin.freeze,age,W,H,m,reduced);
   if(cin.ashfire)drawAuthoredUltAshfire(ctx,info,cin.ashfire,age,W,H,m,reduced);
   if(cin.storm)drawAuthoredUltStorm(ctx,info,cin.storm,imp,age,W,H,m,reduced);
   if(cin.cutin&&cin.cutin.layer!=='behind')drawAuthoredUltCutin(ctx,info,cin.cutin,age,W,H,reduced);
   // 17/12/2026 flourishes: element wash over everything, then the slash streaks
   if(cin.wash)drawAuthoredFlourishWashTop(ctx,cin.wash,authoredCinematicLevel(cin.wash,age),W,H);
   if(cin.slashes&&!reduced)drawAuthoredFlourishSlashes(ctx,info,cin.slashes,age,W,H);
   // no impact flash: owner 17/12/2026 "e ko được dùng chớp trắng nữa rất khó chịu"
  }finally{ctx.restore();}
 }
}
// ---- ulti flourishes from the 17/12/2026 reference video (owner: "Làm cả 5", on the five ideas proposed after
// "e xem cả video này để nghiên cứu nâng cấp vfx tiếp nhé"). Five opt-in blocks under
// hero.json battle.actions.ultimate.cinematic, each additive: no existing block (dim, zoom, slowmo, impact, area.*)
// changes, and a hero without the block never reaches this code. Every shape on screen is the hero's OWN painted
// clip (a frame of its vfx-basic or vfx-ultimate atlas); code only moves, tints, crops and fades it, plus flat
// screen-wide light (the colour wash). Owner 17/12/2026: no white flash anywhere ("e ko được dùng chớp trắng nữa").
//  sweep    {clip,frames:[a,b],from,to,size,lanes,trail,source}  beat 1: the hero's own wave/blade crosses the field
//           from the caster to past the last enemy, one copy per enemy row, ending where the impact lands.
//  wash     {color,from,full,to,out,ground,tint,edge,source}  the whole scene takes the hero's element colour while the
//           ulti plays: the arena is graded before units are drawn, then a light tint and a glowing edge go over all.
//  slashes  {clip,frame,crop:[x0,y0,x1,y1],at,count,gap,ms,angle,length,thick,harden,glow,tint,source}  screen-crossing slash
//           streaks cut from the hero's own slash stroke, each wiped on along its length and faded out. Owner 17/12/2026
//           ("các vệt chém chéo đang bị mờ"): the stroke is stretched along its length only (`thick` is the height
//           against that stretch, well under 1), its alpha is hardened (default 3) and the additive glow is light, so
//           the streak reads as a thin sharp blade instead of a blown-up blur.
//  linger   {clip,frames:[a,b],band:[y0,y1],hit,delay,ms,size,drop,alpha,source}  after the hit a band (cell height fractions) of the hero's own flame/ice
//           frames (feathered at the cut) keeps burning at every victim's feet for a few beats, then dies down. Independent of the action,
//           so it outlives it; cleared when the battle changes.
// REDUCED_MOTION drops the slashes and sweep motion; skipping hides all of it.
var authoredLingers=[],authoredFlourishCells=new Map();
if(typeof window!=='undefined')window.__HV_FLOURISH_QA={lingers:()=>authoredLingers.map(L=>({x:L.x|0,y:L.y|0,h:L.h|0,dt:(performance.now()-L.at)|0,ms:L.ms,battle:L.battleId===state.battleId})),cells:()=>[...authoredFlourishCells.entries()].map(([k,v])=>({key:k.split('|').slice(1,3).join('#'),w:v.w,h:v.h,cv:v.cv}))};
function authoredFlourishFoe(u){return !!u&&typeof TEAM_ENEMY!=='undefined'&&u.team===TEAM_ENEMY;}
function authoredFlourishSkip(){return typeof __hvIsSkipping==='function'&&__hvIsSkipping();}
function authoredFlourishReduced(){return typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;}
// One frame of a clip cut out once into its own canvas: optional crop (cell fractions), a soft feather on the cut
// edges so a cropped flame never ends in a hard line, an optional tint that keeps the painted alpha and shading, and an
// optional `harden` (n>1): the painted alpha is raised to the n-th power (destination-in with its own pixels, no pixel
// reads), so the soft halo around a blade drops away and the stroke keeps a crisp edge when it is stretched.
function authoredFlourishCell(def,key,frame,crop,feather,tint,harden){
 const c=def&&def.clips&&def.clips[key];if(!c||typeof document==='undefined'||!document.createElement)return null;
 frame=Math.floor(Number(frame)||0);if(typeof authoredHoldFrame==='function')frame=authoredHoldFrame(def,key,frame);
 const hn=Math.max(1,Math.min(4,Math.floor(Number(harden)||1)));
 const k=def.slug+'|'+key+'|'+frame+'|'+(crop||[]).join(',')+'|'+(feather||0)+'|'+(tint||'')+'|'+hn;
 const hit=authoredFlourishCells.get(k);if(hit)return hit;
 const f=Math.max(0,Math.min(c.frames-1,Math.floor(frame))),pi=Math.floor(f/c.pageFrames),page=c.pages[pi],local=f-pi*c.pageFrames;
 const image=authoredPage(def,key,pi,page,c);if(!authoredReady(image))return null;
 // padLeft/padTop/padRight/padBottom: cells widened by an edge fill (basic-attack edges, owner 19-20/12/2026); crops keep
 // meaning the original cell so ultimate flourishes cut the same pieces as before.
 const pl=Number(c.padLeft)||0,pt=Number(c.padTop)||0,cw=c.cellW-pl-(Number(c.padRight)||0),chh=c.cellH-(Number(c.padTop)||0)-(Number(c.padBottom)||0),cr=Array.isArray(crop)?crop:[0,0,1,1],sx=pl+Math.round(cr[0]*cw),sy=pt+Math.round(cr[1]*chh),w=Math.max(1,Math.round((cr[2]-cr[0])*cw)),h=Math.max(1,Math.round((cr[3]-cr[1])*chh));
 let cv;try{
  cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');if(!g)return null;
  const src=[local%page.cols*c.cellW+sx,Math.floor(local/page.cols)*c.cellH+sy,w,h];g.drawImage(image,...src,0,0,w,h);
  if(hn>1){g.globalCompositeOperation='destination-in';for(let i=1;i<hn;i++)g.drawImage(image,...src,0,0,w,h);g.globalCompositeOperation='source-over';}
  if(tint){g.globalCompositeOperation='source-atop';g.globalAlpha=.55;g.fillStyle=tint;g.fillRect(0,0,w,h);g.globalAlpha=1;}
  const fe=Number(feather)||0;
  if(fe>0){g.globalCompositeOperation='destination-in';
   const top=cr[1]>0,bot=cr[3]<1,lef=cr[0]>0,rig=cr[2]<1;
   if(top||bot){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,top?'rgba(0,0,0,0)':'#000');gr.addColorStop(Math.min(.49,fe),'#000');gr.addColorStop(Math.max(.51,1-fe),'#000');gr.addColorStop(1,bot?'rgba(0,0,0,0)':'#000');g.fillStyle=gr;g.fillRect(0,0,w,h);}
   if(lef||rig){const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,lef?'rgba(0,0,0,0)':'#000');gr.addColorStop(Math.min(.49,fe),'#000');gr.addColorStop(Math.max(.51,1-fe),'#000');gr.addColorStop(1,rig?'rgba(0,0,0,0)':'#000');g.fillStyle=gr;g.fillRect(0,0,w,h);}
  }
 }catch(_){return null;}
 if(authoredFlourishCells.size>=160)authoredFlourishCells.clear();
 const out={cv,w,h,cell:c,crop:cr};authoredFlourishCells.set(k,out);return out;
}
function authoredFlourishFrame(fr,age,fm){
 const a=Math.floor(Number(fr?.[0])||0),b=Math.max(a,Math.floor(Number(fr?.[1])||a)),n=b-a+1;if(n<=1)return a;
 const i=Math.floor(Math.max(0,age)/(fm||60))%(2*n-2);return a+(i<n?i:2*n-2-i);
}
// Beat 1 (world space, with the ulti VFX): the hero's own wave or blade crosses the field.
function drawAuthoredFlourishSweep(ctx,info,sw,age){
 if(authoredFlourishSkip())return;
 const from=Number(sw.from)||0,to=Math.max(from+1,Number(sw.to)||from+400);if(age<from-1||age>to+260)return;
 const def=info.def,c=def.clips[sw.clip];if(!c||!Array.isArray(c.pages))return; // atlas metadata not loaded yet
 const u=info.actor;if(!u)return;const dir=authoredFlourishFoe(u)?-1:1,victims=(info.targets||[]).map(getUnit).filter(Boolean);if(!victims.length)return;
 const H=Math.max(...victims.map(authoredBodyHeight)),size=H*(Number(sw.size)||1.8);
 const far=dir>0?Math.max(...victims.map(t=>t.x)):Math.min(...victims.map(t=>t.x));
 const x0=u.x+dir*H*.35,x1=far+dir*H*1.1;
 // one lane per enemy row (rounded y), at most `lanes`
 const ys=[...new Set(victims.map(t=>Math.round(t.y/40)*40))].sort((a,b)=>a-b);let lanes=ys;const L=Math.max(1,Math.floor(Number(sw.lanes)||3));
 if(lanes.length>L){const step=(lanes.length-1)/(L-1||1);lanes=Array.from({length:L},(_,i)=>lanes[Math.round(i*step)]);}
 const trail=Math.max(0,Math.min(3,Math.floor(Number(sw.trail??2)))),reduced=authoredFlourishReduced();
 lanes.forEach((ly,li)=>{
  const lag=li*(Number(sw.laneLag)||55);
  for(let k=trail;k>=0;k--){
   const a=age-lag-k*(Number(sw.trailMs)||55),p=(a-from)/(to-from);if(p<0||p>1.25)continue;
   const e=reduced?1:Math.min(1.25,p<1?1-Math.pow(1-p,2):p),x=x0+(x1-x0)*e;
   const fade=Math.min(1,p/.12)*(p>1?Math.max(0,1-(p-1)/.25):1)*(k?(.42/k):1);
   const frame=authoredFlourishFrame(sw.frames,a-from,c.frameMs);
   authoredSprite(ctx,def,sw.clip,frame,x,ly-H*(Number(sw.lift)||.12),size/c.cellH,dir<0,{alpha:fade,blend:k?'lighter':undefined});
  }
 });
}
// Element colour over the arena (world space, before units).
function drawAuthoredFlourishWashGround(ctx,wa,lv){
 if(lv<=0)return;ctx.save();
 ctx.globalCompositeOperation='color';ctx.globalAlpha=lv*(Number(wa.ground)||.45);ctx.fillStyle=wa.color||'#7fd0ff';ctx.fillRect(-200,-200,WORLD.width+400,WORLD.height+400);
 ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=lv*(Number(wa.ground)||.45)*.9;ctx.fillRect(-200,-200,WORLD.width+400,WORLD.height+400);
 ctx.restore();
}
// Over everything (screen space): light tint on units and VFX, glowing edges in the element colour.
function drawAuthoredFlourishWashTop(ctx,wa,lv,W,H){
 if(lv<=0)return;const col=wa.color||'#7fd0ff';
 ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=lv*(Number(wa.tint)||.35);ctx.fillStyle=col;ctx.fillRect(0,0,W,H);
 const e=wa.edge==null?.5:Number(wa.edge)||0;if(e>0){const R=Math.hypot(W,H)*.5,g=ctx.createRadialGradient(W/2,H*.52,R*.42,W/2,H*.52,R);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,col);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=lv*e*.55;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
// Screen-crossing slash streaks cut from the hero's own stroke (screen space).
function drawAuthoredFlourishSlashes(ctx,info,sl,age,W,H){
 const n=Math.max(1,Math.min(9,Math.floor(Number(sl.count)||4))),at=Number(sl.at)||0,gap=Number(sl.gap)||70,ms=Math.max(60,Number(sl.ms)||300);
 if(age<at||age>at+(n-1)*gap+ms)return;
 const frames=Array.isArray(sl.frames)?sl.frames:[Number(sl.frame)||0];
 const D=Math.hypot(W,H),base=(Number(sl.angle)||-28)*Math.PI/180,len=D*(Number(sl.length)||1.1),rnd=authoredRng(((info.start|0)^0x51a5)>>>0);
 const side=authoredFlourishFoe(info.actor)?-1:1;
 for(let i=0;i<n;i++){
  const local=age-at-i*gap;if(local<0||local>ms)continue;
  const cell=authoredFlourishCell(info.def,sl.clip,frames[i%frames.length],sl.crop,sl.feather??.12,sl.tint,sl.harden??3);if(!cell)continue;
  const r=authoredRng(9973*(i+1)+(info.start|0)),flip=i%2?-1:1,ang=base*flip+(r()-.5)*.28;
  const cx=W*(.5+side*(.12+(r()-.35)*.34)),cy=H*(.48+(r()-.5)*.36);
  const sc=len/cell.w,th=sc*(Number(sl.thick)||1),p=local/ms,wipe=Math.min(1,p/.32),fade=p<.32?1:Math.pow(1-(p-.32)/.68,1.3);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);if(side<0)ctx.scale(-1,1);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.beginPath();ctx.rect(-len/2,-cell.h*th,len*wipe,cell.h*th*2);ctx.clip();
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fade;ctx.drawImage(cell.cv,-len/2,-cell.h*th/2,len,cell.h*th);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade*(sl.glow==null?.25:Number(sl.glow)||0);ctx.drawImage(cell.cv,-len/2,-cell.h*th/2,len,cell.h*th);
  ctx.restore();
 }
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
// Lingering flame / ice at each victim's feet (world space, before units, like the scorch).
function authoredFlourishLingerCrop(li){const band=Array.isArray(li.band)?li.band:[.55,1];return [0,band[0],1,band[1]];}
function authoredFlourishLingerPush(info,li,age){
 if(info.lingerPushed||age<(Number(info.spec.hits?.[Number(li.hit)||0])||0))return;
 // New Khiết Đan aftermath is part of the same complete cast. If a scene
 // page was unavailable, do not independently crop/pin the new pool page.
 if(info.spec.cinematic?.backdrop?.theme==='night-meteor'&&
  (info.nightMeteorMode!=='scene'||!AUTHORED_NIGHT_METEOR_ART.every(k=>!!authoredBackdropImg(info.def,k)))){
  info.lingerPushed=true;return;
 }
 info.lingerPushed=true;
 const now=performance.now(),def=info.def,c=def.clips[li.clip];if(!c)return;
 // cut every frame now, while the ulti still holds its atlas page: once the action ends the page can be released
 // (memory budget) and a later cut would find nothing to draw from
 const fa=Math.floor(Number(li.frames?.[0])||0),fb=Math.max(fa,Math.floor(Number(li.frames?.[1])||fa));
 for(let f=fa;f<=fb&&f-fa<24;f++)authoredFlourishCell(def,li.clip,f,authoredFlourishLingerCrop(li),li.feather??.35);
 for(const id of info.targets||[]){const t=getUnit(id);if(!t||t.team===info.actor?.team)continue;
  authoredLingers.push({def,li,x:t.x,y:t.y,h:authoredBodyHeight(t),at:now+(Number(li.delay)||0),ms:Number(li.ms)||3200,mirror:authoredFlourishFoe(info.actor),seed:(t.x*3+t.y*7)|0,battleId:state.battleId});}
 if(authoredLingers.length>24)authoredLingers.splice(0,authoredLingers.length-24);
}
function drawAuthoredFlourishLingers(ctx,time){
 for(let i=authoredLingers.length-1;i>=0;i--){
  const L=authoredLingers[i],d=performance.now()-L.at;if(L.battleId!==state.battleId||d>L.ms){authoredLingers.splice(i,1);continue;}if(d<0||authoredFlourishSkip())continue;
  const li=L.li,c=L.def.clips[li.clip];if(!c)continue;
  const cell=authoredFlourishCell(L.def,li.clip,authoredFlourishFrame(li.frames,d+L.seed%400,c.frameMs),authoredFlourishLingerCrop(li),li.feather??.35);if(!cell)continue;
  const out=Math.min(900,L.ms*.3),a=(Number(li.alpha)||.9)*Math.min(1,d/220)*(d>L.ms-out?Math.max(0,(L.ms-d)/out):1);
  const w=L.h*(Number(li.size)||1.5),h=w*cell.h/cell.w,y=L.y+L.h*(Number(li.drop)||.1);
  ctx.save();ctx.globalAlpha=a;ctx.translate(L.x,y);if(L.mirror)ctx.scale(-1,1);ctx.drawImage(cell.cv,-w/2,-h,w,h);ctx.restore();
 }
}
// strike {clip,frames:[a,b],impact,layer,pieces,size,at,step,entry,entryMs,from,lift,fill,fillSize,alpha,mirror,flip,
//         until,fade,x,y,squash,source}  (one block or a list; owner 17/12/2026 "Làm cả 7", after "rơi nhiều đợt hoặc 1 đợt
//         nhưng nhiều cái bao phủ sân địch"). Copies of a run of the hero's OWN painted frames [a..b], each played once at
//         the clip's speed so that frame `impact` lands on its victim's own hit (the area.stage plan when there is one,
//         else hits[0] + i*step, plus `at`). pieces 'each' (default): one copy on every victim, plus `fill` copies on empty
//         ground between them, landing in between; 'fill': only the copies on empty ground; 'one': a single big copy over
//         the enemy side. entry: fall (drops from
//         above), rise (comes up out of the ground, cut at the floor line), pop (grows in), unroll (opens sideways from
//         its middle, like a scroll), none. `until` keeps a piece on (its frames ping-pong) up to that action age. layer
//         'under' draws it before the heroes, like a backdrop; otherwise it is drawn with the ulti VFX.
// Pure planner (tests call it): victims [{id,x,y,h}], stageHits [{id,at}] or null.
function authoredStrikePieces(st,dir,victims,stageHits,hit0,seed){
 const vs=(victims||[]).filter(Boolean);if(!vs.length)return [];
 const rnd=authoredRng(seed|0),at=Number(st.at)||0,step=Number.isFinite(Number(st.step))?Number(st.step):70;
 const sz=Array.isArray(st.size)?st.size.map(Number):[Number(st.size)||1,Number(st.size)||1],pick=a=>a[0]+(a[1]-a[0])*rnd();
 const h=Math.max(...vs.map(v=>v.h||120)),byId=new Map((stageHits||[]).map(H=>[H.id,H.at]));
 const alt=st.mirror==='alt',rmir=st.mirror==='random',flip=!!st.flip;
 const out=[];
 if(st.pieces==='one'){
  const cx=vs.reduce((a,v)=>a+v.x,0)/vs.length,cy=vs.reduce((a,v)=>a+v.y,0)/vs.length;
  out.push({x:cx+dir*(Number(st.x)||0)*h,y:cy+(Number(st.y)||0)*h,h,size:h*pick(sz),T:hit0+at,flip});
  return out;
 }
 const timed=vs.map((v,i)=>({v,T:(byId.has(v.id)?byId.get(v.id):hit0+i*step)+at})).sort((a,b)=>a.T-b.T);
 if(st.pieces!=='fill')timed.forEach(({v,T},i)=>out.push({x:v.x,y:v.y,h:v.h||h,size:(v.h||h)*pick(sz),T,flip:flip!==(alt?!!(i%2):rmir?rnd()<.5:false),id:v.id}));
 const n=Math.max(0,Math.min(6,Math.floor(Number(st.fill)||0)));
 if(n){
  const xs=vs.map(v=>v.x),ys=vs.map(v=>v.y),box={x0:Math.min(...xs)-h*.5,x1:Math.max(...xs)+h*.5,y0:Math.min(...ys)-h*.2,y1:Math.max(...ys)+h*.15};
  const T0=timed[0].T,T1=Math.max(T0+n*40,timed[timed.length-1].T),fs=Array.isArray(st.fillSize)?st.fillSize.map(Number):sz.map(v=>v*.75);
  let k=0;for(let tries=0;tries<n*12&&k<n;tries++){
   const p={x:box.x0+(box.x1-box.x0)*rnd(),y:box.y0+(box.y1-box.y0)*rnd()};
   if(!vs.every(v=>Math.hypot(v.x-p.x,(v.y-p.y)*1.6)>h*.45)||!out.every(q=>Math.hypot(q.x-p.x,(q.y-p.y)*1.6)>h*.42))continue;
   out.push({x:p.x,y:p.y,h,size:h*pick(fs),T:T0+(T1-T0)*(k+.5)/n,flip:flip!==(rnd()<.5),fill:true});k++;}
 }
 return out.sort((a,b)=>a.y-b.y);
}
function authoredStrikeList(cin){const s=cin&&cin.strike;return !s?[]:Array.isArray(s)?s:[s];}
function drawAuthoredFlourishStrikes(ctx,info,age,layer){
 if(authoredFlourishSkip())return;
 if(info.spec.cinematic?.backdrop?.theme==='night-meteor'&&info.nightMeteorActive)return; // painted pools now own the floor; keep legacy fallback
 const list=authoredStrikeList(info.spec&&info.spec.cinematic);if(!list.length)return;
 const spec=info.spec,u=info.actor;if(!u)return;
 info.strikePlans=info.strikePlans||[];
 list.forEach((st,i)=>{
  if((st.layer==='under')!==(layer==='under'))return;
  const c=info.def.clips[st.clip];if(!c||!Array.isArray(c.pages))return; // atlas metadata not loaded yet
  let P=info.strikePlans[i];
  if(!P){
   if(spec.area&&typeof authoredStageOn==='function'&&authoredStageOn(spec)&&!info.stagePlan)return; // wait for the stage plan
   const vs=(info.targets||[]).map(getUnit).filter(t=>t&&t.team!==u.team).map(t=>({id:t.id,x:t.x,y:t.y,h:authoredBodyHeight(t)}));
   P=info.strikePlans[i]=authoredStrikePieces(st,authoredFlourishFoe(u)?-1:1,vs,info.stagePlan&&info.stagePlan.hits,Number(spec.hits?.[0])||0,((info.start|0)^(i*7919+311))>>>0);
  }
  const base=authoredFlourishFoe(u),fm=c.frameMs||60,fa=Math.floor(Number(st.frames?.[0])||0),fb=Math.max(fa,Math.floor(Number(st.frames?.[1])||fa));
  const imp=Math.max(fa,Math.min(fb,Number.isFinite(Number(st.impact))?Number(st.impact):fa)),entry=st.entry||'none',eMs=Math.max(1,Number(st.entryMs)||260);
  const fade=Math.max(1,Number(st.fade)||240),until=Number(st.until)||0,reduced=authoredFlourishReduced();
  for(const pc of P){
   const t0=pc.T-(imp-fa)*fm,from=Math.min(t0,pc.T-(entry==='none'?0:eMs)),playEnd=t0+(fb-fa+1)*fm,end=Math.max(playEnd,until);
   if(age<from||age>end+fade)continue;
   const k=Math.floor((age-t0)/fm);let frame=k<0?fa:fa+k;
   if(frame>fb)frame=until?authoredFlourishFrame([fa,fb],age-playEnd,fm):fb;
   const p=Math.max(0,Math.min(1,(age-(pc.T-eMs))/eMs)),e=p*p*(3-2*p);
   const x=pc.x;let yc=pc.y-pc.size*.5-(Number(st.lift)||0)*pc.h,S=pc.size,a=(Number(st.alpha)||1)*(age>end?Math.max(0,1-(age-end)/fade):1);
   const mir=base!==!!pc.flip;
   ctx.save();
   if(!reduced&&age<pc.T){
    if(entry==='fall'){yc-=(Number(st.from)||2.2)*S*(1-p*p);a*=Math.min(1,p*3);}
    else if(entry==='rise'){ctx.beginPath();ctx.rect(x-S*3,yc-S*3,S*6,S*3+(pc.y-yc)+S*.04);ctx.clip();yc+=S*(1-e);}
    else if(entry==='pop'){const b=1+2.2*Math.pow(p-1,3)+1.2*Math.pow(p-1,2);S*=.45+.55*Math.max(0,Math.min(1.12,b));a*=Math.min(1,p*2.5);}
    else if(entry==='unroll'){const w=S*3*Math.max(.02,e);ctx.beginPath();ctx.rect(x-w/2,yc-S*2,w,S*4);ctx.clip();}
   }
   // squash: lays the painted copy flat on the floor (vertical scale about its own centre), for a ring or whirlpool under the feet
   const sq=Number(st.squash);if(sq>0&&sq<1){ctx.translate(x,yc);ctx.scale(1,sq);ctx.translate(-x,-yc);}
   if(a>.01)authoredSprite(ctx,info.def,st.clip,typeof authoredHoldFrame==='function'?authoredHoldFrame(info.def,st.clip,frame):frame,x,yc,S/c.cellH,mir,{alpha:a,blend:st.blend});
   ctx.restore();
  }
 });
}
function authoredUltImpact(info,hit){
 const imp=info.spec&&info.spec.cinematic&&info.spec.cinematic.impact;if(!imp||hit!==(Number(imp.hit)||0))return;
 info.ultHitAt=performance.now();
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return;
 const j=Number(imp.shake)||0,cv=j?document.querySelector('canvas'):null;
 if(cv&&cv.animate){
  const fr=[];for(let i=0;i<=8;i++){const k=j*(1-i/8),s=i%2?-1:1;fr.push({transform:`translate(${(s*k).toFixed(1)}px,${(-s*k*.6).toFixed(1)}px)`});}
  cv.animate(fr,{duration:Number(imp.shakeMs)||420,easing:'linear'});
 }
}
// ---- ultimate "feel" layer (opt-in: hero.json battle.actions.<kind>.cinematic.feel) -------------------------------
// Trial 14/12/2026 for the owner's 5-point quality bar, adapted to this 2D painted-sprite engine: weight comes from
// timing and from the real pixels of the scene, never from flat primitives standing in for an effect.
//  push    {from,full,to,out,amount}      anticipation: the camera leans in on the caster while the wind-up plays.
//  charge  {from,to,radius,strength}      anticipation: the scene around the caster is pulled inwards (a refraction
//                                          of the real frame, not a drawn circle), growing until release.
//  victim  {flash,flashMs,knock,lift,delay,knockMs,recoverMs}  impact + follow-through on every target: a white body
//          flash cut from the target's own frame, then a knock-back away from the caster that eases back with a
//          small overshoot (the reaction clip still plays on top).
//  shock   {radius,strength,ms,squash}     impact: an expanding refraction wave on the ground (bends the floor,
//                                          the heroes and the VFX already painted), squashed to the floor's perspective.
//  debris  {n,size,up,spread}              follow-through: chunks cut from the real floor at the victim's feet fly
//                                          up, spin, bounce once and settle; dust rolls out.
//  scorch  {ms,alpha,glow}                 follow-through: a perspective scorch + a short bounce light on the floor.
//  bloom   {alpha,scale}                   layered VFX: a second additive pass of the painted area clip.
//  hit     index of the hit marker that drives victim/shock/debris/scorch (default 0).
// Cost: no ctx.filter, no shadowBlur. The refraction copies only the bounding box of the wave into one reused
// scratch canvas and redraws it in <=10 clipped rings while the wave is alive. Debris is capped at 48 chunks.
// REDUCED_MOTION keeps the flash and the scorch only.
var authoredFeel={knocks:new Map(),debris:[],dust:[],shocks:[],scorch:[],scratch:null};
function authoredFeelReduced(){return typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;}
function authoredFeelSm(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);}
// onlyId: paths that land one target at a time (area.sweep, ultimate.solar) call this once per target.
function authoredFeelImpact(info,hit,onlyId){
 const f=info&&info.spec&&info.spec.cinematic&&info.spec.cinematic.feel;if(!f||hit!==(Number(f.hit)||0))return;
 const now=performance.now(),actor=info.actor,victims=(onlyId!=null?[onlyId]:(info.targets||[])).map(getUnit).filter(Boolean);
 info.feelHitAt=now;
 for(const t of victims){
  const h=authoredBodyHeight(t),dir=(t.x>=actor.x?1:-1),v=f.victim;
  if(v)authoredFeel.knocks.set(t.id,{at:now,dir,h,flash:Number(v.flash)||0,flashMs:Number(v.flashMs)||140,knock:(Number(v.knock)||0)*h,lift:(Number(v.lift)||0)*h,
   delay:Number(v.delay)||0,knockMs:Number(v.knockMs)||150,recoverMs:Number(v.recoverMs)||420,battleId:state.battleId,
   // owner 17/12/2026 ("e ko được dùng chớp trắng nữa"): an ulti that carries an element wash lights its victims
   // in that colour instead of white; an ulti without a wash whose passes carry laps.color lights its finale in it
   // too (Dạ Diệp, owner 18/12/2026 "e làm tiếp 545 548 đi"); every other hero keeps the white body flash
   // feel.victim.color (NYX basic, owner 19/12/2026): an action with no wash/laps names its own body-flash colour.
   color:(v&&v.color)||(info.spec.cinematic.wash&&info.spec.cinematic.wash.color)||(info.spec.cinematic.laps&&info.spec.cinematic.laps.color)||null});
  if(f.scorch)authoredFeel.scorch.push({x:t.x,y:t.y,h,at:now,ms:Number(f.scorch.ms)||1800,alpha:Number(f.scorch.alpha)||.4,glow:f.scorch.glow||'#ffcf6a',battleId:state.battleId});
  if(authoredFeelReduced())continue;
  if(f.shock)authoredFeel.shocks.push({x:t.x,y:t.y-h*.12,h,at:now+(Number(f.shock.delay)||0),ms:Number(f.shock.ms)||520,radius:(Number(f.shock.radius)||1.6)*h,strength:Number(f.shock.strength)||.06,squash:Number(f.shock.squash)||.42,battleId:state.battleId});
  if(f.debris){const d=f.debris,n=Math.min(16,Number(d.n)||8),seed=(t.x*7+t.y*13)|0,rnd=authoredRng(seed);
   for(let i=0;i<n;i++){const a=(rnd()-.5)*Math.PI*.9,sp=(Number(d.spread)||1)*h*(.5+rnd()*.9),up=(Number(d.up)||1)*h*(1.6+rnd()*1.4);
    authoredFeel.debris.push({x:t.x+(rnd()-.5)*h*.5,y:t.y-2,gy:t.y+(rnd()-.3)*h*.12,vx:Math.sin(a)*sp+dir*h*.35,vy:-up,rot:rnd()*6.28,vr:(rnd()-.5)*14,
     size:(Number(d.size)||.09)*h*(.55+rnd()*.9),g:h*12,at:now,ms:1300+rnd()*500,tex:null,pts:null,seed:seed+i,bounced:false,battleId:state.battleId});}
   for(let i=0;i<10;i++)authoredFeel.dust.push({x:t.x+(rnd()-.5)*h*.3,y:t.y,vx:dir*h*(.2+rnd()*.9)*(rnd()<.25?-1:1),r:h*(.08+rnd()*.08),at:now+rnd()*60,ms:700+rnd()*500,battleId:state.battleId});
   if(authoredFeel.debris.length>48)authoredFeel.debris.splice(0,authoredFeel.debris.length-48);
   if(authoredFeel.dust.length>60)authoredFeel.dust.splice(0,authoredFeel.dust.length-60);}
 }
}
// cinematic.laps (opt-in; Dạ Diệp, owner 15/12/2026 "vòng xoay ulti đang chỉ gây damage lẻ ... nảy damage đúng chất
// lượng"): in a multi-hit ultimate the hits BEFORE the feel hit are passes of one painted motion (a spinning blade).
// Each pass lands as a small impact of its own and the passes build up to the feel finale: a short render hold, a
// camera jolt smaller than the finale's (growing each pass), a light victim flash in laps.color (no white), a knock that swings with the blade
// (alternate sides) and grows each pass, and the hero's own impact cue (accent slice, a little louder each pass).
// The feel hit and any hit after it are untouched. No new VFX clip per victim, no new sound file.
//   {hold, shake, shakeGrow, flash, flashMs, knock, lift, grow, knockMs, recoverMs, cue, gain, gainStep, color}
// Pure (tests call it): the beat for hit index `hit`, or null.
function authoredLapBeat(spec,hit){
 const c=spec&&spec.cinematic,L=c&&c.laps,n=Array.isArray(spec&&spec.hits)?spec.hits.length:0;
 if(!L||n<2)return null;
 const fin=c.feel&&c.feel.hit!=null?Number(c.feel.hit):n-1;
 if(!(hit>=0&&hit<fin&&hit<n))return null;
 const grow=1+(Number(L.grow)||0)*hit;
 return {hit,at:Number(spec.hits[hit]),hold:Math.max(0,Number(L.hold)||0),
  shake:+((Number(L.shake)||0)*(1+(Number(L.shakeGrow)||0)*hit)).toFixed(2),dir:hit%2?-1:1,
  flash:Number(L.flash)||0,flashMs:Number(L.flashMs)||120,knock:(Number(L.knock)||0)*grow,lift:(Number(L.lift)||0)*grow,
  knockMs:Number(L.knockMs)||90,recoverMs:Number(L.recoverMs)||260,cue:L.cue||null,
  gain:+Math.min(1.2,(Number(L.gain)||.6)+(Number(L.gainStep)||0)*hit).toFixed(3),color:L.color||null};
}
// Victim flash + swinging knock (drawn by authoredFeelKnock) and a short render hold (CRIT_FEEL_V1 hit-stop clock).
function authoredLapImpact(info,b){
 if(!b||!info)return;
 const now=performance.now(),actor=info.actor;
 for(const t of (info.targets||[]).map(getUnit).filter(Boolean)){
  if(!(t.hp>0||t.deathHeld))continue; // a body held up by the death hold still takes the pass (owner 21/12/2026)
  const h=authoredBodyHeight(t);
  authoredFeel.knocks.set(t.id,{at:now,dir:(t.x>=actor.x?1:-1)*b.dir,h,flash:b.flash,flashMs:b.flashMs,knock:b.knock*h,lift:b.lift*h,
   delay:0,knockMs:b.knockMs,recoverMs:b.recoverMs,battleId:state.battleId,
   // owner 17/12/2026 ("e ko được dùng chớp trắng nữa"): the pass lights its victims in laps.color, never white
   color:b.color||null});
 }
 if(!authoredFeelReduced()&&b.hold>0&&typeof battleHitStopUntil!=='undefined')battleHitStopUntil=Math.max(battleHitStopUntil,now+b.hold);
}
// The pass's sound: the accent of the hero's own cue, its loudest moment landing on the pass (wallAt).
function authoredLapStrike(info,b,wallAt){
 if(!b||!b.cue||typeof state==='undefined'||!state.sound||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 void window.HonVietSfx?.play(b.cue,{group:'combat',signal:info.abort?.signal,maxDelayMs:400,priority:.6,gain:b.gain,
  accent:{before:AUTHORED_RHYTHM.before,after:AUTHORED_RHYTHM.after},sampleCue:'dominant',cuePerformanceMs:wallAt,cue:'ult-lap'});
}
// Body offset + flash for the victim draw (drawAuthoredHero). Returns null when nothing applies.
function authoredFeelKnock(u,time){
 const k=authoredFeel.knocks.get(u.id);if(!k)return null;
 if(k.battleId!==state.battleId){authoredFeel.knocks.delete(u.id);return null;}
 const d=time-k.at,end=k.delay+(k.track?k.track[k.track.length-1][0]:k.knockMs+k.recoverMs);if(d>end&&d>k.flashMs){authoredFeel.knocks.delete(u.id);return null;}
 let dx=0,dy=0;
 if(!authoredFeelReduced()&&d>k.delay){
  const q=d-k.delay;
  if(q<k.knockMs){const p=q/k.knockMs,e=1-Math.pow(1-p,3);dx=k.knock*e;dy=-k.lift*Math.sin(Math.PI*p);}
  else{const p=Math.min(1,(q-k.knockMs)/k.recoverMs),e=authoredFeelSm(p),over=Math.sin(Math.PI*p)*.12;dx=k.knock*(1-e-over);}
 }
 const flash=d<k.flashMs?k.flash*Math.pow(1-d/k.flashMs,1.4):0;
 const out={dx:dx*k.dir,dy,flash,color:k.color||null};
 if(k.track&&!authoredFeelReduced())authoredActFoe(k,d-k.delay,out);
 else if(k.basic&&!authoredFeelReduced())authoredBasicHitPose(k,out);
 return out;
}
// Đòn đánh thường: the victim must read as HIT, not as stepping aside (owner 19/12/2026 "lùi nhưng vẫn phải dính hit
// chứ lùi mà ko có hit thì là né"). On top of the push, the body takes the blow: during the hit-stop it shudders on the
// spot (the classic hit-shake, on the REAL clock so it keeps going while the frame holds), it snaps into a flinch
// (head thrown back away from the attacker, body squashed down) at the moment of contact, and springs back while it
// slides home. The flash holds at full strength through the freeze. Pose is around the foot, so the feet stay put.
function authoredBasicHitPose(k,out){
 const real=performance.now()-k.at,P=AUTHORED_BASIC_FEEL;
 const shakeEnd=k.delay+P.shudderTail;
 if(real<shakeEnd){const a=k.h*P.shudder*(1-Math.max(0,real-k.delay)/Math.max(1,P.shudderTail)*.8);out.dx+=(Math.floor(real/P.shudderStep)%2?1:-1)*a*k.dir;}
 const f=real<P.flinchIn?real/P.flinchIn:Math.exp(-(real-P.flinchIn)/P.flinchOut)*Math.cos((real-P.flinchIn)/(P.flinchOut*2.2)*Math.PI);
 if(Math.abs(f)>.01){out.sx=1+P.flinchSx*f;out.sy=1-P.flinchSy*f;out.sk=-k.dir*P.flinchLean*f;}
 if(real<k.delay)out.flash=Math.max(out.flash,k.flash);
 return out;
}
// Đòn đánh thường có lực, từng tướng một kiểu (owner 26/12/2026 "3 tướng mới vào game a cũng muốn e làm cú đánh có lực").
// Opt-in hero.json battle.actions.basic.act, drawn only: damage, targets and hit markers never read it.
//  frames [[ms, drawing], ...]                      body drawings on the action clock (as AUTHORED_BASIC_WINDUP.frames)
//  body   [[ms, x, y, sx, sy, lean, ease], ...]     the attacker's weight on the action clock
//  foe    [[[ms, x, y, sx, sy, lean, ease, rot]..]] one track per hit, ms after that hit's freeze
//  hum    [[px share, period ms, life ms], ...]     per hit: the body keeps quivering (a plucked string)
// x, y are shares of the body's own height: x > 0 toward the blow's direction, y > 0 up; lean > 0 tips the head that way;
// rot in degrees along the blow. ease names how a key is REACHED: 'in' speeds up, 'out' brakes, 'cut' jumps, none = smooth.
// Nothing here names a drawing except `frames`, so new body art only needs a new `frames` row.
function authoredActAt(rows,t){
 if(!rows||!rows.length)return null;
 let i=0;while(i<rows.length-1&&t>=rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],v=j=>Number(a[j])||0;if(!b||t<=a[0])return [v(1),v(2),v(3),v(4),v(5),v(7)];
 const p=(t-a[0])/Math.max(1,b[0]-a[0]),q=b[6]==='in'?p*p*p:b[6]==='out'?1-Math.pow(1-p,3):b[6]==='cut'?0:p*p*(3-2*p),w=j=>v(j)+((Number(b[j])||0)-v(j))*q;
 return [w(1),w(2),w(3),w(4),w(5),w(7)];
}
function authoredActFoe(k,t,out){
 const real=performance.now()-k.at,P=AUTHORED_BASIC_FEEL,o=authoredActAt(k.track,Math.max(0,t));
 out.dx=o[0]*k.h*k.dir;out.dy=-o[1]*k.h;out.sx=o[2];out.sy=o[3];out.sk=-o[4]*k.dir;out.rot=o[5]*k.dir;
 // the freeze: he takes it on the spot, shaking, before the force carries him off
 if(real<k.delay+P.shudderTail)out.dx+=(Math.floor(real/P.shudderStep)%2?1:-1)*k.h*P.shudder*(1-Math.max(0,real-k.delay)/P.shudderTail*.8)*k.dir;
 else if(k.hum&&t<k.hum[2])out.dx+=Math.sin(t/k.hum[1]*Math.PI*2)*k.hum[0]*k.h*Math.pow(1-t/k.hum[2],1.5);
 if(real<k.delay)out.flash=Math.max(out.flash,k.flash);
}
// hitTargets 'each': hit i belongs to target i alone, and the combat domain hears its own index (Huyền Cầm: the blow, then its echo).
function authoredEachPlan(spec,ids){return spec.hits.map((_,i)=>({targets:ids[i]?[ids[i]]:[],index:i}));}
// hitTargets 'skip' (Lãng Thạch): a stone skips along `ids` and starts over when it runs out of foes; the engine says how many skips this throw has.
function authoredSkipPlan(spec,ids,skips){return spec.hits.map((_,i)=>({targets:i<skips&&ids.length?[ids[i%ids.length]]:[],index:i}));}
// hitTargets 'leap' (Lân Vũ): every hit but the last lands on one foe of `path` in turn, over again when it runs out; the last one is for all.
function authoredLeapPlan(spec,ids,path){const p=(path||ids).filter(id=>ids.includes(id));return spec.hits.map((_,i)=>({targets:i===spec.hits.length-1?ids.slice():p.length?[p[i%p.length]]:[],index:i}));}
/** The stone's hops: it leaves the foe of one hit on that hit and reaches the foe of the next one on the next. */
function authoredSkipFlights(spec,plan){return plan.slice(1).flatMap((p,i)=>p.targets.length?[{t:getUnit(p.targets[0]),src:getUnit(plan[i].targets[0]),from:spec.hits[i],to:spec.hits[i+1]}]:[]);}
// The attacker's pose, or null: {x (px, screen), y, sx, sy, sk}.
function authoredActBody(u,def,m,elapsed){
 const rows=m&&m.kind==='basic'?def.battle.actions?.basic?.act?.body:null;if(!rows||authoredFeelReduced())return null;
 const o=authoredActAt(rows,elapsed),h=authoredBodyHeight(u),f=authoredFacing(u);
 return {x:o[0]*h*f,y:-o[1]*h,sx:o[2],sy:o[3],sk:-o[4]*f};
}
function authoredActShift(u,time){
 const m=authoredMotions.get(u.id);if(!m||m.kind!=='basic')return 0;
 const def=authoredDef(u);if(!def?.battle.actions?.basic?.act?.body)return 0;
 return authoredActBody(u,def,m,m.clock?vfxClockAge(m.clock,time-m.start):(time-m.start)*m.speed)?.x||0;
}
function authoredFeelFlash(ctx,def,kind,frame,x,y,scale,mirror,alpha,color){
 const key=def.clips[kind]?kind:'idle',g=authoredGhostSprite(def,key,Math.floor(frame),color||'#ffffff');if(!g)return;
 const c=g.clip,w=c.cellW*scale,h=c.cellH*scale,dx=mirror?x-(c.cellW-c.pivot)*scale:x-c.pivot*scale,dy=y-c.foot*scale;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=Math.min(1,alpha);
 if(mirror){ctx.translate(dx+w,dy);ctx.scale(-1,1);ctx.drawImage(g.canvas,0,0,w,h);}else ctx.drawImage(g.canvas,dx,dy,w,h);
 ctx.restore();
}
// ---- Đòn đánh thường có lực (owner 19/12/2026 "e chuyển qua rà soát làm atk có lực hơn") ---------------------------
// Audit of the basic attack before this block: on the hit the victim only played its own hit clip (at 2x, and not at
// all when it was busy with an action of its own), the canvas jolted 4px in a fixed pattern with no direction, the
// frame never held (only crits had a hit-stop) and the attacker stood still. The ultimate feel layer
// (cinematic.feel / laps) already had every piece needed; this block gives a basic hit the same weight, smaller:
//  1. impact     a short render hold (hit-stop, the CRIT_FEEL_V1 clock), only on the last hit of the basic, with a
//                gap between holds so a full 6v6 at x2/x3 never stutters.
//  2. victim     pushed away from the attacker, eased back with a small overshoot (follow-through), and lit for a
//                moment in the ATTACKER's colour (hero.json host.col, channels capped at 235: never white).
//  3. camera     the hero's own impact.shake, now pushed in the direction of the blow instead of a fixed wobble
//                (heroes with no impact.shake keep no jolt; Hoả Tinh Lân keeps her own quake).
//  4. attacker   melee: the body drives a little further into the blow, then settles; ranged: a small kick back on
//                release.
//  5. floor      a few dust puffs and floor streaks at the victim's feet, in the push direction.
// Weight follows the hero's own tuning: impact.shake / 4 (most heroes 1.0, Bạch Hổ / Khaos 1.6). In a multi-hit
// basic the earlier hits are lighter and only the last one holds. Opt-out per hero: battle.actions.basic.feel:false;
// an object there overrides any key of AUTHORED_BASIC_FEEL. Damage, timing and hit markers are not touched: the
// hold freezes only the render clock, the action clock keeps its wall time. No ctx.filter, no shadowBlur, no white.
// Values after the first real-battle recording (19/12/2026): at the phone scale a body is ~70 px tall, so the first
// pass (knock .085, hold 62 ms) moved a victim ~6 px and read as nothing; these are roughly doubled.
var AUTHORED_BASIC_FEEL={
 hold:80,holdRanged:58,holdGap:180,
 knock:.18,knockRanged:.12,lift:.02,knockMs:70,recoverMs:340,
 flash:.75,flashMs:200,tint:.22,
 jolt:1.25,joltMs:200,
 push:.075,pushMs:75,pushBackMs:260,recoil:.05,recoilMs:60,recoilBackMs:240,
 dust:6,
 early:.55, // main (per hero): the index of the hit that carries the blow, when it is not the last one
 // hit reaction of the victim (authoredBasicHitPose): shudder during the hold, flinch pose, spring back
 shudder:.03,shudderStep:22,shudderTail:60,flinchIn:40,flinchOut:120,flinchSx:.07,flinchSy:.1,flinchLean:.2
};
var authoredBasicPush=new Map(),authoredBasicHoldAt=-1e9;
function authoredBasicFeelReduced(){return typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;}
function authoredBasicFeelOn(spec){return !!spec&&spec.feel!==false;}
function authoredBasicCfg(spec){
 const o=spec&&spec.feel&&typeof spec.feel==='object'?spec.feel:null;
 return o?Object.assign({},AUTHORED_BASIC_FEEL,o):AUTHORED_BASIC_FEEL;
}
function authoredBasicMelee(spec){return !!(spec&&spec.lunge&&!spec.blink);}
// Pure (tests call it): the beat of hit index `hit` of a basic attack, or null when the hero opted out.
// speed = state.speed (x1/x2/x3): the hold gets shorter as the battle runs faster (sqrt, so x3 still reads).
function authoredBasicBeat(spec,hit,speed){
 if(!authoredBasicFeelOn(spec)||!Array.isArray(spec.hits)||!(hit>=0&&hit<spec.hits.length))return null;
 const C=authoredBasicCfg(spec),melee=authoredBasicMelee(spec),last=hit===(Number.isInteger(C.main)?C.main:spec.hits.length-1);
 const shake=Number(spec.impact&&spec.impact.shake)||0,w=Math.max(.75,Math.min(1.6,(shake||4)/4)),k=(last?1:C.early)*w;
 const sp=Math.max(1,Math.min(3,Number(speed)||1));
 return {hit,last,melee,weight:+w.toFixed(3),
  hold:last?Math.round((melee?C.hold:C.holdRanged)*Math.min(1.25,w)/Math.sqrt(sp)):0,
  knock:+((melee?C.knock:C.knockRanged)*k).toFixed(4),lift:+(C.lift*k).toFixed(4),knockMs:C.knockMs,recoverMs:C.recoverMs,
  flash:+Math.min(.8,C.flash*(last?1:.7)).toFixed(3),flashMs:C.flashMs,
  // the shake keeps the hero's own px; heroes without one (or with their own quake branch) get none
  jolt:spec.quake?0:+(shake*C.jolt*(last?1:.6)).toFixed(2),joltMs:C.joltMs,
  push:melee?+(C.push*k).toFixed(4):0,pushMs:C.pushMs,pushBackMs:C.pushBackMs,
  dust:Math.round(C.dust*(last?1:.5))};
}
// Directional camera jolt: first push along the blow, a smaller rebound, settle (no fixed wobble).
function authoredBasicJoltFrames(j,dir){
 return [{transform:'translate(0,0)'},{transform:`translate(${(dir*j).toFixed(1)}px,${(-j*.3).toFixed(1)}px)`},
  {transform:`translate(${(-dir*j*.45).toFixed(1)}px,${(j*.18).toFixed(1)}px)`},{transform:`translate(${(dir*j*.18).toFixed(1)}px,0px)`},{transform:'translate(0,0)'}];
}
function authoredBasicImpact(info,b){
 if(!b||!info||authoredFlourishSkip())return;
 const now=performance.now(),actor=info.actor,reduced=authoredBasicFeelReduced(),def=info.def;
 const col=authoredDashTint(def,AUTHORED_BASIC_FEEL.tint),dust=authoredDashTint(def,0);
 const hold=!reduced&&b.hold>0&&now-authoredBasicHoldAt>=AUTHORED_BASIC_FEEL.holdGap?b.hold:0;
 const step=info.plan&&info.plan[b.hit],ids=step?step.targets:(info.targets||[]);
 let dir=0;
 for(const t of ids.map(getUnit).filter(Boolean)){
  if(!(t.hp>0||t.deathHeld))continue; // a body held up by the death hold still takes the blow (owner 21/12/2026)
  const h=authoredBodyHeight(t),d=t.x>=actor.x?1:-1;dir=dir||d;
  // an ultimate's bigger knock that is still travelling is never cut short by a basic
  if(!reduced&&b.dust>0)authoredDashKick(t.x-d*h*.06,t.y,-d,h,dust,b.dust);
  if(!isAuthoredHero(t))continue; // legacy-runtime bodies keep their own hurt jitter
  const prev=authoredFeel.knocks.get(t.id);
  if(prev&&prev.battleId===state.battleId&&!prev.basic&&!prev.dodge&&now-prev.at<prev.delay+prev.knockMs+prev.recoverMs)continue;
  authoredFeel.knocks.set(t.id,{at:now,dir:d,h,flash:b.flash,flashMs:b.flashMs,knock:b.knock*h,lift:b.lift*h,
   delay:hold,knockMs:b.knockMs,recoverMs:b.recoverMs,battleId:state.battleId,color:col.hex,basic:true,
   ...(info.spec?.act?.foe?.[b.hit]?{track:info.spec.act.foe[b.hit],hum:info.spec.act.hum?.[b.hit]||null}:{})});
 }
 if(!dir)dir=actor.team===TEAM_ENEMY?-1:1;
 if(hold){authoredBasicHoldAt=now;if(typeof battleHitStopUntil!=='undefined')battleHitStopUntil=Math.max(battleHitStopUntil,now+hold);}
 if(!reduced&&b.push>0)authoredBasicPush.set(actor.id,{at:now,delay:hold,dir,amt:b.push*authoredBodyHeight(actor),ms:b.pushMs,back:b.pushBackMs,battleId:state.battleId});
 if(!reduced&&b.jolt>0){const cv=document.querySelector('canvas');if(cv&&cv.animate)cv.animate(authoredBasicJoltFrames(b.jolt,dir),{duration:b.joltMs,easing:'ease-out'});}
 // QA evidence (the real-battle recording reads it): what this hit did, capped.
 if(typeof window!=='undefined'){const L=window.__HV_BASIC_FEEL_LOG||(window.__HV_BASIC_FEEL_LOG=[]);L.push({hero:def&&def.slug,hit:b.hit,hold,knock:+b.knock.toFixed(3),jolt:b.jolt,push:b.push,n:ids.length});if(L.length>40)L.splice(0,L.length-40);}
}
// Legacy-runtime attackers (Bé An, Lục Ảnh, Đinh Lợi, Kỷ Vân... no hero.json action, owner 20/12/2026 "e làm đủ 68
// tướng chưa"): their basic swing gets the same beat from the S+ damage event itself. One beat per swing (splash and
// multi-target hits inside 120 ms share it); melee when the attacker stands within ~1.3 bodies of the victim, else the
// ranged values. Hit-stop, directional jolt, dust and the victim's knock/flinch (authored victims) as for any basic;
// the attacker's own body is drawn by its legacy path, so no push. Damage, timing and sound are untouched.
var authoredLegacyBasicAt=new Map();
function authoredLegacyBasicHit(event,source,target){
 if(!source||!target||source.id===target.id||source.team===target.team||!(target.hp>0))return null;
 if(isAuthoredHero(source)||event.action!=='basic'||event.dot||event.reflection||event.secondary)return null;
 const now=performance.now(),last=authoredLegacyBasicAt.get(source.id);
 if(last&&last.battleId===state.battleId&&now-last.at<120)return null;
 authoredLegacyBasicAt.set(source.id,{at:now,battleId:state.battleId});
 const melee=Math.abs(target.x-source.x)<authoredBodyHeight(source)*1.3;
 const spec={hits:[0],impact:{shake:4},...(melee?{lunge:{dashMs:0}}:{})};
 const b=authoredBasicBeat(spec,0,authoredSpeed());if(!b)return null;
 b.push=0;
 authoredBasicImpact({actor:source,def:{slug:String(source.heroId||source.id),col:source.col||source.color},targets:[target.id],plan:null},b);
 return b;
}
// Ranged basics: the body kicks back a little on the release frame.
function authoredBasicRelease(info){
 const spec=info&&info.spec;
 if(!authoredBasicFeelOn(spec)||authoredBasicMelee(spec)||authoredBasicFeelReduced()||authoredFlourishSkip())return;
 const C=authoredBasicCfg(spec),actor=info.actor,t=getUnit((info.targets||[])[0]);
 const dir=t?(t.x>=actor.x?1:-1):(actor.team===TEAM_ENEMY?-1:1);
 authoredBasicPush.set(actor.id,{at:performance.now(),delay:0,dir:-dir,amt:C.recoil*authoredBodyHeight(actor),ms:C.recoilMs,back:C.recoilBackMs,battleId:state.battleId});
}
// Body offset (px) for drawAuthoredHero: out fast (ease-out), back slow with a small overshoot.
function authoredBasicPushOffset(u,time){
 const p=authoredBasicPush.get(u.id);if(!p)return 0;
 if(p.battleId!==state.battleId){authoredBasicPush.delete(u.id);return 0;}
 const d=time-p.at-p.delay;
 if(d<0)return 0;
 if(d<p.ms){const q=d/p.ms;return p.dir*p.amt*(1-Math.pow(1-q,3));}
 const q=(d-p.ms)/p.back;
 if(q>=1){authoredBasicPush.delete(u.id);return 0;}
 return p.dir*p.amt*(1-authoredFeelSm(q)-Math.sin(Math.PI*q)*.1);
}
// Lấy đà (AUTHORED_BASIC_WINDUP pull {from,to,back}, source ms and body heights): while the cocked pose is held the
// whole body keeps drifting back from the foe, then snaps forward again as the swing starts. A slide only: the drawing
// is never stretched or tilted. Source ms, so it follows the battle speed with the frames.
function authoredWindupOffset(u,def,m,elapsed){
 const p=m&&m.kind==='basic'?AUTHORED_BASIC_WINDUP[def.slug]?.pull:null;
 if(!p||!(p.to>p.from)||elapsed<=p.from||authoredBasicFeelReduced())return 0;
 const amt=(Number(p.back)||0)*authoredBodyHeight(u)*(u.team===TEAM_ENEMY?1:-1),q=(elapsed-p.from)/(p.to-p.from);
 if(q<=1)return amt*(1-Math.pow(1-q,2));
 const s=(elapsed-p.to)/((p.to-p.from)*.25);
 return s>=1?0:amt*(1-s);
}
// Under the units (from drawAuthoredCinematic): camera lean-in on the caster during the wind-up, floor scorch.
function drawAuthoredFeelUnder(ctx,info,f,age,time){
 if(f.push&&typeof cameraZoom!=='undefined'&&!authoredFeelReduced()){
  const zl=authoredCinematicLevel(f.push,age);
  if(zl>0){const u=info.actor;cameraFocus={x:u.x,y:u.y-authoredBodyHeight(u)*.55};cameraZoom=Math.max(cameraZoom,zl*(Number(f.push.amount)||.05));}
 }
}
function drawAuthoredFeelFloor(ctx,time){
 const L=authoredFeel.scorch;
 for(let i=L.length-1;i>=0;i--){
  const s=L[i],d=time-s.at;if(s.battleId!==state.battleId||d>s.ms){L.splice(i,1);continue;}if(d<0)continue;
  const fade=1-authoredFeelSm((d-s.ms*.45)/(s.ms*.55)),rx=s.h*(.55+.25*authoredFeelSm(d/160)),ry=rx*.32;
  ctx.save();ctx.translate(s.x,s.y);ctx.scale(1,ry/rx);
  let g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,`rgba(28,16,6,${s.alpha*fade})`);g.addColorStop(.6,`rgba(40,24,10,${s.alpha*.55*fade})`);g.addColorStop(1,'rgba(40,24,10,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();
  const gl=Math.max(0,1-d/380);
  if(gl>0){ctx.globalCompositeOperation='lighter';g=ctx.createRadialGradient(0,0,0,0,0,rx*1.6);const c=s.glow;
   g.addColorStop(0,c+'aa');g.addColorStop(1,c+'00');ctx.globalAlpha=gl*.55;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx*1.6,0,Math.PI*2);ctx.fill();}
  ctx.restore();
 }
}
function authoredFeelScratch(w,h){let c=authoredFeel.scratch;if(!c||c.width<w||c.height<h){c=document.createElement('canvas');c.width=Math.max(w,c?.width||0);c.height=Math.max(h,c?.height||0);authoredFeel.scratch=c;}return c;}
// Radial refraction of what is already painted: ring i shows the frame scaled by k(r) about the centre.
function authoredFeelWarp(ctx,wx,wy,R,squash,rings,kOf){
 const m=ctx.getTransform(),sx=m.a*wx+m.c*wy+m.e,sy=m.b*wx+m.d*wy+m.f,sr=R*Math.hypot(m.a,m.b),sq=squash||1;
 const cw=ctx.canvas.width,ch=ctx.canvas.height,x0=Math.max(0,Math.floor(sx-sr)),y0=Math.max(0,Math.floor(sy-sr*sq)),x1=Math.min(cw,Math.ceil(sx+sr)),y1=Math.min(ch,Math.ceil(sy+sr*sq));
 const w=x1-x0,h=y1-y0;if(w<8||h<8)return;
 const sc=authoredFeelScratch(w,h),g=sc.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(ctx.canvas,x0,y0,w,h,0,0,w,h);
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 for(let i=rings-1;i>=0;i--){
  const r0=sr*i/rings,r1=sr*(i+1)/rings,k=kOf((i+.5)/rings);if(Math.abs(k-1)<.003)continue;
  ctx.save();ctx.beginPath();ctx.ellipse(sx,sy,r1,r1*sq,0,0,Math.PI*2);if(r0>0)ctx.ellipse(sx,sy,r0,r0*sq,0,0,Math.PI*2,true);ctx.clip();
  ctx.translate(sx,sy);ctx.scale(k,k);ctx.drawImage(sc,0,0,w,h,x0-sx,y0-sy,w,h);ctx.restore();
 }
 ctx.restore();
}
// Over the units, before the authored VFX (start of drawAuthoredHeroVfx): wind-up pull and impact waves.
function drawAuthoredFeelRefract(ctx,time){
 if(authoredFeelReduced()||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 for(const info of authoredActions){
  const f=info.spec&&info.spec.cinematic&&info.spec.cinematic.feel;if(!f||!f.charge||!info.start||info.battleId!==state.battleId)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed,c=f.charge;
  const from=Number(c.from)||0,to=Number(c.to)||info.spec.release;if(age<from||age>to+120)continue;
  const p=age<=to?authoredFeelSm((age-from)/Math.max(1,to-from)):1-(age-to)/120,u=info.actor,h=authoredBodyHeight(u),R=(Number(c.radius)||1.3)*h,S=(Number(c.strength)||.07)*p;
  // pinch: rings near the edge pull the outside in (k<1), the core is calm
  authoredFeelWarp(ctx,u.x,u.y-h*.5,R,1,8,r=>1-S*Math.sin(Math.PI*r)*(.6+.4*Math.sin(time/45+r*9)));
 }
 const L=authoredFeel.shocks;
 for(let i=L.length-1;i>=0;i--){
  const s=L[i],d=time-s.at;if(s.battleId!==state.battleId||d>s.ms){L.splice(i,1);continue;}if(d<0)continue;
  const p=d/s.ms,front=.15+.85*(1-Math.pow(1-p,2.2)),A=s.strength*(1-p),wv=.16;
  authoredFeelWarp(ctx,s.x,s.y,s.radius,s.squash,10,r=>{const x=(r-front)/wv;return 1+A*(-x)*Math.exp(-x*x)*2.2;});
 }
}
// In front of everything authored (end of drawAuthoredHeroVfx): floor debris and dust.
function drawAuthoredFeelFront(ctx,time){
 const D=authoredFeel.debris;
 if(D.length){
  const m=ctx.getTransform();
  for(let i=D.length-1;i>=0;i--){
   const b=D[i],d=(time-b.at)/1000;if(b.battleId!==state.battleId||d*1000>b.ms){D.splice(i,1);continue;}if(d<0)continue;
   if(!b.tex){ // cut the chunk from the real floor just in front of the victim's feet, in screen pixels
    const sz=Math.max(6,Math.round(b.size*Math.hypot(m.a,m.b)*1.3)),sx=Math.round(m.a*b.x+m.c*(b.y+b.size*.6)+m.e-sz/2),sy=Math.round(m.b*b.x+m.d*(b.y+b.size*.6)+m.f-sz/2);
    const c=document.createElement('canvas');c.width=c.height=sz;const g=c.getContext('2d');
    const rnd=authoredRng(b.seed),n=5+Math.floor(rnd()*3),pts=[];for(let k=0;k<n;k++){const a=k/n*6.283+rnd()*.5,r=.32+rnd()*.18;pts.push([.5+Math.cos(a)*r,.5+Math.sin(a)*r]);}
    g.beginPath();pts.forEach(([px,py],k)=>k?g.lineTo(px*sz,py*sz):g.moveTo(px*sz,py*sz));g.closePath();g.save();g.clip();
    try{g.drawImage(ctx.canvas,sx,sy,sz,sz,0,0,sz,sz);}catch(_){}
    g.globalCompositeOperation='source-atop';const sh=g.createLinearGradient(0,0,sz*.3,sz);sh.addColorStop(0,'rgba(255,240,210,.28)');sh.addColorStop(.55,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=sh;g.fillRect(0,0,sz,sz);g.restore();
    g.strokeStyle='rgba(20,12,6,.55)';g.lineWidth=Math.max(1,sz*.06);g.stroke();
    b.tex=c;
   }
   let y=b.y+b.vy*d+.5*b.g*d*d,x=b.x+b.vx*d,rot=b.rot+b.vr*d;
   if(y>=b.gy){ // one bounce, then slide to rest
    if(!b.bounced){b.bounced=true;b.tb=d;b.xb=x;}
    const t2=d-b.tb,up=Math.max(0,b.size*2.2*Math.sin(Math.min(Math.PI,t2*7)))*(t2<.45?1:0);y=b.gy-up;x=b.xb+b.vx*.18*(1-Math.exp(-t2*4))/4;rot=b.rot+b.vr*(b.tb+.25*(1-Math.exp(-t2*4)));
   }
   const life=b.ms/1000,fade=1-authoredFeelSm((d-life*.7)/(life*.3)),sz=b.size;
   ctx.save();ctx.globalAlpha*=fade;ctx.translate(x,y);ctx.rotate(rot);ctx.drawImage(b.tex,-sz/2,-sz/2,sz,sz);ctx.restore();
  }
 }
 const U=authoredFeel.dust;
 for(let i=U.length-1;i>=0;i--){
  const p=U[i],d=time-p.at;if(p.battleId!==state.battleId||d>p.ms){U.splice(i,1);continue;}if(d<0)continue;
  const k=d/p.ms,e=1-Math.pow(1-k,2.5),r=p.r*(1+2.2*e),x=p.x+p.vx*e,y=p.y-r*.35;
  ctx.save();ctx.translate(x,y);ctx.scale(1,.55);const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(176,152,118,${.32*(1-k)})`);g.addColorStop(1,'rgba(176,152,118,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();
 }
}
// ---- phoenix ember wake and ash fuse (opt-in: hero.json battle.actions.<kind>.cinematic.ashfire) -----------------
// Owner 13/12/2026: Chu Tước Hỏa Thần's ultimate already looks right (painted phoenix + fire trail, the dark beat,
// the demo flames on every enemy) and must stay as it is; this only adds on top of it, never over the bird or
// the dark beat: no full-screen fill, no flash, no extra shake, the phoenix stays the brightest thing on screen.
//  ashfire {count,ash,fuse,life,color,core,deep,ashColor,halo}
//   count  ember sparks the phoenix sheds from its wings while it flies (60% on narrow screens)
//   ash    dark ash flakes it leaves along its path (60% on narrow screens)
//   fuse   action-clock ms after the bird passes before a flake catches fire, so the fire runs after the bird
//          along its path like a fuse and reaches the enemies inside the dark beat
//   life   ms a spark lives; halo: alpha of the warm glow behind the bird (0 = none)
// Positions are a pure function of the action clock and the bird path (authoredSweepPlan), built once per cast.
// REDUCED_MOTION: nothing is added.
var authoredWingSprites=new Map();
function authoredWingFeather(c0,c1,c2){
 const key=c0+c1+c2;let c=authoredWingSprites.get(key);if(c)return c;
 if(typeof document==='undefined'||!document.createElement)return null;
 c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');if(!g)return null;
 // a flame feather: root at x=0, widest at a third, tapering to a ragged tip at x=256; drawn twice (soft glow, body)
 const shape=(w)=>{g.beginPath();g.moveTo(0,32);g.quadraticCurveTo(70,32-w,256,32-w*.08);g.lineTo(236,32);g.lineTo(256,32+w*.08);g.quadraticCurveTo(70,32+w,0,32);g.closePath();};
 const lg=g.createLinearGradient(0,0,256,0);
 lg.addColorStop(0,c0);lg.addColorStop(.22,c0);lg.addColorStop(.55,c1);lg.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=lg;
 if('filter'in g){g.filter='blur(6px)';g.globalAlpha=.7;shape(26);g.fill();g.filter='none';}
 g.globalAlpha=1;shape(17);g.fill();
 const qg=g.createLinearGradient(0,0,256,0);qg.addColorStop(0,c0);qg.addColorStop(.6,c2);qg.addColorStop(1,'rgba(0,0,0,0)');
 g.strokeStyle=qg;g.lineWidth=3;g.beginPath();g.moveTo(4,32);g.lineTo(220,32);g.stroke();
 authoredWingSprites.set(key,c);return c;
}
// Where the phoenix is on SCREEN at action age `age` (same path as the sweep draw in drawAuthoredHeroVfx), or null.
function authoredUltWingBird(info,age,m){
 const L=info.sweep&&info.sweep.line;if(!L)return null;
 const hs=(info.sweep.hits||[]).map(t=>{const u=typeof getUnit==='function'?getUnit(t.id):null;return u?authoredBodyHeight(u):120;});
 const h=hs.length?Math.max(...hs):120,hiY=L.ay-h*1.45,p=(age-L.from)/Math.max(1,L.to-L.from);
 let x,y;
 if(p<0){x=L.ax;y=hiY;}
 else{const e=Math.min(1,p/.2),k=e*e*(3-2*e),lx=L.x0+(L.x1-L.x0)*p;x=L.ax+(lx-L.ax)*Math.min(1,p/.08);y=hiY+(L.y-hiY)*k;}
 const sa=m.a||1;
 return {x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f,dir:(L.dir<0?-1:1)*(sa<0?-1:1),p};
}
function authoredUltAshGeo(info,af,W,H,m){
 const L0=info.sweep.line,from=Number(L0.from)||0,to=Number(L0.to)||from+1000,L=Math.min(W,H),narrow=W<600;
 const rnd=authoredRng(4127),sp=[],ash=[],nS=Math.round((Number(af.count)||70)*(narrow?.6:1)),nA=Math.round((Number(af.ash)||40)*(narrow?.6:1));
 const life=Number(af.life)||800,fuse=Number(af.fuse)||320;
 for(let i=0;i<nS;i++){const t0=from+(to-from)*(i+rnd())/nS,b=authoredUltWingBird(info,t0,m);if(!b)continue;
  sp.push({t0,x:b.x,y:b.y+(rnd()-.5)*L*.34,vx:-b.dir*L*(.08+rnd()*.16),vy:-L*(.04+rnd()*.12),life:life*(.6+rnd()*.6),s:L*(.006+rnd()*.01),ph:rnd()*6.28,hot:rnd()<.35});}
 for(let i=0;i<nA;i++){const t0=from+(to-from)*(.04+.82*(i+rnd())/nA),b=authoredUltWingBird(info,t0,m);if(!b)continue;
  ash.push({t0,x:b.x-b.dir*L*rnd()*.06,y:b.y+(rnd()-.5)*L*.38,ig:t0+fuse*(.8+rnd()*.5),s:L*(.005+rnd()*.008),r:rnd()*6.28,rs:(rnd()-.5)*4,ph:rnd()*6.28,dir:b.dir});}
 return {W,H,sp,ash};
}
function drawAuthoredUltAshfire(ctx,info,af,age,W,H,m,reduced){
 const L0=info.sweep&&info.sweep.line;if(!L0||reduced)return;
 const from=Number(L0.from)||0,to=Number(L0.to)||from+1000,end=Number(info.spec.vfxEnd)||to+600;
 if(age<from||age>end)return;
 let G=info.__af;if(!G||G.W!==W||G.H!==H)G=info.__af=authoredUltAshGeo(info,af,W,H,m);
 const L=Math.min(W,H),core=af.core||'#fff1c2',color=af.color||'#ff8a2a',deep=af.deep||'#c0280c';
 const glow=authoredUltSprite(color),hot=authoredUltSprite(core),flame=authoredWingFeather(core,color,deep);if(!glow)return;
 const out=Math.max(0,Math.min(1,(end-age)/220)); // everything is gone by the end of the ultimate
 ctx.globalCompositeOperation='lighter';
 // 1. a soft heat halo behind the bird while it flies (low alpha, so the painted phoenix keeps its own colours)
 const ha=Number(af.halo);if(ha>0&&age<=to){const b=authoredUltWingBird(info,age,m);if(b){const q=Math.min(1,(age-from)/160)*Math.min(1,(to-age)/160),gs=L*.42;
  ctx.globalAlpha=ha*q;ctx.drawImage(glow,b.x-gs/2,b.y-gs/2,gs,gs);}}
 // 2. ember sparks shed from the wings, drifting back and up, flickering out
 for(const p of G.sp){const d=age-p.t0;if(d<0||d>p.life)continue;const k=d/p.life,dt=d/1000;
  const x=p.x+p.vx*dt+Math.sin(d/90+p.ph)*L*.004,y=p.y+p.vy*dt-L*.05*dt*dt,a=(1-k)*(1-k)*(.65+.35*Math.sin(d/45+p.ph))*out,sz=p.s*(1.6-k);
  ctx.globalAlpha=Math.max(0,a);ctx.drawImage(p.hot?hot:glow,x-sz,y-sz,sz*2,sz*2);}
 // 3. ash: dark flakes left on the path, a dying ember on each, until the fuse reaches them
 ctx.globalCompositeOperation='source-over';ctx.fillStyle=af.ashColor||'#241a15';ctx.beginPath();let any=false;
 const pos=f=>{const d=age-f.t0;return [f.x-f.dir*L*.03*(1-Math.exp(-d/400))+Math.sin(d/380+f.ph)*L*.006,f.y-L*.025*d/1000];};
 for(const f of G.ash){if(age<f.t0||age>=f.ig)continue;const [x,y]=pos(f),d=age-f.t0,r=f.r+f.rs*d/1000,c=Math.cos(r),sn=Math.sin(r),z=f.s;any=true;
  ctx.moveTo(x+c*z,y+sn*z);ctx.lineTo(x-sn*z*.45,y+c*z*.45);ctx.lineTo(x-c*z,y-sn*z);ctx.lineTo(x+sn*z*.45,y-c*z*.45);ctx.closePath();}
 if(any){ctx.globalAlpha=.8*out;ctx.fill();}
 ctx.globalCompositeOperation='lighter';
 for(const f of G.ash){const d=age-f.t0;if(d<0)continue;const [x,y]=pos(f);
  if(age<f.ig){const z=f.s*2.6;ctx.globalAlpha=(.25+.2*Math.sin(d/120+f.ph))*Math.min(1,d/150)*out;ctx.drawImage(glow,x-z/2,y-z/2,z,z);continue;}
  // 4. the fuse arrives: the flake flares into a small flame tongue and throws two sparks up, then is gone
  const e=age-f.ig,FL=360;if(e>FL)continue;const k=e/FL,amp=Math.sin(Math.min(1,e/90)*Math.PI/2)*(1-k);
  if(flame){const len=f.s*(9+3*Math.sin(e/40+f.ph))*amp,w=len*.42;ctx.setTransform(0,-1,1,0,x,y+f.s);ctx.globalAlpha=.85*amp*out;ctx.drawImage(flame,0,-w/2,len,w);ctx.setTransform(1,0,0,1,0,0);}
  const z=f.s*4*amp;ctx.globalAlpha=.55*amp*out;ctx.drawImage(hot,x-z/2,y-z/2,z,z);
  for(let j=0;j<2;j++){const sx=x+(j?1:-1)*L*.012*k+Math.sin(e/70+j)*L*.003,sy=y-L*.09*k*(1+j*.5),sz=f.s*.9*(1-k);ctx.globalAlpha=(1-k)*out;ctx.drawImage(glow,sx-sz,sy-sz,sz*2,sz*2);}
 }
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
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
 drawAuthoredUltOverlay(ctx,time);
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
 if(typeof authoredFeel!=='undefined'&&(authoredActions.size||authoredFeel.shocks.length))drawAuthoredFeelRefract(ctx,time);
 if(typeof drawAuthoredSweepBurns==='function')drawAuthoredSweepBurns(ctx,time);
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
 if(typeof drawAuthoredPerches==='function')drawAuthoredPerches(ctx,time);
 if(typeof drawAuthoredStrings==='function')drawAuthoredStrings(ctx,time);
 if(typeof drawAuthoredThreads==='function')drawAuthoredThreads(ctx,time);
 if(typeof drawAuthoredShells==='function')drawAuthoredShells(ctx,time,false);
 for(let i=authoredBursts.length-1;i>=0;i--){
  // spec.then: a second clip follows the first (the reviving cocoon opens); spec.at: spot on the body [x,y] in body heights
  const b=authoredBursts[i],first=b.def.clips[b.spec.vfx],firstMs=first?first.frames*(first.frameMs||60):0,all=(time-b.start)*b.speed,next=!!b.spec.then&&all>=firstMs;
  const key=next?b.spec.then:b.spec.vfx,c=b.def.clips[key],age=next?all-firstMs:all;
  if(b.battleId!==state.battleId||!c||age>c.frames*(c.frameMs||60)){authoredBursts.splice(i,1);continue;}
  const h=authoredBodyHeight(b.target),at=b.spec.at||[0,.5];drawAuthoredVfxClip(ctx,b.def,key,age,b.target.x+at[0]*h*authoredFacing(b.target),b.target.y-h*at[1],h*(b.spec.scale||1));
 }
 for(const info of authoredActions){
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;if(info.battleId!==state.battleId)continue;
  const def=info.def,spec=info.spec,u=info.actor,victims=info.targets.map(getUnit).filter(Boolean);
  if(spec.cinematic?.sweep)drawAuthoredFlourishSweep(ctx,info,spec.cinematic.sweep,age);
  if(spec.cinematic?.strike)drawAuthoredFlourishStrikes(ctx,info,age,'over');
  if(spec.flutter||spec.cocoon)drawAuthoredButterflies(ctx,info,age);
  if(spec.cuts)drawAuthoredCuts(ctx,info,age);
  if(info.acting)drawAuthoredActingLayers(ctx,info,age,'over');
  // Nguyệt Diệp's opt-in staged rendering replaces only the old painted area; the native shake and timing still run.
  if(info.acting?.st?.replaceArea)continue;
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
 // hero.json projectile.anchor:"target" (Dạ Điệp, owner 03/12/2026: "đâu phải cận chiến đâu e"):
 // her slash is a thrown crescent, so it belongs ON the victim, never wrapped around the caster.
 // The clip still swoops in from her side for `flight` ms (200-300) to read as thrown, then the
 // impact clip owns the target for the rest of the window. Other heroes keep the old flight path.
 const targetAnchor=spec.projectile?.anchor==='target';
 if(targetAnchor&&victims.length){
  const pr=spec.projectile,f=authoredFacing(u),bh=authoredBodyHeight(u),fms=def.clips[pr.vfx]?.frameMs||10;
  const ms=Math.max(120,Number(pr.flight)||240),d0=bh*(Number(pr.approachPx)||.75),f0=Number(pr.startFrame)||0;
  for(let i=0;i<spec.hits.length;i++){
   const from=spec.hits[i]-ms;if(age<from||age>spec.hits[i])continue;
   const t=(info.plan&&spec.hitTargets?getUnit(info.plan[i].targets[0]):null)||victims[Math.min(i,victims.length-1)];if(!t)continue;
   const p=Math.max(0,Math.min(1,(age-from)/ms)),th=authoredBodyHeight(t);
   drawAuthoredVfxClip(ctx,def,pr.vfx,(f0+18*p)*fms,t.x-f*d0*(1-p),t.y-th*.5,th*(pr.scale||1),{mirror:f<0});
  }
 }
 const flights=spec.projectile&&!spec.projectile.passes&&!targetAnchor?(spec.hitTargets==='skip'?(info.plan?authoredSkipFlights(spec,info.plan):[]):spec.projectile.perTarget&&info.plan?spec.hits.map((h,i)=>({t:getUnit(info.plan[i].targets[0]),from:h-(Number(spec.projectile.flight)||400),to:h})):[{t:(spec.projectile.through&&victims.length?victims.slice().sort((a,b)=>Math.abs(b.x-u.x)-Math.abs(a.x-u.x))[0]:victims[0]),from:spec.release,to:spec.hits[0]}]):[];
  // projectile.echo (its size): from the first foe the shot hops on to the second one and lands on the second hit.
  if(spec.projectile?.echo&&victims[1]&&spec.hits.length>1&&spec.hitTargets!=='skip')flights.push({t:victims[1],src:victims[0],from:spec.hits[0],to:spec.hits[1]});
  for(const fl of flights)if(fl.t&&age>=fl.from&&age<=fl.to){
   const t=fl.t,p=Math.pow(Math.max(0,Math.min(1,(age-fl.from)/Math.max(1,fl.to-fl.from))),Number(spec.projectile.ease)||1); // ease > 1: it gathers speed
   const bh=authoredBodyHeight(u),th=authoredBodyHeight(t),f=authoredFacing(u);
   const hoverY=spec.hover?authoredHoverOffset(u,spec.hover,age,spec.recovery):0;
   const o=fl.src,sx=o?o.x:u.x+f*bh*spec.projectile.from[0],sy=o?o.y-authoredBodyHeight(o)*.5:u.y-hoverY-bh*spec.projectile.from[1],ex=t.x,ey=t.y-th*.5;
   // hero.json projectile.arc: 0 = straight line (owner 2026-10-24, Lăng Tiêu "1 đường thẳng bay về phía địch").
   // The runtime used to ignore it and always hop .25 body heights. `animate` plays the VFX clip along the flight
   // instead of freezing frame 0.
   const pr=spec.projectile,arcK=o===t?.55:Number.isFinite(Number(pr.arc))?Number(pr.arc):.25; // one foe left: the stone hops straight up and comes down on them again
   const x=sx+(ex-sx)*p,y=sy+(ey-sy)*p-bh*arcK*4*p*(1-p),dx=ex-sx,dy=ey-sy;
   const mirror=dx<0,angle=Math.atan2(dy-bh*arcK*4*(1-2*p),Math.abs(dx))*(mirror?-1:1);
   drawAuthoredVfxClip(ctx,def,pr.vfx,pr.animate?Math.max(0,age-fl.from):0,x,y,bh*(o?Number(pr.echo)||1:pr.scale||1),{mirror,rotate:spec.hitTargets==='skip'?angle*.22:angle}); // a skipping stone stays flat, it only tips along its hop
  }
  if(spec.area?.sweep&&info.sweep?.line){
   // area.sweep draw: summon beat (bird fades/scales in above the caster with a warm sigil, no full-screen flash),
   // then trail + 3-pose phoenix along the line; cream flash + hit tint as it passes each target. The burn
   // itself lives in authoredSweepBurns (drawAuthoredSweepBurns) so it outlives the cast.
   const a=spec.area,sw=a.sweep,L=info.sweep.line,p=(age-L.from)/Math.max(1,L.to-L.from);
   const h=Math.max(...info.sweep.hits.map(t=>{const x=getUnit(t.id);return x?authoredBodyHeight(x):120;}));
   const fly=def.clips[a.vfx],bs=Number(sw.scale)||1.25,mirror=L.dir<0,hiY=L.ay-h*1.45;
   for(const hT of info.sweep.hits){const t=getUnit(hT.id);if(!t)continue;const local=age-hT.at,th=authoredBodyHeight(t);
    if(local>=0&&local<=(Number(sw.tintMs)||100)*3){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55*(1-local/((Number(sw.tintMs)||100)*3));const g=ctx.createRadialGradient(t.x,t.y-th*.5,0,t.x,t.y-th*.5,th*.6);g.addColorStop(0,'rgba(255,120,60,1)');g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.fillRect(t.x-th*.6,t.y-th*1.1,th*1.2,th*1.2);ctx.restore();}
    if(local>=0&&def.clips[sw.impact])drawAuthoredVfxClip(ctx,def,sw.impact,local,t.x,hT.y,th*.7);
   }
   if(age>=L.summonFrom&&age<L.from+120){const q=Math.min(1,(age-L.summonFrom)/Math.max(1,L.from-L.summonFrom)),gl=age<L.from?q:1-(age-L.from)/120;
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.6*gl;const g=ctx.createRadialGradient(L.ax,L.ay,0,L.ax,L.ay,h*.75);g.addColorStop(0,'rgba(255,170,80,.9)');g.addColorStop(.6,'rgba(255,90,30,.35)');g.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=g;ctx.save();ctx.translate(L.ax,L.ay);ctx.scale(1,.32);ctx.translate(-L.ax,-L.ay);ctx.fillRect(L.ax-h,L.ay-h,h*2,h*2);ctx.restore();ctx.restore();
    if(fly&&age<L.from){const fr=Math.floor(age/(fly.frameMs||85))%fly.frames;authoredSprite(ctx,def,a.vfx,fr,L.ax,hiY,h*bs*(.55+.45*q)/fly.cellH,mirror,{alpha:q});}}
   if(p>=0&&p<=1){const e=Math.min(1,p/.2),k=e*e*(3-2*e),x=L.x0+(L.x1-L.x0)*p,bob=Math.sin(p*Math.PI*6)*h*.04,y=hiY+(L.y-hiY)*k+bob,xs=L.ax+(x-L.ax)*Math.min(1,p/.08);
    if(def.clips[sw.trail])drawAuthoredVfxClip(ctx,def,sw.trail,age-L.from,xs-L.dir*h*.15,y+h*.05,h*.55,{mirror,alpha:k});
    if(fly){const fr=Math.floor((age-L.from)/(fly.frameMs||85))%fly.frames;authoredSprite(ctx,def,a.vfx,fr,xs,y,h*bs/fly.cellH,mirror,{alpha:Math.min(1,.6+p*4)});}}
  }
  else if(spec.area?.drop?.center&&victims.length){const a=spec.area,c=def.clips[a.vfx],fm=c?.frameMs||60,dms=Number(a.drop.ms)||380,ff=a.drop.fallFrames||[0,0],land=Number(a.drop.landFrame)||0,local=age-spec.hits[0];
   if(c&&local>=-dms&&local<=(c.frames-land)*fm){const h=Math.max(...victims.map(authoredBodyHeight)),size=h*(a.scale||1),cx=victims.reduce((v,t)=>v+t.x,0)/victims.length,gy=victims.reduce((v,t)=>v+t.y,0)/victims.length-h*.5;
    if(local<0){const q=1+local/dms,fy=-size*.8+(gy+size*.8)*q*q;drawAuthoredVfxClip(ctx,def,a.vfx,(ff[0]+(ff[1]-ff[0])*q)*fm,cx,fy,size);}
    else drawAuthoredVfxClip(ctx,def,a.vfx,land*fm+local,cx,gy,size);}
  }
  else if(spec.area?.stage&&authoredStageOn(spec)&&victims.length){
   // area.stage: ONE signature event instead of the same clip on every victim (drawAuthoredStage).
   if(!info.stagePlan)info.stagePlan=authoredStagePlan(spec,u,victims,def.clips[spec.area.vfx]);
   drawAuthoredStage(ctx,info,age);
  }
  else if(spec.area?.drop&&info.plan){const a=spec.area,c=def.clips[a.vfx],fm=c?.frameMs||60,dms=Number(a.drop.ms)||380,ff=a.drop.fallFrames||[0,0],land=Number(a.drop.landFrame)||0;
   for(let i=0;i<spec.hits.length;i++){const local=age-spec.hits[i];if(!c||local<-dms||local>(c.frames-land)*fm)continue;
    for(const id of info.plan[i].targets){const t=getUnit(id);if(!t)continue;const h=authoredBodyHeight(t),size=h*(a.scale||1),gy=t.y-h*.5;
     if(local<0){const q=1+local/dms,fy=-size*.6+(gy+size*.6)*q*q;drawAuthoredVfxClip(ctx,def,a.vfx,(ff[0]+(ff[1]-ff[0])*q)*fm,t.x,fy,size);}
     else drawAuthoredVfxClip(ctx,def,a.vfx,land*fm+local,t.x,gy,size);}}
  }
  else if(spec.area?.rain&&spec.cinematic?.backdrop?.theme==='night-meteor'&&info.nightMeteorActive){ /* new two-pass meteor painter owns the visuals */ }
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
     // Owner 17/12/2026 ("e ko được dùng chớp trắng nữa", then "Làm cả 5" round 4): the snow-white landing burst
     // takes the ulti's element colour (cinematic.wash.color) instead of white, as the victim body flash does.
     const tint=spec.cinematic?.wash?.color;
     // A tinted silhouette is flat colour, so it lands small and see-through (the 18/12 recording showed solid blue blobs over the foes).
     if(tint)drawAuthoredTintedClip(ctx,def,r.impactVfx,local-m.fallMs,x,gy,h*m.scale*0.45,!!m.mirror,tint,0.32);
     else drawAuthoredVfxClip(ctx,def,r.impactVfx,local-m.fallMs,x,gy,h*m.scale*0.65,{mirror:m.mirror});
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
    // area.vfxAnchor:"target" (Dạ Điệp, owner 03/12/2026): the eye + butterfly vortex must sit INSIDE the
    // enemy formation, so centre it on their mean slot instead of the screen-fit clamp that dragged the
    // 1280-wide clip back over the caster. Other heroes keep the clamped placement.
    // area.anchor:"enemyTeam" (owner 03/12/2026, second pass "VFX phải nằm HẲN bên địch"): the hit plan can
    // target only part of the team, which put the eye between the two sides. Anchor on the mean slot of the
    // LIVING enemies instead, and let `offsetX` (world px) push the clip deeper into their half. Opt-in only.
    const teamAnchor=a.anchor==='enemyTeam';
    const foes=teamAnchor&&typeof units!=='undefined'?units.filter(t=>t&&t.team!==u.team&&t.hp>0):null;
    const pool=foes&&foes.length?foes:null;
    const cx0=pool?pool.reduce((v,t)=>v+t.x,0)/pool.length:(Math.min(...xs)+Math.max(...xs))/2;
    const cx=cx0+(Number(a.offsetX)||0);
    const onTarget=a.vfxAnchor==='target'||teamAnchor;
    const cy=onTarget?(pool?pool.reduce((v,t)=>v+t.y,0)/pool.length:ys.reduce((v,y)=>v+y,0)/ys.length):Math.min(...ys),c=def.clips[a.vfx],dur=c?c.frames*(c.frameMs||60):0;
    let f=age-spec.release;
    if(a.loop&&dur>0)f=f%dur;
    const hp=h*(a.heightFactor||a.scale||1);
    drawAuthoredVfxClip(ctx,def,a.vfx,f,onTarget?cx:authoredVfxFitX(def,a.vfx,cx,hp),cy-h*.5,hp,{mirror:u.team===TEAM_ENEMY});
   }else for(const t of victims){
    if(t.hp<=0&&!a.persistOnDefeat)continue;const h=authoredBodyHeight(t),hp=h*(a.scale||1);
    const ay=a.anchor==='ground'?authoredVfxGroundY(def,a.vfx,t.y,hp):t.y-h*.5;
    // Bite-anchored areas are painted by drawAuthoredBiteLayer (before drawEffects) so the bitten body can be
    // redrawn over the whole tiger instead of clipping the tiger at a hard edge.
    if(a.anchor==='bite')continue;
    if(a.white){ctx.save();ctx.filter='grayscale(1) brightness(1.25)';ctx.globalAlpha*=.85;}
    drawAuthoredVfxClip(ctx,def,a.vfx,age-spec.release,authoredVfxFitX(def,a.vfx,t.x,hp),ay,hp,{mirror:u.team===TEAM_ENEMY});
    if(a.white)ctx.restore();
    // cinematic.feel.bloom (opt-in): a second, larger additive pass of the same painted clip (glow layer).
    const bl=spec.cinematic?.feel?.bloom;if(bl){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=Number(bl.alpha)||.35;const bs=Number(bl.scale)||1.18;drawAuthoredVfxClip(ctx,def,a.vfx,age-spec.release,authoredVfxFitX(def,a.vfx,t.x,hp),ay+(bs-1)*hp*.5,hp*bs,{mirror:u.team===TEAM_ENEMY});ctx.restore();}
   }
  }
  if(spec.impact)for(const hit of spec.hits){
   const local=(age-hit)*(Number(spec.impact.rate)||1),c=def.clips[spec.impact.vfx];if(!c||local<0)continue;
   const edge=spec.impact.startFrame==null&&info.kind==='basic'&&AUTHORED_BASIC_IMPACT_START[def.slug]||0,sf=spec.impact.startFrame!=null?Number(spec.impact.startFrame)||0:edge;
   if(local>(c.frames-edge)*(c.frameMs||60))continue; // an edge start ends with the clip's last frame, it does not hold it
   const hitIdx=spec.hits.indexOf(hit),onto=info.plan&&spec.hitTargets?info.plan[hitIdx].targets.map(getUnit).filter(Boolean):victims;
   for(const t of onto){const h=authoredBodyHeight(t);drawAuthoredVfxClip(ctx,def,spec.impact.vfx,local+sf*(c.frameMs||60),t.x,t.y-h*.5,h*(spec.impact.scales?.[hitIdx]||spec.impact.scale||1));}
  }
 }
 if(typeof drawAuthoredVolleys==='function')drawAuthoredVolleys(ctx,time); // opt-in ultimate.volley (Thổ A)
 if(typeof drawAuthoredSpearTubes==='function')drawAuthoredSpearTubes(ctx,time); // opt-in ultimate.spearTube (Long Kỳ Lệnh Chủ)
 if(typeof drawAuthoredSpectacles==='function')drawAuthoredSpectacles(ctx,time);
 if(typeof drawAuthoredSurfOver==='function'&&authoredActions.size)drawAuthoredSurfOver(ctx,time);
 if(typeof drawAuthoredSceneOver==='function'&&authoredActions.size)drawAuthoredSceneOver(ctx,time);
 if(typeof drawAuthoredWheels==='function')drawAuthoredWheels(ctx,time);
 if(typeof authoredFeel!=='undefined'&&(authoredFeel.debris.length||authoredFeel.dust.length))drawAuthoredFeelFront(ctx,time);
}
// QA probe (read-only): Chỉ Diện's actual material draw counters, active/legacy and native hit anchors.
if(typeof window!=='undefined')window.__HV_CD_THEATRE_QA=()=>{const info=[...authoredActions].find(i=>i.start&&i.battleId===state.battleId&&i.def?.slug==='chi-dien-hon-su'&&i.kind==='ultimate');if(!info)return null;return {active:info.theatreActive===true,legacy:!!info.scene,visual:info.theatreVisual||null,paints:{...info.theatrePaints},flash:Math.max(0,...info.targets.map(id=>authoredFeel.knocks.get(id)?.flash||0)),stage:info.stagePlan?.hits?.map(H=>({id:H.id,at:H.at}))||[]};};
// QA probe (read-only): which authored action is in flight and at which step.
window.__HV_AUTHORED_QA=()=>({battleId:state.battleId,locked:state.locked,currentId:state.currentId,warm:window.__HV_AUTHORED_WARM||null,
 actions:[...authoredActions].map(i=>({actor:i.actor.id,kind:i.kind,stage:i.stage,age:i.start?Math.round(i.clock?vfxClockAge(i.clock,performance.now()-i.start):(performance.now()-i.start)*i.speed):0,targets:i.targets,...(i.preflight?{preflight:{...i.preflight}}:{}),...(i.spec?.cinematic?.spectacle?.kind==='judgement'?{judgement:{active:i.judgementActive===true,legacy:!!i.scene,rear:i.judgementRear||0,front:i.judgementFront||0,balance:i.judgementBalance||0}}:{})})),
 bursts:authoredBursts.map(b=>({hero:b.def.slug,vfx:b.spec.vfx,target:b.target.id,start:b.start})),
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
function cancelAuthoredHeroes(){if(!authoredActions)return;for(const i of authoredActions)i.abort.abort();authoredActions.clear();authoredMotions.clear();authoredBursts.length=0;authoredGhosts.clear();authoredPounceDust.length=0;authoredPounceFx.length=0;}
// ---- NYX đánh thêm + truy kích (owner 19/12/2026) --------------------------------------------------------------
// "có 50% xác xuất đánh thêm lần nữa" (anh chọn: đánh thường) and "atk hay ulti kết liễu địch sẽ liên kích sang tướng
// khác". The engine decides and resolves each follow-up strike (splus-mechanics nextAuthoredFollowUp /
// resolveAuthoredFollowUp); this only stages it with her own painted frames, before the cast finishes:
//  extra  the same foe again: her slash frames replay on the spot;
//  chain  truy kích: back to her own square, then the cú lướt dash onto the next foe, and slash. A chained kill
//         chains again (engine queue, at most 8).
// Opt-in: hero.json battle.actions.<kind>.followUp {extra?, chain?}: {frames:[a,b], strike, ms, hold, gap,
// shake, flash, knock, lift, label, chain: returnMs, homeMs, dashMs, dashFrames, cues:[{cue, at:'strike'|'dash', gain, accent}]}.
// Colours: host.col, never white.
// Skip (and reduced motion for the camera jolt) resolves the strikes with no drawing.
function authoredFollowFrame(m,now){
 const f=m&&m.follow;if(!f)return -1;
 const t=now-f.at;if(t<0||t>=f.ms+f.hold)return -1;
 const span=f.to-f.from+1;return t>=f.ms?f.to:Math.max(f.from,Math.min(f.to,f.from+Math.floor(t/Math.max(1,f.ms)*span)));
}
function authoredFollowLive(m,now){const f=m&&m.follow;return !!f&&now<f.at+f.ms+f.hold;}
function authoredFollowCue(info,s,wallAt){
 if(!s||!s.cue||typeof state==='undefined'||!state.sound||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 const gain=Number.isFinite(Number(s.gain))?Number(s.gain):undefined;
 if(s.accent)void window.HonVietSfx?.play(s.cue,{group:'combat',signal:info.abort?.signal,maxDelayMs:400,priority:.8,gain,
  accent:{before:AUTHORED_RHYTHM.before,after:AUTHORED_RHYTHM.after},sampleCue:'dominant',cuePerformanceMs:wallAt,cue:'follow-up'});
 else void window.HonVietSfx?.play(s.cue,{group:'combat',signal:info.abort?.signal,maxDelayMs:400,priority:.8,...(gain===undefined?{}:{gain})});
}
// Plays every queued follow-up. Returns false when the battle changed, else {moved} (she left her strike spot).
async function authoredRunFollowUps(info,cast,e,current){
 const cfg=info.spec&&info.spec.followUp,actor=info.actor,def=info.def,battleId=info.battleId;
 if(!cfg||!e||typeof e.nextAuthoredFollowUp!=='function'||typeof e.resolveAuthoredFollowUp!=='function')return {moved:false};
 // The action's motion stays alive (and keeps NYX on the front layer, authoredDrawPriority) for the whole follow-up
 // phase, also while she runs home and dashes out between strikes; a short basic would otherwise expire under her.
 const motion=authoredMotions.get(actor.id);
 if(motion)motion.followActive=true;
 try{
 let moved=false;
 for(let n=0;n<8;n++){
  const f=e.nextAuthoredFollowUp(actor.id,cast.castId);if(!f)break;
  const c=cfg[f.type],target=getUnit(f.targetId);
  const skipping=typeof __hvIsSkipping==='function'&&__hvIsSkipping();
  if(!c||!target||skipping||!Array.isArray(c.frames)){e.resolveAuthoredFollowUp(actor.id,cast.castId);authoredHeldRelease();updateTeamCounters();splusStateView();continue;}
  const sp=Math.max(.2,authoredSpeed()),ms=x=>Math.max(0,Number(x)||0)/sp,reduced=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
  if(!await sleepVisualMilliseconds(ms(c.gap),battleId)||!current())return false;
  if(motion&&authoredMotions.get(actor.id)!==motion&&!authoredMotions.has(actor.id))authoredMotions.set(actor.id,motion);
  const col=authoredDashTint(def,0),mo=authoredMotions.get(actor.id);
  if(f.type==='chain'){
   // Truy kích (owner 19/12/2026 "nhân vật trở lại vị trí rồi mới lại lao lên địch đánh tiếp"): she steps back to her
   // own square first, then the cú lướt dash carries her onto the next foe.
   const home=info.followHome||actor.homeAnchor;
   if(home&&Number.isFinite(home.x)&&(Math.abs(actor.x-home.x)>3||Math.abs(actor.y-home.y)>3)){
    if(!await tweenUnit(actor,home.x,home.y,Math.max(90,Number(c.returnMs)||200),battleId)||!current())return false;
    if(info.blink)info.blink.anchor={x:home.x,y:home.y};
    if(!await sleepVisualMilliseconds(ms(c.homeMs),battleId)||!current())return false;
   }
   const anchor=authoredMeleeAnchor(actor,target,{distanceBodies:Number(c.distanceBodies)||0.45}),dashMs=Math.max(120,Number(c.dashMs)||240);
   const now=performance.now();
   for(const s of (c.cues||[]))if(s.at==='dash')authoredFollowCue(info,s,now);
   if(mo&&Array.isArray(c.dashFrames))mo.follow={at:now,from:Number(c.dashFrames[0])||0,to:Number(c.dashFrames[1])||0,ms:dashMs/sp,hold:dashMs/sp};
   if(!await authoredDashTween(actor,anchor,dashMs,battleId,def)||!current())return false;
   moved=true;if(info.blink)info.blink.anchor={x:anchor.x,y:anchor.y};
  }
  if(c.label&&typeof addFloater==='function')addFloater(actor,String(c.label),authoredDashTint(def,.3).hex,true);
  const a=Number(c.frames[0])||0,b=Math.max(a,Number(c.frames[1])||a),strike=Math.max(a,Math.min(b,Number(c.strike)||a));
  const playMs=Math.max(1,ms(c.ms)),holdMs=ms(c.hold),strikeIn=playMs*(strike-a)/(b-a+1);
  const at=performance.now();
  if(mo)mo.follow={at,from:a,to:b,ms:playMs,hold:holdMs};
  for(const s of (c.cues||[]))if(s.at!=='dash')authoredFollowCue(info,s,at+strikeIn);
  if(!await sleepVisualMilliseconds(strikeIn,battleId)||!current())return false;
  const res=e.resolveAuthoredFollowUp(actor.id,cast.castId);
  authoredHeldRelease(); // a follow-up is one strike: what it kills falls on it
  if(res&&res.ok){
   const h=authoredBodyHeight(target),dir=target.x>=actor.x?1:-1;
   authoredFeel.knocks.set(target.id,{at:performance.now(),dir,h,flash:Number(c.flash)||0,flashMs:140,knock:(Number(c.knock)||0)*h,lift:(Number(c.lift)||0)*h,
    delay:0,knockMs:90,recoverMs:300,battleId:state.battleId,color:col.hex});
   const j=Number(c.shake)||0,cv=j&&!reduced?document.querySelector('canvas'):null;
   if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${j}px,${-j*.6}px)`},{transform:`translate(${-j*.8}px,${j*.5}px)`},{transform:'translate(0,0)'}],{duration:170,easing:'ease-out'});
   if(!reduced&&Number(c.stop)>0&&typeof battleHitStopUntil!=='undefined')battleHitStopUntil=Math.max(battleHitStopUntil,performance.now()+Number(c.stop));
  }
  updateTeamCounters();splusStateView();
  if(!await sleepVisualMilliseconds(Math.max(0,playMs+holdMs-strikeIn),battleId)||!current())return false;
 }
 return {moved};
 }finally{if(motion){motion.followActive=false;}}
}
// ---- Cưỡi Mây Quật Bút (Khaos basic, owner 23/12/2026 chose it from three concepts; opt-in: actions.<kind>.surf) ------
// He leans back while the ink of his cloud gathers behind him, a wave throws him across the ring and the giant brush comes
// down on the foe; the ink crowns round the victim, he lies there a moment, chin in hand, then drifts home. All ink is
// painted ahead of time (scripts/hero/khaos-surf/bake.mjs): the game only blits. surf = {go,top,rest,home (action ms), frames:
// [[ms, clip, drawing]...], tips: [[drawing, x, y]...] (brush head in the fall-die cell), px: {clip: px per body height}, vfx}.
// The unit itself moves (HUD, foot shadow and numbers follow); it is stepped from the paint clock, so the hit-stop holds
// him in the air too. Damage, target, ink stacks and every marker stay the domain's.
function authoredSurfPlan(info){
 const s=info.spec.surf,u=info.actor,t=getUnit(info.targets[0]);if(!s||!t)return null;
 // how high the wave carries him: .92 body heights, less when the foe stands near the top of the screen, so his head stays in view
 const h=authoredBodyHeight(u),up=Math.min(.92,Math.max(.4,(t.y-authoredVisibleWorldRect().t)/h-1.2));
 return {s,up,hit:info.spec.hits[0],home:{x:u.x,y:u.y},to:{x:t.x,y:t.y},targetId:t.id,dir:t.x>=u.x?1:-1,h};
}
// Pure: where he is at `age`. {x,y} on the floor, lift above it.
function authoredSurfAt(p,age){
 const s=p.s,h=p.h,d=p.dir,D=p.to.x-p.home.x-d*h*(Number(s.reach)||.98),Y=p.to.y-p.home.y,sg=(a,b)=>Math.min(1,Math.max(0,(age-a)/(b-a))),sm=authoredFeelSm,back=-d*h*.335;
 let x=0,y=0,lift=0;
 if(age<s.go){const q=sm(sg(120,460));x=-d*h*(.30*q+.035*sg(460,s.go));lift=-h*.035*q;}
 else if(age<p.hit){const q=sg(s.go,s.top),k=sg(s.top,p.hit),e=q<1?q*q*(1.9-.9*q):1;x=back+(D*.97-back)*e+D*.03*k;y=Y*e;lift=-h*.035*(1-e)+h*p.up*Math.pow(Math.sin(Math.PI*.5*q),1.5)*(1-k*k*k);}
 else if(age<s.rest+120){const T=age-p.hit;x=D-d*h*.05*sm(T/220-.18);y=Y;lift=h*.075*Math.abs(Math.sin(T*.0135))*Math.exp(-T/150);}
 else{const q=sg(s.rest+120,s.home),e=q<.5?4*q*q*q:1-Math.pow(2-2*q,3)/2;x=(D-d*h*.05)*(1-e);y=Y*(1-e);lift=h*.05*Math.sin(Math.PI*q);}
 return {x:p.home.x+x,y:p.home.y+y,lift};
}
function authoredSurfPose(s,age){let f=s.frames[0];for(const k of s.frames){if(age<k[0])break;f=k;}return f;}
function authoredSurfLive(info){return !!(info&&info.surf&&info.start&&info.battleId===state.battleId);}
function authoredSurfHome(info){const p=info&&info.surf;if(p&&info.battleId===state.battleId){info.actor.x=p.home.x;info.actor.y=p.home.y;}}
// Start of every paint: step the units, lean the camera in, paint what lies on the floor.
function drawAuthoredSurfUnder(ctx,time){
 for(const info of authoredActions){
  if(!authoredSurfLive(info))continue;
  const p=info.surf,s=p.s,age=vfxClockAge(info.clock,time-info.start),u=info.actor,at=authoredSurfAt(p,age),h=p.h,d=p.dir;
  u.x=at.x;u.y=at.y;p.lift=at.lift;p.age=age;
  const lv=(a,b)=>authoredFeelSm((age-a)/(b-a));
  if(typeof cameraZoom!=='undefined'&&!authoredFeelReduced()){
   const z=(.05*lv(150,s.go)+.035*lv(s.go,s.top))*(1-lv(s.rest+60,s.home-100))+(age>p.hit?.06*Math.exp(-(age-p.hit)/130):0);
   if(z>.002){const k=lv(s.go,s.top)*(1-lv(s.rest+60,s.home-100));cameraFocus={x:p.home.x+(p.to.x-p.home.x)*k*.9,y:p.home.y+(p.to.y-p.home.y)*k-h*.5};cameraZoom=Math.max(cameraZoom,z);}
  }
  const dim=.2*lv(200,s.go)*(1-lv(p.hit+120,p.hit+520));
  if(dim>.005){ctx.save();ctx.fillStyle=`rgba(10,8,18,${dim.toFixed(3)})`;ctx.fillRect(-200,-200,WORLD.width+400,WORLD.height+400);ctx.restore();}
  // wet track of the wave, drawn out behind him (the whole stroke, so its ends stay brushed)
  const tk=info.def.clips[s.vfx.track],im=tk&&authoredPage(info.def,s.vfx.track,0),ta=.72*(1-lv(p.hit+350,p.hit+900)),tp=Math.min(1,Math.max(0,(age-s.go)/(s.top+30-s.go)));
  if(im&&authoredReady(im)&&ta>.01&&tp>0){
   const x0=p.home.x-d*h*.3,y0=p.home.y,dx=p.to.x-d*h*.35-x0,dy=p.to.y-y0,len=Math.hypot(dx,dy),th=tk.cellH*h/(Number(s.px?.[s.vfx.track])||120);
   ctx.save();ctx.globalAlpha=ta;ctx.translate(x0,y0);ctx.rotate(Math.atan2(dy,dx));ctx.drawImage(im,0,0,tk.cellW,tk.cellH,0,-th/2,len*tp,th);ctx.restore();
  }
  if(age>p.hit){
   const T=age-p.hit,g=authoredUltEase(T/170),a=authoredFeelSm(T/70)*(1-authoredFeelSm((T-550)/550));
   if(a>.01)authoredSurfBlit(ctx,info,s.vfx.stain,0,p.to.x,p.to.y,a,{k:Math.max(.05,g)});
   authoredSurfCrown(ctx,info,s.vfx.crownBack,age);
  }
 }
}
// One baked cell. o: k size factor, rot (radians), flat {sx,sy}
function authoredSurfBlit(ctx,info,key,frame,x,y,alpha,o={}){
 const def=info.def,c=def.clips[key];if(!c)return false;
 const im=authoredPage(def,key,0);if(!authoredReady(im))return false;
 const f=Math.max(0,Math.min(c.frames-1,Math.floor(frame))),cols=c.pages[0].cols,k=info.surf.h/(Number(info.surf.s.px?.[key])||170)*(o.k||1);
 ctx.save();ctx.globalAlpha*=Math.min(1,Math.max(0,alpha));ctx.translate(x,y);ctx.scale(info.surf.dir*k*(o.sx||1),k*(o.sy||1));if(o.rot)ctx.rotate(o.rot);
 ctx.drawImage(im,f%cols*c.cellW,Math.floor(f/cols)*c.cellH,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);ctx.restore();return true;
}
function authoredSurfCrown(ctx,info,key,age){
 const p=info.surf,c=info.def.clips[key],T=age-p.hit;if(!c||T<0||T>=c.frames*c.frameMs)return;
 authoredSurfBlit(ctx,info,key,T/c.frameMs,p.to.x,p.to.y,1);
}
// His body, painted over the roster: he crosses the whole ring. The HUD is drawn in his turn (drawAuthoredHero).
function drawAuthoredSurfBody(ctx,info){
 const p=info.surf,u=info.actor,m=authoredMotions.get(u.id);if(!m||m.surf!==info||u.hp<=0)return null;
 const f=authoredSurfPose(p.s,p.age),y=u.y-p.lift;m.lastFrame=f[2];m.lastKind=f[1];
 if(!authoredSprite(ctx,info.def,f[1],f[2],u.x,y,authoredScale(u)*authoredClipFix(info.def,f[1]),u.team===TEAM_ENEMY))
  authoredSprite(ctx,info.def,'idle',0,u.x,y,authoredScale(u)*authoredClipFix(info.def,'idle'),u.team===TEAM_ENEMY);
 return f;
}
function drawAuthoredSurfOver(ctx,time){
 for(const info of authoredActions){
  if(!authoredSurfLive(info)||info.surf.age==null)continue;
  const p=info.surf,s=p.s,age=p.age,h=p.h,d=p.dir,u=info.actor,V=s.vfx,clips=info.def.clips,R=(i,n)=>{const v=Math.sin(i*127.1+n*311.7+17.3)*43758.5453;return v-Math.floor(v);};
  // the drop sprite flies head first along (vx,vy)
  const drop=(x,y,vx,vy,size,a=1)=>authoredSurfBlit(ctx,info,V.drop,0,x,y,a,{k:size,rot:Math.atan2(vy,vx*d)});
  const gc=clips[V.gather],wc=clips[V.wave],gy=u.y-h*.03;
  if(gc&&age>=s.gatherAt&&age<s.waveAt)authoredSurfBlit(ctx,info,V.gather,(age-s.gatherAt)/gc.frameMs,u.x,gy,1);
  if(wc&&age>=s.waveAt&&age<p.hit)authoredSurfBlit(ctx,info,V.wave,(age-s.waveAt)/wc.frameMs,u.x,gy,1,{sy:(.1+p.up)/1.02});
  if(age>s.go&&age<p.hit+300)for(let i=0;i<20;i++){ // spray torn off the back of the wave
   const t0=s.go+i*18,q=(age-t0)/430;if(q<=0||q>=1)continue;
   const P=authoredSurfAt(p,t0),x=P.x-d*h*(.35+.5*R(i,2)+.3*q),y=P.y-P.lift-h*.05-h*(.25+.5*R(i,3))*Math.sin(Math.PI*Math.min(1,q*.8))+h*.75*q*q;
   if(y<u.y+4)drop(x,y,-d*.8,-.6+2*q,(.30+.5*R(i,4))*(1-q*.6));
  }
  const pose=authoredSurfPose(s,age),tip=pose[1]==='fall-die'?s.tips.find(t=>t[0]===pose[2]):null;
  if(tip&&age>420&&age<s.top+60){ // ink wells up in the raised brush head: the hammer gets its weight
   const c=clips['fall-die'],sc=authoredScale(u)*authoredClipFix(info.def,'fall-die'),bx=u.x+d*(tip[1]-c.pivot)*sc,by=u.y-p.lift+(tip[2]-c.foot)*sc,g=authoredFeelSm((age-430)/(s.go-390))*(1-Math.min(1,Math.max(0,(age-s.top-20)/40)));
   p.blob={bx,by,g,f:Math.floor(age/90)%6};
   if(age<s.go+60)for(let i=0;i<14;i++){const q=(age-430-i*20)/190;if(q<=0||q>=1)continue;const a=R(i,1)*6.28+q*2.6,r=h*.42*(1-q*q*q);drop(bx+Math.cos(a)*r,by+Math.sin(a)*r,-Math.sin(a),Math.cos(a),.36);}
  }else p.blob=null;
  drawAuthoredSurfBody(ctx,info);
  if(p.blob&&p.blob.g>.05)authoredSurfBlit(ctx,info,V.blob,p.blob.f,p.blob.bx,p.blob.by,1,{k:p.blob.g});
  // the swing: a broad wet arc, opened by a wedge while the brush falls, closed the same way as it dries
  const ac=clips[V.arc],a0=s.top+22;
  if(ac&&age>a0&&age<p.hit+330){
   const q=authoredUltEase((age-a0)/(p.hit-8-a0)),w=Math.min(1,Math.max(0,(age-p.hit-50)/280)),A=-2.15+2.2*w*w*w,B=-2.05+2.36*q,al=1-authoredFeelSm((age-p.hit-140)/190),L=age<p.hit?authoredSurfAt(p,age):{x:p.to.x-d*h*(Number(s.reach)||.98),y:p.to.y,lift:0},cx=L.x-d*h*.06,cy=L.y-L.lift-h*.4;
   if(B>A&&al>.01){
    // both ends are brush tips: across the band (.62 to 1.22 body heights) the bristles start and stop at their own angle
    ctx.save();ctx.beginPath();const at2=(r,a)=>ctx.lineTo(cx+d*Math.cos(a)*h*r,cy+Math.sin(a)*h*r),end=(i,s)=>{const v=i/12;return s*Math.pow(Math.abs(v-.55)*1.9,2)*.55+.10*R(i,41);},lead=q<1?1:0;
    const lo=i=>A+(w>0?end(i,1)*Math.min(1,w*5):0),hi=i=>Math.max(lo(i),B-lead*end(i,1)),span=(r,a,b)=>{for(let n=1;n<=10;n++)at2(r,a+(b-a)*n/10);};
    for(let i=0;i<=12;i++)at2(.62+.05*i,lo(i));
    span(1.22,lo(12),hi(12));for(let i=11;i>=0;i--)at2(.62+.05*i,hi(i));span(.62,hi(0),lo(0));
    ctx.closePath();ctx.clip();authoredSurfBlit(ctx,info,V.arc,0,cx,cy,al);ctx.restore();}
  }
  authoredSurfCrown(ctx,info,V.crownFront,age);
  for(let i=0;i<12;i++){ // drips on the slow way home
   const t0=s.rest+150+i*46,q=(age-t0)/1000;if(q<0||q>.34)continue;
   const P=authoredSurfAt(p,t0);drop(P.x+d*h*(R(i,2)-.5)*.9,P.y-P.lift-h*.05+h*4*q*q,0,1,.34);
  }
 }
}
// Victim under the blow: pressed flat, then the spring. {sx,sy,sk,dx} about its feet, or null.
function authoredSurfPress(u){
 if(typeof authoredActions==='undefined'||!authoredActions||authoredFeelReduced())return null;
 for(const info of authoredActions){
  const p=info.surf;if(!authoredSurfLive(info)||p.targetId!==u.id||p.age==null||!p.struck)continue;
  if(authoredFeel.knocks.get(u.id)?.dodge)return null; // he slipped the blow
  const T=p.age-p.hit;if(T<0||T>560)continue;
  const k=T<16?1:Math.exp(-(T-16)/150)*Math.cos((T-16)/74),l=Math.exp(-T/210);
  return {sx:1+.24*k,sy:1-.3*k,sk:-p.dir*.1*l*(1-Math.max(0,k)),dx:p.dir*p.h*.05*l};
 }
 return null;
}
// On the hit marker: the camera drops with the brush (down first, then a small rebound). Off under reduced motion.
function authoredSurfImpact(info){
 const p=info.surf;if(!p)return;const t=getUnit(p.targetId);p.struck=!!t;
 const j=Number(p.s.shake)||0,cv=j&&!authoredFeelReduced()&&!authoredFlourishSkip()?document.querySelector('canvas'):null;
 if(cv&&cv.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${(p.dir*j*.2).toFixed(1)}px,${j}px)`},{transform:`translate(0px,${(-j*.5).toFixed(1)}px)`},{transform:`translate(0px,${(j*.22).toFixed(1)}px)`},{transform:'translate(0,0)'}],{duration:260,easing:'ease-out'});
}
// ---- painted basic-attack scenes (owner 23/12/2026: every hero gets a basic of his own, painted, "chỉ làm atk thôi") ----
// opt-in: actions.basic.scene = {src, vfx, dim, shake, ...}. The whole scene is painted ahead of time by
// scripts/hero/atk-scene/bake.mjs: strokes as pieces of one atlas, plus a timeline of stamps, lights and particles. The game
// only blits. Concept space: caster's feet at (400,520), foe's feet at (880,520), a body is 190 high. Drawings hang on the
// caster (C), on the foe (T) or stretch between the two (X), so any two seats and both sides work. Damage, targets and
// markers stay the domain's; a second marker replays the blow on its own target.
const authoredSceneStore=new Map();
function authoredSceneData(src){
 let e=authoredSceneStore.get(src);if(e)return e;e={ready:false,failed:false,data:null};authoredSceneStore.set(src,e);
 e.promise=fetch(src).then(r=>{if(!r.ok)throw new Error('scene '+r.status);return r.json();}).then(d=>{e.data=authoredSceneIndex(d);e.ready=true;}).catch(()=>{e.failed=true;authoredSceneStore.delete(src);});
 return e;
}
// Samples come as [grid index, ...values]: spread them out so a lookup is one array read.
function authoredSceneIndex(d){
 const dense=s=>{const o=[];for(const v of s||[])o[v[0]]=v;return o;};
 for(const t of d.tracks)t.s=dense(t.s);for(const p of d.parts)p.a=dense(p.a);
 d.layers={under:{},back:{},mid:{},over:{}};
 const at=(l,an)=>d.layers[l][an]||(d.layers[l][an]={tracks:[],cells:[],parts:[]});
 for(const t of d.tracks)at(t.l,t.an.replace(/[~+]/,'')).tracks.push(t);
 for(const p of d.parts)at(p.l,p.an.replace(/[~+]/,'')).parts.push(p);
 for(const [k,f] of Object.entries(d.cells)){const [l,an]=k.split('|'),slow=an.endsWith('~');at(l,an.replace(/[~+]/,'')).cells.push({slow,f});}
 return d;
}
function authoredSceneConcept(d,age){const w=d.warp;if(age<=0)return 0;for(let i=1;i<w.length;i++)if(age<=w[i][1])return w[i-1][0]+(w[i][0]-w[i-1][0])*(age-w[i-1][1])/(w[i][1]-w[i-1][1]);return w[w.length-1][0];}
function authoredScenePlan(info){
 const s=info.spec.scene,e=s&&authoredSceneData(s.src),u=info.actor,t=getUnit(info.targets[0]);if(!e||!e.ready||!t)return null;
 const d=e.data,far=(d.pos||[]).some(p=>Math.abs(p[0])>150),h=authoredBodyHeight(u),others=[];
 (info.plan||[]).forEach((st,i)=>{if(i&&st&&info.spec.hits[i]!=null)for(const id of st.targets){const v=getUnit(id);if(v&&v.id!==t.id)others.push({id:v.id,x:v.x,y:v.y,by:info.spec.hits[i]-info.spec.hits[0]});}});
 // a wide volley lands on everyone with the one marker
 if((info.plan||[]).length<=1)for(const id of info.targets.slice(1)){const v=getUnit(id);if(v)others.push({id:v.id,x:v.x,y:v.y,by:0});}
 // a phone that already paints slowly drops the wide glows and half of the sparks; the drawings stay
 const lite=typeof __hvPaintGapMs!=='undefined'&&__hvPaintGapMs>26;
 return {s,d,far,h,lite,k:h/d.h,home:{x:u.x,y:u.y},to:{x:t.x,y:t.y},targetId:t.id,others,dir:t.x>=u.x?1:-1,age:null,struck:new Set()};
}
function authoredSceneLive(info){return !!(info&&info.scenic&&info.start&&info.battleId===state.battleId);}
function authoredSceneHome(info){const p=info&&info.scenic;if(p&&info.battleId===state.battleId){info.actor.x=p.home.x;info.actor.y=p.home.y;}}
// {x,y,rot,sx,sy} of the body, concept units, eased between the 30 Hz samples
function authoredScenePos(d,age){
 if(!d.pos)return null;const f=Math.max(0,Math.min(d.pos.length-1,age/d.g)),i=Math.floor(f),a=d.pos[i],b=d.pos[i+1]||a,q=f-i;return a.map((v,j)=>v+(b[j]-v)*q);
}
// concept point -> world. o = seat of the drawing: {x,y} for a rigid one, null for one stretched between the two bodies
function authoredScenePoint(p,an,x,y,seat){
 if(an==='X'){const q=(x-400)/p.d.reach;return [p.home.x+q*(p.to.x-p.home.x),p.home.y+Math.min(1,Math.max(0,q))*(p.to.y-p.home.y)+(y-520)*p.k];}
 const s=seat||(an==='C'?p.home:p.to);return [s.x+(x-(an==='C'?400:880))*p.k*p.dir,s.y+(y-520)*p.k];
}
// Start of every paint: step the body, lean the camera in, darken the ring, paint the floor.
function drawAuthoredSceneUnder(ctx,time){
 for(const info of authoredActions){
  if(!authoredSceneLive(info))continue;
  const p=info.scenic,d=p.d,age=vfxClockAge(info.clock,time-info.start),u=info.actor,q=authoredScenePos(d,age);p.age=age;p.lift=0;p.pose=q;
  if(q){const f=q[0]/d.reach;u.x=p.far?p.home.x+f*(p.to.x-p.home.x):p.home.x+q[0]*p.k*p.dir;u.y=p.home.y+(p.far?Math.max(0,f)*(p.to.y-p.home.y):0);p.lift=-q[1]*p.k;}
  const hit=info.spec.hits[0],lv=(a,b)=>authoredFeelSm((age-a)/(b-a));
  if(typeof cameraZoom!=='undefined'&&!authoredFeelReduced()){
   const z=.055*lv(120,hit)*(1-lv(hit+380,d.total-150))+(age>hit?.05*Math.exp(-(age-hit)/120):0);
   if(z>.002){const k=.75*lv(150,hit)*(1-lv(hit+380,d.total-150));cameraFocus={x:p.home.x+(p.to.x-p.home.x)*k,y:p.home.y+(p.to.y-p.home.y)*k-p.h*.6};cameraZoom=Math.max(cameraZoom,z);}
  }
  authoredSceneLayer(ctx,info,'under');
 }
}
// Behind the foe, called right before he is painted.
function drawAuthoredSceneBack(ctx,u){for(const info of authoredActions)if(authoredSceneLive(info)&&info.scenic.age!=null&&info.scenic.targetId===u.id)authoredSceneLayer(ctx,info,'back');}
function drawAuthoredSceneOver(ctx,time){
 for(const info of authoredActions){
  if(!authoredSceneLive(info)||info.scenic.age==null)continue;
  if(info.scenic.far){authoredSceneLayer(ctx,info,'mid');drawAuthoredSceneBody(ctx,info);}
  authoredSceneLayer(ctx,info,'over');
 }
}
function authoredScenePose(d,age){let f=d.frames[0];for(const k of d.frames){if(age<k[0])break;f=k;}return f;}
function drawAuthoredSceneBody(ctx,info){
 const p=info.scenic,u=info.actor,m=authoredMotions.get(u.id);if(!m||m.scenic!==info||u.hp<=0)return;
 const def=info.def,f=authoredScenePose(p.d,p.age),clip=def.clips[f[1]]?f[1]:'idle',c=def.clips[clip],sc=authoredScale(u)*authoredClipFix(def,clip),mirror=u.team===TEAM_ENEMY,q=p.pose,cut=f[3];
 m.lastFrame=f[2];m.lastKind=clip;ctx.save();ctx.translate(u.x,u.y-p.lift);
 if(q&&q[2]){ctx.translate(0,-p.h*.45);ctx.rotate(q[2]*p.dir);ctx.translate(0,p.h*.45);}
 if(q)ctx.scale(q[3],q[4]);
 if(cut){ // keep only the part of the cell that is his body (a drawing's own dust or smear stays out)
  const s=mirror?-sc:sc,X=v=>(v-c.pivot)*s,Y=v=>(v-c.foot)*sc,x0=cut.x0||0,x1=cut.x1||c.cellW,y0=cut.y0||0,y1=cut.y1||c.cellH;
  ctx.beginPath();ctx.rect(X(x0),Y(y0),(x1-x0)*s,(y1-y0)*sc);
  for(const e of cut.er||[]){e.forEach((v,i)=>i?ctx.lineTo(X(v[0]),Y(v[1])):ctx.moveTo(X(v[0]),Y(v[1])));ctx.closePath();}
  ctx.clip('evenodd');
 }
 if(!authoredSprite(ctx,def,clip,f[2],0,0,sc,mirror))authoredSprite(ctx,def,'idle',0,0,0,authoredScale(u)*authoredClipFix(def,'idle'),mirror);
 ctx.restore();
}
const authoredSceneGlows=new Map();
// soft round light (kind 'l') or a tapered streak (kind 's'), one small canvas per colour
function authoredSceneSprite(kind,col){
 const key=kind+col;let im=authoredSceneGlows.get(key);if(im)return im;
 im=document.createElement('canvas');const w=im.width=kind==='l'?96:64,h=im.height=kind==='l'?96:16,g=im.getContext('2d');
 if(kind==='l'){const r=g.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,`rgba(${col},1)`);r.addColorStop(.3,`rgba(${col},.5)`);r.addColorStop(.65,`rgba(${col},.13)`);r.addColorStop(1,`rgba(${col},0)`);g.fillStyle=r;g.fillRect(0,0,96,96);}
 else{const [edge,core]=col.split('/');for(const [c,s] of [[edge,1],[core,.5]]){const r=g.createLinearGradient(0,0,w,0);r.addColorStop(0,`rgba(${c},0)`);r.addColorStop(.75,`rgba(${c},.9)`);r.addColorStop(1,`rgba(${c},.2)`);g.fillStyle=r;g.beginPath();g.moveTo(0,h/2);g.quadraticCurveTo(w*.7,h/2-h*.55*s,w-2,h/2-h*.12*s);g.quadraticCurveTo(w,h/2,w-2,h/2+h*.12*s);g.quadraticCurveTo(w*.7,h/2+h*.55*s,0,h/2);g.fill();}}
 authoredSceneGlows.set(key,im);return im;
}
function authoredSceneLayer(ctx,info,layer){
 const p=info.scenic,L=p.d.layers[layer];
 for(const an of ['T','C','X'])if(L[an])authoredScenePaint(ctx,info,layer,an,L[an],p.age,null);
 if(L.T&&layer!=='back'&&p.d.echo!=null)for(const o of p.others){const age=p.age-o.by;if(authoredSceneConcept(p.d,age)>=p.d.echo)authoredScenePaint(ctx,info,layer,'T',L.T,age,o);}
}
function authoredScenePaint(ctx,info,layer,an,G,age,seat){
 const p=info.scenic,d=p.d,k=p.k,dir=p.dir,fi=age/d.g,i0=Math.floor(fi),q=fi-i0,im=authoredPage(info.def,p.s.vfx,0),ok=authoredReady(im);if(age<0||age>d.total)return;
 const light=(col,x,y,r,a,sq)=>{if(a<=.004)return;const w=authoredScenePoint(p,an,x,y,seat);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,a);ctx.drawImage(authoredSceneSprite('l',col),w[0]-r*k,w[1]-r*k*sq,2*r*k,2*r*k*sq);};
 ctx.save();const base=ctx.globalAlpha;
 for(const t of G.tracks){
  const a=t.s[i0];if(!a)continue;const b=t.s[i0+1]||a,v=j=>a[j]+(b[j]-a[j])*q;
  if(t.k==='D'){if(seat)continue;const al=v(1)*(p.s.dim??.62);if(al>.004){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=base*Math.min(1,al);ctx.fillStyle=t.n;ctx.fillRect(-200,-200,WORLD.width+400,WORLD.height+400);}}
  else if(t.k==='F'){if(!authoredFeelReduced())light([1,3,5].map(i=>parseInt(t.n.slice(i,i+2),16)).join(),880,430,620,v(1)*.8,1);}
  else if(t.k==='L'){if(!(p.lite&&a[3]>240))light(t.n,v(1),v(2),v(3),v(4),v(5));}
  else{ // stamp
   const c=d.stamps[a[1]];if(!c||!ok)continue;const w=authoredScenePoint(p,an,v(2),v(3),seat),al=v(7);if(al<=.004)continue;
   ctx.save();ctx.globalCompositeOperation=t.k==='S+'?'lighter':'source-over';ctx.globalAlpha=base*Math.min(1,al);ctx.translate(w[0],w[1]);ctx.scale(dir*k,k);ctx.rotate(v(4));ctx.scale(v(5)/c[6],v(6)/c[6]);
   if(a.length>8&&t.n==='tiger'&&al>.3){const n=14,s=c[2]/n;for(let i=0;i<n;i++)ctx.drawImage(im,c[0]+s*i,c[1],s,c[3],s*i-c[4],-c[5]+c[6]*a[8]*Math.sin(v(9)+i/n*4.4),s+.6,c[3]);}
   else ctx.drawImage(im,c[0],c[1],c[2],c[3],-c[4],-c[5],c[2],c[3]);
   ctx.restore();
  }
 }
 if(ok&&G.cells.length){
  ctx.save();const s=seat||(an==='C'?p.home:p.to);
  if(an==='X'){ctx.translate(p.home.x,p.home.y);ctx.transform((p.to.x-p.home.x)/d.reach,(p.to.y-p.home.y)/d.reach,0,k,0,0);ctx.translate(-400,-520);}
  else{ctx.translate(s.x,s.y);ctx.scale(dir*k,k);ctx.translate(an==='C'?-400:-880,-520);}
  let j=0;while(j+1<d.ft.length&&d.ft[j+1]<=age)j++;
  const draw=(cells,a)=>{if(!cells||a<=.01)return;for(const c of cells){if(c[8]&&p.lite)continue;ctx.globalCompositeOperation=c[8]?'lighter':'source-over';ctx.globalAlpha=base*a;ctx.drawImage(im,c[0],c[1],c[2],c[3],c[4],c[5],c[6],c[7]);}};
  for(const g of G.cells){
   const st=g.slow?3:1,a=g.slow?j-j%3:j,b=Math.min(d.ft.length-1,a+st),w=(g.slow||age>=d.calm)&&b>a?Math.min(1,(age-d.ft[a])/(d.ft[b]-d.ft[a])):0;
   draw(g.f[a],1-w);if(w)draw(g.f[b],w);
  }
  ctx.restore();
 }
 if(G.parts.length){
  const R=(i,s)=>{const v=Math.sin(i*127.1+s*311.7+17.3)*43758.5453;return v-Math.floor(v);},T=authoredSceneConcept(d,age);ctx.globalCompositeOperation='lighter';
  const streak=(sp,x0,y0,x1,y1,w,a)=>{const A=authoredScenePoint(p,an,x0,y0,seat),B=authoredScenePoint(p,an,x1,y1,seat),dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);if(l<.5||a<=.01)return;ctx.save();ctx.globalAlpha=base*Math.min(1,a);ctx.translate(A[0],A[1]);ctx.rotate(Math.atan2(dy,dx));ctx.drawImage(sp,0,-w*k,l,2*w*k);ctx.restore();};
  for(const o of G.parts){
   const N=p.lite?Math.ceil(o.n/2):o.n,P=d.pal[o.p],sp=authoredSceneSprite('s',P[2].join()+'/'+P[4].join());
   if(o.k==='f'){
    const t=T-o.t;if(t<=0||t>=o.life)continue;const sd=o.seed||1;
    for(let i=0;i<N;i++){
     const life=o.life*(.5+.5*R(i,sd));if(t>=life)continue;
     const g=(o.a0||0)+((o.a1==null?6.283:o.a1)-(o.a0||0))*R(i,sd+1),v=o.v*(.35+.65*R(i,sd+2)),F=s=>{const e=(1-Math.exp(-s*.0032))/3.2;return [o.x+(R(i,sd+7)-.5)*(o.wx||0)+Math.cos(g)*v*e,o.y+(R(i,sd+8)-.5)*(o.wy||0)+Math.sin(g)*v*e*(o.sq||1)+(o.g==null?700:o.g)*s*s/2e6];},b=F(Math.max(0,t-(o.trail||34)*1.3)),e=F(t);
     if(o.floor&&e[1]>o.floor)continue;streak(sp,b[0],b[1],e[0],e[1],1.5*(o.w||4)*(.35+.9*Math.pow(R(i,sd+4),2))*(1-Math.pow(t/life,3)),1);
    }
    continue;
   }
   const a=o.a[i0];if(!a)continue;const b=o.a[i0+1]||a,al=a[1]+(b[1]-a[1])*q;if(al<=.01)continue;
   if(o.k==='e')for(let i=0;i<N;i++){const u=(T/(700+500*R(i,o.seed))+R(i,o.seed+1))%1,x=o.x+(R(i,o.seed+2)-.5)*o.w+Math.sin(u*7+i)*16,y=o.y-o.h*u,r=1+2.6*R(i,o.seed+3)*(1-u);streak(sp,x,y+r*4,x+Math.sin(i)*2,y,r,al*Math.sin(3.14*u));}
   else if(o.k==='r'){const [,,x0,y0,x1,y1]=a,Ln=Math.hypot(x1-x0,y1-y0)||1,dx=(x1-x0)/Ln,dy=(y1-y0)/Ln;for(let i=0;i<N;i++){const f=(R(i*4,o.seed)-.5)*2*o.sp,s=R(i*4+1,o.seed)*.6,l=Ln*(.25+.5*R(i*4+2,o.seed)),X=x0+dx*Ln*s-dy*f,Y=y0+dy*Ln*s+dx*f;streak(sp,X,Y,X+dx*l,Y+dy*l,o.w*(.4+R(i*4+3,o.seed)),al);}}
  }
 }
 ctx.restore();
}
// Victim: rocked by the lighter beats, pressed by the blow itself. Same shape as authoredSurfPress.
function authoredScenePress(u){
 if(typeof authoredActions==='undefined'||!authoredActions||authoredFeelReduced())return null;
 for(const info of authoredActions){
  const p=info.scenic;if(!authoredSceneLive(info)||p.age==null)continue;
  const o=p.targetId===u.id?{by:0,first:1}:p.others.find(v=>v.id===u.id);if(!o)continue;
  if(authoredFeel.knocks.get(u.id)?.dodge)return null; // he slipped the blow
  let k=0,sk=0,dx=0;
  p.d.hits.forEach((b,i)=>{
   const last=i===p.d.hits.length-1;if(!last&&!o.first)return;
   const T=p.age-b[0]-o.by;if(T<0||T>560||last&&!p.struck.has(u.id))return;
   const w=b[1],l=Math.exp(-T/(last?210:130)),g=T<16?1:Math.exp(-(T-16)/(last?150:90))*Math.cos((T-16)/(last?74:52));
   k+=g*w*(last?1:.55);sk-=p.dir*(b[2]||1)*.10*l*w*(1-Math.max(0,g));dx+=p.dir*p.h*.05*l*w;
  });
  const vf=o.first&&p.d.vic&&p.age<p.d.total?Math.max(0,p.age/p.d.g):-1; // lifted, dragged or flattened by the drawing that holds him
  if(vf>=0){const V=p.d.vic,i=Math.min(V.length-1,Math.floor(vf)),a=V[i],b=V[i+1]||a,q=vf-i,v=j=>a[j]+(b[j]-a[j])*q;return {sx:(1+.2*k)*v(3),sy:(1-.24*k)*v(4),sk,dx:dx+v(0)*p.k*p.dir,dy:v(1)*p.k,rot:v(2)*p.dir};}
  if(!k&&!sk&&!dx)continue;return {sx:1+.2*k,sy:1-.24*k,sk,dx};
 }
 return null;
}
function authoredSceneImpact(info,hit){
 const p=info.scenic;if(!p)return;const st=info.plan&&info.plan[hit];for(const id of st?st.targets:info.targets)p.struck.add(id);
 const j=(Number(p.s.shake)||0)*(hit?.6:1),cv=j&&!authoredFeelReduced()&&!authoredFlourishSkip()?document.querySelector('canvas'):null;
 if(cv&&cv.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${(p.dir*j*.45).toFixed(1)}px,${j}px)`},{transform:`translate(${(-p.dir*j*.3).toFixed(1)}px,${(-j*.5).toFixed(1)}px)`},{transform:`translate(0px,${(j*.22).toFixed(1)}px)`},{transform:'translate(0,0)'}],{duration:260,easing:'ease-out'});
}
/** Clip of a hero whose looks change for good during the battle: hero.json battle.form {memory,clips} (Âm Dương Song Đồng once his gold lantern is out). */
function authoredFormClip(u,def,key){
 const F=def.battle.form,to=F&&F.clips[key];if(!to||!def.clips[to]||typeof splusCombat!=='function')return key;
 return splusCombat()?.unit(u.id)?.splus?.memory?.[F.memory]&&authoredReady(authoredPage(def,to,0))?to:key;
}
// KHAC_AN_OPTIONAL_FALLBACK_BEGIN
// A failed optional page must not consume the one mobile decoder slot for
// every new strike/sweep draw. Keep the entire original legacy/native scene.
// Return a cast-local visual spec, never mutate the canonical hero descriptor.
function authoredKhacFullVisualSpec(def,spec,kind){
 const key='vfx-ka-full-hybrid';
 if(kind!=='ultimate'||def.slug!=='khac-an-lao-tuong'||spec.cinematic?.sweep?.clip!==key)return spec;
 if(def.clips?.[key]?.pages?.[0]&&authoredReady(authoredPage(def,key,0)))return spec;
 const cinematic={...spec.cinematic},kept=authoredStrikeList(cinematic).filter(s=>s.clip!==key);
 delete cinematic.sweep;
 cinematic.strike=kept.length===1?kept[0]:kept;
 return {...spec,cinematic};
}
// KHAC_AN_OPTIONAL_FALLBACK_END
async function performAuthoredAction(actor,action,target,e,battleId){
 // hero.json battle.forms["<kind>_<form>"]: another staging of the same skill while the engine names a form (Âm Dương Song Đồng)
 const def=authoredDef(actor),kind=action==='ultimate'?'ultimate':'basic',form=def.battle.forms&&e?.actionForm?.(actor.id,kind),spec=(form&&def.battle.forms[kind+'_'+form])||def.battle.actions[kind];
 const speed=authoredSpeed()*(Number(def.battle.tempo?.[kind])||1);
 const info={actor,def,spec,kind,battleId,speed,start:0,targets:[],abort:new AbortController()};
 const current=()=>state.battleId===battleId&&!info.abort.signal.aborted;
 const wait=async at=>{while(current()){if(__hvIsSkipping())return true;const left=vfxClockWall(info.clock,at)-(performance.now()-info.start);if(left<=0)return true;if(!await sleepVisualMilliseconds(Math.min(40,left),battleId))return false;}return false;};
 const trace=window.__HV_BATTLE_PHASE1_TRACE,presentationId=battleId+':'+def.slug+':'+state.actionCount+':'+actor.id;
 state.locked=true;state.selectedAction=action;clearTargets();updateActorHud(actor);
 const before=Number(intelUnit(actor)?.damage)||0,healedBefore=Number(intelUnit(actor)?.healing)||0;let cast,completed=false,abortHome=null,castAssets=null;
 try{
  authoredPending.push(info);authoredTrace(info,'decode');
  const vfxKeys=[spec.lunge?.trail,spec.projectile?.vfx,spec.impact?.vfx,spec.area?.vfx,spec.roar?.vfx,spec.persistentShield?.vfx,spec.area?.sweep?.trail,spec.area?.sweep?.impact,...(spec.cinematic?.backdrop?.art||[]),...(spec.cinematic?.spectacle?.art||[]),spec.volley?.javelin,spec.volley?.splash,spec.volley?.hitBurst?.vfx,...(spec.volley?.waves||[]).map(W=>W.clip),spec.cinematic?.sweep?.clip,spec.cinematic?.slashes?.clip,spec.cinematic?.linger?.clip,...(spec.wheels?[spec.wheels.vfx,spec.wheels.fire,spec.wheels.beat?.plume]:[])].filter(Boolean);
  if(spec.spearTube)vfxKeys.push(...[spec.spearTube.tube,spec.spearTube.spear].filter(Boolean)); // Long Kỳ Lệnh Chủ spear tube
  if(spec.flutter||spec.cocoon)vfxKeys.push(...authoredButterflyClips(spec)); // Tử Điệp Tiên
  if(spec.acting)vfxKeys.push(...authoredActingClips(spec.acting));
  if(spec.cuts)vfxKeys.push(...authoredCutClips(spec)); // Huyết Ảnh: held cuts, burst
  if(spec.surf)vfxKeys.push(...Object.values(spec.surf.vfx),...new Set(spec.surf.frames.map(f=>f[1]))); // Khaos rides his cloud
  if(spec.scene){const sc=authoredSceneData(spec.scene.src);vfxKeys.push(spec.scene.vfx,...(spec.scene.clips||[]));await Promise.race([sc.promise,new Promise(r=>setTimeout(r,2500))]);} // painted basic scene; without it the plain clip plays
  castAssets=authoredCastPreflight(def,spec,kind,[spec.clip,...vfxKeys]);
  if(castAssets)info.preflight=castAssets.report;
  if(!await awaitAuthoredClips(def,[spec.clip,...vfxKeys],battleId,castAssets?.report.timeoutMs??4000,castAssets?.report||null))return;
  // KHAC_AN_OPTIONAL_SELECT_BEGIN
  info.spec=authoredKhacFullVisualSpec(def,spec,kind);
  // KHAC_AN_OPTIONAL_SELECT_END
  if(spec.acting?.scene&&typeof ultActing!=='undefined')await ultActing.prepare(def,spec.acting); // full-screen fire kept as bytes
  if(spec.cinematic?.cutin)await authoredUltPrepare(def,spec);
  authoredTrace(info,'sfx');
  if(state.sound)await Promise.all((spec.sfx||[]).map(s=>window.HonVietSfx?.prepare?.(s.cue,{signal:info.abort.signal,timeoutMs:3000})));
  if(!current())return;
  authoredTrace(info,'act');
  cast=e.act(actor.id,kind,target?.id,{deferAuthored:true});if(!cast.ok){authoredTrace(info,'act-failed:'+(cast.reason||''));return;}
  info.targets=cast.targetIds;info.plan=spec.lanes?ultActing.lanes(spec,info.targets):spec.hitTargets==='each'?authoredEachPlan(spec,info.targets):spec.hitTargets==='skip'?authoredSkipPlan(spec,info.targets,cast.skips||spec.hits.length):spec.hitTargets==='leap'?authoredLeapPlan(spec,info.targets,cast.path):authoredHitPlan(spec,info.targets);if(spec.hitTargets==='spread')authoredSpreadSync(info,e,actor,0,true);if(spec.swap&&cast.board)authoredBoardSwap(info,cast.board);trace?.begin({actionId:presentationId,roundId:state.round,actorId:actor.id,targetIds:info.targets,skillId:kind,position:{x:actor.x,y:actor.y}});
  // Walk up to the target first, then the action animation plays from there.
  // Owner 2026-10-26: tướng đánh xa đứng tại chỗ ra đòn, không lao tới mục tiêu.
  // Owner 03/12/2026 (Dạ Điệp): đánh thường là vệt chém bán nguyệt ném từ chỗ đứng; hero.json
  // battle.range:"ranged" bật chế độ này (unit trong battle không mang trường `range`).
  const rangedActor=String(actor?.range||def.battle?.range||'').toLowerCase()==='ranged';
  const lungeSpec=rangedActor?null:spec.lunge,lungeTarget=lungeSpec&&info.targets[0]?getUnit(info.targets[0]):null;
  let lungeOrigin=null,homeSlot=null;
  // Pounce (Bạch Hổ ultimate, owner 12/12/2026): opt-in natural lunge-and-bite. Declared only by her hero.json.
  const pounceSpec=(lungeSpec&&lungeSpec.mode==='pounce'&&lungeTarget)?lungeSpec:null;
  let pounceReturn=null;
  const duration=Math.max(spec.recovery,spec.vfxEnd||0,...spec.hits);
  const originalVfxMs=Math.max(1,(Number(spec.vfxEnd||duration)-spec.release)/(Number(def.battle.tempo?.[kind])||1));
  // Owner 03/12/2026: one blow = dash + clip + step back inside ONE attack cadence. When the lunge declares
  // clipLeads the clip clock starts on the first dash frame, so the dash overlaps the windup frames instead of
  // adding 240 ms on top of the 1.10 s wall (that overshoot is what made the next slash cut the step-back short
  // and leave her standing on the victim). Opt-in, so every other lunging hero keeps its old timing.
  const clipLeads=!!(lungeSpec&&lungeSpec.clipLeads&&!spec.blink&&lungeTarget);
  const armMotion=()=>{
   if(info.start)return;
   // Phase A (owner 15/12/2026): basic attacks replay their wind-up frames on a snappier schedule (vfxLeadPlan).
   // Phase B (release -> vfxEnd) and every marker after release keep the exact same wall timing.
   const leadCfg=kind==='basic'&&typeof vfxLeadPlan==='function'?vfxLeadConfig(def.slug,kind):null,leadClip=leadCfg&&def.clips[spec.clip];
   const leadPlan=leadClip?vfxLeadPlan(spec.release,leadClip.durationMs/Math.max(1,leadClip.frames),Number(def.battle.tempo?.[kind])||1,leadCfg):null;
   info.clock=makeVfxClock(def.slug,kind,spec.release,Math.max(spec.release+1,Number(spec.vfxEnd)||duration),speed,originalVfxMs,leadPlan);
   // cinematic.slowmo (opt-in): slow window on the action clock, see vfx-clock.js. Off under reduced motion.
   if(spec.cinematic?.slowmo&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION))info.clock.slow={...spec.cinematic.slowmo};
   info.start=performance.now();authoredActions.add(info);
   authoredMotions.set(actor.id,{kind:spec.clip,start:info.start,speed,duration,clock:info.clock,
    lungeId:info.lungeTargetId||null,blink:info.blink||null});
   setUnitState(actor,kind==='basic'?'attack':'ultimate',duration/speed);
  };
  // NYX blink (opt-in, hero.json battle.actions.<kind>.blink): no tween. The body vanishes at the origin, appears
  // at once beside the target, and blinks back at inAt. Runs only when the hero declares blink.
  if(spec.blink&&info.targets[0]&&getUnit(info.targets[0])){
   const bt=getUnit(info.targets[0]);
   info.blink={origin:{x:actor.x,y:actor.y},outPos:{x:actor.x,y:actor.y},anchor:authoredMeleeAnchor(actor,bt,{distanceBodies:0.45}),targetId:bt.id,
    outAt:Number(spec.blink.outAt)||0,arriveAt:Number(spec.blink.arriveAt)||0,inAt:Number(spec.blink.inAt)||0,
    afterimageMs:Number(spec.blink.afterimageMs)||1100,afterimageHoldMs:Number(spec.blink.afterimageHoldMs)||600,tint:spec.blink.tint||'#b44fd6',alpha:Number(spec.blink.alpha)||0.65,arrived:false,returned:false};
   lungeOrigin={x:actor.x,y:actor.y};info.lungeTargetId=bt.id;
   // outAt 0 means the body never shows at the idle spot: it is already gone on the first ulti frame.
   if(info.blink.outAt<=0){info.blink.outPos={x:actor.x,y:actor.y};info.blink.vanishedAt=performance.now();}
  }else if(lungeTarget){
   info.lungeTargetId=lungeTarget.id;
   // A blow must start from her own square: if the previous action was cut mid step-back (forced QA, a skipped
   // turn, a cancelled action) she is still standing on the enemy. Walk home first so the X before the strike
   // equals the X after it.
   const home=actor.homeAnchor;
   if(lungeSpec?.returnEarly&&home&&Number.isFinite(home.x)&&(Math.abs(actor.x-home.x)>3||Math.abs(actor.y-home.y)>3)){
    if(!await tweenUnit(actor,home.x,home.y,120,battleId))return;
    if(!current())return;
   }
   // Pounce also starts from its own square (opt-in; the returnEarly line above is left byte-identical for NYX).
   if(pounceSpec&&home&&Number.isFinite(home.x)&&(Math.abs(actor.x-home.x)>3||Math.abs(actor.y-home.y)>3)){
    if(!await tweenUnit(actor,home.x,home.y,120,battleId))return;
    if(!current())return;
   }
   // Owner 16/12/2026 (Tu La ultimate, lunge.mode:"step"): he does NOT close in on the enemy - one short step
   // to just in front of our own front row, then the cast plays from there (see authoredStepAnchor).
   const anchor=lungeSpec?.mode==='step'?authoredStepAnchor(actor,lungeSpec):authoredMeleeAnchor(actor,lungeTarget,lungeSpec);
   lungeOrigin={x:actor.x,y:actor.y};homeSlot=lungeOrigin;abortHome=lungeSpec?.returnEarly?homeSlot:null;
   if(pounceSpec){
    abortHome=homeSlot;
    // The clip starts NOW: its crouch frames ARE the anticipation. The dash is clocked to land exactly on
    // release, and hero.json puts the hit marker on the bite VFX's jaws frame (release + biteAnchor.frame×frameMs).
    armMotion();
    const mo=authoredMotions.get(actor.id);
    const dashA=Math.max(120,Number(pounceSpec.dashMs)||360);
    const forward=anchor.x>=actor.x?1:-1;
    const pn={forward,dashFrom:Math.max(0,spec.release-dashA),dashTo:spec.release,stretch:Number(pounceSpec.stretch)||0.12,
     returnFrom:(spec.hits[0]||spec.release)+(Number(pounceSpec.biteHoldMs)||600)};
    pn.returnTo=pn.returnFrom+(Number(pounceSpec.returnMs)||380);
    if(mo)mo.pounce=pn;
    authoredTrace(info,'pounce-anticipate');
    authoredPouncePuff(actor.x,actor.y,4,14,8);
    if(!await wait(pn.dashFrom))return;
    if(mo)mo.pounce.phase='dash';
    // Slight camera push (2-4 px) toward the victim during the dash — a push, not a shake.
    const push=Number(pounceSpec.cameraPush)||0;
    if(push&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)){const cv=document.querySelector('canvas');if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${forward*push}px,${-push*0.3}px)`},{transform:'translate(0,0)'}],{duration:Math.round(dashA/Math.max(0.2,speed))+140,easing:'ease-out'});}
    authoredTrace(info,'pounce-dash');
    if(!await authoredPounceTween(actor,lungeOrigin,anchor,dashA/Math.max(0.2,speed),battleId,{ghosts:Number(pounceSpec.ghosts)||4,ghostMs:Number(pounceSpec.ghostMs)||420,ghostTint:pounceSpec.ghostTint})){actor.x=lungeOrigin.x;actor.y=lungeOrigin.y;return;}
    if(!current()){actor.x=lungeOrigin.x;actor.y=lungeOrigin.y;return;}
    if(mo)mo.pounce.phase='bite';
    pounceReturn={from:anchor,to:lungeOrigin,at:pn.returnFrom,ms:(Number(pounceSpec.returnMs)||380)/Math.max(0.2,speed)};
   }else{
    const dashMs=Math.max(120,Number(lungeSpec.dashMs??240));
    if(clipLeads)armMotion();
    authoredTrace(info,'lunge');
    // lunge.coil (action ms): he gathers himself on the spot first, then goes.
    if(clipLeads&&Number(lungeSpec.coil)>0&&!await wait(Number(lungeSpec.coil)))return;
    // Cú lướt có lực (owner 19/12/2026): same anchor and dashMs, ease-out + the six dash layers. lunge.mode:"step"
    // (Tu La: a short step, not a dash) and lunge.dashFeel:false keep the plain tweenUnit slide.
    const dashFeel=lungeSpec.mode!=='step'&&lungeSpec.dashFeel!==false;
    if(!await (dashFeel?authoredDashTween(actor,anchor,dashMs,battleId,def,lungeSpec.trail):tweenUnit(actor,anchor.x,anchor.y,dashMs,battleId))){actor.x=lungeOrigin.x;actor.y=lungeOrigin.y;return;}
    if(!current()){actor.x=lungeOrigin.x;actor.y=lungeOrigin.y;return;}
   }
  }
  if(spec.acting&&info.targets[0]&&getUnit(info.targets[0])){info.acting=authoredActingPlan(spec.acting,actor,getUnit(info.targets[0]));info.lungeTargetId=info.acting.targetId;if(info.board?.us.length)info.acting.riderAt=(i,at)=>authoredBoardWhere(info,i,at);if(spec.hitTargets==='leap')info.acting.hops=info.plan.slice(0,-1).map((q,i)=>({id:q.targets[0],at:spec.hits[i]}));}
  if(spec.surf){info.surf=authoredSurfPlan(info);if(info.surf)abortHome=info.surf.home;}
  if(spec.scene){info.scenic=authoredScenePlan(info);if(info.scenic)abortHome=info.scenic.home;}
  if(!clipLeads)armMotion();
  if(info.surf){const mo=authoredMotions.get(actor.id);if(mo)mo.surf=info;}
  if(info.scenic){const mo=authoredMotions.get(actor.id);if(mo)mo.scenic=info;}
  if(info.acting){const mo=authoredMotions.get(actor.id);if(mo)mo.acting=info;}
  // volley (Thổ A ultimate): the body runs the ATK clip on the volley's own frame schedule and hover window.
  if(spec.volley){const mo=authoredMotions.get(actor.id);if(mo)mo.volley=spec.volley;}
  // Owner 21/12/2026 ("1 và 2 nhé" after the audit of the ultimates that only flash once): ten authored heroes cast
  // their ultimate inside a scene of their own (legacy-ult-scene.js). The scene opens with the wind-up, beats on
  // each victim's stage hit and fades out after the action; it draws only, damage stays the domain's.
  // New material scene and legacy vector scene must never stack. Select once after the ordinary preflight,
  // keep the existing legacy scene when assets are incomplete, and never change battle or hit timing.
  if(kind==='ultimate'&&spec.cinematic?.spectacle?.kind==='judgement')info.judgementActive=authoredJudgementReady(info);
  // Chỉ Diện's owner-approved add-on is additive: leave legacy funeral scene selection intact.
  if(kind==='ultimate'&&spec.cinematic?.spectacle?.kind==='soul-theatre')info.theatreActive=authoredTheatreReady(info);
  if(kind==='ultimate'&&!info.judgementActive&&typeof legacyUltScene!=='undefined'&&legacyUltScene.authoredScene){const sc=legacyUltScene.authoredScene(actor);
   if(sc)try{info.scene=sc;legacyUltScene.start(sc,actor,info.targets.map(getUnit).filter(Boolean),{hitAt:vfxClockWall(info.clock,spec.hits[0]||spec.release)});}catch(_){}}
  const title=spec.name||(globalThis.SPLUS42?.catalog||[]).find(h=>h.id===actor.sourceId)?.actions?.[kind]?.name||kind;
  setStatus(actor.name+' · '+title);dom.phaseLabel.textContent=title;
  // Ultimate name banner (see drawAuthoredBanner): stacks the skill name over the battlefield like the reference
  // clip the owner sent - brush-ish calligraphy, off-white strong glow, no panel, fading out by itself.
  // The catalog does not always carry a display name (Bạch Y Vân Phong fell back to the raw kind), so prefer the
  // hero definition's own kit name and only then the catalog label.
  // A cinematic cut-in that writes the skill name itself (drawAuthoredUltCutin) replaces the banner; one with
  // text:false keeps the usual running banner.
  if(kind==='ultimate'&&typeof authorBanner==='function'&&!(spec.cinematic?.cutin&&spec.cinematic.cutin.text!==false)){
   const skillName=spec.name||(def.kit&&def.kit.ultimate&&def.kit.ultimate.name)||title;
   // release is measured in action time; the banner clock runs in real time, so divide by the playing speed or the
   // name lands after the hit instead of on it.
   if(skillName)authorBanner(skillName,info.start+spec.release/Math.max(0.2,speed),speed);
  }
  const releaseCues=(spec.sfx||[]).filter(s=>s.at==='release'),hitCues=(spec.sfx||[]).filter(s=>s.at==='hit');
  const lead=Math.max(0,...releaseCues.map(s=>Number(s.lead)||0));
  if(info.blink){
   // NYX blink from the first frames of the ultimate: body vanishes at outAt (afterimage stays at origin), appears
   // beside the target at arriveAt (no tween). Every later frame of the clip is drawn at the target.
   if(!await wait(info.blink.outAt))return;
   // Stamp the idle slot she is leaving exactly at blink-out, before any teleport, so the origin afterimage can
   // never inherit the target coordinates.
   info.blink.outPos={x:actor.x,y:actor.y};
   info.blink.vanishedAt=info.blink.vanishedAt||performance.now();
   authoredDashBlinkOut(actor,def,info.blink.outPos,info.blink.anchor);
   if(!await wait(info.blink.arriveAt))return;
   const bl=info.blink,ta=getUnit(bl.targetId);
   if(ta){actor.x=bl.anchor.x;actor.y=bl.anchor.y;bl.arrived=true;bl.arrivedAt=performance.now();authoredDashBlinkIn(actor,def,bl.outPos||bl.origin,bl.anchor);}
  }
  // A release cue's `lead` is the audio's own run-up: keep it the same number of wall ms before release as before
  // (lead/speed), so a sped-up wind-up never shifts the sound's peak off the release frame.
  const cueAt=info.clock.lead?vfxClockAge(info.clock,Math.max(0,vfxClockWall(info.clock,spec.release)-lead/speed)):spec.release-lead;
  if(!await wait(Math.max(0,cueAt)))return;
  for(const s of releaseCues)authoredPlay(s.cue,info.abort.signal,info.clock.rate);
  if(!await wait(spec.release))return;
  trace?.marker('release',{actionId:presentationId});authoredTrace(info,'release');
  if(kind==='basic')authoredBasicRelease(info);
  if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'release',at:performance.now()});
  if(spec.solar){if(!await authoredSolarHits(info,cast,e,wait,hitCues,trace,presentationId))return;}
  else if(spec.volley){if(!await authoredVolleyHits(info,cast,e,wait,trace,presentationId))return;}
  else if(spec.area?.stage&&authoredStageOn(spec)){
   // area.stage: the main event lands on hits[0] (cues, flash, shake), then the hit reaches each victim at its own
   // planned time (authoredStagePlan); combat resolves the impact per victim, like area.sweep.
   if(!info.stagePlan)info.stagePlan=authoredStagePlan(spec,actor,info.targets.map(getUnit).filter(Boolean),def.clips[spec.area.vfx]);
   const early=hitCues.filter(s=>Number(s.lead)>0).sort((a,b)=>Number(b.lead)-Number(a.lead));
   for(const s of early){if(!await wait(Math.max(0,spec.hits[0]-Number(s.lead))))return;authoredPlay(s.cue,info.abort.signal,info.clock.rate);}
   if(!await wait(spec.hits[0]))return;
   trace?.marker('impact',{actionId:presentationId,hit:0});
   for(const s of hitCues)if(!(Number(s.lead)>0))authoredPlay(s.cue,info.abort.signal,info.clock.rate);
   const jolt=Number(spec.area.shake)||0,cv=jolt&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)?document.querySelector('canvas'):null;
   if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${jolt}px,${-jolt*.6}px)`},{transform:`translate(${-jolt*.8}px,${jolt*.5}px)`},{transform:`translate(${jolt*.4}px,0)`},{transform:'translate(0,0)'}],{duration:190,easing:'ease-out'});
   authoredUltImpact(info,0);
   const done=new Set(),step=info.plan[0];
   // wave rhythm: each strike is scheduled `ahead` ms early so the cue's peak lands exactly on its wave.
   const rCue=authoredRhythmCue(spec),rhythm=authoredRhythmPlan(spec,info.stagePlan);
   const strike=async until=>{while(rhythm.length&&rhythm[0].at-AUTHORED_RHYTHM.ahead<=until){const r=rhythm.shift();if(!await wait(Math.max(spec.hits[0],r.at-AUTHORED_RHYTHM.ahead)))return false;authoredRhythmStrike(info,rCue,r,info.start+vfxClockWall(info.clock,r.at));}return true;};
   for(const H of (info.stagePlan?info.stagePlan.hits:[])){
    if(!await strike(H.at))return;
    if(!await wait(H.at))return;
    if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'stage-hit',target:H.id,at:performance.now()});
    if(!step.targets.includes(H.id))continue;
    e.resolveAuthoredImpact(actor.id,cast.castId,H.id,step.index);done.add(H.id);authoredHeldRelease([H.id]);
    if(info.scene)try{legacyUltScene.hit(actor,{targets:[H.id]});}catch(_){}
    if(typeof authoredFeelImpact==='function')authoredFeelImpact(info,0,H.id);
    updateTeamCounters();splusStateView();
   }
   for(const id of step.targets)if(!done.has(id)){e.resolveAuthoredImpact(actor.id,cast.castId,id,step.index);if(info.scene)try{legacyUltScene.hit(actor,{targets:[id]});}catch(_){}if(typeof authoredFeelImpact==='function')authoredFeelImpact(info,0,id);}
   authoredHeldRelease();
   updateTeamCounters();splusStateView();
  }
  else if(spec.area?.sweep){
   // area.sweep: one hit per target, at the moment the phoenix passes it (authoredSweepPlan). Same cues/shake
   // path as the generic loop; combat still resolves the impact (damage + burn) per target.
   info.sweep=authoredSweepPlan(spec,actor,info.targets.map(getUnit).filter(Boolean),(typeof units==='undefined'?[]:units).filter(x=>x&&x.team===actor.team&&x.hp>0&&x.id!==actor.id));
   for(const hT of info.sweep.hits){
    if(!await wait(hT.at))return;
    trace?.marker('impact',{actionId:presentationId,hit:0,target:hT.id});
    for(const s of hitCues)authoredPlay(s.cue,info.abort.signal,info.clock.rate);
    const jolt=Math.min(2,Number(spec.area.shake)||0),cv=jolt&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)?document.querySelector('canvas'):null;
    if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${jolt}px,${-jolt*.6}px)`},{transform:'translate(0,0)'}],{duration:130,easing:'ease-out'});
    if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'sweep-hit',target:hT.id,at:performance.now()});
    e.resolveAuthoredImpact(actor.id,cast.castId,hT.id,0);authoredHeldRelease([hT.id]);
    if(typeof authoredFeelImpact==='function')authoredFeelImpact(info,0,hT.id); // cinematic.feel, per target as the bird passes
     authoredSweepBurns.push({id:hT.id,def,at:performance.now(),speed:info.clock?.rate||info.speed||1,seed:info.sweep.hits.indexOf(hT),battleId});
    updateTeamCounters();splusStateView();
   }
  }
  else for(let hit=0;hit<spec.hits.length;hit++){
   const cuesHere=hitCues.filter(s=>s.hit==null||Number(s.hit)===hit),early=cuesHere.filter(s=>Number(s.lead)>0).sort((a,b)=>Number(b.lead)-Number(a.lead));
   for(const s of early){if(!await wait(Math.max(0,spec.hits[hit]-Number(s.lead))))return;authoredPlay(s.cue,info.abort.signal,info.clock.rate);}
   // cinematic.laps: the pass's cue starts `ahead` ms early so its loudest moment lands on the pass.
   const lap=authoredLapBeat(spec,hit);
   // Đòn đánh thường có lực: hit-stop, victim push + colour flash, directional jolt, attacker drive (see AUTHORED_BASIC_FEEL).
   const basicBeat=kind==='basic'?authoredBasicBeat(spec,hit,state.speed):null;
   if(lap&&lap.cue){if(!await wait(Math.max(0,spec.hits[hit]-AUTHORED_RHYTHM.ahead)))return;authoredLapStrike(info,lap,info.start+vfxClockWall(info.clock,spec.hits[hit]));}
   if(!await wait(spec.hits[hit]))return;
   trace?.marker('impact',{actionId:presentationId,hit});
   if(info.plan&&spec.hitTargets&&!info.plan[hit].targets.length)continue;
   for(const s of cuesHere)if(!(Number(s.lead)>0))authoredPlay(s.cue,info.abort.signal,info.clock.rate);
   // hero.json impact.shake (px): short canvas jolt so a heavy hit lands with weight.
   // (a cinematic.laps pass uses its own, smaller jolt; the finale keeps impact/area.shake)
   const jolt=basicBeat?0:lap?lap.shake:Number(spec.impact?.shake||spec.area?.shake)||0,cv=jolt&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)?document.querySelector('canvas'):null;
   // hero.json quake = {hit,shake,ms,repeat}: Hoả Tinh Lân's OWN ground-shake branch (owner 02/12/2026 forbade
   // sharing shake code with Nguyet Diep). Params are a copy of her ultimate (5px x 190ms), repeated `repeat`
   // times from the frame-13 slam, but it goes through authoredQuakeFrames and never touches Nguyet Diep's path.
   const qk=spec.quake;
   if(qk&&hit===(Number(qk.hit)||0)&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)){const canvas=document.querySelector('canvas'),q=authoredQuakeFrames(Number(qk.shake)||5);if(canvas?.animate)canvas.animate(q,{duration:Number(qk.ms)||190,iterations:Math.max(1,Number(qk.repeat)||1),easing:'ease-out'});if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'quake',hit,at:performance.now()});}
   if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:`translate(${jolt}px,${-jolt*.6}px)`},{transform:`translate(${-jolt*.8}px,${jolt*.5}px)`},{transform:`translate(${jolt*.4}px,0)`},{transform:'translate(0,0)'}],{duration:190,easing:'ease-out'});
   // cinematic.impact: flash + big shake, created after the small jolt so its animation is the one on top.
   authoredUltImpact(info,hit);
   // cinematic.feel (opt-in): victim flash/knock-back, ground wave, floor debris and scorch on this hit.
   if(typeof authoredFeelImpact==='function')authoredFeelImpact(info,hit,spec.hitTargets==='prey'&&hit>1?info.plan[hit].targets[0]:undefined);
   if(lap)authoredLapImpact(info,lap);
   if(basicBeat)authoredBasicImpact(info,basicBeat);
   if(info.surf)authoredSurfImpact(info);
   if(info.scenic)authoredSceneImpact(info,hit);
   if(lap&&window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'lap',hit,at:performance.now()});
   // Pounce bite impact: cream flash CORE at the jaws + orange/gold claw arcs + gold embers, on the bite frame
   // (the hit marker), never on the dash start. Victim flinch + hit tint come from the existing damage reaction.
   if(pounceSpec&&info.targets[0]){const bt=getUnit(info.targets[0]);if(bt){const bp=authoredBiteTarget(bt,actor);authoredPounceBite(bp.x,bp.y,bp.forward);authoredPounceEmbers(bt.x,bt.y-authoredBodyHeight(bt)*0.5,8);}}
   const step=info.plan[hit],held=authoredDeathHold(),heldBefore=held?step.targets.filter(id=>held.isHeld(id)):[];
   for(const id of step.targets)e.resolveAuthoredImpact(actor.id,cast.castId,id,step.index);
   if(spec.hitTargets==='spread')authoredSpreadSync(info,e,actor,hit+1,false);
   if(spec.hitTargets==='prey')authoredPreySync(info,e,actor,hit);
   // Death hold (owner 21/12/2026): a foe killed by an earlier strike is still standing here and takes this one too;
   // once no later strike of the plan reaches it, it falls.
   if(held){held.hit(heldBefore,actor.id);held.spent(info.plan.slice(hit+1).flatMap(s=>s.targets));}
   updateTeamCounters();splusStateView();
  }
  // every strike of the cast has landed: whoever it killed goes down now, before any follow-up
  authoredHeldRelease();
  authoredHeldRelease(); // death hold: the cast's strikes are over (solar / volley release here)
  // NYX đánh thêm / truy kích (opt-in spec.followUp): staged before the cast closes; a basic that chased a foe still
  // steps back home with the returnEarly tween below, an ultimate blinks back home at the end as before.
  if(spec.followUp){
   info.followHome=homeSlot||(info.blink&&info.blink.origin)||null;
   const fu=await authoredRunFollowUps(info,cast,e,current);if(fu===false)return;
  }
  e.finishAuthoredCast(actor.id,cast.castId);state.actionCount++;state.actionBreakdown[kind]=(state.actionBreakdown[kind]||0)+1;
  const record=intelUnit(actor);if(record){record.actions++;if(kind==='ultimate')record.ultimates++;}
  addLog(actor.name+' · '+title);
  authoredTrace(info,'recovery');
  // Pounce spring-back: after the bite hold the body reappears at the anchor and returns to its slot with
  // ease-out (fast leave, soft landing) + landing dust. The rest of the recovery plays at home.
  if(pounceReturn&&state.battleId===battleId){
   const mo=authoredMotions.get(actor.id);
   if(!await wait(pounceReturn.at))return;
   if(mo?.pounce)mo.pounce.phase='return';
   authoredTrace(info,'pounce-return');
   await authoredPounceTween(actor,pounceReturn.from,pounceReturn.to,pounceReturn.ms,battleId,{ease:'out'});
   if(mo?.pounce)mo.pounce.phase='land';
   authoredPouncePuff(actor.x,actor.y,6,20,12);
   lungeOrigin=null;homeSlot=null;
  }
  // Owner 03/12/2026: step back to her own square as soon as the strike window is over. The rest of the
  // recovery then plays at home, so she is never left standing on the victim and the next blow starts at the
  // same X she left. `returnDelayMs` keeps the step-back off the extended-blade frames.
  if(!info.blink&&homeSlot&&lungeSpec?.returnEarly&&state.battleId===battleId){
   const delay=Math.max(0,Number(lungeSpec.returnDelayMs)||0);
   if(delay&&!await sleepVisualMilliseconds(delay,battleId))return;
   await tweenUnit(actor,homeSlot.x,homeSlot.y,Math.max(90,Number(lungeSpec.returnMs)||180),battleId);
   lungeOrigin=null;
  }
  if(window.__HV_VFX_TIMING_PROOF_ENABLED){
   if(!await wait(Number(spec.vfxEnd)||duration))return;
   (window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind,marker:'vfx-end',at:performance.now()});
  }
  if(!await wait(duration))return;
  if(info.surf){authoredSurfHome(info);info.surf=null;}
  if(info.scenic){authoredSceneHome(info);info.scenic=null;}
  if(typeof showActionTotal==='function'&&!(kind==='basic'&&def.battle.shell))showActionTotal(Math.max(0,(Number(intelUnit(actor)?.damage)||0)-before),def.battle.healRite?Math.max(0,(Number(intelUnit(actor)?.healing)||0)-healedBefore):0);
  // Own action total above; keep the spaced form so action-damage-total-v1 only owns legacy/Co Nuong.
  if(info.blink){
   if(state.battleId===battleId){
    // blink-back happens right after the clip ends (duration); inAt is kept as the clip-end marker in hero.json.
    actor.x=info.blink.origin.x;actor.y=info.blink.origin.y;info.blink.returned=true;info.blink.returnedAt=performance.now();
    // Target-side afterimage stays behind: the idle silhouette, 1100 ms (600 held). Same flat purple plate and
    // exact body geometry as the origin ghost, so it never reads as a wide attack smear.
    authoredPushGhost(actor,{x:info.blink.anchor.x,y:info.blink.anchor.y,at:info.blink.returnedAt,ms:info.blink.afterimageMs,holdMs:info.blink.afterimageHoldMs,
     kind:'idle',frame:0,dirX:(info.blink.anchor.x>=info.blink.origin.x?1:-1),scale:authoredScale(actor),tint:info.blink.tint,alpha:Number(info.blink.alpha)||0.65});
   }
  }
  else if(lungeOrigin&&state.battleId===battleId)await tweenUnit(actor,lungeOrigin.x,lungeOrigin.y,180,battleId);
  setUnitState(actor, 'idle', 800);state.currentId=null;state.locked=false;
  if(battleHasWinner()){if(!await waitForDefeatExit(battleId))return;if(checkBattleEnd()){splusStateView();return;}}
  trace?.marker('recovery',{actionId:presentationId,position:{x:actor.x,y:actor.y}});trace?.complete({actionId:presentationId,position:{x:actor.x,y:actor.y}});
  completed=true;authoredTrace(info,'done');void advanceTurn();
 }finally{
  if(!completed)authoredTrace(info,'aborted');
  authoredPending.splice(authoredPending.indexOf(info)>>>0,1);
  info.abort.abort();authoredActions.delete(info);
  castAssets?.release(); // release on normal completion, skip, abort and thrown errors
  if(info.scene)try{legacyUltScene.end(actor);}catch(_){}
  if(info.board)authoredBoardRest(info,true);
  if(authoredMotions.get(actor.id)?.start===info.start)authoredMotions.delete(actor.id);
  if(cast?.ok&&!completed)e.finishAuthoredCast?.(actor.id,cast.castId);
  if(!completed&&state.battleId===battleId&&abortHome){actor.x=abortHome.x;actor.y=abortHome.y;}
  if(!completed&&state.battleId===battleId){state.currentId=null;state.locked=false;if(!battleHasWinner())void advanceTurn();}
 }
}
// ---- hero.json battle.actions.ultimate.solar (Kim Ô Chiến Thần, owner-approved demo v3b 12/12/2026) -----------
// Port of projects/vfx-kimo-demo/render_kimo_v3b.py: whole scene darkens to a cool dusk, purple clouds roll in,
// the sky opens over the enemy line, a layered sun appears, 44 god-rays pour down broken by cloud gaps, then 3 soft
// heat shafts land on up to 3 enemies ~100 ms apart (the cast target is hit when ITS shaft lands), enemies soak red
// with scorch / flame tongues / embers / rim light, and everything releases while the grade returns (~0.8 s).
// Technique per layer: grade, clouds, god-rays, shafts, pools, embers, rim, heat tint and flame tongues are drawn
// procedurally every frame with the demo's own formulas and blend modes (normal for grade/clouds/smoke/scorch,
// additive 'lighter' for all light); only scene-fixed pixels are pre-baked by scripts/hero/build-kimo-solar-vfx.py:
// the sun disc animation (vfx-solar-sun) and the demo's noise fields (vfx-solar-noise). Opt-in: heroes without
// `solar` never reach this code. Times below are the demo frames relative to the cast frame (f30), in ms.
var authoredSolarCasts=[],authoredSolarNoise=null;
const AUTHORED_SOLAR_T={dk:[467,1067],gr:[4933,5733],cl:[467,1533],clOut:[5067,5867],gp:[1400,2333],gpOut:[4600,5333],sn:[1533,2333],snOut:[4667,5333],fn:[2000,2733],fnOut:[4600,5200],
 beam:2600,stag:100,drop:200,rel:4600,cool:6400,end:7200,motes:[1000,2467]};
function authoredSolarRamp(t,a,b){return authoredSolarSm((t-a)/(b-a));}
function authoredSolarK(t){const T=AUTHORED_SOLAR_T,r=authoredSolarRamp;return {
 dk:r(t,...T.dk)*(1-r(t,...T.gr)),cl:r(t,...T.cl)*(1-r(t,...T.clOut)),gp:r(t,...T.gp)*(1-r(t,...T.gpOut)),
 sn:r(t,...T.sn)*(1-r(t,...T.snOut)),fn:r(t,...T.fn)*(1-r(t,...T.fnOut))};}
function authoredSolarSm(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);}
function authoredSolarRng(seed){let s=(seed>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
// Pure (tests): visual shaft order and per-target hit times. Up to 3 living foes, the cast target always included,
// ordered left->right on screen in the caster's facing (demo: Khaos -> Chu Tước -> Bạch Hổ), staggered `stag` ms.
function authoredSolarPlan(spec,actor,foes,targetIds){
 const so=spec.solar||{},n=Math.max(1,Math.min(3,Number(so.shafts)||3)),f=actor.team===TEAM_ENEMY?-1:1;
 const live=foes.filter(t=>t&&t.hp>0),tg=new Set(targetIds||[]);
 const pick=live.filter(t=>tg.has(t.id));
 const rest=live.filter(t=>!tg.has(t.id)).sort((a,b)=>{const c=pick[0];return c?Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y):a.x*f-b.x*f;});
 const chosen=[...pick,...rest].slice(0,Math.max(n,pick.length)).sort((a,b)=>a.x*f-b.x*f||a.y-b.y);
 const beam=Number(so.beamMs)||AUTHORED_SOLAR_T.beam,stag=Number.isFinite(Number(so.staggerMs))?Number(so.staggerMs):AUTHORED_SOLAR_T.stag,contact=Number(so.contactMs)||133;
 return chosen.map((t,i)=>({id:t.id,start:beam+i*stag,at:beam+i*stag+contact,hit:tg.has(t.id)}));
}
function authoredSolarNoiseData(def,key){
 if(authoredSolarNoise&&authoredSolarNoise.key===key)return authoredSolarNoise.ready?authoredSolarNoise:null;
 const c=def.clips[key];if(!c||typeof document==='undefined')return null;
 const im=new Image();authoredSolarNoise={key,ready:false};const N=authoredSolarNoise;
 im.onload=()=>{try{const W=im.naturalWidth,H=im.naturalHeight,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
  const d=g.getImageData(0,0,W,H).data,ch=(x,y,k)=>d[(y*W+x)*4+k]/255;
  N.W=W;N.cloud=new Float32Array(W*210);N.cloud2=new Float32Array(W*210);N.haze=new Float32Array(750*400);
  for(let y=0;y<210;y++)for(let x=0;x<W;x++){N.cloud[y*W+x]=ch(x,y,0);N.cloud2[y*W+x]=ch(x,y,1);}
  for(let y=0;y<400;y++)for(let x=0;x<750;x++)N.haze[y*750+x]=ch(x,y,2);
  const row=(r0,len,k)=>{const a=new Float32Array(len);for(let i=0;i<len;i++)a[i]=ch(i%W,r0+Math.floor(i/W),k);return a;};
  N.occ=row(210,49152,0);N.occ2=row(210,49152,1);N.stream=row(260,9000,0);N.ready=true;}catch(e){N.error=String(e);}};
 im.src=c.pages[0].src;return null;
}
function authoredSolarInterp(a,x){const n=a.length;x=Math.max(0,Math.min(n-1.001,x));const i=x|0,f=x-i;return a[i]*(1-f)+a[i+1]*f;}
function authoredSolarWrap(a){return ((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;}
// additive elliptical radial (demo add_radial: (1-d)^power), screen px
function authoredSolarRadial(ctx,cx,cy,rx,ry,col,power,gain){
 if(!(gain>0.002)||rx<=0||ry<=0)return;ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(cx,cy);ctx.scale(1,ry/rx);
 const g=ctx.createRadialGradient(0,0,0,0,0,rx);for(let i=0;i<=8;i++){const d=i/8,v=Math.pow(1-d,power)*gain;g.addColorStop(d,`rgba(${Math.round(Math.min(1,col[0]*v)*255)},${Math.round(Math.min(1,col[1]*v)*255)},${Math.round(Math.min(1,col[2]*v)*255)},1)`);}
 ctx.fillStyle=g;ctx.fillRect(-rx,-rx,2*rx,2*rx);ctx.restore();
}
function authoredSolarGauss(ctx,S,cx,cy,sig,col,amp){
 if(!(amp>0.002))return;const R=sig*3,n=Math.max(24,Math.ceil(R/3)),cv=authoredSolarBuf(S,'gauss',n*2,n*2),g=cv.getContext('2d');
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.filter='none';g.clearRect(0,0,n*2,n*2);
 const gr=g.createRadialGradient(n,n,0,n,n,n);
 for(let i=0;i<=10;i++){const r=i/10*R,v=amp*Math.exp(-(r/sig)*(r/sig));gr.addColorStop(i/10,`rgba(${Math.round(Math.min(1,col[0]*v)*255)},${Math.round(Math.min(1,col[1]*v)*255)},${Math.round(Math.min(1,col[2]*v)*255)},1)`);}
 g.fillStyle=gr;g.fillRect(0,0,n*2,n*2);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;ctx.drawImage(cv,cx-R,cy-R,R*2,R*2);ctx.restore();
}
function authoredSolarBuf(S,key,w,h){let c=S[key];if(!c||c.width!==w||c.height!==h){c=document.createElement('canvas');c.width=w;c.height=h;S[key]=c;}return c;}
// body-only pass of a unit into a screen-size buffer (same transform as the scene)
function authoredSolarBody(S,key,u,M,time,cx,cy,bh){
 // body-only pass of a unit into a LOCAL buffer around it (same transform as the scene, shifted)
 const pad=Math.ceil(bh*.35),x0=Math.floor(cx-bh*.95-pad),y0=Math.floor(cy-bh*1.35-pad),w=Math.ceil(bh*1.9+2*pad),h=Math.ceil(bh*1.5+2*pad);
 const cv=authoredSolarBuf(S,key,w,h),g=cv.getContext('2d',{willReadFrequently:true});
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.filter='none';g.clearRect(0,0,w,h);
 g.setTransform(M.a,M.b,M.c,M.d,M.e-x0,M.f-y0);
 const prev=authoredBodyOnlyPass;authoredBodyOnlyPass=true;try{if(typeof drawUnit==='function')drawUnit(g,u,time);}catch(_){}finally{authoredBodyOnlyPass=prev;}
 g.setTransform(1,0,0,1,0,0);return {cv,x0,y0,w,h};
}
function authoredSolarEmbers(ctx,seed,n,t,area,amt,col,rise,size,k){
 if(!(amt>0.01))return;const rnd=authoredSolarRng(seed),[x0,y0,x1,y1]=area;ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){const p=[rnd(),rnd(),rnd(),rnd(),rnd(),rnd()],life=(t*(.25+.3*p[2])+p[3])%1;
  const x=x0+(x1-x0)*p[0]+14*k*Math.sin(t*2+p[4]*6),y=y1-(y1-y0)*((p[1]+life)%1)-rise*k*life,a=Math.sin(Math.PI*life)*amt*(.4+.6*p[5]),r=Math.max(.6,size*k*(.6+p[5]));
  ctx.fillStyle=`rgba(${Math.round(255*col[0])},${Math.round(255*col[1])},${Math.round(255*col[2])},${Math.min(1,a).toFixed(3)})`;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
// vfxlib.flame_tongues: tapered flickering tongues grown up from anchor points, additive, colour body + 4px bloom
// + hot core. Anchors are fixed per seed (as the demo re-seeds every frame); flicker comes from sin(f*sp+ph).
function authoredSolarTongues(ctx,S,anchors,f,k,color,core,height,strength){
 if(!(strength>0.01)||!anchors.length)return;
 const hmax=height*k*1.2+12*k,x0=Math.floor(Math.min(...anchors.map(a=>a.x))-hmax-16),x1=Math.ceil(Math.max(...anchors.map(a=>a.x))+hmax+16),
  y0=Math.floor(Math.min(...anchors.map(a=>a.y))-hmax-16),y1=Math.ceil(Math.max(...anchors.map(a=>a.y))+16),w=Math.max(4,x1-x0),h=Math.max(4,y1-y0);
 const m=authoredSolarBuf(S,'tg',w,h),mc=authoredSolarBuf(S,'tgc',w,h),g=m.getContext('2d'),gc=mc.getContext('2d');
 for(const c of[g,gc]){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.filter='none';c.clearRect(0,0,w,h);c.translate(-x0,-y0);}
 g.fillStyle='rgba(255,255,255,.784)';gc.fillStyle='#fff';
 for(const A of anchors){const hgt=height*k*A.hm*(.7+.3*Math.sin(f*A.sp+A.ph)),sway=6*k*Math.sin(f*.2+A.ph),wd=hgt*.28,x=A.x,y=A.y;
  g.beginPath();g.moveTo(x-wd,y);g.lineTo(x-wd*.4+sway*.4,y-hgt*.5);g.lineTo(x+sway,y-hgt);g.lineTo(x+wd*.4+sway*.4,y-hgt*.5);g.lineTo(x+wd,y);g.closePath();g.fill();
  gc.beginPath();gc.moveTo(x-wd*.3,y);gc.lineTo(x+sway*.5,y-hgt*.45);gc.lineTo(x+wd*.3,y);gc.closePath();gc.fill();}
 const tint=(cv,col,blur,alpha)=>{const o=authoredSolarBuf(S,'tgo',w,h),q=o.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,w,h);
  q.filter=blur>0?`blur(${blur.toFixed(2)}px)`:'none';q.drawImage(cv,0,0);q.filter='none';q.globalCompositeOperation='source-in';q.fillStyle=`rgb(${Math.round(255*col[0])},${Math.round(255*col[1])},${Math.round(255*col[2])})`;q.fillRect(0,0,w,h);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,alpha);ctx.drawImage(o,x0,y0);ctx.restore();};
 tint(m,color,1.0*S.s,strength);tint(m,color,4*S.s,strength*.35);tint(mc,core,.6*S.s,strength*.5);
}
function authoredSolarAnchorsFromMask(B,seed,n){
 // vfxlib anchor pick on the placed alpha: random column with alpha>0.3, y in the top 70% of that column
 const x0=B.x0,y0=B.y0,w=B.w,h=B.h;if(w<=2||h<=2)return [];
 const d=B.cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,cols=[];
 for(let x=0;x<w;x++){let top=-1,bot=-1;for(let y=0;y<h;y++)if(d[(y*w+x)*4+3]>77){if(top<0)top=y;bot=y;}if(top>=0)cols.push([x,top,bot]);}
 if(!cols.length)return [];const rnd=authoredSolarRng(seed),out=[];
 for(let i=0;i<n;i++){const c=cols[Math.floor(rnd()*cols.length)],y=c[1]+rnd()*(c[2]-c[1])*.7;out.push({x:x0+c[0],y:y0+y,ph:rnd()*6.28,sp:.25+.2*rnd(),hm:.5+.7*rnd()});}
 return out;
}
function authoredSolarGradeMul(dk){const g0=1-.81*dk;return [(1-dk+.78*dk)*g0,(1-dk+.82*dk)*g0,Math.min(1,(1-dk+1.05*dk)*g0)];}
function authoredSolarSunCell(S,def,key,fr,w){
 const c=def.clips[key];if(!c)return null;const ck=key+'|'+fr+'|'+w;
 S.sunCells=S.sunCells||new Map();const hit=S.sunCells.get(ck);if(hit)return hit;
 const pg=c.pages[Math.floor(fr/c.pageFrames)];let im=authoredSolarSunCell.img.get(pg.src);if(!im){im=new Image();im.decoding='async';im.src=pg.src;authoredSolarSunCell.img.set(pg.src,im);}if(!authoredReady(im))return null; // own Image: the shared atlas cache may refuse a 10 MiB sheet
 const local=fr%c.pageFrames,cv=document.createElement('canvas');cv.width=w;cv.height=w;const g=cv.getContext('2d',{willReadFrequently:true});
 const cols=pg.cols||c.cols||4; // cols lives on the page, not the clip
 g.drawImage(im,(local%cols)*c.cellW,Math.floor(local/cols)*c.cellH,c.cellW,c.cellH,0,0,w,w);
 S.sunCells.set(ck,cv);return cv;
}
authoredSolarSunCell.img=new Map();
function authoredSolarCast(info){
 const S={info,def:info.def,spec:info.spec,actor:info.actor,battleId:info.battleId,start:info.start,clock:info.clock,speed:info.speed,plan:info.solar,anchors:new Map()};
 authoredSolarCasts.push(S);return S;
}
function drawAuthoredSolar(ctx,time){
 if(!authoredSolarCasts.length||typeof document==='undefined')return;
 for(let i=authoredSolarCasts.length-1;i>=0;i--){const S=authoredSolarCasts[i];const age=S.clock?vfxClockAge(S.clock,time-S.start):(time-S.start)*S.speed;
  if(S.battleId!==state.battleId||age>AUTHORED_SOLAR_T.end){authoredSolarCasts.splice(i,1);continue;}
  const c0=performance.now();try{authoredSolarFrame(ctx,S,age,time);S.cost=Math.max(S.cost||0,performance.now()-c0);S.costSum=(S.costSum||0)+performance.now()-c0;S.costN=(S.costN||0)+1;}catch(e){S.error=String(e&&e.stack||e);window.__HV_SOLAR_ERROR=S.error;authoredSolarCasts.splice(i,1);}}
}
function authoredSolarCloudField(N,bw,bh,D,L,off,ck,gk,sk,dSX,dSY,roll){
 for(let by=0;by<bh;by++){const y=by*4+2;for(let bx=0;bx<bw;bx++){const x=bx*4+2,ci=by*N.W,c=N.cloud[ci+Math.min(N.W-1,(off+x)>>1)],c2=N.cloud2[ci+Math.min(N.W-1,(off+80+x)>>1)],dens=.7*c+.3*c2;
   const vert=1-authoredSolarSm((y+roll+90*(c2-.5)-150)/210);let a=authoredSolarSm((dens+.18*(ck-1)-.36)/.2)*vert*ck;
   if(gk>0){const ex=(x-dSX)/(40+330*gk),ey=(y-dSY)/(30+190*gk),e=Math.sqrt(ex*ex+ey*ey),hole=1-authoredSolarSm((e+.55*(dens-.5)-.7)/.45);a*=1-hole*gk;}
   a=Math.min(.92,Math.max(0,a));const shade=.6+.8*(c2-.5),lift=(1+.6*(1-y/420))*shade,o=(by*bw+bx)*4;
   D[o]=Math.min(255,.11*lift*255);D[o+1]=Math.min(255,.09*lift*255);D[o+2]=Math.min(255,.17*lift*255);D[o+3]=a*255;
   if(sk>0){const dist=Math.hypot(x-dSX,y-dSY),lin=a*(1-a)*4*(Math.exp(-dist/300)+.25*Math.exp(-dist/900))*sk*.8;L[o]=Math.min(255,lin*255);L[o+1]=Math.min(255,lin*.62*255);L[o+2]=Math.min(255,lin*.22*255);L[o+3]=255;}else L[o+3]=0;}}
}
function authoredSolarFrame(ctx,S,tm,time){
 const T=AUTHORED_SOLAR_T,K=authoredSolarK(tm),def=S.def,so=S.spec.solar,t=1+tm/1000,f=30+tm/(1000/30);
 const W=ctx.canvas.width,H=ctx.canvas.height,M=ctx.getTransform(),sx=W/1280,sy=H/720,s=Math.min(sx,sy);S.W=W;S.H=H;S.s=s;
 const toS=(x,y)=>[M.a*x+M.c*y+M.e,M.b*x+M.d*y+M.f],ms=(Math.abs(M.a)+Math.abs(M.d))/2||1;
 const shafts=S.plan.map(p=>{const u=getUnit(p.id);if(!u)return null;const[x,y]=toS(u.x,u.y),bh=authoredBodyHeight(u)*ms;return {...p,u,x,y,bh,k:s};}).filter(Boolean);
 const ex0=shafts.length?shafts.reduce((v,q)=>v+q.u.x,0)/shafts.length:1160;
 if(!S.sun)S.sun={x:Math.max(W*.3,Math.min(W*.9,toS(Math.min(1400,Math.max(900,ex0))+30,0)[0])),y:96*sy};
 const SX=S.sun.x,SY=S.sun.y;
 const beam=n=>{const s_=S.plan[n].start;if(tm<s_)return [0,0];const drop=authoredSolarSm((tm-s_)/T.drop);let amt=authoredSolarSm((tm-s_)/167);if(tm>=T.rel)amt*=1-authoredSolarSm((tm-T.rel)/400);return [drop,amt];};
 const soak=q=>{const d=tm-q.at;if(d<0)return 0;return authoredSolarSm(d/600)*(1-authoredSolarSm((tm-T.rel)/(T.cool-T.rel)));};
 const scorch=q=>{const d=tm-q.at;if(d<0)return 0;return authoredSolarSm(d/200)*(1-authoredSolarSm((d-1333)/2667));};
 const actor=S.actor,live=u=>u&&u.hp>0;
 if(!S.warmed){S.warmed=true;if(live(actor)){const [hx,hy]=toS(actor.x,actor.y);authoredSolarBody(S,'hb',actor,M,time,hx,hy,authoredBodyHeight(actor)*ms);}for(const q of shafts)authoredSolarBody(S,'eb',q.u,M,time,q.x,q.y,q.bh);
  // pay the one-off canvas-filter / blend / scaling shader compiles during the lead-in, never on a visible beat.
  // All warm-up draws go into OFFSCREEN buffers so nothing flashes on the visible plate.
  const wc=authoredSolarBuf(S,'warm',8,8),wg=wc.getContext('2d');wg.clearRect(0,0,8,8);wg.filter='blur(2px)';wg.drawImage(wc,0,0);wg.filter='none';
  const N0=authoredSolarNoiseData(def,so.noise||'vfx-solar-noise');
  const wfull=authoredSolarBuf(S,'warmfull',W,H),wf=wfull.getContext('2d');
  wf.globalCompositeOperation='multiply';wf.fillStyle='rgb(120,120,140)';wf.fillRect(0,0,W,H);
  wf.globalCompositeOperation='lighter';wf.fillStyle='rgba(255,180,80,0.5)';wf.fillRect(0,0,W,H);
  wf.globalCompositeOperation='source-over';
  const cw=authoredSolarBuf(S,'cl',320,105),cg=cw.getContext('2d',{willReadFrequently:true}),cid=cg.createImageData(320,105);for(let i=3;i<cid.data.length;i+=4)cid.data[i]=128;cg.putImageData(cid,0,0);
  const lw=authoredSolarBuf(S,'lin',320,105);
  const wsc=authoredSolarBuf(S,'warmscale',W,Math.max(2,Math.ceil(420*sy))),ws=wsc.getContext('2d');ws.imageSmoothingEnabled=true;ws.drawImage(cw,0,0,W,420*sy);ws.globalCompositeOperation='lighter';ws.drawImage(lw,0,0,W,420*sy);
  const rw=authoredSolarBuf(S,'ray',640,360),rg=rw.getContext('2d',{willReadFrequently:true});rg.fillStyle='rgba(255,160,60,0.4)';rg.fillRect(0,0,640,360);
  const wr=authoredSolarBuf(S,'warmray',W,H),wrg=wr.getContext('2d');wrg.imageSmoothingEnabled=true;wrg.globalCompositeOperation='lighter';wrg.drawImage(rw,0,0,W,H);
  if(!S.fxWarm){S.fxWarm=1;try{const wc=document.createElement('canvas');wc.width=wc.height=256;const wq=wc.getContext('2d'),wc2=document.createElement('canvas');wc2.width=wc2.height=256;const wq2=wc2.getContext('2d');wq2.fillRect(40,40,120,160);for(const b of [1.2*s,4*s,(1.2*s).toFixed(2),(4*s).toFixed(2)]){wq.filter=`blur(${b}px)`;wq.drawImage(wc2,0,0);}wq.filter='none';for(const op of ['destination-out','source-in','lighter']){wq.globalCompositeOperation=op;wq.drawImage(wc2,2,2);}wq.getImageData(0,0,1,1);}catch{}} // warm the blur/composite paths in the lead-in so the first heat frame does not stall
 if(N0&&N0.ready){const so0=so.sun||'vfx-solar-sun',c0=def.clips[so0];if(c0)authoredSolarSunCell(S,def,so0,0,Math.round(168*2*s));}
  // compile the multiply/lighter blend shaders on the MAIN context too (identity colours = no visible change)
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle='rgb(255,255,255)';ctx.fillRect(0,0,1,1);ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgba(0,0,0,0)';ctx.fillRect(0,0,1,1);
  // compile the bilinear small->large scaling shaders on the MAIN context (near-zero alpha = invisible)
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;ctx.drawImage(cw,0,0,8,8);ctx.drawImage(cw,0,0,64,21);ctx.globalCompositeOperation='lighter';ctx.drawImage(rw,0,0,8,8);ctx.drawImage(rw,0,0,64,36);ctx.restore();
  if(N0&&N0.ready){const wd=new Uint8ClampedArray(320*105*4),wl=new Uint8ClampedArray(320*105*4);authoredSolarCloudField(N0,320,105,wd,wl,300,1,.5,.5,SX/sx,SY/sy,0);}}
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.filter='none';
 // ---- ground scorch + smoke (normal, demo: painted on the plate) ----
 for(const q of shafts){const sc=scorch(q),d0=tm-q.at;
  if(sc>0){ctx.save();ctx.globalCompositeOperation='source-over';ctx.translate(q.x,q.y-4*q.k);ctx.scale(1,30/150);const R=150*q.k*2,g=ctx.createRadialGradient(0,0,0,0,0,R);for(let j=0;j<=6;j++){const r=j/6;g.addColorStop(r,`rgba(0,0,0,${(.4*sc*Math.exp(-(r*2)*(r*2))).toFixed(3)})`);}ctx.fillStyle=g;ctx.fillRect(-R,-R,2*R,2*R);ctx.restore();}
  if(d0>=1333){const sa=authoredSolarSm((d0-1333)/400)*(1-authoredSolarSm((d0-2333)/1333))*.6;if(sa>0.01){ctx.save();ctx.globalCompositeOperation='source-over';const cx0=q.x+(8+.4*d0/33.3)*q.k;
   for(let j=0;j<9;j++){const v=j/8,yy=q.y-50*q.k-v*320*q.k,wob=.25*Math.sin(v*7-(t+q.u.slot)*5)*55*q.k*v,rr=(30+45*v)*q.k,al=sa*.8*authoredSolarSm(v/.15)*(1-authoredSolarSm((v-.7)/.4));
    const g=ctx.createRadialGradient(cx0+wob,yy,0,cx0+wob,yy,rr);g.addColorStop(0,`rgba(41,28,20,${al.toFixed(3)})`);g.addColorStop(1,'rgba(41,28,20,0)');ctx.fillStyle=g;ctx.fillRect(cx0+wob-rr,yy-rr,rr*2,rr*2);}ctx.restore();}}}
 // ---- whole-scene grade: dusk/eclipse, cool shadows, vignette (normal / multiply) ----
 const dk=K.dk;
 if(dk>0.002){ctx.save();ctx.globalCompositeOperation='multiply';const g0=1-.81*dk,mr=(1-dk+.78*dk)*g0,mg=(1-dk+.74*dk)*g0,mb=Math.min(1,(1-dk+1.05*dk)*g0);
  ctx.fillStyle=`rgb(${Math.round(mr*255)},${Math.round(mg*255)},${Math.round(mb*255)})`;ctx.fillRect(0,0,W,H);
  const vx=760*sx,vy=300*sy,g=ctx.createRadialGradient(0,0,0,0,0,1.4);ctx.translate(vx,vy);ctx.scale(760*sx,520*sy);
  for(let j=0;j<=10;j++){const r=j/10*1.4,v=1-.25*dk*authoredSolarSm((r-.45)/.65),c=Math.round(255*v);g.addColorStop(j/10,`rgb(${c},${c},${c})`);}
  ctx.fillStyle=g;ctx.fillRect(-1.4,-1.4,2.8,2.8);ctx.restore();
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(0,0,${Math.round(255*.025*dk*g0*.7)},1)`;ctx.fillRect(0,0,W,H);ctx.restore();}
 // caster keeps ~half his light (he is the source)
 let heroBody=null;
 if(dk>0.002&&live(actor)){const [hx,hy]=toS(actor.x,actor.y);heroBody=authoredSolarBody(S,'hb',actor,M,time,hx,hy,authoredBodyHeight(actor)*ms);const hk=Math.min(1,.5*K.sn+.2);ctx.save();ctx.globalAlpha=hk*.85;ctx.drawImage(heroBody.cv,heroBody.x0,heroBody.y0);ctx.restore();}
 // ---- heat soak tint on the enemies, BEFORE the light (demo: heat_tint on the sprite, then grade, then light) ----
 for(const q of shafts){const sk_=soak(q);if(!(sk_>0)||!live(q.u))continue;
  const B=q.B||(q.B=authoredSolarBody(S,'eb',q.u,M,time,q.x,q.y,q.bh));
  // demo heat_tint approximated with blend ops (fast): rgb*(1-.78k) + hot*k*lum, hot=(1,.22,.06), then grade
  const o=authoredSolarBuf(S,'heat',B.w,B.h),g=o.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.filter='none';g.globalCompositeOperation='source-over';g.clearRect(0,0,B.w,B.h);g.drawImage(B.cv,0,0);
  const m=authoredSolarBuf(S,'heatm',B.w,B.h),gm2=m.getContext('2d');gm2.setTransform(1,0,0,1,0,0);gm2.globalAlpha=1;gm2.filter='none';gm2.globalCompositeOperation='source-over';gm2.clearRect(0,0,B.w,B.h);gm2.drawImage(B.cv,0,0);gm2.globalCompositeOperation='source-in';gm2.fillStyle='rgb(255,56,15)';gm2.fillRect(0,0,B.w,B.h);
  const inv=1-.78*sk_,gmul=authoredSolarGradeMul(dk);
  g.globalCompositeOperation='multiply';g.fillStyle=`rgb(${Math.round(inv*255)},${Math.round(inv*255)},${Math.round(inv*255)})`;g.fillRect(0,0,B.w,B.h);g.globalCompositeOperation='destination-in';g.drawImage(B.cv,0,0);
  g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,sk_);g.drawImage(m,0,0);g.globalAlpha=1;
  g.globalCompositeOperation='multiply';g.fillStyle=`rgb(${Math.round(gmul[0]*255)},${Math.round(gmul[1]*255)},${Math.round(gmul[2]*255)})`;g.fillRect(0,0,B.w,B.h);g.globalCompositeOperation='destination-in';g.drawImage(B.cv,0,0);
  ctx.save();ctx.globalCompositeOperation='source-over';ctx.drawImage(o,B.x0,B.y0);ctx.restore();}
 // ---- clouds (normal) + silver lining (additive), demo half resolution, screen-fixed ----
 const N=authoredSolarNoiseData(def,so.noise||'vfx-solar-noise');
 const prof=(k,fn)=>fn();
 prof('clouds',()=>{if(N&&K.cl>0.002){const bw=320,bh=105,cv=authoredSolarBuf(S,'cl',bw,bh),lc=authoredSolarBuf(S,'lin',bw,bh),g=cv.getContext('2d',{willReadFrequently:true}),gl=lc.getContext('2d',{willReadFrequently:true});
  const id=g.createImageData(bw,bh),il=gl.createImageData(bw,bh),D=id.data,L=il.data,off=Math.floor(300+t*14),ck=K.cl,gk=K.gp,sk=K.sn,dSX=SX/sx,dSY=SY/sy,roll=(1-ck)*330;
  authoredSolarCloudField(N,bw,bh,D,L,off,ck,gk,sk,dSX,dSY,roll);
  g.putImageData(id,0,0);gl.putImageData(il,0,0);
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(cv,0,0,W,420*sy);ctx.globalCompositeOperation='lighter';ctx.drawImage(lc,0,0,W,420*sy);ctx.restore();}});
 // ---- additive light: god-ray fan + 3 hero shafts (demo polar field), half resolution ----
 const fk=K.fn,anyBeam=shafts.some((q,n)=>beam(n)[1]>0);
 let I1=null,bw=0,bh=0;
 prof('rays',()=>{if(N&&(fk>0.002||anyBeam)){bw=640;bh=360;const fx=W/bw,fy=H/bh;const NB=8192,cv=authoredSolarBuf(S,'ray',bw,bh),g=cv.getContext('2d',{willReadFrequently:true});
  if(!S.polar||S.polar.w!==bw||S.polar.h!==bh){const TI=new Uint16Array(bw*bh),DI=new Uint16Array(bw*bh);
   for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const px=(x+.5)*fx-SX,py=(y+.5)*fy-SY,th=Math.atan2(py,px);TI[y*bw+x]=Math.min(NB-1,Math.max(0,Math.floor((th+Math.PI)/(2*Math.PI)*NB)));DI[y*bw+x]=Math.min(2999,Math.floor(Math.hypot(px/sx,py/sy)));}
   S.polar={w:bw,h:bh,TI,DI};}
  const rmark=k=>{};
  const {TI,DI}=S.polar,A=new Float32Array(NB),near=new Float32Array(3000),far=new Float32Array(3000);
  const binT=i=>(i+.5)/NB*2*Math.PI-Math.PI;
  if(fk>0.002){const rays=so.rays||[];
   for(let i=0;i<NB;i++){const th=binT(i);A[i]=(th<.05||th>Math.PI-.05)?0:.05*Math.exp(-(((th-Math.PI/2)/.9)**2));}
   for(const r of rays){const fl=.78+.22*Math.sin(t*r[3]+r[4]),c=r[0]+.02*Math.sin(t*.3+r[4]),w=r[1],amp=r[2]*fl*.75;
    const i0=Math.max(0,Math.floor((c-6*w+Math.PI)/(2*Math.PI)*NB)),i1=Math.min(NB-1,Math.ceil((c+6*w+Math.PI)/(2*Math.PI)*NB));
    for(let i=i0;i<=i1;i++){const u=Math.abs((binT(i)-c)/w);A[i]+=amp/(1+u*u*u);}}
   for(let i=0;i<NB;i++){const o1=authoredSolarInterp(N.occ,i+t*22),o2=authoredSolarInterp(N.occ2,i-t*40+3000);
    A[i]*=Math.min(1,Math.max(0,.05+2.4*(o1-.4)))*Math.min(1.2,Math.max(.2,.6+.8*(o2-.5)))*fk;}
   for(let d=0;d<3000;d++){const st=authoredSolarInterp(N.stream,d-t*60+2000),base=authoredSolarSm((d-67.2)/112)*(.55+.45*Math.exp(-d/500))*(.75+.5*(st-.5))*(1-authoredSolarSm((d-850)/150));near[d]=base*Math.exp(-d/380);far[d]=base-near[d];}}
  rmark('fan');
  const SH=shafts.map((q,n)=>{const [drop,amt]=beam(n);if(amt<=0)return null;const tx=q.x/sx-SX/sx,ty=(q.y-6*q.k*sy)/sy-SY/sy,ang=Math.atan2(ty*sy,tx*sx),Dn=Math.hypot(tx,ty);
   const halfw=95*q.k*(.55+.45*drop)*(1-(tm>=T.rel?.6*authoredSolarSm((tm-T.rel)/400):0)),wd=Math.atan(halfw/Dn),br=1+.1*Math.sin(t*3.1+n),P=new Float32Array(NB),G=new Float32Array(3000),Aa=new Float32Array(3000);
   for(let i=0;i<NB;i++){const u=authoredSolarWrap(binT(i)-ang)/(wd*br),au=Math.abs(u)/.75;if(au>40)continue;P[i]=(1/(1+au*au*au))*(.6+.25*Math.sin(u*7+t*.6+n)+.15*Math.sin(u*19-t*1.1))*amt*.55*.85;}
   const cur=Dn*drop+30;for(let d=0;d<3000;d++){const v=Math.min(1.2,d/Dn),env=authoredSolarSm((v-.05)/.25)*(.3+.7*Math.pow(v,1.6))*(1-authoredSolarSm((d-cur+30)/55))*(.82+.18*Math.sin(d*.03-t*5)),vv=Math.min(1,v);G[d]=env*(1-vv);Aa[d]=env*vv;}
   return {P,G,Aa};}).filter(Boolean);
  rmark('shafts');
  const id=g.createImageData(bw,bh),D=id.data,hz=N.haze,hy=Math.floor(t*6),hx=Math.floor(t*18);I1=new Float32Array(bw*bh);
  if(!S.kneeLUT){S.kneeLUT=new Uint8Array(256);const KN=.74,TOP=.97;for(let i=0;i<256;i++){const v=i/255+.1;S.kneeLUT[i]=Math.round(((v>KN?KN+(1-Math.exp(-(v-KN)/(TOP-KN)))*(TOP-KN):v)-.1)*255);}}
  const KL=S.kneeLUT;
  for(let y=0;y<bh;y++){const ry=Math.floor((y+.5)*fy/sy),hrow=(((ry+hy)%800)>>1)*750;for(let x=0;x<bw;x++){const p=y*bw+x,ti=TI[p],di=DI[p];let r=0,gg=0,b=0;
    if(fk>0.002){const a=A[ti];if(a>0){const rx=Math.floor((x+.5)*fx/sx),h=hz[hrow+(((rx+hx)%1500)>>1)],k2=Math.min(1.6,Math.max(.18,.20+1.4*(h-.3)))*a,nn=near[di]*k2*.9,ff=far[di]*k2*.9;r+=nn+ff*.95;gg+=nn*.66+ff*.44;b+=nn*.36+ff*.20;}}
    for(const s_ of SH){const pp=s_.P[ti];if(pp>0){const g1=pp*s_.G[di],a1=pp*s_.Aa[di];r+=g1+a1*.98;gg+=g1*.7+a1*.44;b+=g1*.26+a1*.09;}}
    r=r>1?1:r;gg=gg>1?1:gg;b=b>1?1:b;I1[p]=(r+gg+b)/3;const o=p*4;D[o]=KL[(r*255)|0];D[o+1]=KL[(gg*255)|0];D[o+2]=KL[(b*255)|0];D[o+3]=255;}}
  rmark('pixels');g.putImageData(id,0,0);rmark('put');ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;ctx.drawImage(cv,0,0,W,H);ctx.restore();rmark('draw');}});
 // ---- sun v2 (24-frame flipbook baked from the demo's own sun_patch: plasma, corona, wisps; additive) + wide colour bloom ----
 const sk=K.sn;
 prof('sun',()=>{if(sk>0.002){const amp=sk*(.85+.15*authoredSolarRamp(tm,T.sn[0],T.sn[1]+333)),R=95*s;
  authoredSolarGauss(ctx,S,SX,SY,R*3.6,[.60,.25,.05],.72*amp);authoredSolarGauss(ctx,S,SX,SY,R*1.7,[.90,.52,.13],.40*amp);
  const key=so.sun||'vfx-solar-sun',c=def.clips[key];if(c){const fr=Math.max(0,Math.min(c.frames-1,Math.floor((t-2.5)/((c.frameMs||250)/1000)))),w=Math.round(168*2*s),cell=authoredSolarSunCell(S,def,key,fr,w);
   if(cell){const ka=Math.min(1,amp);ctx.save();ctx.beginPath();ctx.arc(SX,SY,w/6*.99,0,Math.PI*2);ctx.clip();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.72*ka;ctx.fillStyle='rgb(26,12,6)';ctx.fillRect(SX-w/2,SY-w/2,w,w);ctx.restore();ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=ka;ctx.drawImage(cell,SX-w/2,SY-w/2);ctx.restore();}}}});
 // ---- charge: gold motes rising from the caster up to the gap ----
 if(tm>=T.motes[0]&&tm<T.motes[1]&&live(actor)){const kk=(tm-T.motes[0])/(T.motes[1]-T.motes[0]),[hx,hy]=toS(actor.x,actor.y),hb=authoredBodyHeight(actor)*ms,rnd=authoredSolarRng(17);ctx.save();ctx.globalCompositeOperation='lighter';
  for(let j=0;j<60;j++){const p=[rnd(),rnd(),rnd(),rnd(),rnd()],life=(kk*1.6+p[0])%1,x0=hx+20*s,y0=hy-hb*.8;
   const x=x0+(SX-x0)*Math.pow(life,1.3)+40*s*Math.sin(life*6+p[1]*6),y=y0+(SY-y0)*life+30*s*Math.sin(life*4+p[2]*6),a=Math.sin(Math.PI*life)*.7*Math.sin(Math.PI*kk)*(.4+.6*p[3]),r=(1.2+1.6*p[4])*s;
   ctx.fillStyle=`rgba(255,195,80,${a.toFixed(3)})`;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}ctx.restore();}
 // ---- dust motes glittering inside the shafts ----
 if(I1&&fk>0.002){const rnd=authoredSolarRng(16);ctx.save();ctx.globalCompositeOperation='lighter';
  for(let j=0;j<220;j++){const p=[rnd(),rnd(),rnd(),rnd(),rnd(),rnd()],x=(280+p[0]*1000+25*Math.sin(t*.5+p[3]*6))*sx,y=(((p[1]+t*(.015+.03*p[2]))%1)*640+70)*sy;
   const xi=Math.min(bw-1,Math.max(0,Math.floor(x*bw/W))),yi=Math.min(bh-1,Math.floor(y*bh/H)),tw=.5+.5*Math.sin(t*(2+3*p[4])+p[5]*6),a=Math.min(1,I1[yi*bw+xi]*3.2)*tw*(.4+.6*p[2]);if(a<.03)continue;
   ctx.fillStyle=`rgba(255,215,140,${a.toFixed(3)})`;ctx.beginPath();ctx.arc(x,y,(.7+1.1*p[3])*s,0,Math.PI*2);ctx.fill();}ctx.restore();}
 // ambient embers over the lower field
 authoredSolarEmbers(ctx,11,36,t,[0,300*sy,W,H],.25*Math.max(K.dk,K.fn),[1,.7,.25],60,1.5,s);
 // ---- ground pools / heat aura / scorch glow / beam embers (additive) ----
 prof('pools',()=>{for(let n=0;n<shafts.length;n++){const q=shafts[n],[drop,amt]=beam(n),pa=amt*drop,k=q.k,gy=q.y-4*k;
  if(pa>0){authoredSolarRadial(ctx,q.x,gy,240*k,58*k,[1,.55,.14],1.4,pa*.5);authoredSolarRadial(ctx,q.x,gy,120*k,30*k,[1,.72,.3],1.3,pa*.32);
   for(let j=0;j<24;j++){const a_=j*2*Math.PI/24+t*.2,r2=(150+30*drop)*k;authoredSolarRadial(ctx,q.x+Math.cos(a_)*r2,gy+Math.sin(a_)*r2*.24,34*k,12*k,[.85,.25,.04],1.5,pa*.28);}
   authoredSolarEmbers(ctx,13+n*101,80,t*.9+n*.4,[q.x-130*k,q.y-260*k,q.x+130*k,q.y],pa*.9,[1,.62,.2],90,1.8,k);}
  const sk_=soak(q),sc=scorch(q);
  if(sk_>0)authoredSolarRadial(ctx,q.x,q.y-150*k,120*k,190*k,[.9,.2,.05],2,sk_*.28);
  if(sc>0)authoredSolarRadial(ctx,q.x,q.y-6*k,160*k,36*k,[.6,.22,.04],1.5,sc*.55);}
 if(fk>0.002&&shafts.length){const gx=shafts.reduce((v,q)=>v+q.x,0)/shafts.length,gy=shafts.reduce((v,q)=>v+q.y,0)/shafts.length;authoredSolarRadial(ctx,gx,gy,520*s,150*s,[.55,.32,.1],1.6,fk*.22);}});
 // ---- heat soak: red tint + inner glow on each enemy body, rim light toward the sun, flame tongues ----
 const lk=Math.max(fk,sk);
 prof('heat',()=>{const rim=(B,u,amtR)=>{if(!(amtR>0.01))return;const [ux,uy]=toS(u.x,u.y-authoredBodyHeight(u)*.6),dx=SX-ux,dy=SY-uy,nm=Math.hypot(dx,dy)||1,kk=Math.max(1.5,5*s);
  const o=authoredSolarBuf(S,'rim',B.w,B.h),q=o.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.filter='none';q.clearRect(0,0,B.w,B.h);q.drawImage(B.cv,0,0);
  q.globalCompositeOperation='destination-out';q.drawImage(B.cv,-dx/nm*kk,-dy/nm*kk);q.globalCompositeOperation='source-in';q.fillStyle='rgb(255,179,82)';q.fillRect(0,0,B.w,B.h);
  const ob=authoredSolarBuf(S,'rimb',B.w,B.h),qb=ob.getContext('2d');qb.setTransform(1,0,0,1,0,0);qb.globalCompositeOperation='source-over';qb.clearRect(0,0,B.w,B.h);qb.filter=`blur(${(1.2*s).toFixed(2)}px)`;qb.drawImage(o,0,0);qb.filter='none';
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,.75*amtR);ctx.drawImage(ob,B.x0,B.y0);ctx.restore();};
 if(heroBody)rim(heroBody,actor,.8*lk);
 let skmax=0;
 for(let n=0;n<shafts.length;n++){const q=shafts[n],sk_=soak(q),[drop,amt]=beam(n),fa=Math.max(amt*drop,.5*sk_);if(!live(q.u))continue;skmax=Math.max(skmax,sk_);
  const need=lk>0.01||sk_>0||fa>.05;if(!need)continue;const B=q.B||(q.B=authoredSolarBody(S,'eb',q.u,M,time,q.x,q.y,q.bh));
   if(sk_>0){const m=authoredSolarBuf(S,'heatm',B.w,B.h),gm2=m.getContext('2d');gm2.setTransform(1,0,0,1,0,0);gm2.globalCompositeOperation='source-over';gm2.globalAlpha=1;gm2.filter='none';gm2.clearRect(0,0,B.w,B.h);gm2.drawImage(B.cv,0,0);gm2.globalCompositeOperation='source-in';gm2.fillStyle='rgb(255,61,15)';gm2.fillRect(0,0,B.w,B.h);
    const gb=authoredSolarBuf(S,'heatb',B.w,B.h),qg=gb.getContext('2d');qg.setTransform(1,0,0,1,0,0);qg.globalCompositeOperation='source-over';qg.clearRect(0,0,B.w,B.h);qg.filter=`blur(${(4*s).toFixed(2)}px)`;qg.drawImage(m,0,0);qg.filter='none';
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,.5*sk_);ctx.drawImage(gb,B.x0,B.y0);ctx.restore();}
  rim(B,q.u,lk);
  // anchors are picked once per cast per enemy (same seed every frame, like the demo) and follow the unit
  let A=S.anchors.get(q.id);const bhp=q.bh;
  if(!A){A={ux:q.u.x,uy:q.u.y,body:authoredSolarAnchorsFromMask(B,31+n*7,4),ground:[]};
   const rnd=authoredSolarRng(50+n),hw=133*q.k;for(let j=0;j<9;j++){const xx=(rnd()*2-1)*hw,hh=12*q.k*Math.sqrt(Math.max(0,1.0498-(xx/(130*q.k))**2));A.ground.push({x:q.x+xx,y:q.y-6*q.k-hh+rnd()*2*hh*.7,ph:rnd()*6.28,sp:.25+.2*rnd(),hm:.5+.7*rnd()});}
   S.anchors.set(q.id,A);}
  const [ox,oy]=toS(q.u.x,q.u.y),[ax,ay]=toS(A.ux,A.uy),sh=a=>a.map(p=>({...p,x:p.x+ox-ax,y:p.y+oy-ay}));
  if(fa>.05)authoredSolarTongues(ctx,S,sh(A.ground),f,q.k,[1,.42,.08],[1,.7,.32],60,.5*fa);
  if(sk_>.05)authoredSolarTongues(ctx,S,sh(A.body),f,q.k,[1,.45,.1],[1,.72,.38],45,.42*skmax);}});
 ctx.restore();
 // HP bars / names stay readable ABOVE the grade (the demo's UI layer): repaint every living unit's HUD.
 if(dk>0.02&&typeof drawUnitHud==='function'){const prev=authoredBiteHudPass;authoredBiteHudPass=true;try{for(const u of (typeof units==='undefined'?[]:units))if(u&&u.hp>0)drawUnitHud(ctx,u,time,1);}catch(_){}finally{authoredBiteHudPass=prev;}}
 S.last={tm:Math.round(tm),dk:+K.dk.toFixed(3),cl:+K.cl.toFixed(3),sn:+K.sn.toFixed(3),fn:+K.fn.toFixed(3),sun:[Math.round(SX),Math.round(SY)],shafts:shafts.map(q=>({id:q.id,at:q.at,hit:q.hit,k:+q.k.toFixed(2)}))};
}
if(typeof window!=='undefined')window.__HV_SOLAR=()=>authoredSolarCasts.map(S=>({actor:S.actor.id,plan:S.plan,start:S.start,clock:S.clock,costMax:Math.round(S.cost||0),costAvg:+((S.costSum||0)/Math.max(1,S.costN||1)).toFixed(1),last:S.last||null,error:S.error||null,noise:!!(authoredSolarNoise&&authoredSolarNoise.ready)}));
// Called from performAuthoredAction instead of the generic hit loop when the ultimate declares `solar`.
// Balance is untouched: combat still resolves exactly the engine's cast targets (Kim Ô: 1 target, 280%, +15 rage);
// each target is hit at the moment ITS shaft lands. Shafts on other enemies are light only (no damage).
async function authoredSolarHits(info,cast,e,wait,hitCues,trace,presentationId){
 const actor=info.actor,spec=info.spec,def=info.def;
 const foes=(typeof units==='undefined'?[]:units).filter(u=>u&&u.team!==actor.team&&u.hp>0);
 info.solar=authoredSolarPlan(spec,actor,foes,info.targets);
 for(const k of [spec.solar.sun||'vfx-solar-sun'])if(def.clips[k]){for(const pg of def.clips[k].pages){if(authoredSolarSunCell.img.has(pg.src))continue;const im=new Image();im.decoding='async';im.src=pg.src;authoredSolarSunCell.img.set(pg.src,im);im.decode?.().catch(()=>{});}}
 authoredSolarNoiseData(def,spec.solar.noise||'vfx-solar-noise');
 authoredSolarCast(info);
 for(const p of info.solar){
  if(!await wait(p.at))return false;
  trace?.marker('impact',{actionId:presentationId,hit:0,target:p.id});
  for(const s of hitCues)authoredPlay(s.cue,info.abort.signal,info.clock.rate);
  const cv=!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)?document.querySelector('canvas'):null;
  if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:'translate(2px,-1px)'},{transform:'translate(-1px,1px)'},{transform:'translate(0,0)'}],{duration:130,easing:'ease-out'});
  if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind:info.kind,marker:'solar-shaft',target:p.id,hit:p.hit,at:performance.now()});
  if(p.hit){e.resolveAuthoredImpact(actor.id,cast.castId,p.id,0);if(typeof authoredFeelImpact==='function')authoredFeelImpact(info,0,p.id);updateTeamCounters();splusStateView();}
 }
 // a cast target that is not among the drawn shafts (should not happen) still takes its hit on the last shaft
 for(const id of info.targets)if(!info.solar.some(p=>p.id===id)){e.resolveAuthoredImpact(actor.id,cast.castId,id,0);updateTeamCounters();splusStateView();}
 return true;
}
// hitTargets 'spread' (Long Kỳ Lệnh Chủ, owner 21/12/2026): hit i lands on ONE foe with the engine's hit index i. The plan
// follows the engine's own plan (marked foes first, later spears of a fallen foe to the living foe with the lowest HP ratio),
// so the spear, the burst and the damage all land on the same foe. Kept outside authoredHitPlan, whose code is pinned.
function authoredSpreadSync(info,e,actor,from,initial){
 if(!info||!info.plan||!e)return;
 const ids=(info.targets||[]).slice(),eu=id=>typeof e.unit==='function'?e.unit(id):null;
 const alive=id=>{const u=eu(id);return u?u.hp>0:(getUnit(id)?.hp>0);},ratio=id=>{const u=eu(id);return u?u.hp/Math.max(1,u.maxHp):1;};
 const cast=eu(actor.id)?.splus?.memory?.authoredCast,live=cast&&Array.isArray(cast.targetPlan)?cast.targetPlan:null;
 if(initial&&!live){
  const has=id=>typeof e.hasStatus==='function'&&!!e.hasStatus(id,'armorDown');
  const slot=id=>{const u=eu(id);return u?u.slot:0;};
  const list=ids.filter(alive).sort((a,b)=>slot(a)-slot(b)||String(a).localeCompare(String(b),'en'));
  const marked=list.filter(has),order=[...marked,...list.filter(id=>!has(id))],n=info.plan.length;
  const plan=info.plan.map((_,i)=>order.length?order[i%order.length]:null),ms=new Set(marked);
  if(order.length&&!ms.has(plan[n-1]))for(let j=n-2;j>=0;j--)if(ms.has(plan[j])){const t=plan[j];plan[j]=plan[n-1];plan[n-1]=t;break;}
  plan.forEach((id,i)=>{info.plan[i]={targets:id?[id]:[],index:i};});return;
 }
 for(let j=from;j<info.plan.length;j++){
  let id=live&&live[j]?live[j]:info.plan[j].targets[0];
  if(!id||!alive(id)){const l=ids.filter(alive);id=l.length?l.reduce((a,b)=>ratio(b)<ratio(a)?b:a):null;}
  info.plan[j]={targets:id?[id]:[],index:j};
 }
}
// hitTargets 'prey' + swap {from,lift} (Kỳ Nương, owner 26/12/2026): the engine names two foes that trade squares on hit 0 and,
// once hit 1 has landed, the weakest foe that takes every later hit. The two glide to each other's square from `from` to
// hits[0]; there the engine's own 'displacement' event puts them on their new squares for good. Writes unit.x/y only, so
// every renderer (legacy heroes too) shows it.
function authoredBoardSwap(info,board){
 const us=board.swap?[getUnit(board.rear),getUnit(board.lead)]:[];
 info.board={board,done:!board.swap||us.some(u=>!u),us:us.filter(Boolean),at:us.filter(Boolean).map(u=>({x:u.homeAnchor?.x??u.x,y:u.homeAnchor?.y??u.y}))};
}
/** Where rider `i` stands at `age` (pure, tests call it): the rear foe leaps over, the front foe is pulled along the floor. */
function authoredBoardAt(at,i,k,lift){
 const a=at[i],b=at[1-i],e=k*k*(3-2*k),arc=Math.sin(Math.PI*e);
 return {x:a.x+(b.x-a.x)*e,ground:a.y+(b.y-a.y)*e,y:a.y+(b.y-a.y)*e-(i?.12:1)*lift*arc};
}
// spec.corner {from,to,back,end,dx,dy}: the singled-out foe is dragged to a spot of the enemy half, held there for the last
// hits and let go. The spot is an 'acting' point of anchor 'foes'.
function authoredBoardStep(info,age){
 const B=info.board,S=info.spec.swap,C=info.spec.corner,h=info.spec.hits[0];if(!B||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))return;
 const still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION,ease=v=>{const k=Math.max(0,Math.min(1,v));return k*k*(3-2*k);};
 if(!B.done&&age>=S.from)B.us.forEach((u,i)=>{const q=authoredBoardWhere(info,i,age);u.x=q.x;u.y=q.y;u.baseY=q.ground;});
 const u=C&&!still&&info.acting?.prey&&getUnit(info.acting.preyId);if(!u||age<C.from||B.freed)return;
 const p=info.acting.prey,o=authoredActingPoint(info.acting,'foes',C.dx,C.dy,false),k=ease((age-C.from)/(C.to-C.from))*(1-ease((age-C.back)/(C.end-C.back)));
 if(age>=C.end){B.freed=true;u.x=p.x;u.y=p.y;return;}
 u.x=p.x+(o.x-p.x)*k;u.y=p.y+(o.y-p.y)*k;
}
function authoredBoardWhere(info,i,age){
 const S=info.spec.swap,h=info.spec.hits[0],u=info.board.us[i],still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
 return authoredBoardAt(info.board.at,i,Math.max(0,Math.min(1,(age-S.from)/Math.max(1,h-S.from))),still?0:(Number(S.lift)||0)*authoredBodyHeight(u));
}
function authoredBoardRest(info,all){
 const B=info.board,v=all&&!B.freed&&info.acting?.prey&&getUnit(info.acting.preyId);if(v&&state.battleId===info.battleId){B.freed=true;v.x=v.homeAnchor?.x??v.x;v.y=v.homeAnchor?.y??v.y;}
 if(B.done)return;B.done=true;
 if(state.battleId===info.battleId)for(const u of B.us){const p=u.homeAnchor;if(p){u.x=p.x;u.y=p.y;u.baseX=p.x;u.baseY=p.y;}}
}
function authoredPreySync(info,e,actor,hit){
 if(hit===0&&info.board)authoredBoardRest(info);
 if(hit!==1)return;
 const id=e.unit?.(actor.id)?.splus?.memory?.authoredCast?.kyNuong?.prey||null;
 for(let j=2;j<info.plan.length;j++)info.plan[j]={targets:id?[id]:[],index:j};
 const u=id&&getUnit(id);if(info.acting&&u){info.acting.preyId=id;info.acting.prey={x:u.homeAnchor?.x??u.x,y:u.homeAnchor?.y??u.y};}
}
// ---- hero.json battle.actions.ultimate.spearTube (Long Kỳ Lệnh Chủ, owner 21/12/2026) ---------------------------
// Owner's reference video: "giáo nó xoay trong hình ống thế kìa rồi từng giáo bay xuống xuyên địch bay ra khỏi màn hình
// luôn tạo vụ nổ khi xuyên địch". The `tube` clip (14 banner-spears: wheel -> spinning tube, one spear leaving per hit)
// hangs above and behind the caster's home slot from release; for every hit i one `spear` clip leaves the tube `lead` ms
// before the hit, reaches the hit's planned target exactly on the hit (the impact clip bursts there) and keeps its
// speed straight on until it leaves the world. Heroes without `spearTube` never reach this code.
// Owner 22/12/2026 ("các vòng thương đang bị to quá nên vượt mép trên bản web e co nhỏ các vòng lại đảm bảo nhìn thấy
// toàn bộ các vòng"): the tube is fitted into the part of the world the screen shows. `fitExtent` is how far the painted
// rings reach from the pivot, as a share of the drawn height (the burst wheel fills its cell: 0.49). The rings shrink
// about their own centre first, down to `fitMin` of their authored size, and only then slide down (and as far back), so a hero
// on any slot, on a wide desktop window or a phone, sees every ring whole, below the score ribbon. `size` is the drawn height, `k` the shrink.
function authoredVisibleWorldRect(){
 const W=(typeof WORLD!=='undefined'&&WORLD.width)||1600,H=(typeof WORLD!=='undefined'&&WORLD.height)||900;
 if(typeof view==='undefined'||!(view.scale>0)||!(view.width>0)||!(view.height>0))return {l:0,t:0,r:W,b:H,px:1};
 const s=view.scale;let top=0;
 // the score ribbon (team counts + round) floats over the top of the arena: the rings must clear it too
 try{const vp=document.getElementById('gameViewport'),rb=document.querySelector('.battle-ribbon');
  if(vp&&rb&&rb.offsetParent!==null){const a=vp.getBoundingClientRect(),c=rb.getBoundingClientRect();if(c.height>0&&c.bottom>a.top&&c.top<a.top+a.height*.4)top=Math.min(view.height*.3,c.bottom-a.top);}}catch(_){}
 return {l:Math.max(0,-view.offsetX/s),t:Math.max(0,(top-view.offsetY)/s),r:Math.min(W,(view.width-view.offsetX)/s),b:Math.min(H,(view.height-view.offsetY)/s),px:1/s};
}
function authoredSpearTubeOrigin(u,st,info){
 const bh=authoredBodyHeight(u),f=authoredFacing(u),at=st.at||[-.5,1.8],hx=Number.isFinite(u.homeAnchor?.x)?u.homeAnchor.x:u.x,hy=Number.isFinite(u.homeAnchor?.y)?u.homeAnchor.y:u.y;
 const size0=bh*(Number(st.tubeScale)||2.5);let x0=hx+f*bh*at[0],y0=hy-bh*at[1];
 if(st.fit===false)return {x:x0,y:y0,bh,f,size:size0,k:1};
 const E=Number(st.fitExtent)||.49,minK=Math.min(1,Math.max(.2,Number(st.fitMin)||.55)),v=authoredVisibleWorldRect(),m=(Number(st.fitMarginPx)||10)*v.px;
 let l=v.l+m,t=v.t+m,r=v.r-m,b=v.b-m;
 // The cast's own camera moves (feel.push on the caster, zoom on the foes) crop the screen further: fit inside the
 // rect every one of them still shows at full strength, so the rings never pump with the camera.
 const cin=info&&info.spec&&info.spec.cinematic,cams=[];
 if(cin&&cin.feel&&cin.feel.push)cams.push([Number(cin.feel.push.amount)||.05,{x:hx,y:hy-bh*.55}]);
 if(cin&&cin.zoom){const list=(cin.zoom.focus==='enemies'?(info.targets||[]).map(getUnit):[u]).filter(Boolean);
  if(list.length)cams.push([Number(cin.zoom.amount)||.08,{x:list.reduce((n,q)=>n+q.x,0)/list.length,y:list.reduce((n,q)=>n+q.y,0)/list.length-42}]);}
 for(const [z0,F] of cams){const z=1+Math.min(.11,Math.max(0,z0));l=Math.max(l,F.x-(F.x-l)/z);r=Math.min(r,F.x+(r-F.x)/z);t=Math.max(t,F.y-(F.y-t)/z);b=Math.min(b,F.y+(b-F.y)/z);}
 // `fitExtentX` (optional): the horizontal reach when it differs from the vertical one (the upright spear ellipse).
 const R0=E*size0,X0=(Number(st.fitExtentX)||E)*size0;
 // `fitSlide` [x, y] (optional, body heights): before shrinking, the ring may first move up to this far to fit whole
 const sl=Array.isArray(st.fitSlide)?st.fitSlide:[0,Number(st.fitSlide)||0],near=(v,lo,hi)=>lo<=hi?Math.min(Math.max(v,lo),hi):(lo+hi)/2;
 const step=(v,w,d)=>v+Math.max(-d,Math.min(d,w-v));
 x0=step(x0,near(x0,l+X0,r-X0),(Number(sl[0])||0)*bh);y0=step(y0,near(y0,t+R0,b-R0),(Number(sl[1])||0)*bh);
 let k=Math.min(1,(x0-l)/X0,(r-x0)/X0,(y0-t)/R0,(b-y0)/R0);
 k=Math.min(Math.max(k,minK),(r-l)/(2*X0),(b-t)/(2*R0));
 // a ring that had to slide down slides as far behind the caster too, so it hangs beside the body, not over it
 const R=R0*k,RX=X0*k,y=Math.min(Math.max(y0,t+R),b-R),x=Math.min(Math.max(x0-f*Math.max(0,y-y0),l+RX),r-RX);
 return {x,y,bh,f,size:size0*k,k};
}
function drawAuthoredSpearTubes(ctx,time){
 if(typeof authoredActions==='undefined'||!authoredActions||typeof state==='undefined')return;
 for(const info of authoredActions){
  const spec=info.spec,st=spec&&spec.spearTube;if(!st||!info.start||info.battleId!==state.battleId)continue;
  const def=info.def,u=info.actor;if(!def||!u)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  const rel=Number(spec.release)||0,end=Number(spec.vfxEnd)||Number(spec.recovery)||0;if(age<rel||age>end)continue;
  const o=info.tubeFit||(info.tubeFit=authoredSpearTubeOrigin(u,st,info)),tc=def.clips[st.tube];
  if(st.ring){drawAuthoredSpearRing(ctx,info,st,o,age-rel,rel);continue;}
  if(tc&&age-rel<tc.frames*(tc.frameMs||60))drawAuthoredVfxClip(ctx,def,st.tube,age-rel,o.x,o.y,o.size,{mirror:o.f<0});
  const sc=def.clips[st.spear];if(!sc)continue;
  const lead=Math.max(60,Number(st.lead)||180),loopMs=sc.frames*(sc.frameMs||60),W0=(typeof WORLD!=='undefined'&&WORLD.width)||1600,H0=(typeof WORLD!=='undefined'&&WORLD.height)||900;
  for(let i=0;i<spec.hits.length;i++){
   const hit=spec.hits[i],local=age-(hit-lead);if(local<0)continue;
   const lock=info.spearLock||(info.spearLock={}),tid=lock[i]||(lock[i]=info.plan&&info.plan[i]?info.plan[i].targets[0]:(info.targets||[])[Math.min(i,(info.targets||[]).length-1)]);
   const t=tid?getUnit(tid):null;if(!t)continue;
   const th=authoredBodyHeight(t),sx=o.x+o.f*o.bh*o.k*.45,sy=o.y+Math.sin(i*2.1)*o.bh*o.k*.45,ex=t.x,ey=t.y-th*.5;
   const vx=(ex-sx)/lead,vy=(ey-sy)/lead,x=sx+vx*local,y=sy+vy*local;
   if(x<-300||x>W0+300||y<-300||y>H0+300||local>lead+900)continue;
   const mirror=vx<0,angle=Math.atan2(vy,Math.abs(vx))*(mirror?-1:1);
   drawAuthoredVfxClip(ctx,def,st.spear,local%loopMs,x,y,o.bh*(Number(st.spearScale)||.27),{mirror,rotate:angle});
  }
 }
}
// ---- spearTube.ring (Long Kỳ Lệnh Chủ, owner 22/12/2026) ----------------------------------------------------------
// Owner: "vòng thương sau mày làm thành elip ... tao còn gửi hình game mẫu" (and earlier the same day: "vòng giáo chuẩn
// bị phi xuống sẽ xếp như này"). The 14 painted banner-spears (the `spear` clip's spear-and-banner part, without its
// flight trail) stand on an upright ellipse beside and behind the caster: a ring seen from the side at an angle, every
// spear level and parallel, tip toward the enemy, the near arc large and bright, the far arc smaller and dimmer, both
// arcs closing at the top and bottom, hollow middle. Every phase is that ellipse: the spears burst out of its core onto
// it (light gathers in the core), it turns slowly, spins up with painted after-images, slows and pulls back while it
// gathers, kicks toward the enemy on the first shot, then each spear leaves from its own place on the ring `lead` ms
// before its hit and flies on as the full painted spear (trail included). Hits, damage and sound are untouched.
// ring: {r: half height as a share of the fitted size, rx: width / height, len: spear length / half height,
//        far: [scale, alpha] of the far arc, spin: [[ms after release, turns per second], ...], burst: ms,
//        pull: [from, to] ms of the gather pull-back (to = first shot), kick: share of r}
function authoredRingSpin(knots,t){
 // turns done by `t` ms after release: the integral of the piecewise-linear turns-per-second curve
 let a=0;
 for(let j=1;j<knots.length;j++){
  const [t0,w0]=knots[j-1],[t1,w1]=knots[j];if(t<=t0)break;
  const e=Math.min(t,t1),d=e-t0,w=w0+(w1-w0)*(d/Math.max(1,t1-t0));a+=(w0+w)*.5*d/1000;if(t<=t1)return a;
 }
 const last=knots[knots.length-1];return a+(t>last[0]?last[1]*(t-last[0])/1000:0);
}
function authoredSpearRingPose(info,st,o,t,i){
 const g=st.ring,n=info.spec.hits.length,R=(Number(g.r)||.42)*o.size,RX=R*(Number(g.rx)||.34),f=o.f;
 const burst=Number(g.burst)||420,stg=g.wheel?1:Math.min(1,Math.max(0,(t-i*16)/Math.max(1,burst-n*16)));   // with `wheel` the spears arrive from the first ring, already open
 const open=stg<=0?0:1+2.2*Math.pow(stg-1,3)+1.2*Math.pow(stg-1,2);   // ease-out with a small overshoot
 const th=2*Math.PI*(authoredRingSpin(g.spin||[[0,.35],[9999,.35]],t)+i/n),d=Math.cos(th);
 const pull=g.pull||[1000,1300],kick=Number(g.kick)||.12;
 let dx=0;
 if(t>pull[0]&&t<pull[1])dx=-f*R*.1*Math.sin(Math.PI*.5*(t-pull[0])/(pull[1]-pull[0]));
 else if(t>=pull[1])dx=f*R*(kick+.1)*Math.exp(-(t-pull[1])/160)-f*R*.1*Math.exp(-(t-pull[1])/60);
 const far=g.far||[.78,.5],sc=far[0]+(1-far[0])*(d+1)*.5,al=far[1]+(1-far[1])*(d+1)*.5;
 return {x:o.x+dx+f*RX*d*open,y:o.y+R*Math.sin(th)*open,d,scale:sc*Math.max(.35,Math.min(1,open)),alpha:al*Math.min(1,stg*2.5)};
}
// ring.wheel (owner 22/12/2026, Long Kỳ Lệnh Chủ): the FIRST spear ring. "cái vòng đầu tiên này cũng cần chậm 1 giây để ulti
// cảm thấy hoành tráng hơn", trimmed with "cái vòng đó đầu đó giảm khoảng nửa 1/3 giây đi", "vòng đầu thì e thêm hiệu ứng hội
// tụ cả tinh tuý ánh sáng vào vòng đầu tiên", and after the ellipse went in "cái vòng thương thứ nhất đang bị bỏ qua": a
// round, face-on wheel of the 14 spears, tips outward, bursting from the core and turning slowly while light gathers into
// its heart; over its last `turn` ms every spear swings level and slides onto its place on the upright ellipse
// ("vòng thương sau mày làm thành elip"), which then plays exactly as before, `ms` later. t: ms after release, < ms.
// wheel: {ms, turn, r: radius / ring.r, len: spear length / ring.r, spin: turns per second, burst: ms, gather: [from, to] ms}
function authoredSpearWheelPose(info,st,o,t,i){
 const g=st.ring,w=g.wheel,n=info.spec.hits.length,R=(Number(g.r)||.42)*o.size,f=o.f,W=Number(w.ms)||1000,T=Math.min(W,Number(w.turn)||300);
 const burst=Number(w.burst)||380,stg=Math.min(1,Math.max(0,(t-i*14)/Math.max(1,burst-n*14)));
 const open=stg<=0?0:1+2.2*Math.pow(stg-1,3)+1.2*Math.pow(stg-1,2);
 const th=2*Math.PI*(i/n-(Number(w.spin)||.12)*(W-t)/1000);          // lands on the ellipse's own starting angle at t = ms
 const u0=Math.min(1,Math.max(0,(t-(W-T))/T)),u=u0*u0*(3-2*u0),r0=Math.min(1,u0*1.5),ur=r0*r0*(3-2*r0);   // level first, then slide and grow
 const e=authoredSpearRingPose(info,st,o,0,i),rw=(Number(w.r)||.75)*R*open;
 const wx=o.x+f*rw*Math.cos(th),wy=o.y+rw*Math.sin(th);
 let rot=Math.atan2(Math.sin(th),f*Math.cos(th))-(f<0?Math.PI:0);rot=Math.atan2(Math.sin(rot),Math.cos(rot));
 const lw=(Number(w.len)||.5)/(Number(g.len)||.75);
 return {x:wx+(e.x-wx)*u,y:wy+(e.y-wy)*u,d:e.d*u,rot:rot*(1-ur),scale:(lw*(1-u)+e.scale*u)*Math.max(.35,Math.min(1,open)),alpha:(1-u+e.alpha*u)*Math.min(1,stg*2.5)};
}
// the spear-and-banner part of the flying-spear cell, `len` long, centred on (x,y): from cell x `headFrom` the thin
// shaft (rows above `shaftRows`, the cyan flight trail runs below it) and from the pivot on the whole height (banner + tip)
function drawAuthoredRingSpear(ctx,def,key,x,y,len,mirror,alpha,blend,t,thick){
 const c=def.clips[key];if(!c||!(len>0)||!(alpha>0))return;
 const head=Number(c.headFrom)||200,rows=Number(c.shaftRows)||13,s=len/(c.cellW-head),m=mirror?-1:1;
 const X=cx=>x+m*(cx-c.pivot)*s,Y=cy=>y+(cy-c.foot)*s,box=(a,b,top,bot)=>{const l=Math.min(X(a),X(b));ctx.rect(l,Y(top),Math.abs(X(b)-X(a)),Y(bot)-Y(top));};
 // `thick` (ring.thick) draws the spear chunkier than its flight sprite, about its own centre line
 ctx.save();if(thick&&thick!==1){ctx.translate(x,y);ctx.scale(1,thick);ctx.translate(-x,-y);}ctx.beginPath();box(head,c.pivot,0,rows);box(c.pivot,c.cellW,0,c.cellH);ctx.clip();
 const frame=Math.floor(Math.max(0,t)/(c.frameMs||60))%Math.max(1,c.frames);
 authoredSprite(ctx,def,key,frame,x,y,s,mirror,{alpha,blend});ctx.restore();
}
function drawAuthoredSpearRing(ctx,info,st,o,t,rel){
 const spec=info.spec,def=info.def,g=st.ring,n=spec.hits.length,lead=Math.max(60,Number(st.lead)||180),sc=def.clips[st.spear];if(!sc)return;
 const R=(Number(g.r)||.42)*o.size,RX=R*(Number(g.rx)||.34),len=R*(Number(g.len)||.75),mirror=o.f<0,thick=Number(g.thick)||1;
 const W0=(typeof WORLD!=='undefined'&&WORLD.width)||1600,H0=(typeof WORLD!=='undefined'&&WORLD.height)||900,loopMs=sc.frames*(sc.frameMs||60);
 const wh=g.wheel,WM=wh?Number(wh.ms)||1000:0;
 if(wh&&t<WM){drawAuthoredSpearWheel(ctx,info,st,o,t,len,mirror,thick);return;}
 t-=WM;   // the ellipse keeps its own timeline, starting when the first ring has turned onto it
 const launchAt=i=>spec.hits[i]-lead-rel-WM,pull=g.pull||[1000,1300];
 // light gathers in the hollow core while the ring opens, and again while it pulls back before the first shot
 const glow=Math.max(wh?0:Math.max(0,1-Math.abs(t-260)/320),Math.max(0,1-Math.abs(t-pull[1]+60)/260)*.85);
 if(glow>0&&launchAt(n-1)>t){ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(o.x,o.y);ctx.scale(Math.max(.2,RX/R),1);
  const gr=ctx.createRadialGradient(0,0,0,0,0,R*.9);gr.addColorStop(0,`rgba(255,236,170,${.5*glow})`);gr.addColorStop(.35,`rgba(95,211,255,${.3*glow})`);gr.addColorStop(1,'rgba(40,120,255,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,R*.9,0,Math.PI*2);ctx.fill();ctx.restore();}
 const ring=[];for(let i=0;i<n;i++)if(t<launchAt(i))ring.push([i,authoredSpearRingPose(info,st,o,t,i)]);
 ring.sort((a,b)=>a[1].d-b[1].d);
 // painted after-images trail the spears while the ring spins fast
 const knots=g.spin||[[0,.35],[9999,.35]],w=(authoredRingSpin(knots,t+20)-authoredRingSpin(knots,t))*50,ghost=Math.max(0,Math.min(1,(w-.7)/.8));
 for(const [i,p] of ring){
  if(ghost>0)for(const [back,a] of [[28,.34],[56,.17]]){const q=authoredSpearRingPose(info,st,o,t-back,i);drawAuthoredRingSpear(ctx,def,st.spear,q.x,q.y,len*q.scale,mirror,a*ghost*q.alpha,'lighter',t,thick);}
  drawAuthoredRingSpear(ctx,def,st.spear,p.x,p.y,len*p.scale,mirror,p.alpha,null,t+i*37,thick);
  if(p.d>.2)drawAuthoredRingSpear(ctx,def,st.spear,p.x,p.y,len*p.scale,mirror,p.alpha*.55*(p.d-.2)/.8,'lighter',t+i*37,thick);   // near arc reads bright
 }
 // launched spears: from their own place on the ring to the planned target, then straight on out of the world
 for(let i=0;i<n;i++){
  const local=t-launchAt(i);if(local<0)continue;
  const lock=info.spearLock||(info.spearLock={}),tid=lock[i]||(lock[i]=info.plan&&info.plan[i]?info.plan[i].targets[0]:(info.targets||[])[Math.min(i,(info.targets||[]).length-1)]);
  const tu=tid?getUnit(tid):null;if(!tu)continue;
  const from=(info.spearFrom||(info.spearFrom={}))[i]||(info.spearFrom[i]=authoredSpearRingPose(info,st,o,launchAt(i),i));
  const th=authoredBodyHeight(tu),sx=from.x,sy=from.y,ex=tu.x,ey=tu.y-th*.5,vx=(ex-sx)/lead,vy=(ey-sy)/lead,x=sx+vx*local,y=sy+vy*local;
  if(x<-300||x>W0+300||y<-300||y>H0+300||local>lead+900)continue;
  const fm=vx<0,angle=Math.atan2(vy,Math.abs(vx))*(fm?-1:1),grow=Math.min(1,local/120);
  const h0=len*from.scale*sc.cellH/(sc.cellW-(Number(sc.headFrom)||200)),h1=o.bh*(Number(st.spearScale)||.27);
  drawAuthoredVfxClip(ctx,def,st.spear,local%loopMs,x,y,h0+(h1-h0)*grow,{mirror:fm,rotate:angle});
 }
}
// the first ring (ring.wheel): light motes and streaks spiral in from all around and gather into a soft heart, painted
// source-over in water blue and gold at capped alpha so nothing turns white; then the 14 spears on the wheel.
function drawAuthoredSpearWheel(ctx,info,st,o,t,len,mirror,thick){
 const def=info.def,g=st.ring,w=g.wheel,n=info.spec.hits.length,R=(Number(g.r)||.42)*o.size,ga=w.gather||[60,880];
 const env=Math.min(1,Math.max(0,(t-ga[0])/150))*Math.min(1,Math.max(0,(ga[1]-t)/180));
 if(env>0){
  const hash=k=>{const v=Math.sin(k*12.9898+78.233)*43758.5453;return v-Math.floor(v);};
  ctx.save();ctx.lineCap='round';
  for(let k=0;k<56;k++){
   const ph=hash(k),a0=hash(k+.37)*Math.PI*2,r0=R*(.95+.25*hash(k+.71)),life=520+260*hash(k+.13),sp=(hash(k+.5)<.5?-1:1)*(.7+.7*hash(k+.9)),big=hash(k+.3)<.3;
   if(t-ga[0]<ph*life)continue;
   const q=((t-ga[0])/life+ph)%1,at=x=>{const v=Math.pow(Math.max(0,x),1.7),r=r0*(1-v)+R*.06*v,a=a0+sp*v;return [o.x+Math.cos(a)*r,o.y+Math.sin(a)*r];};
   const fade=env*Math.min(1,q*5)*(1-Math.min(1,Math.max(0,(q-.85)/.15)));if(fade<=0)continue;
   const p0=at(q),p1=at(q-.07);
   ctx.strokeStyle=`rgba(80,190,255,${(.55*fade).toFixed(3)})`;ctx.lineWidth=Math.max(1,R*(big?.022:.014));ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.lineTo(p0[0],p0[1]);ctx.stroke();
   ctx.fillStyle=`rgba(255,200,85,${(.8*fade).toFixed(3)})`;ctx.beginPath();ctx.arc(p0[0],p0[1],R*(big?.024:.014)*(1+q),0,Math.PI*2);ctx.fill();
  }
  const gg=Math.pow(Math.min(1,Math.max(0,(t-ga[0])/(ga[1]-ga[0]))),.8),hr=R*(.14+.2*gg);
  const gr=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,hr);gr.addColorStop(0,`rgba(255,196,90,${(.42*env*gg).toFixed(3)})`);gr.addColorStop(.45,`rgba(70,170,255,${(.3*env*gg).toFixed(3)})`);gr.addColorStop(1,'rgba(40,110,250,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(o.x,o.y,hr,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 const ring=[];for(let i=0;i<n;i++)ring.push([i,authoredSpearWheelPose(info,st,o,t,i)]);
 ring.sort((a,b)=>a[1].d-b[1].d);
 for(const [i,p] of ring){
  ctx.save();if(p.rot){ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.translate(-p.x,-p.y);}
  drawAuthoredRingSpear(ctx,def,st.spear,p.x,p.y,len*p.scale,mirror,p.alpha,null,t+i*37,thick);
  if(p.d>.2)drawAuthoredRingSpear(ctx,def,st.spear,p.x,p.y,len*p.scale,mirror,p.alpha*.55*(p.d-.2)/.8,'lighter',t+i*37,thick);
  ctx.restore();
 }
}
// ---- hero.json battle.actions.ultimate.volley (Thổ A, owner 15/12/2026) ------------------------------------------
// Owner: "dùng chiêu đánh thường ATK để làm thành ulti có thể ném nhiều người nhiều lượt hay nhiều lao hơn", with no
// portrait cut-in. The body plays the ATK clip (basic) on its own frame schedule (volley.frames): crouch, jump, a
// whirl that gathers wind, then a throw pose on every wave. The javelins are the painted ATK javelin sprite
// (volley.javelin), the rain and the final spear land with the painted ulti clip (volley.splash). Waves:
//  fan    one javelin per enemy, staggered by distance, straight from the hand.
//  twin   two per enemy: a straight one and a translucent golden ghost javelin on a high arc (its own hit index).
//  rain   javelins hurled straight up out of frame, then they rain down slanted on every enemy plus a few that
//         stick into the ground around them (decoys: no damage).
//  giant  a giant javelin forms over the hero during the charge pose, flies on a high arc and stakes the middle of
//         the enemy line; every enemy is hit in a ripple outwards from the impact (cinematic.feel lands here).
//  bounce (Cốt Luân Thiết Nữ, owner 16/12/2026) one wheel ricochets from enemy to enemy, nearest first, every
//         enemy is hit as the wheel reaches it, then the wheel flies back to the hand (`back` ms, 0 = it fades out).
//  vortex (Cốt Luân) `n` wheels are hurled one after another and spiral into a point over the middle of the enemy
//         line, where the painted ulti clip (`clip`) plays with its impact frame (`impactFrame`) on `land`; every
//         enemy is hit in a ripple outwards from the impact (cinematic.feel lands here).
// Optional, per hero (Thổ A leaves them out and keeps its exact look): `hitBurst` {vfx, start, end, at:[x,y] cell
// point put on the target, scale} is the burst drawn on a target where a thrown piece lands; a `javelin` clip with
// more than one frame alternates its frames every `frameMs` (painted spin).
// Each enemy takes its hit when ITS javelin lands (e.resolveAuthoredImpact per target and hit index). Opt-in: heroes
// without `volley` never reach this code.
function authoredVolleyFrame(v,age,frames){
 let f=0;for(const [at,fr] of (v.frames||[])){if(age>=at)f=fr;else break;}
 return Math.max(0,Math.min(frames-1,f));
}
function authoredVolleyHover(u,v,age,duration){
 const h=v.hover;if(!h)return 0;const from=Number(h.from)||0;if(age<=from)return 0;
 return authoredHoverOffset(u,h,age-from,Math.max(1,duration-from));
}
// ATK frames that already paint the spear leaving the hand (or lying on the ground) are cropped: the volley draws its own.
function authoredVolleyClipRight(v,frame){return (v.cropFrames||[]).includes(frame)&&Number.isFinite(Number(v.clipRight))?Number(v.clipRight):undefined;}
function authoredVolleyDuration(spec){return Math.max(spec.recovery,spec.vfxEnd||0,...spec.hits);}
function authoredVolleyTop(){return (typeof view!=='undefined'&&view.scale>0)?Math.max(0,-view.offsetY/view.scale):0;}
function authoredVolleyPlan(spec,actor,foes,targetIds){
 const v=spec.volley,ids=new Set(targetIds),bh=authoredBodyHeight(actor),f=authoredFacing(actor);
 const T=foes.filter(t=>ids.has(t.id)).sort((a,b)=>Math.hypot(a.x-actor.x,a.y-actor.y)-Math.hypot(b.x-actor.x,b.y-actor.y)||String(a.id).localeCompare(String(b.id)));
 const shots=[],hits=[],rnd=authoredRng(((actor.x*31+actor.y*17)|0)+T.length*101);
 const pool=T.length?T:foes;
 const cx=pool.length?pool.reduce((n,t)=>n+t.x,0)/pool.length:actor.x+f*bh*3,cy=pool.length?pool.reduce((n,t)=>n+t.y,0)/pool.length:actor.y;
 const xs=pool.map(t=>t.x),ys=pool.map(t=>t.y);
 for(let w=0;w<(v.waves||[]).length;w++){
  const W=v.waves[w],st=Number(W.stagger)||0;
  if(W.pattern==='fan'||W.pattern==='twin'){
   T.forEach((t,i)=>{
    const launch=W.throw+i*st,land=launch+(Number(W.flight)||320);
    shots.push({w,kind:'line',id:t.id,launch,land,hit:W.hit});hits.push({w,id:t.id,at:land,hit:W.hit,kind:'line'});
    if(W.ghost){const g=W.ghost,gl=launch+(Number(g.delay)||0),gd=gl+(Number(g.flight)||460);
     shots.push({w,kind:'arc',ghost:true,id:t.id,launch:gl,land:gd,hit:g.hit,arc:Number(g.arc)||.9,alpha:Number(g.alpha)||.6});hits.push({w,id:t.id,at:gd,hit:g.hit,kind:'arc'});}
   });
  }else if(W.pattern==='rain'){
   const n=Math.min(12,T.length+(Number(W.decoys)||0)),rise=Number(W.rise)||300,fall=Number(W.fall)||240;
   for(let k=0;k<n;k++)shots.push({w,kind:'rise',launch:W.throw+k*22,land:W.throw+k*22+rise,tilt:(k/(Math.max(1,n-1))-.35)*.5});
   T.forEach((t,i)=>{const land=W.land+i*st;shots.push({w,kind:'fall',id:t.id,launch:land-fall,land,hit:W.hit});hits.push({w,id:t.id,at:land,hit:W.hit,kind:'fall'});});
   const span=Math.max(1,T.length*st+120),nd=Math.min(12-T.length,Number(W.decoys)||0);
   const x0=Math.min(...xs,cx)-bh*.55,x1=Math.max(...xs,cx)+bh*.55,y0=Math.min(...ys,cy)-bh*.25,y1=Math.max(...ys,cy)+bh*.2;
   for(let k=0;k<nd;k++){const land=W.land-50+Math.round(span*(k+.5)/nd);
    shots.push({w,kind:'fall',decoy:true,gx:x0+(x1-x0)*rnd(),gy:y0+(y1-y0)*rnd(),launch:land-fall,land,hit:-1,small:.7+rnd()*.25});}
  }else if(W.pattern==='giant'){
   const land=W.throw+(Number(W.flight)||480),ripple=Number(W.ripple)||0;
   shots.push({w,kind:'giant',gx:cx,gy:cy,launch:W.throw,land,size:Number(W.size)||2.6,arc:Number(W.arc)||1.1,charge:Number(W.charge)||440});
   const dmax=Math.max(1,...T.map(t=>Math.hypot(t.x-cx,t.y-cy)));
   T.forEach(t=>{const at=land+Math.round(ripple*Math.hypot(t.x-cx,t.y-cy)/dmax);shots.push({w,kind:'quake',id:t.id,launch:at,land:at,hit:W.hit});hits.push({w,id:t.id,at,hit:W.hit,kind:'quake'});});
  }else if(W.pattern==='bounce'){
   // ricochet order: the enemy nearest the caster first, then always the nearest one not hit yet
   const rest=[...T],order=[];let cur={x:actor.x,y:actor.y};
   while(rest.length){rest.sort((a,b)=>Math.hypot(a.x-cur.x,a.y-cur.y)-Math.hypot(b.x-cur.x,b.y-cur.y)||String(a.id).localeCompare(String(b.id)));cur=rest.shift();order.push(cur);}
   const first=W.throw+(Number(W.flight)||300),leg=Number(W.leg)||160;
   const path=order.map((t,i)=>({id:t.id,at:first+i*leg}));
   if(path.length){shots.push({w,kind:'bounce',launch:W.throw,path,hop:Number.isFinite(Number(W.hop))?Number(W.hop):.35,back:Math.max(0,Number(W.back)||0),land:path[path.length-1].at});
    for(const p of path)hits.push({w,id:p.id,at:p.at,hit:W.hit,kind:'bounce'});}
  }else if(W.pattern==='vortex'){
   const land=Number(W.land)||W.throw+600,n=Math.max(1,Math.min(10,Number(W.n)||6)),fl=Number(W.flight)||420,lift=Number.isFinite(Number(W.lift))?Number(W.lift):.55,swirl=Number(W.swirl)||.9;
   for(let k=0;k<n;k++){const l=W.throw+k*st;shots.push({w,kind:'spiral',launch:l,land:Math.min(land-20,l+fl),gx:cx,gy:cy,lift,swirl:(k%2?-1:1)*swirl*(1-.25*(k/n))});}
   shots.push({w,kind:'vortex',gx:cx,gy:cy,launch:land,land,lift,size:Number(W.size)||2.8,clip:W.clip||v.splash,impactFrame:Number.isFinite(Number(W.impactFrame))?Number(W.impactFrame):12});
   // the ring of hits spreads from the burst: the enemy nearest its centre is hit ON the burst frame (land), the
   // farthest `ripple` ms later, so the cinematic's hitstop at hits[i] and the painted flash coincide
   const ripple=Number(W.ripple)||0,ds=T.map(t=>Math.hypot(t.x-cx,t.y-cy)),dmin=Math.min(...ds),span=Math.max(1,Math.max(...ds)-dmin);
   T.forEach((t,i)=>{const at=land+Math.round(ripple*(ds[i]-dmin)/span);shots.push({w,kind:'burst',id:t.id,launch:at,land:at,hit:W.hit});hits.push({w,id:t.id,at,hit:W.hit,kind:'vortex'});});
  }
 }
 hits.sort((a,b)=>a.at-b.at||a.hit-b.hit);
 return {shots,hits,targets:T.map(t=>t.id),cx,cy,facing:f,duration:authoredVolleyDuration(spec)};
}
async function authoredVolleyHits(info,cast,e,wait,trace,presentationId){
 const actor=info.actor,spec=info.spec,def=info.def,v=spec.volley;
 const foes=(typeof units==='undefined'?[]:units).filter(u=>u&&u.team!==actor.team&&u.hp>0);
 info.volley=authoredVolleyPlan(spec,actor,foes,info.targets);
 const ev=[],firstLand=new Map();
 for(const W of v.waves||[]){if(W.cue&&W.throw>spec.release)ev.push({at:W.throw,cues:[].concat(W.cue)});}
 for(const h of info.volley.hits){ev.push({at:h.at,hit:h});if(!firstLand.has(h.w))firstLand.set(h.w,h.at);}
 for(const [w,at] of firstLand){const W=v.waves[w];if(W.landCue)ev.push({at,cues:[].concat(W.landCue),pre:true});}
 ev.sort((a,b)=>a.at-b.at||(b.pre?1:0)-(a.pre?1:0));
 const done=new Set(),finale=Math.max(...(v.waves||[]).map(W=>Number(W.hit)||0));let big=false;
 const reduced=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
 for(const x of ev){
  if(!await wait(x.at))return false;
  if(x.cues){for(const c of x.cues)authoredPlay(c,info.abort.signal,info.clock.rate);continue;}
  const h=x.hit;
  trace?.marker('impact',{actionId:presentationId,hit:h.hit,target:h.id});
  if(window.__HV_VFX_TIMING_PROOF_ENABLED)(window.__HV_VFX_TIMING_PROOF??=[]).push({actor:actor.id,hero:def.slug,kind:info.kind,marker:'volley-hit',target:h.id,hit:h.hit,at:performance.now()});
  if(h.hit===finale&&!big){big=true;authoredUltImpact(info,h.hit);}
  else if(!reduced&&h.kind!=='quake'&&h.kind!=='vortex'){const cv=document.querySelector('canvas');if(cv?.animate)cv.animate([{transform:'translate(0,0)'},{transform:'translate(2px,-1px)'},{transform:'translate(-1px,1px)'},{transform:'translate(0,0)'}],{duration:120,easing:'ease-out'});}
  e.resolveAuthoredImpact(actor.id,cast.castId,h.id,h.hit);done.add(h.id+':'+h.hit);
  if(typeof authoredFeelImpact==='function')authoredFeelImpact(info,h.hit,h.id);
  updateTeamCounters();splusStateView();
 }
 // a cast target missing from the plan (should not happen) still takes every hit
 const idx=[...new Set((v.waves||[]).flatMap(W=>[W.hit,W.ghost?.hit]).filter(Number.isInteger))];
 for(const id of info.targets)for(const i of idx)if(!done.has(id+':'+i)){e.resolveAuthoredImpact(actor.id,cast.castId,id,i);done.add(id+':'+i);}
 updateTeamCounters();splusStateView();
 return true;
}
// One javelin sprite. heightPx follows drawAuthoredVfxClip (the clip cell height on screen); the sprite points at +x.
// A clip with several frames (Cốt Luân's wheel) alternates them on the action clock: the painted spin.
var authoredVolleyAge=0;
function authoredVolleyJav(ctx,def,key,x,y,dx,dy,heightPx,alpha,lighter){
 const c=def.clips[key];if(!c||!(alpha>0.01))return;
 const mirror=dx<0,ang=Math.atan2(dy,Math.abs(dx))*(mirror?-1:1);
 const fr=c.frames>1?Math.floor(Math.max(0,authoredVolleyAge)/(c.frameMs||70))%c.frames:0;
 if(lighter){ctx.save();ctx.globalCompositeOperation='lighter';}
 authoredSprite(ctx,def,key,fr,x,y,heightPx/c.cellH,mirror,{rotate:ang,alpha:Math.min(1,alpha)});
 if(lighter)ctx.restore();
}
// The painted ulti clip from `start` frame, planted so its landing point sits on (x, groundY).
function authoredVolleySplash(ctx,def,v,local,x,groundY,heightPx,start,mirror,alpha){
 const c=def.clips[v.splash];if(!c||local<0)return;const fr=start+Math.floor(local/(c.frameMs||90));if(fr>=c.frames)return;
 const s=heightPx/c.cellH,g=v.splashGround||[0,0],ox=(Number(g[0])||0)*s*(mirror?-1:1);
 authoredSprite(ctx,def,v.splash,fr,x-ox,groundY-(Number(g[1])||0)*s,s,mirror,alpha!=null&&alpha<1?{alpha}:{});
}
// The burst where a thrown piece lands on a target: volley.hitBurst when declared, else (Thổ A) the green smoke burst
// of the ulti clip from frame 15, exactly as before.
function authoredVolleyBurst(ctx,def,v,local,t,th,small,mirror){
 const b=v.hitBurst;
 if(!b){const c=def.clips[v.splash];if(!c||local>=900)return;drawAuthoredVfxClip(ctx,def,v.splash,local+15*(c.frameMs||90),t.x,t.y-th*.5,th*(small?.7:.85),{mirror});return;}
 const c=def.clips[b.vfx];if(!c||local<0)return;
 const fm=c.frameMs||60,start=Number(b.start)||0,end=Math.min(c.frames-1,Number.isFinite(Number(b.end))?Number(b.end):c.frames-1);
 const pos=local/fm,fr=start+Math.floor(pos);if(fr>end)return;
 const s=th*(Number(b.scale)||.9)*(small?.8:1)/c.cellH,at=b.at?[(Number(b.at[0])||0)+(Number(c.padLeft)||0),(Number(b.at[1])||0)+(Number(c.padTop)||0)]:[c.pivot,c.foot];
 const ox=((Number(at[0])||c.pivot)-c.pivot)*s*(mirror?-1:1),oy=((Number(at[1])||c.foot)-c.foot)*s;
 const left=end-start+1-pos,alpha=left<1?Math.max(0,left):1;
 authoredSprite(ctx,def,b.vfx,fr,t.x-ox,t.y-th*.5-oy,s,mirror,alpha<1?{alpha}:{});
}
function drawAuthoredVolleys(ctx,time){
 if(typeof authoredActions==='undefined'||!authoredActions)return;
 for(const info of authoredActions){
  const v=info.spec&&info.spec.volley,V=info.volley;if(!v||!V||!info.start||info.battleId!==state.battleId)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  authoredVolleyAge=age;
  try{drawAuthoredVolley(ctx,info,v,V,age,time);}catch(err){window.__HV_VOLLEY_ERROR=String(err&&err.stack||err);}
 }
}
function drawAuthoredVolley(ctx,info,v,V,age,time){
 const def=info.def,u=info.actor,bh=authoredBodyHeight(u),f=V.facing,key=v.javelin,base=bh*(Number(v.scale)||.45);
 const reduced=typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION,trails=reduced?0:3;
 const hy=authoredVolleyHover(u,v,age,V.duration),hx=u.x+f*bh*v.from[0],hyy=u.y-hy-bh*v.from[1];
 const clip=def.clips[v.splash],splashMs=clip?clip.frames*(clip.frameMs||90):0;
 const top=authoredVolleyTop(),lean=38*Math.PI/180;
 for(const s of V.shots){
  const t=s.id!=null?getUnit(s.id):null;
  if(s.kind==='line'||s.kind==='arc'){
   if(!t)continue;const th=authoredBodyHeight(t),ex=t.x,ey=t.y-th*.5;
   if(age>=s.launch&&age<=s.land){
    const pos=p=>{const q=Math.max(0,Math.min(1,p));return {x:hx+(ex-hx)*q,y:hyy+(ey-hyy)*q-(s.kind==='arc'?bh*s.arc*4*q*(1-q):0),dx:ex-hx,dy:(ey-hyy)-(s.kind==='arc'?bh*s.arc*4*(1-2*q):0)};};
    const p=(age-s.launch)/Math.max(1,s.land-s.launch),a=s.ghost?s.alpha:1;
    for(let j=trails;j>=1;j--){const q=pos(p-j*.07);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,base*(1-j*.06),a*.22*(1-j/(trails+1)),true);}
    const q=pos(p);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,base*(s.ghost?1.08:1),a,!!s.ghost);
    if(s.ghost)authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,base*1.25,a*.35,true);
   }else if(age>s.land&&age<s.land+900){
    // the burst the thrown piece leaves on the body (Thổ A: the green smoke of basic.impact startFrame 15)
    authoredVolleyBurst(ctx,def,v,age-s.land,t,th,!!s.ghost,f<0);
   }
  }else if(s.kind==='rise'){
   if(age<s.launch||age>s.land)continue;
   const p=(age-s.launch)/Math.max(1,s.land-s.launch),e=p*p,dist=(hyy-top)+bh*1.6,ang=-Math.PI/2+f*s.tilt;
   const dx=Math.cos(ang),dy=Math.sin(ang);
   for(let j=trails;j>=0;j--){const q=Math.max(0,e-j*.06);authoredVolleyJav(ctx,def,key,hx+dx*dist*q,hyy+dy*dist*q,dx,dy,base,j?.2*(1-j/(trails+1)):1,!!j);}
  }else if(s.kind==='fall'){
   const gx=t?t.x:s.gx,gy=t?t.y:s.gy;if(gx==null)continue;
   const k=s.decoy?s.small:1,th=t?authoredBodyHeight(t):bh,len=base*k*(clip&&def.clips[key]?def.clips[key].cellW/def.clips[key].cellH:2.7);
   if(age>=s.launch&&age<s.land){
    const dx=f*Math.cos(lean),dy=Math.sin(lean),L=Math.max(bh*2,(gy-top+bh*1.4)/dy),p=(age-s.launch)/Math.max(1,s.land-s.launch),e=.35*p+.65*p*p;
    for(let j=trails;j>=0;j--){const q=Math.max(0,e-j*.07),tipx=gx-dx*L*(1-q),tipy=gy-dy*L*(1-q);
     authoredVolleyJav(ctx,def,key,tipx-dx*len*.45,tipy-dy*len*.45,dx,dy,base*k,j?.22*(1-j/(trails+1)):1,!!j);}
   }else if(age>=s.land&&age<s.land+splashMs){
    authoredVolleySplash(ctx,def,v,age-s.land,gx,gy,th*(s.decoy?.75*k:1.05),8,f<0,s.decoy?.9:1);
   }
  }else if(s.kind==='giant'){
   const size=s.size,gh=base*size,len=gh*(def.clips[key]?def.clips[key].cellW/def.clips[key].cellH:2.7);
   const ox=hx-f*bh*.1,oy=hyy-bh*1.05,aim=Math.atan2(s.gy-oy,(s.gx-ox));
   const from=s.launch-s.charge;
   if(age>=from&&age<s.launch){
    // anticipation: the giant spear forms over the hero, tilted up, trembling, before it is hurled
    const p=authoredFeelSm((age-from)/Math.max(1,s.charge)),wob=reduced?0:Math.sin(time/28)*bh*.02*p,tilt=aim-f*.45;
    const dx=Math.cos(tilt),dy=Math.sin(tilt),sc=.55+.45*p;
    authoredVolleyJav(ctx,def,key,ox+wob,oy-bh*.15*p,dx,dy,gh*sc,p,false);
    authoredVolleyJav(ctx,def,key,ox+wob,oy-bh*.15*p,dx,dy,gh*sc*1.12,.45*p*(.75+.25*Math.sin(time/45)),true);
   }else if(age>=s.launch&&age<s.land){
    const pos=p=>{const q=Math.max(0,Math.min(1,p)),sx=ox,sy=oy-bh*.15,ex=s.gx,ey=s.gy,A=bh*s.arc;
     const tx=sx+(ex-sx)*q,ty=sy+(ey-sy)*q-A*4*q*(1-q),ddx=ex-sx,ddy=(ey-sy)-A*4*(1-2*q),n=Math.hypot(ddx,ddy)||1;
     return {x:tx-ddx/n*len*.45*q,y:ty-ddy/n*len*.45*q,dx:ddx,dy:ddy};};
    const p=(age-s.launch)/Math.max(1,s.land-s.launch),e=.25*p+.75*p*p;
    for(let j=trails+1;j>=1;j--){const q=pos(e-j*.05);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,gh*(1-j*.04),.24*(1-j/(trails+2)),true);}
    const q=pos(e);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,gh,1,false);
    authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,gh*1.1,.4,true);
   }else if(age>=s.land&&age<s.land+splashMs){
    const th=bh;authoredVolleySplash(ctx,def,v,age-s.land,s.gx,s.gy,th*size*1.15,7,f<0);
    if(!reduced&&age<s.land+260){ctx.save();ctx.globalCompositeOperation='lighter';authoredVolleySplash(ctx,def,v,age-s.land,s.gx,s.gy,th*size*1.3,7,f<0,.35*(1-(age-s.land)/260));ctx.restore();}
   }
  }else if(s.kind==='quake'){
   if(!t||age<s.land||age>=s.land+splashMs)continue;
   authoredVolleySplash(ctx,def,v,age-s.land,t.x,t.y,authoredBodyHeight(t)*.85,9,f<0,.95);
  }else if(s.kind==='bounce'){
   drawAuthoredVolleyBounce(ctx,def,v,s,age,hx,hyy,base,bh,key,trails,f);
  }else if(s.kind==='spiral'){
   if(age<s.launch||age>s.land)continue;
   const ex=s.gx,ey=s.gy-bh*s.lift,ddx=ex-hx,ddy=ey-hyy,L=Math.hypot(ddx,ddy)||1,nx=-ddy/L,ny=ddx/L,A=bh*s.swirl;
   const pos=p=>{const q=Math.max(0,Math.min(1,p)),k=Math.sin(Math.PI*q)*A;return {x:hx+ddx*q+nx*k,y:hyy+ddy*q+ny*k,dx:ddx+nx*A*Math.PI*Math.cos(Math.PI*q),dy:ddy+ny*A*Math.PI*Math.cos(Math.PI*q)};};
   const p=(age-s.launch)/Math.max(1,s.land-s.launch),e=.3*p+.7*p*p,sc=1-.45*e,fade=p>.8?Math.max(0,(1-p)/.2):1;
   for(let j=trails;j>=1;j--){const q=pos(e-j*.06);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,base*sc*(1-j*.05),.22*fade*(1-j/(trails+1)),true);}
   const q=pos(e);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,base*sc,fade,false);
  }else if(s.kind==='vortex'){
   const c=def.clips[s.clip];if(!c)continue;const fm=c.frameMs||90,from=s.land-s.impactFrame*fm,local=age-from;
   if(local<0||local>=c.frames*fm)continue;
   const gx=s.gx,gy=s.gy-bh*s.lift,hpx=bh*s.size;
   drawAuthoredVfxClip(ctx,def,s.clip,local,gx,gy,hpx,{mirror:f<0});
   // bloom on the impact frames: the same painted frame once more, additive, fading out over 260 ms
   if(!reduced&&age>=s.land&&age<s.land+260){ctx.save();ctx.globalCompositeOperation='lighter';drawAuthoredVfxClip(ctx,def,s.clip,local,gx,gy,hpx*1.12,{mirror:f<0,alpha:.35*(1-(age-s.land)/260)});ctx.restore();}
  }else if(s.kind==='burst'){
   if(!t||age<s.land||age>=s.land+900)continue;
   authoredVolleyBurst(ctx,def,v,age-s.land,t,authoredBodyHeight(t),false,f<0);
  }
 }
}
// One wheel that ricochets through s.path: hand -> first enemy straight, then a hop from enemy to enemy, then
// back to the hand (s.back ms) or a short fade when back is 0. A burst is left on every enemy it reaches.
function drawAuthoredVolleyBounce(ctx,def,v,s,age,hx,hyy,base,bh,key,trails,f){
 const pts=[];for(const p of s.path){const t=getUnit(p.id);if(t)pts.push({x:t.x,y:t.y-authoredBodyHeight(t)*.5,at:p.at,t,th:authoredBodyHeight(t)});}
 if(!pts.length)return;
 for(const p of pts)if(age>=p.at&&age<p.at+900)authoredVolleyBurst(ctx,def,v,age-p.at,p.t,p.th,false,f<0);
 const last=pts[pts.length-1],end=last.at+(s.back||140);
 if(age<s.launch||age>end)return;
 // legs: [from, to, t0, t1, hop]
 const legs=[];let px=hx,py=hyy,pt=s.launch;
 pts.forEach((p,i)=>{legs.push([px,py,p.x,p.y,pt,p.at,i?s.hop:0]);px=p.x;py=p.y;pt=p.at;});
 if(s.back)legs.push([last.x,last.y,hx,hyy,last.at,end,s.hop*.6]);
 const at=a=>{let L=legs[legs.length-1];for(const l of legs)if(a<=l[5]){L=l;break;}
  const q=Math.max(0,Math.min(1,(a-L[4])/Math.max(1,L[5]-L[4]))),H=bh*L[6];
  return {x:L[0]+(L[2]-L[0])*q,y:L[1]+(L[3]-L[1])*q-H*4*q*(1-q),dx:L[2]-L[0],dy:(L[3]-L[1])-H*4*(1-2*q)};};
 if(!s.back&&age>last.at){
  // no return: the wheel keeps going a little and fades
  const k=(age-last.at)/140,L=legs[legs.length-1],n=Math.hypot(L[2]-L[0],L[3]-L[1])||1,dx=(L[2]-L[0])/n,dy=(L[3]-L[1])/n;
  authoredVolleyJav(ctx,def,key,last.x+dx*bh*.8*k,last.y+dy*bh*.8*k,L[2]-L[0],L[3]-L[1],base,1-k,false);return;
 }
 for(let j=trails;j>=1;j--){const q=at(age-j*28);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,base*(1-j*.06),.22*(1-j/(trails+1)),true);}
 const q=at(age);authoredVolleyJav(ctx,def,key,q.x,q.y,q.dx,q.dy,base,1,false);
}
if(typeof window!=='undefined')window.__HV_VOLLEY=()=>[...(typeof authoredActions!=='undefined'&&authoredActions?authoredActions:[])].filter(i=>i.volley).map(i=>({actor:i.actor.id,targets:i.volley.targets,hits:i.volley.hits.map(h=>({id:h.id,hit:h.hit,at:h.at})),shots:i.volley.shots.length,error:window.__HV_VOLLEY_ERROR||null}));
// ---- cuts (opt-in: hero.json battle.actions.<kind>.cuts; Huyết Ảnh, owner design 22/12/2026) -------------------------
// "chỉ khi thu kiếm xong, toàn bộ vết chém mới đồng loạt phát nổ": every cut stays on the target until one hit breaks
// them all at once.
//   {vfx,scale,marks:[{hit,rotate,dx,dy}],burst:{vfx,hit,scale}}
//   one mark stays on the target per listed hit (degrees; dx, dy in body heights); on hit `burst.hit` all of them are
//   replaced by one burst clip
// Draws only: damage, targets and hit times stay with the engine and `hits`.
function authoredCutClips(spec){return [spec.cuts.vfx,spec.cuts.burst.vfx];}
/** What is on the target at `age` (pure, tests call it): the cuts so far, then only the burst. */
function authoredCutMarks(spec,age){
 const c=spec.cuts,out=[];if(!c)return out;
 const boom=Number(spec.hits[c.burst.hit]);
 if(age>=boom)return [{vfx:c.burst.vfx,age:age-boom,scale:c.burst.scale,rotate:0,dx:0,dy:0,burst:true}];
 for(const m of c.marks)if(age>=spec.hits[m.hit])out.push({vfx:c.vfx,age:age-spec.hits[m.hit],scale:c.scale,rotate:m.rotate||0,dx:m.dx||0,dy:m.dy||0});
 return out;
}
function drawAuthoredCuts(ctx,info,age){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 const {def,spec,actor}=info,f=authoredFacing(actor),lasts=key=>{const c=def.clips[key];return c?c.frames*(c.frameMs||60):0;};
 const t=info.targets[0]?getUnit(info.targets[0]):null;
 if(t){
  const h=authoredBodyHeight(t),drift=typeof authoredFeelKnock==='function'?authoredFeelKnock(t,performance.now()):null;
  for(const m of authoredCutMarks(spec,age)){
   if(m.burst&&m.age>=lasts(m.vfx))continue;
   drawAuthoredVfxClip(ctx,def,m.vfx,m.age,t.x+(drift?.dx||0)+m.dx*h*f,t.y-h*.5+m.dy*h,h*(m.scale||1),{mirror:f<0,rotate:m.rotate*Math.PI/180*f});
  }
 }
}
// ---- acting (opt-in: hero.json battle.actions.<kind>.acting; Huyết Ảnh, owner 22/12/2026 "nhìn ko có lực") --------------
// A keyframed cast for an ultimate whose force comes from the whole body: a held wind-up, a lunge far faster than the
// wind-up, a hard stop. The painted frames carry the pose; `keys` carry the weight (where the body is, lean, squash).
//   keys    [{at,ref:'home'|'target',dx,dy,rot,s,sx,sy,a,shake,ease,flip}] dx to the enemy side, dy down, both in body
//           heights; rot in degrees, positive = head towards the enemy; a value left out keeps the previous key's one
//   frames  [[at,frame],...] which drawing of the ultimate clip shows from `at` on
//   ghosts  [{from,to,every,ms,tint,alpha}] afterimages left along the path between from and to
//   clones  [{vfx,frame,keys}] shadow figures with their own path (their clip is drawn at the hero's own size)
//   size    how much larger than the fighters of the target's row everything at the target is drawn (default 1)
//   shade   {alpha,from,full,to,out,hole} darkens every fighter except round the target
//   layers  [{vfx,z:'floor'|'mid'|'over',at,ms,ref,dx,dy,s,sx,sy,rot,a,in,out,grow,hold,span}] painted clips; span
//           [[ref,dx,dy],[ref,dx,dy]] stretches one stroke between two points (sy = its height, extend = how far it
//           runs past the second, both in body heights); a span point's 4th value or `lift` = height above a body there
//   lines   [{at,ms,rot,n,color}] speed lines
// Draws only: the hero never leaves its square for the engine; damage, targets and hit times stay with `hits`.
function authoredActingPlan(st,actor,target){
 const h=authoredBodyHeight(actor);let crop=null;
 if(typeof battleWorldCropForViewport==='function'&&typeof battleViewportSize==='function'){const z=battleViewportSize();crop=battleWorldCropForViewport(z.width,z.height);}
 // k: a body standing at the target's row is drawn at that row's size (the far row is smaller).
 const k=(Number(st.size)||1)*(typeof battleCharacterDepthScale==='function'?battleCharacterDepthScale(target)/battleCharacterDepthScale(actor):1);
 const p={st,h,k,f:authoredFacing(actor),home:{x:actor.x,y:actor.y},target:{x:target.x,y:target.y},targetId:target.id,crop,ally:actor.team===target.team};
 return st.scene?ultActing.plan(p,target):p;
}
function authoredActingH(p,ref){return ref==='stage'&&p.stage?p.stage.h:ref&&ref!=='home'?p.h*p.k:p.h;}
function authoredActingPoint(p,ref,dx,dy,clamp,lift){
 if(lift!=null){const o=authoredActingPoint(p,ref,dx,dy);return {x:o.x,y:o.y+lift*authoredActingH(p,ref)};}
 const g=p.st?.scene?ultActing.base(p,ref):null,o=g?g.o:ref==='target'?p.target:p.home,h=authoredActingH(p,ref);let x=o.x+p.f*(dx||0)*h*(g?g.kx:1),y=o.y+(dy||0)*h*(g?g.ky:1);
 if(clamp!==false&&p.crop&&(dx||0)!==0)x=Math.max(p.crop.left+h*.42,Math.min(p.crop.right-h*.42,x));
 if(clamp!==false&&p.crop&&(dy||0)<-.5)y=Math.min(o.y,Math.max(p.crop.top+h*1.3,y)); // keep a leap under the top bar
 return {x,y};
}
var AUTHORED_ACTING_EASE={step:()=>0,linear:k=>k,in:k=>k*k*k,out:k=>1-Math.pow(1-k,3),io:k=>k*k*(3-2*k),hit:k=>1-Math.pow(1-k,5)};
/** Pose of a key track at `age` (pure apart from the plan's anchors; tests call it). Null before the first key. */
function authoredActingPose(p,keys,age){
 if(!keys.length||age<keys[0].at)return null;
 const full=[];let last={ref:'home',dx:0,dy:0,rot:0,s:1,sx:1,sy:1,a:1,shake:0,flip:false};
 const tall=p.stage&&!p.stage.wide; // a key may carry its own numbers for the tall phone field: por {dx,dy,s} (Vọng Triều's moon hangs above the enemy there too)
 for(const k of keys){last={...last,shake:0,...k};full.push(tall&&last.por?{...last,...last.por}:last);if(k.at>age)break;}
 const b=full.at(-1),a=b.at>age?full.at(-2):b,pa=authoredActingPoint(p,a.ref,a.dx,a.dy,a.clamp);
 const sz=q=>q.s*(q.ref==='home'?1:p.k);
 if(a===b)return {...pa,rot:a.rot,s:sz(a),sx:a.sx,sy:a.sy,a:a.a,flip:a.flip,shake:a.shake,ref:a.ref,home:a.ref==='home'&&!a.dx&&!a.dy};
 const k=(AUTHORED_ACTING_EASE[b.ease]||AUTHORED_ACTING_EASE.io)((age-a.at)/Math.max(1,b.at-a.at)),pb=authoredActingPoint(p,b.ref,b.dx,b.dy,b.clamp),m=(u,v)=>u+(v-u)*k;
 return {x:m(pa.x,pb.x),y:m(pa.y,pb.y),rot:m(a.rot,b.rot),s:m(sz(a),sz(b)),sx:m(a.sx,b.sx),sy:m(a.sy,b.sy),a:m(a.a,b.a),flip:a.flip,shake:a.shake,ref:a.ref,home:a.ref==='home'&&!a.dx&&!a.dy};
}
function authoredActingFrame(st,age){let f=0;for(const [at,n] of st.frames){if(age<at)break;f=n;}return f;}
/** Clip that holds the body frame at `age`: a frame row [at,frame,clip] may borrow a pose from another clip of the hero. */
function authoredActingClip(st,age,kind){let c=kind;for(const [at,,k] of st.frames){if(age<at)break;c=k||kind;}return c;}
function authoredActingLevel(age,ms,fin,fout){return Math.max(0,Math.min(1,fin?age/fin:1,fout?(ms-age)/fout:1));}
/** Runs `paint(scaleX sign)` in the pose's own space: origin at the feet, lean and squash round the hips. */
function authoredActingPosed(ctx,p,q,age,paint){
 const mid=p.h*.42*q.s,j=q.shake?q.shake*p.h*Math.sin(age*.19)*(1-.3*Math.sin(age*.07)):0;
 ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,q.a));ctx.translate(q.x+j,q.y-mid);if(q.rot)ctx.rotate(q.rot*Math.PI/180*p.f);ctx.scale(q.s*q.sx,q.s*q.sy);ctx.translate(0,p.h*.42);
 paint((p.f<0)!==!!q.flip);ctx.restore();
}
function authoredActingClipAt(ctx,def,key,frame,h,mirror,tint){
 const c=def.clips[key];if(!c)return false;
 if(!tint)return authoredSprite(ctx,def,key,frame,0,0,h/c.cellH,mirror,{alpha:1});
 const g=authoredGhostSprite(def,key,frame,tint);if(!g)return false;const s=h/c.cellH;
 ctx.save();ctx.scale(mirror?-s:s,s);ctx.drawImage(g.canvas,0,0,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);ctx.restore();return true;
}
function drawAuthoredActingLayers(ctx,info,age,z){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 const p=info.acting,st=p.st,def=info.def,tv=getUnit(p.targetId);
 if(st.scene)ultActing.draw(ctx,info,age,z);
 const sh=st.shade;
 if(z==='mid'&&sh){const l=authoredCinematicLevel(sh,age);if(l>0){const r=p.h*p.k*(Number(sh.hole)||1.1),x=p.target.x,y=p.target.y-p.h*p.k*.45,g=ctx.createRadialGradient(x,y,r*.35,x,y,r),c=sh.color||'8,2,5';
  g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(1,`rgba(${c},${(Number(sh.alpha)||.5)*l})`);ctx.save();ctx.fillStyle=g;ctx.fillRect(-300,-300,WORLD.width+600,WORLD.height+600);ctx.restore();}}
 if(z==='over'&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION))for(const L of st.lines||[]){const t=age-L.at;if(t<0||t>=L.ms)continue;
  const n=Number(L.n)||26,ca=Math.cos(L.rot*Math.PI/180),sa=Math.sin(L.rot*Math.PI/180),l=authoredActingLevel(t,L.ms,40,L.ms*.5),c=p.crop||{left:0,right:WORLD.width,top:0,bottom:WORLD.height};
  ctx.save();ctx.strokeStyle=L.color||'#a01622';ctx.lineCap='round';
  for(let i=0;i<n;i++){const u=((i*.6180339+.13)%1),v=((i*.3819+.41)%1),w=((t/260+i*.271)%1),len=p.h*(.7+1.6*v),x=c.left+(c.right-c.left)*u,y=c.top+(c.bottom-c.top)*v,o=(w-.5)*p.h*2.2;
   ctx.globalAlpha=l*.5*(1-Math.abs(w-.5)*2);ctx.lineWidth=.6+1.7*((i*.77)%1);ctx.beginPath();ctx.moveTo(x+p.f*ca*o,y+sa*o);ctx.lineTo(x+p.f*ca*(o+len),y+sa*(o+len));ctx.stroke();}
  ctx.restore();}
 for(const L of st.layers||[]){
  if((L.z||'over')!==z)continue;const c=def.clips[L.vfx],t=age-L.at;if(!c||t<0)continue;
  const ms=Number(L.ms)||c.frames*(c.frameMs||60);if(t>=ms)continue;
  const l=authoredActingLevel(t,ms,L.in,L.out)*(L.a??1);if(l<=0)continue;
  const frame=Number.isInteger(L.hold)?L.hold:Math.min(c.frames-1,Math.floor(t/(L.frameMs||c.frameMs||60))),k=1-Math.pow(1-Math.min(1,t/(L.growMs||ms)),3),g=L.grow?L.grow[0]+(L.grow[1]-L.grow[0])*k:1;
  const H=authoredActingH(p,L.span?L.span[1][0]:L.ref);
  ctx.save();ctx.globalAlpha*=l;
  if(L.span){const at=([r,x,y,l])=>authoredActingPoint(p,r,x,y,false,l),a=at(L.span[0]),b=at(L.span[1]);if(L.extend){const e=1+L.extend*H/Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));b.x=a.x+(b.x-a.x)*e;b.y=a.y+(b.y-a.y)*e;}
   const d=Math.hypot(b.x-a.x,b.y-a.y),e=L.draw?Math.min(1,t/L.draw):1;
   ctx.translate(a.x+(b.x-a.x)*e/2,a.y+(b.y-a.y)*e/2);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));ctx.scale(d*e/c.cellW,H*(L.sy||.3)*g/c.cellH);authoredSprite(ctx,def,L.vfx,frame,0,0,1,false,{alpha:1});
  }else{const o=authoredActingPoint(p,L.ref,L.dx,L.dy,false,L.lift),dr=L.ref==='target'&&tv&&typeof authoredFeelKnock==='function'?authoredFeelKnock(tv,performance.now()):null;
   ctx.translate(o.x+(L.follow?dr?.dx||0:0),o.y);if(L.rot)ctx.rotate(L.rot*Math.PI/180*p.f);ctx.scale((L.sx||1)*g,(L.sy||1)*g);authoredSprite(ctx,def,L.vfx,frame,0,0,H*(L.s||1)/c.cellH,p.f<0,{alpha:1});}
  ctx.restore();
 }
}
function drawAuthoredActingBody(ctx,u,def,m,age,time){
 const info=m.acting,p=info.acting,st=p.st,sizeOf=key=>authoredScale(u)*authoredClipFix(def,key)*def.clips[key].cellH,scaleH=sizeOf(m.kind);
 const body=(t,mi,tint)=>{const key=authoredActingClip(st,t,m.kind);return authoredActingClipAt(ctx,def,authoredFormClip(u,def,key),authoredActingFrame(st,t),sizeOf(key),mi,tint);};
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return false;
 drawAuthoredActingLayers(ctx,info,age,'mid');
 // Paint the rear layer, then let the original body frame/clock path continue for an explicitly native-body scene.
 if(st.nativeBody)return false;
 for(const c of st.clones||[]){const q=authoredActingPose(p,c.keys,age);if(q&&q.a>.01){
   for(const g of c.ghosts||[])for(let t=g.from;t<=g.to&&t<=age;t+=g.every){const o=(age-t)/g.ms;if(o>=1||o<.02)continue;const r=authoredActingPose(p,c.keys,t);if(r)authoredActingPosed(ctx,p,{...r,a:r.a*(g.alpha||.4)*(1-o),shake:0},age,mi=>authoredActingClipAt(ctx,def,c.vfx,c.frame,scaleH,mi));}
   authoredActingPosed(ctx,p,q,age,mi=>authoredActingClipAt(ctx,def,c.vfx,c.frame,scaleH,mi));}}
 for(const g of st.ghosts||[])for(let t=g.from;t<=g.to&&t<=age;t+=g.every){const o=(age-t)/g.ms;if(o>=1)continue;const q=authoredActingPose(p,st.keys,t);
  if(q)authoredActingPosed(ctx,p,{...q,a:q.a*(g.alpha||.4)*(1-o),shake:0},age,mi=>body(t,mi,g.tint||'#8e1620'));}
 const q=authoredActingPose(p,st.keys,age);if(!q)return false;
 let ok=true;m.lastFrame=authoredActingFrame(st,age);m.lastKind=authoredActingClip(st,age,m.kind);
 if(q.a>.01)authoredActingPosed(ctx,p,q,age,mi=>{ok=body(age,mi);});
 if(!ok)window.__HV_AUTHORED_UNPAINTED=(window.__HV_AUTHORED_UNPAINTED||0)+1;
 if(u.hp>0&&q.home&&q.a>.5)drawUnitHud(ctx,u,time,1);
 return true;
}
function authoredActingClips(st){return [...new Set([...[...(st.layers||[]),...(st.clones||[])].map(x=>x.vfx),...(st.scene?ultActing.clips(st):[])].filter(Boolean))];}
// ---- hero.json battle.actions.<kind>.wheels (Nghiep Hoa Tu La ultimate, owner 16/12/2026 revision 2) ----------
// Owner revision 2 (16/12/2026): "tula ko can ap sat nhu the ma chi can dung len hang truoc quan ta 1 chut xiu"
// and each wheel that has rolled over the enemy line "tan luon" (vanishes there, no arc back). Built from the
// hero's OWN wheel art (the previous karmicFire tinted draft was rejected as "cha co gi dac biet"):
//   vfx-wheel       the painted 10-thorn dharma wheel disc cut from cell 3 of vfx-ultimate (the target reticle and
//                   the flame tail of that cell stay out), rotated by the runtime - the wheel is never drawn by code.
//   vfx-wheel-fire  the painted burning floor strip cut from cell 10 of vfx-ultimate = the rolling track.
// Step stance: lunge.mode:"step" = Tu La takes one short step to just in front of our own front row (never dashes
//    into the enemies); the generic lunge anchor is reported with that change.
// B: `count` (6) wheels materialise one by one at Tu La and orbit him on a flat ellipse (depth-sorted: the far half
//    is painted UNDER the units by drawAuthoredWheelsUnder, the near half over them). There are EXACTLY `count`
//    wheels: each launched wheel is REMOVED from the orbit (orbit count 6 -> 5 -> ... -> 0), nothing respawns.
// A: then ONE BY ONE (every `every` ms, `peak`-th wheel crossing the primary target exactly on hits[0]) each wheel
//    leaves the orbit, drops onto the floor (squash on landing), rolls across the enemy line (rotation tied to the
//    distance travelled, a skip mid-way, the last wheel is bigger and skips twice), leaves the painted fire track
//    below, flares at every victim it passes, and at the far end of the enemy line dissolves on the spot ("tan
//    luon"): no return arc, no reabsorption at Tu La.
// Pure picture: hits[0] (2880), damage, area, sfx and every owner-tuned block stay byte-identical; the wheels only
// READ the action clock. Cost: <= 8 painted sprites + 2 smear ghosts each; no ctx.filter, no shadowBlur.
// REDUCED_MOTION drops the smear ghosts and the additive glows. Opt-in: heroes without `wheels` never reach this.
var AUTHORED_WHEELS={count:6,size:.62,big:1.22,hop:.15,far:.62,every:110,ms:380,launchMs:90,peak:0,
 form:{from:1380,step:84,ms:260},orbit:{rx:1.02,ry:.3,cx:0,cy:.52},color:'#ff7a2c'};
// Opt-in short advance (hero.json battle.actions.<kind>.lunge.mode:"step"): stop just in front of OUR OWN front
// row, `stepBodies` of the caster's body height past it - a foot step, not a dash into the enemy line.
function authoredStepAnchor(actor,lunge={}){
 const h=authoredBodyHeight(actor)||120,f=authoredFacing(actor)||1;
 let front=Number.isFinite(actor.homeAnchor?.x)?actor.homeAnchor.x:actor.x;
 const own=(typeof units==='undefined'?[]:units).filter(u=>u&&u.team===actor.team&&u.hp>0&&Number.isFinite(u.x));
 for(const u of own)if(f>0?u.x>front:u.x<front)front=u.x;
 const step=Math.max(0.1,Math.min(0.6,Number(lunge.stepBodies)||0.3))*h;
 return {x:front+f*step,y:actor.y};
}
function authoredWheelsSpec(spec){const w=spec&&spec.wheels;return w&&w.vfx&&Number(w.count)>0?w:null;}
function authoredWheelsSmooth(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);}
function authoredWheelsColor(spec){const m=/^#?([0-9a-f]{6})$/i.exec(String(spec&&spec.wheels&&spec.wheels.color||AUTHORED_WHEELS.color));const n=m?parseInt(m[1],16):0xff7a2c;return [(n>>16)&255,(n>>8)&255,n&255];}
// Pure planner (tests call it). Positions come from the caster and the enemy line at draw time (after the lunge).
function authoredWheelsPlan(spec,actor,foes,targets){
 const w=spec.wheels,D=AUTHORED_WHEELS,h=authoredBodyHeight(actor)||120,f=authoredFacing(actor);
 const N=Math.max(1,Math.min(8,Math.round(Number(w.count)||D.count)));
 const num=(k,d)=>Number.isFinite(Number(w[k]))?Number(w[k]):d;
 const R={size:num('size',D.size),big:num('big',D.big),hop:num('hop',D.hop),far:num('far',D.far),
  every:Math.max(0,num('every',D.every)),ms:Math.max(120,num('ms',D.ms)),
  launchMs:Math.max(30,num('launchMs',D.launchMs)),peak:num('peak',D.peak)};
 const form=Object.assign({},D.form,w.form||{}),orb=Object.assign({},D.orbit,w.orbit||{});
 const hit0=Array.isArray(spec.hits)&&spec.hits.length?Number(spec.hits[0])||0:Number(spec.release)||0;
 const live=(foes||[]).filter(t=>t&&Number.isFinite(t.x)&&Number.isFinite(t.y)&&(t.hp==null||t.hp>0));
 const line=live.length?live:(targets||[]).filter(t=>t&&Number.isFinite(t.x));
 const xs=line.map(t=>t.x),ys=line.map(t=>t.y);
 const cy=ys.length?ys.reduce((a,b)=>a+b,0)/ys.length:actor.y;
 const xEnd=(xs.length?(f>0?Math.max(...xs):Math.min(...xs)):actor.x+f*h*3)+f*h*R.far;
 const tg=(targets||[]).find(t=>t&&Number.isFinite(t.x))||line[0]||actor;
 const pT=Math.max(.12,Math.min(.88,(tg.x-(actor.x+f*h*.52))/((xEnd-(actor.x+f*h*.52))||1)));
 const peak=Math.max(0,Math.min(N-1,Math.round(R.peak))),first=Math.max(Number(spec.release)||0,hit0-pT*R.ms-R.launchMs-peak*R.every);
 const o={h,f,N,R,hit0,actor:{x:actor.x,y:actor.y},color:authoredWheelsColor(spec),
  ocx:actor.x+(Number(orb.cx)||0)*h,ocy:actor.y-(Number(orb.cy)||0)*h,
  orx:Math.max(.2,Number(orb.rx)||D.orbit.rx)*h,ory:Math.max(.08,Number(orb.ry)||D.orbit.ry)*h,
  form:{from:Number(form.from)||0,step:Math.max(0,Number(form.step)||0),ms:Math.max(1,Number(form.ms)||1)},
  cy,pT,
  foes:line.map(t=>{let th=h;try{th=authoredBodyHeight(t)||h;}catch(_){}return {id:t.id,x:t.x,y:t.y,h:th};}),rolls:[]};
 for(let i=0;i<N;i++){
  const lane=((i%3)-1)*h*.14+(i%2?h*.03:-h*.03),big=i===N-1?R.big:1,rad=h*R.size*big*.5;
  const r={i,big,rad,x0:actor.x+f*h*.52,x1:xEnd,y0:actor.y-rad-h*.02,yFar:cy+lane-rad};
  // "tan luon": the wheel lives exactly until it reaches the far end of the enemy line (done = roll1).
  r.launch=first+i*R.every;r.roll0=r.launch+R.launchMs;r.roll1=r.roll0+R.ms;r.done=r.roll1;
  o.rolls.push(r);
 }
 return o;
}
// Where wheel i is at action time `age` (null = not on screen). Pure: reads only the plan.
function authoredWheelsAt(o,i,age){
 const R=o.R,f=o.f,h=o.h,r=o.rolls[i],fm=o.form;
 if(age<fm.from+i*fm.step||age>=r.done)return null;
 const u=Math.max(0,(age-fm.from)/1000);
 const ang=i*Math.PI*2/o.N+f*(2.6*u+5.6*u*u);
 const ox=o.ocx+Math.cos(ang)*o.orx,oy=o.ocy+Math.sin(ang)*o.ory,depth=Math.sin(ang);
 const base=h*R.size*r.big,orbRot=ang*f*1.15;
 if(age<r.roll0){
  const k=authoredWheelsSmooth((age-(fm.from+i*fm.step))/fm.ms);
  if(age<r.launch)return {phase:'orbit',x:ox,y:oy,size:base*k*(.86+.14*(1+depth)/2),rot:orbRot,alpha:k,depth:depth,squash:1};
  const q=Math.max(0,Math.min(1,(age-r.launch)/R.launchMs)),e=q*q;
  return {phase:'drop',x:ox+(r.x0-ox)*e,y:oy+(r.y0-oy)*e,size:base*(.92+.08*e),rot:orbRot+e*3.2*f,alpha:1,depth:0,squash:1};
 }
 if(age<r.roll1){
  const p=(age-r.roll0)/R.ms,x=r.x0+(r.x1-r.x0)*p,gy=r.y0+(r.yFar-r.y0)*p;
  const skips=[[.44,.26]];if(r.big>1)skips.push([.72,.22],[.86,.14]);
  let hop=0,squash=1;
  for(const [c,wd] of skips){const q=(p-c)/wd;if(q>0&&q<1)hop=Math.max(hop,Math.sin(Math.PI*q)*(c<.5?R.hop:R.hop*.62));}
  const d0=age-r.roll0;if(d0<60)squash=Math.min(squash,1-.2*(1-d0/60));
  for(const [c,wd] of skips){const dt=age-(r.roll0+(c+wd)*R.ms);if(dt>=0&&dt<60)squash=Math.min(squash,1-.14*(1-dt/60));}
  // "tan luon": over the last 14% of the roll (at the far end of the enemy line) the wheel fades out on the spot
  // and is gone at roll1 - there is no return arc and no reabsorption at Tu La.
  const fade=p>.86?Math.max(0,1-(p-.86)/.14):1;
  return {phase:'roll',x,y:gy-hop*h,size:base*(1-.06*(1-fade)),rot:f*(x-r.x0)/(base*.9),alpha:fade,depth:1.5,p,squash};
 }
 return null;
}
function authoredWheelsSprite(ctx,def,key,st,spin,alpha,lighter,squash){
 const c=def.clips[key];if(!c)return;
 ctx.save();
 if(lighter)ctx.globalCompositeOperation='lighter';
 if(squash&&st.squash<.999){ctx.translate(st.x,st.y);ctx.scale(1,st.squash);ctx.translate(-st.x,-st.y);}
 authoredSprite(ctx,def,key,0,st.x,st.y,st.size/c.cellH,false,{rotate:st.rot+(spin||0),alpha:Math.max(0,Math.min(1,alpha==null?st.alpha:alpha)),blend:lighter?'lighter':''});
 ctx.restore();
}
// How many wheels are STILL orbiting Tu La at age: 6 -> 5 -> ... -> 0. A launched wheel is removed from the
// orbit for good (exactly `count` wheels total; nothing respawns).
function authoredWheelsOrbitCount(o,age){let n=0;for(let i=0;i<o.N;i++){const st=authoredWheelsAt(o,i,age);if(st&&st.phase==='orbit')n++;}return n;}
// Below the units: the painted burn track the rolling wheels leave on the floor (one strip per passed tile).
function drawAuthoredWheelGround(ctx,info,o,spec,age){
 const def=info.def,key=spec.fire,c=def.clips[key];if(!c)return;
 const h=o.h,n=4;
 for(const r of o.rolls){
  if(age<r.roll0)continue;
  const p=Math.max(0,Math.min(1,(age-r.roll0)/o.R.ms));
  const fade=age<r.roll1?1:Math.max(0,1-(age-r.roll1)/1300);
  if(!(fade>0))continue;
  for(let k=0;k<n;k++){
   const ck=(k+.5)/n,vis=Math.max(0,Math.min(1,(p-(ck-.14))/.12));
   if(!(vis>0))continue;
   const tx=r.x0+(r.x1-r.x0)*ck;
   const gy=r.y0+(r.yFar-r.y0)*ck+h*.06,height=h*o.R.size*0.72*r.big*(k%2?.86:1),sc=height/c.cellH;
   ctx.save();ctx.globalAlpha=Math.min(1,.95*fade*vis);
   authoredSprite(ctx,def,key,0,tx,gy,sc,k%2===1,{alpha:Math.min(1,.95*fade*vis)});
   ctx.restore();
  }
 }
}
// Under / over the units. `under=true`: orbit far half + burn track; false: orbit near half, drops, rolls, sparks.
function drawAuthoredWheelsPart(ctx,time,under){
 if(typeof authoredActions==='undefined'||!authoredActions)return;
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 const reduced=typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 for(const info of authoredActions){
  const spec=info.spec,w=authoredWheelsSpec(spec);if(!w||!info.start||info.battleId!==state.battleId)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;
  const fmFrom=w.form&&Number.isFinite(Number(w.form.from))?Number(w.form.from):AUTHORED_WHEELS.form.from;
  if(age<fmFrom)continue;
  if(!info.wheels){
   const foes=(typeof units==='undefined'?[]:units).filter(u=>u&&u.team!==info.actor.team&&u.hp>0);
   info.wheels=authoredWheelsPlan(spec,info.actor,foes,info.targets.map(getUnit).filter(Boolean));
  }
  const o=info.wheels,def=info.def,col=o.color;
  if(under){
   drawAuthoredWheelGround(ctx,info,o,w,age);
   for(let i=0;i<o.N;i++){const st=authoredWheelsAt(o,i,age);if(st&&st.phase==='orbit'&&st.depth<0)authoredWheelsSprite(ctx,def,w.vfx,st,0,st.alpha,false);}
   continue;
  }
  // floor light and sparks: where the wheel lands and at every victim it rolls through
  if(!reduced){
   for(const r of o.rolls){
    const d0=age-r.roll0;if(d0>=0&&d0<220){const k=1-d0/220;authoredStageGlow(ctx,r.x0,r.y0,r.rad*1.7,col,.5*k,.34);}
    if(age>=r.roll0&&age<=r.roll1+80){const p=Math.max(0,Math.min(1,(age-r.roll0)/o.R.ms)),x=r.x0+(r.x1-r.x0)*p,gy=r.y0+(r.yFar-r.y0)*p;
     authoredStageGlow(ctx,x,gy,r.rad*1.5,col,.4,.3);}
    for(const t of o.foes){
     const pf=(t.x-r.x0)/((r.x1-r.x0)||1);if(pf<=.03||pf>=.97)continue;
     const d=age-(r.roll0+pf*o.R.ms);if(d<0||d>260)continue;const k=1-d/260;
     authoredStageGlow(ctx,t.x,t.y-t.h*.5,t.h*(.45+.3*(1-k)),col,.5*k);
     authoredStageRing(ctx,t.x,t.y,t.h*(.2+.45*(1-k)),col,.75*k,t.h*.45);
    }
    // "tan luon": the wheel dissolves at the far end of the enemy line (no ring back at Tu La).
    const dA=age-r.done;if(dA>=0&&dA<180){const k=1-dA/180;authoredStageRing(ctx,r.x1,r.yFar,r.h*(.14+.26*(1-k)),col,.65*k,r.h*.42);authoredStageGlow(ctx,r.x1,r.yFar-o.h*.1,o.h*.4,col,.42*k);}
   }
  }
  const sts=[];
  for(let i=0;i<o.N;i++){const st=authoredWheelsAt(o,i,age);if(st&&!(st.phase==='orbit'&&st.depth<0))sts.push(st);}
  sts.sort((a,b)=>(a.y-b.y)||(a.depth-b.depth));
  for(const st of sts){
   if(!reduced&&st.phase==='roll'){
    const dir=o.f;
    authoredWheelsSprite(ctx,def,w.vfx,st,-dir*.26,st.alpha*.2,true,false);
    authoredWheelsSprite(ctx,def,w.vfx,st,-dir*.52,st.alpha*.1,true,false);
   }
   authoredWheelsSprite(ctx,def,w.vfx,st,0,st.alpha,false,true);
  }
  if(w.beat)drawAuthoredWheelBeats(ctx,info,o,w,age,reduced);
 }
}
// Owner 18/12/2026 ("e làm tiếp 545 548 đi", the damage lands with what you see): wheels.beat. The ulti lands one
// damage beat per wheel on the primary target (hero.json hits = hits[0] + i*every, the moment wheel i crosses it);
// on each beat the hero's own painted red flame plume (vfx-wheel-plume, cell 13 of vfx-ultimate) erupts from the
// target's feet: rises in ~90 ms, holds, fades by `ms`, never taller than the room above a top-row target. Each wheel's plume is a little taller (`grow`), the big last
// wheel's tallest (`big`). Source-over, alternately mirrored; no white, no filter. Damage itself stays in combat.
function drawAuthoredWheelBeats(ctx,info,o,w,age,reduced){
 const b=w.beat,def=info.def,key=b.plume,c=key&&def.clips[key];if(!c)return;
 const hits=Array.isArray(info.spec.hits)?info.spec.hits:[],ms=Math.max(120,Number(b.ms)||480);
 const t=getUnit((info.targets||[])[0]);if(!t)return;
 const th=authoredBodyHeight(t)||o.h,n=hits.length;
 for(let k=0;k<n;k++){
  const d=age-Number(hits[k]);if(!(d>=0&&d<ms))continue;
  const p=d/ms,rise=reduced?1:authoredWheelsSmooth(Math.min(1,d/90));
  const alpha=(Number(b.alpha)||.92)*(p<.5?1:Math.pow(Math.max(0,1-(p-.5)/.5),1.2));
  // never past the top of the visible world: a top-row target keeps the whole plume on screen (no frame-edge cut)
  const top=(typeof view!=='undefined'&&view&&view.scale>0)?Math.max(0,-view.offsetY/view.scale):0;
  const height=Math.min(th*(Number(b.scale)||1)*(1+(Number(b.grow)||0)*k)*(k===n-1?(Number(b.big)||1):1),Math.max(th*.5,t.y-top-6))*(.9+.1*rise);
  ctx.save();
  ctx.translate(t.x,t.y);ctx.scale(1,Math.max(.05,rise));ctx.translate(-t.x,-t.y);
  authoredSprite(ctx,def,key,0,t.x+((k%3)-1)*th*.05,t.y,height/c.cellH,k%2===1,{alpha:Math.max(0,Math.min(1,alpha))});
  ctx.restore();
 }
}
function drawAuthoredWheelsUnder(ctx,time){drawAuthoredWheelsPart(ctx,time,true);}
function drawAuthoredWheels(ctx,time){drawAuthoredWheelsPart(ctx,time,false);}
// ---- butterflies (opt-in: hero.json battle.actions.<kind>.flutter / .cocoon and battle.perch; Tử Điệp Tiên, owner
// design 22/12/2026: "thuần buff máu luôn ... cả atk và ulti a đều muốn là buff máu và hồi máu xịn luôn") --------------
// flutter  one blue butterfly leaves her hand at `release`, lands on target 0 at hits[0], then hops on to target 1, 2 ...
//          at the next hits. {vfx,scale,from:[x,y],arc,perch:[x,y]}: sizes and spots in body heights.
// perch    while an ally carries the status `perch.status`, a butterfly sits on that shoulder. It is read from the live
//          status, so it leaves the moment the engine takes the status away.
// cocoon   a swarm leaves her at `release` and closes in on every ally, `wrap` folds round each of them from `wrapAt` and
//          stays shut until hits[0], then `bloom` opens. She herself is not wrapped: folding and opening her own wings is
//          her cocoon. {swarm,count,swarmScale,from,wrap,wrapAt,bloom,scale}
// Draws only: who is healed, how much and when stays with the engine and `hits`. No white, no additive layer, no flash.
function authoredButterflyClips(spec){return [spec.flutter?.vfx,spec.cocoon?.swarm,spec.cocoon?.wrap,spec.cocoon?.bloom].filter(Boolean);}
function authoredSpot(u,at){const h=authoredBodyHeight(u);return {x:u.x+at[0]*h*authoredFacing(u),y:u.y-at[1]*h};}
/** Which leg of the flight `age` falls in (pure, tests call it): {leg,p} or null outside the flight. */
function authoredFlutterLeg(spec,count,age){
 let from=spec.release;
 for(let leg=0;leg<Math.min(count,spec.hits.length);leg++){const to=spec.hits[leg];if(age>=from&&age<to)return {leg,p:(age-from)/Math.max(1,to-from)};from=to;}
 return null;
}
// ease in and out, a high arc and a small flutter up and down: a butterfly, not an arrow
function authoredFlutterPath(a,b,p,lift,bob){
 const e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
 return {x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*e-lift*4*p*(1-p)+Math.sin(p*Math.PI*5)*bob*(1-p)};
}
function authoredButterfly(ctx,def,key,time,at,size,mirror,alpha,slow,cells){
 const c=def.clips[key];if(!c)return;
 const step=Math.floor(time/((c.frameMs||42)*(slow||1))),frame=cells?cells[0]+((step%cells[1])+cells[1])%cells[1]:step%c.frames;
 authoredSprite(ctx,def,key,frame<0?0:frame,at.x,at.y,size/c.cellH,mirror,alpha==null?{}:{alpha});
}
/** Motes of pollen behind a flying butterfly: small blue-violet and gold dots that fade, on the same path. */
function authoredPollen(ctx,pathAt,p,size,n){
 for(let i=1;i<=n;i++){const q=p-i*.035;if(q<=0)break;const o=pathAt(q),k=1-i/(n+1);
  ctx.save();ctx.globalAlpha=.75*k;ctx.fillStyle=i%3===0?'rgb(240,200,104)':i%2?'rgb(104,150,246)':'rgb(150,110,226)';
  const r=Math.max(1.2,size*.05*k);ctx.beginPath();ctx.arc(o.x+Math.sin(i*2.3)*size*.12,o.y+Math.cos(i*1.7)*size*.1+(i*.9),r,0,Math.PI*2);ctx.fill();ctx.restore();}
}
function drawAuthoredButterflies(ctx,info,age){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 const {def,spec,actor}=info,time=performance.now(),still=typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 if(spec.flutter){
  const F=spec.flutter,ts=info.targets.map(getUnit),leg=authoredFlutterLeg(spec,ts.length,age);
  if(leg&&ts[leg.leg]){
   const t=ts[leg.leg],h=authoredBodyHeight(actor),size=h*(Number(F.scale)||.4),foe=t.team!==actor.team;
   const a=leg.leg===0?authoredSpot(actor,F.from||[.2,1]):authoredSpot(ts[leg.leg-1]||actor,F.perch||[-.2,.8]),b=foe?{x:t.x,y:t.y-h*.5}:authoredSpot(t,F.perch||[-.2,.8]);
   const pathAt=q=>authoredFlutterPath(a,b,q,h*(Number(F.arc)||.3),still?0:h*.05),at=pathAt(leg.p);
   if(!still)authoredPollen(ctx,pathAt,leg.p,size,10);
   authoredButterfly(ctx,def,F.vfx,time,at,size*(leg.leg===0?.55+.45*Math.min(1,leg.p*3):1),b.x<a.x);
  }
 }
 if(spec.cocoon){
  const K=spec.cocoon,bloomAt=spec.hits[0],wrap=def.clips[K.wrap],bloom=def.clips[K.bloom],n=still?3:Math.max(1,Number(K.count)||8),h0=authoredBodyHeight(actor),src=authoredSpot(actor,K.from||[0,.6]);
  info.targets.forEach((id,ti)=>{
   const t=getUnit(id);if(!t||t.id===actor.id)return;
   const h=authoredBodyHeight(t),size=h*(Number(K.scale)||1.4),cy=t.y-h*.5;
   if(age>=bloomAt){if(bloom&&age-bloomAt<bloom.frames*(bloom.frameMs||58))drawAuthoredVfxClip(ctx,def,K.bloom,age-bloomAt,t.x,cy,size);return;}
   if(age>=K.wrapAt&&wrap)drawAuthoredVfxClip(ctx,def,K.wrap,age-K.wrapAt,t.x,cy,size); // the last painted frame is the shut cocoon: it holds
   for(let i=0;i<n;i++){
    const r=k=>{const v=Math.sin((ti*31+i*17+k*7.3)*12.9898)*43758.5453;return v-Math.floor(v);};
    const from=spec.release+r(1)*260,to=K.wrapAt+180+r(2)*300,p=(age-from)/(to-from);if(p<=0||p>=1)continue;
    // out of her wings in a fan, then a closing spiral round the ally
    const e=p*p*(3-2*p),spin=(r(3)<.5?-1:1)*(1-e)*Math.PI*2.2+r(4)*Math.PI*2,rad=h*(.95*(1-e)+.2)*Math.min(1,p*2.4);
    const x=src.x+(t.x-src.x)*e+Math.cos(spin)*rad*.8,y=src.y+(cy-src.y)*e+Math.sin(spin)*rad*.42-h0*.35*4*p*(1-p)*r(5);
    const size2=h*(Number(K.swarmScale)||.3)*(.7+.6*r(6));
    authoredButterfly(ctx,def,K.swarm,time+i*97,{x,y},size2,Math.sin(spin)>0,Math.min(1,p*6,(1-p)*5));
   }
  });
 }
}
// ---- hero.json battle.strings (Huyền Cầm Vô Mục, 26/12/2026) -------------------------------------------------------
// After his ultimate seven strings stay tight across the foes' half until his next turn; the engine counts them in
// memory[strings.memory] {day: strikes left, am: notes heard}. Drawing only: the look follows the count, so a skipped or
// fast battle can never show strings the engine no longer has.
//   vfx   the tight strings, looped, painted under every hero; brighter for a moment when they strike
//   cut   the cuts opening along the strings on a strike, painted over the heroes
//   note  one ember per note heard, fanned out behind his back
var authoredStringLooks=new Map();
/** The foes' half of `u`: centre, and how far the formation reaches (its six squares, empty ones too). */
function authoredFoeField(u){
 let F=null;const team=u.team===TEAM_ENEMY?TEAM_PLAYER:TEAM_ENEMY;
 if(typeof battleFormationForViewport==='function'&&typeof battleViewportSize==='function'){const z=battleViewportSize();F=battleFormationForViewport(z.width,z.height)[team];}
 if(!F||!F.length)F=units.filter(v=>v.team===team).map(v=>v.homeAnchor||v);if(!F.length)return null;
 const X=F.map(p=>p.x),Y=F.map(p=>p.y),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);return {x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0,h:y1-y0};
}
/** What the strings look like now (pure, tests call it): a = how visible, glow = how lit, coil = how far they have run back to him. */
function authoredStringPose(L,time){
 const inn=Math.min(1,(time-L.from)/260),hit=L.at?Math.max(0,1-(time-L.at)/620):0,gone=L.gone?Math.max(0,time-L.gone-(L.at===L.gone?240:0)):0,q=Math.min(1,gone/420);
 return {a:Math.max(0,inn*(1-q)),glow:hit*hit,coil:q*q};
}
// Hồng Tuyến: while two foes carry the two ends of a [Chỉ Đỏ] the painted thread hangs between them. It runs out from the foe
// she pierced, and when it goes (time up, cleansed, one end dead) it burns away toward the other foe. Drawing only.
var authoredThreadLooks=new Map();
function drawAuthoredThreads(ctx,time){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping()||typeof units==='undefined')return;const live=new Map();
 for(const u of units)if(u.hp>0)for(const s of u.statuses||[]){if(!s.splus||!s.partnerId)continue;const b=getUnit(s.partnerId),own=getUnit(s.sourceId),T=own&&authoredDef(own)?.battle?.thread;if(b?.hp>0&&T&&s.type===T.status&&!live.has(s.sourceId))live.set(s.sourceId,[u,b,T,authoredDef(own)]);}
 for(const [id,[a,b]] of live){const L=authoredThreadLooks.get(id);if(!L||L.battleId!==state.battleId||L.gone||!(L.a===a.id&&L.b===b.id||L.a===b.id&&L.b===a.id)){const o=[...(authoredActions||[])].find(i=>i.actor?.id===id),first=o&&o.targets?.[0]===b.id?[b,a]:[a,b];authoredThreadLooks.set(id,{battleId:state.battleId,a:first[0].id,b:first[1].id,from:time,gone:0});}}
 for(const [id,L] of authoredThreadLooks){
  if(L.battleId!==state.battleId){authoredThreadLooks.delete(id);continue;}const own=getUnit(id),def=own&&authoredDef(own),T=def?.battle?.thread;if(!live.has(id)&&!L.gone){L.gone=time;const a=getUnit(L.a);if(a&&a.hp>0&&!(getUnit(L.b)?.hp>0))[L.a,L.b]=[L.b,L.a];}
  if(L.gone&&time-L.gone>(T?.burnMs||320)||!T){authoredThreadLooks.delete(id);continue;}
  if(typeof ultActing!=='undefined'&&ultActing.current?.())continue; // a staged ultimate paints its own field
  const a=getUnit(L.a),b=getUnit(L.b);if(!a||!b)continue;const h=(authoredBodyHeight(a)+authoredBodyHeight(b))/2,A={x:a.x,y:a.y-h*.4},B={x:b.x,y:b.y-h*.4};
  // a blow on either end runs through the thread: it snaps straight, trembles, then goes slack again
  const hp=(a.hp||0)+(b.hp||0);if(L.hp!=null&&hp<L.hp-.5&&time-(L.pull||0)>90)L.pull=time;L.hp=hp;
  authoredThread(ctx,def,T,A,B,h,time-L.from,L.pull?time-L.pull:1e9,L.gone?Math.min(1,(time-L.gone)/(T.burnMs||320)):0,time);
 }
}
// One hanging painted thread: a slack curve laid from short slices of the braid, thin where it enters the two bodies, a painted knot
// on the belly and a small one at each stitch. `burn` (0..1) eats it from A toward B with the ember picture on the burning end.
function authoredThread(ctx,def,T,A,B,h,age,pull,burn,time){
 const c=def.clips[T.vfx],dx=B.x-A.x,dy=B.y-A.y,D=Math.hypot(dx,dy);if(!c||D<4)return;
 const still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION,out=burn?1:Math.min(1,age/190),k=1-Math.pow(1-out,2);
 const tight=pull<70?pull/70:pull<620?Math.pow(1-(pull-70)/550,2):0,sway=still?0:Math.sin(time/640)*.12;
 let nx=-dy/D,ny=dx/D;if(ny<-.25||Math.abs(ny)<=.25&&nx>0){nx=-nx;ny=-ny;} // slack falls down, or toward the open middle when the thread stands upright
 const settle=age<620?1+.45*Math.sin(age/62)*Math.exp(-age/170):1,sag=Math.min(h*.42,D*.115+h*.05)*(1-tight*.94)*settle*(1+sway)+(still?0:Math.sin(pull/13)*h*.035*(pull<520?1-pull/520:0));
 const M={x:(A.x+B.x)/2+nx*sag*2,y:(A.y+B.y)/2+ny*sag*2},at=t=>({x:(1-t)*(1-t)*A.x+2*t*(1-t)*M.x+t*t*B.x,y:(1-t)*(1-t)*A.y+2*t*(1-t)*M.y+t*t*B.y});
 const w=h*(T.w||.06),n=Math.max(8,Math.min(26,Math.round(D/(h*.055)))),glow=tight>.2?.35*tight:0;let run=0,P=at(burn);
 for(let i=0;i<n;i++){
  const t0=burn+(1-burn)*i/n,t1=burn+(1-burn)*(i+1)/n;if(t0>=k)break;const Q=at(Math.min(k,t1)),m=(t0+t1)/2,L=Math.hypot(Q.x-P.x,Q.y-P.y),W=w*(.34+.66*Math.pow(Math.sin(Math.PI*Math.max(.02,Math.min(.98,m))),.7))*(1-tight*.18),s=W/c.cellH,tw=c.cellW*s;
  if(L>.2){ctx.save();ctx.translate(P.x,P.y);ctx.rotate(Math.atan2(Q.y-P.y,Q.x-P.x));ctx.beginPath();ctx.rect(-.6,-W,L+1.2,W*2);ctx.clip();
   for(let x=-(run%1)*tw;x<L+1;x+=tw)authoredSprite(ctx,def,T.vfx,0,x,0,s,false,{alpha:1});
   if(glow){ctx.globalCompositeOperation='lighter';for(let x=-(run%1)*tw;x<L+1;x+=tw)authoredSprite(ctx,def,T.vfx,0,x,0,s,false,{alpha:glow});}
   ctx.restore();run+=L/tw;}
  P=Q;
 }
 const K=T.knot&&def.clips[T.knot],tie=(t,s,fr)=>{if(!K||t>k||t<burn)return;const q=at(t),pop=burn?1:Math.min(1,(age-190*t)/150);if(pop<=0)return;authoredSprite(ctx,def,T.knot,fr,q.x,q.y,h*s*(1.35-.35*pop)*(1-tight*.16)/K.cellH,false,{alpha:pop});};
 tie(.02,.2,0);tie(.98,.2,0);tie(.5,.46,tight>.35?0:1);
 const E=def.clips[T.ember];if(burn&&E){const q=at(burn);authoredSprite(ctx,def,T.ember,burn>.5?1:0,q.x,q.y,h*.5/E.cellH,false,{alpha:1});}
}
// Nê Pháo: the shell of her basic leaves the cannon now and comes down when the next round opens, on the square it was aimed at.
// The rules keep the shells in the air (splusCombat().shells()); this layer flies them, keeps the painted seal on the square,
// and holds the opening of the round until the shell has reached the ground. Drawing and waiting only, no damage here.
var authoredShellLooks=new Map(),authoredShellTally=new Map();
function authoredShellPoint(team,slot,L){const u=(typeof units==='undefined'?[]:units).find(v=>v.team===team&&v.slot===slot);if(u){L.x=Number.isFinite(u.baseX)?u.baseX:u.x;L.y=Number.isFinite(u.baseY)?u.baseY:u.y;L.h=authoredBodyHeight(u);}return L;}
function authoredShellCue(cue){if(cue&&state.sound&&typeof window!=='undefined')void window.HonVietSfx?.play(cue,{group:'combat',maxDelayMs:300,playbackRate:1});}
function authoredShellsAloft(){const e=typeof splusCombat==='function'?splusCombat():null;return e?.shells?.()||[];}
/** Called before a round opens: every shell in the air dives. Resolves true when at least one has landed. */
async function authoredShellsFall(battleId){
 const list=authoredShellsAloft();if(!list.length||typeof __hvIsSkipping==='function'&&__hvIsSkipping())return false;
 const now=performance.now(),sp=authoredSpeed();let wait=0;authoredShellTally.clear();
 for(const s of list){const own=getUnit(s.sourceId),T=own&&authoredDef(own)?.battle?.shell;if(!T)continue;let L=authoredShellLooks.get(s.id);if(!L)authoredShellLooks.set(s.id,L={battleId,from:now-9999,x:0,y:0,h:0});L.fall=now;L.rate=sp;authoredShellTally.set(own.id,Number(intelUnit(own)?.damage)||0);wait=Math.max(wait,(T.fallMs||460)/sp);if(wait&&!L.cue){L.cue=true;authoredShellCue(T.fallCue);}}
 if(!wait)return false;await sleepVisualMilliseconds(wait,battleId);return true;
}
/** Called right after the round has opened: let the blast be seen, and let a fallen foe leave, before anyone moves. */
async function authoredShellsSettle(battleId){
 let sum=0;for(const [id,was] of authoredShellTally){const u=getUnit(id);if(u)sum+=Math.max(0,(Number(intelUnit(u)?.damage)||0)-was);}authoredShellTally.clear();
 if(sum>0&&typeof showActionTotal==='function')showActionTotal(sum,0); // the shot shows its total when it lands, not a zero when it is fired
 if(!await sleepVisualMilliseconds(420/authoredSpeed(),battleId))return false;
 return typeof battleHasWinner==='function'&&battleHasWinner()?waitForDefeatExit(battleId):battleId===state.battleId;
}
function drawAuthoredShells(ctx,time,floor){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping()){authoredShellLooks.clear();return;}
 const live=new Set();
 for(const s of authoredShellsAloft()){
  const own=getUnit(s.sourceId),def=own&&authoredDef(own),T=def?.battle?.shell;if(!T)continue;live.add(s.id);let L=authoredShellLooks.get(s.id);
  if(!L||L.battleId!==state.battleId){const h=authoredBodyHeight(own),f=authoredFacing(own);authoredShellLooks.set(s.id,L={battleId:state.battleId,from:time,mx:own.x+f*h*(T.from?.[0]??.6),my:own.y-h*(T.from?.[1]??.7),mh:h,f,x:0,y:0,h});}
  L.def=def;L.T=T;L.team=s.team;L.slot=s.slot;authoredShellPoint(s.team,s.slot,L);
 }
 const still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
 for(const [id,L] of authoredShellLooks){
  const {def,T}=L;if(L.battleId!==state.battleId||!def||!live.has(id)&&!L.fall){authoredShellLooks.delete(id);continue;}
  if(!live.has(id)&&!L.boom){L.boom=time;L.near=(units||[]).filter(u=>u.team===L.team&&u.slot!==L.slot&&Math.abs(u.slot%3-L.slot%3)+Math.abs(Math.floor(u.slot/3)-Math.floor(L.slot/3))===1&&(u.hp>0||time-(u.defeatedAt||0)<400));authoredShellCue(T.landCue);if(!still){const cv=document.querySelector('canvas');if(cv&&cv.animate)cv.animate(authoredBasicJoltFrames(9,L.f||1),{duration:300,easing:'ease-out'});}}
  const h=L.h||L.mh,mark=def.clips[T.mark],ball=def.clips[T.vfx],burst=def.clips[T.burst],sp=L.rate||1,age=time-L.from,q=L.fall?Math.min(1,(time-L.fall)*sp/(T.fallMs||460)):0;
  if(L.boom){
   if(floor||!burst)continue;const b=(time-L.boom)*sp,fr=Math.floor(b/(burst.frameMs||58));let on=fr<burst.frames;
   if(on)authoredSprite(ctx,def,T.burst,fr,L.x,L.y+h*.06,h*1.9/burst.cellH,(L.f||1)<0,{alpha:1});
   (L.near||[]).forEach((u,i)=>{const g=Math.floor((b-70-i*45)/(burst.frameMs||58));if(g>=0&&g<burst.frames){on=true;authoredSprite(ctx,def,T.burst,g,u.x,u.y+h*.04,h*1.05/burst.cellH,i%2===0,{alpha:.95});}});
   if(!on&&b>200)authoredShellLooks.delete(id);continue;
  }
  if(floor){
   if(!mark)continue;const show=Math.max(0,Math.min(1,(age-(T.riseMs||430)*.8)/220));if(show<=0)continue;
   const s=h*1.3/330*(1.35-.35*show)*(1+q*.12),lit=still?.4:.34+.3*Math.sin(time/230);ctx.save();ctx.globalAlpha*=show;
   authoredSprite(ctx,def,T.mark,0,L.x,L.y,s,false,{alpha:.9});authoredSprite(ctx,def,T.mark,1,L.x,L.y,s,false,{alpha:Math.min(1,lit+q*.7)});ctx.restore();continue;
  }
  if(!ball||still&&!L.fall)continue;let x,y,ang,k=h*.62/165;
  if(L.fall){const e=q*q*(1.6-.6*q),x0=L.x-(L.f||1)*h*1.1,y0=Math.min(-h*1.2,L.y-h*4);x=x0+(L.x-x0)*e;y=y0+(L.y-h*.2-y0)*e;ang=Math.atan2(L.y-y0,L.x-x0);}
  else{
   const p=age*authoredSpeed()/(T.riseMs||430);if(p>1.05)continue;const x1=L.mx+(L.x-L.mx)*.45,y1=-h*1.6,e=p*(1.25-.25*p);x=L.mx+(x1-L.mx)*e;y=L.my+(y1-L.my)*e;ang=Math.atan2(y1-L.my,x1-L.mx);k*=.82;
   const m=T.muzzle&&def.clips[T.muzzle],mf=m?Math.floor(age*authoredSpeed()/(m.frameMs||56)):99;
   if(m&&mf<m.frames){ctx.save();ctx.translate(L.mx,L.my);ctx.rotate(ang);authoredSprite(ctx,def,T.muzzle,mf,-h*.12,0,h*.72/m.cellH,false,{alpha:1});ctx.restore();}
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(ang-Math.PI/2);authoredSprite(ctx,def,T.vfx,0,0,0,k,false,{alpha:1});ctx.restore();
 }
}
function drawAuthoredStrings(ctx,time,floor){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 for(const u of (typeof units==='undefined'?[]:units)){
  const def=authoredDef(u),S=def?.battle?.strings;if(!S)continue;
  const m=u.splus?.memory?.[S.memory],left=u.hp>0?Number(m?.day)||0:0;let L=authoredStringLooks.get(u.id);
  if(L&&L.battleId!==state.battleId){authoredStringLooks.delete(u.id);L=null;}
  if(!L){if(!left&&!(m?.am>0))continue;authoredStringLooks.set(u.id,L={battleId:state.battleId,left:0,from:time});}
  if(left!==L.left){if(left>L.left){L.from=time;L.at=0;L.gone=0;}else{if(L.left-left===1&&u.hp>0&&m.am!==L.am)L.at=time;if(!left)L.gone=time;}L.left=left;}
  L.am=m?.am;if(typeof window!=='undefined')window.__HV_STRINGS={id:u.id,left:L.left,at:L.at}; // QA counter, read-only
  const still=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION,h=authoredBodyHeight(u),f=authoredFacing(u);
  if(floor&&u.hp>0&&S.note)for(let i=0;i<(Number(m?.am)||0);i++){
   const a=(118+i*20.5)*Math.PI/180,r=h*(.60+.03*(i%2)),bob=still?0:Math.sin(time/520+i*1.3)*h*.016;
   authoredButterfly(ctx,def,S.note,still?0:time+i*137,{x:u.x+f*(Math.cos(a)*r-.04*h),y:u.y-h*.56-Math.sin(a)*r+bob},h*(Number(S.noteScale)||.17),f<0);
  }
  if(!L.left&&!L.gone)continue;
  const p=authoredStringPose(L,time);if(p.a<=.01&&!(L.at&&time-L.at<900))continue;
  const F=authoredFoeField(u),c=def.clips[floor?S.vfx:S.cut];if(!F||!c)continue;
  const H=F.h+h*(Number(S.pad)||1.25),W=F.w+h*2.3,sx=W/c.cellW,sy=H/c.cellH,y=F.y-h*.42;
  ctx.save();ctx.translate(F.x,y);
  if(floor){
   const n=c.frames,fr=still?0:Math.floor(time/(c.frameMs||70))%n,shake=still?0:Math.sin(time*.09)*p.glow*h*.03;
   ctx.translate(-f*W*.5*p.coil,shake);ctx.scale(1-p.coil*.92,1);ctx.scale(sx,sy);
   authoredSprite(ctx,def,S.vfx,fr,0,0,1,f<0,{alpha:p.a*((Number(S.alpha)||.5)+(1-(Number(S.alpha)||.5))*p.glow)});
  }else if(L.at){
   const t=(time-L.at)*Math.min(2,Math.max(1,Number(authoredSpeed())||1)),fr=Math.floor(t/(c.frameMs||60));if(fr>=0&&fr<c.frames){ctx.scale(sx,sy);authoredSprite(ctx,def,S.cut,fr,0,0,1,f<0,{alpha:Number(S.cutAlpha)||.95});}
  }
  ctx.restore();
 }
}
// perch.floor (Kỳ Nương's chess pieces): the clip lies on the unit's square, under every hero, and does not follow a lunge.
/** perch.byStacks: n (Tuyết Vô Ngân's cuts): the clip holds n frames per stack; [first frame, how many] for this many stacks, or null. */
function authoredPerchCells(P,stacks,clip){const n=Number(P.byStacks)||0;if(!n||!clip)return null;const top=Math.max(1,Math.floor(clip.frames/n));return [(Math.min(top,Math.max(1,Number(stacks)||1))-1)*n,n];}
/** Phong Diên's kite is never drawn twice. perch.leavesAt: from this ms of its hero's own staged ultimate the scene draws it; perch.leavesOn: while the clip of that event plays on a foe, the kite is down there. */
function authoredPerchAway(u,P,time){
 for(const i of authoredActions||[])if(P.leavesAt&&i.actor?.id===u.id&&i.acting?.st?.scene&&i.start&&(time-i.start)*(i.speed||1)>=P.leavesAt)return true;
 return !!P.leavesOn&&authoredBursts.some(b=>b.type===P.leavesOn&&b.battleId===state.battleId&&b.target?.team!==u.team);
}
/** Butterflies sitting on shoulders. Resting wings open and close slowly; the body under it moves, the butterfly follows. */
function drawAuthoredPerches(ctx,time,floor){
 for(const u of (typeof units==='undefined'?[]:units)){
  if(!(u.hp>0))continue;
  for(const s of u.statuses||[]){
   const def=authoredDef(getUnit(s.sourceId)),P=def?.battle?.perch;if(!P||P.status!==s.type||!!P.floor!==!!floor)continue;
   if(typeof isCombatFocusUnitVisible==='function'&&!isCombatFocusUnitVisible(state.ultimateFocus,u.id))continue;
   if((P.leavesAt||P.leavesOn)&&authoredPerchAway(u,P,time))break;
   if(P.idleOnly&&state.locked&&state.currentId===u.id)break; // the body is off its square attacking: the torch does not hang there alone (Phu Trạm)
   if(floor&&typeof ultActing!=='undefined'&&ultActing.away(u,time))break; // the ring scene has taken this foe off its square
   if(floor){const h=authoredBodyHeight(u),o=u.homeAnchor||u;authoredButterfly(ctx,def,P.vfx,time+u.slot*173,{x:o.x,y:o.y+(Number(P.dy)||0)*h},h*(Number(P.scale)||.5),false,null,Number(P.slow)||1);break;}
   const h=authoredBodyHeight(u),k=typeof authoredFeelKnock==='function'?authoredFeelKnock(u,time):null,at=authoredSpot(u,P.at||[-.2,.8]);
   at.x+=k?.dx||0;at.y+=(k?.dy||0)+(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION?0:Math.sin(time/620+u.slot)*h*.012);
   authoredButterfly(ctx,def,P.vfx,time+u.slot*173,at,h*(Number(P.scale)||.3),authoredFacing(u)<0,null,Number(P.slow)||3.2,authoredPerchCells(P,s.stacks,def.clips[P.vfx]));
   if(typeof window!=='undefined')window.__HV_PERCH_PAINTS=(window.__HV_PERCH_PAINTS||0)+1; // QA counter, read-only
   break;
  }
 }
}
