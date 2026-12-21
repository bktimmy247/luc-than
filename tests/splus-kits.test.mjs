import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPLUS_HEROES, validateSplusCatalog } from '../src/domain/hero/splus-catalog.mjs';
import { createSplusCombat } from '../src/domain/combat/splus-mechanics.mjs';

function fixture(key, rng=()=>0.99) {
  const units=[];
  for(const team of [1,2])for(let slot=0;slot<6;slot++)units.push({id:`${team}:${slot}`,sourceId:team===1&&slot===0?`hero_splus_${key}`:'dummy',team,slot,maxHp:100000,hp:50000,atk:1000+slot*100,def:100,speed:100,energy:team===1&&slot===0?100:40,crit:0,critDamage:1.5,accuracy:100,statuses:[]});
  const e=createSplusCombat({units,rng});e.start();return e;
}
const status=(e,type,team)=>e.units.filter(u=>u.team===team).flatMap(u=>u.statuses.filter(s=>s.type===type).map(s=>({u,s})));
const damage=e=>e.events.filter(x=>x.type==='damage'&&!x.secondary);

test('Linh Đồng, Cổ Nương and Khaos remain after the 39 unused S+ heroes were removed (owner 21/12/2026)',()=>{
  assert.deepEqual(validateSplusCatalog().errors,[]);
  assert.deepEqual(SPLUS_HEROES.map(h=>h.key),['linh_dong','co_nuong','khaos']);
  assert.equal(new Set(SPLUS_HEROES.map(h=>h.iconId)).size,3);
  for(const h of SPLUS_HEROES){
    if(h.key==='linh_dong'){
      assert.equal(h.art.status,'authored-rgba-v1');
      assert.equal(h.art.portrait,'assets/characters/linh-dong/avatar.webp');
      continue;
    }
    if(h.key==='co_nuong'){
      assert.equal(h.art.status,'authored-rgba-v1');
      assert.equal(h.art.portrait,'assets/characters/co-nuong/avatar.webp');
      continue;
    }
    assert.equal(h.art.status,'awaiting-authored-assets');
    assert.equal(h.art.portrait,null);
  }
});

// Each row asserts an observable authored effect, not merely successful dispatch.
// Cổ Nương authored harp skill resolves 12 strokes across the 3 visible front-line foes.
const skills={linh_dong:['confusion',1,2],co_nuong:['damage',36],khaos:['inkMark',1,2],};
// Khaos: 6 foes x 4 falling-word hits (owner 18/12/2026, "damage nảy tương ứng"), was 6 x 2.
const ultimates={linh_dong:['silence',6,2],co_nuong:['heal',6,1],khaos:['damage',24],};
for(const h of SPLUS_HEROES)for(const action of ['skill','ultimate'])test(`${h.name}: ${action} resolves authored target/effect`,()=>{
  const key=h.id.replace('hero_splus_',''),e=fixture(key);
  const [type,count,team]=(action==='skill'?skills:ultimates)[key];
  // Basic + Ultimate kits (hero.json authored heroes) expose the Basic through the skill row.
  const performed=key==='khaos'&&action==='skill'?(assert.equal(e.canUse('1:0','skill'),false),'basic'):action;
  e.events.length=0;assert.equal(e.act('1:0',performed).ok,true);
  const actual=type==='damage'?damage(e):['shield','heal','airborne','displacement','statusRemove','healthEqualize','assist','swap','forcedBasic'].includes(type)?e.events.filter(x=>x.type===type&&(team==null||e.unit(x.targetId)?.team===team)):status(e,type,team);
  if(key==='co_nuong'&&action==='skill')console.log('CO_NUONG_SKILL_EVENTS',JSON.stringify(actual.map(x=>({targetId:x.targetId,amount:x.amount,sourceId:x.sourceId,secondary:x.secondary,action:x.action}))));
  assert.equal(actual.length,count,`${type}: expected ${count}`);
  for(const u of e.units){assert.ok(Number.isFinite(u.hp)&&u.hp>=0&&u.hp<=u.maxHp);assert.ok(u.energy>=0&&u.energy<=100);}
  assert.equal(new Set(e.units.map(u=>`${u.team}:${u.slot}`)).size,12);
});

