// Lão Cừ (tạo hình chủ dự án duyệt 29/12/2026): Búa Chào Khách, Vạn Búa Tôi Thép, nội tại Đe Càng Nện Càng Sắc.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:lao_cu';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('lao_cu',1,1,o.me),H('weak',1,3,{atk:900}),H('strong',1,4,{atk:1600}),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const T=vm.runInNewContext('('+/const LAO_CU=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const steel=(e,id)=>(e.hud(id).find(x=>x.type==='nuocThep')||{stacks:0}).stacks;
const taunted=(e,id)=>e.hud(id).some(x=>x.type==='taunted');
const strike=(e,id,kind='basic')=>{e.unit(ME).statuses=e.unit(ME).statuses||[];const k=e.events.length;assert.ok(e.act(id,kind).ok);return hits(e,id,k);};

test('registered as a Fire guardian, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_lao_cu,j=JSON.parse(read('assets/characters/lao-cu/hero.json'));
 assert.ok(h);assert.equal(h.role,'guardian');assert.equal(j.host.he,'hoa');assert.equal(j.host.archetype,'guardian');
 for(const id of ['lao_cu','lao-cu','hero_splus_lao_cu'])assert.equal(resolveSplusExtraId(id),'hero_splus_lao_cu');
});
test('basic: 80% and a taunt on the foe facing him, who then has to strike the anvil',()=>{
 const e=make(),k=e.events.length;assert.ok(e.act(ME,'basic').ok);const d=hits(e,ME,k);assert.equal(d.length,1);const id=d[0].targetId;
 assert.ok(taunted(e,id));assert.equal(['0','1','2','3','4','5'].filter(i=>taunted(e,'2:foe'+i)).length,1);
 const b=strike(e,id);assert.ok(b.length&&b.every(x=>x.targetId===ME));
});
test('each foe action that lands on him tempers the strongest teammate once, up to the cap, and it is real Attack',()=>{
 const e=make(1);assert.ok(e.act(ME,'basic').ok);const before=strike(e,'1:strong')[0].amount;
 assert.ok(strike(e,'2:foe0').some(x=>x.targetId===ME));assert.equal(steel(e,'1:strong'),1);assert.equal(steel(e,'1:weak'),0);assert.equal(steel(e,ME),0);
 e.unit('2:foe0').energy=100;const k=e.events.length;assert.ok(e.act('2:foe0','ultimate').ok);const n=hits(e,'2:foe0',k).filter(x=>x.targetId===ME).length;assert.equal(steel(e,'1:strong'),n?2:1,'once an action, however many hits');
 e.unit(ME).energy=100;assert.ok(e.act(ME,'ultimate').ok);assert.equal(steel(e,'1:strong'),T.steelMax);
 const after=strike(e,'1:strong')[0].amount;assert.ok(Math.abs(after/before-(1+T.steel*T.steelMax))<.02,after/before);
 assert.ok(e.act(ME,'basic').ok);strike(e,'2:foe0');assert.equal(steel(e,'1:strong'),T.steelMax,'never past the cap');
});
test('with nobody left beside him the steel is his own',()=>{
 const e=make(1);e.unit('1:weak').hp=0;e.unit('1:strong').hp=0;assert.ok(strike(e,'2:foe0').length);assert.equal(steel(e,ME),1);
});
test('he takes 15% less than a plain body with the same armour',()=>{
 const one=key=>{const e=createSplusCombat({units:[H(key,1,1),H('foe0',2,0)],rng:()=>.5});e.start();assert.ok(e.act('2:foe0','basic').ok);return hits(e,'2:foe0')[0].amount;};
 assert.ok(Math.abs(one('lao_cu')/one('plain')-(1-T.guard))<.01);
});
test('ultimate: three beats, 100% on each living foe, everyone taunted at the last one',()=>{
 for(const n of [6,3,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k);
  for(let i=0;i<n;i++){const x=d.filter(v=>v.targetId==='2:foe'+i).map(v=>v.amount),sum=x.reduce((a,v)=>a+v,0);assert.equal(x.length,3);x.forEach((v,j)=>assert.ok(Math.abs(v/sum-T.ultShares[j])<.01));assert.ok(taunted(e,'2:foe'+i));}
  assert.equal(steel(e,'1:strong'),T.steelMax);}
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/lao-cu/hero.json')),vfx=JSON.parse(read('assets/vfx/lao-cu/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic))&&k.basic.desc.includes(T.taunt+' lượt'));assert.ok(k.ultimate.desc.includes(pc(T.ultPower))&&k.ultimate.desc.includes('đủ '+T.steelMax+' tầng'));
 assert.ok(k.passive.desc.includes(pc(T.guard))&&k.passive.desc.includes(pc(T.steel)+' Công trong '+T.steelTurns+' hiệp')&&k.passive.desc.includes('tối đa '+T.steelMax));assert.ok(Math.abs(T.ultShares.reduce((x,y)=>x+y)-1)<1e-9);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_lao_cu;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every beat of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.ultShares.length);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=5);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).flatMap(e=>e.sfx||[])])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c])assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("lao_cu:{hero:'assets/audio/voice-lao-cu-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-lao-cu-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/lao-cu\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
