// Huyền Cầm Vô Mục (Kim SSR, hỗ trợ): Nhất Huyền Điểm Phách, Thất Âm Tỏa Trận ([Dây Căng]), Nghe Phách Đếm Âm ([Âm]).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e7,maxHp:1e7,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const ME='1:huyen_cam',hits=(e,src,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===src&&(!target||x.targetId===target));
const sum=l=>l.reduce((v,x)=>v+x.amount,0),near=(a,b,tol=.01)=>Math.abs(a-b)<=tol*b;
/** What 100% ATK deals to an untouched foe. */
const unit=(()=>{const e=make([H('huyen_cam'),H('a',2,0)]);e.act(ME,'basic');return hits(e,ME)[0].amount/.8;})();
const foes=()=>[H('a',2,0),H('b',2,1),H('c',2,2),H('d',2,4)],mates=()=>['p','q','r','s','t'].map((k,i)=>H(k,1,i+1));
const mark=(e,type)=>e.hud(ME).find(x=>x.type===type)?.stacks||0;

test('basic: 80% on the opposite foe, the echo 30% on the one standing next to it, nobody else',()=>{
 const e=make([H('huyen_cam'),...foes()]);e.act(ME,'basic');
 const l=hits(e,ME);assert.deepEqual(l.map(x=>x.targetId),['2:a','2:b']);assert.ok(near(l[0].amount,unit*.8));assert.ok(near(l[1].amount,unit*.3));
});
test('basic: the echo still rings when the first foe falls, and a lone foe takes no echo',()=>{
 const e=make([H('huyen_cam'),H('a',2,0,{hp:1,maxHp:1}),H('b',2,1)]);e.act(ME,'basic');assert.equal(e.unit('2:a').hp,0);assert.equal(hits(e,ME,'2:b').length,1);
 const f=make([H('huyen_cam'),H('a',2,0)]);f.act(ME,'basic');assert.equal(hits(f,ME).length,1);
});
test('passive: he plays by ear, so nothing of his misses; a teammate still can',()=>{
 const e=make([H('huyen_cam',1,0,{accuracy:1}),H('p',1,1,{accuracy:1}),H('a',2,0,{evasion:90}),H('b',2,1,{evasion:90})]);
 e.act(ME,'basic');e.act('1:p','basic');e.act(ME,'ultimate');
 assert.equal(e.events.filter(x=>x.type==='miss'&&x.sourceId===ME).length,0);assert.equal(e.events.filter(x=>x.type==='miss'&&x.sourceId==='1:p').length,1);
});
test('passive: every finished action of the team is one note, his own included; foes do not count',()=>{
 const e=make([H('huyen_cam'),...mates(),...foes()]);
 e.act(ME,'basic');assert.equal(mark(e,'amPhach'),1);e.act('1:p','basic');assert.equal(mark(e,'amPhach'),2);e.act('2:a','basic');assert.equal(mark(e,'amPhach'),2);
});
test('passive: the seventh note rings 25% on every foe, gives its author 15 rage and starts the count again',()=>{
 const e=make([H('huyen_cam'),H('p',1,1,{energy:0}),...foes()]);
 for(let i=0;i<6;i++)e.act(ME,'basic');const before=hits(e,ME).length,rage=e.unit('1:p').energy;assert.equal(mark(e,'amPhach'),6);
 e.act('1:p','basic');const ring=hits(e,ME).slice(before);assert.equal(ring.length,4);for(const x of ring)assert.ok(near(x.amount,unit*.25));
 assert.equal(e.unit('1:p').energy-rage,30,'15 for the basic, 15 for the seventh note');assert.equal(mark(e,'amPhach'),0);
});
test('ultimate: 25, 25, 50% on every foe, then the strings stay tight',()=>{
 const e=make([H('huyen_cam'),...foes()]);e.act(ME,'ultimate');
 for(const id of ['2:a','2:b','2:c','2:d']){const l=hits(e,ME,id);assert.equal(l.length,3);assert.ok(near(sum(l),unit));assert.ok(near(l[2].amount/l[0].amount,2,.02));}
 assert.equal(mark(e,'dayCang'),5);
});
test('ultimate: five teammates in time bring it to 200% ATK on every foe, the same as any team ultimate; a sixth action adds nothing',()=>{
 const e=make([H('huyen_cam'),...mates(),...foes()]);e.act(ME,'ultimate');
 for(const k of ['p','q','r','s','t'])e.act('1:'+k,'basic');
 assert.equal(mark(e,'dayCang'),0);for(const id of ['2:a','2:b','2:c','2:d'])assert.ok(near(sum(hits(e,ME,id)),unit*2),id);
 const cuts=e.events.filter(x=>x.type==='huyenCamDay').length;assert.equal(cuts,20);e.act('1:p','basic');assert.equal(e.events.filter(x=>x.type==='huyenCamDay').length,cuts);
});
test('ultimate: his own basic does not pull the strings; they go slack at his next turn and when he falls',()=>{
 const e=make([H('huyen_cam'),H('p',1,1),...foes()]);e.act(ME,'ultimate');e.beginTurn(ME);assert.equal(mark(e,'dayCang'),0);
 e.act('1:p','basic');assert.equal(e.events.filter(x=>x.type==='huyenCamDay').length,0);
 const f=make([H('huyen_cam'),H('p',1,1),...foes()]);f.act(ME,'ultimate');Object.assign(f.unit(ME),{hp:0,dead:true});f.act('1:p','basic');assert.equal(f.events.filter(x=>x.type==='huyenCamDay').length,0);
});
test('the strings can finish the last foe without breaking the turn, and are not reflected',()=>{
 const e=make([H('huyen_cam'),H('p',1,1,{atk:1}),H('a',2,0,{hp:1200,maxHp:1200})]);e.act(ME,'ultimate');e.unit('2:a').hp=60;e.act('1:p','basic');
 assert.equal(e.unit('2:a').hp,0);assert.equal(e.unit(ME).hp,1e7);
});
test('the four heroes that act outside the S+ engine are heard through heardAction, once per action',()=>{
 const e=make([H('huyen_cam'),{...H('dinh_loi',1,1),sourceId:'dinh_loi'},...foes()]);e.act(ME,'ultimate');e.heardAction('1:dinh_loi');
 assert.equal(mark(e,'amPhach'),2);assert.equal(mark(e,'dayCang'),4);e.heardAction('nobody');assert.equal(mark(e,'dayCang'),4);
 const src=readFileSync('battle.html','utf8');assert.equal(src.split('heardAction?.(actor.id)').length,2);
});
test('two musicians in one team keep their own count and their own strings',()=>{
 const e=make([H('huyen_cam'),{...H('huyen_cam',1,1),id:'1:two'},...foes()]);e.act(ME,'ultimate');e.act('1:two','basic');
 assert.equal(mark(e,'dayCang'),4);assert.equal(e.hud('1:two').find(x=>x.type==='amPhach').stacks,2);
});
test('his text says the numbers of the engine',()=>{
 const h=JSON.parse(readFileSync('assets/characters/huyen-cam/hero.json','utf8')).kit;
 for(const [t,l] of [[h.basic.desc,['80% Công','30% Công']],[h.passive.desc,['1 [Âm]','7 [Âm]','25% Công','15 nộ']],[h.ultimate.desc,['tổng 100% Công','20% Công','tối đa 5 lần']]])for(const x of l)assert.ok(t.includes(x),x);
});
test('staging: the strings fade in, light up when a teammate plucks them and run back to him after the last pluck',()=>{
 const src=readFileSync('src/runtime/authored-hero.js','utf8'),pose=new Function(/function authoredStringPose[\s\S]*?\n\}/.exec(src)[0]+';return authoredStringPose;')();
 assert.equal(pose({from:0,at:0,gone:0},0).a,0);assert.equal(pose({from:0,at:0,gone:0},400).a,1);
 const hit={from:0,at:1000,gone:0};assert.equal(pose(hit,1000).glow,1);assert.ok(pose(hit,1300).glow<.4);assert.equal(pose(hit,1700).glow,0);assert.equal(pose(hit,1700).coil,0);
 const last={from:0,at:1000,gone:1000};assert.equal(pose(last,1200).coil,0,'the last cut is seen first');assert.ok(pose(last,1500).coil>0);assert.equal(pose(last,1700).a,0);assert.equal(pose(last,1700).coil,1);
 const h=JSON.parse(readFileSync('assets/characters/huyen-cam/hero.json','utf8')),v=JSON.parse(readFileSync('assets/vfx/huyen-cam/provenance.json','utf8')).clips,s=h.battle.strings;
 for(const k of [s.vfx,s.cut,s.note,...Object.values(h.battle.events).map(e=>e.vfx)])assert.ok(v[k],k);
});
test('Huyền Cầm speaks on the hero screen only',()=>{
 const index=readFileSync('index.html','utf8'),hero=readFileSync('assets/characters/huyen-cam/hero.json','utf8');
 assert.ok(index.includes("huyen_cam:{hero:'assets/audio/voice-huyen-cam-hero.mp3'}"));assert.ok(existsSync('assets/audio/voice-huyen-cam-hero.mp3'));assert.ok(!hero.includes('voice-'),'no shout during the ultimate');
});
