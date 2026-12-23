import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const config=JSON.parse(readFileSync('src/runtime/vfx-timing.json','utf8'));
const context=vm.createContext({VFX_TIMING:config});
vm.runInContext(readFileSync('src/runtime/vfx-clock.js','utf8'),context);
test('authored VFX reaches the configured end even when body recovery is longer',()=>{
 const source=readFileSync('src/runtime/authored-hero.js','utf8');
 assert.match(source,/makeVfxClock\(def.slug,kind,spec.release,Math.max\(spec.release\+1,Number\(spec.vfxEnd\)\|\|duration\),speed,originalVfxMs,leadPlan\)/);
 for(const slug of ['hoa-tinh-lan','bach-ho-sat-than']){
  const hero=JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`,'utf8'));
  const spec=hero.battle.actions.basic,configured=config.heroes[slug].basic==='original'?spec.vfxEnd-spec.release:config.heroes[slug].basic;
  if(!spec.scene)assert.ok(spec.recovery>spec.vfxEnd); // a painted basic ends with its scene
  for(const speed of [1,3]){
   const c=context.makeVfxClock(slug,'basic',spec.release,spec.vfxEnd,speed*hero.battle.tempo.basic,spec.vfxEnd-spec.release);
   assert.ok(Math.abs(context.vfxClockWall(c,spec.vfxEnd)-context.vfxClockWall(c,spec.release)-configured)<1e-8);
  }
 }
});
