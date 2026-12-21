// Tướng chết sau khi đòn diễn xong (owner 21/12/2026): "Tướng chết thì phải đợi đòn đánh diễn hoạt xong mới được biến
// mất khỏi trận dù có hết máu thì vẫn phải diễn hoạt hết mới được biến mất nhé a thấy NYX đánh chết địch từ nhát chém
// đầu thì địch chết biến mất mà vẫn chém nhát sau ko có địch nhìn rất vô lý".
// Covers the battle's death hold (DEATH_HOLD_V1 in battle.html): a foe killed by an early strike stays standing and still
// reacts until the action's last strike on it, then falls; the engine result (damage, kills, chases) is untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const battle=read('battle.html'),authored=read('src/runtime/authored-hero.js');
const block=(()=>{const a=battle.indexOf('/* DEATH_HOLD_V1 */'),b=battle.indexOf('/* /DEATH_HOLD_V1 */');assert.ok(a>=0&&b>a,'DEATH_HOLD_V1 block');return battle.slice(a,b);})();
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,evasion:0,statuses:[],...extra});

// The hold as the battle loads it, with a splusEvent that presents a death the way the battle does (defeatedAt = fall start).
function harness(units,{skipping=false}={}){
  const presented=[],reactions=[],timers=[];
  const ctx=vm.createContext({
    getUnit:id=>units.find(u=>u.id===id)||null,
    __hvIsSkipping:()=>skipping,
    setTimeout:fn=>{timers.push(fn);return timers.length;},
    authoredHeldHit:(t,s)=>{reactions.push([t.id,s?.id||null]);return true;},
  });
  vm.runInContext(block+';globalThis.hold=deathHold;',ctx);
  const hold=ctx.hold;
  const splusEvent=event=>{
    if(event.type==='death'&&hold.capture(event,splusEvent))return;
    if(event.type==='resurrect'&&hold.isHeld(event.targetId))hold.release([event.targetId],{force:true});
    if(event.type==='death'){const t=units.find(u=>u.id===event.targetId);presented.push(t.id);t.defeatedAt=presented.length;}
    if(event.type==='resurrect'){const t=units.find(u=>u.id===event.targetId);t.defeatedAt=0;}
  };
  return {hold,splusEvent,presented,reactions,flush:()=>{while(timers.length)timers.shift()();}};
}

// NYX ultimate (three slashes on one foe, then truy kích), staged like the authored hit loop: per-hit resolve, the hold
// told which strikes are left, released before the follow-ups and after each follow-up strike.
function nyxUltimate({withHold}){
  const units=[H('nyx'),H('a',2,0,{hp:100}),H('b',2,1,{hp:100}),H('c',2,2)];
  const h=harness(units),log=[];
  const e=createSplusCombat({units,mutate:true,rng:()=>.9,onEvent:x=>{if(withHold)h.splusEvent(x);else if(x.type==='death'){h.presented.push(x.targetId);}}});e.start();
  const run=()=>{
    const cast=e.act('1:nyx','ultimate','2:a',{deferAuthored:true});
    const plan=[0,1,2].map(i=>({targets:cast.targetIds.slice(),index:i}));
    for(let hit=0;hit<plan.length;hit++){
      const step=plan[hit],before=step.targets.filter(id=>h.hold.isHeld(id));
      for(const id of step.targets)e.resolveAuthoredImpact('1:nyx',cast.castId,id,step.index);
      h.hold.hit(before,'1:nyx');h.hold.spent(plan.slice(hit+1).flatMap(s=>s.targets));
      h.flush();
      log.push({hit,standing:units.filter(u=>u.team===2&&(u.hp>0||u.deathHeld)).map(u=>u.id),fallen:h.presented.slice()});
    }
    h.hold.release();
    let f;while((f=e.nextAuthoredFollowUp('1:nyx',cast.castId))){e.resolveAuthoredFollowUp('1:nyx',cast.castId);h.hold.release();log.push({follow:f.targetId,fallen:h.presented.slice()});}
    e.finishAuthoredCast('1:nyx',cast.castId);
  };
  if(withHold)h.hold.during(async()=>run());else run();
  return {units,events:e.events,log,h};
}

