import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
// Owner 02/12/2026 (Hoả Tinh Lân ulti): night-black dim instead of green, jump peak >= 2x the enemy body,
// slam lands on the punch-down frame 13 with Nguyet Diep's ground quake.
// 24/12/2026: the owner approved a staged ultimate for this hero (tests/ult-painted-scene.test.mjs), so the shared jump and quake
// paths below are exercised with the ultimate the hero had before, frozen in tests/fixtures/ults-before-scene.json.
const hero=JSON.parse(readFileSync('tests/fixtures/ults-before-scene.json','utf8'))['hoa-tinh-lan'];
const nd=JSON.parse(readFileSync('assets/characters/nguyet-diep/hero.json','utf8'));
const u=hero.battle.actions.ultimate;
const src=readFileSync('src/runtime/authored-hero.js','utf8');
const clock=readFileSync('src/runtime/vfx-clock.js','utf8');
const part=src.slice(src.indexOf('function authoredClipProgress('),src.indexOf('function authoredBodyFrame('));
const scope=vm.createContext({Math,Number,globalThis:{}});
vm.runInContext(clock+part+';function authoredBodyHeight(u){return u.h}',scope);
const offset=vm.runInContext('authoredJumpOffset',scope);
const clk={release:1900,end:6037,speed:1.2,original:4137,duration:2000,rate:4137/2000};
const wall=vm.runInContext('vfxClockWall',scope);
const def={clips:{ultimate:{frames:18,durationMs:6037}},battle:{actions:{ultimate:u}}};
const m={kind:'ultimate',clock:clk};
const enemy={h:150};
const frameOf=s=>Math.min(17,Math.floor(wall(clk,s)/wall(clk,6037)*18));

test('ultimate dim is night-black at high coverage (no green tint)',()=>{
 const d=u.cinematic.dim,c=d.color.replace('#','');
 const [r,g,b]=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));
 assert.ok(d.alpha>=0.8&&d.alpha<=0.88,`alpha ${d.alpha}`);
 assert.ok(Math.max(r,g,b)<=24,`colour ${d.color} near black`);
 assert.ok(g<=b+4,'no green cast');
});

test('jump peak reaches >= 2x the target enemy body height, feet back on ground at frame 13',()=>{
 let peak=0,peakFrame=-1;
 for(let s=0;s<=6037;s+=2){const y=offset(def,m,s,enemy);if(y>peak){peak=y;peakFrame=frameOf(s);}
  if(frameOf(s)>=13)assert.equal(y,0,`grounded at frame ${frameOf(s)}`);}
 assert.ok(peak>=2*enemy.h,`peak ${peak} vs enemy ${enemy.h}`);
 assert.ok(peakFrame>=6&&peakFrame<=11,`peak around the airborne frames (${peakFrame})`);
 assert.equal(offset(def,m,0,enemy),0,'starts on the ground');
 // the slam: last airborne sample right before frame 13 is already low (straight drop)
 let s=0;while(frameOf(s)<13)s++;assert.ok(offset(def,m,s-30,enemy)<peak*0.5);
});

test('ground quake is Hoả Tinh Lân\'s own branch (params copied from Nguyet Diep, code not shared) on the frame-13 slam hit',()=>{
 assert.equal(u.quake.hit,0);
 assert.equal(u.quake.shake,nd.battle.actions.ultimate.area.shake);
 assert.equal(frameOf(u.hits[u.quake.hit]),13,'hit 0 is on the punch-down frame');
 assert.ok(u.quake.repeat>=3);
 assert.match(src,/const qk=spec\.quake;/);
 assert.match(src,/authoredQuakeFrames\(Number\(qk\.shake\)/);
 assert.match(src,/if\(cv\?\.animate\)cv\.animate\(\[\{transform:'translate\(0,0\)'\},\{transform:`translate\(\$\{jolt\}px/);
 assert.doesNotMatch(src,/authoredQuakeFrames\(jolt\)/,'Nguyet Diep jolt path must not call the quake function');
});
