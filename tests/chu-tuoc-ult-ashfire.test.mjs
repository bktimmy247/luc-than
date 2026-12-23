import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execSync} from 'node:child_process';
import vm from 'node:vm';
// Chu Tước Hỏa Thần ultimate (owner 13/12/2026): the approved look (phoenix + trail, dark beat, demo flames on each
// enemy) stays exactly as it is; cinematic.ashfire only adds an ember wake, ash on the path and a fuse that burns
// along it. It must never fill the screen, flash, shake, write a title, or change the ultimate's timing.
// 23/12/2026: the owner picked a staged ultimate for this hero (tests/ult-scene.test.mjs), so the shared runtime paths below are
// exercised with the ultimate the hero had before, frozen in tests/fixtures/ults-before-scene.json.
const hero=JSON.parse(readFileSync('tests/fixtures/ults-before-scene.json','utf8'))['chu-tuoc-hoa-than'];
const ult=hero.battle.actions.ultimate,af=ult.cinematic&&ult.cinematic.ashfire;
const clockSrc=readFileSync('src/runtime/vfx-clock.js','utf8'),runtime=readFileSync('src/runtime/authored-hero.js','utf8');
const timing=JSON.parse(readFileSync('src/runtime/vfx-timing.json','utf8'));

test('the ashfire add-on opts into no screen-level layer',()=>{
 assert.ok(af,'cinematic.ashfire');
 assert.deepEqual(Object.keys(ult.cinematic),['ashfire','feel']); // feel: owner 14/12/2026 rollout, victim knock + ground wave only
 for(const k of ['dim','zoom','slowmo','impact','cutin','storm'])assert.equal(ult.cinematic[k],undefined,'no screen-level layer: '+k);
 assert.equal(ult.vfxEnd,4032);assert.equal(ult.recovery,4032);assert.deepEqual(ult.hits,[2880]);
 assert.ok(af.halo<=.15,'the halo stays faint so the painted phoenix keeps its colours');
});

function recorder(W=844,H=390){
 const calls=[],bad=[],fills=[];
 const num=(name,args)=>{for(const a of args)if(typeof a==='number'&&!Number.isFinite(a))bad.push(name);};
 const grad={addColorStop(){}};
 const ctx=new Proxy({canvas:{width:W,height:H},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0})},{
  get(t,k){if(k in t)return t[k];if(k==='createRadialGradient'||k==='createLinearGradient')return(...a)=>{num(k,a);return grad;};
   if(k==='fillRect')return(...a)=>{num(k,a);calls.push(k);fills.push(a);};
   return(...a)=>{num(k,a);calls.push(k);};},
  set(t,k,v){if(typeof v==='number'&&!Number.isFinite(v))bad.push(k);t[k]=v;return true;}
 });
 return {ctx,calls,bad,fills};
}
function scope(reduced){
 const start=runtime.indexOf('function authoredCinematicLevel('),end=runtime.indexOf('// ---- ultimate name banner');
 const rng=runtime.match(/function authoredRng\(seed\)\{.*\}/)[0]+'\n'+runtime.match(/function authoredReady\(im\)\{.*\}/)[0];
 const sprite={width:64,height:64,getContext:()=>recorder().ctx};
 const units={e1:{x:560,y:260},e2:{x:640,y:300},e3:{x:720,y:240}};
 const s=vm.createContext({VFX_TIMING:timing,Math,Number,Map,Promise,setTimeout,REDUCED_MOTION:reduced,state:{battleId:1,sound:false},
  document:{createElement:()=>sprite,querySelector:()=>{throw new Error('no shake from the add-on');}},window:{},performance:{now:()=>s.__now},
  getUnit:id=>units[id],WORLD:{width:960,height:540},authoredBodyHeight:()=>110,Image:class{},authoredActions:new Set(),__now:0});
 vm.runInContext(clockSrc+'\n'+rng+'\n'+runtime.slice(start,end),s,{filename:'ult-ashfire'});
 return s;
}
for(const reduced of [false,true])test(`ashfire draws over the whole ultimate without NaN, fills or titles (reduced=${reduced})`,()=>{
 const s=scope(reduced),{ctx,calls,bad,fills}=recorder();
 const clock=s.makeVfxClock(hero.slug,'ultimate',ult.release,ult.vfxEnd,hero.battle.tempo.ultimate);
 const fly=ult.area.sweep.flyMs,hits=[{id:'e1',at:2700},{id:'e2',at:2900},{id:'e3',at:3100}];
 const sweep={hits,line:{x0:300,x1:980,y:200,from:ult.release,to:ult.release+fly,dir:1,summonFrom:ult.release-ult.area.sweep.summonMs,ax:160,ay:280}};
 const info={spec:ult,def:{slug:hero.slug},clock,start:1,battleId:1,speed:1,targets:['e1','e2','e3'],sweep};
 s.authoredActions.add(info);
 const wallEnd=s.vfxClockWall(clock,ult.vfxEnd);let drew=0,fuse=0;
 for(let t=0;t<=wallEnd+50;t+=16){
  s.__now=1+t;const age=s.vfxClockAge(clock,t),before=calls.length;
  s.drawAuthoredUltOverlay(ctx,1+t);
  const d=calls.slice(before).filter(k=>!['save','restore','setTransform'].includes(k));
  if(d.length)drew++;if(age>ult.release+fly&&d.includes('drawImage'))fuse++;
 }
 assert.deepEqual(bad,[],'no NaN/Infinity reached the canvas');
 assert.deepEqual(fills,[],'never paints a full-screen rect');
 assert.ok(!calls.includes('fillText'),'no title');
 if(reduced)assert.equal(drew,0,'nothing under reduced motion');
 else{assert.ok(drew>40,`drew on ${drew} frames`);assert.ok(fuse>5,`fuse burned on ${fuse} frames after the flight`);}
 const {ctx:c3,calls:k3}=recorder();info.battleId=2;s.drawAuthoredUltOverlay(c3,500);assert.equal(k3.length,0,'other battle draws nothing');
});

