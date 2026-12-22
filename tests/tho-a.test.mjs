// Thổ A — contract every authored hero keeps, plus this hero's own mechanics.
// Mapping (owner, 29/11/2026): idle=clip-4, run=clip-3, hit=clip-5, die=clip-1 (từ lúc ngã),
// atk=clip-10 (3 mũi giáo), ulti=clip-8 (đến lúc khuỵu gối) + VFX khiên clip-6 (lật ngang).
// Owner spec update 30/11/2026: basic = 3 javelins, each 4% target max HP true damage (12% total,
// armour ignored). Ultimate = shield only (12% Thổ A max HP, 2 turns) on the 3 allied front row,
// NO MORE enemy damage.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const visual=JSON.parse(readFileSync(new URL('../assets/characters/tho-a/hero.json',import.meta.url),'utf8')).battle;
test('Thổ A presentation: one jump hover and white shields on the front line',()=>{
 const b=visual.actions.basic,u=visual.actions.ultimate;
 assert.equal(b.hover.height,2);assert.equal(b.hover.lastFrame,10);
 assert.equal(b.release,b.hits[0]-b.projectile.flight);
 assert.ok(b.lunge.distanceBodies>b.projectile.from[0]);
 // Owner 2026-11-30: the VFX javelin must match the length of the spear she actually holds and
 // start overlapping the one already drawn into her ATK departure frame (afterReleaseFrame),
 // not a separate oversized duplicate. Locked to the hand-measured calibration (screen-space
 // comparison against the embedded departure spear in basic-0-c64b1921.webp frame 11).
 assert.equal(b.projectile.scale,0.45,'javelin is calibrated against the held spear in battle footage');
 assert.ok(b.projectile.from[0]<0.5&&b.projectile.from[1]<0.5,'origin anchored near the hand, not a body-center offset');
 assert.equal(b.projectile.vfx,'vfx-basic-javelin');assert.equal(b.impact.vfx,'vfx-ultimate');
 assert.equal(u.persistentShield.vfx,'vfx-passive');assert.equal(u.persistentShield.bottom,275);
 assert.ok((u.recovery-1333)/(visual.tempo.ultimate||1)>=1500);
});
test('Thổ A: authored renderer holds crouch final frame 1.5 seconds at normal speed',()=>{
 const src=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');
 const fn=src.slice(src.indexOf('function authoredBodyFrame('),src.indexOf('// A melee hero walks'));
 const frame=vm.runInNewContext(fn+';authoredBodyFrame');
 const def={battle:visual,clips:{ultimate:{frames:18,durationMs:1333}}};
 assert.equal(frame(def,{kind:'ultimate'},1333),17);
 assert.equal(frame(def,{kind:'ultimate'},1333+1500*visual.tempo.ultimate-1),17);
 assert.ok(visual.actions.ultimate.recovery>=1333+1500*visual.tempo.ultimate);
 const b=visual.actions.basic;def.clips.basic={frames:18,durationMs:6037};
 assert.ok(Math.abs(b.release-11*6037/18)<1,'release matches first detached-spear frame');
 assert.equal(frame(def,{kind:'basic'},b.release-1),10);
 assert.equal(frame(def,{kind:'basic'},b.release),11);
 assert.equal(b.hover.afterReleaseClipRight,300);
});
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const hits=(e,src,tgt,action)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===src&&x.targetId===tgt&&x.action===action&&!x.secondary);

test('Thổ A: registered as an S+ extra and resolvable by key / slug',()=>{
  assert.ok(SPLUS_EXTRA_BY_ID.hero_splus_tho_a);
  for(const alias of ['tho_a','tho-a','hero_splus_tho_a'])assert.equal(resolveSplusExtraId(alias),'hero_splus_tho_a',alias);
});

test('Thổ A basic: three javelins, all on the chosen target',()=>{
  const e=make([H('tho_a',1,0),H('a',2,0),H('b',2,1)]);
  e.act('1:tho_a','basic','2:a');
  assert.equal(hits(e,'1:tho_a','2:a','basic').length,3);
  assert.equal(hits(e,'1:tho_a','2:b','basic').length,0);
});

