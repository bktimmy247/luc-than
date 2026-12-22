// Injected in the production battle closure after the Tịch Dao owner. Uses the
// same scheduler, loader, audio bus, HUD lane and reset owners — no second clock.
// Ultimate plays as authored modules: prep → per-foe cluster (3 thrusts each)
// → Hồi Mã Thương finisher (reverse thrust: heroine parks on the side her
// spear points into the victim). Numbers come from HONG_THUONG_META, measured
// off the owner-supplied clips (docs/qa/hong-thuong-integration-20261016.md).
const HONG_THUONG_BASE='assets/characters/hong-thuong/';
const hongThuongActive=new Set();
if(globalThis.SPLUS42?.profiles){
 const hero=globalThis.SPLUS42.catalog.find(h=>h.id==='hero_splus_hong_thuong');
 if(hero&&!globalThis.SPLUS42.profiles.profiles.some(h=>h.id===hero.id))globalThis.SPLUS42.profiles.profiles.push({...hero,skills:Object.fromEntries(['passive','ultimate'].map(slot=>{const skill=slot==='passive'?hero.passive:hero.actions[slot];return [slot,{...skill,slot,shortName:skill.name,effects:skill.effects||[],target:skill.target||'Bản thân'}];}))});
}
function isHongThuong(u){return !!u&&[u.sourceId,u.sourceHeroId,u.id].some(x=>/^(?:hero_splus_)?hong[_-]thuong$/i.test(String(x)));}
// Idle pages live under idleVisual, not clips — resolve both shapes.
function hongThuongClipMeta(key){
 const iv=HONG_THUONG_META.idleVisual;
 // Standing is a frame of page zero, not a different one-row image. The
 // shared loader keys by URL, so all aliases must declare identical dimensions.
 if(key==='standing'||String(key).startsWith('idle-authored-')){
  const page=key==='standing'?0:Number(key.slice('idle-authored-'.length));
  if(!Number.isInteger(page)||page<0||page>=iv.pages)return null;
  const frames=Math.min(iv.pageFrames,iv.frames-page*iv.pageFrames);
  return {file:`idle-authored-${page}.webp`,cols:iv.cols,rows:Math.ceil(frames/iv.cols),frames,
   cellW:iv.cellW,cellH:iv.cellH,content:{...iv.content,scale:iv.contentScale||1}};
 }
 const c=HONG_THUONG_META.clips[key];
 if(c)return c;
 return null;
}
function hongThuongClip(key){const c=hongThuongClipMeta(key);if(!c)return null;const rows=c.rows??Math.ceil(c.frames/c.cols);return {...c,src:HONG_THUONG_BASE+c.file+'?v='+encodeURIComponent(HONG_THUONG_META.assetRevision||'rgba-v2-verified'),rows,decodedBytes:c.cols*c.cellW*rows*c.cellH*4};}
function hongThuongImage(key,priority='visible'){const clip=hongThuongClip(key);return clip?BACH_DIEN_LOADER.ensure(clip,{scope:'battle',priority}).image:null;}
function hongThuongPaint(ctx,u,clipKey,frame){
 const clip=hongThuongClipMeta(clipKey);
 return !!clip&&battlePaintCharacter(ctx,u,clipKey,clip,hongThuongImage(clipKey),frame);
}
function hongThuongElapsed(info){return Math.max(0,(performance.now()-info.startedAt)*info.speed);}
function hongThuongFrame(durations,elapsed,loop){
 const total=durations.reduce((a,b)=>a+b,0);let t=loop?elapsed%total:Math.min(elapsed,total-.001);
 for(let i=0;i<durations.length;i++){t-=durations[i];if(t<0)return i;}return durations.length-1;}
