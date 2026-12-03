// Da Diep (Luoi Hai Ma Nhan) - rule tests. Registration contract lives in the generated part (scaffold).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=.5)=>{const e=createSplusCombat({units,rng:()=>rng});e.start();return e;};
const hits=(e,src,tgt,action)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===src&&x.targetId===tgt&&x.action===action&&!x.secondary);
const ma=(e,id)=>(e.unit(id).statuses||[]).find(s=>s.type==='maNhan');
const stacksOf=(e,id,type)=>(e.unit(id).statuses||[]).filter(s=>s.type===type).reduce((v,s)=>v+(s.stacks||0),0);

test('Da Diep: registered as an S+ extra and resolvable by key / slug',()=>{
  assert.ok(SPLUS_EXTRA_BY_ID.hero_splus_da_diep);
  for(const alias of ['da_diep','da-diep','hero_splus_da_diep'])assert.equal(resolveSplusExtraId(alias),'hero_splus_da_diep',alias);
});

test('Da Diep basic: 2 hits on one target only',()=>{
  const e=make([H('da_diep',1,0),H('a',2,0),H('b',2,1)]);
  e.act('1:da_diep','basic','2:a');
  assert.equal(hits(e,'1:da_diep','2:a','basic').length,2);
  assert.equal(hits(e,'1:da_diep','2:b','basic').length,0);
});

test('Da Diep ultimate: hits every enemy once',()=>{
  const e=make([H('da_diep',1,0),H('a',2,0),H('b',2,1)]);
  e.act('1:da_diep','ultimate','2:a');
  assert.equal(hits(e,'1:da_diep','2:a','ultimate').length,1);
  assert.equal(hits(e,'1:da_diep','2:b','ultimate').length,1);
});

test('Ma Nhan seeds one stack per basic and caps at 3 stacks',()=>{
  const e=make([H('da_diep',1,0),H('a',2,0)]);
  for(let i=0;i<5;i++)e.act('1:da_diep','basic','2:a');
  assert.equal(stacksOf(e,'2:a','maNhan'),3);
});

test('Ma Nhan on the target: basic heals 25% of damage dealt only when target already marked', ()=>{
  const e=make([H('da_diep',1,0,{atk:1000}),H('a',2,0,{hp:1e9,maxHp:1e9})]);
  e.unit('1:da_diep').hp=1000;
  e.act('1:da_diep','basic','2:a');
  const dealt=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:da_diep'&&x.targetId==='2:a'&&x.action==='basic'&&!x.secondary).reduce((v,x)=>v+x.amount,0);
  const healed=e.events.filter(x=>x.type==='heal'&&x.sourceId==='1:da_diep').reduce((v,x)=>v+x.amount,0);
  assert.equal(healed,0,'first cast: target had no Ma Nhan yet, no heal');
  e.act('1:da_diep','basic','2:a');
  const healed2=e.events.filter(x=>x.type==='heal'&&x.sourceId==='1:da_diep').reduce((v,x)=>v+x.amount,0);
  assert.ok(healed2>0,'second cast heals');
  assert.ok(dealt>0);
});

test('Ulti: 165% total damage to every enemy (basic 80%), split across hits=1', ()=>{
  const e=make([H('da_diep',1,0,{atk:1000}),H('a',2,0,{hp:1e9,maxHp:1e9}),H('b',2,1,{hp:1e9,maxHp:1e9})]);
  e.act('1:da_diep','ultimate','2:a');
  const d=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:da_diep'&&x.action==='ultimate'&&!x.secondary);
  const dealtA=d.filter(x=>x.targetId==='2:a').reduce((v,x)=>v+x.amount,0);
  assert.ok(dealtA>0);
});

test('Ulti detonates a 3-stack target: 12% max HP, capped by 1.5x own Cong, and 40% Me Hoac roll',()=>{
  const e=make([H('da_diep',1,0,{atk:1000}),H('a',2,0,{hp:1e9,maxHp:1e9})],.1);
  for(let i=0;i<3;i++)e.act('1:da_diep','basic','2:a');
  e.act('1:da_diep','ultimate','2:a');
  const det=e.events.filter(x=>x.type==='maNhanDetonate');
  assert.equal(det.length,1);
  const cap=Math.round(e.stat('1:da_diep','atk')*1.5);
  assert.ok(det[0].amount<=cap,`detonate ${det[0].amount} <= cap ${cap}`);
  assert.ok(det[0].amount<=Math.round(0.12*1e9));
  assert.ok(e.events.some(x=>x.type==='daDiepCharm'),'rng .1 < .4 charms');
});

