import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [,,a,b]=process.argv,A=JSON.parse(readFileSync(a)),B=JSON.parse(readFileSync(b));
assert.ok(A.ok&&B.ok,'both sets of native cases completed');
const by=r=>Object.fromEntries(r.map(x=>[x.id,{hp:x.hp,max:x.max,shield:x.shield,energy:x.energy,statuses:x.statuses}]));
for(const q of A.cases){const p=B.cases.find(x=>x.name===q.name);assert.ok(p?.ok,q.name);assert.deepEqual(by(q.before),by(p.before),q.name+' identical native start');assert.deepEqual(by(q.after),by(p.after),q.name+' identical native finish');assert.equal(q.totalDamage,p.totalDamage,q.name);
 assert.deepEqual(q.hpEvents.map(e=>e.units),p.hpEvents.map(e=>e.units),q.name+' native HP/shield/nộ impacts in order');
 const rel=r=>r.proof.find(e=>e.marker==='release').at;
 const end=r=>r.proof.find(e=>e.marker==='vfx-end').at-rel(r);
 const beats=r=>r.proof.filter(e=>e.marker==='stage-hit').map(e=>({id:e.target,at:e.at-rel(r)}));
 const U=beats(q),V=beats(p);assert.deepEqual(U.map(x=>x.id),V.map(x=>x.id),q.name+' native pull/ring target order');
 assert.ok(U.every((x,i)=>Math.abs(x.at-V[i].at)<=34),q.name+' exact per-foe stage wall schedule');
 assert.ok(Math.abs(end(q)-end(p))<=34,q.name+' original post-release wall duration');assert.equal(q.cues.filter(x=>x.cue==='trieu-cot-ba-bong-ultimate-hit').length,p.cues.filter(x=>x.cue==='trieu-cot-ba-bong-ultimate-hit').length,q.name+' same SFX hit count');
 console.log('TC_COMPARE',JSON.stringify({name:q.name,totalDamage:p.totalDamage,events:p.hpEvents.length,releaseToEnd:end(p),baselineReleaseToEnd:end(q),stages:V,cues:p.cues.filter(x=>x.cue==='trieu-cot-ba-bong-ultimate-hit').length}));
}
