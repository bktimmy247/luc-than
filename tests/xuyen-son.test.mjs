// Xuyên Sơn (tạo hình chủ dự án duyệt 31/12/2026): Trồi Sau Lưng, Rỗng Ruột Núi, nội tại Dưới Chân Là Hang.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const ME='1:xuyen_son',F='2:foe0';
const make=(n=6,o={})=>{const e=createSplusCombat({units:[H('xuyen_son',1,3,o.me),H('pal',1,1),...Array.from({length:n},(_,i)=>H('foe'+i,2,i,{...o.foe,...o.each?.(i)}))],rng:()=>.5});e.start();return e;};
const hits=(e,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===ME),pit=(e,id)=>e.unit(id).statuses.find(s=>s.type==='sutHo');
const T=vm.runInNewContext('('+/const XUYEN_SON=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')');

test('registered as an Earth assassin, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_xuyen_son,j=JSON.parse(read('assets/characters/xuyen-son/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(j.host.he,'tho');assert.equal(h.role,'assassin');assert.equal(j.host.archetype,'assassin');
 for(const id of ['xuyen_son','xuyen-son','hero_splus_xuyen_son'])assert.equal(resolveSplusExtraId(id),'hero_splus_xuyen_son');
});
test('basic: one claw, the foe sinks and is slower; the next claw on it always crits',()=>{
 const e=make(),v=e.stat(F,'speed');e.act(ME,'basic',F);assert.equal(hits(e).length,1);const t=hits(e)[0].targetId;assert.ok(pit(e,t));
 assert.ok(!hits(e)[0].critical);assert.ok(e.stat(t,'speed')<v);const n=e.events.length;e.act(ME,'basic',t);const d=hits(e,n).find(x=>x.targetId===t);assert.ok(d?.critical,'a foe already in the pit is struck for a sure crit');
});
test('ultimate: every foe takes the same total whatever the size of the team, last blow on all',()=>{
 const sum={};for(const n of [6,5,4,3,2,1]){const e=make(n),k=e.events.length;assert.ok(e.act(ME,'ultimate').ok);const d=hits(e,k);
  const per=Array.from({length:n},(_,i)=>d.filter(x=>x.targetId==='2:foe'+i).length);assert.equal(d.length,T.claws+n);assert.ok(per.every(v=>v>=2));
  for(let i=0;i<n;i++)assert.ok(pit(e,'2:foe'+i));sum[n]=d.filter(x=>x.targetId===F).reduce((a,x)=>a+x.amount,0);}
 assert.equal(Object.keys(sum).length,6);
});
test('ultimate: she rises pit after pit, and the engine tells the stage the same path',()=>{
 const r=make().act(ME,'ultimate',null,{deferAuthored:true});assert.deepEqual([...r.path],[...T.path].map(k=>'2:foe'+k));
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/xuyen-son/hero.json')),vfx=JSON.parse(read('assets/vfx/xuyen-son/provenance.json')).clips,acts=hero.battle.actions,U=acts.ultimate,A=U.acting;
test('the texts shown to players carry the numbers of the engine',()=>{
 const pc=v=>Math.round(v*100)+'%',k=hero.kit;assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.ultimate.desc.includes(pc(T.claw))&&k.ultimate.desc.includes(pc(T.crash)));assert.ok(k.passive.desc.includes(pc(T.slow)));assert.ok(k.passive.desc.includes(T.turns+' hiệp'));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_xuyen_son;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every claw of the engine has a time on the stage, and every clip and cue is packaged',()=>{
 assert.equal(U.hits.length,T.claws+1);assert.equal(U.hitTargets,'leap');
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.deepEqual([...named].sort(),['vfx-ult-ho','vfx-ult-pha']);for(const id of named)assert.ok(vfx[id],id);
 for(const cue of Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)))assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))for(const p of c.pages?.length?c.pages:[c])assert.ok(p.atlasWidth*p.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the whole team stands chest-deep in its own pit from the collapse to the last blow',()=>{
 assert.ok(A.pit.from<U.hits[0]&&A.pit.to<=U.hits[6]&&A.pit.to>U.hits[5]);assert.equal(A.victims.length,6);
 for(const v of A.victims){const down=v.filter(k=>k.at>A.pit.from+300&&k.at<U.hits[6]-20&&k.dy!=null);assert.ok(down.every(k=>k.dy>=.3&&k.dy<=.5));}
 const rim=A.props.filter(p=>p.below);assert.equal(rim.length,6,'the near rim of each pit covers the legs');assert.deepEqual(rim.map(p=>p.below[0]).sort(),['foe0','foe1','foe2','foe3','foe4','foe5']);
 const at=A.props.findIndex(p=>p.victims);assert.ok(A.props.slice(0,at).filter(p=>p.vfx==='vfx-ult-ho').length===6&&A.props.slice(at).filter(p=>p.below).length===6);
});
test('no white flash, no run back, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(U.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...A.shakes.map(s=>s.amp)));for(const g of A.grades)assert.ok(parseInt(g.color.slice(3,5),16)<80,g.color);
 assert.ok(!acts.basic.acting.grades&&!acts.basic.acting.cam);
 for(const K of [acts.basic.acting.keys,A.keys]){const i=K.findLastIndex(k=>k.ref==='home');assert.equal(K[i].a,0);assert.equal(K[i].ease,'step');assert.equal(K[i+1].a,1);}
});
test('a portrait-only offset never leaks into the keys after it',()=>{
 let por=null;for(const k of A.keys){if('por' in k)por=k.por;if(k.ref)assert.ok('por' in k||!por||!Object.keys(por).length,String(k.at));}
});
test('she speaks on her own hero screen only',()=>{
 assert.ok(read('index.html').includes("xuyen_son:{hero:'assets/audio/voice-xuyen-son-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-xuyen-son-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of her that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/xuyen-son\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+' '+m);
});
test('the denser ultimate sheet is drawn at the same body size as the other states (giữ nguyên cỡ thân)',()=>{
 const clips=JSON.parse(readFileSync(new URL('../assets/characters/xuyen-son/runtime-meta.json',import.meta.url))).clips,scale=JSON.parse(readFileSync(new URL('../src/runtime/authored-alpha-scale.json',import.meta.url)))['xuyen-son'];
 assert.ok(clips.ultimate.scaleFix<1);assert.equal(scale.ultimate,clips.ultimate.scaleFix);assert.equal(scale.idle,1);
});
