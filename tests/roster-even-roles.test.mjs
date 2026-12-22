// Owner 21/12/2026: "e phân chia hệ cho đều còn 3 tướng mới a se bổ sung dần, tank thì phải trâu máu hoặc trâu giáp
// tank và SSR hệ đó phải đủ cả 3 kiểu tướng damage, tank, buff hoặc hồi máu" (+ "ok sửa code theo phương án"):
// Hồ Nương, Dạ Diệp, Tịnh Mặc -> Mộc; Nguyệt Diệp, Bé An -> Thủy; new SSR tanks Ông Phở (Hỏa), Thiết Thi Ma Quân (Kim),
// Dạ Diệp (Mộc), Bé An (Thủy); new SSR healer/support Cổ Nương (Hỏa), Nguyệt Diệp (Thủy). Tank and support ultimates
// deal half of a 200% team ultimate and carry a shield, taunt or heal instead. "hồi máu sẽ có hiệu ứng xanh với dấu +".
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {loadCampaignContent} from '../scripts/campaign-progression-audit.mjs';
import {HERO_TIERS,heroTierElement} from '../src/domain/hero/hero-tiers.mjs';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
import {getSplusHero} from '../src/domain/hero/splus-catalog.mjs';

const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const battle=readFileSync(new URL('../battle.html',import.meta.url),'utf8');
const folded=readFileSync(new URL('../src/ui/folded/splus-runtime-v1-head.html',import.meta.url),'utf8');
const live=vm.createContext({});vm.runInContext(folded.match(/<script id="splus42-runtime-v1">([\s\S]*?)<\/script>/)[1],live);
const catalog=loadCampaignContent(index);
const retired=new Set(JSON.parse(index.match(/const RETIRED_HERO_IDS=Object\.freeze\((\[[^\]]*\])\)/)[1]));
const active=catalog.ids.filter(id=>!retired.has(id));
const ROLE={assassin:'damage',duelist:'damage',striker:'damage',ranger:'damage',marksman:'damage',mystic:'damage',guardian:'tank',healer:'support',support:'support'};

test('the 5 elements are even: 14 heroes each (Long Kỳ Lệnh Chủ, #620, went to Thủy)',()=>{
  const count={};for(const id of active){const he=heroTierElement(catalog.data.heroes[id]);count[he]=(count[he]||0)+1;}
  assert.deepEqual(count,{hoa:14,kim:14,moc:14,thuy:14,tho:14});
  const moved={tich_dao:'moc',da_diep:'moc',tinh_mac:'moc',nguyet_diep:'thuy',be_an:'thuy',long_ky_lenh_chu:'thuy'};
  for(const [id,he] of Object.entries(moved))assert.equal(heroTierElement(catalog.data.heroes[id]),he,id);
});

test('every element has SSR damage, tank and buff/heal heroes',()=>{
  const cover={};
  for(const id of active){
    if(HERO_TIERS[id]!=='ssr')continue;
    const he=heroTierElement(catalog.data.heroes[id]),role=ROLE[catalog.data.heroes[id].archetype];
    assert.ok(role,id+' has a known class');(cover[he]||=new Set()).add(role);
  }
  for(const he of ['hoa','kim','moc','thuy','tho'])assert.deepEqual([...cover[he]].sort(),['damage','support','tank'],he);
});

test('new tanks are HP-heavy or armour-heavy, beyond any damage dealer',()=>{
  const heroes=catalog.data.heroes;
  for(const id of ['ong_hang_pho','be_an'])assert.ok(heroes[id].stats.hp>=1800&&heroes[id].archetype==='guardian',id+' trâu máu');
  for(const id of ['thiet_thi_ma_quan','da_diep'])assert.ok(heroes[id].stats.def>=130&&heroes[id].archetype==='guardian',id+' trâu giáp');
  const maxDps=Math.max(...active.filter(id=>ROLE[heroes[id].archetype]==='damage').map(id=>heroes[id].stats.def));
  for(const id of ['thiet_thi_ma_quan','da_diep'])assert.ok(heroes[id].stats.def>maxDps,id);
});

