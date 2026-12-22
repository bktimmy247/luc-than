// AOE reactions in sync (owner 19/12/2026): every victim of one AOE plays the same reaction (the attacker decides hit or
// fall), hit clips last the same wall time and restart on each pass, a dodge only steps back and returns, and a hit
// eaten by a shield still makes the body react.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');
const clips=ms=>({hit:{durationMs:ms,frames:18},'fall-die':{durationMs:1800,frames:18},idle:{durationMs:1000,frames:18}});
function ctx(){
 let clock=1000;const floats=[],units=new Map();
 const HEROES={
  atk:{slug:'atk',clips:clips(900),battle:{reactions:{tempo:2},actions:{}}},
  knocker:{slug:'knocker',clips:clips(900),battle:{reactions:{tempo:2,fallOnHit:true,fallMs:350,fallHoldMs:300,fallStandMs:250},actions:{}}},
  a:{slug:'a',clips:clips(600),battle:{reactions:{tempo:2},actions:{}}},
  b:{slug:'b',clips:clips(1400),battle:{reactions:{tempo:3},actions:{}}},
  selfFall:{slug:'selfFall',clips:clips(900),battle:{reactions:{tempo:2,fallOnHit:true},actions:{}}}};
 const c=vm.createContext({window:{},Map,Set,Math,Number,String,Promise,Object,Array,innerWidth:1280,TEAM_ENEMY:'enemy',
  state:{battleId:1,speed:1},AUTHORED_HEROES:HEROES,performance:{now:()=>clock},requestAnimationFrame:()=>0,
  battleCharacterBody:u=>({height:135,footY:u.y,centerX:u.x}),motionDuration:ms=>ms,__hvIsSkipping:()=>false,REDUCED_MOTION:false,
  authoredScale:()=>1,addFloater:(u,t)=>floats.push([u.id,t])});
 vm.runInContext(src,c);
 c.getUnit=id=>units.get(id);c.authoredPlay=()=>{};
 const add=(id,sourceId,x,team)=>{const u={id,sourceId,x,y:300,hp:10,maxHp:10,team};units.set(id,u);return u;};
 return {c,add,floats,tick:dt=>{clock+=dt;},now:()=>clock};
}
test('every victim of one AOE plays the hit clip for the same wall time, restarted on each pass',()=>{
 const {c,add,tick}=ctx();
 const actor=add('x','atk',100,'player'),v1=add('v1','a',400,'enemy'),v2=add('v2','b',420,'enemy'),v3=add('v3','selfFall',440,'enemy');
 c.authoredActions.add({actor,battleId:1,targets:['v1','v2','v3']});
 for(const id of ['v1','v2','v3'])c.authoredHeroEvent({type:'damage',sourceId:'x',targetId:id});
 const ms=['v1','v2','v3'].map(id=>c.authoredMotions.get(id));
 assert.ok(ms.every(m=>m.kind==='hit'),'the self-falling victim plays the hit like the rest: the attacker decides');
 const wall=ms.map(m=>Math.round(m.duration/m.speed));
 assert.deepEqual(wall,[520,520,520],'same wall length for clips of 600, 1400 and 900 ms');
 tick(200);c.authoredHeroEvent({type:'damage',sourceId:'x',targetId:'v1'});
 assert.equal(c.authoredMotions.get('v1').start,1200,'the next pass restarts the clip in step');
});
test('an attacker that knocks down drops the whole line; a single-target hit keeps the old rules',()=>{
 const {c,add}=ctx();
 const actor=add('x','knocker',100,'player'),v1=add('v1','a',400,'enemy'),v2=add('v2','b',420,'enemy');
 c.authoredActions.add({actor,battleId:1,targets:['v1','v2']});
 for(const id of ['v1','v2'])c.authoredHeroEvent({type:'damage',sourceId:'x',targetId:id});
 assert.ok(c.authoredMotions.get('v1').fall&&c.authoredMotions.get('v2').fall);
 const r=ctx(),a2=r.add('x','atk',100,'player');r.add('s','selfFall',400,'enemy');
 r.c.authoredActions.add({actor:a2,battleId:1,targets:['s']});
 r.c.authoredHeroEvent({type:'damage',sourceId:'x',targetId:'s'});
 assert.ok(r.c.authoredMotions.get('s').fall,'single target: the victim\'s own fallOnHit still applies');
});
test('a dodge steps back and returns with NÉ, no flash; a shield-eaten hit still reacts',()=>{
 const {c,add,floats,tick,now}=ctx();
 const actor=add('x','atk',100,'player'),v=add('v','a',400,'enemy'),w=add('w','b',420,'enemy');
 c.authoredActions.add({actor,battleId:1,targets:['v','w']});
 c.authoredHeroEvent({type:'miss',sourceId:'x',targetId:'v'});
 assert.equal(c.authoredMotions.has('v'),false,'no hit clip on a dodge');
 assert.deepEqual(floats,[['v','NÉ']]);
 tick(150);const k=c.authoredFeelKnock(v,now());
 assert.ok(k.dx>15&&k.flash===0&&k.sx===undefined,'steps back away from the attacker, no flash, no hit pose');
 tick(400);assert.equal(c.authoredFeelKnock(v,now()),null,'and is home again');
 c.authoredHeroEvent({type:'shieldAbsorb',sourceId:'x',targetId:'w',amount:30});
 assert.equal(c.authoredMotions.get('w').kind,'hit');
});
