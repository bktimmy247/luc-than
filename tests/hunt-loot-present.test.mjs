import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { prepareAccountGearChange, accountGearBonus } from '../src/domain/equipment/account-board.mjs';
const read = p => readFileSync(new URL('../'+p, import.meta.url), 'utf8');
test('host opens committed loot only after successful settlement and hall return', () => {
  const src=read('index.html');
  const finish=src.slice(src.indexOf('  function finishIntegratedBattle(payload)'),src.indexOf('  function abortIntegratedBattle('));
  assert.match(finish,/const huntLootAttempt = isHuntResult \? activeBattle\.huntAttemptId : null/);
  assert.ok(finish.indexOf('callback(Boolean(payload.win)')<finish.indexOf('presentCommittedLoot?.(huntLootAttempt)'));
  assert.ok(finish.indexOf('const settlement = applyLegacyMetaWinHooks')<finish.indexOf('presentCommittedLoot?.(huntLootAttempt)'));
});
test('presentation and gear facade are compiled into shipped fragments', () => {
  const runtime=read('src/ui/hunt-runtime.js'), gear=read('src/ui/account-gear-runtime.js');
  assert.match(runtime,/function presentCommittedLoot\(attemptId\)/);
  assert.match(runtime,/hvReceiptForCommand\('hunt.settle:v2:' \+ attemptId\)/);
  assert.match(runtime,/receipt\?\.result\?\.gearUid/);
  assert.match(runtime,/api\.preview\(/);
  assert.match(runtime,/api\.change\(/);
  assert.match(gear,/function previewGearChange\(slotId, uid\)/);
  assert.match(gear,/finally \{ P = original; \}/);
  assert.ok(read('src/ui/folded/hunt-runtime-v1-body.html').includes(runtime));
  assert.ok(read('src/ui/folded/account-gear-v1-body.html').includes(gear.slice(gear.indexOf('  // The preview uses'),gear.indexOf('  window.HonVietAccountGear ='))));
  assert.ok(read('src/ui/folded/hunt-runtime-v1-head.html').includes(read('src/ui/hunt-screen.css')));
});

test('gear preview calculates on separate state; failure and hero-worn items do not mutate', () => {
  for (const file of ['src/ui/account-gear-runtime.js','src/ui/folded/account-gear-v1-body.html']) {
    const src=read(file);
    const body=src.slice(src.indexOf('  function previewGearChange('),src.indexOf('  function openGearEnhance('));
    const p={gold:500,gear:{I:1},equip:{},inventory:[{uid:1,rar:'s',slot:'armor',lvl:8},{uid:2,rar:'ssr',slot:'armor',lvl:0}]};
    const context={P:p,prepareAccountGearChange};
    context.bonus=()=>accountGearBonus(context.P.gear,context.P.inventory,{statMap:{armor:'hp'},itemStat:it=>it.lvl===8?400:250});
    context.teamPower=()=>Math.round(context.bonus().hp/8);
    vm.createContext(context);vm.runInContext(body,context);
    const baseline=JSON.stringify(p);
    const result=context.previewGearChange('I',2);
    assert.equal(result.ok,true);
    assert.equal(result.before.power,50);assert.equal(result.after.power,31);
    assert.equal(context.P,p);assert.equal(JSON.stringify(p),baseline);
    assert.equal(context.previewGearChange('II',2).code,'WRONG_SLOT_KIND');
    context.teamPower=()=>{throw new Error('power failure')};
    assert.throws(()=>context.previewGearChange('I',2),/power failure/);
    assert.equal(context.P,p);assert.equal(JSON.stringify(p),baseline);
    p.equip={be_an:{armor:2}};assert.equal(context.previewGearChange('I',2).code,'EQUIPMENT_ON_HERO');
  }
});

test('approved gold assets are separate blank backgrounds and all controls remain live', () => {
  const css=read('src/ui/hunt-screen.css'),js=read('src/ui/hunt-runtime.js');
  for (const name of ['reveal-f6b0712e.webp','compare-14906c09.webp','equipped-53a19cbb.webp']) assert.ok(css.includes(name));
  assert.match(css,/aspect-ratio:645\/1174/);assert.match(css,/min-height:44px/);
  assert.match(js,/hvh-loot-card-copy/);assert.match(js,/select.setAttribute\('aria-label', 'Chọn ô trang bị toàn đội'\)/);
  assert.match(js,/equip\.setAttribute\('aria-label'/);
});
