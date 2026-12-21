import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_HERO_BY_ID} from '../src/domain/hero/splus-catalog.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:10000,maxHp:10000,atk:1000,def:0,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(heroes,rng=()=>.99)=>{const e=createSplusCombat({units:heroes,rng});e.start();return e;};
const status=(e,id,type)=>e.unit(id).statuses.find(s=>s.type===type&&s.expiresRound>e.round);

test('V2 Linh: third basic mark drains rage',()=>{
 const e=make([H('linh_dong'),H('enemy',2)]);
 for(let i=0;i<3;i++)e.damage('1:linh_dong','2:enemy',{raw:1,action:'basic'});
 assert.equal(e.unit('2:enemy').energy,85);assert.equal(status(e,'2:enemy','healDown').power,.2);
});
test('V2 Co Nuong skill uses the authored 80% ATK front-row twelve-stroke action',()=>{
 const e=make([H('co_nuong'),H('front',2,0,{hp:5000,maxHp:10000}),H('back',2,3,{hp:10000,maxHp:10000})]);
 const skill=SPLUS_HERO_BY_ID.hero_splus_co_nuong.actions.skill;
 assert.match(skill.description,/80% Công.*hàng trước/);
 e.act('1:co_nuong','skill','2:back');
 const hits=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:co_nuong'&&x.targetId==='2:front');
 assert.equal(hits.length,12,'twelve authored impacts on the front-row target');
 assert.ok(hits.every(x=>x.action==='skill'&&x.amount>0));
 assert.equal(e.unit('2:front').hp,5000-hits.reduce((sum,x)=>sum+x.amount,0));
 assert.equal(e.unit('2:back').hp,10000,'back-row target is not hit by front-row skill');
});
test('V2 Khaos Thủy Mặc: no clone; ultimate damages every enemy and lowers magic defence',()=>{
 const e=make([H('khaos'),H('enemy',2,0,{maxHp:1e6,hp:1e6}),H('other',2,1)]);
 e.damage('2:enemy','1:khaos',{raw:1000});assert.ok(!e.events.some(x=>x.type==='cloneAbsorb'||x.type==='cloneDestroyed'));
 const before=e.unit('2:enemy').hp,other=e.unit('2:other').hp;e.act('1:khaos','ultimate');
 assert.ok(e.unit('2:enemy').hp<before);assert.ok(e.unit('2:other').hp<other);assert.ok(status(e,'2:enemy','magicArmorDown'));
});