// Lấy đà (owner 22/12/2026 "Làm cả 3 tướng"): the first thrust used to start with the spear already level. The drawn-back
// spear comes from the finisher her ultimate no longer plays: [ms on the action clock, clip, drawing]. The three hits land
// 100 ms later so the pose can be read; the still drawings at the end give that time back, so the attack is as long as before.
const HONG_THUONG_BASIC_LEAD=100;
const HONG_THUONG_BASIC_PLAN=[[0,'basic',0],[40,'ult-finisher',1],[90,'ult-finisher',0],[265,'ult-finisher',2],[300,'ult-finisher',3],[350,'basic',3],[420,'basic',4],[500,'basic',5],[580,'basic',6],[660,'basic',7],[740,'basic',8],[820,'basic',9],[900,'basic',10],[960,'basic',11],[1020,'basic',12],[1070,'basic',13]];
const HONG_THUONG_BASIC_PULL={from:-60,to:265,back:.22};
function hongThuongBasicPose(elapsed){
 let p=HONG_THUONG_BASIC_PLAN[0];for(const q of HONG_THUONG_BASIC_PLAN){if(elapsed<q[0])break;p=q;}
 return {key:p[1],frame:p[2]};
}
// How far the body slides back from the foe, in body heights: eases out while the spear is drawn back, gone with the thrust.
function hongThuongWindupBack(elapsed){
 const p=HONG_THUONG_BASIC_PULL;if(elapsed<=p.from||(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION))return 0;
 const q=(elapsed-p.from)/(p.to-p.from);if(q<=1)return p.back*(1-(1-q)**2);
 return Math.max(0,p.back*(1-(elapsed-p.to)/45));
}
function hongThuongFallDuration(){return HONG_THUONG_META.clips['fall-die'].durationMs/Math.max(1,Math.min(3,Number(state.speed)||1));}
// Melee presenter: park in front of the victim, glide home at the tail. The
// finisher parks on the spear side so the reverse thrust points INTO the
// victim (never stabbing outward from the wrong side).
// ── Owner 2026-10-26: lớp hiệu ứng màn hình cho tuyệt kỹ toàn sân ───────────────────────────────
// Chỉ dùng DOM + CSS transform trên canvas nên KHÔNG đổi toạ độ vẽ bên trong, không phá hit point.
// Owner 2026-10-26: KHÔNG rung màn hình, KHÔNG flash (nhìn đau mắt) — chỉ tối sân + vignette + zoom nhẹ.
const HV_SCREEN_FX_TIERS = [
  { dim: 0.38, zoom: 1.04, ms: 520 },
  { dim: 0.48, zoom: 1.06, ms: 640 },
  { dim: 0.58, zoom: 1.09, ms: 900 }
];
const hvScreenFx = (() => {
  let wrap = null, dim = null, vignette = null, flash = null, canvas = null, raf = 0, state = null, lastSpots = null;
  function ensure() {
    if (wrap && wrap.isConnected) return true;
    canvas = document.querySelector('canvas');
    const host = canvas && canvas.parentElement;
    if (!canvas || !host) return false;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    wrap = document.createElement('div');
    wrap.id = 'hvScreenFx';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:5;overflow:hidden;opacity:0;transition:opacity .25s ease';
    dim = document.createElement('div');
    dim.style.cssText = 'position:absolute;inset:0;background:rgba(6,3,8,.9);opacity:0;transition:opacity .3s ease';
    vignette = document.createElement('div');
    vignette.style.cssText = 'position:absolute;inset:0;opacity:0;transition:opacity .3s ease;background:radial-gradient(ellipse at 50% 52%, rgba(0,0,0,0) 38%, rgba(0,0,0,.55) 72%, rgba(0,0,0,.86) 100%)';
    flash = document.createElement('div');
    flash.style.cssText = 'position:absolute;inset:0;background:#fff6e8;opacity:0;mix-blend-mode:screen';
    wrap.append(dim, vignette, flash);
    host.append(wrap);
    return true;
  }
  function apply(zoom) {
    if (!canvas) return;
    canvas.style.transformOrigin = '50% 54%';
    canvas.style.transform = 'scale(' + zoom.toFixed(3) + ')';
    canvas.style.transition = 'transform .38s ease-out';
  }
  function reset() {
    if (canvas) { canvas.style.transform = ''; canvas.style.transition = ''; }
    if (wrap) wrap.style.opacity = '0';
    if (dim) dim.style.opacity = '0';
    if (vignette) vignette.style.opacity = '0';
    if (flash) flash.style.opacity = '0';
  }
  // Owner 2026-10-26: chỉ tối XUNG QUANH. Vùng Hồng Thương và vùng đội địch phải sáng
  // để còn nhìn thấy diễn hoạt + VFX. Dùng mask đục 2 lỗ tròn tại hai vùng đó.
  function cutLights(spots) {
    if (!dim || !spots) return;
    const cv = canvas || document.querySelector('canvas');
    if (!cv) return;
    const kx = cv.clientWidth / Math.max(1, cv.width), ky = cv.clientHeight / Math.max(1, cv.height);
    const px = (u) => '(' + Math.round((u.x || 0) * kx) + 'px ' + Math.round((u.y || 0) * ky) + 'px)';
    const hero = spots.hero, foes = spots.foes || [];
    const layers = ['linear-gradient(#000,#000)'];
    const comps = [];
    if (hero) { layers.push('radial-gradient(circle 150px at ' + px(hero) + ', transparent 0%, transparent 62%, #000 100%)'); comps.push('subtract'); }
    if (foes.length) {
      const cx = foes.reduce((t, f) => t + (f.x || 0), 0) / foes.length;
      const cy = foes.reduce((t, f) => t + (f.y || 0), 0) / foes.length;
      const spreadX = Math.max(...foes.map(f => Math.abs((f.x || 0) - cx))) + 110;
      const spreadY = Math.max(...foes.map(f => Math.abs((f.y || 0) - cy))) + 130;
      const r = Math.max(150, Math.round(Math.max(spreadX, spreadY * 0.9)));
      layers.push('radial-gradient(ellipse ' + r + 'px ' + Math.round(r * 0.75) + 'px at ' + px({ x: cx, y: cy }) + ', transparent 0%, transparent 66%, #000 100%)');
      comps.push('subtract');
    }
    if (!comps.length) {
      dim.style.webkitMaskImage = '';
      dim.style.maskImage = '';
      dim.style.maskComposite = '';
      dim.style.webkitMaskComposite = '';
      return;
    }
    const mask = layers.join(', ');
    dim.style.webkitMaskImage = mask;
    dim.style.maskImage = mask;
    dim.style.webkitMaskComposite = comps.map(() => 'source-out').join(', ');
    dim.style.maskComposite = comps.join(', ');
  }

  function punch(tier, spots) {
    window.__fxPunches = (window.__fxPunches || 0) + 1;
    const cfg = HV_SCREEN_FX_TIERS[Math.max(0, Math.min(HV_SCREEN_FX_TIERS.length - 1, tier | 0))];
    if (!ensure()) return;
    if (spots) lastSpots = spots;
    cutLights(lastSpots);
    wrap.style.opacity = '1';
    dim.style.opacity = String(cfg.dim);
    vignette.style.opacity = '1';
    apply(cfg.zoom);
    state = { until: performance.now() + cfg.ms };
  }
  function start() {
    if (!ensure()) return;
    cutLights(lastSpots);
    wrap.style.opacity = '1';
    dim.style.opacity = '0.3';
    vignette.style.opacity = '1';
    apply(1.03);
  }
  function stop() {
    cancelAnimationFrame(raf);
    if (dim) { dim.style.maskImage = ''; dim.style.webkitMaskImage = ''; dim.style.maskComposite = ''; dim.style.webkitMaskComposite = ''; }
    lastSpots = null;
    state = null;
    reset();
  }
  return { start, punch, stop, get active() { return !!state; } };
})();
if (typeof window !== 'undefined') window.HvScreenFx = hvScreenFx;
// Owner 19/12/2026 ("Làm cả hai đợt"): the SSR heroes on their older runtimes get the weight the reworked
// ultimates have. While the ultimate plays the arena dims around the caster and the enemies (dark only, never a
// flash), and every contact that lands numbers shakes the camera, the first contact of a beat holding the frame.
const legacyUltFeel=(()=>{
  let cur=null;
  const quiet=()=>(typeof __hvIsSkipping==='function'&&__hvIsSkipping())||(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION);
  function begin(actor,foes,options={}){
    if(!actor)return;
    if(cur)end();
    // owner 19/12/2026 ("hãy sáng tạo đi"): each hero's own ultimate scene (legacyUltScene, legacy-ult-scene.js)
    if(options.scene&&typeof legacyUltScene!=='undefined')try{legacyUltScene.start(options.scene,actor,foes);}catch(_){}
    const mine={actorId:actor.id,battleId:state.battleId,dim:options.dim!==false,shake:options.shake!==false};
    cur=mine;
    // never leave the arena dimmed if a cast is cut short (scene change, skip, defeat)
    mine.timer=typeof setTimeout==='function'?setTimeout(()=>{if(cur===mine)end();},10000):0;
    if(mine.dim&&!quiet())try{hvScreenFx.punch(0,{hero:actor,foes:(foes||[]).filter(Boolean)});}catch(_){}
  }
  function beat(actor,shake=5,hold=0,info){
    if(typeof legacyUltScene!=='undefined')try{legacyUltScene.hit(actor,info||{});}catch(_){}
    if(!cur||cur.actorId!==actor?.id||cur.battleId!==state.battleId||quiet())return;
    if(cur.shake&&shake>0&&typeof cameraShake!=='undefined')cameraShake=Math.max(cameraShake,shake);
    if(hold>0&&typeof battleHitStopUntil!=='undefined')battleHitStopUntil=Math.max(battleHitStopUntil,performance.now()+hold);
  }
  function end(actor){
    if(typeof legacyUltScene!=='undefined')try{legacyUltScene.end(actor||null);}catch(_){}
    if(!cur||(actor&&cur.actorId!==actor.id))return;
    const dimmed=cur.dim;if(cur.timer&&typeof clearTimeout==='function')clearTimeout(cur.timer);cur=null;
    if(dimmed)try{hvScreenFx.stop();}catch(_){}
  }
  return {begin,beat,end,get active(){return cur;}};
})();

