// Tàn Nguyệt (ý tưởng chủ dự án duyệt 26/12/2026): Nguyệt Nha Trảm, Tàn Nguyệt Đoạn Thiên, nội tại Tuần Trăng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,evasion:0,accuracy:100,statuses:[],...extra});
const ME='1:tan_nguyet',make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const foes=(o={})=>[H('tan_nguyet',1,0,o.me),H('front',2,0,o.front),H('mid',2,1,o.mid),H('back1',2,3,{hp:9e5,...o.back1}),H('back2',2,4,{hp:5e5,...o.back2})];
const moon=e=>e.unit(ME).statuses.map(s=>s.type).filter(t=>['trangKhuyet','banNguyet','trangTron'].includes(t));
const blows=(e,from=0)=>e.events.slice(from).filter(x=>x.type==='damage'&&x.sourceId===ME);

test('registered as a Kim S+ assassin, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_tan_nguyet,j=JSON.parse(read('assets/characters/tan-nguyet/hero.json'));
 assert.ok(h);assert.equal(h.element,'metal');assert.equal(h.role,'assassin');assert.equal(j.host.archetype,'assassin');assert.equal(j.host.he,'kim');
 for(const id of ['tan_nguyet','tan-nguyet','hero_splus_tan_nguyet'])assert.equal(resolveSplusExtraId(id),'hero_splus_tan_nguyet');
});
test('the moon turns every round, one phase shown at a time, three rounds to a cycle',()=>{
 const e=make(foes()),seen=[moon(e)];for(let r=2;r<=7;r++){e.beginRound(r);seen.push(moon(e));}
 const C=['trangKhuyet','banNguyet','trangTron'];assert.deepEqual(seen,[...C,...C,C[0]].map(t=>[t]));
});
test('crescent: she is 25 points harder to hit, on that night only',()=>{
 const e=make(foes()),ev=()=>e.stat(ME,'evasion');assert.equal(ev(),25);e.beginRound(2);assert.equal(ev(),0);e.beginRound(3);assert.equal(ev(),0);e.beginRound(4);assert.equal(ev(),25);
});
test('half moon: the basic goes for the weakest foe of the back row, otherwise for the foe opposite',()=>{
 const e=make(foes()),t=()=>e.targets(ME,'basic').map(x=>x.id);assert.deepEqual(t(),['2:front']);e.beginRound(2);assert.deepEqual(t(),['2:back2']);e.beginRound(3);assert.deepEqual(t(),['2:front']);
});
test('full moon: her basic always crits, the other nights it does not',()=>{
 const e=make(foes()),hit=()=>{const n=e.events.length;e.act(ME,'basic');const b=blows(e,n);assert.equal(b.length,1);return !!(b[0].crit??b[0].critical);};
 assert.equal(hit(),false);e.beginRound(2);assert.equal(hit(),false);e.beginRound(3);assert.equal(hit(),true);
});
test('ultimate: five cuts on the foe with the lowest HP%, armour falls on the full moon only',()=>{
 for(const [r,down] of [[1,false],[2,false],[3,true]]){
  const e=make(foes());for(let k=2;k<=r;k++)e.beginRound(k);e.unit(ME).energy=100;const n=e.events.length;
  assert.deepEqual(e.targets(ME,'ultimate').map(x=>x.id),['2:back2']);assert.ok(e.act(ME,'ultimate').ok);
  const b=blows(e,n);assert.equal(b.length,5);assert.ok(b.every(x=>x.targetId==='2:back2'));assert.ok(b[4].amount>b[0].amount*3.5,'the last blow is the big one');
  assert.equal(e.unit('2:back2').statuses.some(s=>s.type==='armorDown'),down,'round '+r);
 }
});
test('the ultimate grows with the number of living foes and never falls under its floor',()=>{
 const total=n=>{const e=make([H('tan_nguyet',1,0),...['a','b','c','d'].slice(0,n).map((k,i)=>H(k,2,i))]);e.act(ME,'ultimate');return blows(e).reduce((s,x)=>s+x.amount,0);};
 const one=total(1),two=total(2),four=total(4);assert.ok(two>one*1.3&&two<one*1.5,'280% to 400% ATK');assert.ok(four>two*1.9);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/tan-nguyet/hero.json')),vfx=JSON.parse(read('assets/vfx/tan-nguyet/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const TAN_NGUYET=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 assert.equal(T.ultShares.reduce((a,b)=>a+b),100);assert.ok(k.basic.desc.includes(pc(T.basic)));for(const v of [T.ultFloor,T.fullArmor])assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));assert.ok(k.ultimate.desc.includes(`${T.fullArmorTurns} hiệp`));assert.ok(k.passive.desc.includes(pc(T.dodge)));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_tan_nguyet;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every clip and cue the hero names is packaged, one hit mark per cut',()=>{
 const u=acts.ultimate;assert.equal(u.hits.length,5);
 for(const id of [acts.basic.impact.vfx,...u.acting.props.map(p=>p.vfx)])assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),hero.battle.reactions.hitCue])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash anywhere, and the basic is smaller and shorter than the ultimate',()=>{
 const u=acts.ultimate,b=acts.basic;assert.equal(u.cinematic.impact.flash,0);for(const k of ['vflash'])assert.equal(u.acting[k],undefined);
 for(const g of u.acting.grades)assert.ok(Math.max(...[1,3,5].map(i=>parseInt(g.color.slice(i,i+2),16)))<=140,g.color);
 assert.ok(b.vfxEnd<u.vfxEnd*.55);assert.ok(b.impact.shake<Math.max(...u.acting.shakes.map(s=>s.amp))/2);assert.equal(b.acting,undefined);
});
test('she speaks on her own hero screen only',()=>{
 assert.ok(read('index.html').includes("tan_nguyet:{hero:'assets/audio/voice-tan-nguyet-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-tan-nguyet-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
