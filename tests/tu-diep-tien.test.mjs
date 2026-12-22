// Tử Điệp Tiên (bộ chiêu chủ dự án duyệt 22/12/2026): Điệp Vũ Truyền Sinh, Vạn Điệp Hóa Kén, nội tại Phấn Điệp. Thuần hồi máu.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {SPLUS_EXTRA_BY_ID, resolveSplusExtraId} from '../src/domain/hero/splus-extras.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const H=(key,team=1,slot=0,extra={})=>({id:`${team}:${key}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e5,maxHp:1e5,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...extra});
const make=units=>{const e=createSplusCombat({units,rng:()=>.5});e.start();return e;};
const ME='1:tu_diep_tien',heals=(e,from=0)=>e.events.slice(from).filter(x=>x.type==='heal'&&x.sourceId===ME).map(x=>[x.targetId,x.amount]);
const has=(u,type)=>u.statuses.find(s=>s.type===type);
const team=(o={})=>[H('tu_diep_tien',1,3,o.me),H('a',1,0,{hp:2e4,...o.a}),H('b',1,1,{hp:4e4,...o.b}),H('c',1,2,{hp:6e4,...o.c}),H('foe',2,0,o.foe)];

test('registered as a Kim S+ healer, same role in the hero entry and hero.json',()=>{
 const h=SPLUS_EXTRA_BY_ID.hero_splus_tu_diep_tien,j=JSON.parse(read('assets/characters/tu-diep-tien/hero.json'));
 assert.ok(h);assert.equal(h.element,'metal');assert.equal(h.role,'healer');assert.equal(j.host.archetype,'healer');assert.equal(j.host.he,'kim');
 for(const id of ['tu_diep_tien','tu-diep-tien','hero_splus_tu_diep_tien'])assert.equal(resolveSplusExtraId(id),'hero_splus_tu_diep_tien');
});
test('basic: the butterfly goes to the three allies with the lowest HP%, 45/30/20% ATK, and hits nobody',()=>{
 const e=make(team());
 assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['1:a','1:b','1:c']);
 e.act(ME,'basic','2:foe');
 assert.deepEqual(heals(e),[['1:a',450],['1:b',300],['1:c',200]]);
 assert.equal(e.events.filter(x=>x.type==='damage').length,0);assert.equal(e.unit('2:foe').hp,1e5);
});
test('a taunting foe does not pull the butterfly over',()=>{
 const e=make(team({foe:{}}));e.unit(ME).statuses.push({type:'taunted',id:'t',sourceId:'2:foe',polarity:'debuff',expiresRound:9});
 assert.deepEqual(e.targets(ME,'basic').map(t=>t.team),[1,1,1]);
});
test('the perched butterfly leaves on the first blow and heals 15% ATK, once',()=>{
 const e=make(team());e.act(ME,'basic','2:foe');assert.ok(has(e.unit('1:a'),'diepLac'));
 let n=e.events.length;e.act('2:foe','basic','1:a');
 assert.deepEqual(heals(e,n),[['1:a',150]]);assert.equal(has(e.unit('1:a'),'diepLac'),undefined);
 assert.equal(e.events.slice(n).filter(x=>x.type==='diepTan').length,1);
 n=e.events.length;e.act('2:foe','basic','1:a');assert.deepEqual(heals(e,n),[]);
});
test('ultimate: the whole team, herself included, heals 80% ATK and gets a cocoon ward',()=>{
 const e=make(team({me:{hp:5e4}}));e.act(ME,'ultimate','2:foe');
 assert.deepEqual(heals(e).map(x=>x[1]),[800,800,800,800]);
 for(const id of [ME,'1:a','1:b','1:c'])assert.ok(has(e.unit(id),'diepKen'),id);
});
test('the first ally to fall comes back with 25% HP, the other wards go, and there is no second time',()=>{
 const e=make(team({a:{hp:100,def:0},b:{hp:100,def:0},foe:{atk:1e5}}));e.act(ME,'ultimate','2:foe');
 e.act('2:foe','basic','1:a');const a=e.unit('1:a');
 assert.equal(e.events.filter(x=>x.type==='kenHoiSinh').length,1);assert.equal(e.events.filter(x=>x.type==='death'&&x.targetId==='1:a').length,0);
 assert.equal(a.hp,25000);for(const id of ['1:a','1:b','1:c',ME])assert.equal(has(e.unit(id),'diepKen'),undefined);
 e.act('2:foe','basic','1:a');assert.equal(a.hp,0);assert.equal(e.events.filter(x=>x.type==='kenHoiSinh').length,1);
});
test('the cocoon ward lasts two rounds',()=>{
 const e=make(team());e.act(ME,'ultimate','2:foe');e.beginRound(2);assert.ok(has(e.unit('1:a'),'diepKen'));e.beginRound(3);assert.equal(has(e.unit('1:a'),'diepKen'),undefined);
});
test('passive: overheal becomes max HP, at most 15%, and goes back after two rounds',()=>{
 const e=make(team({me:{atk:3e4},a:{hp:9e4}})),ult=()=>{e.unit(ME).energy=100;assert.ok(e.act(ME,'ultimate','2:foe').ok);},a=e.unit('1:a');ult();
 assert.equal(a.maxHp,114000);assert.equal(a.hp,114000);ult();assert.equal(a.maxHp,115000,'capped');ult();assert.equal(a.maxHp,115000);
 e.beginRound(2);assert.equal(a.maxHp,115000);e.beginRound(3);assert.equal(a.maxHp,1e5);assert.ok(a.hp<=1e5);
});
test('alone, the butterfly attacks so that the fight cannot stall',()=>{
 const e=make([H('tu_diep_tien',1,3),H('foe',2,0)]);assert.deepEqual(e.targets(ME,'basic').map(t=>t.id),['2:foe']);
 e.act(ME,'basic','2:foe');assert.ok(e.unit('2:foe').hp<1e5);assert.equal(e.events.filter(x=>x.type==='damage'&&x.sourceId===ME).length,1);
});

