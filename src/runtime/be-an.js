// Injected in the existing battle closure. Domain alone owns damage and statuses.
const beAnImages=new Map(),beAnMotions=new Map(),beAnActions=new Set(),beAnBursts=[],beAnIces=new Map();let beAnThaw=null;
// The shared battleCharacterScale already applies 310 / presentation.referenceBodyHeight.
// Do not multiply 160 / 480 again: that rendered the 3x source at one-third size.
const isBeAn=u=>u?.sourceId==='hero_splus_be_an';
// Tempo snapshots follow Cổ Nương's compact action cadence without altering domain hit count.
const beAnTempo=kind=>kind==='ultimate'?1.40:1.25;
const beAnPassiveShield=u=>u?.shield>0&&u.statuses?.some(s=>s.splus===true&&s.type==='shieldLayer'&&s.sourceId===u.id&&s.shieldRemaining>0);
function beAnBodyHeight(u){return typeof battleCharacterBody==='function'?battleCharacterBody(u).height:BE_AN_META.clips.idle.body*beAnScale(u);}
// ---- ULTIMATE "Hải Cẩu Ơi, Xử Đi!" (owner 18/12/2026 "làm lại ulti bé an": hướng 1, 2, 3, 5 of the proposal) ----
// Three different landings instead of one scene played three times, all with Bé An's own drawings:
//  hit 0  a pack of small seals drops on every enemy, OFF the beat (each lands on its own moment);
//  hit 1  one seal per enemy row belly-slides across the row (vfx-ultimate splash-slide frames), hitting each
//         enemy the moment it passes over them, front row first;
//  hit 2  Bé An hurls one GIANT seal into the middle of the enemy team: the shadow grows, it slams down and bounces
//         three times (BE_AN_GIANT_HOPS), a water ring rolls out at each landing, every footprint left by hits 0-1 bursts into a water spout (seal pup leaping out), and
//         whoever carries three footprints is sealed in a blue ice block (her water-shield, re-lit cold offline:
//         scripts/hero/build-be-an-ice.py).
// Every landing has weight: camera shake (stronger each wave), a short hit-stop on waves 2-3, a water ring under the
// impact, the camera leans in on the giant. No white flash anywhere. The whole cast plays in winter: the field
// freezes into an ice sea during the wind-up, with snow and edge frost (see Winter below).
// Damage and rules are the domain's: still 3 contacts per enemy (100% ATK each, final +40%/footprint, 40% armor
// pierce, freeze at 3 footprints). Only WHEN each enemy's contact resolves inside its wave follows the drawing.
const BE_AN_ULT_OFFBEAT=[-150,40,-70,170,-20,110],BE_AN_ULT_FALL=480,BE_AN_ULT_SLIDE=640,BE_AN_ULT_GIANT_FALL=330;
// The giant's tail (owner 19/12/2026: "cho con hải cẩu to cuối cùng nó nảy lên xuống 3 lần ... vfx nhịp nhanh quá ko
// đã con mắt"): after the slam it bounces three times, each hop lower, like a heavy ball losing height. Every landing
// pays off something so the ending breathes: the slam deals the damage, landing 1 bursts the footprints into water
// spouts, landing 2 seals the triple-marked enemies in ice, landing 3 is a little hop before it sits and fades.
// Source ms after hits[2]; h is the hop height in giant body heights. The timeline's vfxEnd/recovery grew to make room;
// the clock keeps the rate of the old window (release..BE_AN_ULT_RATE_END in the default ultimate phase), so the
// first two waves, the slam and the ult sound play exactly as before and the bounces simply add wall time.
// Owner 19/12/2026 again: "nó nảy nhanh quá cảm giác ko có sức nặng". Each hop now hangs about twice as long, the
// heights follow one gravity (h ~ T^2), every landing squashes deep, freezes the frame for a beat and holds the
// squash, then crouches again before the push-off, so the weight is felt on the ground, not only in the air.
const BE_AN_GIANT_HOPS=[{up:340,land:1340,h:.9},{up:1690,land:2500,h:.59},{up:2790,land:3410,h:.35}],BE_AN_GIANT_SIT=[3640,4150,4500];
const BE_AN_ULT_RATE_END=6650,BE_AN_ULT_BODY_END=6650; // old recovery: the clock rate's window; her own return arc ends there too, she idles while the giant bounces
function beAnGiantLandings(){return [0,...BE_AN_GIANT_HOPS.map(h=>h.land)];}
// Pose of the giant d source ms after the slam: drawing frame, lift (body heights), squash/stretch and fade.
// Frames: 87-95 belly hits the water, 105-107 pushes off, 114-117 round in the air, 118-119 tips forward, 120-132 sits.
function beAnGiantPose(d){
 const H=BE_AN_GIANT_HOPS,[s0,s1,s2]=BE_AN_GIANT_SIT;
 if(d<0)return null;
 // On the ground: hit (fast squash), hold it, ease up a little, then crouch again to push off. w = how hard it hit.
 const ground=(p,w,last)=>{
  const q=p<.22?Math.sin(p/.22*Math.PI/2):p<.55?1-.45*(p-.22)/.33:last?.55*(1-(p-.55)/.45):.55+.4*Math.sin((p-.55)/.45*Math.PI/2);
  return {frame:p<.5?89+p/.5*6:last?95+(p-.5)/.5*9:104+(p-.5)/.5*1,lift:0,sx:1+.2*q*w,sy:1-.24*q*w,alpha:1};
 };
 if(d<H[0].up)return ground(d/H[0].up,1,false);
 for(let k=0;k<H.length;k++){
  const hop=H[k],end=k+1<H.length?H[k+1].up:s0;
  if(d<hop.land){
   const p=(d-hop.up)/(hop.land-hop.up),st=p<.16?1+.16*(1-p/.16):p>.86?1+.12*(p-.86)/.14:1;
   const frame=p<.16?105+p/.16*2.9:p<.72?114+(p-.16)/.56*3.9:118+(p-.72)/.28*1.9;
   return {frame,lift:hop.h*4*p*(1-p),sx:1/Math.sqrt(st),sy:st,alpha:1};
  }
  if(d<end)return ground((d-hop.land)/(end-hop.land),.45+.55*hop.h/H[0].h,k===H.length-1);
 }
 return {frame:Math.min(132,120+(d-s0)/(s1-s0)*12),lift:0,sx:1,sy:1,alpha:d<s1?1:Math.max(0,1-(d-s1)/(s2-s1))};
}
// Each bounce landing shakes the camera once and holds the frame for a beat, both softer each time.
function beAnGiantFeel(plan,k){
 if(plan.hops?.has(k))return;(plan.hops??=new Set()).add(k);
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return;
 if(typeof cameraShake!=='undefined')cameraShake=Math.max(cameraShake,[0,9,6,3.5][k]);
 if(typeof battleHitStopUntil!=='undefined')battleHitStopUntil=Math.max(battleHitStopUntil,performance.now()+[0,110,95,80][k]);
}
function beAnUltimatePlan(actor,ids){
 const hits=BE_AN_META.timeline.ultimate.hits,dir=actor.team===TEAM_ENEMY?-1:1;
 const list=ids.map(getUnit).filter(Boolean),land=[new Map(),new Map(),new Map(),new Map(),new Map(),new Map()],lanes=[];
 list.forEach((u,i)=>land[0].set(u.id,hits[0]+BE_AN_ULT_OFFBEAT[i%BE_AN_ULT_OFFBEAT.length]));
 // Rows: enemies on one horizontal line (same y, give or take) share one sliding seal.
 for(const u of [...list].sort((a,b)=>a.y-b.y)){const l=lanes.find(l=>Math.abs(l.y-u.y)<60);if(l)l.ids.push(u.id);else lanes.push({y:u.y,ids:[u.id]});}
 lanes.forEach((l,k)=>{
  const us=l.ids.map(getUnit),xs=us.map(u=>u.x),s=beAnScale(us[0]);
  const near=dir>0?Math.min(...xs):Math.max(...xs),far=dir>0?Math.max(...xs):Math.min(...xs);
  l.scale=s;l.x0=near-dir*230*s;l.x1=far+dir*260*s;l.s0=hits[1]-240+k*70;l.s1=l.s0+BE_AN_ULT_SLIDE;
  for(const u of us)land[1].set(u.id,l.s0+(u.x-l.x0)/(l.x1-l.x0)*(l.s1-l.s0));
 });
 // hit 2 the giant's slam, hits 3-5 its three bounce landings: each contact pops its own number (owner 19/12 "Cách 1")
 for(const u of list)beAnGiantLandings().forEach((at,k)=>land[2+k].set(u.id,hits[2]+at));
 const n=Math.max(1,list.length),center={x:list.reduce((a,u)=>a+u.x,0)/n,y:list.reduce((a,u)=>a+u.y,0)/n};
 const order=[];land.forEach((m,hit)=>m.forEach((at,id)=>order.push({at,id,hit})));order.sort((a,b)=>a.at-b.at||a.hit-b.hit);
 const giant=list.length?Math.max(...list.map(beAnScale))*2.35:1;
 return {dir,land,lanes,center,order,giant,marks:new Map(),burst:new Map(),frozen:new Set()};
}
// Weight of one contact: shake grows wave by wave; waves 2 and 3 hold the frame for a beat (CRIT_FEEL_V1 clock).
function beAnUltimateFeel(step,first){
 if(typeof __hvIsSkipping==='function'&&__hvIsSkipping())return;
 if(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)return;
 if(typeof cameraShake!=='undefined')cameraShake=Math.max(cameraShake,[3.5,5,14][step.hit]);
 const hold=first?[0,80,130][step.hit]:0;
 if(hold&&typeof battleHitStopUntil!=='undefined')battleHitStopUntil=Math.max(battleHitStopUntil,performance.now()+hold);
}
function drawBeAnWaterShield(ctx,u,time,scale){
 if(!beAnPassiveShield(u))return false;
 const height=BE_AN_META.clips.idle.body*scale,centerY=u.y-height*.50,pulse=.5+.5*Math.sin(time*.006);
 ctx.save();ctx.globalCompositeOperation='screen';
 ctx.fillStyle='rgba(62,175,238,0.10)';ctx.strokeStyle='rgba(100,225,252,'+(.64+.19*pulse)+')';
 ctx.lineWidth=Math.max(1.5,2.6*scale);
 ctx.beginPath();ctx.ellipse(u.x,centerY,height*.46,height*.59,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle='rgba(213,249,255,0.60)';ctx.lineWidth=Math.max(1,1.2*scale);
 ctx.beginPath();ctx.ellipse(u.x,centerY,height*.42,height*.54,0,0,Math.PI*2);ctx.stroke();
 ctx.restore();
 // Keep the original Kiếm Thế water-shield clip intact and playing during shield lifetime.
 // Kiếm Thế shield is still the original 224px asset; compensate only its packing scale.
 beAnSprite(ctx,'shield',Math.floor(time/60)%25,u.x,u.y+5,scale*(BE_AN_META.clips.idle.body/160)*.90,false);
 return true;
}
// Pages go through the battle-wide decoded-byte cache. The former private 3-page LRU
// recreated Image objects every frame once >3 pages were in use (2 Bé An, VFX, prefetch),
// so no page ever finished loading and Bé An disappeared from the field.
function beAnImage(src){
 const cache=window.__HV_NATIVE_ATLAS_CACHE,clip=beAnPageClip(src);
 if(cache&&clip){const im=cache.ensure('be-an:'+src,clip);if(im)return im;}
 let im=beAnImages.get(src);if(!im){im=new Image();im.decoding='async';im.src=src;beAnImages.set(src,im);}
 return im;
}
function beAnPageClip(src){
 for(const c of Object.values(BE_AN_META.clips))for(const p of c.pages||[])if('assets/characters/be-an/'+p.file===src){
  const cols=p.cols||c.cols,rows=p.rows||Math.ceil((p.frames||c.pageFrames)/cols);
  return {src,cols,rows,cellW:c.cellW,cellH:c.cellH,atlasWidth:p.atlasWidth||cols*c.cellW,atlasHeight:p.atlasHeight||rows*c.cellH};
 }
 return null;
}
function beAnSprite(ctx,key,frame,x,y,scale=1,mirror=false,stretchY=1){
 const c=BE_AN_META.clips[key];if(!c||!Number.isFinite(frame))return false;
 frame=Math.max(0,Math.min(c.frames-1,Math.floor(frame)));
 const page=c.pages[Math.floor(frame/c.pageFrames)],local=frame%c.pageFrames;
 const next=c.pages[(Math.floor(frame/c.pageFrames)+1)%c.pages.length];beAnImage('assets/characters/be-an/'+next.file);
 const image=beAnImage('assets/characters/be-an/'+page.file);
 if(!image.complete||!image.naturalWidth)return false;
 ctx.save();ctx.translate(x,y);ctx.scale(mirror?-scale:scale,scale*stretchY);
 if(c.blend)ctx.globalCompositeOperation=c.blend;
 ctx.drawImage(image,local%page.cols*c.cellW,Math.floor(local/page.cols)*c.cellH,c.cellW,c.cellH,-c.pivot,-c.foot,c.cellW,c.cellH);ctx.restore();return true;
}
function beAnScale(u){return typeof battleCharacterScale==='function'&&typeof battleCharacterDepthScale==='function'?battleCharacterScale(u)*battleCharacterDepthScale(u):(310/BE_AN_META.clips.idle.body)*(innerWidth<600?.34:.74)*(.83+((u.baseY??u.homeAnchor?.y??u.y)-290)/1500);}
function beAnBodyFrame(m,elapsed){
 if(m.kind==='ultimate'){
  if(elapsed<3200)return elapsed*.024;
  // She no longer freezes on the empty hand: a seal per wave. The cut back to a held seal lands under the
  // previous wave's impact (shake), then wind-up (slow) -> throw (fast) -> arm follows through and settles.
  if(elapsed<3800)return 77+(elapsed-3200)/600*13;
  if(elapsed<4250)return beAnThrowFrame((elapsed-3800)/450,50); // second seal: the row slider
  if(elapsed<4560)return 80+(elapsed-4250)/310*8;
  if(elapsed<5000)return beAnThrowFrame((elapsed-4560)/440,44); // the giant: deeper wind-up
  if(elapsed<5700)return 80+(elapsed-5000)/700*10;
  return Math.max(0,76-(elapsed-5700)*.08); // authored return arc, then idle
 }
 return Math.min(95,elapsed*.024);
}
function beAnThrowFrame(p,from){
 p=Math.max(0,Math.min(1,p));
 const e=p<.5?.25*Math.pow(p/.5,2):.25+.75*(1-Math.pow(1-(p-.5)/.5,2));
 return from+(80-from)*e;
}
function warmBeAnBattle(){
 if(warmBeAnBattle.battle===state.battleId)return;warmBeAnBattle.battle=state.battleId;
 for(const cue of ['be-an-basic','be-an-basic-hit','be-an-ultimate','be-an-special'])void window.HonVietSfx?.prepare?.(cue,{timeoutMs:8000});
}
function drawBeAnHero(ctx,u,time){
 warmBeAnBattle();
 let m=beAnMotions.get(u.id),elapsed=m?(m.clock?vfxClockAge(m.clock,time-m.start):(time-m.start)*m.speed):time;
 if(m&&elapsed>=m.duration&&m.kind!=='fall-die'){m.abort?.abort();beAnMotions.delete(u.id);m=null;elapsed=time;}
 const kind=m?.kind||'idle',frame=m?beAnBodyFrame(m,elapsed):Math.floor(time*(BE_AN_META.clips.idle?.durationMs ? (BE_AN_META.clips.idle.frames / BE_AN_META.clips.idle.durationMs) : .024)) % (BE_AN_META.clips.idle?.frames || 30),scale=beAnScale(u);
 if(u.hp<=0&&kind!=='fall-die')return;
 const bodyScale=scale*(BE_AN_META.alphaScale?.[kind]??1);
 const painted=beAnSprite(ctx,kind,frame,u.x,u.y,bodyScale,u.team===TEAM_ENEMY);
 if(!painted&&u.hp>0){const backup=beAnImage('assets/characters/be-an/avatar.webp');if(backup.complete&&backup.naturalWidth){ctx.save();ctx.translate(u.x,u.y);const idle=BE_AN_META.clips.idle,idleScale=scale*(BE_AN_META.alphaScale?.idle??1);ctx.scale(u.team===TEAM_ENEMY?-idleScale:idleScale,idleScale);ctx.drawImage(backup,-idle.pivot,-idle.foot,idle.cellW,idle.cellH);ctx.restore();}}
 if(u.hp>0){
  drawBeAnWaterShield(ctx,u,time,scale);
  drawUnitHud(ctx,u,time,1);
 }
}
function beAnEvent(event){
 if(event.type==='sealCounter'){
  const actor=getUnit(event.sourceId),target=getUnit(event.targetId);
  if(actor&&target)beAnBursts.push({target,actor,start:performance.now(),speed:Math.max(1,Number(state.speed)||1),battleId:state.battleId});
 }
 const u=getUnit(event.targetId);if(!isBeAn(u))return;
 const speed=Math.max(1,Math.min(3,Number(state.speed)||1)),start=performance.now();
 if(event.type==='sealRescue'){
  const abort=new AbortController();beAnMotions.set(u.id,{kind:'special',start,speed,duration:4000,abort});
  if(state.sound&&!__hvIsSkipping())void window.HonVietSfx?.play('be-an-special',{group:'combat',signal:abort.signal,playbackRate:speed,maxDelayMs:600});
 }else if(event.type==='death')beAnMotions.set(u.id,{kind:'fall-die',start,speed,duration:4000});
 else if(event.type==='damage'&&u.hp>0&&!beAnMotions.has(u.id))beAnMotions.set(u.id,{kind:'hit',start,speed,duration:4000});
}
function drawBeAnVfx(ctx,time){
 for(let i=beAnBursts.length-1;i>=0;i--){const b=beAnBursts[i],age=(time-b.start)*b.speed;if(age>450||b.battleId!==state.battleId){beAnBursts.splice(i,1);continue;}beAnSprite(ctx,'vfx-basic',30+age*.06,b.target.x,b.target.y,beAnScale(b.actor),b.actor.team===TEAM_ENEMY);}

 for(const info of beAnActions){
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed;if(info.battleId!==state.battleId||age<info.release||age>info.vfxEnd)continue;
  const victims=info.targets.map(getUnit).filter(Boolean);if(!victims.length)continue;
  const u=info.actor,mirror=u.team===TEAM_ENEMY,scale=beAnScale(u);
  if(info.kind==='basic'){
   const target=victims[0],p=Math.max(0,Math.min(1,(age-info.release)/310));
   // World-space throw anchor: begins by the casting hand and finishes on target.
   // Do not add a second static offset at impact (the old +100*scale missed).
   const sourceRatio=BE_AN_META.clips.idle.body/160;
   const handX=u.x+(mirror?-1:1)*36*sourceRatio*scale,handY=u.y-75*sourceRatio*scale;
   const x=handX+(target.x-handX)*p;
   const y=handY+(target.y-handY)*p-32*sourceRatio*scale*4*p*(1-p);
   beAnSprite(ctx,'vfx-basic',(age-info.release)/1500*144,x,y,scale*1.25,mirror);
  }else if(info.plan)drawBeAnUltimate(ctx,info,info.plan,age,mirror,time);
 }
 for(const info of beAnActions){
  if(info.kind!=='ultimate'||!info.plan||!info.start||info.battleId!==state.battleId||(typeof __hvIsSkipping==='function'&&__hvIsSkipping()))continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed,lv=beAnWinterLevel(age);
  if(lv>0)drawBeAnWinterFront(ctx,info,age,time,lv);
 }
 if(beAnThaw){const tl=beAnThawLevel(time);if(tl>0)drawBeAnWinterFront(ctx,beAnThaw.info,beAnThaw.age,time,tl,true);}
 for(const [id,ice] of beAnIces){
  const t=ice.target;if(ice.battleId!==state.battleId||!t||t.hp<=0||!t.statuses?.some(s=>s.type==='timeFreeze'&&(s.sourceId==null||s.sourceId===ice.actor.id))){beAnIces.delete(id);continue;}
  if(ice.seen!==time)beAnIce(ctx,t,BE_AN_ICE_HOLD[Math.floor(Math.max(0,time-ice.at)*ice.speed/90)%6],.48);
 }
}
// vfx-ultimate drawings: 0-87 the seal tumbling down (growing), 88-95 belly hits the water, 96-105 belly slide in
// a spray of water, 106-117 bounce up, 118-137 sits. vfx-basic 54-80: a water spout with a seal pup leaping out.
// shield 15-24: the water ring left on the ground. ice 0-16: the ice block forming (frames 8-11 hold it).
function beAnRing(ctx,x,y,scale,d,dur){
 if(d<0||d>dur)return;const p=d/dur;
 ctx.save();ctx.globalAlpha*=1-p*p;beAnSprite(ctx,'shield',15+9*p,x,y,scale*(1+.7*p),false,.8);ctx.restore();
}
// The ice block stays on a frozen enemy for as long as Bé An's freeze holds it, translucent so the enemy shows through.
const BE_AN_ICE_HOLD=[8,9,10,11,10,9];
function beAnIce(ctx,t,frame,alpha=.62){ctx.save();ctx.globalAlpha*=alpha;beAnSprite(ctx,'ice',frame,t.x,t.y+6,beAnScale(t)*(BE_AN_META.clips.idle.body/160)*1.05,false,1.35);ctx.restore();}
function beAnFade(d,hold,out){return d<hold?1:Math.max(0,1-(d-hold)/out);}
function drawBeAnUltimate(ctx,info,plan,age,mirror,time){
 const hit2=BE_AN_META.timeline.ultimate.hits[2],ringScale=u=>beAnScale(u)*(BE_AN_META.clips.idle.body/160);
 // Wave 1: the off-beat pack. A small seal per enemy, each on its own landing moment.
 plan.land[0].forEach((at,id)=>{
  const t=getUnit(id);if(!t)return;const s=beAnScale(t)*.82,start=at-BE_AN_ULT_FALL,x=t.x-plan.dir*55*s;
  if(age<start||age>at+520||(t.hp<=0&&age<at))return;
  if(age<at){const p=(age-start)/BE_AN_ULT_FALL;beAnSprite(ctx,'vfx-ultimate',30+57*p,x,t.y-2*beAnBodyHeight(t)*(1-p*p*p),s,mirror);return;}
  const d=age-at;beAnRing(ctx,t.x,t.y+4,ringScale(t)*.75,d,420);
  ctx.save();ctx.globalAlpha*=beAnFade(d,300,220);beAnSprite(ctx,'vfx-ultimate',Math.min(117,87+d/180*18),x,t.y,s,mirror);ctx.restore();
 });
 // Wave 2: one seal per row belly-slides through it; each enemy is hit as the seal passes.
 for(const l of plan.lanes){
  if(age<l.s0-90||age>l.s1+240)continue;
  const p=(age-l.s0)/(l.s1-l.s0),s=l.scale,x=l.x0+(l.x1-l.x0)*Math.min(1.15,Math.max(0,p));
  const frame=age<l.s0?88+(age-l.s0+90)/90*8:96+Math.floor((age-l.s0)/40)%8;
  const y=age<l.s0?l.y-36*s*(l.s0-age)/90:l.y;
  ctx.save();ctx.globalAlpha*=Math.min(1,(age-l.s0+90)/60)*(p>1?Math.max(0,1-(age-l.s1)/240):1);
  beAnSprite(ctx,'vfx-ultimate',frame,x-plan.dir*55*s,y,s,mirror);ctx.restore();
 }
 plan.land[1].forEach((at,id)=>{const t=getUnit(id);if(t)beAnRing(ctx,t.x,t.y+4,ringScale(t)*.85,age-at,420);});
 // Wave 3: the giant into the middle of the team; it slams, then bounces three times (BE_AN_GIANT_HOPS).
 const c=plan.center,G=plan.giant,gx=c.x-plan.dir*55*G,start=hit2-BE_AN_ULT_GIANT_FALL;
 if(age>=start&&age<hit2){const p=(age-start)/BE_AN_ULT_GIANT_FALL;beAnSprite(ctx,'vfx-ultimate',40+47*p,gx,c.y-900*(1-p*p*p),G,mirror);}
 else if(age>=hit2){
  const d=age-hit2,L=beAnGiantLandings(),body=BE_AN_META.clips['vfx-ultimate'].body||120;
  L.forEach((at,k)=>{const w=[1,.82,.64,.46][k];beAnRing(ctx,c.x,c.y+8,G*1.05*w,d-at,700*w);if(k<2)beAnRing(ctx,c.x,c.y+8,G*.8*w,d-at-140,620*w);if(k&&d>=at)beAnGiantFeel(plan,k);});
  // the highest hop stays on screen: all hops scale down together when the team stands near the top of the view
  const tr=ctx.getTransform?.(),top=tr&&tr.d>0?-tr.f/tr.d:-Infinity;
  const pose=beAnGiantPose(d),fit=Math.max(0,Math.min(1,(c.y-body*G*1.05-34/(tr?.d||1)-top)/(BE_AN_GIANT_HOPS[0].h*body*G)));
  if(pose&&pose.alpha>0){
   ctx.save();ctx.globalAlpha*=pose.alpha;ctx.translate(gx,c.y);ctx.scale(pose.sx,1);ctx.translate(-gx,-c.y);
   beAnSprite(ctx,'vfx-ultimate',pose.frame,gx,c.y-pose.lift*body*G*fit,G,mirror,pose.sy);ctx.restore();
  }
  // landing 1: every footprint left by waves 1-2 bursts into a water spout (nearest first)
  const spout=d-L[1];
  plan.burst.forEach((marks,id)=>{
   const t=getUnit(id);if(!t)return;const q=spout-Math.min(140,Math.hypot(t.x-c.x,t.y-c.y)/4);if(q<0||q>560)return;
   ctx.save();ctx.globalAlpha*=beAnFade(q,380,180);beAnSprite(ctx,'vfx-basic',54+q/560*26,t.x,t.y,beAnScale(t)*(.75+.15*marks),mirror);ctx.restore();
  });
  // landing 2: the triple-marked enemies are sealed in ice (the lingering block waits for this moment)
  for(const id of plan.frozen){
   const t=getUnit(id),ice=beAnIces.get(id);if(ice)ice.seen=time;if(!t||t.hp<=0)continue;const q=d-L[2]-40;if(q<0)continue;
   const frame=q<300?q/300*9:BE_AN_ICE_HOLD[Math.floor((q-300)/90)%6];
   beAnIce(ctx,t,frame);
  }
 }
}
// Under the units (called before the roster is painted): the arena dims a little for the ultimate, the falling
// seals cast growing shadows (you see where they will land), the camera leans in on the giant's landing.
// After the cast: the thaw, on wall time (see Winter)
function beAnThawLevel(time){
 const w=beAnThaw;if(!w)return 0;if(w.battleId!==state.battleId||(typeof __hvIsSkipping==='function'&&__hvIsSkipping())){beAnThaw=null;return 0;}
 const lv=1-beAnSm(Math.max(0,time-w.at)/BE_AN_WINTER.thaw);if(!(lv>0))beAnThaw=null;return lv;
}
function drawBeAnUnder(ctx,time){
 const tl=beAnThawLevel(time);if(tl>0)drawBeAnWinterUnder(ctx,beAnThaw.info,beAnThaw.age,time,tl,true);
 for(const info of beAnActions){
  if(info.kind!=='ultimate'||!info.plan||!info.start||info.battleId!==state.battleId)continue;
  const age=info.clock?vfxClockAge(info.clock,time-info.start):(time-info.start)*info.speed,plan=info.plan;
  const lv=beAnWinterLevel(age);
  if(lv>0&&!(typeof __hvIsSkipping==='function'&&__hvIsSkipping())){info.winter=true;drawBeAnWinterUnder(ctx,info,age,time,lv);}
  const shadow=(x,y,r,a)=>{if(!(a>0)||!(r>0))return;ctx.save();ctx.translate(x,y);ctx.scale(1,.32);const g=ctx.createRadialGradient(0,0,0,0,0,r);
   g.addColorStop(0,'rgba(2,10,24,'+(.55*a)+')');g.addColorStop(.7,'rgba(2,10,24,'+(.25*a)+')');g.addColorStop(1,'rgba(2,10,24,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.restore();};
  plan.land[0].forEach((at,id)=>{const t=getUnit(id);if(!t||t.hp<=0)return;const p=1-(at-age)/BE_AN_ULT_FALL;if(p>0&&age<at+120)shadow(t.x,t.y+2,beAnBodyHeight(t)*.28*Math.min(1,p),Math.min(1,p)*(age<at?1:1-(age-at)/120));});
  const hit2=BE_AN_META.timeline.ultimate.hits[2],c=plan.center,lead=hit2-age;
  if(lead<480&&lead>=0)shadow(c.x,c.y+6,plan.giant*90*Math.min(1,1-lead/480),Math.min(1,1-lead/480));
  else if(lead<0){const pose=beAnGiantPose(-lead);if(pose){const up=pose.lift/BE_AN_GIANT_HOPS[0].h;shadow(c.x,c.y+6,plan.giant*90*(1-.4*up),(1-.55*up)*pose.alpha);}}
  if(typeof cameraZoom!=='undefined'&&!(typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION)){
   const z=Math.max(0,Math.min(1,(age-hit2+420)/420,(hit2+BE_AN_GIANT_SIT[1]-age)/400));
   if(z>0){cameraFocus={x:c.x,y:c.y-60};cameraZoom=Math.max(cameraZoom,.05*z);}
  }
 }
}
// ---- Winter (owner 18/12/2026: "nâng cấp làm nền băng đi và hiệu ứng màn hình chuyển mùa đông có tuyết mới hợp")
// During the wind-up the field turns to winter: frost spreads out from Bé An's feet and freezes the floor into an ice
// sea (its moving edge lit), the light goes cold, a snow-storm haze closes in around the frame, frost ferns grow in
// from the screen edges and snow falls in two depths, behind and in front of the heroes. Each landing gusts the snow
// on. Winter holds to the end of the cast, then thaws over BE_AN_WINTER.thaw ms of wall time (the frost recedes
// through its stages, the ice fades, the snow thins), so the season changes back instead of cutting. Every pixel is baked offline (scripts/hero/build-be-an-winter.py), the
// runtime only moves, fades and crosses the cells. No ctx.filter, no shadowBlur, no per-pixel work.
const BE_AN_WINTER={from:250,full:2600,front:[450,2300],thaw:1300,grade:[.62,.74,.9]};
function beAnSm(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function beAnRand(i,s){const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v);}
function beAnWinterLevel(age){const w=BE_AN_WINTER;return age>=w.from?beAnSm((age-w.from)/(w.full-w.from)):0;}
// the freeze line: an ellipse broken by crystal lobes, which shift as it grows
function beAnFrontPath(ctx,cx,cy,R,sub){
 if(!sub)ctx.beginPath();const ph=R*.004;
 for(let i=0;i<=56;i++){const a=i/56*Math.PI*2,r=R*(1+.09*Math.sin(a*5+1.3+ph)+.05*Math.sin(a*11-ph*1.7)+.025*Math.sin(a*23+2));
  const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.5;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
 ctx.closePath();
}
// one cell of a winter clip into a rect (alpha and blend set here; callers save/restore)
function beAnCell(ctx,key,i,x,y,w,h,alpha,blend){
 if(!(alpha>.003))return false;const c=BE_AN_META.clips[key];if(!c)return false;
 const p=c.pages[0],im=beAnImage('assets/characters/be-an/'+p.file);if(!im.complete||!im.naturalWidth)return false;
 ctx.globalAlpha=Math.min(1,alpha);ctx.globalCompositeOperation=blend||c.blend||'source-over';
 ctx.drawImage(im,(i%p.cols)*c.cellW,Math.floor(i/p.cols)*c.cellH,c.cellW,c.cellH,x,y,w,h);return true;
}
function drawBeAnWinterUnder(ctx,info,age,time,lv,thawing=false){
 const W=WORLD.width,H=WORLD.height,M=30,t=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION?0:time,u=info.actor,B=BE_AN_WINTER;
 ctx.save();
 // cold grade: one multiply pass, the floor keeps its own texture under the ice
 ctx.globalCompositeOperation='multiply';ctx.globalAlpha=lv;ctx.fillStyle='rgb('+B.grade.map(v=>Math.round(v*255)).join(',')+')';
 ctx.fillRect(-200,-200,W+400,H+400);
 // the freeze spreads from her feet across the field; its edge is a bright frost line
 const fp=thawing?1:beAnSm((age-B.front[0])/(B.front[1]-B.front[0])),R=60+fp*2100,cx=u.x,cy=u.y+10,thaw=thawing?lv:1;
 if(fp>0){
  ctx.save();beAnFrontPath(ctx,cx,cy,R);ctx.clip();
  beAnCell(ctx,'bd-ground',0,-M,-M,W+2*M,H+2*M,.8*thaw,'source-over');beAnCell(ctx,'bd-ground',1,-M,-M,W+2*M,H+2*M,.7*thaw,'lighter');ctx.restore();
  if(fp<1){ // the moving frost line: a band of sheen just inside the front, glints riding on it
   ctx.save();beAnFrontPath(ctx,cx,cy,R);beAnFrontPath(ctx,cx,cy,Math.max(1,R-110),true);ctx.clip('evenodd');
   beAnCell(ctx,'bd-ground',1,-M,-M,W+2*M,H+2*M,1,'lighter');beAnCell(ctx,'bd-ground',1,-M,-M,W+2*M,H+2*M,.9*(1-fp),'lighter');ctx.restore();
   for(let i=0;i<18;i++){const a=i/18*Math.PI*2+beAnRand(i,3),r=R*(1+.09*Math.sin(a*5+1.3+R*.004))-30,s=26+beAnRand(i,4)*30;
    ctx.save();ctx.translate(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.5);beAnCell(ctx,'bd-sprites',5,-s/2,-s/2,s,s,(1-fp)*(.6+.4*Math.sin(t*.02+i*2)),'lighter');ctx.restore();}
  }
 }
 beAnCell(ctx,'bd-light',0,-M,-M,W+2*M,H+2*M,lv*(.85+.15*Math.sin(t*.0017)),'lighter');
 beAnSnow(ctx,t,lv,age,info,false);
 // the storm haze slides in from outside the frame as the cold sets in, two cells drifting against each other
 const m=90,e=(1-lv)*280,d0=Math.sin(t*.00021)*m*.8,d1=Math.cos(t*.00017+1)*m*.8;
 beAnCell(ctx,'bd-cloud',1,-m-e+d1,-m*.6-e,W+2*m+2*e,H+1.2*m+2*e,.5*lv,'source-over');
 beAnCell(ctx,'bd-cloud',0,-m-e+d0,-m*.6-e-Math.sin(t*.0003)*10,W+2*m+2*e,H+1.2*m+2*e,.9*lv,'source-over');
 ctx.restore();
}
// Snow in two depths. Behind the heroes: 72 small crystals and soft flakes, slow. In front: 22 large out-of-focus
// flakes and crystals, faster, so the heroes stand inside the snowfall. The wind leans the way she throws; the second
// and third landings gust it on.
function beAnSnow(ctx,t,lv,age,info,front){
 const W=WORLD.width,H=WORLD.height,n=front?22:72,dir=info.plan?.dir||1,hits=BE_AN_META.timeline.ultimate.hits;
 let gust=0;for(let h=1;h<3;h++){const d=age-hits[h];if(d>0)gust+=(1-Math.exp(-d/260))*(h===2?1.6:1);}
 for(let i=0;i<n;i++){
  const R=k=>beAnRand(i+(front?500:0),k),z=front?1.6+R(1)*1.4:.45+R(1)*.6,vy=(front?.16:.055)+R(2)*.05*z,life=(H+200)/vy;
  const p=((t+R(3)*life)%life)/life,y=-100+p*(H+200),span=W+300;
  const x=(((R(4)*span+t*.018*z*dir+Math.sin(t*.0013*(.5+R(5))+i)*30*z+gust*dir*70*z)%span)+span)%span-150;
  const cell=front?(R(6)<.7?3+(i&1):i%3):(R(6)<.6?i%3:R(6)<.92?3:5),s=(front?36:20)*z;
  const a=lv*(front?.6:.85)*Math.min(1,p*8)*(.75+.25*Math.sin(t*.003+i));
  ctx.save();ctx.translate(x,y);ctx.rotate(t*.0024*(R(7)-.5)+R(8)*6);beAnCell(ctx,'bd-sprites',cell,-s/2,-s/2,s,s,a,'source-over');ctx.restore();
 }
}
// In front of everything: the near snow (world space), then the frost ferns on the screen edges (screen space). The
// frost grows through four baked stages as the freeze spreads and fades out with the thaw.
function drawBeAnWinterFront(ctx,info,age,time,lv,thawing=false){
 const t=typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION?0:time,B=BE_AN_WINTER;
 ctx.save();beAnSnow(ctx,t,lv,age,info,true);ctx.restore();
 const g=thawing?3*lv:3*beAnSm((age-B.from-150)/(B.full-B.from)),k=Math.min(2,Math.floor(g)),f=g-k,base=.85*Math.min(1,g*2);
 const cv=ctx.canvas;if(!cv||!(base>.003))return;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);
 beAnCell(ctx,'bd-frost',k,0,0,cv.width,cv.height,base*(1-f),'source-over');beAnCell(ctx,'bd-frost',k+1,0,0,cv.width,cv.height,base*f,'source-over');
 ctx.restore();
}
function cancelBeAn(){for(const i of beAnActions)i.abort.abort();beAnActions.clear();for(const m of beAnMotions.values())m.abort?.abort();beAnMotions.clear();beAnBursts.length=0;beAnThaw=null;}
async function performBeAnAction(actor,action,target,e,battleId){
 const kind=action==='ultimate'?'ultimate':'basic',speed=Math.max(1,Math.min(3,Number(state.speed)||1))*beAnTempo(kind);
 const info={actor,kind,battleId,speed,start:0,release:BE_AN_META.timeline[kind].release,vfxEnd:BE_AN_META.timeline[kind].vfxEnd,targets:[],abort:new AbortController()};
 const current=()=>state.battleId===battleId&&!info.abort.signal.aborted;
 const wait=async at=>{while(current()){if(__hvIsSkipping())return true;const left=vfxClockWall(info.clock,at)-(performance.now()-info.start);if(left<=0)return true;if(!await sleepVisualMilliseconds(Math.min(40,left),battleId))return false;}return false;};
 const cue='be-an-'+kind,trace=window.__HV_BATTLE_PHASE1_TRACE,presentationId=battleId+':be-an:'+state.actionCount+':'+actor.id;

 state.locked=true;state.selectedAction=action;clearTargets();updateActorHud(actor);
 const before=Number(intelUnit(actor)?.damage)||0;let cast,completed=false;
 try{
  const clips=[BE_AN_META.clips[kind],BE_AN_META.clips['vfx-'+kind],...(kind==='ultimate'?['bd-ground','bd-light','bd-cloud','bd-sprites','bd-frost'].map(k=>BE_AN_META.clips[k]).filter(Boolean):[])];
  await Promise.all(clips.flatMap(c=>c.pages.slice(0,2).map(p=>beAnImage('assets/characters/be-an/'+p.file).decode().catch(()=>{}))));
  // The ultimate's later drawings (seals tumbling, slide, spouts, rings, ice) decode during the 2 s wind-up.
  if(kind==='ultimate'){const C=BE_AN_META.clips;for(const p of [...C.ultimate.pages.slice(2),...C['vfx-ultimate'].pages.slice(2,5),...C['vfx-basic'].pages.slice(2,4),...C.shield.pages,...(C.ice?.pages||[])])void beAnImage('assets/characters/be-an/'+p.file).decode?.().catch(()=>{});}
  if(state.sound)await window.HonVietSfx?.prepare(cue,{signal:info.abort.signal});
  if(!current())return;
  cast=e.act(actor.id,kind,target?.id,{deferBeAn:true});if(!cast.ok)return;
  const timeline=BE_AN_META.timeline[kind],duration=Math.max(timeline.recovery,timeline.vfxEnd,...timeline.hits);
  info.clock=makeVfxClock('be-an',kind,info.release,kind==='ultimate'?Math.min(duration,BE_AN_ULT_RATE_END):duration,speed);
  if(kind==='ultimate'&&duration>BE_AN_ULT_RATE_END){info.clock.end=duration;info.clock.original=duration-info.release;info.clock.duration=info.clock.original/info.clock.rate;}
  info.targets=cast.targetIds;if(kind==='ultimate')info.plan=beAnUltimatePlan(actor,info.targets);trace?.begin({actionId:presentationId,roundId:state.round,actorId:actor.id,targetIds:info.targets,skillId:kind,position:{x:actor.x,y:actor.y}});info.start=performance.now();beAnActions.add(info);
  beAnMotions.set(actor.id,{kind,start:info.start,speed,duration:kind==='ultimate'?Math.min(duration,BE_AN_ULT_BODY_END):duration,clock:info.clock});
  setUnitState(actor,kind==='basic'?'attack':'ultimate',duration/speed);
  const title=globalThis.SPLUS42.catalog.find(h=>h.id===actor.sourceId)?.actions[kind]?.name;
  setStatus(actor.name+' · '+title);dom.phaseLabel.textContent=title;
  // Audio uses the source-derived M4A and the captured animation tempo.
  // Begin slightly before visual release so the authored transient lands on the first contact.
  if(!await wait(Math.max(0,info.release-(kind==='basic'?180:320))))return;
  if(state.sound&&!__hvIsSkipping())void window.HonVietSfx?.play(cue,{group:'combat',signal:info.abort.signal,playbackRate:info.clock.rate,maxDelayMs:180});
  if(!await wait(info.release))return;
  trace?.marker('release',{actionId:presentationId});
  const hits=BE_AN_META.timeline[kind].hits;
  if(info.plan){
   const seen=new Array(6).fill(false);
   for(const step of info.plan.order){
    if(!await wait(step.at))return;
    const first=!seen[step.hit];if(first){seen[step.hit]=true;trace?.marker('impact',{actionId:presentationId,hit:step.hit});}
    const plan=info.plan,r=e.resolveBeAnImpact(actor.id,cast.castId,step.id,step.hit),landed=!!r?.events?.some(ev=>ev.type==='damage'&&ev.amount>0);
    if(step.hit<2&&landed)plan.marks.set(step.id,(plan.marks.get(step.id)||0)+1);
    if(step.hit===2&&landed)plan.burst.set(step.id,plan.marks.get(step.id)||0);
    // the freeze lands with bounce 2 (hit 4), the moment the ice block forms
    if(step.hit===4&&landed){
     const t=e.unit?.(step.id)||getUnit(step.id);if(t?.statuses?.some(s=>s.type==='timeFreeze'&&(s.sourceId==null||s.sourceId===actor.id))){plan.frozen.add(step.id);beAnIces.set(step.id,{target:getUnit(step.id)||t,actor,battleId:state.battleId,at:performance.now(),speed:Math.max(1,Number(state.speed)||1),seen:0});}
    }
    // bounces (hits 3-5) take their shake and hit-stop from beAnGiantFeel, once per landing
    if(step.hit<=2)beAnUltimateFeel(step,first);
    updateTeamCounters();splusStateView();
   }
  }else for(let hit=0;hit<hits.length;hit++){
   if(!await wait(hits[hit]))return;
   trace?.marker('impact',{actionId:presentationId,hit});
   for(const id of info.targets)e.resolveBeAnImpact(actor.id,cast.castId,id,hit);
   // Owner 2026-10-23: the thrown seal touches the enemy twice, so the second contact needs its own impact sound
   // (the main cue only covers the throw / first contact).
   if(kind==='basic'&&hit>0&&state.sound&&!__hvIsSkipping())void window.HonVietSfx?.play('be-an-basic-hit',{group:'combat',signal:info.abort.signal,playbackRate:info.clock.rate,maxDelayMs:180});
   updateTeamCounters();splusStateView();
  }
  e.finishBeAnCast(actor.id,cast.castId);state.actionCount++;state.actionBreakdown[kind]=(state.actionBreakdown[kind]||0)+1;
  const record=intelUnit(actor);if(record){record.actions++;if(kind==='ultimate')record.ultimates++;}
  addLog(actor.name+' · '+title);
  if(!await wait(duration))return;
  if(typeof showActionTotal==='function')showActionTotal(Math.max(0,(Number(intelUnit(actor)?.damage)||0)-before));
  setUnitState(actor, 'idle', 800);state.currentId=null;state.locked=false;
  if(battleHasWinner()){if(!await waitForDefeatExit(battleId))return;if(checkBattleEnd()){splusStateView();return;}}
  trace?.marker('recovery',{actionId:presentationId,position:{x:actor.x,y:actor.y}});trace?.complete({actionId:presentationId,position:{x:actor.x,y:actor.y}});
  completed=true;void advanceTurn();
 }finally{info.abort.abort();beAnActions.delete(info);if(info.winter&&state.battleId===battleId)beAnThaw={info,at:performance.now(),age:BE_AN_META.timeline.ultimate.vfxEnd,battleId};if(beAnMotions.get(actor.id)?.start===info.start)beAnMotions.delete(actor.id);if(!completed&&state.battleId===battleId){state.currentId=null;state.locked=false;if(!battleHasWinner())void advanceTurn();}}
}

async function waitBeAnReactions(battleId){
 while(state.battleId===battleId&&!__hvIsSkipping()){
  const pending=[...beAnMotions.values()].filter(m=>m.kind==='special'&&(performance.now()-m.start)*m.speed<m.duration);
  if(!pending.length)return true;if(!await sleepVisualMilliseconds(40,battleId))return false;
 }return state.battleId===battleId;
}
