// Tuyết Vô Ngân (Thủy SSR, sát thủ): Nhất Bộ Vô Ngân, Nhất Thiểm Khai Tuyết, Vết Tuyết Ngủ ([Vết Tuyết]).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e7,maxHp:1e7,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const ME='1:tuyet_vo_ngan',hits=(e,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===ME&&(!target||x.targetId===target));
const sum=l=>l.reduce((v,x)=>v+x.amount,0),near=(a,b,tol=.01)=>Math.abs(a-b)<=tol*b;
const marks=(e,id)=>e.unit(id).statuses.filter(s=>s.type==='vetTuyet').reduce((v,s)=>v+(s.stacks||1),0),opened=e=>e.events.filter(x=>x.type==='tuyetKhai');
/** What 100% ATK deals to an untouched foe. */
const unit=(()=>{const e=make([H('tuyet_vo_ngan'),H('a',2,0)]);e.act(ME,'basic');return hits(e)[0].amount/.4;})();
const foes=()=>[H('a',2,0),H('b',2,1,{atk:1500}),H('c',2,2),H('d',2,4)];

test('basic: 40% now on the foe with the highest ATK, and one cut that sleeps; the next basics stay on it',()=>{
 const e=make([H('tuyet_vo_ngan'),...foes()]);e.act(ME,'basic');
 assert.deepEqual(hits(e).map(x=>x.targetId),['2:b']);assert.ok(near(hits(e)[0].amount,unit*.4));assert.equal(marks(e,'2:b'),1);assert.equal(opened(e).length,0);
 e.unit('2:c').atk=9000;e.act(ME,'basic');assert.equal(marks(e,'2:b'),2);
});
test('passive: the third cut opens all three at once, 90% each and 15% stronger, and none is left',()=>{
 const e=make([H('tuyet_vo_ngan'),...foes()]);for(let i=0;i<3;i++)e.act(ME,'basic');
 assert.equal(opened(e).length,1);assert.equal(marks(e,'2:b'),0);
 assert.ok(near(sum(hits(e,'2:b')),unit*(3*.4+3*.9*1.15)));
});
test('passive: a marked foe that uses its ultimate opens its cuts; its basic, or another foe, does not',()=>{
 const e=make([H('tuyet_vo_ngan'),...foes()]);e.act(ME,'basic');e.act('2:b','basic');e.act('2:a','ultimate');assert.equal(opened(e).length,0);
 const before=sum(hits(e,'2:b'));e.act('2:b','ultimate');assert.equal(opened(e).length,1);assert.equal(marks(e,'2:b'),0);assert.ok(near(sum(hits(e,'2:b'))-before,unit*.9),'one cut alone has no bonus');
});
test('passive: a cut that nobody touched opens by itself when its time is up',()=>{
 const e=make([H('tuyet_vo_ngan'),...foes()]);e.act(ME,'basic');
 e.beginRound(2);assert.equal(opened(e).length,0);e.beginRound(5);
 assert.equal(opened(e).length,1);assert.equal(marks(e,'2:b'),0);
});
test('ultimate: one foe takes four hits 15:15:15:55, together 200% ATK for every living foe',()=>{
 for(const n of [2,4]){const e=make([H('tuyet_vo_ngan'),...foes().slice(0,n)]);e.act(ME,'ultimate');const l=hits(e);
  assert.equal(new Set(l.map(x=>x.targetId)).size,1);assert.equal(l.length,4);assert.ok(near(l[3].amount/l[0].amount,55/15,.02));
  assert.ok(near(sum(l),unit*Math.max(2.8,2*n)),`${n} foes`);}
});
test('ultimate: it goes to the foe with the most cuts, then the weakest, and its last hit opens the cuts',()=>{
 const e=make([H('tuyet_vo_ngan'),...foes()]);e.act(ME,'basic');e.unit('2:c').hp=5e6;e.act(ME,'ultimate');
 assert.ok(hits(e).every(x=>x.targetId==='2:b'));assert.equal(opened(e).length,1);assert.equal(marks(e,'2:b'),0);
 const f=make([H('tuyet_vo_ngan'),...foes()]);f.unit('2:c').hp=5e6;f.act(ME,'ultimate');assert.ok(hits(f).every(x=>x.targetId==='2:c'));
});
test('the cuts can finish a foe, stop there, and outlive the hero who made them',()=>{
 const e=make([H('tuyet_vo_ngan'),H('b',2,1,{hp:1e4,maxHp:1e4})]);e.act(ME,'basic');e.unit('2:b').hp=10;e.act('2:b','ultimate');assert.equal(e.unit('2:b').hp,0);
 const f=make([H('tuyet_vo_ngan'),H('p',1,1),...foes()]);f.act(ME,'basic');Object.assign(f.unit(ME),{hp:0,dead:true});f.act('2:b','ultimate');assert.equal(opened(f).length,1);assert.equal(marks(f,'2:b'),0);
});
test('in the staged battle the cuts wait until the foe is back in its place: battle.html opens them once, after every ultimate',()=>{
 const e=createSplusCombat({units:[H('tuyet_vo_ngan'),...foes()],rng:()=>.5,staged:true});e.start();e.act(ME,'basic');e.act('2:b','ultimate');assert.equal(opened(e).length,0);
 e.afterUltimate('2:b');assert.equal(opened(e).length,1);assert.equal(marks(e,'2:b'),0);e.afterUltimate('2:b');e.afterUltimate('nobody');assert.equal(opened(e).length,1);
 const src=readFileSync('battle.html','utf8');assert.equal(src.split('afterUltimate?.(').length,2);assert.match(src,/SPLUS42\.create\(\{units, mutate:true, staged:true,/);
});
test('the art on the foe shows as many cuts as it carries: two breathing frames for one, two and three',()=>{
 const src=readFileSync('src/runtime/authored-hero.js','utf8'),line=src.split('\n').find(l=>l.startsWith('function authoredPerchCells'));
 const cells=vm.runInNewContext(`(${line.replace('function authoredPerchCells','function')})`),hero=JSON.parse(readFileSync('assets/characters/tuyet-vo-ngan/hero.json','utf8'));
 const clip=JSON.parse(readFileSync('assets/vfx/tuyet-vo-ngan/provenance.json','utf8')).clips['vfx-scar'];assert.equal(clip.frames,6);
 assert.deepEqual([1,2,3,9].map(n=>[...cells(hero.battle.perch,n,clip)]),[[0,2],[2,2],[4,2],[4,2]]);assert.equal(cells({},2,clip),null);
});
test('his hero-screen line is packaged and wired to him',()=>{
 const html=readFileSync('index.html','utf8');assert.match(html,/tuyet_vo_ngan[^\n]{0,80}voice-tuyet-vo-ngan-hero\.mp3/);assert.ok(readFileSync('assets/audio/voice-tuyet-vo-ngan-hero.mp3').length>20000);
});
