// Cú lướt có lực (owner 19/12/2026, reference video "cách làm cú lướt nhanh và mạnh hơn"): generic lunges and the
// NYX blink get stretch/lean, colour flash + ring, short afterimages, dust/floor streaks, a tapered slash and a hard
// stop with a spring back. Covers: same endpoint and duration (timing/damage untouched), ease-out front-loaded
// speed, the pose curve, never-white colours, the blink hooks, opt-outs and reduced motion.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {loadAuthoredHeroes,battleDescriptor} from '../scripts/authored-hero-install.mjs';
const src=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');

function dashContext(extra={}){
 let clock=0;const raf=[],ghosts=[];
 const context=vm.createContext({
  window:{},Map,Set,Math,Number,String,Promise,innerWidth:1280,TEAM_ENEMY:'enemy',
  state:{battleId:1,speed:1},AUTHORED_HEROES:{},
  battleCharacterBody:u=>({height:135,footY:u.y,centerX:u.x}),
  performance:{now:()=>clock},
  requestAnimationFrame:cb=>{raf.push(cb);return raf.length;},
  motionDuration:ms=>ms,__hvIsSkipping:()=>false,REDUCED_MOTION:false,
  authoredMotions:new Map(),authoredScale:()=>1,...extra
 });
 vm.runInContext(src,context);
 context.authoredPushGhost=(u,g)=>ghosts.push(g);
 return {context,ghosts,step:dt=>{clock+=dt;const q=raf.splice(0);for(const cb of q)cb(clock);}};
}
const DEF={col:'#b44fd6'};

test('dash lands on the same anchor in the same dashMs, with a hard (ease-out) start',async()=>{
 const {context,step,ghosts}=dashContext();
 const actor={x:0,y:300,id:'a',team:'player'};
 const p=context.authoredDashTween(actor,{x:200,y:300},240,1,DEF);
 step(0);step(60); // p=.25 -> ease-out cubic .58 (the old ease-in-out slide was at .125)
 assert.ok(actor.x>100,`fast leave, x=${actor.x}`);
 step(60);step(60);step(60);
 assert.equal(await p,true);
 assert.equal(actor.x,200);assert.equal(actor.y,300);
 assert.ok(ghosts.length>=2&&ghosts.length<=3,'a few short afterimages along the path');
 for(const g of ghosts){assert.ok(g.ms<=160&&g.alpha<=0.35,'afterimages are faint and fade fast');assert.equal(g.tint,'#b44fd6','tinted with the hero colour');}
});

test('pose: stretch + forward lean on the first frame, narrow/tall squash on the stop, back to normal',async()=>{
 const {context,step}=dashContext();
 const actor={x:0,y:300,id:'a',team:'player'};
 const p=context.authoredDashTween(actor,{x:200,y:300},240,1,DEF);
 const t0=context.authoredDashTransform(actor,0,'idle',0);
 assert.ok(t0.sx>1.15&&t0.sy<0.9,'stretched along the dash');
 assert.ok(t0.sk<0,'forward lean for a rightward dash (negative x-skew tilts the head forward)');
 assert.ok(t0.flash>0&&t0.flash<=0.4,'short colour flash, not a full-strength fill');
 for(let i=0;i<5;i++)step(60);
 await p;
 const s=context.authoredDashTransform(actor,240,'idle',0);
 assert.ok(s.sx<0.9&&s.sy>1.08,'hard stop squashes narrow and tall');
 assert.equal(context.authoredDashTransform(actor,240+400,'idle',0),null,'spring settles and the pose clears');
});

test('every dash colour is the hero hue, capped below white',()=>{
 const {context}=dashContext();
 for(const h of loadAuthoredHeroes(process.cwd())){
  // the runtime gets the battle descriptor, not hero.json: it must carry the hero's own colour
  const d=battleDescriptor(h);
  if(h.hero.host?.col)assert.equal(d.col,h.hero.host.col,h.hero.slug+' descriptor carries host.col');
  for(const lift of [0,0.42,1]){
   const c=context.authoredDashTint(d,lift);
   assert.ok(Math.max(c.r,c.g,c.b)<=235,`${h.hero.slug} lift ${lift} -> ${c.hex}`);
   assert.ok(Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b)>=12,`${h.hero.slug} keeps a hue (${c.hex})`);
  }
 }
 assert.doesNotMatch(src.slice(src.indexOf('// ---- Cú lướt'),src.indexOf('function drawAuthoredHero(')),/#fff|255,255,255|'white'/i);
});

test('battle changed mid-dash resolves false and clears the pose',async()=>{
 const {context,step}=dashContext();
 const actor={x:0,y:300,id:'a',team:'player'};
 const p=context.authoredDashTween(actor,{x:200,y:300},240,1,DEF);
 step(0);context.state.battleId=2;step(16);
 assert.equal(await p,false);
 assert.equal(context.authoredDashPose.has('a'),false);
});

test('reduced motion: instant move, no pose, no particles',async()=>{
 const {context}=dashContext({REDUCED_MOTION:true});
 const actor={x:0,y:300,id:'a',team:'player'};
 assert.equal(await context.authoredDashTween(actor,{x:200,y:300},240,1,DEF),true);
 assert.equal(actor.x,200);
 assert.equal(context.authoredDashPose.size,0);assert.equal(context.authoredDashFx.length,0);
});

test('wiring: generic lunges use the dash, step mode and dashFeel:false keep the plain slide, NYX blink hooks in',()=>{
 assert.match(src,/const dashFeel=lungeSpec\.mode!=='step'&&lungeSpec\.dashFeel!==false;/);
 assert.match(src,/authoredDashBlinkOut\(actor,def,info\.blink\.outPos,info\.blink\.anchor\);/);
 assert.match(src,/bl\.arrivedAt=performance\.now\(\);authoredDashBlinkIn\(/);
 assert.match(src,/drawAuthoredDashLayer\(ctx\);/);
 // The pounce path (Bạch Hổ) is a different branch and never reaches authoredDashTween.
 const pounce=src.slice(src.indexOf('if(pounceSpec){\n    abortHome=homeSlot;'),src.indexOf('const dashMs=Math.max(120'));
 assert.doesNotMatch(pounce,/authoredDashTween/);
});

test('NYX blink: ring + dust at the spot she leaves, slash to the arrival and a hard stop there',()=>{
 const {context}=dashContext();
 const actor={x:100,y:300,id:'n',team:'player'};
 context.authoredDashBlinkOut(actor,DEF,{x:100,y:300},{x:600,y:300});
 assert.ok(context.authoredDashFx.some(f=>f.kind==='ring'&&f.x===100));
 actor.x=600;
 context.authoredDashBlinkIn(actor,DEF,{x:100,y:300},{x:600,y:300});
 const sl=context.authoredDashFx.find(f=>f.kind==='slash');
 assert.ok(sl&&sl.x0===100&&sl.end.x===600,'slash from the origin to where she appears');
 assert.ok(context.authoredDashTransform(actor,0,'ultimate',0).sx<0.9,'stop squash on arrival');
});
