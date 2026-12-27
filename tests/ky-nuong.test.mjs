// Thiên Cục Kỳ Nương (Thủy SSR, pháp sư): Lạc Tử Định Vị, Thiên Cục Chiếu Tướng, Quân Đã Đặt ([Quân Cờ] / [Lệch Thế]).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e7,maxHp:1e7,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const ME='1:ky_nuong',has=(u,t)=>u.statuses.some(s=>s.splus&&s.type===t);
const hits=(e,src,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===src&&(!target||x.targetId===target));
const sum=l=>l.reduce((v,x)=>v+x.amount,0),near=(a,b,tol=.01)=>Math.abs(a-b)<=tol*b;
/** What 100% ATK deals to an untouched foe. */
const unit=(()=>{const e=make([H('ky_nuong'),H('a',2,0)]);e.act(ME,'basic');return hits(e,ME)[0].amount;})();
const five=x=>[H('ky_nuong'),H('a',2,0),H('b',2,1,{maxHp:2e7,hp:2e7}),H('c',2,2),H('d',2,4,{atk:3000}),H('w',2,5,{hp:5e6}),...(x||[])];

test('basic: one piece on a front foe, 100% ATK, the square is marked',()=>{
 const e=make([H('ky_nuong'),H('a',2,0),H('b',2,4)]);e.act(ME,'basic');
 assert.equal(hits(e,ME).length,1);assert.equal(hits(e,ME)[0].targetId,'2:a');assert.ok(has(e.unit('2:a'),'quanCo'));assert.ok(!has(e.unit('2:b'),'quanCo'));
});
test('basic: prefers a front foe whose square is still empty; the opposite one when all are taken',()=>{
 const e=make([H('ky_nuong'),H('a',2,0),H('b',2,1),H('c',2,2)]);const order=[];
 for(let i=0;i<4;i++){order.push(e.targets(ME,'basic')[0].id);e.act(ME,'basic');}
 assert.deepEqual(new Set(order.slice(0,3)).size,3);assert.equal(order[0],'2:a');assert.equal(order[3],'2:a');
});
test('passive: whoever stands on the square takes 10% more; the piece stays when the foe leaves',()=>{
 const e=make([H('ky_nuong'),H('x',1,1),H('a',2,0),H('b',2,3)]);
 e.act('1:x','basic','2:a');const plain=hits(e,'1:x')[0].amount;
 e.act(ME,'basic','2:a');e.act('1:x','basic','2:a');assert.ok(near(hits(e,'1:x')[1].amount,plain*1.1,.005));
 e.unit('2:a').slot=3;e.unit('2:b').slot=0;e.beginTurn('2:a');
 assert.ok(!has(e.unit('2:a'),'quanCo'));assert.ok(has(e.unit('2:b'),'quanCo'),'the newcomer inherits the square');
});
test('passive: at most 3 squares, each gone after 3 rounds',()=>{
 const e=make([H('ky_nuong'),H('a',2,0),H('b',2,1),H('c',2,2),H('d',2,3)]);
 for(const id of ['2:a','2:b','2:c'])e.act(ME,'basic',id);
 assert.equal(['2:a','2:b','2:c'].filter(i=>has(e.unit(i),'quanCo')).length,3);
 e.unit('2:a').slot=3;e.unit('2:d').slot=0;e.unit('2:c').hp=0;e.unit('2:c').dead=true;e.unit('2:b').slot=5;e.beginTurn('2:b');e.act(ME,'basic','2:d');
 e.beginRound(2);e.beginRound(3);assert.ok(has(e.unit('2:d'),'quanCo'));e.beginRound(4);assert.ok(!has(e.unit('2:d'),'quanCo'));
});
test('ultimate: the strongest back foe and the toughest front foe trade squares, once, and both are off balance afterwards',()=>{
 const e=make(five());e.act(ME,'ultimate');
 assert.equal(e.unit('2:d').slot,1);assert.equal(e.unit('2:b').slot,4);
 const moves=e.events.filter(x=>x.type==='displacement');assert.equal(moves.length,1);assert.equal(moves[0].swappedId,'2:b');
 assert.deepEqual(['2:a','2:b','2:c','2:d','2:w'].filter(i=>has(e.unit(i),'lechThe')),['2:b','2:d']);
});
test('ultimate: 100% ATK on every foe, then 100% × living foes on the one with the least HP: 200% per foe in total',()=>{
 const e=make(five());e.act(ME,'ultimate');
 for(const id of ['2:a','2:b','2:c','2:d'])assert.ok(near(sum(hits(e,ME,id)),unit),id);
 const w=hits(e,ME,'2:w');assert.equal(w.length,4);assert.ok(near(sum(w.slice(2)),unit*5));assert.ok(near(w[2].amount/w[3].amount,7/3,.02));
 assert.ok(near(sum(hits(e,ME)),unit*10));
});
test('ultimate: alone against her, a foe takes 200% and is thrown off balance without a swap',()=>{
 const e=make([H('ky_nuong'),H('a',2,3)]);e.act(ME,'ultimate');assert.ok(near(sum(hits(e,ME)),unit*2));assert.ok(has(e.unit('2:a'),'lechThe'));assert.equal(e.events.filter(x=>x.type==='displacement').length,0);
});
test('ultimate: a stunned, sleeping or rooted foe holds its square; the strongest foe is off balance instead',()=>{
 for(const [who,type] of [['2:d','stun'],['2:b','sleep'],['2:d','root'],['2:b','entangle']]){
  const e=make(five());e.addStatus(ME,who,{type,turns:2,polarity:'debuff'});e.act(ME,'ultimate');
  assert.equal(e.unit('2:d').slot,4,type);assert.equal(e.unit('2:b').slot,1,type);assert.deepEqual(['2:a','2:b','2:c','2:d','2:w'].filter(i=>has(e.unit(i),'lechThe')),['2:d'],type);
 }
});
test('Lệch Thế: 15% more damage taken, two rounds, a cleanse takes it off',()=>{
 const e=make([H('ky_nuong'),H('x',1,1),H('a',2,0)]);e.act('1:x','basic','2:a');const plain=hits(e,'1:x')[0].amount;
 e.act(ME,'ultimate');e.act('1:x','basic','2:a');assert.ok(near(hits(e,'1:x')[1].amount,plain*1.15,.005));
 e.cleanse('2:a');assert.ok(!has(e.unit('2:a'),'lechThe'));
});
test('ultimate: the wave may finish the weakest foe, the checkmate then falls on the next one; an empty field ends it quietly',()=>{
 const e=make([H('ky_nuong'),H('a',2,0,{hp:10}),H('b',2,1,{hp:5e6}),H('c',2,2)]);e.act(ME,'ultimate');
 assert.ok(e.unit('2:a').dead);assert.equal(hits(e,ME,'2:b').length,4);
 const all=make([H('ky_nuong'),H('a',2,0,{hp:10}),H('b',2,4,{hp:10})]);assert.ok(all.act(ME,'ultimate').ok);assert.ok(all.unit('2:a').dead&&all.unit('2:b').dead);
});
test('deferred cast (the battle on screen): same squares, same weakest foe, same damage as the headless one',()=>{
 const a=make(five()),b=make(five());a.act(ME,'ultimate');
 const cast=b.act(ME,'ultimate',undefined,{deferAuthored:true});assert.equal(cast.board.swap,true);assert.equal(cast.board.rear,'2:d');assert.equal(cast.board.lead,'2:b');
 for(let i=0;i<2;i++)for(const id of cast.targetIds)b.resolveAuthoredImpact(ME,cast.castId,id,i);
 const prey=b.unit(ME).splus.memory.authoredCast.kyNuong.prey;assert.equal(prey,'2:w');
 for(let i=2;i<4;i++)b.resolveAuthoredImpact(ME,cast.castId,prey,i);b.finishAuthoredCast(ME,cast.castId);
 assert.equal(sum(hits(a,ME)),sum(hits(b,ME)));assert.deepEqual(a.units.map(u=>u.slot),b.units.map(u=>u.slot));
});
test('Cự Lực keeps his square: the swap leaves him where he stands',()=>{
 const e=make([H('ky_nuong'),H('x',2,1,{maxHp:2e7,hp:2e7}),H('cu_luc',2,4,{atk:5000}),H('z',2,5)]);e.act(ME,'ultimate');assert.equal(e.unit('2:cu_luc').slot,4);
});
test('every other hero can be moved by the swap without losing a turn or a square',()=>{
 const ids=[...readFileSync('src/domain/hero/hero-tiers.mjs','utf8').matchAll(/(\w+): 's+r?'/g)].map(m=>m[1]).filter(k=>k!=='ky_nuong'&&k!=='cu_luc');assert.ok(ids.length>70);
 for(const k of ids){const e=make([H('ky_nuong'),H('x',2,1,{maxHp:2e7,hp:2e7}),H(k,2,4,{atk:5000}),H('z',2,5)]);e.act(ME,'ultimate');
  assert.deepEqual(e.units.filter(u=>u.team===2).map(u=>u.slot).sort(),[1,4,5],k);assert.equal(e.unit('2:'+k).slot,1,k);assert.ok(e.act('2:'+k,'basic').ok,k);}
});
test('her text says the numbers of the engine',()=>{
 const h=JSON.parse(readFileSync('assets/characters/ky-nuong/hero.json','utf8')).kit;
 for(const [t,l] of [[h.basic.desc,['100% Công']],[h.passive.desc,['tối đa 3 ô','3 hiệp','10%']],[h.ultimate.desc,['15%','2 hiệp','100% Công','số địch còn sống']]])for(const x of l)assert.ok(t.includes(x),x);
});
test('staging: the pair glides to each other’s square and the later hits single one foe out',()=>{
 const src=readFileSync('src/runtime/authored-hero.js','utf8'),fn=/function authoredBoardAt[\s\S]*?\n\}/.exec(src)[0],at=new Function(fn+';return authoredBoardAt;')();
 const P=[{x:100,y:50},{x:300,y:80}];
 assert.deepEqual([at(P,0,0,40).x,at(P,0,1,40).x,at(P,1,0,40).x,at(P,1,1,40).x],[100,300,300,100]);assert.ok(Math.abs(at(P,0,1,40).y-80)<1e-6);
 assert.ok(at(P,0,.5,40).y<at(P,0,.5,40).ground-39);assert.ok(at(P,1,.5,40).y>at(P,1,.5,40).ground-6,'the front foe stays on the floor');
 const u=JSON.parse(readFileSync('assets/characters/ky-nuong/hero.json','utf8')).battle.actions.ultimate;assert.equal(u.hitTargets,'prey');assert.equal(u.hits.length,4);assert.ok(u.swap.from<u.hits[0]);
});
test('Kỳ Nương speaks on the hero screen only, and the line stops when it closes',()=>{
 const at=p=>new URL('../'+p,import.meta.url),index=readFileSync(at('index.html'),'utf8'),hero=JSON.parse(readFileSync(at('assets/characters/ky-nuong/hero.json'),'utf8'));
 assert.ok(index.includes("ky_nuong:{hero:'assets/audio/voice-ky-nuong-hero.mp3'}"));assert.ok(existsSync(at('assets/audio/voice-ky-nuong-hero.mp3')));
 assert.match(index,/ST\.screen==='heroDetail'&&_lucAnhVoice\)_lucAnhVoice\.pause\(\)/);
 assert.ok(!JSON.stringify(hero.sfx||hero).includes('voice-'),'no shout during the ultimate');
});
