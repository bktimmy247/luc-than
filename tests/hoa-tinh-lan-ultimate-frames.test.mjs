import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
// Owner 30/11/2026 (bug Hoả Tinh Lân): with the fixed-phase VFX clock the ultimate
// clip was compressed to ~2.07x source rate after the release, so 6 of 18 frames
// (punch-down, explosion tail) never landed on screen — the body flashed to the last
// frame while the lead-in crawled at 1.2x. authoredBodyFrame now stretches the ULTIMATE
// clip uniformly across the motion's own wall time: every frame keeps an equal share,
// all 18 always play, and the hit/shake markers (mapped by the same clock) stay on the
// punch frame. Timing configuration (release 1900, fixed phase 2000ms) is untouched.
const src=readFileSync('src/runtime/authored-hero.js','utf8');
const body=src.slice(src.indexOf('function authoredBodyFrame('),src.indexOf('// A melee hero walks'));
const clock=readFileSync('src/runtime/vfx-clock.js','utf8');
const scope=vm.createContext({Math,Number,globalThis:{}});
vm.runInContext(clock+body+';globalThis.authoredBodyFrame=authoredBodyFrame',scope);
// Hoả Tinh Lân ultimate: release 1900, source end 6037 (vfxEnd), configured phase 2000 (vfx-timing.json).
const clockHtl={release:1900,end:6037,speed:1.2,original:4137,duration:2000,rate:4137/2000};
const wallFn=vm.runInContext('vfxClockWall',scope);
const wall=wallFn(clockHtl,6037); // ~3583ms at x1
const clip={frames:18,durationMs:6037};
const def={clips:{ultimate:clip,idle:clip},battle:{actions:{}}};
// authoredBodyFrame receives SOURCE time (vfxClockAge output); it maps it back to wall time itself.
const frameAt=srcMs=>vm.runInContext('authoredBodyFrame',scope)(def,{kind:'ultimate',clock:clockHtl},srcMs);

test('Hoả Tinh Lân ultimate plays all 18 frames, none skipped',()=>{
 const seen=new Set();
 for(let src=0;src<=6037;src++)seen.add(frameAt(src));
 assert.equal(seen.size,18,`frames seen: ${[...seen].sort((a,b)=>a-b).join(',')}`);
});

test('each ultimate frame gets an equal share of the wall time (uniform rate)',()=>{
 const startWall=new Map();
 for(let src=0;src<=6037;src++){const f=frameAt(src);if(!startWall.has(f))startWall.set(f,wallFn(clockHtl,src));}
 for(let f=0;f<18;f++){
  const expected=f*wall/18,actual=startWall.get(f);
  assert.ok(Math.abs(actual-expected)<=1.5,`frame ${f} shows from wall ${actual.toFixed(1)}ms, expected ${expected.toFixed(1)}`);
 }
});

test('the punch-down frame stays on screen at both authored hits (shake sync intact)',()=>{
 // spec.hits = [4292,4625] source ms; the runtime waits vfxClockWall(clock,at) before striking.
 const hit0=wallFn(clockHtl,4292),hit1=wallFn(clockHtl,4625);
 const f0=frameAt(4292),f1=frameAt(4625);
 assert.equal(f0,13,'hit 0 lands on the punch-down frame');
 assert.ok(f1>=f0&&f1<=14,`hit 1 frame ${f1}`);
 // The old mapping put hit 0 on frame 12 (4292/6037*18=12.8): one frame too early.
});

test('basic clips keep the raw elapsed mapping (no regression for the fast flight)',()=>{
 const c={frames:18,durationMs:6037};
 const def={clips:{basic:c},battle:{actions:{}}};
 assert.equal(vm.runInContext('authoredBodyFrame',scope)(def,{kind:'basic'},100),Math.floor(100/6037*18));
 assert.equal(vm.runInContext('authoredBodyFrame',scope)(def,{kind:'basic'},3000),Math.floor(3000/6037*18));
});
