// Lim Nương (tạo hình chủ dự án duyệt 28/12/2026): Thúc Cổng, Lũy Tre Khép Cổng, nội tại Đóng Mở Theo Canh.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_HEROES,SPLUS_EXTRA_HEROES} from '../src/domain/hero/splus-catalog.mjs';
import {LIM_NUONG_HERO as HERO} from '../src/domain/hero/lim-nuong.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),catalog=[...SPLUS_HEROES,...SPLUS_EXTRA_HEROES];
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:lim_nuong',BACK='1:pal',K='2:kim_tien';
const make=(o={})=>{const e=createSplusCombat({catalog,units:[H('lim_nuong',1,0,o.me),H('mate',1,1),H('pal',1,4,{hp:1e5}),H('kim_tien',2,3),...Array.from({length:3},(_,i)=>H('foe'+i,2,i))],rng:()=>.5});e.start();return e;};
const T=vm.runInNewContext('('+/const LIM_NUONG=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const gate=e=>e.unit(ME).statuses.filter(s=>/^cong/.test(s.type)).map(s=>s.type),hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);

test('registered as a Wood guardian: the catalog, the brief and the hero entry agree',()=>{
 assert.equal(SPLUS_EXTRA_HEROES.filter(h=>h.key==='lim_nuong').length,1);assert.ok(read('index.html').includes('lim_nuong'));
 const b=JSON.parse(read('docs/templates/hero-brief-lim-nuong.json'));assert.equal(b.he,'moc');assert.equal(b.archetype,HERO.role);assert.equal(HERO.element,'wood');
 const pc=v=>Math.round(v*100)+'%',k=b.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.ultimate.desc.includes(pc(T.ultPower)));assert.ok(k.passive.desc.includes(pc(T.guard))&&k.passive.desc.includes(pc(T.thorn)));
 assert.equal(HERO.actions.basic.description,k.basic.desc);assert.equal(HERO.actions.ultimate.description,k.ultimate.desc);assert.equal(HERO.passive.description,k.passive.desc);
});
test('the gate is shut on odd rounds and open on even ones, and both teams can read it',()=>{
 const e=make();for(let r=1;r<=6;r++){if(r>1)e.beginRound(r);assert.deepEqual(gate(e),[r%2?'congDong':'congMo'],'round '+r);}
 e.cleanse(ME);assert.equal(gate(e).length,1);
});
test('shut: a single-target blow meant for the back row lands on her, 30% lighter; the page is told the same target',()=>{
 const e=make();assert.deepEqual(e.targets(K,'basic').map(t=>t.id),[ME]);const n=e.events.length;e.act(K,'basic',BACK);
 const d=hits(e,K,n);assert.equal(d.length,1);assert.equal(d[0].targetId,ME);
 const p=make();p.unit(BACK).hp=1e6;p.unit(ME).hp=1e5;const m=p.events.length;p.act(K,'basic');const full=hits(p,K,m)[0];assert.equal(full.targetId,ME);
 assert.ok(Math.abs(d[0].amount/full.amount-(1-T.guard))<.01,'a blow aimed at her from the start is not lightened');
});
test('open, frozen or fallen: the back row is on its own again',()=>{
 const e=make();e.beginRound(2);assert.deepEqual(e.targets(K,'basic').map(t=>t.id),[BACK]);
 const z=make();z.addStatus(K,ME,{type:'timeFreeze',turns:1});assert.deepEqual(z.targets(K,'basic').map(t=>t.id),[BACK]);
 const d=make();const u=d.unit(ME);u.hp=0;u.dead=true;assert.deepEqual(d.targets(K,'basic').map(t=>t.id),[BACK]);
});
test('a team-wide blow and a taunt go past the gate',()=>{
 const e=make();e.act('2:foe0','basic','1:mate');assert.equal(e.unit(BACK).hp,1e5);
 e.addStatus(BACK,K,{type:'taunted',turns:1,polarity:'debuff'});assert.deepEqual(e.targets(K,'basic').map(t=>t.id),[BACK]);
 const v=createSplusCombat({catalog,units:[H('lim_nuong',1,0),H('pal',1,4),H('ne_phao',2,3)],rng:()=>.5});v.start();assert.equal(v.targets('2:ne_phao','ultimate').length,2);
});
test('open: whoever strikes her gets the gate in the face, once per action, and never while it is shut',()=>{
 const e=make();e.act('2:foe0','basic',ME);assert.equal(hits(e,ME).length,0);
 e.beginRound(2);const n=e.events.length;e.act('2:foe0','basic',ME);const d=hits(e,ME,n);assert.equal(d.length,1);assert.equal(d[0].targetId,'2:foe0');assert.ok(d[0].reflection);
});
test('ultimate: both blows on every foe, the gate shuts at once and stays shut through the next round',()=>{
 const e=make();e.beginRound(2);const n=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,n);assert.equal(d.length,8);assert.deepEqual(gate(e),['congDong']);
 const q=make();q.beginRound(3);q.act(ME,'ultimate');q.beginRound(4);assert.deepEqual(gate(q),['congDong']);q.beginRound(6);assert.deepEqual(gate(q),['congMo']);
});

test('the denser ultimate sheet is drawn at the same body size as the other states (giữ nguyên cỡ thân)',()=>{
 const clips=JSON.parse(readFileSync(new URL('../assets/characters/lim-nuong/runtime-meta.json',import.meta.url))).clips,scale=JSON.parse(readFileSync(new URL('../src/runtime/authored-alpha-scale.json',import.meta.url)))['lim-nuong'];
 assert.ok(clips.ultimate.scaleFix<1);assert.equal(scale.ultimate,clips.ultimate.scaleFix);assert.equal(scale.idle,1);
});