function hongThuongSpotFor(actor,unitLike,side){
 if(!actor||!unitLike)return null;
 const dir=side==='spear'?(actor.team===TEAM_ENEMY?-1:1):(actor.x!==undefined&&actor.x!==unitLike.x?Math.sign(actor.x-unitLike.x):1);
 return {x:unitLike.x+dir*70,y:unitLike.y+8};
}
function hongThuongBodyPos(u,elapsed,key){
 const info=u._hongThuongAction;if(!info)return null;
 const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 if(key==='basic'){
  const dur=HONG_THUONG_META.clips.basic.durationMs;
  if(!info.spot)return null;
  if(elapsed<dur-220)return info.spot;
  return lerp(info.spot,info.home,Math.min(1,(elapsed-(dur-220))/220));
 }
 if(key==='ultimate'){
  // QA (?qaUlti=1): ghi lại vị trí thân thực tế đang vẽ
  if(typeof window!=='undefined'&&typeof location!=='undefined'&&/qaUlti=1/.test(String(location.search||''))){
   try{window.__BODY_CALLS=(window.__BODY_CALLS||0)+1;const _s=info.segments;let _r=null;
    if(!_s)_r=info.home;else{for(const _g of _s){if(elapsed>=_g.start&&elapsed<_g.start+_g.dur){_r=_g.to===null?info.home:lerp(_g.from,_g.to,(elapsed-_g.start)/_g.dur);break;}}
     if(!_r){const _l=_s[_s.length-1];_r=_l.to===null?info.home:_l.to;}}
    window.__BODY_LAST={t:Math.round(elapsed),x:_r?Math.round(_r.x):null,y:_r?Math.round(_r.y):null,segs:_s?_s.length:0};
   }catch(_){}
  }
  // Modules: prep at home → glide to each cluster spot → finale spot → home.
  const seg=info.segments;
  if(!seg)return info.home;
  for(const s of seg){
   if(elapsed>=s.start&&elapsed<s.start+s.dur)return s.to===null?info.home:lerp(s.from,s.to,(elapsed-s.start)/s.dur);
  }
  const last=seg[seg.length-1];
  return last.to===null?info.home:last.to;
 }
 return null;
}
function drawHongThuongHero(ctx,u,time){
 if(!isHongThuong(u))return false;
 const info=u._hongThuongAction,active=info&&info.battleId===state.battleId;
 let key='idle',elapsed=time,loop=true,frame=0,nextPage=null,slide=0;
 if(u.hp<=0){key='fall-die';elapsed=Math.max(0,time-u.defeatedAt)*HONG_THUONG_META.clips['fall-die'].durationMs/(u.defeatFallDuration||hongThuongFallDuration());loop=false;}
 else if((u.state==='hurt'||u.state==='hit')&&time-u.stateStarted<HONG_THUONG_META.clips.hit.durationMs){key='hit';elapsed=Math.max(0,time-u.stateStarted);loop=false;}
 else if(active){key=info.action;elapsed=hongThuongElapsed(info);loop=info.loop===true;}
 else if(u.state==='run'){key='run';elapsed=Math.max(0,time-u.stateStarted);}
 if(key==='idle'){
  frame=hongThuongFrame(HONG_THUONG_META.idleVisual.frameDurationsMs,(typeof idleSway!=='undefined'&&idleSway?idleSway.elapsed(u,elapsed,HONG_THUONG_META.idleVisual.durationMs):elapsed),true);key='idle-authored-'+Math.floor(frame/HONG_THUONG_META.idleVisual.pageFrames);frame%=HONG_THUONG_META.idleVisual.pageFrames;
  nextPage='idle-authored-'+((Number(key.slice(14))+1)%HONG_THUONG_META.idleVisual.pages);
 }else if(key==='ultimate'&&active){
  // Module playback: each authored module plays its own local clock.
  const segs=info.segments||[];
  const seg=segs.find(x=>elapsed>=x.start&&elapsed<x.start+x.dur);
  const clipKey=seg?(seg.clip||'ult-prep'):'ult-prep';
  const local=seg?elapsed-seg.start:Math.max(0,Math.min(elapsed,HONG_THUONG_META.clips['ult-prep'].durationMs-1));
  frame=hongThuongFrame(HONG_THUONG_META.clips[clipKey].frameDurationsMs,local,clipKey==='run');
  key=clipKey;
 }else if(key==='basic'&&active){
  const pose=hongThuongBasicPose(elapsed);key=pose.key;frame=pose.frame;
  const back=info.spot?hongThuongWindupBack(elapsed):0;if(back)slide=back*battleCharacterBody(u).height*(u.team===TEAM_ENEMY?1:-1);
 }else{
  const clipKey=key==='basic'?'basic':key;
  frame=hongThuongFrame(HONG_THUONG_META.clips[clipKey].frameDurationsMs,elapsed,loop&&clipKey!=='basic');
  key=clipKey;
 }
 const bodyPos=hongThuongBodyPos(u,elapsed,info&&info.action);
 ctx.save();ctx.translate((bodyPos?bodyPos.x:u.x)+slide,bodyPos?bodyPos.y:u.y);const scale=battleCharacterDepthScale(u)*battleCharacterScale(u);// Behind-target finisher faces back into the victim; other clips keep team facing.
 const facing=(u.team===TEAM_ENEMY?-1:1)*(key==='ult-finisher'&&info?.action==='ultimate'?-1:1);
 // Owner 2026-10-26: lúc ở trên cao thì chếch người xuống theo hướng địch.
 let tilt=0;
 if(active&&info.action==='ultimate'&&info.ultHover&&key==='ult-cluster'){
  // Owner 2026-10-26 (chốt): KHÔNG nghiêng nữa — giữ dáng ngang y như khi đứng dưới đất.
  tilt=0;
 }
 ctx.scale(scale*facing,scale);
 if(tilt)ctx.rotate(tilt);
 const paintBody=copy=>{const c=hongThuongClipMeta(key);return c&&hongThuongPaint(copy,u,key,frame)||key!=='idle-authored-0'&&(u.hp>0&&hongThuongPaint(copy,u,'standing',0));};
 const drawn=__hvHeroVisibility.finish(ctx,'hong-thuong',u,time,paintBody(ctx),paintBody);
 ctx.restore();if(nextPage)hongThuongImage(nextPage,'prefetch');if(u.hp>0)drawUnitHud(ctx,u,time,1);return drawn;
}
async function beginHongThuongAction(actor,action,target,battleId,engine){
 const normalized=action==='ultimate'?'ultimate':'basic';
 const speed=[1,2,3].reduce((a,b)=>Math.abs(b-state.speed)<Math.abs(a-state.speed)?b:a,1);
 const info={actor,action:normalized,battleId,speed,target,startedAt:0,abort:new AbortController(),lease:null,home:{x:actor.x,y:actor.y},segments:null};
 hongThuongActive.add(info);
 try{
  if(!__hvIsSkipping()){
   const clips=normalized==='ultimate'
    ?['ult-prep','ult-cluster','ult-finisher','run','standing'].map(hongThuongClip)
    :[...['basic','ult-finisher','standing'].map(hongThuongClip)];
   clips.push(hongThuongVfxClip('impact'));
   info.lease=await __hvSkipVisualAssets(()=>BACH_DIEN_LOADER.acquire(clips,{scope:'battle',owner:'hong-thuong:'+actor.id,signal:info.abort.signal}),battleId);
   if(__hvIsSkipping())info.abort.abort();
  }
  try{await window.HonVietSfx?.prepare('hong-thuong-impact',{signal:info.abort.signal});}catch(error){}
  if(battleId!==state.battleId){finishHongThuongAction(info);return null;}
  info.startedAt=performance.now();actor._hongThuongAction=info;
  window.__HV_HONG_THUONG_ACTION={actorId:actor.id,action:normalized,phase:'playing',battleId};
  const tl=HONG_THUONG_META.ultimateTimeline;
  info.impactMs=normalized==='basic'?(tl.hitMsBasic?.[0]??384)+HONG_THUONG_BASIC_LEAD:tl.prepMs+(tl.clusterHitsAt?.[0]??96);
  info.actionTotalMs=normalized==='basic'
   ?HONG_THUONG_META.clips.basic.durationMs
   :tl.prepMs+6*(tl.clusterMs+140)+260+tl.finisherMs+420; // provisional — resolve() overrides with the real segment plan
  actor.state=normalized==='ultimate'?'ultimate':'attack';actor.stateStarted=info.startedAt;
  actor.stateDuration=(normalized==='ultimate'
   ?tl.prepMs+tl.clusterMs*6+tl.finisherMs+600
   :HONG_THUONG_META.clips.basic.durationMs)/speed;
  return info;
 }catch(error){finishHongThuongAction(info);if(error.name!=='AbortError'){console.error('Hồng Thương asset readiness failed',error);window.__HV_HONG_THUONG_ACTION={actorId:actor.id,action:normalized,phase:'asset-error',error:String(error),battleId};if(typeof setStatus==='function')setStatus('Không tải được animation Hồng Thương — thử tải lại trận');}return null;}
}
async function waitHongThuongMarker(info,marker,battleId){
 const at=typeof marker==='number'?marker:marker==='recovery:end'?info.actionTotalMs:marker==='impact'?info.impactMs||0:0;
 while(state.battleId===battleId){if(__hvIsSkipping()||hongThuongElapsed(info)>=at)return true;if(!await sleepVisualMilliseconds(Math.min(40,(at-hongThuongElapsed(info))/info.speed),battleId))break;}
 finishHongThuongAction(info);return false;
}
function finishHongThuongAction(info){if(!info)return;info.abort.abort();info.lease?.release();hongThuongActive.delete(info);if(info.actor._hongThuongAction===info)delete info.actor._hongThuongAction;}
function cancelHongThuongActions(){for(const info of [...hongThuongActive])finishHongThuongAction(info);hongThuongVfxLive.length=0;}
/* ---- VFX mẫu 22 (tw_90_zxzy_d, owner-approved): spawn at the spear impact
   point on the victim — never at the attacker's stand tile. ---- */
