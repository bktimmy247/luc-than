// Táo Quân (tạo hình chủ dự án duyệt 29/12/2026): Bút Than Gạch Sổ, Dâng Sớ Chầu Trời, nội tại Sổ Bếp Ghi Tội.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:tao_quan';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('tao_quan',1,1,o.me),H('pal',1,3),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,o.foe))],rng:()=>.5});e.start();return e;};
const hits=(e,src,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===src);
const T=vm.runInNewContext('('+/const TAO_QUAN=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');
const sin=(e,i)=>(e.hud('2:foe'+i).find(x=>x.type==='toi')||{stacks:0}).stacks;
const write=(e,o)=>{e.unit(ME).splus.memory.taoQuan=Object.fromEntries(Object.entries(o).map(([i,v])=>['2:foe'+i,v]));};

test('registered as a Fire mage, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_tao_quan,j=JSON.parse(read('assets/characters/tao-quan/hero.json'));
 assert.ok(h);assert.equal(h.role,'mystic');assert.equal(j.host.he,'hoa');assert.equal(j.host.archetype,'mystic');
 for(const id of ['tao_quan','tao-quan','hero_splus_tao_quan'])assert.equal(resolveSplusExtraId(id),'hero_splus_tao_quan');
});
test('a foe who strikes his team is written one sin a turn, two when it is an ultimate, up to the cap',()=>{
 const e=make(2);assert.equal(sin(e,0),0);
 assert.ok(e.act('2:foe0','basic').ok);assert.equal(sin(e,0),1);assert.equal(sin(e,1),0,'only the one who struck');
 e.unit('2:foe0').energy=100;assert.ok(e.act('2:foe0','ultimate').ok);assert.equal(sin(e,0),1+T.ultSin,'the ultimate counts once, however many it hits');
 for(let i=0;i<6;i++)e.act('2:foe0','basic');assert.equal(sin(e,0),T.sinMax);
 e.cleanse('2:foe0');assert.equal(sin(e,0),T.sinMax,'it is his ledger, not a status');
 assert.equal(e.hud('1:pal').some(x=>x.type==='toi'),false);
 e.unit(ME).hp=0;assert.equal(sin(e,0),0,'the ledger goes with him');
});
test('basic: 100% on the foe with the most sins, 8% more for each; the one facing him while the page is blank',()=>{
 const go=(e)=>{const k=e.events.length;assert.ok(e.act(ME,'basic').ok);const d=hits(e,ME,k);assert.equal(d.length,1);return d[0];};
 const e=make(),a=go(e);assert.equal(a.targetId,'2:foe1');
 write(e,{4:3,2:1});const b=go(e);assert.equal(b.targetId,'2:foe4');assert.ok(Math.abs(b.amount/a.amount-(1+3*T.sinPower))<.01);
 write(e,{0:2,5:2,3:1});assert.ok(['2:foe0','2:foe5'].includes(go(e).targetId));
});
test('ultimate: half shared evenly, half by sins; the whole side always takes 200% for each living foe, then the page is blank',()=>{
 const run=(n,w)=>{const e=make(n);write(e,w);const k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,ME,k),by=Array.from({length:n},(_,i)=>d.filter(x=>x.targetId==='2:foe'+i).map(x=>x.amount));assert.ok(by.every(x=>x.length===3));for(let i=0;i<n;i++)assert.equal(sin(e,i),0);return by;};
 const sum=b=>b.flat().reduce((a,v)=>a+v,0),one=sum(run(1,{}));
 for(const [n,w] of [[6,{}],[6,{0:5}],[6,{0:5,1:2,4:1}],[3,{2:4}]])assert.ok(Math.abs(sum(run(n,w))/(one*n)-1)<.01,JSON.stringify(w));
 const flat=run(6,{});for(const x of flat)assert.ok(Math.abs(x[2]/x.reduce((a,v)=>a+v)-.5)<.01);
 const by=run(6,{0:5,1:2});assert.ok(by[0][2]>by[1][2]&&by[1][2]>by[2][2]&&by[2][2]>0);assert.ok(Math.abs(by[0][2]/by[2][2]-6)<.1);assert.ok(Math.abs(by[0][0]/by[2][0]-1)<.01);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/tao-quan/hero.json')),vfx=JSON.parse(read('assets/vfx/tao-quan/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.basic.desc.includes(pc(T.sinPower)));assert.ok(k.ultimate.desc.includes(pc(T.ultPower)));
 assert.ok(k.passive.desc.includes('ghi '+T.ultSin)&&k.passive.desc.includes('tối đa '+T.sinMax));assert.ok(Math.abs(T.evenShares.reduce((a,b)=>a+b)-.5)<1e-9);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_tao_quan;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every beat of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(acts.ultimate.hits.length,T.evenShares.length+1);
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=5);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).flatMap(e=>e.sfx||[])])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages||[c])assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("tao_quan:{hero:'assets/audio/voice-tao-quan-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-tao-quan-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/tao-quan\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
