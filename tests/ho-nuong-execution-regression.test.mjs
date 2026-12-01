import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const actor={id:'shadow',sourceId:'hero_splus_tich_dao',team:'player',slot:0,hp:10000,maxHp:10000,atk:100,energy:100,accuracy:100,crit:0};
const enemy=(i,hp=9000)=>({id:'e'+i,team:'enemy',slot:i,hp,maxHp:10000,atk:10,energy:0});
function setup(){return createSplusCombat({units:[actor,...Array.from({length:6},(_,i)=>enemy(i)),{id:'tho',sourceId:'hero_splus_tho_a',team:'enemy',slot:6,hp:10000,maxHp:10000,atk:10,energy:0}],rng:()=>.5});}
function cast(e){const c=e.act('shadow','ultimate',null,{deferTichDao:true});assert.equal(c.ok,true);for(let i=0;i<3;i++)e.resolveTichDaoImpact('shadow',c.castId,i);return c;}
test('blocked first execution does not consume kill; next candidate can die',()=>{
 const e=setup(),c=cast(e);e.unit('e5').hp=3000;e.unit('e4').hp=3000;
 e.unit('e5').statuses.push({type:'damageImmune',splus:true,turns:2});
 const first=e.resolveTichDaoExecution('shadow',c.castId,'e5');
 assert.equal(first.killed,false);assert.notEqual(e.unit('shadow').splus.memory.hoNuongExecuted,true);
 const second=e.resolveTichDaoExecution('shadow',c.castId,'e4');
 assert.equal(second.killed,true);assert.equal(e.unit('shadow').splus.memory.hoNuongExecuted,true);
});
test('death prevention preserves the first kill for another target',()=>{
 const e=setup(),c=cast(e);e.unit('e5').sourceId='hero_splus_be_an';e.unit('e5').hp=3000;e.unit('e4').hp=3000;
 const first=e.resolveTichDaoExecution('shadow',c.castId,'e5');
 assert.equal(first.killed,false);assert.notEqual(e.unit('shadow').splus.memory.hoNuongExecuted,true);
 const second=e.resolveTichDaoExecution('shadow',c.castId,'e4');assert.equal(second.killed,true);
});
test('later rain uses fixed damage through Tho A shield, reflection and events',()=>{
 const e=setup(),c=cast(e);e.unit('shadow').splus.memory.hoNuongExecuted=true;
 const target=e.unit('e5');target.hp=3000;e.shield('tho','e5',500,{turns:2});
 const before=e.unit('shadow').hp;const result=e.resolveTichDaoExecution('shadow',c.castId,'e5');
 assert.equal(result.killed,false);assert.equal(target.hp,2166); // 1334 fixed damage, 500 absorbed
 assert.equal(e.unit('shadow').hp,before-400); // 30% of 1334, rounded
 assert.ok(result.events.some(x=>x.type==='damage'&&x.targetId==='e5'&&x.amount===834&&!x.secondary));
 assert.ok(result.events.some(x=>x.type==='damage'&&x.targetId==='shadow'&&x.reflection));
});
test('later fixed rain ignores damage modifiers and never heals',()=>{
 const e=setup(),c=cast(e);e.unit('shadow').splus.memory.hoNuongExecuted=true;
 const target=e.unit('e5');target.hp=3000;target.statuses.push({type:'damageReduction',splus:true,power:.9,turns:2});
 e.unit('shadow').statuses.push({type:'damageDown',splus:true,power:.9,turns:2});
 e.resolveTichDaoExecution('shadow',c.castId,'e5');assert.equal(target.hp,1666);
});
