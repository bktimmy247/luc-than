// Compare real browser results on immutable main and the candidate, not synthetic HP.
import {readFileSync,writeFileSync} from 'node:fs';import {join,resolve} from 'node:path';import assert from 'node:assert/strict';
const [before0,after0,out0]=process.argv.slice(2),before=resolve(before0),after=resolve(after0),out=resolve(out0),read=(dir,file)=>JSON.parse(readFileSync(join(dir,file),'utf8'));const cases=[],stills=[];
const relevant=r=>r.cues.filter(x=>/^lang-nguyet-ultimate(?:-vfx|-hit)?$/.test(x[1]));
const timing=r=>{const v=relevant(r),release=v.find(x=>x[1]==='lang-nguyet-ultimate')?.[0],hit=v.find(x=>x[1]==='lang-nguyet-ultimate-hit')?.[0],first=r.meta.find(x=>x[1]>0);assert.equal(v.length,3,'one release, one VFX cue, one hit cue');assert.ok(Number.isFinite(release)&&Number.isFinite(hit)&&first);const start=first[0]-first[1]/r.actualSpeed;return{release,hit,done:r.doneWall,actionStart:start,leadWall:release-start,hitFromRelease:hit-release,doneFromRelease:r.doneWall-release,doneFromStart:r.doneWall-start,cues:v.map(([t,c])=>[t-release,c])};};
for(const side of ['player','enemy'])for(const speed of [1,3]){
 const name='lang_nguyet-'+side+'-x'+speed+'-ultimate',a=read(before,'atk/'+name+'.json'),b=read(after,'atk/'+name+'.json');
 assert.equal(a.actualSpeed,speed);assert.equal(b.actualSpeed,speed);assert.deepEqual(a.castFinalHp,b.castFinalHp,name+' exact actual final HP');assert.equal(a.hps[0][1],b.hps[0][1]);assert.equal(a.hps.length,2);assert.equal(b.hps.length,2);
 const A=timing(a),B=timing(b);assert.deepEqual(A.cues.map(x=>x[1]),B.cues.map(x=>x[1]));for(let n=0;n<A.cues.length;n++)assert.ok(Math.abs(A.cues[n][0]-B.cues[n][0])<=17,name+' cue wall timing');
 for(const k of ['leadWall','hitFromRelease','doneFromRelease','doneFromStart'])assert.ok(Math.abs(A[k]-B[k])<=34,name+' native timing '+k+': '+A[k]+' vs '+B[k]);
 cases.push({name,speed,beforeHp:a.castFinalHp,afterHp:b.castFinalHp,before:A,after:B});
}
for(const name of ['390-player-x1','390-enemy-x1','320-player-x3','landscape-player-x1']){
 const a=read(before,'stills/'+name+'/meta.json'),b=read(after,'stills/'+name+'/meta.json');assert.deepEqual(a.hps.at(-1)[1],b.hps.at(-1)[1],name+' all six actual target HP exact');assert.equal(a.hps.length,2);assert.equal(b.hps.length,2);
 assert.deepEqual(a.shots.map(s=>s.requested),b.shots.map(s=>s.requested));const x=b.shots.find(s=>s.requested===4510),y=b.shots.find(s=>s.requested===4535);assert.ok(x&&y&&y.actual>x.actual,name+' two distinct rotational phases');
 stills.push({name,beforeHp:a.hps.at(-1)[1],afterHp:b.hps.at(-1)[1],beforeHit:a.hps[1],afterHit:b.hps[1],beforeShots:a.shots.map(({requested,actual})=>[requested,actual]),afterShots:b.shots.map(({requested,actual})=>[requested,actual]),browser:b.browserProfile});
}
const report={base:read(before,'suite.json').revision,candidate:read(after,'suite.json').revision,cases,stills,physicalIphone:'NOT_RUN'};writeFileSync(out,JSON.stringify(report,null,2));console.log('HV_LANG_COMPARE:'+JSON.stringify(report));
