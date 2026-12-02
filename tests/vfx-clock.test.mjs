import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const config=JSON.parse(await readFile(new URL('../src/runtime/vfx-timing.json',import.meta.url),'utf8'));
const clockSource=await readFile(new URL('../src/runtime/vfx-clock.js',import.meta.url),'utf8');
const scope=vm.createContext({VFX_TIMING:config});vm.runInContext(clockSource,scope);
test('every override is an authored hero slug and source ID',async()=>{
 for(const slug of Object.keys(config.heroes)){
  const hero=JSON.parse(await readFile(new URL(`../assets/characters/${slug}/hero.json`,import.meta.url),'utf8'));
  assert.equal(hero.slug,slug);assert.ok(hero.sourceId);
  // Bạch Điện deliberately still uses a legacy combat runtime.
  assert.equal(hero.battle.owner === 'legacy', slug === 'bach-dien');
 }
});
test('Tinh Mac preserves its original x1 VFX window',async()=>{
 const hero=JSON.parse(await readFile(new URL('../assets/characters/tinh-mac/hero.json',import.meta.url),'utf8'));
 const spec=hero.battle.actions.basic,original=(spec.vfxEnd-spec.release)/hero.battle.tempo.basic;
 const clock=scope.makeVfxClock(hero.slug,'basic',spec.release,Math.max(spec.recovery,spec.vfxEnd,...spec.hits),3*hero.battle.tempo.basic,original);
 assert.ok(Math.abs(clock.duration-941.17647)<0.001);
});
test('phase clock has speed-dependent lead and speed-independent VFX markers',()=>{
 for(const [slug,kind,end] of [['hoa-tinh-lan','basic',2500],['lang-nguyet','basic',2500],['be-an','ultimate',5000]]){
  const durations=[];
  for(const speed of [1,2,3]){
   const clock=scope.makeVfxClock(slug,kind,400,end,speed);
   assert.equal(scope.vfxClockWall(clock,400),400/speed);
   const start=scope.vfxClockWall(clock,400),finish=scope.vfxClockWall(clock,end),hit=scope.vfxClockWall(clock,400+(end-400)*.6);
   assert.ok(hit>=start&&hit<=finish);durations.push(Math.round(finish-start));
   assert.ok(Math.abs(scope.vfxClockAge(clock,hit)-(400+(end-400)*.6))<1e-8);
  }
  assert.deepEqual(durations,[durations[0],durations[0],durations[0]]);
 }
});
