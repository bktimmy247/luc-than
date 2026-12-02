import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const load = p => JSON.parse(readFileSync(p,'utf8'));
const src=readFileSync('src/runtime/authored-hero.js','utf8');
test('Bach Ho ultimate VFX is reduced and anchored to the bite; ground mode remains available',()=>{
 const a=load('assets/characters/bach-ho-sat-than/hero.json').battle.actions.ultimate.area;
 assert.equal(a.scale,1.9); assert.equal(a.anchor,'bite');
 const fn=src.match(/function authoredVfxGroundY\(def,key,groundY,heightPx\)\{[\s\S]*?\n\}/)?.[0]; assert.ok(fn);
 const ground=vm.runInNewContext('('+fn+')');
 assert.equal(ground({clips:{v:{cellH:100,foot:70}}},'v',300,200),240);
 assert.match(src,/a\.anchor==='ground'\?authoredVfxGroundY/);
});
test('Hoa Tinh Lan ultimate opts out of duplicate hero clones',()=>{
 const ult=load('assets/characters/hoa-tinh-lan/hero.json').battle.actions.ultimate;
 assert.notEqual(ult.clones,true); assert.match(src,/!def\.battle\.actions\?\.ultimate\?\.clones/);
});
