import {readFileSync,writeFileSync} from 'node:fs';import {resolve,join} from 'node:path';import assert from 'node:assert/strict';
const [a,b,o]=process.argv.slice(2).map(p=>resolve(p)),read=(r,p)=>JSON.parse(readFileSync(join(r,p),'utf8')),orig=read(a,'suite.json'),next=read(b,'suite.json'),cases=[];
const oldCue=/^hoa-nghiet-nu-ultimate(?:-vfx|-hit)?$/;
function timing(r){
 const c=r.cues.filter(x=>oldCue.test(x[1])),first=r.samples.find(x=>x[1]>0),release=r.proof.find(x=>x.marker==='release')?.at;
 assert.ok(Number.isFinite(release)&&first&&c.length>=3);
 const start=first[0]-first[1]/(r.speed*1.2);
 return {release,start,lead:release-start,contacts:r.proof.filter(x=>x.marker==='stage-hit').map(p=>({target:p.target,at:p.at-release})),hp:r.hps.slice(1).map(p=>({at:p.wall-release,sourceAge:p.sourceAge,hp:p.hp})),done:r.doneWall-release,cues:c.map(([t,s,v])=>[t-release,s,v])};
}
for(const [name] of orig.matrix){
 const x=read(a,name+'/meta.json'),y=read(b,name+'/meta.json');
 assert.deepEqual(x.wounded,y.wounded,name+' real prior enemy basic wound');assert.ok(x.wounded.length);
 assert.deepEqual(x.initial,y.initial,name+' exact initial native HP/nộ/shields/status');
 assert.deepEqual(x.hps.map(p=>p.hp),y.hps.map(p=>p.hp),name+' exact every real HP change (enemy hits and allied heal)');
 assert.deepEqual(x.final,y.final,name+' exact final HP/nộ/shields/lifesteal statuses');
 const A=timing(x),B=timing(y);assert.deepEqual(A.contacts.map(c=>c.target),B.contacts.map(c=>c.target));assert.equal(A.contacts.length,x.count);
 assert.deepEqual(A.cues.map(c=>c.slice(1)),B.cues.map(c=>c.slice(1)));
 for(const key of ['lead','done'])assert.ok(Math.abs(A[key]-B[key])<=34,name+' native '+key);
 for(let k=0;k<A.contacts.length;k++)assert.ok(Math.abs(A.contacts[k].at-B.contacts[k].at)<=34,name+' native staged contact '+k);
 for(let k=0;k<A.hp.length;k++)assert.ok(Math.abs(A.hp[k].at-B.hp[k].at)<=34&&Math.abs(A.hp[k].sourceAge-B.hp[k].sourceAge)<=44,name+' native HP cadence '+k);
 for(let k=0;k<A.cues.length;k++)assert.ok(Math.abs(A.cues[k][0]-B.cues[k][0])<=34,name+' native cue timing '+k);
 const fresh=y.cues.filter(x=>/^hoa-nghiet-nu-ultimate-(thorn-snap|sap)$/.test(x[1]));
 assert.deepEqual(fresh.map(c=>c[1]),['hoa-nghiet-nu-ultimate-thorn-snap','hoa-nghiet-nu-ultimate-sap']);
 assert.ok(Math.abs(fresh[0][0]-B.release)<=34&&Math.abs(fresh[1][0]-(B.contacts[0].at+B.release))<=34,'aligned own two original Foley cues');
 const damage=x.final.filter(t=>t.id.startsWith('foe')).reduce((n,t)=>n+x.initial.find(p=>p.id===t.id).hp-t.hp,0);
 const healed=x.final.filter(t=>!t.id.startsWith('foe')).reduce((n,t)=>n+t.hp-x.initial.find(p=>p.id===t.id).hp,0);
 assert.ok(damage>0&&healed>0);assert.ok(x.final.filter(t=>!t.id.startsWith('foe')).every(t=>t.statuses.some(s=>s.type==='lifesteal'&&s.power===.15&&s.turns===2)));
 cases.push({name,count:x.count,speed:x.speed,damage,healed,wounded:x.wounded,old:A,new:B,paints:y.paints,newCues:fresh,physicalIphone:'NOT_RUN'});
}
const report={base:orig.revision,candidate:next.revision,caseCount:cases.length,cases};writeFileSync(o,JSON.stringify(report,null,2));console.log('HV_HN_COMPARE:'+JSON.stringify(report));