test('Thổ A basic: each javelin is true damage = 2.5% of target max HP (armour ignored), 7.5% total',()=>{
  const e=make([H('tho_a',1,0),H('a',2,0,{hp:9e5,maxHp:9e5,def:5000})]);
  e.act('1:tho_a','basic','2:a');
  const hs=hits(e,'1:tho_a','2:a','basic');
  assert.equal(hs.length,3);
  for(const h of hs)assert.equal(Math.round(h.amount),22500,'900000 * 2.5%');
  const total=hs.reduce((s,x)=>s+(Number(x.amount)||0),0);
  assert.equal(Math.round(total),67500,'900000 * 7.5%');
});

test('Thổ A shield renderer: aura only while the ally stands idle on its slot, for every renderer type',()=>{
 const src=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');
 const section=src.slice(src.indexOf('function authoredShieldShownAtIdleSlot('),src.indexOf('// QA probe (read-only)'));
 const def={battle:visual,clips:{'vfx-passive':{cellH:300,foot:150}}};
 const owner={id:'owner'};
 // Three shielded allies, one per renderer family the battle can use: authored hero.json,
 // source-body atlas, dedicated runtime (Tịch Đạo-style overlay flag).
 const mk=(id,extra={})=>({id,hp:100,team:1,x:100,y:300,state:'idle',homeAnchor:{x:100,y:300},statuses:[{type:'shieldLayer',sourceId:'owner',shieldRemaining:10}],...extra});
 const allies=[mk('authored'),mk('source-body',{sourceId:'hero_splus_kim_o'}),mk('runtime',{_tichDaoAction:{action:'basic'}})];
 let draws=0;const ctx={save(){},restore(){},filter:''};
 const scope={units:allies,getUnit:id=>id==='owner'?owner:null,authoredDef:()=>def,authoredBodyHeight:()=>100,authoredFacing:()=>1,authoredSprite:()=>{draws++},authoredBursts:[],authoredActions:[],authoredMotions:new Map(),performance:{now:()=>Date.now()},window:{},state:{battleId:1}};
 const draw=vm.runInNewContext(section+';drawAuthoredHeroVfx',scope);
 // Only the two standing, idle allies paint; the runtime-flagged one is mid-action.
 draw(ctx,0);assert.equal(draws,2);
 // Every action state hides the aura again (owner 2026-12-01: it must not ride along with the attacker).
 for(const st of ['attack','ultimate','skill1','run','knockdown']){
  allies[0].state=st;allies[1].state=st;draw(ctx,0);assert.equal(draws,2,`hidden during ${st}`);
 }
 // A hit is a flinch on the same slot, not an action away from it: the aura stays.
 allies[0].state='hurt';allies[1].state='hurt';draw(ctx,0);assert.equal(draws,4,'a flinch keeps the aura');
 allies[0].state='idle';allies[1].state='idle';
 // Lunge tween: the body has left the slot before unit.state switches to attack.
 allies[0].x=150;draw(ctx,0);assert.equal(draws,5,'hidden while displaced from homeAnchor');
 allies[0].x=100;draw(ctx,0);assert.equal(draws,7);
 // A running authored action clip hides; a stale entry left by an interrupted action never sticks.
 scope.authoredMotions.set('authored',{kind:'basic',start:Date.now(),speed:1,duration:5000});
 draw(ctx,0);assert.equal(draws,8,'active action clip hides the aura');
 scope.authoredMotions.set('authored',{kind:'basic',start:Date.now()-60000,speed:1,duration:5000});
 draw(ctx,0);assert.equal(draws,10,'expired motion entry never sticks the aura off');
 scope.authoredMotions.set('authored',{kind:'hit',start:Date.now(),speed:1,duration:5000});
 draw(ctx,0);assert.equal(draws,12,'hit flinch keeps the aura');
 scope.authoredMotions.clear();draw(ctx,0);assert.equal(draws,14);
 // Mechanics untouched: expire the layer and the aura disappears with it.
 for(const a of allies)a.statuses[0].shieldRemaining=0;
 draw(ctx,0);assert.equal(draws,14);
 for(const a of allies)a.statuses=[];
 draw(ctx,0);assert.equal(draws,14);
 assert.equal(scope.window.__HV_SHIELD_PAINTS,draws,'the QA paint counter matches real shield sprites drawn');
});

