// Đòn đánh thường có lực (owner 19/12/2026 "e chuyển qua rà soát làm atk có lực hơn"): a basic hit now holds the frame
// for a beat (last hit only, with a gap), pushes the victim away and lights it in the attacker's colour, jolts the
// camera along the blow, and drives the melee attacker into the blow (ranged: a kick back on release). Covers: the
// beat per hit, weight from the hero's own impact.shake, the opt-out, speed scaling, never-white colours, the push
// curve settling at zero, the ultimate knock never cut short, reduced motion, and that hero data is untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {loadAuthoredHeroes,battleDescriptor} from '../scripts/authored-hero-install.mjs';
const src=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');

function ctx(extra={}){
 let clock=1000;const anims=[];
 const units=new Map();
 const context=vm.createContext({
  window:{},Map,Set,Math,Number,String,Promise,Object,Array,innerWidth:1280,TEAM_ENEMY:'enemy',
  state:{battleId:1,speed:1},AUTHORED_HEROES:{x:{}},battleHitStopUntil:0,
  battleCharacterBody:u=>({height:135,footY:u.y,centerX:u.x}),
  performance:{now:()=>clock},requestAnimationFrame:()=>0,
  document:{querySelector:()=>({animate:(fr,o)=>anims.push({fr,o})})},
  motionDuration:ms=>ms,__hvIsSkipping:()=>false,REDUCED_MOTION:false,
  authoredMotions:new Map(),authoredScale:()=>1,...extra
 });
 vm.runInContext(src,context);
 context.getUnit=id=>units.get(id);
 context.isAuthoredHero=u=>!!u&&!u.legacy;
 return {context,anims,units,tick:dt=>{clock+=dt;},now:()=>clock};
}
const MELEE={clip:'basic',release:900,hits:[1300],lunge:{dashMs:240},impact:{shake:4}};
const RANGED={clip:'basic',release:900,hits:[1500],impact:{shake:4}};

test('beat: only the last hit holds, earlier hits are lighter, weight follows impact.shake',()=>{
 const {context}=ctx();
 const multi={...MELEE,hits:[900,1100,1300]};
 const b0=context.authoredBasicBeat(multi,0,1),b2=context.authoredBasicBeat(multi,2,1);
 assert.equal(b0.hold,0,'no hold before the last hit');
 assert.ok(b2.hold>=60&&b2.hold<=100,`last hit holds a beat, got ${b2.hold}`);
 assert.ok(b0.knock<b2.knock&&b0.jolt<b2.jolt,'earlier hits push and jolt less');
 const heavy=context.authoredBasicBeat({...MELEE,impact:{shake:7}},0,1),norm=context.authoredBasicBeat(MELEE,0,1);
 assert.ok(heavy.knock>norm.knock&&heavy.hold>norm.hold,'a heavy hero (shake 7) hits harder');
 assert.equal(norm.jolt,5,'the camera follows the hero\'s own shake px (x1.25 along the blow)');
 assert.ok(context.authoredBasicBeat(RANGED,0,1).hold<norm.hold,'ranged holds shorter than melee');
 assert.equal(context.authoredBasicBeat(RANGED,0,1).push,0,'ranged has no drive into the blow');
});

test('beat: opt-out, no jolt without impact.shake or with an own quake, shorter hold at x2/x3',()=>{
 const {context}=ctx();
 assert.equal(context.authoredBasicBeat({...MELEE,feel:false},0,1),null);
 assert.equal(context.authoredBasicBeat({...MELEE,impact:null},0,1).jolt,0,'no shake before, no shake now');
 assert.equal(context.authoredBasicBeat({...MELEE,quake:{hit:0}},0,1).jolt,0,'Hoả Tinh Lân keeps her own quake');
 const h1=context.authoredBasicBeat(MELEE,0,1).hold,h3=context.authoredBasicBeat(MELEE,0,3).hold;
 assert.ok(h3<h1&&h3>=40,`x3 still reads (${h3}ms) but shorter than x1 (${h1}ms)`);
 assert.equal(context.authoredBasicBeat({...MELEE,feel:{hold:20}},0,1).hold,20,'per-hero override');
});

