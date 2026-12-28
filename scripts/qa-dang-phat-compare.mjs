import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
const [,,a,b]=process.argv,A=JSON.parse(readFileSync(a)),B=JSON.parse(readFileSync(b));
assert.ok(A.ok&&B.ok,'both sets of native cases completed');
const by=r=>Object.fromEntries(r.map(x=>[x.id,{hp:x.hp,max:x.max,shield:x.shield,energy:x.energy,statuses:x.statuses}]));
for(const q of A.cases){const p=B.cases.find(x=>x.name===q.name);assert.ok(p?.ok,q.name);assert.deepEqual(by(q.before),by(p.before),q.name+' identical native start');assert.deepEqual(by(q.after),by(p.after),q.name+' identical native finish');assert.equal(q.totalDamage,p.totalDamage,q.name);
 assert.deepEqual(q.hpEvents.map(e=>e.units),p.hpEvents.map(e=>e.units),q.name+' native HP/shield/nộ impacts in order');
 const rel=r=>r.proof.find(e=>e.marker==='release').at;
 const end=r=>r.proof.find(e=>e.marker==='vfx-end').at-rel(r);
 assert.ok(Math.abs(end(q)-end(p))<=34,q.name+' original post-release wall duration');assert.equal(q.cues.filter(x=>x.cue==='dang-phat-yeu-co-ultimate-hit').length,p.cues.filter(x=>x.cue==='dang-phat-yeu-co-ultimate-hit').length,q.name+' same SFX hit count');
 console.log('DP_COMPARE',JSON.stringify({name:q.name,totalDamage:p.totalDamage,events:p.hpEvents.length,releaseToEnd:end(p),baselineReleaseToEnd:end(q),cues:p.cues.filter(x=>x.cue==='dang-phat-yeu-co-ultimate-hit').length}));
}
