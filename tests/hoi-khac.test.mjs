// Hồi Khắc Tiên Sinh (bộ chiêu chủ dự án duyệt 26/12/2026): Vặn Ngược Kim Giờ, Vạn Khắc Quy Nguyên, nội tại Nhớ Từng Khắc.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e5,maxHp:1e5,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const ME='1:hoi_khac',heals=(e,from=0)=>e.events.slice(from).filter(x=>x.type==='heal'&&x.sourceId===ME).map(x=>[x.targetId,x.amount]);
const team=(o={})=>[H('hoi_khac',1,3,o.me),H('a',1,0,o.a),H('b',1,1,o.b),H('c',1,2,o.c),H('foe',2,0,o.foe)];
const fast=(e,id)=>e.unit(id).statuses.some(s=>s.type==='speedUp'&&s.sourceId===ME);

test('registered as a Kim S+ healer, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_hoi_khac,j=JSON.parse(read('assets/characters/hoi-khac/hero.json'));
 assert.ok(h);assert.equal(h.element,'metal');assert.equal(h.role,'healer');assert.equal(j.host.archetype,'healer');assert.equal(j.host.he,'kim');
 for(const id of ['hoi_khac','hoi-khac','hero_splus_hoi_khac'])assert.equal(resolveSplusExtraId(id),'hero_splus_hoi_khac');
});
test('basic: gives the weakest ally back 60% of what it lost, touches no foe',()=>{
 const e=make(team());e.unit('1:a').hp-=1500;e.unit('1:b').hp-=1000;
 assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['1:a']);assert.ok(e.act(ME,'basic','2:foe').ok);
 assert.deepEqual(heals(e),[['1:a',900]]);assert.equal(e.unit('1:a').hp,1e5-600,'the bar really rises');
 assert.equal(e.events.filter(x=>x.type==='damage').length,0);
});
test('basic: never less than 40% ATK, never more than 130% ATK',()=>{
 const low=make(team({a:{hp:5e4}}));low.act(ME,'basic');assert.deepEqual(heals(low),[['1:a',400]],'hurt long before the fight: the floor');
 const high=make(team());high.unit('1:a').hp-=9000;high.act(ME,'basic');assert.deepEqual(heals(high),[['1:a',1300]]);
});
test('the clock looks back to the start of the previous round, no further',()=>{
 const e=make(team());e.unit('1:a').hp-=1000;e.beginRound(2);e.unit('1:a').hp-=500;
 e.act(ME,'basic');assert.deepEqual(heals(e),[['1:a',900]],'round 1 and round 2 losses both count');
 const f=make(team());f.unit('1:a').hp-=1000;f.beginRound(2);f.beginRound(3);f.act(ME,'basic');assert.deepEqual(heals(f),[['1:a',400]],'lost two rounds ago: only the floor');
});
test('ultimate: the whole team, 60% of the loss between 50% and 150% ATK, then the newest debuff of each is wound back',()=>{
 const e=make(team({me:{hp:5e4}}));e.unit('1:a').hp-=2000;e.unit('1:b').hp-=9000;e.unit('1:c').hp-=600;
 e.addStatus('2:foe','1:a',{type:'burn',turns:3,rawPerTick:1});e.addStatus('2:foe','1:a',{type:'armorDown',power:.2,turns:3});
 assert.deepEqual(e.targets(ME,'ultimate').map(t=>t.id).sort(),['1:a','1:b','1:c',ME].sort());
 const n=e.events.length;assert.ok(e.act(ME,'ultimate').ok);
 assert.deepEqual(Object.fromEntries(heals(e,n)),{'1:a':1200,'1:b':1500,'1:c':500,[ME]:500});
 assert.deepEqual(e.unit('1:a').statuses.filter(s=>s.polarity==='debuff').map(s=>s.type),['burn'],'only the newest one goes');
 assert.equal(e.events.slice(n).filter(x=>x.type==='damage').length,0);
});
test('the fallen are not brought back',()=>{
 const e=make(team());e.unit('1:a').hp=0;e.act(ME,'ultimate');assert.equal(e.unit('1:a').hp,0);
});
test('passive: whoever stands as high as a round ago is 10% faster this round, and only this round',()=>{
 const e=make(team());assert.ok(!fast(e,'1:a'));e.unit('1:b').hp-=1;const base=e.stat('1:a','speed');e.beginRound(2);
 assert.ok(fast(e,'1:a')&&fast(e,ME));assert.ok(!fast(e,'1:b'),'one lost HP is enough');assert.ok(Math.abs(e.stat('1:a','speed')/base-1.1)<1e-9);assert.ok(!fast(e,'2:foe'));
 e.unit('1:a').hp-=1;e.beginRound(3);assert.ok(!fast(e,'1:a'));assert.ok(fast(e,'1:b'));
});
test('a taunting foe cannot pull the clock over; charmed, he hits a teammate and heals nobody',()=>{
 const e=make(team());e.unit(ME).statuses.push({type:'taunted',id:'t',sourceId:'2:foe',polarity:'debuff',expiresRound:9});
 for(const k of ['basic','ultimate'])assert.ok(e.targets(ME,k).every(t=>t.team===1),k);
 const c=make(team());c.addStatus('2:foe',ME,{type:'meHoac',turns:1,polarity:'debuff'});c.act(ME,'basic');assert.deepEqual(heals(c),[]);assert.equal(c.events.filter(x=>x.type==='damage'&&x.sourceId===ME).length,1);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/hoi-khac/hero.json')),vfx=JSON.parse(read('assets/vfx/hoi-khac/provenance.json')).clips,acts=hero.battle.actions,html=read('battle.html');
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const HOI_KHAC=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 for(const [d,v] of [[k.basic.desc,T.basic],[k.ultimate.desc,T.ult]])for(const x of [T.share,...v])assert.ok(d.includes(pc(x)),pc(x));assert.ok(k.passive.desc.includes(pc(T.haste)));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_hoi_khac;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('every clip and cue the hero names is packaged',()=>{
 for(const id of [acts.basic.projectile.vfx,...Object.values(hero.battle.healArt).map(a=>a.vfx),...Object.keys(acts.ultimate.acting.bytes),...acts.ultimate.acting.sprites])assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),hero.battle.reactions.hitCue])assert.ok(hero.sfx[cue]&&existsSync(new URL('../assets/audio/sfx/'+hero.sfx[cue],import.meta.url)),cue);
 for(const [k,c] of Object.entries(vfx))assert.ok(c.atlasWidth*c.atlasHeight*4<=12*2**20,k+' fits one page');
});
test('the clock hurts nobody on screen: no flash, no shake, no throw on their own team, nothing near white',()=>{
 const u=acts.ultimate;assert.equal(u.cinematic.impact.flash,0);assert.equal(u.cinematic.impact.shake,0);assert.equal(u.cinematic.feel,undefined);assert.equal(u.impact,undefined);assert.equal(acts.basic.feel,false);assert.equal(acts.basic.impact,undefined);
 for(const k of ['victim','victims','victimAll','vtint','vflash','shakes','front','preyTrack'])assert.equal(u.acting[k],undefined,k);
 for(const p of Object.values(u.acting.palettes))for(const c of p.match(/.{8}/g))assert.ok(Math.min(...[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)))<=205,c);
});
test('the ultimate has two beats and keeps something on the field after the second one',()=>{
 const u=acts.ultimate;assert.equal(u.hits.length,2);assert.equal(hero.kit.ultimate.fx.target,'aoe_ally');assert.ok(u.recovery-u.hits[1]>=1200,'one lap of the small second hand');assert.equal(u.acting.painter,'van-khac');assert.equal(u.acting.fine,true);
});
test('his heals have a look of their own: shadows walk back into the body, no harvest, no butterfly, no leaf',()=>{
 assert.equal(hero.battle.healRite,'rewind');assert.match(html,/if\(f\.g\.style==='rewind'\)return drawBattleHealRewindBack/);assert.match(html,/if\(f\.g\.style==='rewind'\)return drawBattleHealRewindFront/);
 const own=html.slice(html.indexOf('function drawBattleHealRewindBack('),html.indexOf('function drawBattleHealBack('));assert.ok(own.length>500);assert.match(own,/ultActing\.tinted/);assert.match(read('src/runtime/ult-acting.js'),/return \{current,plan,tinted,/);
 for(const m of own.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g))assert.ok(Math.min(+m[1],+m[2],+m[3])<=170,m[0]);assert.doesNotMatch(own,/lighter|drawBattleHealLeaf|drawBattleHealRibbons/);
});
test('he speaks on his own hero screen only',()=>{
 assert.ok(read('index.html').includes("hoi_khac:{hero:'assets/audio/voice-hoi-khac-hero.mp3'}"));assert.ok(existsSync(new URL('../assets/audio/voice-hoi-khac-hero.mp3',import.meta.url)));
 for(const a of Object.values(acts))for(const s of a.sfx)assert.doesNotMatch(hero.sfx[s.cue],/voice/);
});
