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
  const dx=position?position.x-unit.x:0,dy=position?position.y-unit.y:0;
  return {...body,centerX:body.centerX+dx,topY:body.topY+dy,footY:body.footY+dy,visible};
}
function addBattleHitFloater(unit,text,color,large=false){
  if(!unit)return;
  const raw=String(text??'');
  const critical=raw.match(/^(?:BẠO KÍCH|BAO KICH|CRIT)\s*([−-]?\d[\d.,]*)$/i);
  const damage=critical||raw.match(/^(?:[−-]\s*\d[\d.,]*|(?:PHẢN|VIỆN KÍCH|BIẾN CỐ|⚗)\s*[−-]?\s*\d[\d.,]*)$/i);
  const isDamage=Boolean(damage),isCrit=Boolean(critical),now=performance.now();
  const inward=typeof TEAM_ENEMY!=='undefined'&&unit.team===TEAM_ENEMY?-1:1;
  // On a portrait phone the front and back columns stand only ~90px apart, so a front-row
  // number slides toward the middle of the field and its stack keeps off the one behind it.
  const lane=isDamage&&Number.isInteger(unit.slot)&&unit.slot<3&&battleFeedbackCompact()?inward*36:0;
  const body=battleFeedbackBody(unit),x=body.centerX+lane,y=body.topY-20;
  // Compact overlapping staircase: newest at the head, earlier hits above/outward.
  // Reflow on contact, including rows that have already risen, so slow hits do not
  // leave holes. Preserve each row's lifetime and value; never aggregate damage.
  const rows=floaters.filter(f=>f.unitId===unit.id&&f.isDamage===isDamage&&f.life>0);
  // Crits landing within 450ms of the previous crit on the same unit form a chain:
  // each one pops a little larger, and every row already up bounces as it lands.
  const lastCrit=isCrit?rows.filter(f=>f.isCrit).at(-1):null;
  const chain=lastCrit&&now-lastCrit.createdAt<=450?(lastCrit.chain||1)+1:1;
  if(isDamage)for(const row of rows)row.bumpAt=now;
  // The visible queue is capped, not the combat/event history.
  // A crit that lands while two or more other targets just took crits is part of a mass
  // crit (an AoE ult): each target keeps one older row so the whole formation stays legible.
  const crowd=isCrit&&new Set(floaters.filter(f=>f.isCrit&&f.unitId!==unit.id&&now-f.createdAt<=400).map(f=>f.unitId)).size>=2;
  if(isDamage)while(rows.length>(crowd?1:2)){
    const retired=rows.shift(),index=floaters.indexOf(retired);
    if(index>=0)floaters.splice(index,1);
  }
  const gap=isDamage?14:22;
  // A crit is drawn larger with its BẠO KÍCH label above it: the row above a crit clears
  // that label, and a crit sits a little higher above the row under it.
  // Chained crits are drawn larger, so they take a little more room each step.
  const step=f=>f.isCrit?5*(Math.min(4,f.chain||1)-1):0;
  const top=isDamage?battleFeedbackViewTop():-Infinity;
  let ceiling=y-gap,offset=0,below={isCrit,chain};
  for(let i=rows.length-1;i>=0;i--){
    const row=rows[i],rank=rows.length-i;
    if(isDamage){
      offset+=(below.isCrit?40:gap)+step(below)+(row.isCrit?10+step(row):0);below=row;
      row.y=y-offset;
      // A row pushed up to the top of the screen fades out there instead of being cut off.
      if(row.y<top+(row.isCrit?36:16))row.life=Math.min(row.life,.22);
      row.x=x-inward*rank*3;
      row.anchorX=body.centerX;row.anchorY=body.topY;
    }else row.y=Math.min(row.y,ceiling);
    ceiling=row.y-gap;
  }
  const normalized=critical?'BẠO KÍCH '+critical[1]:isDamage?'−'+raw.match(/\d[\d.,]*$/)[0]:raw;
  floaters.push({unitId:unit.id,createdAt:now,x,y,text:normalized,color,large,isDamage,isCrit,chain,
    life:isDamage?1.05:1,drift:0,anchorX:body.centerX,anchorY:body.topY,followVictim:true});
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
function updateBattleHitFloater(floater,delta){
  const target=getUnit(floater.unitId);
  if(floater.followVictim&&target){
    const body=battleFeedbackBody(target);
    floater.x+=body.centerX-floater.anchorX;
    floater.y+=body.topY-floater.anchorY;
    floater.anchorX=body.centerX;floater.anchorY=body.topY;
  }
  floater.life-=delta*(floater.isDamage?.78:.82);
  floater.y-=delta*(floater.isDamage?27:42);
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
