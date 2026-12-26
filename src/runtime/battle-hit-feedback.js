// One presentation owner for every landed hit and every battlefield foot shadow.
// Combat/animation owners decide WHEN and HOW MUCH; this module never settles HP.
function battleFeedbackBody(unit,time=performance.now()){
  const body=typeof battleCharacterBody==='function'?battleCharacterBody(unit):
    {centerX:unit.x,topY:unit.y-140,footY:unit.y,height:140};
  let position=null,visible=true;
  // These authored actors move their painted body without mutating tactical slots.
  // Reuse their pose/phase functions, rather than painting shadows at the home slot.
  const spear=unit._hongThuongAction,shadow=unit._tichDaoAction;
  if(unit.hp>0&&spear&&spear.battleId===state.battleId&&typeof hongThuongBodyPos==='function'){
    const hurt=['hurt','hit'].includes(unit.state)&&time-unit.stateStarted<HONG_THUONG_META.clips.hit.durationMs;
    if(!hurt)position=hongThuongBodyPos(unit,hongThuongElapsed(spear),spear.action);
  }
  if(unit.hp>0&&shadow&&shadow.battleId===state.battleId&&typeof tichDaoBodyPos==='function'){
    const hurt=['hurt','hit'].includes(unit.state)&&time-unit.stateStarted<TICH_DAO_META.clips.hit.durationMs;
    if(!hurt){
      let elapsed=tichDaoElapsed(shadow);
      if(shadow.rainDelay&&elapsed>=3150)elapsed-=Math.min(elapsed-3150,shadow.rainDelay);
      position=tichDaoBodyPos(unit,elapsed,shadow.action);
      if(shadow.action==='ultimate')visible=Boolean(tichDaoPhaseAt(elapsed)?.visible);
    }
  }
  let dx=position?position.x-unit.x:0,dy=position?position.y-unit.y:0;
  // Authored push offsets (the victim knock of an ultimate feel or a basic hit, the attacker's drive into the blow)
  // move only the painted body; the shadow and the numbers follow it.
  if(unit.hp>0&&typeof authoredFeel!=='undefined'&&authoredFeel.knocks.has(unit.id)&&typeof authoredFeelKnock==='function'){
    const k=authoredFeelKnock(unit,time);if(k)dx+=k.dx; // a hop (lift) leaves the shadow on the floor
  }
  if(unit.hp>0&&typeof authoredBasicPush!=='undefined'&&authoredBasicPush.has(unit.id)&&typeof authoredBasicPushOffset==='function')dx+=authoredBasicPushOffset(unit,time);
  if(unit.hp>0&&typeof authoredActShift==='function')dx+=authoredActShift(unit,time);
  return {...body,centerX:body.centerX+dx,topY:body.topY+dy,footY:body.footY+dy,visible};
}
function addBattleHitFloater(unit,text,color,large=false,part=false){
  if(!unit)return;
  const raw=String(text??'');
  const critical=raw.match(/^(?:BẠO KÍCH|BAO KICH|CRIT)\s*([−-]?\d[\d.,]*)$/i);
  // A crit bursts into a quick run of 3 to 5 crit lines that add up to exactly the damage it
  // dealt (3 in a mass crit, more for bigger hits); each part pops on its own, the last biggest.
  if(critical&&!part){
    battleCritImpact(unit);
    const parts=battleCritBurstParts(Number(critical[1].replace(/[^\d]/g,'')),battleFeedbackMassCrit(unit));
    if(parts.length>1){for(const n of parts)addBattleHitFloater(unit,'BẠO KÍCH −'+n,color,large,true);return;}
  }
  const damage=critical||raw.match(/^(?:[−-]\s*\d[\d.,]*|(?:PHẢN|VIỆN KÍCH|BIẾN CỐ|⚗)\s*[−-]?\s*\d[\d.,]*)$/i);
  // What a shield ate (⛊ / 🛡 + amount) is drawn like a damage number (owner 19/12/2026: "damage nảy ra từ khiên cũng
  // phải design giống damage bình thường", the shield lines used to stack upward with no cap): it joins the same
  // compact staircase and the same 3-line cap, in its own teal with a shield mark, and is never counted as HP lost.
  const shieldHit=!critical&&raw.match(/^(?:⛊|\u{1F6E1})\s*[−-]?\s*\d[\d.,]*$/u);
  const isDamage=Boolean(damage||shieldHit),isCrit=Boolean(critical),now=performance.now();
  const inward=typeof TEAM_ENEMY!=='undefined'&&unit.team===TEAM_ENEMY?-1:1;
  // On a portrait phone the front and back columns stand only ~90px apart, so a front-row
  // number slides toward the middle of the field and its stack keeps off the one behind it.
  // A crit bursts right over the head (owner 17/12/2026: "nổ ngay trên đầu"); it is small enough now
  // that it needs no side lane.
  const lane=isDamage&&!critical&&Number.isInteger(unit.slot)&&unit.slot<3&&battleFeedbackCompact()?inward*48:0;
  const body=battleFeedbackBody(unit),x=body.centerX+lane,y=body.topY-(critical?12:20);
  // Compact overlapping staircase: newest at the head, earlier hits above/outward.
  // Reflow on contact, including rows that have already risen, so slow hits do not
  // leave holes. Preserve each row's lifetime and value; never aggregate damage.
  const rows=floaters.filter(f=>f.unitId===unit.id&&f.isDamage===isDamage&&f.life>0);
  // Crits landing within 450ms of the previous crit on the same unit form a chain:
  // each one lands a little larger. Every line of a chain keeps its own small sideways offset, so the
  // pile looks thrown together like his reference instead of a tidy column.
  const lastCrit=isCrit?rows.filter(f=>f.isCrit).at(-1):null;
  const chain=lastCrit&&now-lastCrit.createdAt<=450?(lastCrit.chain||1)+1:1;
  const side=isCrit?inward*[0,7,-6,5][(chain-1)%4]:0;
  // Crits on one target that land together pop one after another, so a burst reads as a run of
  // lines; any hit behind a held line waits its turn too. A held line is not drawn and does not
  // age; it shows once the line before it has popped (see updateBattleHitFloater), and the stack
  // makes room for it only then.
  const last=isDamage?rows.at(-1):null;
  const showAt=last&&(isCrit||last.held)?Math.min(now+200,Math.max(now,last.createdAt+50)):now;
  // The visible queue is capped, not the combat/event history: 3 lines, 4 in a crit chain.
  // In a mass crit (two or more other targets just took crits, as in an AoE ult) a chain keeps
  // 3 lines, so each target's stack stays clear of the target standing above it.
  const crowd=isCrit&&battleFeedbackMassCrit(unit);
  if(isDamage)while(rows.length>(isCrit&&chain>1&&!crowd?4:2)){
    const retired=rows.shift(),index=floaters.indexOf(retired);
    if(index>=0)floaters.splice(index,1);
  }
  const normalized=critical?'BẠO KÍCH '+critical[1]:isDamage?'−'+raw.match(/\d[\d.,]*$/)[0]:raw;
  const floater={unitId:unit.id,createdAt:isDamage?showAt:now,x:x+side,y,side,text:normalized,color,large,isDamage,isCrit,chain,
    life:isDamage?1.05:1,drift:0,anchorX:body.centerX,anchorY:body.topY,followVictim:true,inward,slot:unit.slot,isShield:Boolean(shieldHit)};
  if(!isDamage){
    let ceiling=y-22;
    for(let i=rows.length-1;i>=0;i--){rows[i].y=Math.min(rows[i].y,ceiling);ceiling=rows[i].y-22;}
  }
  if(isDamage&&showAt>now){floater.held=true;floater.after=last;}
  floaters.push(floater);
  if(isDamage&&!floater.held)stackBattleHitRows(floater);
}
// CRIT_FEEL_V1 (owner 15/12/2026 "cải thiện tối đa vfx sfx"): a crit lands with weight. The frame holds for a beat
// (hit-stop: the render clock stands still, the camera shake keeps going) and a short crack plays: the accent of
// Hồng Thương's impact, a recorded sound already in the game, never synthesized.
// Owner 17/12/2026 ("e ko được dùng chớp trắng nữa rất khó chịu"): no white screen flash on a crit, ever.
// Crits landing together (an ultimate on a full team) share one hold and one crack.
var BATTLE_CRIT_FEEL={holdMs:75,cooldownMs:160,cue:'hong-thuong-impact',gain:1,before:60,after:220};
var battleCritFeelAt=-1e9,battleHitStopUntil=0,battleHitStopFrozenAt=0;
function battleCritImpact(unit,now=performance.now()){
  const F=BATTLE_CRIT_FEEL;
  if(now-battleCritFeelAt<F.cooldownMs)return false;
  if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return false;
  battleCritFeelAt=now;
  const reduced=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
  if(!reduced)battleHitStopUntil=now+F.holdMs;
  if(typeof state!=='undefined'&&state.sound)void window.HonVietSfx?.play(F.cue,{group:'combat',priority:.6,maxDelayMs:120,
    gain:F.gain,accent:{before:F.before,after:F.after},sampleCue:'dominant',cue:'crit-crack'});
  return true;
}
// The render clock during a hit-stop: it stands at the moment the stop began, then jumps back to real time.
function battleHitStopTime(time){
  if(time<battleHitStopUntil){if(!battleHitStopFrozenAt)battleHitStopFrozenAt=time;return battleHitStopFrozenAt;}
  battleHitStopFrozenAt=0;return time;
}
function battleFeedbackMassCrit(unit){
  const now=performance.now();
  return new Set(floaters.filter(f=>f.isCrit&&f.unitId!==unit.id&&now-f.createdAt<=400).map(f=>f.unitId)).size>=2;
}
// Split a crit's damage into rising parts that sum to it exactly. The split is fixed by the
// amount, so the same hit always bursts the same way; tiny hits stay one line. It takes the most
// lines (up to 5, 3 in a mass crit) that keep every line at 1000 or more, so each line reads as a
// full 4-digit hit (owner 17/12/2026: "đưa lên 4 số"); a crit too small for that keeps 3 lines.
function battleCritBurstParts(total,mass){
  if(!(total>=30))return [total];
  const split=count=>{
    const weights=[];
    for(let i=0;i<count;i++){const jitter=(Math.imul(total*(i+7)|0,2654435761)>>>0)%1000/1000;weights.push(1+i*.35+jitter*.3);}
    const sum=weights.reduce((a,b)=>a+b,0),parts=[];
    let left=total;
    for(let i=0;i<count-1;i++){const n=Math.max(1,Math.floor(total*weights[i]/sum));parts.push(n);left-=n;}
    parts.push(left);
    return parts;
  };
  if(mass)return split(3);
  for(let count=5;count>3;count--){const parts=split(count);if(Math.min(...parts)>=1000)return parts;}
  return split(3);
}
// Room a damage row needs above its middle, for a crit at rest (every crit rests at the same size). A crit's
// BẠO KÍCH label hangs below its digits (see drawCompactDamageFloater), so only the digits count here.
var BATTLE_CRIT_PX=31*.58;
function battleHitRowClearance(row){return row.isCrit?BATTLE_CRIT_PX*.74:13;}
// Full height of a crit's digits with their outline: Lilita One digits stand 0.74 of the font size,
// and the outline (7*.58, about 4px) adds half its width above and below.
function battleCritDigitHeight(){return BATTLE_CRIT_PX*.74+4;}
// Distance from the middle of the row below up to this row's middle. Crit lines overlap: each newer
// line covers the bottom third of the line before it (owner 17/12/2026: "dòng nảy sau phải đè 1/3
// dòng trước") and is painted on top of it. Other rows clear the row below.
function battleHitRowStep(row,below){
  if(row.isCrit&&below.isCrit)return Math.round(battleCritDigitHeight()*2/3);
  return Math.round(battleHitRowClearance(below))+(row.isCrit?5:1);
}
// Restack one target's shown damage rows under the line that just appeared: newest at the
// head, earlier hits above/outward. Rows that have already risen are pulled back in so slow
// hits leave no holes, and each row glides to its new place instead of jumping.
// Preserve each row's lifetime and value; never aggregate damage.
function stackBattleHitRows(newest){
  const rows=floaters.filter(f=>f!==newest&&f.unitId===newest.unitId&&f.isDamage&&f.life>0&&!f.held);
  const now=performance.now(),still=typeof REDUCED_MOTION!=='undefined'&&Boolean(REDUCED_MOTION);
  const top=battleFeedbackViewTop(),inward=newest.inward||1;
  for(const row of rows){
    row.bumpAt=now;row.bumpAnim=typeof row.anim==='number'?row.anim:undefined;
    // Only the newest line keeps its BẠO KÍCH label: it hangs below the digits, where the next line lands.
    if(row.isCrit)row.labelHidden=true;
  }
  let offset=0,below=newest;
  for(let i=rows.length-1;i>=0;i--){
    const row=rows[i],rank=rows.length-i;
    offset+=battleHitRowStep(row,below);below=row;
    const shown=row.y+(row.pushY||0);
    row.y=newest.y-offset;
    row.pushY=still?0:shown-row.y;
    // A row pushed up to the top of the screen fades out there instead of being cut off.
    if(row.y<top+(row.isCrit?14:16))row.life=Math.min(row.life,.22);
    row.x=row.isCrit?newest.x-(newest.side||0)+(row.side||0):newest.x-(newest.side||0)-inward*rank*3;
    row.anchorX=newest.anchorX;row.anchorY=newest.anchorY;
  }
}
function battleFeedbackCompact(){
  if(typeof battleUsesCompactFormation!=='function'||typeof battleViewportSize!=='function')return false;
  const size=battleViewportSize();
  return battleUsesCompactFormation(size.width,size.height);
}
function battleFeedbackViewTop(){
  if(typeof battleWorldCropForViewport!=='function'||typeof battleViewportSize!=='function')return -Infinity;
  const size=battleViewportSize(),top=Number(battleWorldCropForViewport(size.width,size.height)?.top);
  return Number.isFinite(top)?top:-Infinity;
}
// Damage numbers animate on their own clock (floater.anim, seconds), advanced once per painted
// frame by the real time since the last frame, but at most 1/20 s a frame. On a phone that paints
// only a few frames a second during a big ultimate, a wall-clock pop (160ms) would be over between
// two frames and a whole crit burst would land on one frame; on this clock every number is drawn
// through its pop and each line of a burst lands on a later frame than the one before it.
// The hit-stop does not hold this clock, so a crit's number pops while the frame holds.
var BATTLE_FLOATER_STEP_S=.05,BATTLE_CRIT_LINE_GAP_S=.066;
function tickBattleFloaterClock(floater,now=performance.now()){
  if(typeof floater.anim!=='number'){floater.anim=0;floater.animAt=floater.animFrom=now;return;}
  floater.anim+=Math.min(BATTLE_FLOATER_STEP_S,Math.max(0,(now-floater.animAt)/1000));
  floater.animAt=now;
}
function updateBattleHitFloater(floater,delta){
  const target=getUnit(floater.unitId);
  if(floater.followVictim&&target){
    const body=battleFeedbackBody(target);
    floater.x+=body.centerX-floater.anchorX;
    floater.y+=body.topY-floater.anchorY;
    floater.anchorX=body.centerX;floater.anchorY=body.topY;
  }
  if(floater.held){
    // Wait for the line before to pop first (its clock is advanced here if this frame has
    // not reached it yet; newer floaters update first). A line never waits more than 1.5s.
    const before=floater.after,now=performance.now();
    if(before&&!before.held&&before.life>0&&floaters.includes(before))tickBattleFloaterClock(before,now);
    const waiting=before&&before.life>0&&floaters.includes(before)&&(before.held||(before.anim<BATTLE_CRIT_LINE_GAP_S&&now-before.animFrom<BATTLE_CRIT_LINE_GAP_S*1000-1));
    if(waiting&&now<floater.createdAt+1500)return;
    floater.held=false;floater.after=null;floater.createdAt=Math.min(floater.createdAt,now);stackBattleHitRows(floater);
  }
  tickBattleFloaterClock(floater);
  // On a portrait phone the two columns stand ~90px apart: while the back one is taking crits too, a
  // front-row crit does its swelling toward the middle of the field instead of under its neighbour.
  if(floater.isCrit)floater.viewTop=battleFeedbackViewTop();
  if(floater.isCrit)floater.lean=floater.slot<3&&battleFeedbackCompact()&&floaters.some(f=>f.isCrit&&f.slot===floater.slot+3&&f.inward===floater.inward&&f.life>0)?floater.inward:0;
  if(floater.pushY){
    floater.pushY*=Math.exp(-delta*45);
    if(Math.abs(floater.pushY)<.3)floater.pushY=0;
  }
  floater.life-=delta*(floater.isDamage?.78:.82);
  // A crit stands where it landed and fades there; its column holds still with it. Other numbers float up.
  if(!(floater.isDamage&&floaters.some(f=>f.isCrit&&f.unitId===floater.unitId&&f.life>0)))floater.y-=delta*(floater.isDamage?27:42);
  floater.x+=(floater.drift||0)*delta;
}
function drawBattleFootShadow(context,unit,time){
  if(!unit)return;
  // Body-only redraw of a bitten unit (authored-hero drawAuthoredBiteLayer): the shadow was already painted.
  if(typeof authoredBodyOnlyPass!=='undefined'&&authoredBodyOnlyPass)return;
  const defeat=unit.hp>0?{visible:true,alpha:1}:defeatState(unit,time);
  if(!defeat.visible)return;
  const body=battleFeedbackBody(unit,time);
  if(!body.visible)return;
  const radius=Math.max(16,Math.min(48,body.height*.25));
  context.save();
  context.globalAlpha=(defeat.alpha??1)*(unit.splusAirborneUntil>time?.65:1);
  context.shadowBlur=0;
  context.fillStyle='rgba(24,20,29,0.18)';
  context.beginPath();
  context.ellipse(body.centerX,body.footY+2,radius,radius*.22,0,0,Math.PI*2);
  context.fill();context.restore();
}