// ---- presentation ----
const hero=JSON.parse(read('assets/characters/tu-diep-tien/hero.json')),vfx=JSON.parse(read('assets/vfx/tu-diep-tien/provenance.json')).clips,acts=hero.battle.actions;
const src=read('src/runtime/authored-hero.js'),html=read('battle.html');
test('the texts shown to players carry the numbers of the engine',()=>{
 const T=vm.runInNewContext('('+/const TU_DIEP=(\{[^;]*\});/.exec(read('src/domain/combat/splus-mechanics.mjs'))[1]+')'),pc=v=>Math.round(v*100)+'%',k=hero.kit;
 for(const v of [...T.basic,T.perch,T.solo])assert.ok(k.basic.desc.includes(pc(v)),pc(v));
 for(const v of [T.ult,T.revive])assert.ok(k.ultimate.desc.includes(pc(v)),pc(v));assert.ok(k.passive.desc.includes(pc(T.overheal)));
 const h=SPLUS_EXTRA_BY_ID.hero_splus_tu_diep_tien;assert.equal(h.actions.basic.description,k.basic.desc);assert.equal(h.actions.ultimate.description,k.ultimate.desc);assert.equal(h.passive.description,k.passive.desc);
});
test('one butterfly, three legs: each leg lands exactly on its heal',()=>{
 const box={Math,Number};vm.createContext(box);vm.runInContext(src.slice(src.indexOf('function authoredFlutterLeg('),src.indexOf('function authoredButterfly(')),box);
 const s=acts.basic,leg=(age,n=3)=>{const r=box.authoredFlutterLeg(s,n,age);return r&&[r.leg,+r.p.toFixed(2)];};
 assert.equal(leg(s.release-1),null);assert.deepEqual(leg(s.release),[0,0]);assert.deepEqual(leg(s.hits[0]),[1,0]);assert.deepEqual(leg(s.hits[1]),[2,0]);assert.equal(leg(s.hits[2]),null);
 assert.equal(leg(s.hits[0],1),null,'alone: one flight, to the foe');
 const a={x:0,y:0},b={x:300,y:40},p=q=>box.authoredFlutterPath(a,b,q,60,8);assert.deepEqual([p(0).x,p(0).y],[0,0]);assert.equal(p(1).x,300);assert.ok(Math.abs(p(1).y-40)<1e-6);assert.ok(p(.5).y<0,'it flies in an arc');
});
test('the cocoon is shut before it blooms, and every clip and cue the actions name is packaged',()=>{
 const u=acts.ultimate,K=u.cocoon,w=vfx[K.wrap];assert.ok(K.wrapAt>u.release&&K.wrapAt+w.frames*w.frameMs<=u.hits[0]);
 for(const id of [acts.basic.flutter.vfx,K.swarm,K.wrap,K.bloom,hero.battle.perch.vfx,...Object.values(hero.battle.events).flatMap(e=>[e.vfx,e.then]).filter(Boolean),...Object.values(hero.battle.healArt).map(a=>a.vfx)])assert.ok(vfx[id],id);
 for(const cue of [...Object.values(acts).flatMap(a=>a.sfx.map(s=>s.cue)),...Object.values(hero.battle.events).map(e=>e.sfx)])assert.ok(hero.sfx[cue],cue);
});
test('no white flash, no shake and no blow on her own team',()=>{
 for(const a of Object.values(acts)){assert.equal(a.cinematic?.impact?.flash||0,0);assert.equal(a.cinematic?.impact?.shake||0,0);assert.equal(a.cinematic?.feel?.victim,undefined);assert.equal(a.impact,undefined);assert.equal(a.area,undefined);}
 assert.equal(acts.basic.feel,false);
 const own=html.slice(html.indexOf('function battleHealHalo('),html.indexOf('function drawBattleHealBack('));assert.ok(own.length>500);
 for(const m of own.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g))assert.ok(Math.min(+m[1],+m[2],+m[3])<=170,m[0]+' is too close to white');assert.doesNotMatch(own,/lighter/);
});
test('her heals use their own rite, on every path a number can take',()=>{
 assert.equal(hero.battle.healRite,'butterfly');
 for(const s of [html,read('src/runtime/splus-battle-bridge.js')]){assert.match(s,/battleHealFrom=a;splusFloater\(t,event\.amount,true\);battleHealFrom=null;/);assert.match(s,/battleHealFrom=hit\.from\|\|null;/);}
 assert.match(html,/if\(f\.g\.style==='butterfly'\)return drawBattleHealWingsBack/);assert.match(html,/drawBonusHp\(context,unit,/);
});
test('the owner\'s four heal clips: one painted rite each for her basic, her ultimate and the rescue',()=>{
 const A=hero.battle.healArt;assert.deepEqual(Object.keys(A),['basic','ultimate','kenHoiSinh']);assert.ok(hero.battle.events.kenHoiSinh);
 for(const a of Object.values(A)){const c=vfx[a.vfx];assert.ok(a.ms<=c.frames*c.frameMs+200,a.vfx+' never freezes on its last frame');assert.ok(a.front>0&&a.front<1);assert.equal(c.blend,'source-over');assert.ok(c.atlasWidth*c.atlasHeight*4<=9*2**20,a.vfx);}
 assert.ok(A.ultimate.front<=.4,'six columns at once: the heroes stay readable');
 // which rite a heal gets
 const body=html.slice(html.indexOf('  function battleHealArtFor('),html.indexOf('  function drawBattleHealArt('));assert.ok(body.length>300);
 const def={clips:vfx,battle:hero.battle},u={},box={performance:{now:()=>1000},authoredDef:()=>def,battleHealFrom:'p4',authoredBursts:[],authoredActions:new Set()};vm.createContext(box);vm.runInContext(body,box);
 assert.equal(box.battleHealArtFor(u),null,'a perched butterfly that pops keeps the light rite');
 box.authoredActions.add({actor:{id:'p4'},kind:'ultimate'});assert.equal(box.battleHealArtFor(u).vfx,A.ultimate.vfx);
 box.authoredBursts.push({def,target:u,type:'kenHoiSinh',start:900});assert.equal(box.battleHealArtFor(u).vfx,A.kenHoiSinh.vfx);assert.equal(box.battleHealArtFor(u).vfx,A.ultimate.vfx,'one cocoon, one rescue rite');
 box.battleHealFrom=null;assert.equal(box.battleHealArtFor(u),null);
});
test('both new heroes speak on their own hero screen only, and the line stops when it closes',()=>{
 const index=read('index.html');
 for(const [id,slug] of [['huyet_anh','huyet-anh'],['tu_diep_tien','tu-diep-tien']]){assert.ok(index.includes(`${id}:{hero:'assets/audio/voice-${slug}-hero.mp3'}`),id);assert.ok(existsSync(new URL('../assets/audio/voice-'+slug+'-hero.mp3',import.meta.url)));}
 assert.match(index,/ST\.screen==='heroDetail'&&_lucAnhVoice\)_lucAnhVoice\.pause\(\)/);
 assert.ok(!JSON.stringify(hero.sfx).includes('voice'));
});
