// Tướng chết sau khi đòn diễn xong (owner 21/12/2026): "Tướng chết thì phải đợi đòn đánh diễn hoạt xong mới được biến
// mất khỏi trận dù có hết máu thì vẫn phải diễn hoạt hết mới được biến mất nhé a thấy NYX đánh chết địch từ nhát chém
// đầu thì địch chết biến mất mà vẫn chém nhát sau ko có địch nhìn rất vô lý".
// then "ý a là nhát cuối chết thì ngã luôn ko đứng dậy nữa chứ e, nghĩa là vẫn diễn hoạt xong thì ngã chết chứ chưa vội biến
// mất ví dụ nyx đánh địch chết nhát 1 thì nhát 2 ngã xong nhát 3 ngã nữa là mới biến mất".
// Covers the battle's death hold (DEATH_HOLD_V1 in battle.html): a foe killed by an early strike falls at once, stays down
// (jolted where it lies by the later strikes, never standing back up) and disappears only when the whole action is over;
// the engine result (damage, kills, chases) is untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const battle=read('battle.html'),authored=read('src/runtime/authored-hero.js');
const block=(()=>{const a=battle.indexOf('/* DEATH_HOLD_V1 */'),b=battle.indexOf('/* /DEATH_HOLD_V1 */');assert.ok(a>=0&&b>a,'DEATH_HOLD_V1 block');return battle.slice(a,b);})();
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,evasion:0,statuses:[],...extra});

// The hold as the battle loads it; the death is presented at once (defeatedAt = fall start) as the battle does.
function harness(units,{skipping=false}={}){
  const presented=[],jolts=[];
  const ctx=vm.createContext({
    getUnit:id=>units.find(u=>u.id===id)||null,
    __hvIsSkipping:()=>skipping,
    authoredHeldHit:(t,s)=>{jolts.push([t.id,s?.id||null]);return true;},
  });
  vm.runInContext(block+';globalThis.hold=deathHold;',ctx);
  const hold=ctx.hold;let clock=0;
  const splusEvent=event=>{
    if(event.type==='death')hold.noteDeath(event);
    if(event.type==='resurrect'&&hold.isHeld(event.targetId))hold.release([event.targetId]);
    const t=units.find(u=>u.id===event.targetId);
    if(event.type==='death'&&!t.defeatedAt){presented.push(t.id);t.defeatedAt=++clock;}
    if(event.type==='resurrect')t.defeatedAt=0;
  };
  // drawn = the body is on screen: alive, inside its fall (1000 ms), or held down by the action
  const drawn=(u,now)=>u.hp>0||(!!u.defeatedAt&&(now-u.defeatedAt<1000||u.deathHeld));
  return {hold,splusEvent,presented,jolts,drawn};
}

// NYX ultimate (three slashes on one foe, then truy kích), staged like the authored hit loop.
function nyxUltimate({withHold}){
  const units=[H('nyx'),H('a',2,0,{hp:100}),H('b',2,1,{hp:100}),H('c',2,2)];
  const h=harness(units),log=[];
  const e=createSplusCombat({units,mutate:true,rng:()=>.9,onEvent:x=>{if(withHold)h.splusEvent(x);else if(x.type==='death')h.presented.push(x.targetId);}});e.start();
  const run=()=>{
    const cast=e.act('1:nyx','ultimate','2:a',{deferAuthored:true});
    const plan=[0,1,2].map(i=>({targets:cast.targetIds.slice(),index:i}));
    for(let hit=0;hit<plan.length;hit++){
      const step=plan[hit],down=step.targets.filter(id=>h.hold.isHeld(id));
      for(const id of step.targets)e.resolveAuthoredImpact('1:nyx',cast.castId,id,step.index);
      h.hold.hit(down,'1:nyx');
      log.push({hit,fallen:h.presented.slice(),held:[...h.hold.ids()]});
    }
    let f;while((f=e.nextAuthoredFollowUp('1:nyx',cast.castId))){e.resolveAuthoredFollowUp('1:nyx',cast.castId);log.push({follow:f.targetId,fallen:h.presented.slice(),held:[...h.hold.ids()]});}
    e.finishAuthoredCast('1:nyx',cast.castId);
  };
  if(withHold){const t=h.hold.begin();run();log.push({beforeEnd:[...h.hold.ids()]});h.hold.end(t);}else run();
  return {units,events:e.events,log,h};
}

