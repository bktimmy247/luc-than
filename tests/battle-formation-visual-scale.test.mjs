import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  BATTLE_WORLD,
  BATTLE_CHARACTER_SCALE,
  DESKTOP_FORMATION,
  HERO_VISUAL_SCALE,
  HERO_VISUAL_HORIZONTAL_SCALE,
  HERO_VISUAL_OFFSET_X,
  PORTRAIT_FORMATION,
  applyBattleFormationScale,
  battleCharacterHorizontalScaleForViewport,
  battleCharacterScaleForViewport,
  battleCharacterVisualOffsetXForViewport,
  battleFormationForViewport,
  battleWorldCropForViewport,
  heroVisualScale
} from '../scripts/battle-formation-scale-v1.mjs';

const build=fs.readFileSync(new URL('../scripts/build-static.mjs',import.meta.url),'utf8');

const mobileStages=[
  {screen:'390x844',width:390,height:739},
  {screen:'393x852',width:393,height:747},
  {screen:'430x932',width:430,height:827}
];

function flatten(formation){return [...formation.player,...formation.enemy];}
function approx(actual,expected,tolerance=1e-6,message=''){
  assert.ok(Math.abs(actual-expected)<=tolerance,message||`${actual} ~= ${expected}`);
}

test('portrait formation gives opposing fronts room and stays inside every target crop',()=>{
  const expected={
    player:[
      {x:730,y:340},{x:730,y:520},{x:730,y:700},
      {x:640,y:340},{x:640,y:520},{x:640,y:700}
    ],
    enemy:[
      {x:870,y:340},{x:870,y:520},{x:870,y:700},
      {x:960,y:340},{x:960,y:520},{x:960,y:700}
    ]
  };
  for(const viewport of mobileStages){
    const crop=battleWorldCropForViewport(viewport.width,viewport.height);
    const formation=battleFormationForViewport(viewport.width,viewport.height);
    assert.ok(crop.width<PORTRAIT_FORMATION.compactCropWidth,`${viewport.screen} must select compact formation from world crop`);
    assert.deepEqual(formation,expected,`${viewport.screen} must keep the approved old mobile formation`);
    for(const [index,point] of flatten(formation).entries()){
      assert.ok(point.x>=crop.left&&point.x<=crop.right,`${viewport.screen} slot ${index+1} x must stay in crop`);
      assert.ok(point.y>=crop.top&&point.y<=crop.bottom,`${viewport.screen} slot ${index+1} y must stay in crop`);
    }
  }
});

test('portrait formation keeps 90px team columns, 140px opposing frontline lane and mirrored rows',()=>{
  const formation=battleFormationForViewport(390,739);
  assert.deepEqual(PORTRAIT_FORMATION.rows,[340,520,700]);
  assert.equal(PORTRAIT_FORMATION.frontOffsetX,70);
  assert.equal(PORTRAIT_FORMATION.backOffsetX,160);
  for(const team of ['player','enemy']){
    assert.equal(new Set(formation[team].map(p=>`${p.x}:${p.y}`)).size,6);
    const front=formation[team].slice(0,3),back=formation[team].slice(3);
    assert.deepEqual(front.map(p=>p.y),[340,520,700]);
    assert.deepEqual(back.map(p=>p.y),[340,520,700]);
    for(let row=0;row<3;row++)assert.equal(Math.abs(front[row].x-back[row].x),90);
  }
  for(let row=0;row<3;row++){
    assert.equal(formation.enemy[row].x-formation.player[row].x,140);
    assert.equal(formation.player[row].y,formation.enemy[row].y);
    assert.equal(formation.player[row+3].y,formation.enemy[row+3].y);
    approx(formation.player[row].x+formation.enemy[row].x,BATTLE_WORLD.width);
    approx(formation.player[row+3].x+formation.enemy[row+3].x,BATTLE_WORLD.width);
  }
});

test('desktop formation and global desktop scale are unchanged',()=>{
  const formation=battleFormationForViewport(1280,528);
  assert.equal(formation,DESKTOP_FORMATION);
  assert.deepEqual(DESKTOP_FORMATION,{
    player:[{x:535,y:340},{x:535,y:520},{x:535,y:700},{x:365,y:340},{x:365,y:520},{x:365,y:700}],
    enemy:[{x:1065,y:340},{x:1065,y:520},{x:1065,y:700},{x:1235,y:340},{x:1235,y:520},{x:1235,y:700}]
  });
  assert.equal(BATTLE_CHARACTER_SCALE.desktop,0.74);
  assert.equal(battleCharacterScaleForViewport('unregistered',1280,528),0.74);
});

