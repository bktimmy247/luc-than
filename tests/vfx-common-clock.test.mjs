import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const config=JSON.parse(await readFile(new URL('../src/runtime/vfx-timing.json',import.meta.url),'utf8'));
const source=await readFile(new URL('../src/runtime/vfx-clock.js',import.meta.url),'utf8');
const scope=vm.createContext({VFX_TIMING:config}); vm.runInContext(source,scope);
test('legacy generic phase keeps x1/x2/x3 identical, with impact inside VFX',()=>{
 for(const [id,action,flight,extra] of [['hero_splus_bach_dien','basic',300,0],['other','ultimate',920,4],['other','skill',760,0]]){
  const phases=[1,2,3].map(speed=>{const p=scope.commonVfxPhase(id,action,flight,extra,false);const lead=950/speed;return {lead,duration:p.duration,hit:p.flight+extra*p.volleyGap,end:p.flight+extra*p.volleyGap+p.hitStop+p.impactHold};});
  assert.equal(phases[1].lead,phases[0].lead/2);assert.equal(phases[2].lead,phases[0].lead/3);
  for(const p of phases){assert.equal(p.duration,phases[0].duration);assert.ok(p.hit>0&&p.hit<p.duration);assert.ok(Math.abs(p.end-p.duration)<1e-8);}
 }
 assert.equal(scope.commonVfxPhase('hero_splus_bach_dien','basic',300,0,false).duration,900);
});
