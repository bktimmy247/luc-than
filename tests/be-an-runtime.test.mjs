import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import{readFileSync}from'node:fs';
import{createSplusCombat}from'../src/domain/combat/splus-mechanics.mjs';import{getSplusHero}from'../src/domain/hero/splus-catalog.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),meta=JSON.parse(read('assets/characters/be-an/runtime-meta.json'));
function harness(speed,action,cancelAt=Infinity){
 let now=0,advanced=0;const played=[],totals=[],records={a:{damage:0}},actor={id:'a',sourceId:'hero_splus_be_an',team:'player',slot:3,hp:10000,maxHp:10000,atk:100,energy:action==='ultimate'?60:0,accuracy:100,crit:0,x:100,y:400},foes=Array.from({length:6},(_,i)=>({id:'e'+i,team:'enemy',slot:i,hp:20000,maxHp:20000,atk:10,x:700,y:350+i*25}));
 const state={battleId:1,speed,sound:true,actionCount:0,actionBreakdown:{},currentId:'a'};
 const e=createSplusCombat({units:[actor,...foes],mutate:true,rng:site=>site==='splus.be-an-freeze'?0:.5,onEvent:event=>{if(event.type==='damage'&&event.sourceId==='a')records.a.damage+=event.amount;}});
 const c={BE_AN_META:meta,state,TEAM_ENEMY:'enemy',innerWidth:1000,performance:{now:()=>now},AbortController,Image:class{complete=true;naturalWidth=2112;decode(){return Promise.resolve();}},window:{HonVietSfx:{prepare:async()=>true,play:(k,o)=>{played.push([k,o.playbackRate]);}}},__hvIsSkipping:()=>false,sleepVisualMilliseconds:async ms=>{now+=ms;if(now>=cancelAt)state.battleId=2;return state.battleId===1;},getUnit:id=>e.unit(id),intelUnit:u=>records[u?.id],clearTargets(){},updateActorHud(){},setUnitState(){},setStatus(){},dom:{phaseLabel:{}},updateTeamCounters(){},splusStateView(){},addLog(){},showActionTotal:n=>totals.push(n),battleHasWinner:()=>false,advanceTurn:()=>advanced++,SPLUS42:{catalog:[getSplusHero('be_an')]}};
 c.VFX_TIMING=JSON.parse(read('src/runtime/vfx-timing.json'));vm.createContext(c);vm.runInContext(read('src/runtime/vfx-clock.js'),c);vm.runInContext(read('src/runtime/be-an.js'),c);vm.runInContext('globalThis.beAnPassiveShield=beAnPassiveShield',c);
 return {c,e,actor,played,totals,state,run:()=>c.performBeAnAction(actor,action,e.unit('e0'),e,1),advanced:()=>advanced,now:()=>now};
}
for(const speed of [1,2,3])for(const action of ['basic','ultimate'])test(`${action} at x${speed}: exact hits, cue count, total and next turn`,async()=>{
 const h=harness(speed,action);await h.run();assert.equal(h.e.events.filter(x=>x.type==='damage').length,action==='basic'?2:36);assert.equal(h.played.length,action==='basic'?2:1);const timeline=meta.timeline[action],end=Math.max(timeline.recovery,timeline.vfxEnd,...timeline.hits),rate=((action==='basic'?end:6650)-timeline.release)/(action==='basic'?700:1800);assert.equal(h.played[0][1],rate);if(action==='basic'){assert.equal(h.played[1][0],'be-an-basic-hit');assert.equal(h.played[1][1],rate);}assert.equal(h.advanced(),1);assert.equal(h.state.locked,false);assert.equal(h.totals[0],h.e.events.filter(x=>x.type==='damage').reduce((s,x)=>s+x.amount,0));const release=meta.timeline[action].release,tempo=action==='basic'?1.25:1.4,phase=action==='basic'?700:(end-release)/rate;assert.ok(Math.abs(h.now()-(release/(tempo*speed)+phase))<1);
});
test('scene change after the first seal contact cancels remaining contacts and does not advance the new battle',async()=>{const hits=meta.timeline.ultimate.hits;const tempo=1.4;const release=meta.timeline.ultimate.release,end=Math.max(meta.timeline.ultimate.recovery,meta.timeline.ultimate.vfxEnd,...hits);const cancelAt=release/tempo+((hits[0]+hits[1])/2-release)*1800/(6650-release);const h=harness(1,'ultimate',cancelAt);await h.run();assert.equal(h.e.events.filter(x=>x.type==='damage').length,6);assert.equal(h.advanced(),0);assert.equal(h.totals.length,0);});
for(const team of ['player','enemy'])test('body and VFX mirror exactly once: '+team,()=>{
 const h=harness(1,'basic'),scales=[],draws=[];const ctx={save(){},restore(){},translate(){},scale:(x,y)=>scales.push([x,y]),drawImage:(...a)=>draws.push(a)};
 h.c.beAnSprite(ctx,'basic',49,100,400,1,team==='enemy');assert.equal(scales.length,1);assert.ok(Math.abs(scales[0][0]-(team==='enemy'?-1:1))<1e-9);assert.equal(draws.length,1);assert.ok(draws[0][1]>=0&&draws[0][2]>=0);
});