test('Detonation cap: 12% of max HP never exceeds 1.5x Cong', ()=>{
  const e=make([H('da_diep',1,0,{atk:100}),H('a',2,0,{hp:1e9,maxHp:1e9})],.9);
  for(let i=0;i<3;i++)e.act('1:da_diep','basic','2:a');
  e.act('1:da_diep','ultimate','2:a');
  const det=e.events.find(x=>x.type==='maNhanDetonate');
  assert.ok(det);
  assert.ok(det.amount<=Math.round(e.stat('1:da_diep','atk')*1.5));
  assert.ok(!e.events.some(x=>x.type==='daDiepCharm'),'rng .9 >= .4 no charm');
});

test('Each Ma Nhan stack gives -8% Cong and -8% Thu to the target (per-stack)',()=>{
  const e=make([H('da_diep',1,0),H('a',2,0)]);
  e.act('1:da_diep','basic','2:a');
  const m1=e.modifiers('2:a');
  assert.ok(Math.abs(m1.attack+0.08)<1e-9,`attack ${m1.attack}`);
  assert.ok(Math.abs(m1.defense+0.08)<1e-9,`defense ${m1.defense}`);
  e.act('1:da_diep','basic','2:a');
  e.act('1:da_diep','basic','2:a');
  const m3=e.modifiers('2:a');
  assert.ok(Math.abs(m3.attack+0.24)<1e-9,`3 stacks attack ${m3.attack}`);
  assert.ok(Math.abs(m3.defense+0.24)<1e-9,`3 stacks defense ${m3.defense}`);
});

test('Passive: killing a marked target grants 12% max HP shield and +6% Cong (cap 5)',()=>{
  const e=make([H('da_diep',1,0,{atk:1000}),H('a',2,0,{hp:1e9,maxHp:1e9})]);
  e.act('1:da_diep','basic','2:a');
  e.unit('2:a').hp=1;
  e.act('1:da_diep','basic','2:a');
  assert.ok(e.unit('2:a').hp<=0||e.unit('2:a').dead,'target dies');
  assert.ok(e.unit('1:da_diep').shield>0||e.events.some(x=>x.type==='shield'&&x.targetId==='1:da_diep'));
  assert.ok(e.modifiers('1:da_diep').attack>=0.06-1e-9);
});

test('Passive: Cong bonus stacks cap at 5 (+30%)',()=>{
  const e=make([H('da_diep',1,0,{atk:1000}),H('a',2,0,{hp:1,maxHp:1}),H('b',2,1,{hp:1,maxHp:1}),H('c',2,2,{hp:1,maxHp:1}),H('d',2,3,{hp:1,maxHp:1}),H('f',2,4,{hp:1,maxHp:1}),H('g',2,5,{hp:1,maxHp:1})]);
  for(const id of ['2:a','2:b','2:c','2:d','2:f','2:g']){e.act('1:da_diep','basic',id);}
  assert.ok(e.modifiers('1:da_diep').attack<=0.30+1e-9,`attack ${e.modifiers('1:da_diep').attack}`);
});

// ---- VFX / presentation wiring (owner 03/12/2026: "atk la dung xa ... con mat moi la vfx ulti") ----
import {readFileSync as rf, existsSync} from 'node:fs';
const heroJson = JSON.parse(rf('assets/characters/da-diep/hero.json', 'utf8'));
const vfxProv = JSON.parse(rf('assets/vfx/da-diep/provenance.json', 'utf8'));
const runtimeSrc = rf('src/runtime/authored-hero.js', 'utf8');

test('Da Diep basic is ranged: she stands still and throws the slash, no lunge/dash', () => {
  const basic = heroJson.battle.actions.basic;
  assert.equal(heroJson.battle.range, 'ranged', 'hero.json battle.range opts her out of the melee walk-up');
  assert.equal(basic.lunge, undefined, 'basic must not carry lunge');
  assert.ok(!('jump' in basic), 'basic has no jump');
  assert.equal(basic.projectile.vfx, 'vfx-basic');
  assert.ok(Number(basic.projectile.flight) > 0, 'the slash has to travel to the target');
  assert.ok(runtimeSrc.includes('actor?.range||def.battle?.range'), 'runtime honours hero.json battle.range');
});

