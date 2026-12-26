// Cự Lực Đô Vật (Thổ SSR, đột kích): Quăng Người Như Quăng Bị, Cả Sới Cùng Bay, Trụ Đất Ngàn Cân ([Lệch Thế]).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const ME='1:cu_luc',hits=(e,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===ME&&(!target||x.targetId===target));
const sum=l=>l.reduce((v,x)=>v+x.amount,0),near=(a,b,tol=.012)=>Math.abs(a-b)<=tol*b;
const has=(e,id,type)=>e.unit(id).statuses.some(s=>s.type===type);
/** What 100% ATK deals to an untouched foe. */
const unit=(()=>{const e=make([H('cu_luc'),H('a',2,0,{hp:100,maxHp:100}),H('b',2,3)]);e.act(ME,'basic');return hits(e,'2:b')[0].amount/(.65+100*.03/1000);})();

test('basic: the front foe facing him is thrown at the back foe nearest to it, both take the hit once',()=>{
 const e=make([H('cu_luc',1,1),H('a',2,0),H('b',2,1),H('c',2,3),H('d',2,4)]);e.act(ME,'basic');
 assert.deepEqual(hits(e).map(x=>x.targetId),['2:b','2:d']);assert.ok(near(hits(e,'2:b')[0].amount,unit*.65));
 assert.ok(has(e,'2:b','lechThe'));assert.ok(!has(e,'2:d','lechThe'));
});
test('basic: the foe that is hit takes 3% of the thrown foe\'s max HP on top, never more than 60% ATK',()=>{
 for(const [hp,extra] of [[10000,.3],[20000,.6],[1e6,.6]]){const e=make([H('cu_luc',1,1),H('b',2,1,{hp,maxHp:hp}),H('d',2,4)]);e.act(ME,'basic');assert.ok(near(hits(e,'2:d')[0].amount,unit*(.65+extra)),`${hp}`);}
});
test('basic: with no back row the nearest other foe is hit; a lone foe is slammed on the spot for 130%',()=>{
 const e=make([H('cu_luc',1,1),H('a',2,0),H('b',2,1)]);e.act(ME,'basic');assert.deepEqual(hits(e).map(x=>x.targetId),['2:b','2:a']);
 const f=make([H('cu_luc',1,1),H('b',2,1)]);f.act(ME,'basic');assert.equal(hits(f).length,1);assert.ok(near(hits(f)[0].amount,unit*1.3));assert.ok(has(f,'2:b','lechThe'));
});
test('off balance: the thrown foe takes 15% more, and only until its time is up',()=>{
 const e=make([H('cu_luc',1,1),H('b',2,1)]);e.act(ME,'basic');e.act(ME,'basic');assert.ok(near(hits(e)[1].amount/hits(e)[0].amount,1.15));
 e.beginRound(3);e.beginRound(4);assert.ok(!has(e,'2:b','lechThe'));
});
test('ultimate: every foe takes 30+30+30+110% and loses 20% armour; the one with most HP is grabbed',()=>{
 const e=make([H('cu_luc',1,1),H('a',2,0),H('b',2,1,{hp:2e6,maxHp:2e6}),H('c',2,4)]);const cast=e.act(ME,'ultimate');
 assert.equal((cast.targetIds||[])[0]||hits(e)[0].targetId,'2:b');
 for(const id of ['2:a','2:b','2:c']){assert.equal(hits(e,id).length,4);assert.ok(near(sum(hits(e,id)),unit*2),id);assert.ok(has(e,id,'armorDown'));}
 assert.ok(has(e,'2:b','lechThe'));assert.ok(!has(e,'2:a','lechThe'));assert.equal(e.unit(ME).energy,40);
});
test('passive: he keeps his square, others do not',()=>{
 const e=make([H('cu_luc',1,1),H('a',2,0)]);assert.equal(e.canMove(ME),false);assert.equal(e.canMove('2:a'),true);
});
// ---- phần vẽ: địch bị nhấc và ném
const hero=JSON.parse(readFileSync('assets/characters/cu-luc/hero.json','utf8')),A=hero.battle.actions;
const flat=o=>JSON.stringify(o).match(/#[0-9a-f]{6}/gi)||[];
test('both skills paint the grabbed foe themselves and give every foe back to its own square before the end',()=>{
 for(const a of [A.basic,A.ultimate]){const s=a.acting,G=s.grapple;assert.ok(s.scene&&s.front.to<=a.recovery+1);
  for(const t of [G.weapon,G.others]){for(let i=1;i<t.length;i++)assert.ok(t[i].at>=t[i-1].at,JSON.stringify(t[i]));
   const end=t.reduce((l,k)=>({...l,...k}),{ref:'home',dx:0,dy:0,rot:0,r:0,sx:1,sy:1,fall:0});
   assert.equal(end.ref,'own');for(const k of ['dx','dy','r','fall','piv'])assert.equal(end[k]||0,0,k);assert.equal(end.rot%360,0);assert.ok(end.at<=s.front.to);}
  const k=s.keys.reduce((l,q)=>({...l,...q}),{ref:'home',dx:0,dy:0});assert.deepEqual([k.ref,k.dx,k.dy],['home',0,0]);
  for(const c of flat(a))assert.ok(Math.min(...[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)))<200,`white ${c}`);}
});
test('basic: the throw lands on the hit marker, he never plays the run clip, and it stays smaller than the ultimate',()=>{
 const G=A.basic.acting.grapple.weapon,hit=G.find(k=>k.ref==='mate');assert.equal(hit.at,A.basic.hits[0]);
 assert.ok(!JSON.stringify(A.basic).includes('"run"'));assert.ok(!A.basic.acting.grades&&!A.basic.acting.cam&&A.basic.recovery<=1500);
 assert.equal(A.ultimate.hits.length,4);assert.equal(A.ultimate.hits[3],A.ultimate.acting.grapple.weapon.find(k=>k.fall===1&&k.ease==='in').at);
});
test('his hero-screen line and sounds are packaged and wired to him',()=>{
 assert.match(readFileSync('index.html','utf8'),/cu_luc[^\n]{0,80}voice-cu-luc-hero\.mp3/);assert.ok(readFileSync('assets/audio/voice-cu-luc-hero.mp3').length>20000);
 const cues=new Set([...A.basic.sfx,...A.ultimate.sfx].map(s=>s.cue));for(const c of cues)assert.ok(hero.sfx[c],c);
 for(const f of Object.values(hero.sfx))assert.ok(readFileSync('assets/audio/sfx/'+f).length>5000,f);
});
