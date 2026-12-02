import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const VFX_TIMING=JSON.parse(await readFile(new URL('../src/runtime/vfx-timing.json',import.meta.url),'utf8'));
const scope=vm.createContext({VFX_TIMING});vm.runInContext(await readFile(new URL('../src/runtime/vfx-clock.js',import.meta.url),'utf8'),scope);
test('each projectile including volley tail finishes within configured phase',()=>{
 for(const speed of [1,2,3]) for(const [id,action,flight,count] of [['hero_splus_bach_dien','basic',300,1],['other','ultimate',920,5],['other','basic',760,1]]) {
  const phase=scope.commonVfxPhase(id,action,flight,count-1,false);
  for(let i=0;i<count;i++){const hold=scope.commonProjectileHold(phase,i,520);assert.ok(hold>=0);assert.ok(i*phase.volleyGap+phase.flight+hold<=phase.duration+1e-9);}
 }
});
