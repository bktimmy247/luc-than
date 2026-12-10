// Đình Lôi guard shield: the aura is painted on the ALLY'S STANDING SLOT, not on the moving body.
// Owner 2026-12-01: "khiên riêng của Đình Lôi đi theo nhân vật khi nhân vật đi đánh là sai — phải
// giống Thổ A: chỉ hiện khi đứng idle tại vị trí, ẩn khi lao đi/đánh/ulti/bị đẩy, về idle hiện lại."
// The decision must be the SHARED predicate authoredShieldShownAtIdleSlot() from
// src/runtime/authored-hero.js (published on window because the authored runtime is injected inside the
// S+ runtime IIFE while this renderer lives in the battle script) — not a second, drifting copy.
// Shield mechanics (absorption, 20%/28% floors, 2 turns) are untouched by this fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const battle=readFileSync(new URL('../battle.html',import.meta.url),'utf8');
const authored=readFileSync(new URL('../src/runtime/authored-hero.js',import.meta.url),'utf8');

// Predicate + its window export (the export is part of the contract this fix relies on).
function predicateSrc(){
  const from=authored.indexOf('function authoredShieldShownAtIdleSlot(');
  const exp=authored.indexOf('window.authoredShieldShownAtIdleSlot=authoredShieldShownAtIdleSlot;',from);
  assert.ok(from>=0&&exp>from,'predicate + window export missing');
  return authored.slice(from,authored.indexOf('\n',exp)+1);
}
function shieldFn(){
  const from=battle.indexOf('function drawDinhLoiPersistentShields(');
  assert.ok(from>=0,'drawDinhLoiPersistentShields missing');
  return battle.slice(from,battle.indexOf('\n  }',from)+4);
}
function shieldOwnerSrc(){
  const visual=readFileSync(new URL('../src/runtime/owner-visual-review.js',import.meta.url),'utf8');
  const from=visual.indexOf('function drawOwnerDinhShield(');
  const to=visual.indexOf('function drawOwnerDinhUltimate(');
  assert.ok(from>=0&&to>from,'owner shield owner missing');
  return visual.slice(from,to);
}

