// Bách Túc Miêu Nương (mẫu chủ dự án chọn 27/12/2026): Thiết Tiên Phệ Cốt, Bách Túc Tỏa Hồn, nội tại Phệ Huyết Cổ.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {combatStatusIconType} from '../src/render/combat-status-presentation.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,evasion:0,accuracy:100,statuses:[],...extra});
const ME='1:bach_tuc',make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const foes=(o={})=>[H('bach_tuc',1,0,o.me),H('front',2,0,o.front),H('mid',2,1,o.mid),H('back',2,3,o.back)];
const gu=(e,id)=>e.unit(id).statuses.find(s=>s.type==='pheHuyetCo');
const hurt=(e,from,id)=>e.events.slice(from).filter(x=>x.type==='damage'&&x.targetId===id);

test('registered as a Mộc S+ striker, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_bach_tuc,j=JSON.parse(read('assets/characters/bach-tuc/hero.json'));
 assert.ok(h);assert.equal(h.element,'wood');assert.equal(h.role,'striker');assert.equal(j.host.archetype,'striker');assert.equal(j.host.he,'moc');
 for(const id of ['bach_tuc','bach-tuc','hero_splus_bach_tuc'])assert.equal(resolveSplusExtraId(id),'hero_splus_bach_tuc');
});
test('basic: the foe opposite is hit once and carries one more layer of poison, three at most',()=>{
 const e=make(foes());assert.deepEqual(e.targets(ME,'basic').map(x=>x.id),['2:front']);
 for(const n of [1,2,3,3]){const k=e.events.length;e.act(ME,'basic');assert.equal(hurt(e,k,'2:front').length,1);assert.equal(gu(e,'2:front').stacks,n);assert.equal(gu(e,'2:front').polarity,'debuff');}
 assert.equal(gu(e,'2:mid'),undefined);
});
test('the poison bites every turn for 25% ATK a layer, then runs out',()=>{
 const e=make(foes());e.act(ME,'basic');
 const turn=r=>{const n=e.events.length;e.beginRound(r);e.act('2:front','basic');return e.events.slice(n).filter(x=>x.type==='damage'&&x.dot&&x.targetId==='2:front').reduce((s,x)=>s+x.amount,0);};
 assert.equal(turn(2),250);assert.equal(turn(3),250);assert.equal(turn(4),0);assert.equal(gu(e,'2:front'),undefined);
});
test('healing a poisoned foe takes half of it as damage instead, a clean foe heals as usual',()=>{
 const e=make(foes({front:{hp:5e5},mid:{hp:5e5}}));e.act(ME,'basic');const hp=e.unit('2:front').hp;
 assert.equal(e.heal('2:mid','2:front',1000),0);assert.equal(e.unit('2:front').hp,hp-500);assert.equal(e.events.filter(x=>x.type==='healTurned').length,1);
 assert.equal(e.heal('2:front','2:mid',1000),1000);assert.equal(e.unit('2:mid').hp,501000);
});
test('the bite is capped at 6% of max HP a time and never kills by itself',()=>{
 const e=make(foes({front:{hp:5e5}}));e.act(ME,'basic');let hp=e.unit('2:front').hp;e.heal('2:mid','2:front',9e5);assert.equal(hp-e.unit('2:front').hp,60000);
 e.unit('2:front').hp=40;e.heal('2:mid','2:front',9e5);assert.equal(e.unit('2:front').hp,1);
});
test('ultimate: wraps every foe, then the yank sets off all the poison they carry',()=>{
 const e=make(foes());e.act(ME,'basic');e.act(ME,'basic');e.unit(ME).energy=100;const k=e.events.length;
 assert.deepEqual(e.targets(ME,'ultimate').map(x=>x.id).sort(),['2:back','2:front','2:mid']);assert.ok(e.act(ME,'ultimate').ok);
 for(const id of ['2:front','2:mid','2:back']){const b=hurt(e,k,id),burst=b.filter(x=>x.dot).reduce((s,x)=>s+x.amount,0);assert.equal(b.filter(x=>!x.dot).length,2,id);assert.ok(b[1].amount>b[0].amount*2.4,'the yank is the big one');assert.equal(burst,id==='2:front'?1500:500,id);assert.equal(gu(e,id),undefined);}
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/bach-tuc/hero.json')),vfx=JSON.parse(read('assets/vfx/bach-tuc/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const BACH_TUC=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 for(const v of [T.basic,T.poison])assert.ok(k.basic.desc.includes(pc(v)),pc(v));assert.ok(k.basic.desc.includes(`${T.turns} hiệp`));assert.ok(k.basic.desc.includes(`${T.stacks} tầng`));
 for(const v of [T.ultWrap,T.ultYank])assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));for(const v of [T.bite,T.biteCap])assert.ok(k.passive.desc.includes(pc(v)),pc(v));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_bach_tuc;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('the poison has a name and an icon on the battlefield',()=>{
 assert.ok(read('src/domain/hero/splus-status.mjs').includes("pheHuyetCo:'Phệ Huyết Cổ'"));assert.equal(combatStatusIconType('pheHuyetCo'),'pheHuyetCo');assert.ok(read('battle.html').includes('"pheHuyetCo"'));
});
test('every clip and cue the hero names is packaged, one hit mark per blow',()=>{
 const u=acts.ultimate;assert.equal(u.hits.length,2);
 for(const id of [acts.basic.impact.vfx,...u.acting.props.map(p=>p.vfx)])assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),hero.battle.reactions.hitCue])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the whip passes behind the foes and in front of them: both halves of each coil move together',()=>{
 for(const n of ['vong','siet']){const [b,f]=['sau','truoc'].map(s=>acts.ultimate.acting.props.find(p=>p.vfx===`vfx-ult-${n}-${s}`));assert.equal(b.z,'floor');assert.equal(f.z,'over');assert.deepEqual(b.keys,f.keys);assert.deepEqual(b.frames,f.frames);}
});
test('no white flash anywhere, and the basic is smaller and shorter than the ultimate',()=>{
 const u=acts.ultimate,b=acts.basic;assert.equal(u.cinematic.impact.flash,0);assert.equal(u.acting.vflash,undefined);
 for(const g of u.acting.grades)assert.ok(Math.max(...[1,3,5].map(i=>parseInt(g.color.slice(i,i+2),16)))<=140,g.color);
 assert.ok(b.vfxEnd<u.vfxEnd*.55);assert.ok(b.impact.shake<Math.max(...u.acting.shakes.map(s=>s.amp))/2);assert.equal(b.acting,undefined);
});
test('she speaks on her own hero screen only',()=>{
 assert.ok(read('index.html').includes("bach_tuc:{hero:'assets/audio/voice-bach-tuc-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-bach-tuc-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
