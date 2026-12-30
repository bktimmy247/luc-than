// Lưu Ly (tạo hình chủ dự án duyệt 28/12/2026): Quật Ống Thổi, Lò Hồng Tái Sinh, nội tại Bình Hút Tà. Chưa có clip nên chưa vào danh mục.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_HEROES,SPLUS_EXTRA_HEROES} from '../src/domain/hero/splus-catalog.mjs';
import {LUU_LY_HERO as HERO} from '../src/domain/hero/luu-ly.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),catalog=[...SPLUS_HEROES,...SPLUS_EXTRA_HEROES,HERO];
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:luu_ly',PAL='1:pal',F='2:foe0';
const make=(o={})=>{const e=createSplusCombat({catalog,units:[H('luu_ly',1,3,o.me),H('pal',1,1,{hp:5e5}),H('mate',1,0,{hp:9e5}),...Array.from({length:3},(_,i)=>H('foe'+i,2,i))],rng:()=>.5});e.start();return e;};
const T=vm.runInNewContext('('+/const LUU_LY=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const jar=e=>e.unit(ME).statuses.find(s=>s.type==='binhDay')?.stacks||0,has=(e,id,t)=>e.unit(id).statuses.some(s=>s.type===t),heals=(e,n)=>e.events.slice(n).filter(x=>x.type==='heal');
const ill=(e,id,...types)=>types.forEach(type=>e.addStatus(F,id,{type,power:.2,turns:3}));

test('hidden from players until the clips exist: not in the catalog, but the brief and the hero entry agree',()=>{
 assert.ok(!SPLUS_EXTRA_HEROES.some(h=>h.key==='luu_ly'));assert.ok(!read('index.html').includes('luu_ly'));
 const b=JSON.parse(read('docs/templates/hero-brief-luu-ly.json'));assert.equal(b.he,'hoa');assert.equal(b.archetype,HERO.role);assert.equal(HERO.element,'fire');
 const pc=v=>Math.round(v*100)+'%',k=b.kit;assert.ok(k.basic.desc.includes('gây '+pc(T.hit))&&k.basic.desc.includes('hồi '+pc(T.heal)));assert.ok(k.ultimate.desc.includes(pc(T.ult)));assert.ok(k.passive.desc.includes(T.jar+' hiệu ứng'));
 assert.equal(HERO.actions.basic.description,k.basic.desc);assert.equal(HERO.actions.ultimate.description,k.ultimate.desc);assert.equal(HERO.passive.description,k.passive.desc);
});
test('basic: one blow on the foe across, one heal on the weakest teammate, one debuff into the jar',()=>{
 const e=make();ill(e,PAL,'armorDown','attackDown');const n=e.events.length;e.act(ME,'basic');
 const h=heals(e,n);assert.equal(h.length,1);assert.equal(h[0].targetId,PAL);assert.equal(h[0].amount,Math.round(e.stat(ME,'atk')*T.heal));
 assert.equal(e.events.slice(n).filter(x=>x.type==='damage').length,1);assert.equal(jar(e),1);assert.equal(e.unit(PAL).statuses.filter(s=>s.polarity==='debuff').length,1);
});
test('when the healed teammate is clean she draws from whoever carries the most',()=>{
 const e=make();ill(e,'1:mate','armorDown');e.act(ME,'basic');assert.ok(!has(e,'1:mate','armorDown'));assert.equal(jar(e),1);
});
test('a full jar is smashed by the next basic: both effects move to the foe with their strength, and the jar is empty',()=>{
 const e=make();ill(e,PAL,'armorDown','attackDown');e.act(ME,'basic');e.act(ME,'basic');assert.equal(jar(e),2);assert.ok(!has(e,F,'armorDown'));
 e.act(ME,'basic');for(const t of ['armorDown','attackDown']){assert.ok(has(e,F,t),t);assert.equal(e.unit(F).statuses.find(s=>s.type===t).power,.2);assert.equal(e.unit(F).statuses.find(s=>s.type===t).sourceId,ME);}assert.equal(jar(e),0);
});
test("another hero's private mark burns down to plain fire instead of being carried over",()=>{
 const e=make();e.addStatus(F,PAL,{type:'huyetAn',turns:3,polarity:'debuff',power:.1});ill(e,PAL,'armorDown');e.act(ME,'basic');e.act(ME,'basic');e.act(ME,'basic');
 assert.ok(!has(e,PAL,'huyetAn'));assert.ok(!has(e,F,'huyetAn'));assert.ok(has(e,F,'burn'));
});
test('ultimate: the whole team is cleansed first, then healed; the jar never holds more than it can, and no foe is hurt',()=>{
 const e=make();ill(e,PAL,'armorDown','attackDown','healDown');ill(e,'1:mate','speedDown');const n=e.events.length;assert.ok(e.act(ME,'ultimate').ok);
 for(const id of [ME,PAL,'1:mate'])assert.equal(e.unit(id).statuses.filter(s=>s.polarity==='debuff').length,0);assert.equal(jar(e),T.jar);
 assert.equal(heals(e,n).find(x=>x.targetId===PAL).amount,Math.round(e.stat(ME,'atk')*T.ult),'healDown is gone before the heal');assert.ok(!e.events.slice(n).some(x=>x.type==='damage'));
});
test('charmed, she only strikes the neighbour: no heal, no jar',()=>{
 const e=make();ill(e,PAL,'armorDown');e.addStatus(F,ME,{type:'meHoac',turns:1,polarity:'debuff'});const n=e.events.length;e.act(ME,'basic');assert.equal(heals(e,n).length,0);assert.equal(jar(e),0);
});