test('Đình Lôi guard shield renderer reuses the shared idle-slot predicate',()=>{
  const body=shieldFn();
  assert.match(body,/window\.authoredShieldShownAtIdleSlot\(unit\)/,'reads the one shared predicate');
  // No second copy of the decision logic inside the legacy renderer.
  assert.doesNotMatch(body,/homeAnchor/,'displacement rule stays in the shared predicate');
  assert.doesNotMatch(body,/unit\.state/,'state rule stays in the shared predicate');
  assert.match(authored,/function authoredShieldShownAtIdleSlot\(u\)\{/);
  assert.match(authored,/window\.authoredShieldShownAtIdleSlot=authoredShieldShownAtIdleSlot/,'published for the battle script');
  // The lazy mobile pass rebuilds this function; it must keep the gate instead of re-introducing the bug.
  const mobile=readFileSync(new URL('../scripts/battle-mobile-pressure-v1.mjs',import.meta.url),'utf8');
  const gate=mobile.match(/const idleShieldGate='([^']*)'/);
  assert.ok(gate,'mobile rebuild declares the idle-slot gate');
  assert.match(gate[1],/window\.authoredShieldShownAtIdleSlot\(unit\)/,'mobile rebuild keeps the idle-slot gate');
  assert.match(mobile,/filter\(unit=>\(unit\.statuses\|\|\[\]\)\.some\(s=>s\.type==="guard"[^\n]*\$\{idleShieldGate\}/,'mobile rebuild applies the gate in the filter');
  // Deep-clean P2: the persistent-page shield draw is pre-applied in source battle.html; the
  // guarded loop now routes through drawOwnerDinhShield (owner-visual-review.js), which still
  // sinks into __hvPersistentPages.draw — the persistent-page owner remains the draw target.
  assert.match(body,/if\(!guarded\.length\)\{__hvPersistentPages\.release\('dinh-shield'\);return;\}/,'the rebuilt filter feeds the persistent-page shield draw');
  assert.match(body,/for\(const unit of guarded\)drawOwnerDinhShield\(context,unit,frame\)/,'guarded units draw through the owner shield owner');
  const visual=readFileSync(new URL('../src/runtime/owner-visual-review.js',import.meta.url),'utf8');
  assert.match(visual,/function drawOwnerDinhShield\(/,'owner shield owner is the one source of truth');
  assert.match(visual,/__hvPersistentPages\.draw\(context,'dinh-shield',frame,body\.centerX,body\.centerY,/,'owner shield still sinks into the persistent-page owner');
});

test('Đình Lôi guard aura shows only while the guarded ally stands idle on its slot',()=>{
  const draws=[];
  const now=Date.now();
  const mk=(id,team,extra={})=>({id,team,hp:100,maxHp:1000,x:100,y:300,state:'idle',homeAnchor:{x:100,y:300},
    statuses:[{type:'guard',turns:2,sourceHeroId:'dinh_loi'}],...extra});
  const ally=mk('ally','player');
  const front=mk('front','player');
  const enemy=mk('foe','enemy');
  const foreign=mk('other','player',{statuses:[{type:'guard',turns:2,sourceHeroId:'tho_a'}]});
  const units=[ally,front,enemy,foreign];
  const scope={window:{},performance:{now:()=>now},TEAM_PLAYER:'player',TEAM_ENEMY:'enemy',DINH_LOI_ID:'dinh_loi',
    living:t=>units.filter(u=>u.team===t&&u.hp>0),
    DINH_LOI_IMAGES:{skill1Shield:{complete:true,naturalWidth:128}},
    dinhLoiFrame:()=>0,
    drawDinhLoiAtlasFrame:(...args)=>draws.push(args),
    battleCharacterBody:u=>({height:186,centerX:u.x,centerY:u.y}),
    battleVfxMirror:()=>1,
    __hvPersistentPages:{draw:(...args)=>draws.push(args),release(){}}};
  vm.createContext(scope);
  vm.runInContext(predicateSrc(),scope);
  vm.runInContext(shieldOwnerSrc(),scope);
  const draw=vm.runInContext(shieldFn()+';drawDinhLoiPersistentShields',scope);
  // Paint a single frame and report which units got an aura sprite.
  const painted=()=>{draws.length=0;draw({},0);return draws.map(a=>a[3]).sort();};

  // Idle on its slot: ally + front ally + the guarded enemy; the other hero's guard is not this aura.
  assert.equal(painted().length,3,'three idle guarded units paint, foreign guard ignored');
  // Every action state hides the aura: it must not ride along with whoever lunges forward.
  for(const st of ['run','attack','skill1','ultimate','knockdown']){
    ally.state=st;assert.equal(painted().length,2,`hidden during ${st}`);
  }
  // A flinch is still on the same slot, so the aura stays.
  ally.state='hurt';assert.equal(painted().length,3,'a flinch keeps the aura');
  ally.state='idle';
  // The lunge tween moves x before unit.state flips to attack.
  ally.x=140;assert.equal(painted().length,2,'hidden while displaced from homeAnchor');
  ally.x=100;assert.equal(painted().length,3);
  // Dead units never paint; guard ownership decides the aura.
  ally.hp=0;assert.equal(painted().length,2,'dead units never paint');
  ally.hp=100;
  foreign.statuses[0].sourceHeroId='dinh_loi';assert.equal(painted().length,4,'guard ownership decides the aura');
  // Mechanics untouched: expiring the guard status removes the visual at the same time.
  for(const u of units)u.statuses=[];
  assert.equal(painted().length,0,'no guard status, no aura');
  // The window-published predicate is the same function the authored renderer uses.
  assert.equal(typeof scope.window.authoredShieldShownAtIdleSlot,'function');
  assert.equal(scope.window.authoredShieldShownAtIdleSlot(ally),true);
});
