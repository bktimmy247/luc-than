// Balance pass of 22/12/2026 (owner: "Làm cả phương án"). Rules that made some heroes win far too often or stopped the
// battle, and the owner's standing limits the numbers must keep.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {HERO_TIERS} from '../src/domain/hero/hero-tiers.mjs';
import {loadCampaignContent} from '../scripts/campaign-progression-audit.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const index=read('index.html'),battle=read('battle.html'),mechanics=read('src/domain/combat/splus-mechanics.mjs'),folded=read('src/ui/folded/splus-runtime-v1-head.html');
const U=(key,team,slot,x={})=>({id:`${team}:${key}${slot}`,sourceId:`hero_splus_${key}`,team,slot,hp:1e6,maxHp:1e6,atk:1000,def:200,speed:100,energy:100,crit:0,accuracy:100,statuses:[],...x});
const make=(units,rng=()=>.5)=>{const e=createSplusCombat({units,rng});e.start();return e;};
const foes=n=>Array.from({length:n},(_,i)=>U('dummy',2,i));

test('a taunt pulls the basic onto the tank, but a team ultimate still hits every enemy',()=>{
  const e=make([U('kinh_ho_yeu',1,0),...foes(4)]);
  e.addStatus('2:dummy3','1:kinh_ho_yeu0',{type:'taunted',turns:2});
  assert.deepEqual(e.targets('1:kinh_ho_yeu0','basic').map(u=>u.id),['2:dummy3']);
  assert.equal(e.targets('1:kinh_ho_yeu0','ultimate').length,4);
});

test('a taunt still pulls a single-target ultimate onto the tank',()=>{
  const e=make([U('bach_dien',1,0),...foes(4)]);
  e.addStatus('2:dummy3','1:bach_dien0',{type:'taunted',turns:2});
  assert.deepEqual(e.targets('1:bach_dien0','ultimate').map(u=>u.id),['2:dummy3']);
});

test('every hero kit is defined once, in the source and in the game copy (a second copy silently replaced two kits)',()=>{
  for(const [name,text] of [['source',mechanics],['game',folded]]){
    const from=text.indexOf('const AUTHORED_HIT={'),body=text.slice(from,text.indexOf('\n  };',from)),seen={};
    for(const m of body.matchAll(/^    ([a-z_0-9]+)\(actor,target/gm))seen[m[1]]=(seen[m[1]]||0)+1;
    assert.ok(Object.keys(seen).length>40,name);
    assert.deepEqual(Object.entries(seen).filter(([,n])=>n>1),[],name);
  }
});

test('Lăng Nguyệt: the follow-up shot fires at most once per round',()=>{
  const e=make([U('lang_nguyet',1,0),U('dummy',2,0)]),shots=()=>e.events.filter(x=>x.type==='tatPhongXa').length;
  for(let i=0;i<8;i++)e.act('1:lang_nguyet0','basic','2:dummy0');
  assert.equal(shots(),1);
});

test('a disarmed S+ hero short of rage has no action, and the battle gate skips the turn instead of stopping',()=>{
  const e=make([U('bach_dien',1,0,{energy:10}),U('dummy',2,0)]);
  e.addStatus('2:dummy0','1:bach_dien0',{type:'disarm',turns:1});
  assert.equal(e.chooseAction('1:bach_dien0'),null);
  assert.match(battle,/if\(!state\.locked&&state\.mode==='battle'&&actor\.id===state\.currentId&&!splusCombat\(\)\.canUse\(actor,action\)\)\{const chosen=splusCombat\(\)\.chooseAction\(actor\);[^\n]*if\(!chosen\)return authoredSkipTurn\(actor\);/);
});

test('Ông Phở goes into battle as a tank',()=>{
  const i=index.indexOf('function inferArchetype(def){'),fn=index.slice(i,index.indexOf('\n}',i)+2);
  const infer=vm.runInNewContext(fn+';inferArchetype');
  assert.equal(infer({id:'ong_hang_pho',role:'Hộ vệ / Khống chế'}),'guardian');
  assert.equal(infer({id:'thay_mo',role:'Pháp sư / Khống chế / AOE'}),'mystic');
});

test('owner rule: tanks stay the sturdiest class, and hero.json agrees with the game on every base stat',()=>{
  const heroes=loadCampaignContent(index).data.heroes,ids=Object.keys(HERO_TIERS),tough=id=>heroes[id].stats.hp*(1+heroes[id].stats.def/100);
  const tanks=ids.filter(id=>heroes[id].archetype==='guardian'),softest=Math.min(...tanks.map(tough));
  assert.equal(tanks.length,11);
  for(const id of ids)if(!tanks.includes(id))assert.ok(tough(id)<=softest*1.08,`${id} ${tough(id)} vs softest tank ${softest}`);
  for(const id of ids){
    let pack;try{pack=JSON.parse(read(`assets/characters/${id==='van_phong'?'bach-y-van-phong':id.replaceAll('_','-')}/hero.json`));}catch{continue;}
    if(pack.id!==id||pack.battle?.owner==='legacy')continue;
    assert.deepEqual({...pack.host.stats},JSON.parse(JSON.stringify(heroes[id].stats)),id);
  }
});