test('the S+ catalog carries the same element and class as the host data',()=>{
  const want={be_an:['water','guardian'],da_diep:['wood','guardian'],tinh_mac:['wood','duelist'],tich_dao:['wood','duelist'],
    nguyet_diep:['water','support'],thiet_thi_ma_quan:['metal','guardian'],co_nuong:['soul','healer'],bach_dien:['soul','assassin']};
  for(const [key,[element,role]] of Object.entries(want)){
    const h=getSplusHero('hero_splus_'+key);assert.equal(h.element,element,key);assert.equal(h.role,role,key);
    const g=live.SPLUS42.catalog.find(c=>c.key===key);assert.equal(g.element,element,'game copy '+key);assert.equal(g.role,role,'game copy '+key);
  }
});

const U=(key,team,slot,extra={})=>({id:`${team}:${key}${slot}`,sourceId:`hero_splus_${key}`,team,slot,hp:600000,maxHp:1000000,atk:1000,def:200,speed:100-slot,energy:100,crit:0,accuracy:100,evasion:0,statuses:[],...extra});
function run(make,key,action,{foes=4,mates=['dummy','dummy']}={}){
  const units=[U(key,1,0),...mates.map((m,i)=>U(m,1,i+1)),...Array.from({length:foes},(_,i)=>U('dummy',2,i))];
  const e=make({units,rng:()=>.5});e.start();e.act(`1:${key}0`,action,'2:dummy0');
  const src=`1:${key}0`,ev=e.events;
  return {e,units,src,ev,
    dealt:ev.filter(x=>x.type==='damage'&&x.sourceId===src&&!x.secondary).reduce((s,x)=>s+(x.amount||0),0),
    hitTargets:new Set(ev.filter(x=>x.type==='damage'&&x.sourceId===src&&x.amount>0).map(x=>x.targetId)),
    healed:new Set(ev.filter(x=>x.type==='heal'&&x.sourceId===src&&x.amount>0).map(x=>x.targetId)),
    shielded:new Set(ev.filter(x=>x.type==='shield'&&x.sourceId===src).map(x=>x.targetId)),
    taunted:new Set(e.units.filter(u=>(u.statuses||[]).some(s=>s.type==='taunted'&&s.sourceId===src)).map(u=>u.id))};
}
const engines={engine:o=>createSplusCombat(o),game:o=>live.SPLUS42.create(o)};

for(const [name,make] of Object.entries(engines)){
  test(`${name}: Thiết Thi Ma Quân ultimate hits every enemy, taunts them and armours himself`,()=>{
    const r=run(make,'thiet_thi_ma_quan','ultimate');
    assert.equal(r.hitTargets.size,4);assert.equal(r.taunted.size,4);assert.ok(r.shielded.has(r.src));
    assert.ok(r.e.unit(r.src).statuses.some(s=>s.type==='armorUp'));
  });
  test(`${name}: Thiết Thi Ma Quân's shield is 35% max HP and holds through one round of six taunted basics`,()=>{
    // owner 22/12/2026: "e làm cho khiên bền hơn" -- at 15% it broke on the third enemy basic
    const T=(key,team,slot,x)=>({id:`${team}:${key}${slot}`,sourceId:`hero_splus_${key}`,team,slot,hp:1500,maxHp:1500,atk:110,def:135,speed:100-slot,energy:100,crit:0,accuracy:100,evasion:0,statuses:[],...x});
    const units=[T('thiet_thi_ma_quan',1,0,{}),...Array.from({length:6},(_,i)=>T('dummy',2,i,{hp:1e6,maxHp:1e6,atk:170,def:60,energy:0}))];
    const e=make({units,rng:()=>.5});e.start();e.act('1:thiet_thi_ma_quan0','ultimate','2:dummy0');
    const me=e.unit('1:thiet_thi_ma_quan0');assert.equal(me.shield,525);
    for(let i=0;i<6;i++)e.act(`2:dummy${i}`,'basic','1:thiet_thi_ma_quan0');
    assert.ok(me.shield>0,'shield still up after six basics: '+me.shield);
  });
  test(`${name}: Dạ Diệp ultimate taunts, shields her, and hitting her plants Ma Nhãn`,()=>{
    const r=run(make,'da_diep','ultimate');
    assert.equal(r.hitTargets.size,4);assert.equal(r.taunted.size,4);assert.ok(r.shielded.has(r.src));
    const units=[U('da_diep',1,0),U('dummy',2,0)];const e=make({units,rng:()=>.5});e.start();
    e.act('2:dummy0','basic','1:da_diep0');
    assert.ok(e.unit('2:dummy0').statuses.some(s=>s.type==='maNhan'),'attacker marked');
  });
  test(`${name}: Bé An ultimate taunts every enemy and shields her and the front row`,()=>{
    const r=run(make,'be_an','ultimate');
    assert.equal(r.taunted.size,4);
    for(const id of ['1:be_an0','1:dummy1','1:dummy2'])assert.ok(r.shielded.has(id),id);
  });
  test(`${name}: Nguyệt Diệp ultimate heals the whole team`,()=>{
    const r=run(make,'nguyet_diep','ultimate');
    for(const id of ['1:nguyet_diep0','1:dummy1','1:dummy2'])assert.ok(r.healed.has(id),id);
  });
  test(`${name}: Cổ Nương ultimate heals the whole team, herself included`,()=>{
    const r=run(make,'co_nuong','ultimate');
    for(const id of ['1:co_nuong0','1:dummy1','1:dummy2'])assert.ok(r.healed.has(id),id);
  });
}

