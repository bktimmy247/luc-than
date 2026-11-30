// Thổ A — contract every authored hero keeps, plus this hero's own mechanics.
// Mapping (owner, 29/11/2026): idle=clip-4, run=clip-3, hit=clip-5, die=clip-1 (từ lúc ngã),
// atk=clip-10 (3 mũi giáo), ulti=clip-8 (đến lúc khuỵu gối) + VFX khiên clip-6 (lật ngang).
// Owner spec update 30/11/2026: basic = 3 javelins, each 4% target max HP true damage (12% total,
// armour ignored). Ultimate = shield only (12% Thổ A max HP, 2 turns) on the 3 allied front row,
// NO MORE enemy damage.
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

test('Thổ A basic: three javelins, all on the chosen target',()=>{
  const e=make([H('tho_a',1,0),H('a',2,0),H('b',2,1)]);
  e.act('1:tho_a','basic','2:a');
  assert.equal(hits(e,'1:tho_a','2:a','basic').length,3);
  assert.equal(hits(e,'1:tho_a','2:b','basic').length,0);
});

test('Thổ A basic: each javelin is true damage = 4% of target max HP (armour ignored), 12% total',()=>{
  const e=make([H('tho_a',1,0),H('a',2,0,{hp:9e5,maxHp:9e5,def:5000})]);
  e.act('1:tho_a','basic','2:a');
  const hs=hits(e,'1:tho_a','2:a','basic');
  assert.equal(hs.length,3);
  for(const h of hs)assert.equal(Math.round(h.amount),36000,'900000 * 4%');
  const total=hs.reduce((s,x)=>s+(Number(x.amount)||0),0);
  assert.equal(Math.round(total),108000,'900000 * 12%');
});

test('Thổ A ultimate: deals NO damage to anyone',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1),H('f1',2,0),H('f2',2,1),H('b1',2,3)]);
  e.act('1:tho_a','ultimate','2:f1');
  const dmg=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:tho_a');
  assert.equal(dmg.length,0,'ultimate never damages anyone');
});

test('Thổ A ultimate: shield 12% of own max HP on the 3 allied front row, not the enemy',()=>{
  const e=make([H('tho_a',1,0),H('ally',1,1),H('back',1,3),H('f1',2,0)]);
  e.act('1:tho_a','ultimate','2:f1');
  const shields=e.events.filter(x=>x.type==='shield'&&x.sourceId==='1:tho_a');
  const targets=shields.map(x=>x.targetId);
  assert.ok(targets.includes('1:tho_a'),'self shielded');
  assert.ok(targets.includes('1:ally'),'front-row ally shielded');
  assert.ok(!targets.includes('1:back'),'back row not shielded');
  assert.ok(!targets.includes('2:f1'),'enemy never shielded/targeted');
  assert.equal(Math.round(shields[0].amount),120000,'12% of 1e6 max HP');
});
