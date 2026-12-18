import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

// CRIT_FEEL_V1: a crit holds the frame for a beat (never a white flash, owner 17/12/2026) and plays one short crack cut from a
// recorded game sound. Crits landing together share one of each; reduced motion keeps the sound only.
const runtime=readFileSync('src/runtime/battle-hit-feedback.js','utf8');
function ctx({reduced=false,sound=true,skipping=false}={}){
  let now=1000;const plays=[];
  const c=vm.createContext({performance:{now:()=>now},floaters:[],state:{sound,battleId:1},REDUCED_MOTION:reduced,
    __hvIsSkipping:()=>skipping,cameraFlash:0,cameraFlashColor:'255,218,126',
    window:{HonVietSfx:{play:(cue,o)=>{plays.push([cue,o]);return Promise.resolve();}}},
    battleCharacterBody:u=>({centerX:u.x,topY:u.y-140,footY:u.y,height:140}),
    Core:{clamp:(n,a,b)=>Math.max(a,Math.min(b,n))}});
  vm.runInContext(runtime,c);
  c.unit={id:'a',x:300,y:400,hp:100};c.unit2={id:'b',x:500,y:400,hp:100};
  return {c,plays,tick:n=>{now+=n;},now:()=>now};
}
test('a crit holds the frame and plays the crack once, with no white flash',()=>{
  const {c,plays,now}=ctx();
  vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −4800","#f00",true)',c);
  assert.equal(c.battleHitStopUntil,now()+c.BATTLE_CRIT_FEEL.holdMs);
  assert.equal(c.cameraFlash,0);assert.equal(c.cameraFlashColor,'255,218,126');assert.ok(!/cameraFlash\s*=|255,255,255/.test(runtime));
  assert.equal(plays.length,1,'one crack for the whole burst, not one per line');
  const [cue,o]=plays[0];
  assert.equal(cue,'hong-thuong-impact');assert.equal(o.group,'combat');assert.equal(o.sampleCue,'dominant');
  assert.deepEqual({...o.accent},{before:60,after:220});
  assert.ok(c.floaters.filter(f=>f.isCrit).length>=3,'the crit still bursts into its lines');
});
test('render clock stands still during the hold, then returns to real time',()=>{
  const {c,now}=ctx();
  vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −4800","#f00",true)',c);
  const t=now();
  assert.equal(c.battleHitStopTime(t+5),t+5);
  assert.equal(c.battleHitStopTime(t+30),t+5);
  assert.equal(c.battleHitStopTime(t+70),t+5);
  assert.equal(c.battleHitStopTime(t+80),t+80);
  assert.equal(c.battleHitStopTime(t+96),t+96);
});
test('crits landing together share one hold and crack; a later crit gets its own',()=>{
  const {c,plays,tick}=ctx();
  vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −4800","#f00",true)',c);tick(40);
  vm.runInContext('addBattleHitFloater(unit2,"BẠO KÍCH −5200","#f00",true)',c);
  assert.equal(plays.length,1);
  tick(400);vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −3100","#f00",true)',c);
  assert.equal(plays.length,2);
});
test('normal hits do nothing extra; reduced motion keeps only the sound; muted or skipping plays nothing',()=>{
  let k=ctx();vm.runInContext('addBattleHitFloater(unit,"−4800","#ff0")',k.c);
  assert.equal(k.plays.length,0);assert.equal(k.c.battleHitStopUntil,0);assert.equal(k.c.cameraFlash,0);
  k=ctx({reduced:true});vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −4800","#f00",true)',k.c);
  assert.equal(k.plays.length,1);assert.equal(k.c.battleHitStopUntil,0);assert.equal(k.c.cameraFlash,0);
  k=ctx({sound:false});vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −4800","#f00",true)',k.c);
  assert.equal(k.plays.length,0);assert.ok(k.c.battleHitStopUntil>0);
  k=ctx({skipping:true});vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −4800","#f00",true)',k.c);
  assert.equal(k.plays.length,0);assert.equal(k.c.battleHitStopUntil,0);
});
test('a warm ult flash already brighter keeps its colour',()=>{
  const {c}=ctx();c.cameraFlash=.3;
  vm.runInContext('addBattleHitFloater(unit,"BẠO KÍCH −4800","#f00",true)',c);
  assert.equal(c.cameraFlashColor,'255,218,126');assert.equal(c.cameraFlash,.3);
});
test('battle.html embeds the runtime verbatim and runs its render clock through the hit-stop',()=>{
  const html=readFileSync('battle.html','utf8');
  assert.ok(html.includes(runtime));
  assert.match(html,/__hvBattlePaintAt=time;\n[^\n]*\n    time=battleHitStopTime\(time\);\n    resizeCanvas\(\);\n    const delta = /);
});
test('the crack cue is a recorded game file',()=>{
  const sfx=readFileSync('src/ui/audio-sfx-runtime.js','utf8');
  assert.match(sfx,/'hong-thuong-impact':'hong-thuong\/impact\.wav'/);
  assert.ok(readFileSync('assets/audio/sfx/hong-thuong/impact.wav').length>1000);
});
