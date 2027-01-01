// Vọng Triều (tạo hình chủ dự án duyệt 28/12/2026): Giật Cần, Nhất Câu Vạn Lãng, nội tại Mồi Thả Sẵn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_HEROES,SPLUS_EXTRA_HEROES} from '../src/domain/hero/splus-catalog.mjs';
import {VONG_TRIEU_HERO as HERO} from '../src/domain/hero/vong-trieu.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),catalog=[...SPLUS_HEROES,...SPLUS_EXTRA_HEROES];
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:vong_trieu',PAL='1:pal',F='2:foe0',LANE='2:foe1'; // foe1 stands across from pal
const make=(n=6,o={})=>{const e=createSplusCombat({catalog,units:[H('vong_trieu',1,4,o.me),H('pal',1,1,{hp:5e5}),H('mate',1,0),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const T=vm.runInNewContext('('+/const VONG_TRIEU=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const bait=e=>e.units.filter(u=>u.statuses.some(s=>s.type==='moiCau')).map(u=>u.id),hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);

test('registered as a Water marksman: the catalog, the brief and the hero entry agree',()=>{
 assert.equal(SPLUS_EXTRA_HEROES.filter(h=>h.key==='vong_trieu').length,1);assert.ok(read('index.html').includes('vong_trieu'));
 const b=JSON.parse(read('docs/templates/hero-brief-vong-trieu.json'));assert.equal(b.he,'thuy');assert.equal(b.archetype,HERO.role);assert.equal(HERO.element,'water');
 const pc=v=>Math.round(v*100)+'%',k=b.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.ultimate.desc.includes(pc(T.ultPower)));assert.ok(k.passive.desc.includes(pc(T.bite))&&k.passive.desc.includes(T.rage+' nộ'));
 assert.equal(HERO.actions.basic.description,k.basic.desc);assert.equal(HERO.actions.ultimate.description,k.ultimate.desc);assert.equal(HERO.passive.description,k.passive.desc);
});
test('basic: hooks the weakest foe of the back row over the front one, then baits the weakest teammate, never himself',()=>{
 const e=make();e.unit('2:foe4').hp=4e5;e.unit(F).hp=1e5;assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['2:foe4']);
 e.unit(ME).hp=1;e.act(ME,'basic');assert.deepEqual(bait(e),[PAL]);
 e.unit('1:mate').hp=1e5;e.act(ME,'basic');assert.deepEqual(bait(e),['1:mate'],'one bait on the field');
});
test('the first foe to strike the baited teammate is hooked once: damage and rage',()=>{
 const e=make();e.act(ME,'basic');const n=e.events.length,before=e.unit(LANE).energy;e.act(LANE,'basic',PAL);
 const d=hits(e,ME,n);assert.equal(d.length,1);assert.equal(d[0].targetId,LANE);assert.ok(d[0].secondary);assert.deepEqual(bait(e),[]);
 assert.ok(e.events.slice(n).some(x=>x.type==='energy'&&x.reason==='giat-cau'&&x.amount===-T.rage));assert.ok(e.unit(LANE).energy<=before+15);
 const m=e.events.length;e.act(LANE,'basic',PAL);assert.equal(hits(e,ME,m).length,0);
});
test('ticks, reflections and side damage do not tug the line, and a fallen angler pulls nothing',()=>{
 const e=make();e.act(ME,'basic');for(const o of [{dot:true},{secondary:true},{reflection:true,secondary:true}])e.damage(e.unit(F),e.unit(PAL),{raw:500,type:'true',...o});assert.deepEqual(bait(e),[PAL]);
 const u=e.unit(ME);u.hp=0;u.dead=true;const n=e.events.length;e.act(LANE,'basic',PAL);assert.equal(hits(e,ME,n).length,0);
});
test('ultimate: two blows on every foe in the ratio of the table, the drop is the heavy one',()=>{
 const e=make(),n=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,n);assert.equal(d.length,12);
 for(let i=0;i<6;i++){const p=d.filter(x=>x.targetId==='2:foe'+i).map(x=>x.amount);assert.ok(Math.abs(p[0]/(p[0]+p[1])-T.ultShares[0])<.01);}
 assert.ok(T.ultShares[1]>T.ultShares[0]);assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b)-1)<1e-9);
});

test('the denser ultimate sheet is drawn at the same body size as the other states (giữ nguyên cỡ thân)',()=>{
 const clips=JSON.parse(readFileSync(new URL('../assets/characters/vong-trieu/runtime-meta.json',import.meta.url))).clips,scale=JSON.parse(readFileSync(new URL('../src/runtime/authored-alpha-scale.json',import.meta.url)))['vong-trieu'];
 assert.ok(clips.ultimate.scaleFix<1);assert.equal(scale.ultimate,clips.ultimate.scaleFix);assert.equal(scale.idle,1);
});
