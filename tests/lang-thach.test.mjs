// Lãng Thạch (ý tưởng chủ dự án duyệt 27/12/2026): Thia Lia Ba Nhịp, Nhất Thạch Thiên Ba, nội tại Ba Nhịp Lên Tay.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:0,crit:0,evasion:0,accuracy:100,statuses:[],...extra});
const ME='1:lang_thach',foes=n=>['a','b','c','d','e','f'].slice(0,n).map((k,i)=>H(k,2,i));
const make=n=>{const e=createSplusCombat({units:[H('lang_thach',1,0),...foes(n)],rng:()=>.5});e.start();return e;};
const throwOne=(e,kind='basic')=>{const n=e.events.length;assert.ok(e.act(ME,kind).ok);return e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===ME);};
const T=vm.runInNewContext('('+/const LANG_THACH=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');

test('registered as a Thủy S+ marksman, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_lang_thach,j=JSON.parse(read('assets/characters/lang-thach/hero.json'));
 assert.ok(h);assert.equal(h.element,'water');assert.equal(h.role,'marksman');assert.equal(j.host.archetype,'marksman');assert.equal(j.host.he,'thuy');
 for(const id of ['lang_thach','lang-thach','hero_splus_lang_thach'])assert.equal(resolveSplusExtraId(id),'hero_splus_lang_thach');
});
test('basic: three skips, the foe opposite first, never the same foe twice while others stand, each skip harder',()=>{
 const b=throwOne(make(6));assert.equal(b.length,3);assert.equal(b[0].targetId,'2:a');assert.equal(new Set(b.map(x=>x.targetId)).size,3);assert.ok(b[0].amount<b[1].amount&&b[1].amount<b[2].amount);
});
test('few foes: the stone comes back to the ones it already hit, no skip is lost',()=>{
 assert.deepEqual(throwOne(make(2)).map(x=>x.targetId),['2:a','2:b','2:a']);assert.deepEqual(throwOne(make(1)).map(x=>x.targetId),['2:a','2:a','2:a']);
});
test('passive: after three basics the fourth stone skips five times, then the count starts over',()=>{
 const e=make(6),n=[];for(let i=0;i<9;i++)n.push(throwOne(e).length);assert.deepEqual(n,[3,3,3,5,3,3,3,5,3]);
});
test('the HUD counts the beats and the icon exists',()=>{
 const e=make(6),beat=()=>e.hud(ME).find(x=>x.type==='baNhip')?.stacks||0,seen=[beat()];for(let i=0;i<4;i++){throwOne(e);seen.push(beat());}assert.deepEqual(seen,[0,1,2,3,0]);
 assert.ok(read('src/render/combat-status-presentation.mjs').includes("'baNhip'"));
});
test('a foe hit twice in one action is slowed for one round, a foe hit once is not',()=>{
 const slow=e=>['a','b'].map(k=>e.unit('2:'+k).statuses.some(s=>s.type==='speedDown'));const e=make(2);throwOne(e);assert.deepEqual(slow(e),[true,false]);
});
test('the deferred cast tells the runtime how many skips this throw has',()=>{
 const e=createSplusCombat({units:[H('lang_thach',1,0),...foes(6)],rng:()=>.5});e.start();const r=e.act(ME,'basic',undefined,{deferAuthored:true});assert.equal(r.skips,3);assert.equal(r.targetIds.length,3);
});
test('ultimate: every foe takes the three blows, 200% ATK in all, the last one the biggest',()=>{
 const e=make(6);e.unit(ME).energy=100;const b=throwOne(e,'ultimate');assert.equal(b.length,18);for(const k of 'abcdef'){const x=b.filter(y=>y.targetId==='2:'+k);assert.equal(x.length,3);assert.ok(x[2].amount>x[0].amount*1.5);}
 assert.ok(Math.abs(T.ult.reduce((a,c)=>a+c,0)-2)<1e-9);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/lang-thach/hero.json')),vfx=JSON.parse(read('assets/vfx/lang-thach/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit,h=SPLUS_EXTRA_BY_ID.hero_splus_lang_thach;
 for(const v of T.skip)assert.ok(k.basic.desc.includes(pc(v)),pc(v));for(const v of T.ult)assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));assert.ok(k.passive.desc.includes(pc(T.slow))&&k.passive.desc.includes(`Đủ ${T.every} nhịp`));
 assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('skip plan: one foe per hit, coming round again when foes run out, nothing after the last skip',()=>{
 const src=read('src/runtime/authored-hero.js'),fn=n=>new RegExp(`function ${n}\\(.*\\n`).exec(src)[0];
 const {plan,hops}=vm.runInNewContext(fn('authoredSkipPlan')+fn('authoredSkipFlights')+'({plan:authoredSkipPlan,hops:authoredSkipFlights})',{getUnit:id=>({id})}),spec=acts.basic;
 const ids=p=>JSON.parse(JSON.stringify(p.map(x=>x.targets)));
 assert.deepEqual(ids(plan(spec,['a','b','c'],3)),[['a'],['b'],['c'],[],[]]);assert.deepEqual(ids(plan(spec,['a','b'],5)),[['a'],['b'],['a'],['b'],['a']]);
 const f=hops(spec,plan(spec,['a','b','c'],3));assert.deepEqual(JSON.parse(JSON.stringify(f.map(x=>[x.src.id,x.t.id,x.from,x.to]))),[['a','b',spec.hits[0],spec.hits[1]],['b','c',spec.hits[1],spec.hits[2]]]);
});
test('every clip and cue the hero names is packaged',()=>{
 const u=acts.ultimate;assert.equal(acts.basic.hits.length,T.skip.length);assert.equal(u.hits.length,T.ult.length);
 for(const id of [acts.basic.impact.vfx,acts.basic.projectile.vfx,...u.acting.props.map(p=>p.vfx)])assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),hero.battle.reactions.hitCue])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash anywhere, and the basic is smaller and shorter than the ultimate',()=>{
 const u=acts.ultimate,b=acts.basic;assert.equal(u.cinematic.impact.flash,0);assert.equal(u.acting.vflash,undefined);
 for(const g of u.acting.grades)assert.ok(Math.max(...[1,3,5].map(i=>parseInt(g.color.slice(i,i+2),16)))<=140,g.color);
 assert.ok(b.vfxEnd<u.vfxEnd*.58);assert.ok(b.impact.shake<Math.max(...u.acting.shakes.map(s=>s.amp))/2);assert.equal(b.acting,undefined);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("lang_thach:{hero:'assets/audio/voice-lang-thach-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-lang-thach-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
