import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';import {join,resolve} from 'node:path';
const [a,b,o]=process.argv.slice(2).map(p=>resolve(p)),before=JSON.parse(readFileSync(join(a,'report.json'))),after=JSON.parse(readFileSync(join(b,'report.json'))),cases=[];
const names=['player-x1-mobile6','enemy-x1-mobile6','player-x3-mobile6','enemy-x3-landscape6','player-x1-desktop2','enemy-x1-iphone6-first','player-x1-missing-page6'];
for(const r of [before,after])assert.deepEqual(r.results.map(x=>x.name),names);
const close=(a,b,m)=>assert.ok(Math.abs(a-b)<=34,m+': '+a+' vs '+b);
const timing=r=>{const release=r.proof.find(x=>x.marker==='release')?.at;assert.ok(Number.isFinite(release));return {release,lead:release-r.activeWall,done:r.doneWall-release,hits:r.proof.filter(x=>x.marker==='stage-hit').map(x=>[x.target,x.at-release]),cues:r.cues.filter(x=>/^khac-an-lao-tuong-ultimate(?:-vfx|-hit)?$/.test(x[1])).map(([t,k,v])=>[t-release,k,v]),hp:r.hps.slice(1).map(x=>[x.wall-release,x.sourceAge,x.hp])};};
for(let n=0;n<names.length;n++){
 const x=before.results[n],y=after.results[n],name=names[n];
 assert.ok(x.completed&&y.completed&&!x.error&&!y.error);
 for(const k of ['initial','final','afterTail','armed','targets'])assert.deepEqual(x[k],y[k],name+' '+k);
 assert.deepEqual(x.hps.map(p=>p.hp),y.hps.map(p=>p.hp),name+' exact each HP delta');
 const A=timing(x),B=timing(y);assert.deepEqual(A.hits.map(t=>t[0]),B.hits.map(t=>t[0]));assert.equal(A.hits.length,x.n);
 assert.deepEqual(A.cues.map(c=>c.slice(1)),B.cues.map(c=>c.slice(1)));assert.ok(A.cues.length>=3);
 assert.equal(A.hp.length,B.hp.length);close(A.lead,B.lead,name+' lead');close(A.done,B.done,name+' recovery');
 for(let k=0;k<A.hits.length;k++)close(A.hits[k][1],B.hits[k][1],name+' native contact');
 for(let k=0;k<A.hp.length;k++){close(A.hp[k][0],B.hp[k][0],name+' HP cue');assert.ok(Math.abs(A.hp[k][1]-B.hp[k][1])<=60,name+' source age');}
 for(let k=0;k<A.cues.length;k++)close(A.cues[k][0],B.cues[k][0],name+' native SFX');
 for(const [page,crops] of Object.entries(x.oldCrops)){assert.ok(y.paints[page]>0,name+' original page '+page);for(const crop of Object.keys(crops))assert.ok(y.oldCrops[page]?.[crop]>0,name+' original exact source crop '+page+' '+crop);}
 if(y.missing){assert.deepEqual(y.newPaints,{});assert.equal(y.timeout.hero,'khac_an_lao_tuong');assert.ok(y.timeout.keys.includes('vfx-ka-full-hybrid')&&y.timeout.elapsed>=4000&&y.timeout.elapsed<=4100);assert.deepEqual(y.drawErrors,[]);if(y.legacyProbe.observable)assert.equal(y.legacyProbe.lastError,null);assert.ok(y.retry?.newDraws?.['vfx-ka-full-hybrid-42355e26.webp']>0);assert.equal(y.retry.contacts,y.n);assert.ok(y.retry.tail>=190);}else{assert.ok(y.newPaints['vfx-ka-full-hybrid-42355e26.webp']>0);for(const [lo,hi] of [[0,5],[6,11],[12,17],[18,20]])assert.ok(y.newFrameSet.some(f=>f>=lo&&f<=hi));}
 assert.ok(y.cachePeak<=y.cacheMax);assert.deepEqual(y.errors,[]);assert.deepEqual(y.failRequests,[]);assert.deepEqual(y.drawErrors,[]);assert.deepEqual(x.drawErrors,[]);
 const damage=y.final.filter(t=>t.id.startsWith('foe')).reduce((s,t)=>s+90000-t.hp,0);assert.ok(damage>0);assert.equal(y.final.find(t=>t.id==='me').energy,40);
 cases.push({name,damage,stuns:y.final.filter(t=>t.id.startsWith('foe')&&t.statuses.some(s=>s.type==='stun')).length,before:A,after:B,oldDraws:x.paints,oldDrawsAfter:y.paints,newDraws:y.newPaints,newFrames:y.newFrameSet,cachePeak:y.cachePeak,cacheMax:y.cacheMax,actualTimeout:y.timeout,physicalIPhone:'NOT_RUN'});
 console.log('HV_KA_FULL_PARITY',name,JSON.stringify(cases.at(-1)));
}
writeFileSync(o,JSON.stringify({baseline:before.revision,candidate:after.revision,cases},null,2));console.log('HV_KA_FULL_VERIFIED',cases.length);