test('Thổ A shield follows real layer lifecycle without locking ally actions',()=>{
 const e=make([H('tho_a',1,0),H('bach_dien',1,1),H('f1',2,0)]);
 assert.equal(e.act('1:tho_a','ultimate','2:f1').ok,true);
 const ally=e.unit('1:bach_dien');const layer=()=>ally.statuses.find(s=>s.type==='shieldLayer'&&s.sourceId==='1:tho_a'&&s.shieldRemaining>0);
 assert.ok(layer());assert.equal(layer().expiresRound,3);
 assert.equal(e.act('1:bach_dien','basic','2:f1').ok,true);assert.ok(layer());
 assert.equal(e.act('1:bach_dien','ultimate','2:f1').ok,true);assert.ok(layer());
 e.beginRound(2);assert.ok(layer());
 e.beginRound(3);assert.equal(layer(),undefined);
});

// Owner 15/12/2026: the ultimate is now the ATK javelin throw turned into four volleys on every enemy
// (2.5%, 1.5% + 1.5%, 2.5%, 4% true damage = 12%), and the same front-row shield lands with the first javelin.
test('Thổ A ultimate: four javelin volleys deal 7.2% true damage to every enemy and none to allies',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1),H('f1',2,0),H('f2',2,1),H('b1',2,3)]);
  e.act('1:tho_a','ultimate','2:f1');
  const dmg=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:tho_a'&&!x.reflection);
  for(const id of ['2:f1','2:f2','2:b1']){
    const mine=dmg.filter(x=>x.targetId===id);
    assert.equal(mine.length,5,id+': five javelin hits');
    assert.ok(mine.every(x=>x.damageType==='true'&&x.action==='ultimate'),id+': true damage from the ultimate');
    assert.equal(Math.round(mine.reduce((n,x)=>n+x.amount,0)),Math.round(1e6*0.072),id+': 7.2% of max HP in total');
  }
  assert.ok(!dmg.some(x=>x.targetId.startsWith('1:')),'never an ally');
  const shields=e.events.filter(x=>x.type==='shield'&&x.sourceId==='1:tho_a');
  assert.equal(new Set(shields.map(x=>x.targetId)).size,shields.length,'each front ally shielded once per cast');
});

test('Thổ A ultimate presentation: ATK clip, four volleys, every hit index thrown, no portrait cut-in',()=>{
  const u=visual.actions.ultimate,v=u.volley;
  assert.equal(u.clip,'basic','the ultimate is built from the ATK clip');
  assert.equal(u.cinematic.cutin,undefined);
  assert.deepEqual(v.waves.map(w=>w.pattern),['fan','twin','rain','giant']);
  const idx=v.waves.flatMap(w=>[w.hit,w.ghost?.hit]).filter(Number.isInteger).sort();
  assert.deepEqual(idx,[0,1,2,3,4],'every hit index has a javelin');
  for(let i=1;i<v.frames.length;i++)assert.ok(v.frames[i][0]>v.frames[i-1][0],'frame schedule is ordered');
  assert.ok(v.waves.every(w=>w.throw>=u.release),'nothing is thrown before release');
  assert.ok(u.vfxEnd>=u.hits.at(-1)+600,'the giant spear splash has time to finish');
});

test('Thổ A ultimate: shield 5% of own max HP on the 3 allied front row, not the enemy',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1),H('back',1,3),H('f1',2,0)]);
  e.act('1:tho_a','ultimate','2:f1');
  const shields=e.events.filter(x=>x.type==='shield'&&x.sourceId==='1:tho_a');
  const targets=shields.map(x=>x.targetId);
  assert.ok(targets.includes('1:tho_a'),'self shielded');
  assert.ok(targets.includes('1:ally'),'front-row ally shielded');
  assert.ok(!targets.includes('1:back'),'back row not shielded');
  assert.ok(!targets.includes('2:f1'),'enemy never shielded/targeted');
  assert.equal(Math.round(shields[0].amount),50000,'5% of 1e6 max HP');
});