test('NYX ultimate: the foe killed by slash 1 falls at once, is jolted on the ground by slashes 2 and 3, and leaves after the action',()=>{
  const {log,h,units}=nyxUltimate({withHold:true});
  assert.deepEqual(log[0].fallen,['2:a'],'slash 1 kills: the fall starts on that slash (no standing up to the last slash)');
  assert.deepEqual(log[0].held,['2:a'],'and the body stays on the field');
  assert.deepEqual(h.jolts,[['2:a','1:nyx'],['2:a','1:nyx']],'slashes 2 and 3 jolt the body where it lies');
  assert.equal(log[3].follow,'2:b','truy kích goes to the next foe as before');
  assert.deepEqual(log.at(-1).beforeEnd,['2:a','2:b'],'both bodies are still down until the whole action is over');
  assert.equal(h.presented.filter(x=>x==='2:a').length,1,'one fall only, never a second one');
  const a=units[1];assert.ok(h.drawn(a,a.defeatedAt+5000)===false&&a.deathHeld===false,'after the action the body goes');
});

test('the hold changes no combat result: same damage, deaths, kills and chases',()=>{
  const a=nyxUltimate({withHold:true}),b=nyxUltimate({withHold:false});
  const pick=ev=>ev.map(x=>[x.type,x.sourceId,x.targetId,x.amount??null,!!x.critical]);
  assert.deepEqual(pick(a.events),pick(b.events),'identical engine event stream');
  assert.deepEqual(a.units.map(u=>[u.id,u.hp,u.kills||0]),b.units.map(u=>[u.id,u.hp,u.kills||0]));
  assert.deepEqual(a.h.presented,b.h.presented,'every death is presented at the same moment, once, in the same order');
});

test('a held body is drawn down past its fall; outside a hold it goes when the fall ends',()=>{
  const units=[H('x'),H('a',2,0,{hp:0}),H('b',2,1,{hp:0})],h=harness(units);
  h.splusEvent({type:'death',targetId:'2:b'});
  assert.equal(h.hold.isHeld('2:b'),false,'a burn tick between actions is not held');
  const t=h.hold.begin();h.splusEvent({type:'death',targetId:'2:a'});
  const a=units[1];
  assert.equal(h.drawn(a,a.defeatedAt+4000),true,'still down long after its fall clip');
  assert.equal(h.hold.drawTime(a,a.defeatedAt+4000,900),a.defeatedAt+899,'drawn on the last moment of its fall, lying');
  assert.equal(h.hold.drawTime(a,a.defeatedAt+300,900),a.defeatedAt+300,'the fall itself plays at its own pace');
  h.hold.end(t);
  assert.equal(h.drawn(a,a.defeatedAt+4000),false,'action over: gone');
  assert.equal(h.hold.drawTime(a,a.defeatedAt+4000,900),a.defeatedAt+4000);
});