function hongThuongVfxClip(key){const c=HONG_THUONG_META.vfx.clips[key];return {...c,src:'assets/vfx/hong-thuong/'+c.file,decodedBytes:c.cols*c.cellW*Math.ceil(c.frames/c.cols)*c.cellH*4};}
function hongThuongVfxImage(key){return BACH_DIEN_LOADER.ensure(hongThuongVfxClip(key),{scope:'battle',priority:'visible'}).image;}
const hongThuongVfxLive=[];
function hongThuongSfx(info){
 if(!state.sound||__hvIsSkipping())return;
 try{void window.HonVietSfx?.play('hong-thuong-impact',{group:'combat',signal:info.abort.signal,playbackRate:info.speed});}catch(error){}
}
// ── Owner 2026-10-26: hiệu ứng tràn sân vẽ bằng canvas (không thêm atlas, không tốn bộ nhớ) ────────
// Ba lớp: vòng vàng dưới mục tiêu → cột lửa + tàn lửa → vệt chém lưỡi liềm khi kết liễu.
const hvUltFx = { rings: [], waves: [], embers: [], startedAt: 0, battleId: null, tier: 0, stage: 0 };

if (typeof window !== 'undefined') window.HvUltFx = hvUltFx; // QA
function hvUltFxReset() { hvUltFx.rings.length = 0; hvUltFx.waves.length = 0; hvUltFx.embers.length = 0; hvUltFx.startedAt = 0; hvUltFx.battleId = null; hvUltFx.tier = 0; }




