import test from 'node:test';
import assert from 'node:assert/strict';

// Kept dynamic so RED reports the missing gameplay contract explicitly.
let mod = {};
try { mod = await import('../src/domain/combat/splus-mechanics.mjs'); } catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
}

test('S42-A1: 42 authored S+ heroes expose executable combat contract', () => {
  assert.equal(typeof mod.createSplusCombat, 'function', 'Missing S+ combat resolver');
});

const hero = (name, team=1, slot=0, extra={}) => ({id:`${team}:${name}`,sourceId:`hero_splus_${name}`,team,slot,hp:10000,maxHp:10000,atk:1000,def:0,speed:100,energy:100,crit:0,critDamage:1.5,accuracy:100,statuses:[],...extra});
function setup(names, foes=['dummy']) {
  return mod.createSplusCombat({units:[...names.map((n,i)=>hero(n,1,i)),...foes.map((n,i)=>hero(n,2,i))],rng:()=>0.99});
}
const id = (name,team=1) => `${team}:${name}`;







test('S42-A4: root, disarm and silence have different action restrictions',()=>{
  const e=setup(['dummy']);e.start();
  e.addStatus(id('dummy',2),id('dummy'),{type:'root',turns:2});
  assert.equal(e.canUse(id('dummy'),'basic'),true);
  assert.equal(e.canMove(id('dummy')),false);
  e.addStatus(id('dummy',2),id('dummy'),{type:'disarm',turns:1});
  assert.equal(e.canUse(id('dummy'),'basic'),false);
  assert.equal(e.canUse(id('dummy'),'ultimate'),true);
  e.addStatus(id('dummy',2),id('dummy'),{type:'silence',turns:1});
  assert.equal(e.canUse(id('dummy'),'ultimate'),false);
});

test('S42-A5: dispelled and expired statuses disappear from HUD with source provenance',()=>{
  const e=setup(['linh_dong']);e.start();
  e.damage(id('linh_dong'),id('dummy',2),{raw:10,action:'basic'});
  const s=e.hud(id('dummy',2)).find(s=>s.iconId==='splus.linh_dong.passive');
  assert.equal(s.sourceId,id('linh_dong'));assert.equal(s.polarity,'debuff');
  e.cleanse(id('dummy',2));
  assert.equal(e.hud(id('dummy',2)).length,0);
  e.addStatus(id('linh_dong'),id('dummy',2),{type:'silence',turns:1});
  e.beginRound(3);assert.equal(e.hud(id('dummy',2)).length,0);
});

