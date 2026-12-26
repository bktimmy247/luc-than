// Hoả Cơ (clip chủ dự án gửi 25/12/2026): Song Nòng Phún Hỏa, Thiên Hỏa Cạn Bình, nội tại Áp Nhiệt Tích Bình.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const ME='1:hoa_co',foes=(...slots)=>slots.map(s=>H('f'+s,2,s)),heat=e=>e.unit(ME).statuses.find(s=>s.type==='nhietAp')?.stacks||0;
const hits=(e,from=0)=>e.events.slice(from).filter(x=>x.type==='damage'&&x.sourceId===ME);
const T=vm.runInNewContext('('+/const HOA_CO=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');

test('registered as a Hỏa S+ ranger, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_hoa_co,j=JSON.parse(read('assets/characters/hoa-co/hero.json'));
 assert.ok(h);assert.equal(h.element,'fire');assert.equal(h.role,'ranger');assert.equal(j.host.archetype,'ranger');assert.equal(j.host.he,'hoa');
 for(const id of ['hoa_co','hoa-co','hero_splus_hoa_co'])assert.equal(resolveSplusExtraId(id),'hero_splus_hoa_co');
});
test('basic: two bursts through the opposite lane, the foe behind included, nobody else; the second sets them alight',()=>{
 const e=make([H('hoa_co',1,4),...foes(0,1,2,4)]);
 assert.deepEqual(e.targets(ME,'basic','2:f1').map(t=>t.id),['2:f1','2:f4']);
 e.act(ME,'basic','2:f1');const d=hits(e);assert.equal(d.length,4);assert.deepEqual([...new Set(d.map(x=>x.targetId))].sort(),['2:f1','2:f4']);
 for(const id of ['2:f1','2:f4']){const b=e.unit(id).statuses.filter(s=>s.type==='burn');assert.equal(b.length,1);assert.equal(b[0].rawPerTick,150);}
 assert.equal(e.unit('2:f0').hp,1e6);assert.equal(e.unit('2:f2').hp,1e6);
});
test('ultimate: every foe, four beats, 200% ATK in all, the last one the heaviest, then a 20% burn',()=>{
 assert.equal(+T.ultShares.reduce((a,b)=>a+b,0).toFixed(6),2);assert.equal(T.ultShares.length,4);assert.equal(Math.max(...T.ultShares),T.ultShares[3]);
 const e=make([H('hoa_co',1,4),...foes(0,1,2,3,4,5)]);e.act(ME,'ultimate','2:f0');
 const d=hits(e);assert.equal(d.length,24);for(let s=0;s<6;s++){assert.equal(d.filter(x=>x.targetId==='2:f'+s).length,4);assert.equal(e.unit('2:f'+s).statuses.find(x=>x.type==='burn').rawPerTick,200);}
});
test('passive: one layer per basic and per enemy action that lands, five at most; each gives 3% ATK',()=>{
 const e=make([H('hoa_co',1,4),...foes(0,1)]);assert.equal(heat(e),0);
 e.act(ME,'basic','2:f1');assert.equal(heat(e),1,'one per cast, not per burst or per foe');
 e.act('2:f0','basic',ME);assert.equal(heat(e),2);
 const a=make([H('hoa_co',1,4),...foes(1)]);a.act(ME,'basic','2:f1');const first=hits(a)[0].amount;const n=a.events.length;a.act(ME,'basic','2:f1');
 assert.ok(Math.abs(hits(a,n)[0].amount/first-1.03)<.01,'3% ATK');
 for(let i=0;i<8;i++)e.act('2:f0','basic',ME);assert.equal(heat(e),5);
});
test('the ultimate empties the tanks: +6% on the last blast for each layer, the same for every foe',()=>{
 const run=stoke=>{const e=make([H('hoa_co',1,4),...foes(0,1)]);for(let i=0;i<stoke;i++)e.act('2:f0','basic',ME);const n=e.events.length;e.unit(ME).energy=100;e.act(ME,'ultimate','2:f0');return {e,d:hits(e,n)};};
 const dry=run(0),full=run(5),last=(r,id)=>r.d.filter(x=>x.targetId===id)[3].amount,one=(r,id)=>r.d.filter(x=>x.targetId===id)[0].amount;
 for(const id of ['2:f0','2:f1'])assert.ok(Math.abs(last(full,id)/one(full,id)/(last(dry,id)/one(dry,id))-1.3)<.02,id);
 assert.equal(heat(full.e),0);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/hoa-co/hero.json')),vfx=JSON.parse(read('assets/vfx/hoa-co/provenance.json')).clips,meta=JSON.parse(read('assets/characters/hoa-co/runtime-meta.json')),acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;
 for(const v of [T.basic,T.burn])assert.ok(k.basic.desc.includes(pc(v)),pc(v));for(const v of [2,T.ultBurn])assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));
 for(const v of [T.heatAtk,T.heatBlast])assert.ok(k.passive.desc.includes(pc(v)),pc(v));assert.ok(k.passive.desc.includes(`nhiều nhất ${T.heatMax} tầng`));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_hoa_co;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every clip, frame and cue the two actions name is packaged',()=>{
 const of=k=>vfx[k]||meta.clips[k];
 for(const kind of ['basic','ultimate']){const a=acts[kind],s=a.acting;
  for(const [,f,c] of s.frames)assert.ok(f<of(c||kind).frames,`${kind} ${c||''} ${f}`);
  for(const P of [...(s.layers||[]),...(s.props||[])]){if(P.victims)continue;assert.ok(vfx[P.vfx],P.vfx);if(P.heat){assert.ok(s.palettes[P.heat.palette]);for(const [,c] of P.heat.t)assert.ok(c<vfx[P.vfx].frames);}}
  for(const q of a.sfx)assert.ok(hero.sfx[q.cue],q.cue);assert.equal(a.hits.length,kind==='basic'?2:4);assert.ok(a.hits.at(-1)<a.recovery);}
});
test('something still burns after the last blow, and the struck foes are back in their own colours at the end',()=>{
 const u=acts.ultimate,s=u.acting,end=Math.max(...s.props.map(P=>P.until||0));assert.ok(end-u.hits[3]>=1200);assert.ok(u.recovery>=end);
 for(const c of s.char)assert.ok(c.to+c.out<=s.front.to);for(const v of s.victims){const l=v.at(-1);assert.equal(l.dx,0);assert.equal(l.rot,0);}
});
test('no white flash and no near-white fire',()=>{
 for(const a of Object.values(acts)){assert.equal(a.cinematic?.impact?.flash||0,0);assert.equal(a.cinematic?.feel?.victim?.flash||0,0);}
 const L=acts.ultimate.acting.palettes.lua;for(let i=0;i<256;i++)assert.ok(parseInt(L.slice(i*8+4,i*8+6),16)<=140,'blue stays low: '+i);
});
test('the fall only goes backwards: recoil frames, then the drop, nothing from the forward stumble',()=>{
 assert.equal(meta.clips['fall-die'].frames,18);assert.equal(hero.battle.reactions.death,'fall-die');
});
test('Hoả Cơ speaks on the hero screen only, and the line stops when it closes',()=>{
 const index=read('index.html');assert.ok(index.includes("hoa_co:{hero:'assets/audio/voice-hoa-co-hero.mp3'}"));
 assert.ok(existsSync(new URL('../assets/audio/voice-hoa-co-hero.mp3',import.meta.url)));
 assert.match(index,/ST\.screen==='heroDetail'&&_lucAnhVoice\)_lucAnhVoice\.pause\(\)/);
 assert.ok(!JSON.stringify(hero.sfx).includes('voice'),'no shout during the ultimate');
});