const ultInfo=(h,ids)=>{const info={actor:h.actor,kind:'ultimate',battleId:1,speed:1,start:0,release:meta.timeline.ultimate.release,vfxEnd:meta.timeline.ultimate.vfxEnd,targets:ids};info.plan=h.c.beAnUltimatePlan(h.actor,ids);h.c.info=info;vm.runInContext('beAnActions.add(info)',h.c);return info;};
const spy=h=>{const calls=[];h.c.beAnSprite=(ctx,key,frame,x,y,scale,mirror,stretchY)=>{calls.push({key,frame,x,y,scale,mirror,stretchY});return true;};return calls;};
const ctx0={save(){},restore(){},translate(){},scale(){},drawImage(){},globalAlpha:1};
const six=Array.from({length:6},(_,i)=>'e'+i);
test('ultimate wave 1: a small seal per living target, each landing off the beat around the first hit',()=>{
 const h=harness(1,'ultimate'),calls=spy(h),info=ultInfo(h,six),hit=meta.timeline.ultimate.hits[0];
 const at=[...info.plan.land[0].values()];
 assert.equal(new Set(at).size,6);assert.ok(at.every(t=>Math.abs(t-hit)<=200));
 h.c.drawBeAnVfx(ctx0,hit);
 const seals=calls.filter(c=>c.key==='vfx-ultimate');
 assert.equal(seals.length,6);assert.equal(new Set(seals.map(c=>c.y)).size,6);
 // smaller than the old one-giant-per-enemy seal
 assert.ok(seals.every(c=>c.scale>0&&c.scale<h.c.beAnScale(h.e.unit('e0'))));
});
test('ultimate wave 1 seal falls from two body heights and lands on its own contact moment with acceleration',()=>{
 const h=harness(1,'ultimate'),calls=spy(h),info=ultInfo(h,['e0']),at=info.plan.land[0].get('e0'),target=h.e.unit('e0');
 const fall=480,at0=at-fall;
 h.c.drawBeAnVfx(ctx0,at0);assert.ok(Math.abs(calls[0].y-(target.y-2*meta.clips.idle.body*h.c.beAnScale(target)))<1e-6);
 calls.length=0;h.c.drawBeAnVfx(ctx0,at0+fall/2);const mid=calls[0].y;
 calls.length=0;h.c.drawBeAnVfx(ctx0,at);assert.ok(Math.abs(calls.find(c=>c.key==='vfx-ultimate').y-target.y)<1e-6);
 // cubic: half the time covers only 1/8 of the drop
 assert.ok(Math.abs((mid-(target.y-2*meta.clips.idle.body*h.c.beAnScale(target)))/(2*meta.clips.idle.body*h.c.beAnScale(target))-.125)<1e-6);
});
test('ultimate wave 2: one sliding seal per row, front row hit before back row, all between waves 1 and 3',()=>{
 const h=harness(1,'ultimate');const grid=[[1065,340],[1065,520],[1065,700],[1235,340],[1235,520],[1235,700]];
 six.forEach((id,i)=>{const u=h.e.unit(id);u.x=grid[i][0];u.y=grid[i][1];});
 const info=ultInfo(h,six),T=meta.timeline.ultimate;
 assert.equal(info.plan.lanes.length,3);
 for(const r of [0,1,2])assert.ok(info.plan.land[1].get('e'+r)<info.plan.land[1].get('e'+(r+3)));
 const midpoint=(T.hits[0]+T.hits[1])/2;
 for(const at of info.plan.land[1].values())assert.ok(at>Math.max(...info.plan.land[0].values())&&at>midpoint&&at<T.hits[2]);
 const calls=spy(h);h.c.drawBeAnVfx(ctx0,T.hits[1]+100);
 const slides=calls.filter(c=>c.key==='vfx-ultimate'&&c.frame>=96&&c.frame<=103);
 assert.equal(slides.length,3);assert.deepEqual(slides.map(c=>c.y).sort((a,b)=>a-b),[340,520,700]);
 // an enemy Bé An slides the other way
 const e=harness(1,'ultimate');e.actor.team='enemy';const ei=ultInfo(e,six);assert.equal(ei.plan.dir,-1);
});
test('ultimate wave 3: giant seal slams the team centre on the final hit; footprints burst; three marks freeze in ice',async()=>{
 const h=harness(1,'ultimate');vm.runInContext('const __plan=beAnUltimatePlan;beAnUltimatePlan=(...a)=>(globalThis.lastPlan=__plan(...a));',h.c);
 await h.run();const plan=h.c.lastPlan;
 // owner 19/12 "Cach 1": the slam and each of the giant's three bounce landings resolve their own contact
 const L0=meta.timeline.ultimate.hits[2];assert.equal(plan.land.length,6);
 [0,1340,2500,3410].forEach((d,k)=>{for(const id of six)assert.equal(plan.land[2+k].get(id),L0+d);});
 assert.equal(h.e.events.filter(x=>x.type==='damage'&&x.action==='ultimate').length,36);
 assert.equal(plan.burst.size,6);assert.ok([...plan.burst.values()].every(m=>m===2));
 assert.equal(plan.frozen.size,6);assert.ok(six.every(id=>h.e.unit(id).statuses.some(s=>s.type==='timeFreeze')));
 const calls=spy(h),info=ultInfo(h,six),T=meta.timeline.ultimate;info.plan.burst=plan.burst;info.plan.frozen=plan.frozen;
 h.c.drawBeAnVfx(ctx0,T.hits[2]-1);
 const falling=calls.find(c=>c.key==='vfx-ultimate'&&c.scale===info.plan.giant);assert.ok(falling&&falling.y<info.plan.center.y);
 calls.length=0;h.c.drawBeAnVfx(ctx0,T.hits[2]+200);
 const giant=calls.find(c=>c.key==='vfx-ultimate'&&c.scale===info.plan.giant);assert.ok(giant);assert.equal(giant.y,info.plan.center.y);
 assert.ok(info.plan.giant>2*h.c.beAnScale(h.e.unit('e0')));
 assert.ok(calls.some(c=>c.key==='shield'),'water ring');
 // owner 19/12/2026: after the slam the giant bounces three times; landing 1 bursts the spouts, landing 2 the ice
 assert.equal(calls.filter(c=>c.key==='vfx-basic'||c.key==='ice').length,0,'nothing bursts or freezes on the slam itself, the lingering ice waits too');
 const hops=[[340,1340],[1690,2500],[2790,3410]];let last=Infinity;
 for(const [up,land] of hops){calls.length=0;h.c.drawBeAnVfx(ctx0,T.hits[2]+(up+land)/2);const g=calls.find(c=>c.key==='vfx-ultimate'&&c.scale===info.plan.giant);assert.ok(g&&g.y<info.plan.center.y,'in the air');const lift=info.plan.center.y-g.y;assert.ok(lift<last,'each hop lower');last=lift;
  calls.length=0;h.c.drawBeAnVfx(ctx0,T.hits[2]+land+60);const l=calls.find(c=>c.key==='vfx-ultimate'&&c.scale===info.plan.giant);assert.equal(l.y,info.plan.center.y,'lands');}
 calls.length=0;h.c.drawBeAnVfx(ctx0,T.hits[2]+1340+200);assert.equal(calls.filter(c=>c.key==='vfx-basic').length,6);assert.equal(calls.filter(c=>c.key==='ice').length,0);
 calls.length=0;h.c.drawBeAnVfx(ctx0,T.hits[2]+2500+200);
 assert.equal(calls.filter(c=>c.key==='ice').length,6);assert.ok(calls.filter(c=>c.key==='ice').every(c=>c.stretchY>1));
 // after the ultimate the ice stays for as long as the freeze holds, then goes
 calls.length=0;h.c.drawBeAnVfx(ctx0,1e7);assert.equal(calls.filter(c=>c.key==='ice').length,6,'ice lingers while frozen');
 // a hit-stop holds the render clock behind the moment the ice was made: still drawn, never throws
 calls.length=0;h.c.drawBeAnVfx(ctx0,-50);assert.equal(calls.filter(c=>c.key==='ice').length,6);
 for(const id of six)h.e.unit(id).statuses=h.e.unit(id).statuses.filter(s=>s.type!=='timeFreeze');
 calls.length=0;h.c.drawBeAnVfx(ctx0,1e7+16);assert.equal(calls.filter(c=>c.key==='ice').length,0,'ice melts when the freeze ends');
});
test('ultimate impacts carry weight: shake grows per wave, hit-stop on waves 2-3 only, nothing when skipping',()=>{
 const h=harness(1,'ultimate');vm.runInContext('var cameraShake=0,battleHitStopUntil=0,REDUCED_MOTION=false;',h.c);
 const f=(hit,first)=>{vm.runInContext('cameraShake=0;battleHitStopUntil=0;',h.c);h.c.beAnUltimateFeel({hit},first);return [vm.runInContext('cameraShake',h.c),vm.runInContext('battleHitStopUntil',h.c)];};
 const [s0,h0]=f(0,true),[s1,h1]=f(1,true),[s2,h2]=f(2,true);
 assert.ok(s0<s1&&s1<s2);assert.equal(h0,0);assert.ok(h1>0&&h2>h1);assert.ok(h2-h.now()<=140&&h1-h.now()>=80);
 assert.equal(f(1,false)[1],0);
 h.c.__hvIsSkipping=()=>true;assert.deepEqual(f(2,true),[0,0]);
});
test('Bé An keeps moving through the ultimate: a fresh throw before waves 2 and 3, no long frozen pose',()=>{
 const h=harness(1,'ultimate'),m={kind:'ultimate'},F=t=>h.c.beAnBodyFrame(m,t);
 let still=0,run=0,prev=F(3200);for(let t=3210;t<5700;t+=10){const f=Math.floor(F(t));run=f===Math.floor(prev)?run+10:0;still=Math.max(still,run);prev=f;}
 assert.ok(still<400,'longest still stretch '+still);
 for(const t of [4000,4750])assert.ok(F(t)<69,'winding up with a seal in hand at '+t);
 for(const t of [4249,4999])assert.ok(F(t)>=79,'thrown by '+t);
});
test('passive shield visual stays active only while owned shield layer remains',()=>{const h=harness(1,'basic'),ctx={save(){},restore(){},beginPath(){},ellipse(){},fill(){},stroke(){},translate(){},scale(){},drawImage(){}};const u=h.actor;u.shield=150;u.statuses=[{splus:true,type:'shieldLayer',sourceId:u.id,shieldRemaining:150}];assert.equal(h.c.beAnPassiveShield(u),true);assert.equal(h.c.drawBeAnWaterShield(ctx,u,100,1),true);u.statuses[0].shieldRemaining=0;assert.equal(h.c.beAnPassiveShield(u),false);});