test('skipping and legacy deaths are not held; a new action, a resurrect and a reset let bodies go',async()=>{
  const s=harness([H('x'),H('a',2,0,{hp:0})],{skipping:true});s.hold.begin();s.splusEvent({type:'death',targetId:'2:a'});
  assert.equal(s.hold.isHeld('2:a'),false,'skip resolves with no drawing, no hold');
  const units=[H('x'),H('a',2,0,{hp:0}),H('b',2,1,{hp:0}),H('c',2,2,{hp:0}),H('d',2,3,{hp:0})],h=harness(units);
  const t1=h.hold.begin();h.splusEvent({type:'death',targetId:'2:a',legacyImpact:true});
  assert.equal(h.hold.isHeld('2:a'),false,'legacy impacts keep their own markDefeated');
  h.splusEvent({type:'death',targetId:'2:b'});
  const t2=h.hold.begin();assert.equal(h.hold.isHeld('2:b'),false,'the next action starting lets the previous bodies go');
  h.hold.end(t1);assert.equal(h.hold.active(),true,'a stale end does not close the newer hold');
  h.splusEvent({type:'death',targetId:'2:c'});units[3].hp=500;h.splusEvent({type:'resurrect',targetId:'2:c'});
  assert.equal(units[3].deathHeld,false,'a revived unit is not held');
  h.splusEvent({type:'death',targetId:'2:d'});h.hold.clear();
  assert.equal(units[4].deathHeld,false);assert.equal(h.hold.active(),false,'a reset drops the hold');
  h.hold.end(t2);
  const k=harness([H('x'),H('a',2,0,{hp:0})]);
  await k.hold.during(async()=>{k.splusEvent({type:'death',targetId:'2:a'});assert.equal(k.hold.isHeld('2:a'),true);});
  assert.equal(k.hold.isHeld('2:a'),false,'the action ending lets it go');
});

test('battle wiring: one hold per S+ action, deaths noted in splusEvent, bodies kept down by drawUnit, released before the winner check',()=>{
  const ev=battle.slice(battle.indexOf('function splusEvent(event) {'),battle.indexOf('function splusEvent(event) {')+400);
  assert.match(ev,/if\(event\?\.type==='death'\)deathHold\.noteDeath\(event\);/,'the death is still presented at once, only noted');
  assert.ok(battle.includes("deathHold.during(()=>performSplusAction(actor,action,target))"),'performAction wraps every S+ action');
  const win=battle.slice(battle.indexOf('  function battleHasWinner() {'),battle.indexOf('  function battleHasWinner() {')+200);
  assert.match(win,/deathHold\.release\(\)/,'battleHasWinner releases first');
  const draw=battle.slice(battle.indexOf('  function drawUnit(context, unit, time) {'),battle.indexOf('  function drawUnit(context, unit, time) {')+900);
  assert.match(draw,/unit\.deathHeld&&unit\.hp<=0[\s\S]*deathHold\.drawTime\(unit,time,fallMs\)/,'drawUnit keeps a held body down');
  assert.ok(draw.indexOf('deathHold.drawTime')<draw.indexOf('defeatState(unit, time).visible'),'before the visibility check');
  assert.match(battle,/function splusReset\(\)\{\(typeof deathHold!=='undefined'\)&&deathHold\.clear\(\);/,'a reset drops held bodies');
});

test('authored runtime: later strikes jolt a body already down; it never stands back up',()=>{
  assert.match(authored,/if\(held\)held\.hit\(downBefore,actor\.id\);/);
  assert.match(authored,/if\(m&&m\.kind==='fall-die'\)m\.groundJolt=/,'the jolt rides on the fall-die motion (no new reaction clip)');
  assert.doesNotMatch(authored.slice(authored.indexOf('function authoredHeldHit'),authored.indexOf('function authoredGroundJolt')),/authoredMotions\.set/,'no motion replaced: the body stays on its last fall frame');
  assert.match(authored,/authoredGroundJolt\(m,time\)\*authoredBodyHeight\(u\)\*AUTHORED_GROUND_JOLT\.lift/);
  const a=battle.indexOf('/* AUTHORED_HERO_RUNTIME_V1 */');
  assert.ok(battle.indexOf('function authoredHeldHit(target,source){',a)>a,'battle.html carries the resynced runtime');
});

test('no new white: the jolt flashes in the attacker\'s own colour or not at all',()=>{
  assert.doesNotMatch(block,/#fff|white|rgba?\(\s*255\s*,\s*255\s*,\s*255/i);
  const fn=authored.slice(authored.indexOf('function authoredHeldHit'),authored.indexOf('function authoredGroundJolt'));
  assert.match(fn,/flash:col\?AUTHORED_GROUND_JOLT\.flash:0/);assert.doesNotMatch(fn,/#fff|white/i);
});