// Balance 22/12/2026: reflect 8% (was 30%) of mitigated damage absorbed by shields plus actual HP loss,
// including the hit that breaks the layer. Reflections are secondary and cannot recurse.
test('Thổ A shield reflect: 8% of the HP damage actually taken bounces to the attacker',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1,{hp:1e5,maxHp:1e5}),H('enemy',2,0,{hp:1e5,maxHp:1e5})]);
  e.act('1:tho_a','ultimate','2:enemy');
  // bypassShield so the reflect basis under test is isolated from shield-absorption math
  // (covered separately below); dealt is then exactly the raw amount.
  const dealt=e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true,bypassShield:true});
  assert.equal(dealt,1000,'bypassShield: the full amount lands on HP');
  const reflected=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.targetId==='2:enemy'&&x.reflection);
  assert.equal(reflected.length,1);
  assert.equal(Math.round(reflected[0].amount),80,'8% of the 1000 HP actually taken');
});

test('Thổ A shield reflect: targets the attacker only, never a third party',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1,{hp:1e5,maxHp:1e5}),H('enemy',2,0,{hp:1e5,maxHp:1e5}),H('bystander',2,1,{hp:1e5,maxHp:1e5})]);
  e.act('1:tho_a','ultimate','2:enemy');
  e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true,bypassShield:true});
  const reflected=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.reflection);
  assert.equal(reflected.length,1);
  assert.equal(reflected[0].targetId,'2:enemy');
  assert.ok(!e.events.some(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.targetId==='2:bystander'));
});

test('Thổ A shield reflect: requires an active Thổ A shield (no shield => no reflect)',()=>{
  const e=make([H('ally',1,1,{hp:1e5,maxHp:1e5}),H('enemy',2,0,{hp:1e5,maxHp:1e5})]);
  e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true});
  assert.equal(e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.reflection).length,0,'no Thổ A shield present at all');
});

test('Thổ A shield reflect: a shieldLayer from a different source does not trigger it',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1,{hp:1e5,maxHp:1e5}),H('enemy',2,0,{hp:1e5,maxHp:1e5})]);
  e.shield('1:tho_a','1:ally',50000,{turns:2}); // layer sourced from tho_a id but let's also prove a non-tho_a source is inert
  const other=e.unit('1:ally');other.statuses.push({type:'shieldLayer',sourceId:'2:enemy',shieldRemaining:9999,turns:2,active:true});
  // Remove the real tho_a layer so only the foreign one remains active.
  other.statuses=other.statuses.filter(s=>!(s.type==='shieldLayer'&&s.sourceId==='1:tho_a'));
  e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true,bypassShield:true});
  assert.equal(e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.reflection).length,0,'shieldLayer not sourced from tho_a must not reflect');
});

test('Thổ A shield reflect: stops the instant the shield layer expires',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1,{hp:1e6,maxHp:1e6}),H('enemy',2,0,{hp:1e6,maxHp:1e6})]);
  e.act('1:tho_a','ultimate','2:enemy');
  e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true,bypassShield:true});
  assert.equal(e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.reflection).length,1,'reflects while the shield is up');
  const ally=e.unit('1:ally');
  const layer=ally.statuses.find(s=>s.type==='shieldLayer'&&s.sourceId==='1:tho_a');
  layer.shieldRemaining=0;ally.shield=0; // simulate the shield having just been fully absorbed/expired
  e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true,bypassShield:true});
  assert.equal(e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.reflection).length,1,'still only the one reflect from before the shield dropped');
});

