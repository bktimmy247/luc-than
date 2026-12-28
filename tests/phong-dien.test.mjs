// Phong Diên Lãng Tử (ý tưởng chủ dự án duyệt 27/12/2026): Giật Dây Cắt Gió, Già Thiên Diều Ảnh, nội tại Diều No Gió.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e5,maxHp:1e5,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=(o={})=>{const e=createSplusCombat({units:[H('phong_dien',1,0,o.me),H('foe',2,0,o.foe),H('foe2',2,1,o.foe2)],rng:()=>.5});e.start();return e;};
const ME='1:phong_dien',tier=e=>e.unit(ME).statuses.find(s=>s.type==='dieuGio')?.stacks||0,winds=(e,n=0)=>e.events.slice(n).filter(x=>x.type==='dieuPhong'),mine=(e,n=0)=>e.events.slice(n).filter(x=>x.type==='damage'&&x.sourceId===ME);

test('registered as a Wood ranged hero, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_phong_dien,j=JSON.parse(read('assets/characters/phong-dien/hero.json'));
 assert.ok(h);assert.equal(h.element,'wood');assert.equal(j.host.he,'moc');assert.equal(j.host.archetype,'ranger');assert.equal(j.battle.range,'ranged');
 for(const id of ['phong_dien','phong-dien','hero_splus_phong_dien'])assert.equal(resolveSplusExtraId(id),'hero_splus_phong_dien');
});
test('the kite starts at tier 1 and climbs one tier per basic attack, never past 3',()=>{
 const e=make();assert.equal(tier(e),1);
 for(const want of [2,3,3]){assert.ok(e.act(ME,'basic','2:foe').ok);assert.equal(tier(e),want);}
});
test('a foe who draws blood pulls it down one tier, only once a round, never below 1',()=>{
 const e=make();e.act(ME,'basic','2:foe');e.act(ME,'basic','2:foe');assert.equal(tier(e),3);
 e.act('2:foe','basic',ME);assert.equal(tier(e),2);e.act('2:foe2','basic',ME);assert.equal(tier(e),2,'second hit of the same round');
 e.beginRound(2);e.act('2:foe','basic',ME);assert.equal(tier(e),1);e.beginRound(3);e.act('2:foe','basic',ME);assert.equal(tier(e),1);
});
test('end of round: the kite dives once on the foe with the smallest share of HP, stronger the higher it flies',()=>{
 const hit=climbs=>{const e=make({foe2:{hp:4e4}});for(let i=0;i<climbs;i++)e.act(ME,'basic','2:foe');const n=e.events.length;e.finishRound?.()??e.endRound?.();return [winds(e,n),mine(e,n)];};
 const got=[0,1,2].map(hit);for(const [w,d] of got){assert.equal(w.length,1);assert.equal(w[0].targetId,'2:foe2');assert.equal(d.length,1);}
 const [a,b,c]=got.map(g=>g[1][0].amount);assert.ok(Math.abs(b/a-.60/.35)<.02,`${b}/${a}`);assert.ok(Math.abs(c/a-.90/.35)<.02,`${c}/${a}`);
});
test('ultimate: four hits on every foe, 15 15 15 55 percent, and the new kite is back at tier 1',()=>{
 const e=make();e.act(ME,'basic','2:foe');e.act(ME,'basic','2:foe');const n=e.events.length;assert.ok(e.act(ME,'ultimate').ok);
 for(const id of ['2:foe','2:foe2']){const d=mine(e,n).filter(x=>x.targetId===id).map(x=>x.amount);assert.equal(d.length,4);assert.ok(Math.abs(d[3]/d[0]-55/15)<.05,String(d));}
 assert.equal(tier(e),1);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/phong-dien/hero.json')),vfx=JSON.parse(read('assets/vfx/phong-dien/provenance.json')).clips,acts=hero.battle.actions;
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const PHONG_DIEN=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.ultimate.desc.includes(pc(T.ultPower)));for(const v of T.wind)assert.ok(k.passive.desc.includes(pc(v)),pc(v));
 assert.ok(Math.abs(T.ultShares.reduce((a,b)=>a+b,0)-1)<1e-9);assert.equal(T.ultShares.length,acts.ultimate.hits.length);
 const h=SPLUS_EXTRA_BY_ID.hero_splus_phong_dien;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every clip and cue the hero names is packaged',()=>{
 const named=new Set(JSON.stringify(hero.battle).match(/vfx-[a-z]+(?:-[a-z]+)*/g));assert.ok(named.size>=9);for(const id of named)assert.ok(vfx[id],id);
 const cues=[...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).map(e=>e.sfx)];
 for(const cue of cues)assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the kite over his head has a picture for each of the three tiers',()=>{
 const p=hero.battle.perch;assert.equal(p.status,'dieuGio');assert.equal(vfx[p.vfx].frames,3*p.byStacks);
 assert.ok(hero.battle.events[p.leavesOn],'the kite is not over his head while it dives');assert.equal(p.leavesAt,acts.ultimate.release);assert.match(read('battle.html'),/authoredPerchAway\(u,P,time\)/);
});
test('no white flash, and the basic attack stays smaller than the ultimate',()=>{
 assert.equal(acts.ultimate.cinematic.impact.flash,0);assert.ok(acts.basic.impact.shake<Math.max(...acts.ultimate.acting.shakes.map(s=>s.amp)));
 for(const g of acts.ultimate.acting.grades)assert.ok(parseInt(g.color.slice(1,3),16)<160,g.color);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("phong_dien:{hero:'assets/audio/voice-phong-dien-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-phong-dien-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
test('no page still points at a picture of him that is not packaged (stale after a re-import)',()=>{
 for(const f of ['index.html','battle.html','src/ui/folded/p3-result-motion-body.html','src/ui/folded/afk-chest-runtime-v1-body.html'])for(const m of read(f).match(/assets\/characters\/phong-dien\/[a-z0-9-]+\.webp/g)||[])assert.ok(existsSync(new URL('../'+m,import.meta.url)),f+': '+m);
});