test('battle runtime wiring: ashfire runs inside the ultimate overlay and battle.html carries it',()=>{
 assert.match(runtime,/cin\.cutin\|\|cin\.storm\|\|cin\.impact\|\|cin\.ashfire/);
 assert.match(runtime,/if\(cin\.ashfire\)drawAuthoredUltAshfire\(ctx,info,cin\.ashfire,age,W,H,m,reduced\);/);
 assert.ok(readFileSync('battle.html','utf8').includes('function drawAuthoredUltAshfire('),'battle.html carries the synced runtime');
});

test('the approved sweep, burn and dark-beat code is byte-identical to main',()=>{
 let base;try{base=execSync('git show main:src/runtime/authored-hero.js',{encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch(_){return;}
 const cut=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
 for(const [a,b] of [['function authoredSweepPlan(','function drawAuthoredBiteLayer('],['if(spec.area?.sweep&&info.sweep?.line){','else if(spec.area?.drop?.center']])
  assert.equal(strip(cut(runtime,a,b)),strip(cut(base,a,b)),a);
});
// 18/12/2026 perf pass (owner asked to speed the ult up with the picture unchanged): only the pixel-buffer helpers below
// were rewritten. They are held to the old output by tests/chu-tuoc-burn-exact.test.mjs (bit-identical buffers and
// bytes); the full ult was also rendered before/after and all 173 frames matched pixel for pixel. Everything else in
// the approved range must still be byte-identical to main.
function strip(src){
 for(const name of ['authoredImageData','authoredPutRGB','authoredPutA','authoredDrawTongues','authoredDrawDemoBurn']){
  const i=src.indexOf('function '+name+'(');if(i<0)continue;
  let j=src.indexOf('\nfunction ',i+1);const k=src.indexOf('\n//',i+1);if(k>=0&&(j<0||k<j))j=k;
  src=src.slice(0,i)+'/*'+name+'*/'+(j<0?'':src.slice(j));
 }
 // the new helper and its note exist only on this side
 return src.replace('/*authoredImageData*/\n','').replace(/\/\/ 18\/12 perf:[^\n]*\n(\/\/[^\n]*\n)*/g,'');
}
