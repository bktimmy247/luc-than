import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCodexStage } from '../src/domain/hero/roster-view.mjs';

test('codex selection preserves identities and locked ownership without mutating the roster',()=>{
 const cards=Array.from({length:8},(_,i)=>({id:'hero'+i,owned:i===0,element:'kim'}));
 const before=JSON.stringify(cards),stage=buildCodexStage(cards,'hero6');
 assert.equal(stage.focus.id,'hero6');assert.equal(stage.focus.owned,false);
 assert.equal(stage.peers.length,4);assert.ok(stage.peers.every(c=>c.id!=='hero6'));
 assert.equal(JSON.stringify(cards),before);
});
test('changing filters falls back to a visible hero; empty groups have no phantom hero',()=>{
 assert.equal(buildCodexStage([{id:'a'},{id:'b'}],'gone').focus.id,'a');
 assert.deepEqual(buildCodexStage([], 'gone'),{focus:null,peers:[]});
});
