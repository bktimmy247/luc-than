import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHeroPresentationRegistry, BATTLE_HERO_BODY_HEIGHT} from '../src/render/hero-presentation.mjs';
const profile=JSON.parse(readFileSync('assets/characters/bach-ho-sat-than/presentation.json','utf8'));
test('Bach Ho has a 15% battle stature increase with source measurement unchanged',()=>{
 const registry=createHeroPresentationRegistry([profile]);
 assert.equal(profile.referenceBodyHeight,202);
 assert.equal(registry.scales[profile.heroId],BATTLE_HERO_BODY_HEIGHT/202*1.15);
 const baseline=createHeroPresentationRegistry([{...profile,battleScale:undefined}]);
 assert.equal(baseline.scales[profile.heroId],BATTLE_HERO_BODY_HEIGHT/202);
});
test('invalid battle scale is rejected',()=>{
 for(const battleScale of [0,-1,Infinity,1.51,'1.2']) assert.throws(()=>createHeroPresentationRegistry([{...profile,battleScale}]));
});