test('impact: victim pushed away + attacker colour, hit-stop with a gap, directional jolt, attacker drive',()=>{
 const {context,anims,units,tick,now}=ctx();
 const actor={id:'a',x:100,y:300,team:'player',hp:10},foe={id:'f',x:300,y:300,team:'enemy',hp:10};
 units.set('a',actor);units.set('f',foe);
 const info={actor,def:{col:'#ffffff'},spec:MELEE,targets:['f'],plan:[{targets:['f']}]};
 const b=context.authoredBasicBeat(MELEE,0,1);
 context.authoredBasicImpact(info,b);
 const k=context.authoredFeel.knocks.get('f');
 assert.ok(k&&k.dir===1&&k.knock>0&&k.delay===b.hold,'pushed right, starting after the hold');
 assert.ok(/^#[0-9a-f]{6}$/.test(k.color)&&k.color.slice(1).match(/../g).every(c=>parseInt(c,16)<=235),'flash is never white, even for a white hero colour');
 assert.equal(context.battleHitStopUntil,now()+b.hold);
 assert.equal(anims.length,1);assert.ok(parseFloat(anims[0].fr[1].transform.match(/translate\(([-\d.]+)/)[1])>0,'first jolt goes along the blow');
 // drive: out, then back to zero
 tick(b.hold+b.pushMs);assert.ok(context.authoredBasicPushOffset(actor,now())>0,'attacker leans into the blow');
 tick(b.pushBackMs+5);assert.equal(context.authoredBasicPushOffset(actor,now()),0,'and settles home');
 // a second hit right after: no second hold (gap)
 const until=context.battleHitStopUntil;tick(-b.pushBackMs-b.pushMs-b.hold+40);
 context.authoredBasicImpact(info,b);assert.equal(context.battleHitStopUntil,until,'holds never chain');
});

test('impact never cuts an ultimate knock short, skips legacy bodies, reduced motion keeps only the flash',()=>{
 const {context,units,now}=ctx();
 const actor={id:'a',x:100,y:300,team:'player',hp:10},foe={id:'f',x:300,y:300,team:'enemy',hp:10},old={id:'o',x:320,y:300,team:'enemy',hp:10,legacy:true};
 units.set('a',actor);units.set('f',foe);units.set('o',old);
 const ult={at:now(),delay:0,knockMs:150,recoverMs:420,battleId:1,knock:30};
 context.authoredFeel.knocks.set('f',ult);
 context.authoredBasicImpact({actor,def:{col:'#c04040'},spec:MELEE,targets:['f','o'],plan:[{targets:['f','o']}]},context.authoredBasicBeat(MELEE,0,1));
 assert.equal(context.authoredFeel.knocks.get('f'),ult);
 assert.equal(context.authoredFeel.knocks.has('o'),false);
 const r=ctx({REDUCED_MOTION:true});r.units.set('a',actor);r.units.set('f',foe);
 r.context.authoredBasicImpact({actor,def:{col:'#c04040'},spec:MELEE,targets:['f'],plan:[{targets:['f']}]},r.context.authoredBasicBeat(MELEE,0,1));
 assert.equal(r.context.battleHitStopUntil,0);assert.equal(r.anims.length,0);assert.equal(r.context.authoredBasicPush.size,0);
 assert.ok(r.context.authoredFeel.knocks.get('f').flash>0,'the colour flash still reads');
});

test('ranged: a small kick back on release, away from the target',()=>{
 const {context,units,tick,now}=ctx();
 const actor={id:'a',x:500,y:300,team:'enemy',hp:10},foe={id:'f',x:100,y:300,team:'player',hp:10};
 units.set('a',actor);units.set('f',foe);
 context.authoredBasicRelease({actor,spec:RANGED,targets:['f']});
 tick(55);const dx=context.authoredBasicPushOffset(actor,now());
 assert.ok(dx>0&&dx<10,`kicks right (away from a foe on the left), ${dx}px`);
 context.authoredBasicRelease({actor,spec:MELEE,targets:['f']});
 assert.equal(context.authoredBasicPush.get('a').dir,1,'melee release does not overwrite');
});

test('wiring: basic hits go through the feel, the generic jolt steps aside, battle.html in sync',()=>{
 assert.match(src,/const basicBeat=kind==='basic'\?authoredBasicBeat\(spec,hit,state\.speed\):null;/);
 assert.match(src,/const jolt=basicBeat\?0:lap\?lap\.shake/);
 assert.match(src,/if\(basicBeat\)authoredBasicImpact\(info,basicBeat\);/);
 assert.match(src,/if\(kind==='basic'\)authoredBasicRelease\(info\);/);
 assert.doesNotMatch(src.slice(src.indexOf('var AUTHORED_BASIC_FEEL'),src.indexOf('function authoredBasicPushOffset')),/ctx\.filter|shadowBlur|#fff\b|#ffffff/);
 const fb=readFileSync('src/runtime/battle-hit-feedback.js','utf8');
 assert.ok(readFileSync('battle.html','utf8').includes(fb),'battle.html carries the same hit feedback runtime');
 assert.match(fb,/authoredBasicPushOffset\(unit,time\)/,'the shadow follows the pushed body');
 assert.equal(execFileSync('node',['scripts/hero/resync-authored-runtime.mjs','--check'],{encoding:'utf8'}).trim(),'IN SYNC');
});

test('every hero: basic hits, damage data and opt-outs stay as authored',()=>{
 const {context}=ctx();
 for(const h of loadAuthoredHeroes(process.cwd())){
  const b=h.hero.battle?.actions?.basic;if(!b||!Array.isArray(b.hits))continue;
  for(let i=0;i<b.hits.length;i++){
   const beat=context.authoredBasicBeat(b,i,1);if(!beat)continue;
   assert.ok(beat.hold<=110&&beat.knock<=.3&&beat.jolt<=10,`${h.hero.slug} hit ${i} stays a basic, not an ulti`);
  }
  assert.match(String(battleDescriptor(h).col||''),/^#[0-9a-fA-F]{6}$/,`${h.hero.slug} flashes in its own colour`);
 }
});

test('the victim reads as hit, not as a dodge: shudder in the hold, flinch pose, full flash, then settles',()=>{
 const {context,units,tick,now}=ctx();
 const actor={id:'a',x:100,y:300,team:'player',hp:10},foe={id:'f',x:300,y:300,team:'enemy',hp:10};
 units.set('a',actor);units.set('f',foe);
 const b=context.authoredBasicBeat(MELEE,0,1);
 context.authoredBasicImpact({actor,def:{col:'#c04040'},spec:MELEE,targets:['f'],plan:[{targets:['f']}]},b);
 // during the hit-stop the render clock is frozen at the hit, the real clock runs
 const frozen=now(),xs=[];
 for(let i=0;i<4;i++){tick(22);xs.push(context.authoredFeelKnock(foe,frozen).dx);}
 assert.ok(xs.some(v=>v>0)&&xs.some(v=>v<0),`shudders on the spot while the frame holds: ${xs.map(v=>v.toFixed(1))}`);
 const k=context.authoredFeelKnock(foe,frozen);
 assert.ok(k.sy<0.95&&k.sx>1.02,'squashed down by the blow');
 assert.ok(k.sk<0,'head thrown back away from an attacker on the left (negative x-skew tilts the top right)');
 assert.equal(k.flash,b.flash,'flash at full strength through the freeze');
 tick(800);assert.equal(context.authoredFeelKnock(foe,now()),null,'reaction ends and clears');
 // an ultimate knock keeps its old shape (no pose)
 context.authoredFeel.knocks.set('f',{at:now(),delay:0,knockMs:150,recoverMs:420,battleId:1,knock:30,dir:1,h:135,flash:0,flashMs:140});
 tick(10);assert.equal(context.authoredFeelKnock(foe,now()).sx,undefined);
});

test('Cốt Luân fights her new painted attack (owner 24/12/2026 picked "Nhào Lộn Nghiền Bánh" over the 20/12 wheel throw); Thổ A keeps his step', () => {
  const read = s => JSON.parse(readFileSync(`assets/characters/${s}/hero.json`, 'utf8')).battle.actions.basic;
  const cl = read('cot-luan-thiet-nu');
  assert.equal(cl.lunge, undefined, 'the scene moves her, no second dash'); assert.equal(cl.projectile, undefined, 'no wheel is thrown');
  assert.ok(cl.scene, 'painted scene'); assert.equal(cl.hits.length, 1, 'still one blow');
  assert.ok(read('tho-a').lunge, 'Thổ A unchanged (owner: "Thổ A thì giữ yên")');
});

test('legacy-runtime attackers (no hero.json action) get the same basic beat from the S+ damage event', () => {
 const {context,anims,units,tick,now}=ctx();
 context.authoredSpeed=()=>1;context.authoredDashKick=()=>{};
 const be={id:'be',x:280,y:300,team:'player',hp:10,legacy:true},foe={id:'f',x:300,y:300,team:'enemy',hp:10},far={id:'g',x:900,y:300,team:'enemy',hp:10};
 for(const u of [be,foe,far])units.set(u.id,u);
 const hit=(src,t,extra={})=>context.authoredLegacyBasicHit({type:'damage',action:'basic',...extra},src,t);
 const b=hit(be,foe);
 assert.ok(b&&b.melee&&b.hold>0&&b.jolt>0,'melee beat: hold and jolt');
 assert.ok(context.battleHitStopUntil>now(),'hit-stop');assert.equal(anims.length,1,'directional jolt');
 assert.ok(context.authoredFeel.knocks.get('f')?.basic,'the authored victim is knocked and flinches');
 assert.equal(context.authoredBasicPush.get('be'),undefined,'the legacy body is not pushed (its own draw path)');
 assert.equal(hit(be,foe),null,'one beat per swing');
 tick(500);
 assert.equal(hit(be,far).melee,false,'far victim: ranged values');
 tick(500);
 for(const x of [{dot:true},{reflection:true},{secondary:true},{action:'ultimate'}])assert.equal(hit(be,foe,x),null,JSON.stringify(x));
 assert.equal(hit({...be,legacy:false},foe),null,'authored attackers keep their own path');
 assert.equal(hit(be,{...foe,team:'player'}),null,'no beat on an ally');
 assert.match(src,/authoredLegacyBasicHit\(event,source,target\);\n if\(!isAuthoredHero\(target\)\)return;/,'wired before the authored-victim gate');
});