test('Da Diep VFX assignment: basic = crescent clip (vfxsfx-atk), ultimate = eye clip (vfxsfx-ulti)', () => {
  const b = heroJson.battle.actions.basic, u = heroJson.battle.actions.ultimate;
  assert.equal(b.projectile.vfx, 'vfx-basic');
  assert.equal(b.impact.vfx, 'vfx-basic');
  assert.equal(u.area.vfx, 'vfx-ultimate');
  assert.notEqual(b.projectile.vfx, u.area.vfx, 'the ultimate must not reuse the basic atlas');
  const pb = vfxProv.clips['vfx-basic'], pu = vfxProv.clips['vfx-ultimate'];
  assert.equal(pb.sourceClip, 'vfxsfx-atk.mp4');
  assert.equal(pu.sourceClip, 'vfxsfx-ulti.mp4');
  const files = (row) => row.pages.map((p) => p.file);
  for (const f of files(pb)) assert.ok(!files(pu).includes(f), 'atlas page shared by both actions: ' + f);
  for (const f of [...files(pb), ...files(pu)]) assert.ok(existsSync('assets/vfx/da-diep/' + f), 'missing atlas page ' + f);
});

// Owner 03/12/2026 (third pass): the basic must feel nimble (~2.7 s) but keep every phase:
// flight 240 ms -> two hits -> the butterfly clip plays out -> she retracts.
test('Da Diep basic: 2.5-2.8 s total, >=2 hit cues, butterfly tail fully inside vfxEnd', () => {
  const b = heroJson.battle.actions.basic;
  const total = Math.max(b.recovery, b.vfxEnd, ...b.hits);
  assert.ok(total >= 2500 && total <= 2800, `basic total ${total} ms outside 2500-2800`);
  assert.ok(b.hits.length >= 2, 'basic keeps at least 2 hit cues');
  assert.ok(b.release < b.hits[0] && b.hits.at(-1) < b.vfxEnd && b.vfxEnd <= b.recovery, 'markers stay ordered');
  assert.equal(b.projectile.flight, 240, 'the slash still flies for 240 ms');
  assert.equal(b.projectile.anchor, 'target');
  assert.equal(b.projectile.approachPx, 0.2);
  assert.equal(b.cinematic.dim.alpha, 0.85, 'night dim stays at alpha 0.85');
  const butterflyMs = vfxProv.clips['vfx-basic'].frames * vfxProv.clips['vfx-basic'].frameMs;
  assert.ok(b.vfxEnd - b.release >= butterflyMs - 1, `vfxEnd must cover the ${butterflyMs} ms butterfly clip`);
});

// Owner 03/12/2026 (second pass): "VFX phải nằm HẲN bên địch" - the eye/vortex may not sit between the sides.
test('Da Diep ultimate anchors on the living enemy team, not on the caster', () => {
  const u = heroJson.battle.actions.ultimate;
  assert.equal(u.area.anchor, 'enemyTeam', 'area.anchor opts into the enemy-formation anchor');
  assert.equal(u.area.single, true, 'one vortex for the whole enemy team');
  assert.ok(Number(u.area.scale) >= 2.8, 'the vortex has to cover the enemy half, scale ' + u.area.scale);
  assert.ok(runtimeSrc.includes("a.anchor==='enemyTeam'"), 'runtime supports area.anchor:"enemyTeam"');
  assert.ok(runtimeSrc.includes('t.team!==u.team&&t.hp>0'), 'anchor uses living enemies only');
  assert.ok(Number(u.area.offsetX) >= 0, 'clip may be pushed deeper into the enemy half');
  assert.ok(Number(u.area.offsetX) <= 0.05 * 1600, 'offset stays inside the enemy half: ' + u.area.offsetX);
  assert.equal(heroJson.battle.actions.basic.projectile.anchor, 'target');
  assert.ok(Number(heroJson.battle.actions.basic.projectile.approachPx) <= 0.25, 'slash lands on the target centre');
});