test('tank and support ultimates deal half of a 200% team ultimate, in engine and game alike',()=>{
  // Reference: Hậu Thổ Địa Mẫu's 200% team ultimate on the same fixture.
  const ref=run(engines.engine,'hau_tho_dia_mau','ultimate').dealt;
  const want={thiet_thi_ma_quan:.5,da_diep:.4125,nguyet_diep:.4625};
  for(const [key,share] of Object.entries(want)){
    const a=run(engines.engine,key,'ultimate').dealt,b=run(engines.game,key,'ultimate').dealt;
    assert.ok(Math.abs(a/ref-share)<.06,`${key}: ${(a/ref).toFixed(3)} of a 200% team ult, want ${share}`);
    assert.ok(Math.abs(a-b)<1e-6,`${key}: engine ${a} vs game ${b}`);
  }
});

test('battle: every "+N" heal paints a green glow with rising + signs and the HP bar grows green into the healed part',()=>{
  assert.match(battle,/function addFloater\(unit, text, color, large = false\) \{\n    addBattleHitFloater\(unit,text,color,large\);\n    if\(\/\^\\\+\\s\*\\d\/\.test\(String\(text\?\?''\)\)\)battleHealGlow\(unit\);/);
  assert.match(battle,/drawEffects\(ctx, time\);\n    drawBattleHealGlows\(ctx,time\);/);
  // the bar remembers where it stood, paints the healed part green and grows into it over healGrowMs
  assert.match(battle,/healGrowMs: 650, healHoldMs: 600, gainColor: "#3cf07a"/);
  assert.match(battle,/fx\.healFrom = chained \? Math\.min\(fx\.healFrom, shown\) : Math\.min\(shown, fx\.lastHp\);/);
  assert.match(battle,/duration:motionDuration\(unit\.hp>unit\.displayHp\?HP_BAR_FEEL\.healGrowMs:COMBAT_PRESENTATION_STANDARD\.hpTweenMs\)/);
  assert.match(battle,/healing\?'#3cf07a'/);
});

test('battle: the healing rite (owner reference clips 21/12/2026) is a rune circle, a column, two spiral ribbons, leaves and + signs, layered around the healed hero',()=>{
  // painted inside the back-to-front roster loop: back layer before the hero, front layer right after, so heroes in front cover it
  for(const fn of ['drawBattleHealBack','drawBattleHealFront','drawBattleHealRibbons','drawBattleHealLeaf','drawBattleHealCross'])assert.ok(battle.includes('function '+fn+'('),fn);
  assert.match(battle,/drawBattleHealRibbons\(context,f,-1\)/);
  assert.match(battle,/drawBattleHealRibbons\(context,f,1\)/);
  const start=battle.indexOf('const BATTLE_HEAL_GREEN='),end=battle.indexOf('const BATTLE_TANK_ARMOR=');
  const block=battle.slice(start,end);
  // never white, no additive light (owner 17/12/2026: "ko được dùng chớp trắng nữa")
  assert.doesNotMatch(block,/#fff\b|#ffffff|255,\s*255,\s*255|"white"|"lighter"|"screen"/i);
});

test('battle: tank shields are shield objects painted right after their own hero in the back-to-front roster loop',()=>{
  // owner 21/12/2026: "khiên thì học khiên Đình Lôi ... người sau đè người trước lung tung" -> no dome pass after the roster
  assert.match(battle,/\.forEach\(\(unit\) => \{ drawBattleHealBack\(ctx, unit, time\); drawUnit\(ctx, unit, time\); drawBattleTankShield\(ctx, unit, time\); drawBattleHealFront\(ctx, unit, time\); \}\);/);
  assert.doesNotMatch(battle,/drawBattleTankArmor/);
  const start=battle.indexOf('const BATTLE_HEAL_GREEN='),end=battle.indexOf('window.__HV_TANK_SHIELDS.push');
  assert.ok(start>0&&end>start);
  const block=battle.slice(start,end);
  // never white (owner 17/12/2026: "ko được dùng chớp trắng nữa"), and no additive light that turns pale on the stone floor
  assert.doesNotMatch(block,/#fff\b|#ffffff|255,\s*255,\s*255|"white"|"lighter"/i);
  for(const id of ['hero_splus_thiet_thi_ma_quan','hero_splus_da_diep','hero_splus_be_an','ong_hang_pho'])assert.ok(block.includes(id),id);
  // Bé An shielding herself keeps her authored water shield
  assert.match(block,/src==="hero_splus_be_an"&&typeof beAnPassiveShield==="function"&&beAnPassiveShield\(u\)\)return;/);
});

test('battle: a tank shield faces the enemy, turned side-on and mirrored per team, not flat to the screen',()=>{
  // owner 22/12/2026: "nếu là khiên thì mặt trước phải quay về phía địch chứ ko phải quay ra màn hình"
  const start=battle.indexOf('function drawTankShieldArt('),end=battle.indexOf('const battleTankShieldSince');
  const art=battle.slice(start,end);
  assert.match(battle,/const TANK_SHIELD_TURN=\.42,TANK_SHIELD_TILT=\.10,TANK_SHIELD_DEPTH=\.16;/);
  assert.match(art,/function drawTankShieldArt\(context,look,cx,cy,size,t,appear,facing=1\)/);
  assert.match(art,/context\.transform\(TANK_SHIELD_TURN\*f,TANK_SHIELD_TILT\*f,0,1,0,0\)/);
  // the rim's thickness sits on the hero's side, behind the face
  assert.ok(art.indexOf('context.translate(-h*TANK_SHIELD_DEPTH,0)')<art.indexOf('// body'));
  assert.match(battle,/drawTankShieldArt\(context,BATTLE_TANK_ARMOR\[src\],cx\+facing\*h\*\.32,foot-h\*\.44,h\*\.56,time\/1000,appear,facing\);/);
  assert.match(battle,/facing=u\.team===TEAM_ENEMY\?-1:1;/);
  // the turned shield is drawn with the real canvas transform: face squeezed to 42% and mirrored for the enemy team
  const calls=[];const ctx=new Proxy({},{get:(o,k)=>k==='transform'?(...a)=>calls.push(a):(k in o?o[k]:(typeof k==='string'&&/^(create)/.test(k)?()=>({addColorStop(){}}):()=>{})),set:(o,k,v)=>{o[k]=v;return true;}});
  const run=new Function('ctx','facing',battle.slice(battle.indexOf('function tankShieldPath('),end).replace(/^/,'')+';const look={shape:"kite",aspect:.78,kind:"iron",base:"1,2,3",light:"1,2,3",dark:"1,2,3",rim:"1,2,3",glow:"1,2,3",motifs:2,spin:.5,phase:0};drawTankShieldArt(ctx,look,0,0,100,1,1,facing);');
  ctx.globalAlpha=1;run(ctx,1);run(ctx,-1);
  assert.deepEqual(calls,[[.42,.1,0,1,0,0],[-.42,-.1,0,1,0,0]]);
});

test('Ông Phở (legacy battle) ultimate raises the front-row guard and taunts',()=>{
  assert.match(battle,/settleLegacyShield\(actor,friend,Math\.max\(1,Math\.round\(actor\.maxHp\*\.18\)\)[^\n]*sourceHeroId:"ong_hang_pho"/);
  assert.match(battle,/addStatus\(actor,\{type:"taunt",turns:2,sourceId:actor\.id,sourceHeroId:"ong_hang_pho"\}\)/);
});