for(const [key,effect,power] of [['linh_dong','healDown',0.2]])test(`${key} passive records authored mark value and provenance`,()=>{
  const e=fixture(key);e.damage('1:0','2:0',{raw:100,action:'basic'});const s=e.unit('2:0').statuses.find(s=>s.type===effect);assert.equal(s.power,power);assert.equal(s.sourceHeroId,`hero_splus_${key}`);assert.equal(s.iconId,`splus.${key}.passive`);
});
test('Cổ Nương halves reflection and parasite drains capped damage once per round',()=>{
  const e=fixture('co_nuong');
  e.damage('2:0','1:0',{raw:1000,reflection:true});
  assert.equal(e.unit('1:0').hp,49500,'passive halves incoming reflection; it does not heal from reflection');
  assert.equal(e.events.filter(x=>x.type==='reflectionMitigated').at(-1).amount,500);
  e.damage('1:0','2:5',{raw:100});
  const parasite=e.unit('2:5').statuses.find(s=>s.type==='parasite'&&s.sourceId==='1:0');
  assert.equal(parasite.rawPerTick,500,'2% max HP is capped at 50% caster ATK');
  e.finishRound();
  assert.equal(e.unit('2:5').hp,49400);assert.equal(e.unit('1:0').hp,49750,'heals half of actual parasite damage');
  e.beginRound(2);e.beginRound(3);
  assert.equal(e.unit('2:5').hp,48900);assert.equal(e.unit('1:0').hp,50000);
});
test('Khaos Mặc Tích: 3 basics stun once, consume the marks and never keep a clone pool',()=>{
  const e=fixture('khaos');e.damage('2:0','1:0',{raw:1000});assert.equal(e.unit('1:0').hp,49000);assert.equal(e.unit('1:0').splus.memory.cloneHp,undefined);
  const ink=()=>e.unit('2:0').statuses.find(s=>s.type==='inkMark')?.stacks||0;
  e.act('1:0','basic','2:0');assert.equal(ink(),1);assert.ok(e.modifiers('2:0').speed<=-0.15+1e-9);assert.ok(e.modifiers('2:0').defense<=-0.10+1e-9);
  e.act('1:0','basic','2:0');assert.equal(ink(),2);
  e.act('1:0','basic','2:0');assert.equal(ink(),0);
  assert.equal(e.events.filter(x=>x.type==='inkBind').length,1);
  assert.ok(e.unit('2:0').statuses.some(s=>s.type==='stun'));
  assert.equal(e.unit('2:0').statuses.filter(s=>['speedDown','armorDown'].includes(s.type)&&s.sourceId==='1:0').length,0);
});
test('Khaos ultimate: deferred hits resolve once each; final wave detonates marks and lowers magic defence',()=>{
  const e=fixture('khaos');e.unit('1:0').energy=100;
  e.act('1:0','basic','2:0');assert.equal(e.unit('2:0').statuses.find(s=>s.type==='inkMark')?.stacks,1);
  e.unit('1:0').energy=100;
  const cast=e.act('1:0','ultimate',null,{deferAuthored:true});assert.equal(cast.ok,true);assert.equal(cast.targetIds.length,6);
  const hp=e.unit('2:3').hp;
  assert.equal(e.resolveAuthoredImpact('1:0',cast.castId,'2:3',0).ok,true);
  assert.equal(e.resolveAuthoredImpact('1:0',cast.castId,'2:3',0).ok,false);
  assert.ok(e.unit('2:3').hp<hp);
  // Owner 18/12/2026 ("damage nảy tương ứng", then "vết mực ... vẩy lên đội hình địch ... gây damage"): four ink volleys, four hits.
  for(const id of cast.targetIds)for(const hit of [0,1,2,3])e.resolveAuthoredImpact('1:0',cast.castId,id,hit);
  assert.equal(e.resolveAuthoredImpact('1:0',cast.castId,'2:0',4).ok,false);
  assert.ok(e.events.some(x=>x.type==='inkDetonate'&&x.targetId==='2:0'));
  for(const id of cast.targetIds)assert.ok(e.unit(id).statuses.some(s=>s.type==='magicArmorDown'));
  assert.equal(e.finishAuthoredCast('1:0',cast.castId),true);assert.equal(e.finishAuthoredCast('1:0',cast.castId),false);
});
test('Khaos ultimate: four word hits per foe add up to the old two beats, ink and detonation once',()=>{
  const e=fixture('khaos');e.unit('1:0').energy=100;e.act('1:0','ultimate');
  const ev=e.events.filter(x=>x.type==='damage'&&x.sourceId==='1:0'&&x.targetId==='2:3'&&x.action==='ultimate'&&!x.secondary);
  assert.equal(ev.length,4);
  const o=fixture('khaos');o.damage('1:0','2:3',{multiplier:1.5,action:'ultimate',type:'elemental'});
  const one=o.events.filter(x=>x.type==='damage'&&x.targetId==='2:3').reduce((s,x)=>s+x.amount,0);
  const first=ev[0].amount+ev[1].amount;assert.ok(one>0&&Math.abs(first-one)<=4,`first beat ${first} vs ${one}`);
  assert.equal(e.events.filter(x=>x.type==='inkDetonate'&&x.targetId==='2:3').length,1);
  assert.equal(e.unit('2:3').statuses.filter(s=>s.type==='magicArmorDown').length,1);
  const folded=readFileSync(new URL('../src/ui/folded/splus-runtime-v1-head.html',import.meta.url),'utf8');
  assert.ok(folded.includes('khaos:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}}'));
});

