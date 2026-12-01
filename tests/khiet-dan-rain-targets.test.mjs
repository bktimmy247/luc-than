import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('rain covers all six opposing slots in overlapping waves and stays on that side as units move',()=>{
 const src=readFileSync('src/runtime/authored-hero.js','utf8');
 const start=src.indexOf('else if(spec.area?.rain&&victims.some');
 const end=src.indexOf('  else if(spec.area&&age>=spec.release',start);
 assert.ok(start>=0&&end>start);
 const branch=src.slice(start,end).replace(/^else if/,'if');
 const positions={player:Array.from({length:6},(_,i)=>({x:i<3?400:250,y:300+(i%3)*180})),enemy:Array.from({length:6},(_,i)=>({x:i<3?1000:1150,y:300+(i%3)*180}))};
 for(const team of ['player','enemy']){
  const other=team==='player'?'enemy':'player';
  const victims=[{team:other,x:team==='player'?300:1200,y:400}];
  const calls=[]; const context={TEAM_PLAYER:'player',TEAM_ENEMY:'enemy',POSITIONS:positions,innerWidth:1280,innerHeight:720,spec:{release:0,vfxEnd:3100,area:{vfx:'meteor',rain:{count:42,fallMs:[800,1050],impactVfx:'impact',seed:1130}}},u:{team},victims,info:{start:20,targets:victims},authoredBodyHeight:()=>100,def:{clips:{meteor:{frames:1,frameMs:70},impact:{frames:4,frameMs:55}}},ctx:{save(){},restore(){}},drawAuthoredVfxClip(...args){calls.push(args)},age:0,Math,Number,Array};
  const run=vm.runInNewContext(`(function(){${branch}})`,context);
  run(); victims[0].x=team==='player'?50:1500;
  assert.equal(context.info.rainMeteors.length,42);
  assert.ok(context.info.rainMeteors.slice(0,24).every(m=>m.start<410&&m.mirror===(team==='enemy')));
  assert.ok(context.info.rainMeteors.slice(24).every(m=>m.start>=500&&m.mirror===(team==='enemy')));
  assert.ok(context.info.rainMeteors.at(-1).start>1700);
  let maxConcurrent=0;
  for(let age=20;age<=3100;age+=20){context.age=age;const n=calls.length;run();maxConcurrent=Math.max(maxConcurrent,calls.slice(n).filter(c=>c[2]==='meteor').length)}
  const flights=calls.filter(c=>c[2]==='meteor');
  assert.ok(flights.some(c=>team==='player'?c[4]<1000:c[4]>400),'flight must start between teams and move diagonally toward slots');
  assert.ok(flights.every(c=>c[7].mirror===(team==='enemy')),'wrong direction');
  const impacts=calls.filter(c=>c[2]==='impact'); assert.ok(impacts.length>0); assert.ok(maxConcurrent>=12,`only ${maxConcurrent} overlapping meteors`);
  const actual=new Set(impacts.map(c=>`${c[4]},${c[5]}`)); const expected=new Set(positions[other].map(p=>`${p.x},${p.y-8}`));
  assert.deepEqual(actual,expected);
 }
});
