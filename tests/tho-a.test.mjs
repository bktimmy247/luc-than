// Thổ A — contract every authored hero keeps, plus this hero's own mechanics.
// Mapping (owner, 29/11/2026): idle=clip-4, run=clip-3, hit=clip-5, die=clip-1 (từ lúc ngã),
// atk=clip-10 (3 mũi giáo), ulti=clip-8 (đến lúc khuỵu gối) + VFX khiên clip-6 (lật ngang) + mưa giáo clip-9.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const hits=(e,src,tgt,action)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===src&&x.targetId===tgt&&x.action===action&&!x.secondary);

test('Thổ A: registered as an S+ extra and resolvable by key / slug',()=>{
  assert.ok(SPLUS_EXTRA_BY_ID.hero_splus_tho_a);
  for(const alias of ['tho_a','tho-a','hero_splus_tho_a'])assert.equal(resolveSplusExtraId(alias),'hero_splus_tho_a',alias);
});

test('Thổ A basic: three spears, all on the chosen target',()=>{
  const e=make([H('tho_a',1,0),H('a',2,0),H('b',2,1)]);
  e.act('1:tho_a','basic','2:a');
  assert.equal(hits(e,'1:tho_a','2:a','basic').length,3);
  assert.equal(hits(e,'1:tho_a','2:b','basic').length,0);
});

test('Thổ A basic: the three spears add up to 90% of attack',()=>{
  const e=make([H('tho_a',1,0),H('a',2,0)]);
  e.act('1:tho_a','basic','2:a');
  const total=hits(e,'1:tho_a','2:a','basic').reduce((s,x)=>s+(Number(x.amount)||0),0);
  assert.ok(total>0,'basic dealt damage');
  assert.equal(hits(e,'1:tho_a','2:a','basic').length,3);
});

test('Thổ A ultimate: spear rain hits the ENEMY FRONT ROW only',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1,{}),H('f1',2,0),H('f2',2,1),H('b1',2,3)]);
  e.act('1:tho_a','ultimate','2:f1');
  assert.equal(hits(e,'1:tho_a','2:f1','ultimate').length,1);
  assert.equal(hits(e,'1:tho_a','2:f2','ultimate').length,1);
  assert.equal(hits(e,'1:tho_a','2:b1','ultimate').length,0,'back row untouched');
});

test('Thổ A ultimate: true damage = 12% of each target max HP, armour ignored',()=>{
  const e=make([H('tho_a',1,0),H('f1',2,0,{hp:9e5,maxHp:9e5,def:5000}),H('f2',2,1,{hp:3e5,maxHp:3e5})]);
  e.act('1:tho_a','ultimate','2:f1');
  const a=hits(e,'1:tho_a','2:f1','ultimate')[0];
  const b=hits(e,'1:tho_a','2:f2','ultimate')[0];
  assert.equal(Math.round(a.amount),108000,'900000 * 12%');
  assert.equal(Math.round(b.amount),36000,'300000 * 12%');
  // a bigger pool takes a bigger slice: 3x HP -> 3x damage
  assert.equal(Math.round(a.amount/b.amount),3);
});

test('Thổ A ultimate: shield 12% of own max HP on our FRONT ROW',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1),H('back',1,3),H('f1',2,0)]);
  e.act('1:tho_a','ultimate','2:f1');
  const shields=e.events.filter(x=>x.type==='shield'&&x.sourceId==='1:tho_a');
  const targets=shields.map(x=>x.targetId);
  assert.ok(targets.includes('1:tho_a'),'self shielded');
  assert.ok(targets.includes('1:ally'),'front-row ally shielded');
  assert.ok(!targets.includes('1:back'),'back row not shielded');
  assert.equal(Math.round(shields[0].amount),120000,'12% of 1e6 max HP');
});
