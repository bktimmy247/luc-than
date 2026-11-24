// Bạch Hổ Sát Thần — "Bản năng săn mồi" + "Hổ Ấn" (owner 24/11/2026 chọn cả hai).
// Rules live in splus-mechanics.mjs (BACH_HO + AUTHORED_HIT.bach_ho_sat_than). Registration/hit-count contract:
// tests/bach-ho-sat-than.test.mjs. The catalog fallback below only matters if the hero is ever unregistered.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_HEROES, SPLUS_EXTRA_HEROES} from '../src/domain/hero/splus-catalog.mjs';

const ID='hero_splus_bach_ho_sat_than';
const known=[...SPLUS_HEROES,...SPLUS_EXTRA_HEROES];
const catalog=known.some(h=>h.id===ID)?known:[...known,{id:ID,name:'Bạch Hổ Sát Thần',role:'striker',element:'kim',passive:{rules:{}},actions:{basic:{rules:{}},ultimate:{rules:{}}}}];
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,catalog,rng:()=>.5});e.start();return e;};
const HO='1:bach_ho_sat_than';
const dmg=(e,tgt,action)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===HO&&x.targetId===tgt&&(!action||x.action===action));
const total=(e,tgt,action)=>dmg(e,tgt,action).reduce((s,x)=>s+(Number(x.amount)||0),0);
const mem=(e,id)=>e.unit(id).splus.memory;

test('Săn mồi: Basic bỏ qua mục tiêu được chỉ định, vồ địch % máu thấp nhất', () => {
  const e=make([H('bach_ho_sat_than'),H('a',2,0),H('b',2,1,{hp:5e5}),H('c',2,4,{hp:3e5})]);
  e.act(HO,'basic','2:a');
  assert.equal(dmg(e,'2:a').length,0,'không đánh mục tiêu đối diện');
  assert.equal(dmg(e,'2:c','basic').length,1,'đánh con mồi máu thấp nhất (hàng sau)');
});

test('Săn mồi: Tuyệt kỹ cũng nhắm con mồi máu thấp nhất, chỉ một mục tiêu', () => {
  const e=make([H('bach_ho_sat_than'),H('a',2,0),H('b',2,1,{hp:4e5}),H('c',2,2)]);
  e.act(HO,'ultimate','2:a');
  assert.ok(dmg(e,'2:b','ultimate').length>=1);
  assert.equal(dmg(e,'2:a').length+dmg(e,'2:c').length,0);
});

test('Săn mồi: mục tiêu dưới 30% máu nhận thêm 25% sát thương', () => {
  const healthy=make([H('bach_ho_sat_than'),H('a',2,0,{hp:5e5})]);
  healthy.act(HO,'basic','2:a');
  const prey=make([H('bach_ho_sat_than'),H('a',2,0,{hp:2e5})]);
  prey.act(HO,'basic','2:a');
  const a=total(healthy,'2:a','basic'),b=total(prey,'2:a','basic');
  assert.ok(a>0);
  assert.ok(Math.abs(b/a-1.25)<0.01,`tỉ lệ ${b/a}`);
  assert.ok(prey.events.some(x=>x.type==='preyHunt'&&x.targetId==='2:a'));
  assert.ok(!healthy.events.some(x=>x.type==='preyHunt'));
});

test('Săn mồi: hạ gục thì vồ ngay con mồi kế tiếp đúng một đòn', () => {
  const e=make([H('bach_ho_sat_than'),H('a',2,0,{hp:10}),H('b',2,1,{hp:20}),H('c',2,2,{hp:9e5})]);
  e.act(HO,'basic','2:a');
  assert.equal(e.unit('2:a').hp,0,'con mồi đầu gục');
  const pounces=e.events.filter(x=>x.type==='pounce');
  assert.equal(pounces.length,1,'chỉ vồ một lần dù cú vồ cũng hạ gục');
  assert.equal(pounces[0].targetId,'2:b');
  assert.equal(dmg(e,'2:c').length,0,'không chuỗi vô hạn');
});

test('Săn mồi: không hạ gục thì không vồ', () => {
  const e=make([H('bach_ho_sat_than'),H('a',2,0),H('b',2,1)]);
  e.act(HO,'basic','2:a');
  assert.equal(e.events.filter(x=>x.type==='pounce').length,0);
});

test('Hổ Ấn: mỗi Basic để 1 vết vuốt, tối đa 3', () => {
  const e=make([H('bach_ho_sat_than'),H('a',2,0)]);
  for(let i=0;i<4;i++){e.unit(HO).energy=100;e.act(HO,'basic','2:a');}
  assert.equal(mem(e,'2:a').hoAn,3);
  const hud=e.hud('2:a').find(x=>x.type==='hoAn');
  assert.ok(hud,'HUD hiện Hổ Ấn');
  assert.equal(hud.stacks,3);
});

test('Hổ Ấn: Tuyệt kỹ tiêu hết vết và nổ thêm theo số vết', () => {
  const plain=make([H('bach_ho_sat_than'),H('a',2,0)]);
  plain.act(HO,'ultimate','2:a');
  const marked=make([H('bach_ho_sat_than'),H('a',2,0)]);
  for(let i=0;i<3;i++)marked.act(HO,'basic','2:a');
  marked.unit(HO).energy=100;
  const before=total(marked,'2:a');
  marked.act(HO,'ultimate','2:a');
  const burst=marked.events.find(x=>x.type==='hoAnBurst');
  assert.ok(burst,'có sự kiện nổ Hổ Ấn');
  assert.equal(burst.consumed,3);
  assert.equal(mem(marked,'2:a').hoAn,0,'vết đã tiêu');
  assert.ok(total(marked,'2:a')-before>total(plain,'2:a'),'tuyệt kỹ có vết mạnh hơn tuyệt kỹ trơn');
  assert.ok(!plain.events.some(x=>x.type==='hoAnBurst'));
});