function spawnHongThuongVfx(x,y,info,target,spread){hongThuongVfxImage('impact');
 const body=target?battleCharacterBody(target):null;
 const centerX=body?body.centerX:x,centerY=body?body.centerY:y;
 const s=spread||null;
 hongThuongVfxLive.push({x:centerX+(s?s.dx:0),y:centerY+(s?s.dy:0),speed:info?.speed||state.speed||1,
  alpha:s&&s.alpha!=null?s.alpha:1,scaleFactor:s&&s.scale!=null?s.scale:1,
  startedAt:performance.now()+(s?s.delay||0:0),battleId:state.battleId});}
// Owner 2026-10-26: mỗi địch nhận 4 lớp VFX xen kẽ nhau (lệch vị trí + lệch nhịp) cho dày mắt.
function spawnHongThuongVfxQuad(x,y,info,target){
 // 4 lớp xen kẽ như owner yêu cầu, nhưng mỗi lớp mảnh hơn để còn thấy tướng đang diễn hoạt.
 const quad=[{dx:-16,dy:7,delay:0,alpha:.55,scale:.8},{dx:14,dy:-5,delay:90,alpha:.5,scale:.75},
             {dx:-6,dy:-16,delay:180,alpha:.45,scale:.7},{dx:8,dy:16,delay:270,alpha:.45,scale:.7}];
 for(const q of quad)spawnHongThuongVfx(x,y,info,target,q);
}