test('battle idle follows shared 310-world-unit stature on mobile and desktop; no duplicate atlas scale',()=>{for(const viewport of [.34,.74])for(const team of ['player','enemy']){const h=harness(1,'basic'),u={...h.actor,team,baseY:520,y:520};h.c.battleCharacterScale=()=>viewport*310/meta.clips.idle.body;h.c.battleCharacterDepthScale=()=>.83+(520-290)/1500;const scale=h.c.beAnScale(u),scales=[];const ctx={save(){},restore(){},translate(){},scale:(x,y)=>scales.push([x,y]),drawImage(){}};h.c.beAnSprite(ctx,'idle',0,u.x,u.y,scale,team==='enemy');const actual=meta.clips.idle.body*Math.abs(scales[0][1]);const expected=310*viewport*(.83+(520-290)/1500);assert.ok(Math.abs(actual-expected)<1e-8);assert.equal(Math.sign(scales[0][0]),team==='enemy'?-1:1);}});
test('ultimate winter: the field freezes during the wind-up, snow in two depths, edge frost, thawed after the cast',()=>{
 const h=harness(1,'ultimate');vm.runInContext('var WORLD={width:1600,height:870},REDUCED_MOTION=false;',h.c);
 const L=a=>h.c.beAnWinterLevel(a),T=meta.timeline.ultimate;
 assert.equal(L(100),0);assert.ok(L(800)>0&&L(800)<L(1800)&&L(1800)<1);assert.equal(L(2600),1);assert.equal(L(T.hits[2]),1);assert.equal(L(T.vfxEnd),1);
 assert.ok(T.vfxEnd<=T.recovery);
 const info=ultInfo(h,six);info.start=1;
 const rec=()=>{const d=[];let op='source-over',tf=null;const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},ellipse(){},moveTo(){},lineTo(){},closePath(){},clip(){},fillRect(){d.push({fill:op});},
  setTransform:(...a)=>{tf=a.join(',');},drawImage:(im,...a)=>d.push({src:im.src,op,tf,w:a[6]}),globalAlpha:1,canvas:{width:1280,height:720},
  set globalCompositeOperation(v){op=v;},get globalCompositeOperation(){return op;}};return {d,ctx};};
 const keys=d=>new Set(d.filter(x=>x.src).map(x=>x.src.split('/').pop().split('-').slice(0,2).join('-')));
 // wind-up: grade (multiply), the ice sea, cold light, haze, far snow all under the heroes
 let r=rec();h.c.drawBeAnUnder(r.ctx,1+1500);const under=keys(r.d);assert.ok(info.winter,'cast marked as played in winter');
 for(const k of ['bd-ground','bd-light','bd-cloud','bd-sprites'])assert.ok(under.has(k),k);
 assert.ok(r.d.some(x=>x.fill==='multiply'),'cold grade');
 // in front: near snow in world space, frost on the screen edges in screen space
 r=rec();h.c.drawBeAnVfx(r.ctx,1+2600);
 const frost=r.d.filter(x=>x.src&&x.src.includes('bd-frost'));assert.ok(frost.length>=1);assert.ok(frost.every(x=>x.tf==='1,0,0,1,0,0'&&x.w===1280));
 assert.ok(r.d.some(x=>x.src&&x.src.includes('bd-sprites')&&x.tf===null),'near snow');
 // nothing at all while skipping
 h.c.__hvIsSkipping=()=>true;r=rec();h.c.drawBeAnUnder(r.ctx,1+2000);h.c.drawBeAnVfx(r.ctx,1+2000);assert.equal(r.d.filter(x=>x.src&&x.src.includes('/bd-')).length,0);
});
test('ultimate winter thaws after the cast on wall time, then nothing is left',async()=>{
 const h=harness(1,'ultimate');vm.runInContext('var WORLD={width:1600,height:870},REDUCED_MOTION=false,cameraZoom=0,cameraFocus=null;',h.c);
 const d=[];const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},ellipse(){},moveTo(){},lineTo(){},closePath(){},clip(){},fillRect(){},setTransform(){},
  drawImage:(im,...a)=>d.push(im.src),globalAlpha:1,globalCompositeOperation:'source-over',canvas:{width:1280,height:720},createRadialGradient:()=>({addColorStop(){}}),arc(){},fill(){}};
 // the battle loop drew a frame of the cast (marks it as played in winter; drawing itself is covered above)
 const sleep=h.c.sleepVisualMilliseconds;let seen=null;
 h.c.sleepVisualMilliseconds=async ms=>{const info=[...vm.runInContext('beAnActions',h.c)][0];if(info&&!seen){seen=info;info.winter=true;}return sleep(ms);};
 await h.run();assert.ok(seen&&seen.winter);const end=h.now(),bd=()=>d.filter(s=>s&&s.includes('/bd-')).length;
 d.length=0;h.c.drawBeAnUnder(ctx,end+400);h.c.drawBeAnVfx(ctx,end+400);assert.ok(bd()>0,'thawing');
 d.length=0;h.c.drawBeAnUnder(ctx,end+1400);h.c.drawBeAnVfx(ctx,end+1400);assert.equal(bd(),0,'thawed');
});
