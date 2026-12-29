import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const [a,b,o]=process.argv.slice(2).map(p=>resolve(p)),read=(r,p)=>JSON.parse(readFileSync(join(r,p),'utf8')),orig=read(a,'suite.json'),next=read(b,'suite.json'),cases=[];
const oldCue=/^khiet-dan-ultimate(?:-vfx|-hit)?$/;
const timing=r=>{
 const c=r.cues.filter(x=>oldCue.test(x[1])),release=c.find(x=>x[1]==='khiet-dan-ultimate')?.[0],first=r.samples.find(x=>x[1]>0);
 assert.ok(Number.isFinite(release)&&first&&c.length===3);
 const start=first[0]-first[1]/(r.speed*1.2);
 return {release,start,lead:release-start,hits:r.hps.slice(1).map(x=>[x.wall-release,x.sourceAge]),done:r.doneWall-release,cues:c.map(([t,s,v])=>[t-release,s,v])};
};
for(const [name] of orig.matrix){
 const x=read(a,name+'/meta.json'),y=read(b,name+'/meta.json');assert.equal(x.hps.length,7);assert.equal(y.hps.length,7);
 assert.deepEqual(x.hps.map(r=>r.hp),y.hps.map(r=>r.hp),name+' exact real HP after every native tick');
 assert.deepEqual(x.armed,y.armed,name+' exact native armed boundary');
 assert.deepEqual(x.castBoundary,y.castBoundary,name+' exact native after-speed/freeze boundary');
 assert.deepEqual(x.initial,y.initial,name+' exact initial HP/energy/shield/status snapshot');
 assert.deepEqual(x.final,y.final,name+' exact final HP/energy/shield/status snapshot');
 const A=timing(x),B=timing(y);assert.deepEqual(A.cues.map(c=>c.slice(1)),B.cues.map(c=>c.slice(1)));
 for(const key of ['lead','done'])assert.ok(Math.abs(A[key]-B[key])<=34,name+' native '+key);
 for(let i=0;i<6;i++){assert.ok(Math.abs(A.hits[i][0]-B.hits[i][0])<=34,name+' old/new hit cadence '+i);assert.ok(Math.abs(A.hits[i][1]-B.hits[i][1])<=35,name+' old/new source marker '+i);}
 assert.equal(x.cues.filter(c=>oldCue.test(c[1])).length,3);
 assert.equal(y.cues.filter(c=>oldCue.test(c[1])).length,3);
 assert.ok(!y.cues.some(c=>c[1].startsWith('khiet-dan-ultimate-night-')));
 assert.ok(y.cachePeak<=y.cacheMax&&y.cacheMax>0);
 const hp0=x.hps[0].hp.split(',').map(Number),hp1=x.hps.at(-1).hp.split(',').map(Number);
 cases.push({name,speed:x.speed,count:x.count,beforeHp:x.hps.map(r=>r.hp),afterHp:y.hps.map(r=>r.hp),totalDamage:hp0.reduce((s,n,i)=>s+n-hp1[i],0),old:A,new:B,paints:y.paints,originalCues:y.cues.filter(c=>oldCue.test(c[1])),cachePeak:y.cachePeak,cacheMax:y.cacheMax,physicalIphone:'NOT_RUN'});
}
const report={base:orig.revision,candidate:next.revision,caseCount:cases.length,cases};
writeFileSync(o,JSON.stringify(report,null,2));console.log('HV_KD_COMPARE:'+JSON.stringify(report));

