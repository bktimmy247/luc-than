import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team,slot,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:10000,maxHp:10000,atk:1000,def:0,speed:100,energy:100,statuses:[],...extra});
function setup(shield=50){const e=createSplusCombat({units:[H('tho_a',1,0),H('ally',1,1),H('enemy',2,0)],rng:()=>.5});e.start();e.shield('1:tho_a','1:ally',shield,{turns:2});return e;}
const reflected=e=>e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:ally'&&x.targetId==='2:enemy'&&x.reflection);
test('shield fully absorbs 100 and reflects 30',()=>{const e=setup(1000);assert.equal(e.damage('2:enemy','1:ally',{raw:100,type:'physical'}),0);assert.equal(reflected(e)[0].amount,30)});
test('partial absorption and breaking hit reflect once, later hits do not',()=>{const e=setup(50);assert.equal(e.damage('2:enemy','1:ally',{raw:100,type:'physical'}),50);assert.equal(reflected(e)[0].amount,30);e.damage('2:enemy','1:ally',{raw:100,type:'physical'});assert.equal(reflected(e).length,1)});
test('each absorbed strike reflects independently',()=>{const e=setup(1000);for(let i=0;i<3;i++)e.damage('2:enemy','1:ally',{raw:100,type:'physical'});assert.deepEqual(reflected(e).map(x=>x.amount),[30,30,30])});
