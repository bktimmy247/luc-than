// Thanh Ngưu Mục Đồng (ý tưởng chủ dự án duyệt 26/12/2026): Sáo Gọi Mạ Non, Mùa Vàng Trĩu Hạt, nội tại Gặt Non.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e5,maxHp:1e5,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const ME='1:thanh_nguu',heals=(e,from=0)=>e.events.slice(from).filter(x=>x.type==='heal'&&x.sourceId===ME).map(x=>[x.targetId,x.amount]);
const ma=(e,id)=>e.unit(id).statuses.find(s=>s.type==='ma');
const team=(o={})=>[H('thanh_nguu',1,3,o.me),H('a',1,0,{hp:5e4,...o.a}),H('b',1,1,{hp:6e4,...o.b}),H('c',1,2,{hp:7e4,...o.c}),H('foe',2,0,o.foe)];

test('registered as a Thổ S+ healer, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_thanh_nguu,j=JSON.parse(read('assets/characters/thanh-nguu/hero.json'));
 assert.ok(h);assert.equal(h.element,'earth');assert.equal(h.role,'healer');assert.equal(j.host.archetype,'healer');assert.equal(j.host.he,'tho');
 for(const id of ['thanh_nguu','thanh-nguu','hero_splus_thanh_nguu'])assert.equal(resolveSplusExtraId(id),'hero_splus_thanh_nguu');
});
test('basic: one blow on the foe opposite, rice on the ally with the lowest HP% who has none',()=>{
 const e=make(team());assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['2:foe']);
 e.act(ME,'basic','2:foe');assert.equal(e.events.filter(x=>x.type==='damage'&&x.targetId==='2:foe').length,1);assert.deepEqual(heals(e),[]);
 assert.equal(ma(e,'1:a').stacks,1);assert.equal(ma(e,'1:b'),undefined);
 e.act(ME,'basic','2:foe');assert.equal(ma(e,'1:b').stacks,1,'one rice plant each: the second goes to the next ally');
});
test('the rice grows for three rounds: 15, 30, then 60% ATK, and is gone',()=>{
 const e=make(team());e.act(ME,'basic','2:foe');const seen=[];
 for(let r=2;r<=5;r++){const n=e.events.length;e.beginRound(r);seen.push([heals(e,n).map(x=>x[1])[0]??null,ma(e,'1:a')?.stacks??null]);}
 assert.deepEqual(seen,[[150,2],[300,3],[600,null],[null,null]]);
});
test('the rice keeps the ATK it was sown with',()=>{
 const e=make(team());e.act(ME,'basic','2:foe');e.unit(ME).atk=5000;const n=e.events.length;e.beginRound(2);assert.deepEqual(heals(e,n),[['1:a',150]]);
});
test('passive: a carrier who drops below 30% HP is fed half of what is left at once, whatever dealt the blow',()=>{
 for(const how of ['hit','dot']){
  const e=make(team({a:{hp:30500}}));e.act(ME,'basic','2:foe');e.beginRound(2);e.unit('1:a').hp=30100;
  const n=e.events.length;how==='hit'?e.act('2:foe','basic','1:a'):e.damage('2:foe','1:a',{raw:500,type:'true',dot:true,secondary:true});
  assert.ok(e.unit('1:a').hp<e.unit('1:a').maxHp*.31);assert.deepEqual(heals(e,n),[['1:a',450]],how);assert.equal(ma(e,'1:a'),undefined);
  assert.equal(e.events.slice(n).filter(x=>x.type==='gatNon').length,1);
 }
 const e=make(team());e.act(ME,'basic','2:foe');const n=e.events.length;e.act('2:foe','basic','1:a');assert.deepEqual(heals(e,n),[],'above the line nothing is cut');
});
test('a carrier who dies is not fed',()=>{
 const e=make(team({a:{hp:100,def:0},foe:{atk:1e6}}));e.act(ME,'basic','2:foe');const n=e.events.length;e.act('2:foe','basic','1:a');assert.equal(e.unit('1:a').hp,0);assert.deepEqual(heals(e,n),[]);
});
test('ultimate: the whole team heals 60% ATK, standing rice ripens at once, two allies are sown again, nobody is hurt',()=>{
 const e=make(team({me:{hp:5e4}}));e.act(ME,'basic','2:foe');e.beginRound(2);e.unit(ME).energy=100;const n=e.events.length;
 assert.deepEqual(e.targets(ME,'ultimate').map(t=>t.id).sort(),['1:a','1:b','1:c',ME].sort());
 assert.ok(e.act(ME,'ultimate').ok);const h=heals(e,n);
 assert.equal(h.filter(x=>x[1]===600).length,4);assert.deepEqual(h.filter(x=>x[1]!==600),[['1:a',900]],'30 + 60% ATK were left on it');
 assert.equal(e.events.slice(n).filter(x=>x.type==='damage').length,0);
 assert.deepEqual(['1:a','1:b','1:c',ME].filter(id=>ma(e,id)),['1:a',ME],'the two weakest');assert.equal(ma(e,'1:a').stacks,1);
});
test('a taunting foe does not pull the harvest over, a charmed boy sows nothing',()=>{
 const e=make(team());e.unit(ME).statuses.push({type:'taunted',id:'t',sourceId:'2:foe',polarity:'debuff',expiresRound:9});
 assert.ok(e.targets(ME,'ultimate').every(t=>t.team===1));
 const c=make(team());c.addStatus('2:foe',ME,{type:'meHoac',turns:1,polarity:'debuff'});c.act(ME,'basic');for(const id of ['1:a','1:b','1:c',ME])assert.equal(ma(c,id),undefined,id);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/thanh-nguu/hero.json')),vfx=JSON.parse(read('assets/vfx/thanh-nguu/provenance.json')).clips,acts=hero.battle.actions,html=read('battle.html');
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const THANH_NGUU=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 assert.ok(k.basic.desc.includes(pc(T.basic)));assert.ok(k.ultimate.desc.includes(pc(T.ult))&&k.ultimate.desc.includes(`${T.sow} đồng đội`));for(const v of [...T.grow,T.low,T.reap])assert.ok(k.passive.desc.includes(pc(v)),pc(v));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_thanh_nguu;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('the rice beside its carrier shows how far it has grown',()=>{
 const src=read('src/runtime/authored-hero.js'),P=hero.battle.perch,c=vfx[P.vfx],cells=vm.runInNewContext('('+/function authoredPerchCells\([^\n]*/.exec(src)[0]+')');
 assert.equal(P.status,'ma');assert.equal(c.frames,P.byStacks*3);assert.deepEqual([1,2,3].map(n=>[...cells(P,n,c)]),[[0,6],[6,6],[12,6]]);assert.deepEqual([...cells(P,9,c)],[12,6]);assert.equal(cells({},1,c),null);
});
test('every clip and cue the hero names is packaged',()=>{
 const B=hero.battle;for(const id of [acts.basic.projectile.vfx,acts.basic.impact.vfx,B.perch.vfx,B.healGrain,...Object.values(B.events).map(e=>e.vfx).filter(Boolean),...Object.keys(acts.ultimate.acting.bytes),...acts.ultimate.acting.sprites])assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(B.events).map(e=>e.sfx),B.reactions.hitCue])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))if(!acts.ultimate.acting.bytes[k])assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the harvest hurts nobody on screen: no flash, no shake, no throw on their own team',()=>{
 const u=acts.ultimate;assert.equal(u.cinematic.impact.flash,0);assert.equal(u.cinematic.impact.shake,0);assert.equal(u.cinematic.feel,undefined);assert.equal(u.impact,undefined);
 for(const k of ['victim','victims','victimAll','vtint','vflash','shakes','front','preyTrack'])assert.equal(u.acting[k],undefined,k);
});
test('his heals have a look of their own, on every path a number can take',()=>{
 assert.equal(hero.battle.healRite,'harvest');assert.match(html,/if\(f\.g\.style==='harvest'\)return drawBattleHealHarvestBack/);assert.match(html,/if\(f\.g\.style==='harvest'\)return drawBattleHealHarvestFront/);
 const own=html.slice(html.indexOf('function drawBattleHealHarvestBack('),html.indexOf('function drawBattleHealBack('));assert.ok(own.length>500);
 for(const m of own.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g))assert.ok(Math.min(+m[1],+m[2],+m[3])<=170,m[0]);assert.doesNotMatch(own,/lighter|drawBattleHealLeaf|drawBattleHealRibbons/);
});
test('on a wide screen the field lies over the healed team, not over the foes',()=>{
 const src=read('src/runtime/ult-acting.js');assert.match(src,/STAGE\.toFoes\*k\*\(p\.ally\?-1:1\)/);assert.match(read('src/runtime/authored-hero.js'),/ally:actor\.team===target\.team/);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("thanh_nguu:{hero:'assets/audio/voice-thanh-nguu-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-thanh-nguu-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
