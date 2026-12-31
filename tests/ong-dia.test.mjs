// Ông Địa (tạo hình chủ dự án duyệt 29/12/2026): Quạt Mo Phát Lộc, Mưa Lộc Đầu Xuân, nội tại Hên Xui.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_HEROES,SPLUS_EXTRA_HEROES} from '../src/domain/hero/splus-catalog.mjs';
import {SPLUS_EXTRA_BY_ID,resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const catalog=[...SPLUS_HEROES,...SPLUS_EXTRA_HEROES];
const ME='1:ong_dia',BAGS=['baoDo','baoVang','baoHong'];
const H=(id,sourceId,team,slot,x={})=>({id,sourceId,team,slot,hp:5000,maxHp:1e4,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:1e4,evasion:0,level:20,stars:0,...x});
function make(x={},seed=1){
 let s=seed;const rng=()=>(s=(s*16807)%2147483647)/2147483647;
 const units=[H(ME,'hero_splus_ong_dia',1,0,{hp:8000,...x.me}),H('1:a','a',1,1,{hp:3000,energy:0,...x.a}),H('1:b','b',1,2,{hp:4000,energy:0,...x.b}),H('1:c','c',1,3,{hp:5000,energy:0,...x.c}),H('2:foe','foe',2,0,{hp:1e4})];
 const e=createSplusCombat({units,catalog,rng});e.start();e.beginRound(1);return e;
}
const next=e=>e.unit(ME).statuses.filter(s=>BAGS.includes(s.type)).map(s=>s.type);
const heals=e=>e.events.filter(x=>x.type==='heal').map(x=>[x.targetId,x.amount]);
const upTo=(bag,x)=>{for(let seed=1;seed<60;seed++){const e=make(x,seed*7919);if(next(e)[0]===bag)return e;}throw Error('no seed opens with '+bag);};

test('registered as an Earth healer, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_ong_dia,j=JSON.parse(read('assets/characters/ong-dia/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(h.role,'healer');assert.equal(j.host.archetype,'healer');assert.equal(j.host.he,'tho');
 for(const id of ['ong_dia','ong-dia','hero_splus_ong_dia'])assert.equal(resolveSplusExtraId(id),'hero_splus_ong_dia');
});
test('passive: exactly one bag shows over his head from the start, and all three go out before any comes back',()=>{
 for(let seed=1;seed<12;seed++){
  const e=make({},seed*104729),seen=[];
  for(let i=0;i<9;i++){const n=next(e);assert.equal(n.length,1);seen.push(n[0]);assert.ok(e.act(ME,'basic').ok);assert.ok(e.events.some(x=>x.type===n[0]),'the bag shown is the bag handed out');e.beginRound(i+2);}
  for(const k of [0,3,6])assert.deepEqual(seen.slice(k,k+3).sort(),[...BAGS].sort());
 }
});
test('red bag: 130% ATK to the one lowest teammate; nobody on the other side is touched',()=>{
 const e=upTo('baoDo');assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['1:a']);e.act(ME,'basic');
 assert.deepEqual(heals(e),[['1:a',1300]]);assert.equal(e.unit('2:foe').hp,1e4);assert.equal(e.events.filter(x=>x.type==='damage').length,0);
});
test('gold bag: 70% ATK and 15 energy',()=>{
 const e=upTo('baoVang');e.act(ME,'basic');assert.deepEqual(heals(e),[['1:a',700]]);assert.equal(e.unit('1:a').energy,15);
});
test('pink bag: 45% ATK to each of the three lowest',()=>{
 const e=upTo('baoHong');assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['1:a','1:b','1:c']);e.act(ME,'basic');
 assert.deepEqual(heals(e),[['1:a',450],['1:b',450],['1:c',450]]);assert.equal(next(e).length,1);assert.notEqual(next(e)[0],'baoHong');
});
test('ultimate: 90% ATK to the whole team, then the last envelope gives 60% to whoever is lowest by then',()=>{
 const e=make();const bag=next(e)[0];assert.equal(e.targets(ME,'ultimate').length,4);assert.ok(e.act(ME,'ultimate').ok);
 assert.deepEqual(heals(e),[[ME,900],['1:a',900],['1:b',900],['1:c',900],['1:a',600]]);assert.equal(e.unit('2:foe').hp,1e4);assert.equal(next(e)[0],bag,'the ultimate does not spend a bag');
});
test('ultimate: the fallen stay down and are not picked for the last envelope',()=>{
 const e=make();e.unit('1:a').hp=0;e.act(ME,'ultimate');assert.equal(e.unit('1:a').hp,0);assert.deepEqual(heals(e).at(-1),['1:b',600]);
});
test('a taunt does not turn his fan to the enemy; a charmed Ông Địa hits a teammate and keeps his bag',()=>{
 const e=upTo('baoDo');e.addStatus('2:foe',ME,{type:'taunted',turns:2,polarity:'debuff'});assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['1:a']);
 const f=upTo('baoDo');f.addStatus('2:foe',ME,{type:'meHoac',turns:1,polarity:'debuff'});f.act(ME,'basic');
 assert.equal(heals(f).length,0);assert.ok(f.events.some(x=>x.type==='damage'&&x.targetId.startsWith('1:')));assert.deepEqual(next(f),['baoDo']);
});
