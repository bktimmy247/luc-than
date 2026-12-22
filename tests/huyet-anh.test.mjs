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
 const box={authoredBodyHeight:()=>200,authoredFacing:u=>u.team===2?-1:1,Number,Math,Promise};vm.createContext(box);vm.runInContext(cut,box);return box;
}
test('ultimate order: vanish, behind the target, four cuts, giant X, home, arms folded, then everything bursts at once',()=>{
 const s=ult.shadowStep,frame=t=>Math.floor(t/(meta.ultimate.durationMs/meta.ultimate.frames));
 assert.ok(s.outAt<s.arriveAt&&s.arriveAt<ult.hits[0]&&ult.hits[3]<ult.cuts.cross.at&&ult.cuts.cross.at<s.returnAt&&s.returnAt<s.homeAt&&s.homeAt<ult.hits[4]);
 assert.ok(frame(s.homeAt)>=24&&frame(ult.hits[4])>=30,'sheathing is painted at home, the burst waits for the folded arms');
 const {authoredCutMarks}=sandbox(),n=t=>authoredCutMarks(ult,t).length;
 assert.deepEqual([700,810,1080,1300,1580,1900,2949].map(n),[0,1,2,3,4,5,5]);
 const boom=authoredCutMarks(ult,2950);assert.equal(boom.length,1);assert.equal(boom[0].vfx,'vfx-ult-burst');
});
test('shadowStep stands behind the target facing back, returns home mid-clip, and a skipped or broken action still ends at home',async()=>{
 const box=sandbox(),actor={x:100,y:50,team:1},foe={id:'t',x:500,y:60};
 const info={spec:ult,actor,shadow:box.authoredShadowPlan(ult.shadowStep,actor,foe)},seen=[];
 await box.authoredShadowRun(info,async at=>{seen.push([at,actor.x,info.shadow.hidden,info.shadow.flip]);return true;});
 assert.ok(info.shadow.anchor.x>foe.x,'behind, not in front');
 assert.deepEqual(seen.filter(r=>[ult.shadowStep.outAt,ult.shadowStep.arriveAt,ult.shadowStep.returnAt,ult.shadowStep.homeAt].includes(r[0])).map(r=>[r[1]>foe.x,r[2],r[3]]),[[false,false,false],[false,true,false],[true,false,true],[true,true,true]]);
 assert.equal(actor.x,100);assert.equal(info.shadow.flip,false);assert.equal(info.shadow.hidden,false);assert.equal(info.shadow.puffs.length,4);
 const broken={spec:ult,actor,shadow:box.authoredShadowPlan(ult.shadowStep,actor,foe)};
 await box.authoredShadowRun(broken,async at=>at<ult.shadowStep.returnAt);assert.notEqual(actor.x,100);box.authoredShadowHome(broken);assert.equal(actor.x,100);
 assert.match(src,/if\(info\.shadow&&state\.battleId===battleId\)authoredShadowHome\(info\);/);
 const enemy={x:900,y:50,team:2};assert.ok(box.authoredShadowPlan(ult.shadowStep,enemy,foe).anchor.x<foe.x,'mirrored for the enemy side');
});
test('every clip and cue the actions name is packaged, and no effect flashes white',()=>{
 for(const a of Object.values(hero.battle.actions)){
  for(const id of [a.shadowStep?.smoke?.vfx,a.cuts.vfx,a.cuts.cross?.vfx,a.cuts.burst.vfx].filter(Boolean))assert.ok(vfx[id],id);
  for(const s of a.sfx)assert.ok(hero.sfx[s.cue],s.cue);
  const colors=JSON.stringify(a.cinematic).match(/#[0-9a-f]{6}/gi);assert.ok(colors.length);for(const c of colors)assert.ok(parseInt(c.slice(3,5),16)<96&&parseInt(c.slice(5,7),16)<96,c+' must stay dark red');
  assert.equal(a.cinematic.impact?.flash||0,0);assert.ok(a.cinematic.feel.victim.color,'victim light has its own colour');
 }
 assert.ok(ult.cinematic.laps.color);
});