// Owner 2026-10-26: VFX nằm trên đầu địch nhưng lại che mất chính cô ấy — vẽ lại cô ấy SAU lớp VFX.
function drawHongThuongOnTop(ctx,time){
 try{
  const list=(typeof units!=='undefined'&&Array.isArray(units))?units:[];
  for(const u of list){ if(isHongThuong(u)&&u.hp>0&&u._hongThuongAction&&u._hongThuongAction.action==='ultimate') drawHongThuongHero(ctx,u,time); }
 }catch(_){}
}

function drawHongThuongVfx(context,time){

 const clip=HONG_THUONG_META.vfx.clips.impact;
 for(let i=hongThuongVfxLive.length-1;i>=0;i--){
  const v=hongThuongVfxLive[i],elapsed=(time-v.startedAt)*v.speed,ms=clip.frames/clip.fps*1000;
  if(elapsed<0)continue;
  if(elapsed>=ms||state.battleId!==v.battleId){hongThuongVfxLive.splice(i,1);continue;}
  const img=hongThuongVfxImage('impact');if(!img||img.complete===false||img.naturalWidth===0)continue;
  const frame=Math.min(clip.frames-1,Math.floor(elapsed/1000*clip.fps));
  const d=clip.display||{},dh=(d.heightPx||160)*(v.scaleFactor||1),w=dh*(clip.cellW/clip.cellH);
  context.save();context.globalCompositeOperation=clip.blendMode||'screen';
  context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
  // Two co-timed layers share one event, sprite and SFX. Small separation
  // thickens the slash without replaying damage or creating a second cast.
  for(const layer of [{dx:-8,dy:5,alpha:1},{dx:8,dy:-5,alpha:.85}]){
   context.globalAlpha=layer.alpha;
   context.drawImage(img,(frame%clip.cols)*clip.cellW,Math.floor(frame/clip.cols)*clip.cellH,clip.cellW,clip.cellH,v.x-w/2+layer.dx,v.y-dh*.5+layer.dy,w,dh);
  }
  context.restore();
 }
}
/* ---- Authored playback per hit; damage resolves ONLY at the marker. ---- */
 async function resolveHongThuongCast(e,info,actor,action,target,battleId){
 const hitAt=async ms=>{if(!await waitHongThuongMarker(info,ms,battleId))return false;return state.battleId===battleId;};
 const flush=()=>{updateTeamCounters();splusStateView();};
 if(action!=='ultimate'){
  const result=e.act(actor.id,action,target?.id,{deferHongThuong:true});if(!result.ok)return result;
  const victimUnit=getUnit(target?.id)||actor;
  info.spot=hongThuongSpotFor(actor,victimUnit);
  const t=(HONG_THUONG_META.ultimateTimeline.hitMsBasic||[384,816,864]).map(ms=>ms+HONG_THUONG_BASIC_LEAD);
  for(let i=0;i<3;i++){
   if(!await hitAt(t[i]))return {ok:false};
   e.resolveHongThuongHit(actor.id,result.castId,victimUnit.id,i);
   if(victimUnit.hp>0)spawnHongThuongVfx(victimUnit.x,victimUnit.y-60,info,victimUnit);
   hongThuongSfx(info);flush();
  }
  if(!await hitAt(HONG_THUONG_META.clips.basic.durationMs))return {ok:false};
  e.finishHongThuongCast(actor.id,result.castId);flush();
  return result;
 }
 const result=e.act(actor.id,action,target?.id,{deferHongThuong:true});if(!result.ok)return result;
 const tl=HONG_THUONG_META.ultimateTimeline;
 // Owner 2026-10-26: tối sân + zoom khi bắt đầu tuyệt kỹ toàn sân.
 try{hvScreenFx.start();}catch(_){}
 // Owner 19/12/2026 ("hãy sáng tạo đi"): the crimson battlefield scene; no shake and no flash, as decided on 26/10
 (typeof legacyUltFeel!=='undefined')&&legacyUltFeel.begin(actor,e.targets(actor.id,'ultimate').filter(Boolean).map(v=>getUnit(v.id)).filter(Boolean),{dim:false,shake:false,scene:'hong-thuong'});

 // Read-only cast plan (engine legal-target list) — the authoritative per-hit
 // sequencing stays in the engine via struckIds as markers resolve below.
 // Owner 2026-10-26: diễn hoạt mới — bay lên trên đội địch rồi chọc 4 lần xuống TOÀN BỘ địch.
 // Không rung màn hình, không flash, không vẽ hiệu ứng bằng canvas: mọi VFX là sprite thật
 // nhân lên ở từng địch nên sân dày hiệu ứng.
 const livingFoes=()=>e.targets(actor.id,'ultimate').filter(Boolean)
   .map(v=>getUnit(v.id)).filter(u=>u&&u.hp>0);
 // Owner 2026-10-26 (chốt lại): cô ấy ĐỨNG YÊN tại một điểm trước vị trí số 2 của đội địch.
 // Mỗi nhịp: bay lên cao -> giữ trên cao, chếch người xuống, đánh -> VFX nổi trên đầu TOÀN BỘ địch
 // -> hạ xuống đúng điểm đó. Lặp lại y hệt 4 lần (không nhảy sang từng người).
 const seg=[];let cursor=0;const waves=[];
 seg.push({start:0,dur:tl.prepMs,from:info.home,to:info.home,clip:'ult-prep'});
 cursor=tl.prepMs;
 const first=livingFoes();
 if(!first.length){
  seg.push({start:cursor,dur:420,from:info.home,to:info.home,clip:'run'});
  info.segments=seg;info.actionTotalMs=cursor+420;
 }else{
  // Owner 2026-10-26 (chốt): điểm bay là MỘT chỗ CỐ ĐỊNH ngay trước HÀNG GIỮA của đội địch,
  // không bám theo một địch cụ thể nào và không liên quan tới VFX.
  const firstBody=(typeof battleCharacterBody==='function'&&battleCharacterBody(first[0]))?battleCharacterBody(first[0]):null;
  const bodyH=Math.max(96,(firstBody&&firstBody.bodyH)||160);
  const ys=first.map(u=>u.y).sort((a,b)=>a-b);
  const midY=ys[Math.floor(ys.length/2)];
  const xsAll=first.map(u=>u.x).sort((a,b)=>a-b);
  const midX=xsAll[Math.floor(xsAll.length/2)];
  const dir=actor.team===TEAM_ENEMY?1:-1;
  // đứng ngay trước hàng giữa (về phía đội mình), rồi bay THẲNG lên — dáng ngang như dưới đất
  // Owner 2026-10-26 (chốt): đứng/bay Ở PHÍA TRƯỚC hàng giữa (về phía đội mình), không nằm trong cột địch.
  const ground={x:midX+dir*bodyH*1.15,y:midY+bodyH*0.15};
  const hover={x:ground.x,y:ground.y-bodyH*1.7};
  // đi tới điểm đứng trước mặt địch
  seg.push({start:cursor,dur:320,from:info.home,to:ground,clip:'run'});cursor+=320;
  // Owner 2026-10-26: 3 đợt, mỗi đợt 3 lần đánh, nhịp chậm hơn cho "đã tai".
  const WAVES=3,STRIKES=3,STRIKE_MS=460,HOVER_MS=STRIKES*STRIKE_MS;
  for(let w=0;w<WAVES;w++){
    seg.push({start:cursor,dur:240,from:ground,to:hover,clip:'run'});cursor+=240;
    const hoverStart=cursor;
    seg.push({start:hoverStart,dur:HOVER_MS,from:hover,to:hover,clip:'ult-cluster'});cursor+=HOVER_MS;
    for(let k=0;k<STRIKES;k++)waves.push({at:hoverStart+Math.round(STRIKE_MS*(k+0.45)),wave:w*STRIKES+k,spot:hover});
    seg.push({start:cursor,dur:240,from:hover,to:ground,clip:'run'});cursor+=240;
  }
  seg.push({start:cursor,dur:420,from:ground,to:info.home,clip:'run'});cursor+=420;
  info.segments=seg;info.actionTotalMs=cursor;
  info.ultGround=ground;info.ultHover=hover;
  if(typeof window!=='undefined'&&typeof location!=='undefined'&&/qaUlti=1/.test(String(location.search||''))){
   window.__ULT_SEG=seg.map(x=>({start:x.start,dur:x.dur,clip:x.clip,fx:Math.round(x.from.x),fy:Math.round(x.from.y),tx:Math.round(x.to.x),ty:Math.round(x.to.y)}));
   window.__ULT_HOVER={x:Math.round(hover.x),y:Math.round(hover.y),groundY:Math.round(ground.y)};
  }
 }
 info.actionTotalMs=Math.max(info.actionTotalMs||0,cursor);
 if(!await hitAt(tl.prepMs))return {ok:false};
 info.clip='ult-cluster';
 for(const w of waves){
  if(!await hitAt(w.at))return {ok:false};
  const foes=livingFoes();
  // vị trí sáng: chỗ cô ấy đang đứng/bay và cả cụm địch
  try{hvScreenFx.punch(Math.min(2,Math.floor(w.wave/3)),{hero:w.spot,foes:livingFoes()});}catch(_){}
  // Mỗi nhịp: toàn bộ địch còn sống ăn đòn (chỉ số nhịp 0..3)
  for(const f of foes){e.resolveHongThuongHit(actor.id,result.castId,f.id,w.wave);}
  // VFX nổi TRÊN ĐẦU từng địch -> cả sân dày hiệu ứng
  for(const f of foes){
   const u=getUnit(f.id);
   if(u)spawnHongThuongVfxQuad(u.x,u.y-60,info,u);
  }
  (typeof legacyUltFeel!=='undefined')&&legacyUltFeel.beat(actor,0,0,{k:w.wave,n:waves.length,targets:foes.map(f=>f.id)});
  hongThuongSfx(info);flush();
 }
 try{hvScreenFx.punch(2);}catch(_){}
 if(!await hitAt(info.actionTotalMs))return {ok:false};
 e.finishHongThuongCast(actor.id,result.castId);flush();(typeof legacyUltFeel!=='undefined')&&legacyUltFeel.end(actor);
 try{hvScreenFx.stop();hvUltFxReset();}catch(_){}
 return result;
}



