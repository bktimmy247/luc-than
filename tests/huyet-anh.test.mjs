// Huyết Ảnh (thiết kế chủ dự án 22/12/2026): Song Ảnh Đoạt Mệnh, Huyết Nguyệt Vô Ảnh, [Huyết Ấn], nội tại hồi nộ.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const ME='1:huyet_anh',hits=(e,action,target)=>e.events.filter(x=>x.type==='damage'&&x.sourceId===ME&&x.action===action&&!x.dot&&(!target||x.targetId===target));
const ticks=e=>e.events.filter(x=>x.type==='damage'&&x.dot);
const marked=u=>u.statuses.find(s=>s.type==='huyetAn');
const near=(a,b,tol=.01)=>Math.abs(a-b)<=tol*b;

test('registered as a Thổ S+ extra, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_huyet_anh,j=JSON.parse(read('assets/characters/huyet-anh/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(h.role,'assassin');assert.equal(j.host.archetype,'assassin');assert.equal(j.host.he,'tho');
 for(const id of ['huyet_anh','huyet-anh','hero_splus_huyet_anh'])assert.equal(resolveSplusExtraId(id),'hero_splus_huyet_anh');
});
test('basic: two equal slashes on the back-row foe with the lowest HP%, the second one sets Huyết Ấn',()=>{
 const units=[H('huyet_anh'),H('a',2,0,{hp:1e5}),H('b',2,3,{hp:8e5}),H('c',2,4,{hp:5e5})],e=make(units);
 assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['2:c'],'front row is skipped even when weaker');
 e.act(ME,'basic','2:c');const list=hits(e,'basic');
 assert.equal(list.length,2);assert.equal(list[0].amount,list[1].amount);assert.ok(list.every(x=>x.targetId==='2:c'));
 assert.ok(marked(e.unit('2:c')));assert.equal(e.events.filter(x=>x.type==='status'&&x.effect==='huyetAn').length,1);
});
test('Huyết Ấn drains 5% max HP for two rounds, capped at 100% ATK, then ends',()=>{
 for(const [maxHp,atk,want] of [[1e6,1e5,5e4],[1e6,1000,1000]]){
  const units=[H('huyet_anh',1,0,{atk}),H('a',2,3,{hp:maxHp,maxHp,def:1e9})],e=make(units);
  e.act(ME,'basic','2:a');e.beginRound(2);
  assert.equal(ticks(e).length,1);assert.equal(ticks(e)[0].amount,want);
  assert.ok(marked(e.unit('2:a')),'still marked in the next round');e.beginRound(3);assert.equal(ticks(e).length,2);assert.equal(marked(e.unit('2:a')),undefined);
 }
});
test('ultimate goes to the marked foe first, otherwise to the lowest HP%',()=>{
 const units=[H('huyet_anh'),H('a',2,0,{hp:4e5}),H('b',2,3)],e=make(units);
 assert.deepEqual(e.targets(ME,'ultimate').map(t=>t.id),['2:a']);
 e.act(ME,'basic','2:b');assert.ok(marked(e.unit('2:b')));
 assert.deepEqual(e.targets(ME,'ultimate').map(t=>t.id),['2:b']);
});
test('ultimate: 4 slashes + finisher, total = 200% ATK x living foes (the single-target rule), 65:65:65:65:220',()=>{
 const total=n=>{const e=make([H('huyet_anh'),...Array.from({length:n},(_,i)=>H('abcdef'[i],2,i,i===0?{hp:9e5}:{}))]);e.act(ME,'ultimate','2:a');const l=hits(e,'ultimate');assert.equal(l.length,5);assert.ok(l.every(x=>x.targetId==='2:a'));return l.map(x=>x.amount);};
 const six=total(6),three=total(3),sum=l=>l.reduce((a,b)=>a+b,0);
 assert.ok(near(sum(six),sum(three)*2),'scales with living foes, no cap');
 for(const a of six.slice(0,4))assert.ok(near(six[4]/a,220/65));
 const basic=make([H('huyet_anh'),H('a',2,3)]);basic.act(ME,'basic','2:a');
 assert.ok(near(sum(six)/hits(basic,'basic')[0].amount,12/.7,.02),'12x ATK against six foes');
});
test('a target under 30% HP takes 25% more from the ultimate',()=>{
 const run=hp=>{const e=make([H('huyet_anh'),H('a',2,0,{hp,maxHp:1e6})]);e.act(ME,'ultimate','2:a');return hits(e,'ultimate')[0].amount;};
 assert.ok(near(run(2.9e5),run(9e5)*1.25));
});
test('passive: killing a foe that carries Huyết Ấn gives 20 rage, also when the bleed kills; an unmarked kill does not',()=>{
 const gains=e=>e.events.filter(x=>x.type==='energy'&&x.reason==='huyet-an');
 const units=[H('huyet_anh',1,0,{energy:0}),H('a',2,3,{hp:2000,maxHp:1e6,def:1e9}),H('b',2,0)],e=make(units);
 e.act(ME,'basic','2:a');const foe=e.unit('2:a');assert.ok(foe.hp>0,'survives the slashes');foe.hp=500;e.finishRound();
 assert.equal(foe.hp,0);assert.equal(gains(e).length,1);assert.equal(gains(e)[0].amount,20);
 const v=[H('huyet_anh',1,0,{energy:0}),H('a',2,3,{hp:1,maxHp:1e6}),H('b',2,0)],k=make(v);k.act(ME,'basic','2:a');
 assert.equal(k.unit('2:a').hp,0);assert.equal(gains(k).length,0,'the first slash killed before any mark');
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/huyet-anh/hero.json')),vfx=JSON.parse(read('assets/vfx/huyet-anh/provenance.json')).clips,meta=JSON.parse(read('assets/characters/huyet-anh/runtime-meta.json')).clips,ult=hero.battle.actions.ultimate;
const src=read('src/runtime/authored-hero.js');
function sandbox(){
 const cut=src.slice(src.indexOf('function authoredCutClips('));
 const box={authoredBodyHeight:()=>200,authoredFacing:u=>u.team===2?-1:1,Number,Math};vm.createContext(box);vm.runInContext(cut,box);return box;
}
const act=ult.acting,HT=ult.hits;
test('ultimate order: gone into smoke, four blood shadows cut through the target, then his own cross breaks every cut at once',()=>{
 const {authoredCutMarks,authoredActingPlan,authoredActingPose}=sandbox(),n=t=>authoredCutMarks(ult,t).length;
 assert.equal(HT.length,5);assert.deepEqual([HT[0]-1,...HT.slice(0,4),HT[4]-1].map(n),[0,1,2,3,4,4]);
 const boom=authoredCutMarks(ult,HT[4]);assert.equal(boom.length,1);assert.equal(boom[0].vfx,'vfx-ult-burst');
 for(const [team,x,tx] of [[1,100,700],[2,700,100]]){
  const f=team===1?1:-1,p=authoredActingPlan(act,{team,x,y:50},{id:'t',x:tx,y:60}),body=t=>authoredActingPose(p,act.keys,t),side=q=>(q.x-tx)*f;
  assert.equal(act.clones.length,4);
  act.clones.forEach((c,i)=>{const a=authoredActingPose(p,c.keys,HT[i]-60),b=authoredActingPose(p,c.keys,HT[i]+45);assert.ok(side(a)*side(b)<0,`shadow ${i+1} crosses the target on its own hit`);});
  assert.equal(body(HT[0]).a,0,'the body is away while the shadows cut');
  assert.ok(side(body(1640))<side(body(HT[4]))&&side(body(HT[4]))<0,'he leans back, then lunges at the target');
  assert.ok(body(1735).rot-body(1640).rot>=25,'the whole body swings into the last cut');
  const end=body(ult.recovery);assert.equal(end.x,x);assert.equal(end.y,50);assert.equal(end.a,1);assert.equal(end.home,true,'he stands on his own square again');
 }
});
test('the cast only names frames the atlas has, and draws without moving the hero in the engine',()=>{
 for(const [,f] of act.frames)assert.ok(f>=0&&f<meta.ultimate.frames);
 for(const c of act.clones)assert.ok(c.frame<vfx[c.vfx].frames);
 assert.ok(act.keys.at(-1).at<ult.recovery);
 const code=src.slice(src.indexOf('function authoredActingPlan('),src.indexOf('function authoredActingClips('));assert.doesNotMatch(code,/actor\.[xy]=|\bu\.[xy]=/);
});
test('every clip and cue the actions name is packaged, and no effect flashes white',()=>{
 for(const a of Object.values(hero.battle.actions)){
  for(const id of [a.cuts.vfx,a.cuts.burst.vfx,...[...(a.acting?.layers||[]),...(a.acting?.clones||[])].map(x=>x.vfx)])assert.ok(vfx[id],id);
  for(const s of a.sfx)assert.ok(hero.sfx[s.cue],s.cue);
  const colors=JSON.stringify(a.cinematic).match(/#[0-9a-f]{6}/gi);assert.ok(colors.length);for(const c of colors)assert.ok(parseInt(c.slice(3,5),16)<96&&parseInt(c.slice(5,7),16)<96,c+' must stay dark red');
  assert.equal(a.cinematic.impact?.flash||0,0);assert.ok(a.cinematic.feel.victim.color,'victim light has its own colour');
 }
 assert.ok(ult.cinematic.laps.color);
});