test('Thổ A shield reflect: fully absorbed damage reflects 8 percent',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1,{hp:1e5,maxHp:1e5}),H('enemy',2,0,{hp:1e5,maxHp:1e5})]);
  e.act('1:tho_a','ultimate','2:enemy'); // shield = 5% of 1e6 = 50000, far more than the 1000 raw hit below
  const dealt=e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true});
  assert.equal(dealt,0,'the whole hit is absorbed by the shield, nothing reaches HP');
  const reflected=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.reflection);
  assert.equal(reflected.length,1);
  assert.equal(reflected[0].amount,80);
});

test('Thổ A shield reflect: applies per hit on a multi-hit action',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1,{hp:1e5,maxHp:1e5}),H('enemy',2,0,{hp:1e5,maxHp:1e5})]);
  e.act('1:tho_a','ultimate','2:enemy');
  // bypassShield so each test hit lands on HP directly (dealt=raw); shield-absorption itself is
  // covered by the dedicated "basis excludes the portion the shield itself absorbed" test above.
  for(let i=0;i<3;i++)e.damage('2:enemy','1:ally',{raw:200,type:'physical',forceHit:true,bypassShield:true});
  const reflected=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.targetId==='2:enemy'&&x.reflection);
  assert.equal(reflected.length,3,'each of the 3 hits reflects independently');
  for(const r of reflected)assert.equal(Math.round(r.amount),16,'8% of 200 per hit');
});

test('Thổ A shield reflect: the reflected hit cannot itself trigger a second reflection (no recursion)',()=>{
  // Shield both sides' front row so the attacker who gets hit by the reflect is ALSO under an
  // active tho_a shieldLayer — if reflect ever re-entered on the reflected hit, this would recurse.
  const e=make([H('tho_a',1,0),H('ally',1,1,{hp:1e5,maxHp:1e5}),H('tho_a2',2,0),H('enemy',2,1,{hp:1e5,maxHp:1e5})]);
  e.act('1:tho_a','ultimate','2:enemy');   // shields 1:ally (and tho_a's own front row)
  e.act('2:tho_a2','ultimate','1:ally');   // also shields 2:enemy (tho_a2's own front row) — both sides shielded now
  e.damage('2:enemy','1:ally',{raw:1000,type:'physical',forceHit:true,bypassShield:true});
  const fromAlly=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.reflection);
  const fromEnemyBack=e.events.filter(x=>x.type==='damage'&&x.sourceId==='2:enemy'&&x.targetId==='1:ally'&&x.reflection);
  assert.equal(fromAlly.length,1,'exactly one reflect off the original hit');
  assert.equal(fromEnemyBack.length,0,'the reflected hit itself never reflects again');
});

// The browser (dist/battle.html, QA fixture ?qaSplus42=) runs the folded S+ bundle, not splus-mechanics.mjs.
// Both copies must resolve the javelin ultimate identically, or the preview shows a cast that deals no damage.
test('Thổ A ultimate: folded browser bundle matches source mechanics hit for hit',()=>{
  const html=readFileSync(new URL('../src/ui/folded/splus-runtime-v1-head.html',import.meta.url),'utf8');
  const script=html.match(/<script id="splus42-runtime-v1">([\s\S]*?)<\/script>/)[1],context=vm.createContext({});vm.runInContext(script,context);
  const units=[H('tho_a',1,0),H('ally',1,1),H('back',1,3),H('f1',2,0),H('f2',2,1),H('b1',2,3)];
  const a=createSplusCombat({units:structuredClone(units),rng:()=>.5}),b=context.SPLUS42.create({units:structuredClone(units),rng:()=>.5});
  a.start();b.start();
  assert.equal(a.act('1:tho_a','ultimate','2:f1').ok,true);assert.equal(b.act('1:tho_a','ultimate','2:f1').ok,true);
  assert.equal(JSON.stringify(b.events),JSON.stringify(a.events));
  assert.equal(JSON.stringify(b.units),JSON.stringify(a.units));
  const hits=b.events.filter(x=>x.type==='damage'&&x.sourceId==='1:tho_a'&&x.targetId.startsWith('2:'));
  assert.equal(hits.length,15,'five javelins on each of the three enemies in the browser bundle too');
});
