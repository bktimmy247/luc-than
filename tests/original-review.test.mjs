import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,navigate,back,claim,toggleHero} from '../src/original-review/model.mjs';
test('navigation replaces previous intent and detail back returns to roster',()=>{const s=createState();navigate(s,'heroes');navigate(s,'hero', 'linh-dong');back(s);assert.equal(s.screen,'heroes');navigate(s,'daily');navigate(s,'hub');assert.equal(s.screen,'hub');assert.throws(()=>navigate(s,'unknown'));});
test('fixture claim is atomic and idempotent; incomplete task cannot grant',()=>{const s=createState();const gold=s.gold;assert.equal(claim(s,'login'),true);assert.equal(s.gold,gold+500);assert.equal(claim(s,'login'),false);assert.equal(claim(s,'battle'),false);assert.equal(s.gold,gold+500);});
test('formation toggles only known heroes; sessions stay independent',()=>{const s=createState(),other=createState();toggleHero(s,'linh-dong');assert.equal(s.squad.includes('linh-dong'),false);toggleHero(s,'linh-dong');assert.equal(s.squad.length,4);assert.throws(()=>toggleHero(s,'fake'));assert.deepEqual(other.squad,createState().squad);});
