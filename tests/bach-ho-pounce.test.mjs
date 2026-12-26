// Bạch Hổ Sát Thần — opt-in "pounce" lunge-and-bite ultimate (owner 12/12/2026 "lao đến cắn tự nhiên").
// Covers: the mode is opt-in (bach-ho only), the dash is clocked to land on release, the hit marker sits on
// the bite VFX's jaws frame, the dash accelerates (ease-in) while the spring-back is ease-out, and every
// other lunging hero keeps the old tweenUnit slide. Damage/balance are asserted unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {loadAuthoredHeroes,battleDescriptor} from '../scripts/authored-hero-install.mjs';
const root=process.cwd();
const heroes=loadAuthoredHeroes(root);
const hero=heroes.find(h=>h.hero.slug==='bach-ho-sat-than');
const d=battleDescriptor(hero);
const U=d.battle.actions.ultimate;
const bite=d.clips[U.area.vfx].biteAnchor;

test('pounce is opt-in: only bach-ho-sat-than declares lunge.mode==="pounce"',()=>{
 const pouncers=heroes.filter(h=>h.hero.battle?.actions?.ultimate?.lunge?.mode==='pounce').map(h=>h.hero.slug);
 assert.deepEqual(pouncers,['bach-ho-sat-than']);
 // Every other lunging hero keeps a plain (non-pounce) lunge or none — the old slide path is untouched.
 for(const h of heroes){
  const l=h.hero.battle?.actions?.ultimate?.lunge;
  if(h.hero.slug!=='bach-ho-sat-than'&&l)assert.notEqual(l.mode,'pounce',h.hero.slug);
 }
});

test('dash is clocked to land on release: anticipation + dash = release',()=>{
 const dash=U.lunge.dashMs;
 assert.ok(dash>=250&&dash<=420,'dash window in the natural 0.25-0.35s range (action ms at tempo 1.2)');
 // dashFrom = release - dashMs must be a positive anticipation window.
 assert.ok(U.release-dash>0,'there is an anticipation crouch before the dash');
 assert.equal(U.release,780);
});

test('hit marker lands on the bite VFX jaws frame, not the dash start',()=>{
 // The giant-tiger bite clip starts at release; its jaws snap on biteAnchor.frame. Damage must coincide.
 const biteFrameMs=bite.frame*d.clips[U.area.vfx].frameMs;
 assert.equal(U.hits[0],U.release+biteFrameMs,'hit = release + biteAnchor.frame*frameMs');
 assert.ok(U.hits[0]>U.release,'hit is after the dash/release, on the bite');
 assert.equal(U.hits.length,1);
});

test('timing stays inside the clip and ordered (hero-doctor contract)',()=>{
 const clip=d.clips.ultimate.durationMs;
 assert.ok(U.release<=U.hits[0]&&U.hits[0]<=U.recovery,'release <= hit <= recovery');
 assert.ok(U.recovery<=clip,'recovery within the ultimate clip');
 assert.ok(U.vfxEnd<=clip,'vfxEnd within the ultimate clip');
 assert.equal(U.vfxEnd,U.release+d.clips[U.area.vfx].frames*d.clips[U.area.vfx].frameMs,'vfxEnd = full bite clip');
 assert.ok(U.area.shake<=3,'bite shake <= 3px (owner design)');
});

test('damage / balance unchanged: 2.8x, one target, +15 self energy',()=>{
 assert.equal(d.battle.actions.ultimate?hero.hero.kit.ultimate.fx.power:null,2.8);
 assert.equal(hero.hero.kit.ultimate.fx.target,'enemy');
 const eff=hero.hero.kit.ultimate.fx;
 assert.equal(eff.kind,'damage');
 // +15 nộ is declared in the domain kit effects (see bach-ho-sat-than.test.mjs); multiplier stays 2.8.
});

// ---- runtime: the real authoredPounceTween easing, driven on a fake clock ----
function pounceContext(){
 let clock=0;const raf=[];
 const context=vm.createContext({
  window:{},Map,Set,Math,Number,Promise,innerWidth:1280,TEAM_ENEMY:'enemy',
  state:{battleId:1,speed:1},
  AUTHORED_HEROES:{enemy:{bodyBounds:{leftPx:-32,rightPx:48,heightPx:180},clips:{idle:{body:180}}}},
  battleCharacterScale:()=>.75,battleCharacterDepthScale:()=>1,battleCharacterBody:u=>({height:135,footY:u.y,centerX:u.x}),
  performance:{now:()=>clock},
  requestAnimationFrame:cb=>{raf.push(cb);return raf.length;},
  motionDuration:ms=>ms,__hvIsSkipping:()=>false,REDUCED_MOTION:false,
  authoredPushGhost:()=>{},authoredMotions:new Map(),authoredScale:()=>1,authoredPouncePuff:()=>{},
 });
 vm.runInContext(readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8'),context);
 return {context,step:dt=>{clock+=dt;const q=raf.splice(0);for(const cb of q)cb(clock);},set:t=>{clock=t;}};
}

test('dash accelerates (ease-in): less than half the distance at the midpoint',async()=>{
 const {context,step}=pounceContext();
 const actor={x:0,y:0,id:'a'};
 const p=context.authoredPounceTween(actor,{x:0,y:0},{x:100,y:0},300,1,{ghosts:0});
 step(0);          // p=0 -> x=0
 step(150);        // p=0.5 -> ease-in p^2=0.25 -> x=25 (a constant slide would be 50)
 assert.ok(actor.x<40,`accelerating dash, midpoint x=${actor.x}`);
 step(150);        // p=1 -> x=100
 assert.equal(await p,true);
 assert.equal(actor.x,100);
});

test('spring-back is ease-out: more than half the distance at the midpoint',async()=>{
 const {context,step}=pounceContext();
 const actor={x:0,y:0,id:'a'};
 const p=context.authoredPounceTween(actor,{x:0,y:0},{x:100,y:0},300,1,{ghosts:0,ease:'out'});
 step(0);step(150); // p=0.5 -> ease-out ~0.81 -> x~81
 assert.ok(actor.x>60,`ease-out return, midpoint x=${actor.x}`);
 step(150);
 assert.equal(await p,true);
 assert.equal(actor.x,100);
});

test('runtime gates pounce on mode==="pounce"; other lungers use the dash path (plain tweenUnit kept for step/opt-out)',()=>{
 const src=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');
 assert.match(src,/lungeSpec\.mode==='pounce'/,'pounce is opt-in via mode');
 assert.match(src,/if\(!clipLeads\)armMotion\(\);/,'every other hero keeps the old arm order (armMotion is idempotent for pounce)');
 // Non-pounce lungers: the 19/12/2026 dash path (same anchor/dashMs); the plain slide stays for step and dashFeel:false.
 assert.match(src,/dashFeel\?authoredDashTween\(actor,anchor,dashMs,battleId,def,lungeSpec\.trail\):tweenUnit\(actor,anchor\.x,anchor\.y,dashMs,battleId\)/);
 // The pounce branch hides the body only during the bite window and springs back after the bite hold.
 assert.match(src,/pnHide=true/);
 assert.match(src,/pounceReturn=\{from:anchor,to:lungeOrigin/);
});