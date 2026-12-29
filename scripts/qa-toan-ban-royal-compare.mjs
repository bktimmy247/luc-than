import {readFileSync,writeFileSync} from 'node:fs';import {resolve,join} from 'node:path';import assert from 'node:assert/strict';
const [a,b,o]=process.argv.slice(2).map(p=>resolve(p)),read=(r,p)=>JSON.parse(readFileSync(join(r,p),'utf8')),orig=read(a,'suite.json'),next=read(b,'suite.json'),cases=[];
const oldCue=/^toan-ban-thuong-nhan-ultimate(?:-vfx|-hit)?$/;
function timing(r){
 const c=r.cues.filter(x=>oldCue.test(x[1])),first=r.samples.find(x=>x[1]>0),release=r.proof.find(x=>x.marker==='release')?.at;
 assert.ok(Number.isFinite(release)&&first&&c.length>=3);
 const start=first[0]-first[1]/(r.speed*1.2);
 return {release,start,lead:release-start,contacts:r.proof.filter(x=>x.marker==='stage-hit').map(p=>({target:p.target,at:p.at-release})),hp:r.hps.slice(1).map(p=>({at:p.wall-release,sourceAge:p.sourceAge,hp:p.hp})),done:r.doneWall-release,cues:c.map(([t,s,v])=>[t-release,s,v])};
}
assert.deepEqual(orig.matrix,next.matrix,'exact native case manifest');assert.equal(orig.matrix.length,5);
for(const [name] of orig.matrix){
 const x=read(a,name+'/meta.json'),y=read(b,name+'/meta.json');
 assert.ok(x.paints['vfx-ultimate-b6630e91.webp']>0&&y.paints['vfx-ultimate-b6630e91.webp']>0,'actual owner old art preserved in both');
 assert.deepEqual(x.initial,y.initial,name+' exact initial native HP/nộ/shields/status');
 assert.deepEqual(x.hps.map(p=>p.hp),y.hps.map(p=>p.hp),name+' exact every real HP change (enemy impacts and execute)');
 assert.deepEqual(x.final,y.final,name+' exact final HP/nộ/shields/critDamage statuses');
 const A=timing(x),B=timing(y);assert.deepEqual(A.contacts.map(c=>c.target),B.contacts.map(c=>c.target));assert.equal(A.contacts.length,x.count);
 assert.deepEqual(A.cues.map(c=>c.slice(1)),B.cues.map(c=>c.slice(1)));
 for(const key of ['lead','done'])assert.ok(Math.abs(A[key]-B[key])<=34,name+' native '+key);
 for(let k=0;k<A.contacts.length;k++)assert.ok(Math.abs(A.contacts[k].at-B.contacts[k].at)<=34,name+' native staged contact '+k);
 for(let k=0;k<A.hp.length;k++)assert.ok(Math.abs(A.hp[k].at-B.hp[k].at)<=34&&Math.abs(A.hp[k].sourceAge-B.hp[k].sourceAge)<=44,name+' native HP cadence '+k);
 for(let k=0;k<A.cues.length;k++)assert.ok(Math.abs(A.cues[k][0]-B.cues[k][0])<=34,name+' native cue timing '+k);
 const fresh=y.cues.filter(x=>/^toan-ban-thuong-nhan-ultimate-(count|coinfall)$/.test(x[1]));
 assert.deepEqual(fresh,[],'no new SFX cue');
 const damage=x.final.filter(t=>t.id.startsWith('foe')).reduce((n,t)=>n+x.initial.find(p=>p.id===t.id).hp-t.hp,0);
 const exec=r=>(r.evidence?.events||[]).filter(e=>e.type==='authoredExecute'&&e.sourceId==='me').map(e=>({target:e.targetId,below:e.belowHp}));
 assert.ok(damage>0&&x.final.find(t=>t.id==='me')?.statuses.some(s=>s.type==='critDamage'&&s.power===.3&&s.turns===2));
 assert.deepEqual(exec(x),exec(y));if(x.count===2)assert.ok(exec(y).some(e=>e.target==='foe0'&&e.below===.15),'true authoredExecute from native QA evidence');
 cases.push({name,count:x.count,speed:x.speed,damage,execute:exec(y),critDamage:y.final.find(t=>t.id==='me').statuses.filter(s=>s.type==='critDamage'),old:A,new:B,paints:y.paints,newCues:fresh,physicalIphone:'NOT_RUN'});
}
const report={base:orig.revision,candidate:next.revision,caseCount:cases.length,cases};writeFileSync(o,JSON.stringify(report,null,2));console.log('HV_TB_COMPARE:'+JSON.stringify(report));
