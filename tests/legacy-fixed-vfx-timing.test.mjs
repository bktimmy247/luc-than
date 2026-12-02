import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {patchLegacyFixedVfx} from '../scripts/legacy-fixed-vfx-v1.mjs';

const config=JSON.parse(readFileSync(new URL('../src/runtime/vfx-timing.json',import.meta.url),'utf8'));
const clockSource=readFileSync(new URL('../src/runtime/vfx-clock.js',import.meta.url),'utf8');
const clock=vm.runInNewContext(`const VFX_TIMING=${JSON.stringify(config)};\n${clockSource}\n({makeVfxClock,vfxClockAge,vfxClockWall})`);
const built=readFileSync(new URL('../dist/battle.html',import.meta.url),'utf8');
const distilled=built.includes('function beginLegacyFixedVfx(')?built:patchLegacyFixedVfx(built);
for(const [hero,lead,end,expected] of [
 ['dinh-loi',1550,3000,700],
 ['luc-anh',460,1350,700],
 ['thay-mo',900,2400,700],
 ['linh-dong',420,1900,700],
 ['bach-dien',420,1900,900],
]){
 test(`${hero}: lead accelerates but VFX markers keep the same wall time at x1/x3`,()=>{
  const timings=[1,3].map(speed=>{const c=clock.makeVfxClock(hero,'basic',lead,end,speed);const start=clock.vfxClockWall(c,lead),impact=clock.vfxClockWall(c,lead+(end-lead)*.6),finish=clock.vfxClockWall(c,end);assert.ok(Math.abs(clock.vfxClockAge(c,impact)-(lead+(end-lead)*.6))<1e-8);return {start,impact:impact-start,duration:finish-start};});
  assert.ok(timings[1].start<timings[0].start);assert.ok(Math.abs(timings[0].duration-expected)<1e-8);assert.ok(Math.abs(timings[1].duration-expected)<1e-8);assert.ok(Math.abs(timings[0].impact-timings[1].impact)<1e-8);
 });
}
test('production owners bind render, impact and recovery to fixed clocks',()=>{
 assert.match(distilled,/beginLegacyFixedVfx\(actor,'luc-anh'/);
 assert.match(distilled,/beginLegacyFixedVfx\(actor,'dinh-loi'/);
 assert.match(distilled,/waitLegacyFixedVfx\(item,lead\+contact,battleId\)/);
 assert.match(distilled,/info.phase=makeVfxClock\("bach-dien"/);
 const fallback=distilled.slice(distilled.indexOf('const releaseDuration=weaponFlightDuration(actor);'),distilled.indexOf('fallbackPresentation={origin};'));
 assert.match(fallback,/actor\._commonVfxPhase=commonVfxPhase/);
 assert.match(fallback,/launchWeaponEffect\(actor,target\|\|actor,action,battleId\)/);
 assert.match(distilled,/actor\._commonVfxPhase\.hitStop\+actor\._commonVfxPhase\.impactHold/);
 assert.doesNotMatch(distilled,/COMBAT_VFX_TIME_SCALE = 0\.74/);
 const thay=readFileSync(new URL('../scripts/thay-mo-authored-production-v1.mjs',import.meta.url),'utf8');
 assert.match(thay,/phase:makeVfxClock\('thay-mo',action,releaseAt,totalMs,state.speed\)/);
 assert.equal((thay.match(/vfxClockAge\(item.phase/g)||[]).length,2);
 assert.match(thay,/vfxClockWall\(item.phase,at\)/);
 const linh=readFileSync(new URL('../scripts/linh-dong-timing-main-v1.mjs',import.meta.url),'utf8');
 assert.match(linh,/makeVfxClock\("linh-dong"/);assert.match(linh,/vfxClockAge\(fx.phase/);assert.match(linh,/vfxClockWall\(info.phase,targetMs\)/);
});