test('NYX ultimate: the foe killed by slash 1 stays standing for slashes 2 and 3, then falls',()=>{
  const {log,h}=nyxUltimate({withHold:true});
  assert.deepEqual(log[0].fallen,[],'slash 1 kills, the body is still up');
  assert.ok(log[0].standing.includes('2:a'),'drawn standing after the killing slash');
  assert.deepEqual(log[1].fallen,[],'still up for slash 2');
  assert.deepEqual(log[2].fallen,['2:a'],'falls on slash 3, the last one that reaches it');
  assert.deepEqual(h.reactions,[['2:a','1:nyx'],['2:a','1:nyx'],['2:a','1:nyx']],'the killing slash and both later slashes play a hit reaction');
  assert.equal(log[3].follow,'2:b','truy kích goes to the next foe as before');
  assert.deepEqual(log[3].fallen,['2:a','2:b'],'a follow-up kill falls on its own strike');
});

test('the hold changes no combat result: same damage, deaths, kills and chases',()=>{
  const a=nyxUltimate({withHold:true}),b=nyxUltimate({withHold:false});
  const pick=ev=>ev.map(x=>[x.type,x.sourceId,x.targetId,x.amount??null,!!x.critical]);
  assert.deepEqual(pick(a.events),pick(b.events),'identical engine event stream');
  assert.deepEqual(a.units.map(u=>[u.id,u.hp,u.kills||0]),b.units.map(u=>[u.id,u.hp,u.kills||0]));
  assert.deepEqual(a.h.presented,b.h.presented,'every death is still presented, once, in the same order');
});

test('a death on the last strike is presented at once, with no extra reaction',()=>{
  const units=[H('x'),H('a',2,0)];units[1].hp=0;
  const h=harness(units);
  const t=h.hold.begin();
  h.splusEvent({type:'death',sourceId:'1:x',targetId:'2:a'});
  assert.deepEqual(h.presented,[],'held while the action runs');
  h.hold.spent([]);h.flush();
  assert.deepEqual(h.presented,['2:a']);
  assert.deepEqual(h.reactions,[],'released in the same tick: falls exactly as before');
  assert.equal(units[1].deathHeld,false);
  h.hold.end(t);
});

test('outside an action, while skipping, and for legacy deaths nothing is held',()=>{
  const units=[H('x'),H('a',2,0,{hp:0}),H('b',2,1,{hp:0}),H('c',2,2,{hp:0})];
  const h=harness(units);
  h.splusEvent({type:'death',targetId:'2:a'});
  assert.deepEqual(h.presented,['2:a'],'a burn tick between actions falls at once');
  const t=h.hold.begin();
  h.splusEvent({type:'death',targetId:'2:b',legacyImpact:true});
  assert.deepEqual(h.presented,['2:a','2:b'],'legacy impacts keep their own markDefeated');
  h.hold.end(t);
  const s=harness([H('x'),H('a',2,0,{hp:0})],{skipping:true});
  s.hold.begin();s.splusEvent({type:'death',targetId:'2:a'});
  assert.deepEqual(s.presented,['2:a'],'skip resolves with no drawing, no hold');
});

test('end, a new action and a resurrect all release; a reset drops; a nested action takes the hold over',async()=>{
  const units=[H('x'),H('a',2,0,{hp:0}),H('b',2,1,{hp:0}),H('c',2,2,{hp:0})];
  const h=harness(units);
  const t1=h.hold.begin();h.splusEvent({type:'death',targetId:'2:a'});
  const t2=h.hold.begin();
  assert.deepEqual(h.presented,['2:a'],'the next action starting releases the previous one');
  h.hold.end(t1);assert.equal(h.hold.active(),true,'a stale end does not close the newer hold');
  h.splusEvent({type:'death',targetId:'2:b'});
  units[2].hp=500;h.splusEvent({type:'resurrect',targetId:'2:b'});
  assert.deepEqual(h.presented,['2:a','2:b'],'the death is presented before the revive');
  assert.equal(units[2].hp,500,'the revived hp is kept');assert.equal(units[2].defeatedAt,0);
  h.splusEvent({type:'death',targetId:'2:c'});h.hold.clear();
  assert.equal(units[3].deathHeld,false);assert.equal(h.hold.active(),false);
  h.hold.end(t2);assert.deepEqual(h.presented,['2:a','2:b'],'a reset (new battle) presents nothing');
  const u=[H('x'),H('a',2,0,{hp:0})],k=harness(u);
  await k.hold.during(async()=>{k.splusEvent({type:'death',targetId:'2:a'});assert.deepEqual(k.presented,[]);});
  assert.deepEqual(k.presented,['2:a'],'the action ending releases');
});

