import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHeroPresentationRegistry, BATTLE_HERO_BODY_HEIGHT} from '../src/render/hero-presentation.mjs';
const profile=JSON.parse(readFileSync('assets/characters/bach-ho-sat-than/presentation.json','utf8'));
// Owner decision 2026-12-01: Bạch Hổ Sát Thần must stand at Hỏa Tinh Lân's size like every other
// hero. The earlier +15% battle stature (2026-11) is retired; the measured source body stays 202.
test('Bach Ho draws at the shared hero stature (owner decision 2026-12-01)',()=>{
 const registry=createHeroPresentationRegistry([profile]);
 assert.equal(profile.referenceBodyHeight,202);
 assert.equal(profile.battleScale,undefined);
 assert.equal(registry.scales[profile.heroId],BATTLE_HERO_BODY_HEIGHT/202);
});
test('invalid battle scale is rejected',()=>{
 for(const battleScale of [0,-1,Infinity,1.51,'1.2']) assert.throws(()=>createHeroPresentationRegistry([{...profile,battleScale}]));
});