test('special heroes use body-height calibration while preserving compact layout offsets',()=>{
  assert.equal(heroVisualScale('linh_dong'),310/335);
  assert.equal(heroVisualScale('hero_splus_bach_dien'),310/426);
  assert.equal(heroVisualScale('dinh_loi'),310/301.6);
  assert.equal(BATTLE_CHARACTER_SCALE.portrait,0.34);
  assert.equal(BATTLE_CHARACTER_SCALE.desktop,0.74);
  assert.equal(HERO_VISUAL_OFFSET_X.hero_splus_linh_dong,4.25);
  assert.equal(battleCharacterHorizontalScaleForViewport('hero_splus_linh_dong',1280,800),1);
  assert.equal(battleCharacterVisualOffsetXForViewport('hero_splus_linh_dong','player',390,739),4.25);
  assert.equal(battleCharacterVisualOffsetXForViewport('hero_splus_linh_dong','enemy',390,739),-4.25);
  assert.equal(battleCharacterVisualOffsetXForViewport('hero_splus_linh_dong','player',1280,800),0);
});

test('final runtime patch removes stale formation breakpoints and all stacked scale owners',()=>{
  const fixture=`  const POSITIONS = Object.freeze({
    player: [ { x: 535, y: 340 } ],
    enemy: [ { x: 1065, y: 340 } ],
  });
  const MOBILE_POSITIONS = Object.freeze({
    player: [
      { x: 650, y: 340 }, { x: 650, y: 520 }, { x: 650, y: 700 },
      { x: 470, y: 340 }, { x: 470, y: 520 }, { x: 470, y: 700 },
    ],
    enemy: [
      { x: 950, y: 340 }, { x: 950, y: 520 }, { x: 950, y: 700 },
      { x: 1130, y: 340 }, { x: 1130, y: 520 }, { x: 1130, y: 700 },
    ],
  });
    const battleCompactViewport = innerWidth < 600 || (innerHeight > innerWidth && innerWidth <= 1180);
    const position = (battleCompactViewport ? MOBILE_POSITIONS : POSITIONS)[hero.team][hero.slot];
    const sourceSeed = Array.from(String(unit.sourceId || unit.id || "")).reduce((acc, ch) => ((acc * 33) ^ ch.charCodeAt(0)) >>> 0, 5381);
    const importedIdentity = Boolean(unit.visualSource && unit.visualSource !== "hon-viet");
    const identityScale = (innerWidth < 600 ? 0.57 : 0.74) * (importedIdentity ? (0.94 + (sourceSeed % 13) / 100) : 1);
const identityScale=(innerWidth<600?0.52:0.74);
const identityScale=(innerWidth<600?0.52:0.74);
context.translate(unit.x + hurtJitter + dodgeRecoilX, unit.y + idleBob + runBob);
context.scale(depthScale * identityScale, depthScale * identityScale);`;
  const patched=applyBattleFormationScale(fixture);
  assert.match(patched,/function battleFormationForViewport\(/);
  assert.match(patched,/function battleCharacterScale\(/);
  assert.match(patched,/rows:Object\.freeze\(\[340,520,700\]\)/);
  assert.match(patched,/frontOffsetX:70/);
  assert.match(patched,/backOffsetX:160/);
  assert.doesNotMatch(patched,/frontlineYOffset/);
  assert.ok(patched.includes('const HERO_VISUAL_SCALE=HERO_PRESENTATIONS.scales;'));
  assert.ok(patched.includes('"hero_splus_linh_dong":0.9210526316'));
  assert.match(patched,/battleCharacterVisualOffsetX\(unit\)/);
  assert.match(patched,/battleCharacterHorizontalScale\(unit\)/);
  assert.match(patched,/context\.translate\(unit\.x \+ hurtJitter \+ dodgeRecoilX \+ battleCharacterVisualOffsetX\(unit\), unit\.y \+ idleBob \+ runBob\);/);
  assert.match(patched,/context\.scale\(depthScale \* identityScale \* battleCharacterHorizontalScale\(unit\), depthScale \* identityScale\);/);
  assert.equal((patched.match(/function battleCharacterScale\(unit\)/g)||[]).length,1);
  assert.equal((patched.match(/identityScale\s*=\s*battleCharacterScale\(unit\)/g)||[]).length,3);
  assert.doesNotMatch(patched,/MOBILE_POSITIONS/);
  assert.doesNotMatch(patched,/battleCompactViewport/);
  assert.doesNotMatch(patched,/sourceSeed|importedIdentity/);
  assert.doesNotMatch(patched,/innerWidth\s*<\s*600\s*\?\s*0\.(?:52|57)\s*:\s*0\.74/);
  assert.equal(applyBattleFormationScale(patched),patched,'patch must be idempotent');
});

test('formation owner accepts the unmodified baseline 0.52 generic scale without a pre-patch scale rewrite',()=>{
  const fixture=`  const POSITIONS = Object.freeze({
    player: [ { x: 535, y: 340 } ],
    enemy: [ { x: 1065, y: 340 } ],
  });
  const MOBILE_POSITIONS = Object.freeze({
    player: [
      { x: 720, y: 340 }, { x: 720, y: 520 }, { x: 720, y: 700 },
      { x: 630, y: 340 }, { x: 630, y: 520 }, { x: 630, y: 700 },
    ],
    enemy: [
      { x: 880, y: 340 }, { x: 880, y: 520 }, { x: 880, y: 700 },
      { x: 970, y: 340 }, { x: 970, y: 520 }, { x: 970, y: 700 },
    ],
  });
    const battleCompactViewport = innerWidth < 600 || (innerHeight > innerWidth && innerWidth <= 1180);
    const position = (battleCompactViewport ? MOBILE_POSITIONS : POSITIONS)[hero.team][hero.slot];
    const sourceSeed = Array.from(String(unit.sourceId || unit.id || "")).reduce((acc, ch) => ((acc * 33) ^ ch.charCodeAt(0)) >>> 0, 5381);
    const importedIdentity = Boolean(unit.visualSource && unit.visualSource !== "hon-viet");
    const identityScale = (innerWidth < 600 ? 0.52 : 0.74) * (importedIdentity ? (0.94 + (sourceSeed % 13) / 100) : 1);
const identityScale=(innerWidth<600?0.52:0.74);
const identityScale=(innerWidth<600?0.52:0.74);
context.translate(unit.x + hurtJitter + dodgeRecoilX, unit.y + idleBob + runBob);
context.scale(depthScale * identityScale, depthScale * identityScale);`;
  const patched=applyBattleFormationScale(fixture);
  assert.equal((patched.match(/identityScale\s*=\s*battleCharacterScale\(unit\)/g)||[]).length,3);
  assert.doesNotMatch(patched,/sourceSeed|importedIdentity/);
  assert.doesNotMatch(patched,/innerWidth\s*<\s*600\s*\?\s*0\.(?:52|57)\s*:\s*0\.74/);
});

test('build applies the scoped layout owner after reference presentation but before battle payload sync',()=>{
  // Post formation-scale fold (87): the layout owner is baked into SOURCE battle.html
  // (hv-patch:battle-formation-scale-v1 marker) rather than a chain import. The late reference
  // presentation owner still runs in-chain on dist; the folded source layout supersedes it in
  // the final dist (byte-identical gate). Intent preserved: layout wins over reference, before sync.
  const srcBattle=fs.readFileSync(new URL('../battle.html',import.meta.url),'utf8');
  assert.ok(srcBattle.includes('/* hv-patch:battle-formation-scale-v1 */'),'folded layout marker must be present in source battle.html');
  assert.ok(!build.includes("await import('./battle-formation-scale-v1.mjs');"),'formation-scale owner must be folded (import removed)');
  // S6-core-chain-K1: the reference presentation owner is folded into SOURCE battle.html;
  // its tombstone comment keeps the exact chain position the import used to occupy.
  const refIndex=build.indexOf('S6-core-chain-K1: combat-reference-presentation-v1.mjs folded');
  const syncIndex=build.indexOf('let embeddedIndex = readFileSync');
  assert.ok(refIndex>=0,'late reference presentation owner must still run in-chain (folded tombstone present)');
  assert.ok(syncIndex<0||refIndex<syncIndex,'reference presentation must run before any embedded payload sync');
});