test('a held body is drawn standing (hp swapped only for the draw call)',()=>{
  const units=[H('x'),H('a',2,0,{hp:0})],h=harness(units);
  h.hold.begin();h.splusEvent({type:'death',targetId:'2:a'});
  let seen=null;h.hold.drawStanding(units[1],()=>{seen=units[1].hp;});
  assert.ok(seen>0&&seen<1e-3,'alive for the draw, empty bar');
  assert.equal(units[1].hp,0,'back to 0 for the engine');
  assert.throws(()=>h.hold.drawStanding(units[1],()=>{throw new Error('x');}));
  assert.equal(units[1].hp,0,'restored even if the draw throws');
});

test('battle wiring: capture first in splusEvent, one hold per S+ action, releases before the winner check',()=>{
  const ev=battle.slice(battle.indexOf('function splusEvent(event) {'),battle.indexOf('function splusEvent(event) {')+400);
  assert.match(ev,/^function splusEvent\(event\) \{\n\s*\/\/ DEATH_HOLD_V1[^\n]*\n\s*if\(typeof deathHold!=='undefined'\)\{\n\s*if\(event\?\.type==='death'&&deathHold\.capture\(event,splusEvent\)\)return;/,'captured before any presentation');
  assert.ok(battle.includes("deathHold.during(()=>performSplusAction(actor,action,target))"),'performAction wraps every S+ action');
  const win=battle.slice(battle.indexOf('  function battleHasWinner() {'),battle.indexOf('  function battleHasWinner() {')+200);
  assert.match(win,/deathHold\.release\(\)/,'battleHasWinner releases first');
  const draw=battle.slice(battle.indexOf('  function drawUnit(context, unit, time) {'),battle.indexOf('  function drawUnit(context, unit, time) {')+260);
  assert.match(draw,/unit\.deathHeld&&unit\.hp<=0[^\n]*deathHold\.drawStanding/,'drawUnit draws a held body standing');
  assert.match(battle,/function splusReset\(\)\{\(typeof deathHold!=='undefined'\)&&deathHold\.clear\(\);/,'a reset drops held deaths');
  const ps=battle.slice(battle.indexOf('async function performSplusAction(actor, action, target) {'));
  const rel=ps.indexOf("deathHold.release(); // DEATH_HOLD_V1: all strikes resolved"),res=ps.indexOf('try{result=spearAction?');
  assert.ok(res>0&&rel>res,'other S+ runtimes release once every strike is resolved');
  assert.ok(battle.includes("deathHold.release(); // DEATH_HOLD_V1: the last blade pass has landed"),'Cổ Nương');
  assert.ok(battle.includes("deathHold.release(); // DEATH_HOLD_V1: the seal's last contact has landed"),'Bé An');
});

test('authored runtime: the hit loop tells the hold which strikes are left; follow-ups release on their strike',()=>{
  assert.match(authored,/held\.hit\(heldBefore,actor\.id\);held\.spent\(info\.plan\.slice\(hit\+1\)\.flatMap\(s=>s\.targets\)\);/);
  assert.match(authored,/authoredHeldRelease\(\); \/\/ death hold: the cast's strikes are over/);
  assert.match(authored,/const res=e\.resolveAuthoredFollowUp\(actor\.id,cast\.castId\);\n\s*authoredHeldRelease\(\);/);
  assert.match(authored,/e\.resolveAuthoredImpact\(actor\.id,cast\.castId,hT\.id,0\);authoredHeldRelease\(\[hT\.id\]\);/,'sweep: one pass per foe');
  assert.match(authored,/done\.add\(H\.id\);authoredHeldRelease\(\[H\.id\]\);/,'stage: one wave per foe');
  assert.match(authored,/&&\(target\.hp>0\|\|event\.heldDeath\)\)\{/,'a held hit plays the normal reaction');
  // the folded copy in battle.html is the one the game runs
  const a=battle.indexOf('/* AUTHORED_HERO_RUNTIME_V1 */');
  assert.ok(battle.indexOf('function authoredHeldHit(target,source){',a)>a,'battle.html carries the resynced runtime');
});

test('no new white: the hold draws nothing of its own',()=>{
  assert.doesNotMatch(block,/#fff|white|rgba?\(\s*255\s*,\s*255\s*,\s*255/i);
});
