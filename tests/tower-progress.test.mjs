import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TOWER_CATCHUP_MAX_DAYS,
  TOWER_CATCHUP_PER_DAY,
  TOWER_CLIMB_STAMINA,
  TOWER_DAY_MS,
  TOWER_GOLD_BASE,
  TOWER_GOLD_PER_FLOOR,
  TOWER_GEMS_AMOUNT,
  TOWER_POWER_BASE,
  TOWER_POWER_PER_FLOOR,
  TOWER_SHARDS_AMOUNT,
  TOWER_TRIALS,
  emptyTower,
  normalizeTower,
  prepareTowerAttempt,
  prepareTowerClaimMilestone,
  prepareTowerClear,
  prepareTowerClimb,
  prepareTowerSelectTrial,
  towerEncounterUnits,
  towerFloorGold,
  towerPowerGate,
  towerRequiredPower,
  towerTrialOffer,
  towerTrialMet
} from '../src/domain/tower/tower-progress.mjs';

function player(extra = {}) {
  return {
    gold: 200,
    gems: 10,
    stamina: 20,
    shards: {},
    clearedChapters: [0],
    tower: emptyTower(),
    ...extra
  };
}

test('L22-T1: empty tower starts at floor 1 and encounters stay four units', () => {
  const tower = normalizeTower(null);
  assert.equal(tower.floor, 1);
  assert.equal(tower.best, 0);
  assert.equal(tower.sigils, 0);
  const first = towerEncounterUnits(1);
  assert.equal(first.length, 4);
  assert.equal(first.every(unit => unit.name.startsWith('Bóng Tầng')), true);
  const bossFloor = towerEncounterUnits(5);
  assert.equal(bossFloor.length, 4);
  assert.equal(bossFloor.some(unit => unit.name === 'Chúa Tầng 5'), true);
});

test('L22-T2: clear is immutable, keeps campaign, and rejects a stale floor', () => {
  const state = player();
  const chapters = state.clearedChapters;
  const win = { win: true, playerAlive: 6, playerTotal: 6, round: 6 };
  const first = prepareTowerClear(state, { floor: 1, report: win, rng: () => 0, ssrPool: ['ong_pho'] });
  assert.equal(first.ok, true);
  assert.equal(first.goldGain, towerFloorGold(1));
  assert.equal(first.gold, 200 + TOWER_GOLD_BASE + TOWER_GOLD_PER_FLOOR);
  assert.equal(first.tower.floor, 2);
  assert.equal(first.tower.best, 1);
  assert.equal(state.tower.floor, 1);
  assert.equal(state.gold, 200);
  assert.deepEqual(first.clearedChapters, [0]);
  assert.equal(first.clearedChapters === chapters, false);
  assert.deepEqual(state.clearedChapters, [0]);
  const fifth = prepareTowerClear(player({ tower: { ...emptyTower(), floor: 5 } }), {
    floor: 5,
    report: win
  });
  assert.equal(fifth.gemsGain, TOWER_GEMS_AMOUNT);
  const tenth = prepareTowerClear(player({ tower: { ...emptyTower(), floor: 10 } }), {
    floor: 10,
    report: win,
    rng: () => 0.99,
    ssrPool: ['a', 'b']
  });
  assert.equal(tenth.shardHero, 'b');
  assert.equal(tenth.shards.b, TOWER_SHARDS_AMOUNT);
  const stale = prepareTowerClear({ ...state, tower: first.tower, gold: first.gold }, {
    floor: 1,
    report: win
  });
  assert.equal(stale.code, 'STALE_FLOOR');
  assert.equal(prepareTowerClimb(player({ stamina: 4 })).code, 'INSUFFICIENT_STAMINA');
  const climb = prepareTowerClimb(state);
  assert.equal(climb.ok, true);
  assert.equal(climb.stamina, 20 - TOWER_CLIMB_STAMINA);
  assert.equal(state.stamina, 20);
});

test('L22-T3: rotating trials, bonus on success, milestone claim rejects duplicates', () => {
  assert.deepEqual(towerTrialOffer(1), ['intact', 'swift', 'self']);
  assert.deepEqual(towerTrialOffer(2), ['swift', 'self', 'reserve']);
  const armed = player();
  const picked = prepareTowerSelectTrial(armed, 'intact');
  assert.equal(picked.ok, true);
  assert.equal(picked.tower.selectedTrial, 'intact');
  assert.equal(armed.tower.selectedTrial, null);
  const clear = prepareTowerClear({ ...armed, tower: picked.tower }, {
    floor: 1,
    report: { win: true, playerAlive: 5, playerTotal: 6, round: 8 }
  });
  assert.equal(clear.trialOk, true);
  assert.equal(clear.goldGain, towerFloorGold(1) + Math.round(towerFloorGold(1) * TOWER_TRIALS.intact.goldBonus));
  assert.equal(clear.tower.sigils, 1);
  const miss = prepareTowerClear({ ...armed, tower: picked.tower }, {
    floor: 1,
    report: { win: true, playerAlive: 2, playerTotal: 6, round: 8 }
  });
  assert.equal(miss.trialOk, false);
  assert.equal(miss.tower.sigils, 0);
  const rich = player({ tower: { ...emptyTower(), sigils: 3 } });
  const claim = prepareTowerClaimMilestone(rich, 3);
  assert.equal(claim.ok, true);
  assert.equal(claim.gold, 700);
  assert.equal(rich.gold, 200);
  assert.equal(prepareTowerClaimMilestone({ ...rich, tower: claim.tower, gold: claim.gold }, 3).code, 'ALREADY_CLAIMED');
  assert.equal(prepareTowerClaimMilestone(player(), 3).code, 'NOT_ENOUGH_SIGILS');
});

test('Ấn Vẹn Đội explains the existing min(5, squad size) rule and keeps rewards unchanged', () => {
  const intact = TOWER_TRIALS.intact;
  assert.equal(intact.desc, 'Thắng với ít nhất 5 tướng sống; nếu đội dưới 5 tướng, tất cả phải sống.');
  const armed = player({ tower: { ...emptyTower(), selectedTrial: 'intact' } });
  for (let total = 1; total <= 6; total++) {
    const needed = Math.min(5, total);
    for (let alive = 0; alive <= total; alive++) {
      const report = { win: true, playerTotal: total, playerAlive: alive, round: 8 };
      const passed = alive >= needed;
      assert.equal(towerTrialMet(intact, report), passed, `team ${total}, alive ${alive}`);
      assert.equal(towerTrialMet(intact, { ...report, win: false }), false);
      const clear = prepareTowerClear(armed, { floor: 1, report });
      assert.equal(clear.trialOk, passed);
      assert.equal(clear.tower.sigils, passed ? 1 : 0);
      assert.equal(clear.goldGain, towerFloorGold(1) + (passed ? 30 : 0));
      assert.equal(clear.tower.floor, 2);
    }
  }
});

test('Ấn Vẹn Đội copy and predicate stay aligned in the source and folded runtime', () => {
  const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const domain = src('src/domain/tower/tower-progress.mjs').replace(/^export /gm, '');
  const runtime = src('src/ui/tower-runtime.js');
  const foldedTower = src('src/ui/folded/tower-runtime-v1-body.html');
  const foldedBattle = src('src/ui/folded/tower-battle-v1-body.html');
  assert.ok(foldedTower.includes(domain));
  assert.ok(foldedBattle.includes(domain));
  assert.ok(foldedTower.includes(runtime));
  // The index fallback also owns a legacy copy of this rule.
  const legacy = src('index.html');
  const trials = legacy.slice(legacy.indexOf('const TOWER_TRIALS=Object.freeze({'), legacy.indexOf('const TOWER_SIGIL_MILESTONES=Object.freeze('));
  const predicate = legacy.slice(legacy.indexOf('function towerTrialResult('), legacy.indexOf('function towerClaimSigilMilestone('));
  const fallback = new Function(trials + predicate + '\nreturn { trial: TOWER_TRIALS.intact, met: towerTrialResult };')();
  assert.equal(fallback.trial.desc, TOWER_TRIALS.intact.desc);
  for (let total = 1; total <= 6; total++) for (let alive = 0; alive <= total; alive++) {
    const report = { win: true, playerTotal: total, playerAlive: alive };
    assert.equal(fallback.met(fallback.trial, report), towerTrialMet(TOWER_TRIALS.intact, report));
  }
  // Test the same copy the player sees when selecting a trial (no extra UI).
  const copy = runtime.match(/<p class="hv-tower-copy"[^>]*>([^<]+)<\/p>/)?.[1];
  assert.ok(copy);
  const renderCopy = new Function('trials', 'tower', 'return `' + copy + '`;');
  assert.equal(renderCopy(TOWER_TRIALS, { selectedTrial: 'intact' }), TOWER_TRIALS.intact.desc);
  assert.equal(renderCopy(TOWER_TRIALS, { selectedTrial: 'swift' }), TOWER_TRIALS.swift.desc);
  assert.match(renderCopy(TOWER_TRIALS, { selectedTrial: null }), /chỉ để tham khảo.*Thắng trận mới qua tầng/);
  assert.match(runtime, /aria-label="\${trial.name}\. \${trial.desc}"/);
  assert.match(runtime, /data-trial-selected/);
  const concept = src('src/ui/folded/index-concepts-head.html');
  assert.match(concept, /#hvTowerRoot \.hv-tower-copy\{display:none!important\}/);
  assert.match(concept, /#hvTowerRoot \.hv-tower-copy\[data-trial-selected\]\{\s*display:block!important/);
});

test('Tower trial selection replays one accepted receipt but permits intentional reselection after save/reload', () => {
  const src = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const receipt = new Function(src('src/domain/transaction/receipt-contract.mjs').replace(/^export /gm, '') + '\nreturn executeLocalTransaction;')();
  const save = new Function(src('src/domain/save/save-contract.mjs').replace(/^export /gm, '') + '\nreturn prepareSaveState;')();
  const index = src('index.html');
  const host = index.slice(index.indexOf('function hvRunCommittedTransaction('), index.indexOf('function hvApplyClanXp('));
  for (const path of ['src/ui/tower-runtime.js', 'src/ui/folded/tower-runtime-v1-body.html']) {
    const runtime = src(path);
    const commit = runtime.slice(runtime.indexOf('  function commitTower('), runtime.indexOf('  function ssrPool()'));
    const start = runtime.indexOf('  const baseSelect');
    const end = runtime.indexOf('  // A milestone receipt', start);
    assert.ok(start >= 0 && end > start, 'Tower selection owner boundary');
    const selection = runtime.slice(start, end);
    const harness = new Function('prepareTowerSelectTrial','executeLocalTransaction','prepareSaveState','initial',
      'let P=initial, towerSelectTrial; const toast=()=>{},renderTower=()=>{}; function persist(){ P=prepareSaveState(P,{previousRevision:P.revision,now:1});return true; }\n'
      + host + commit + selection
      + '\nreturn { select:id=>towerSelectTrial(id), current:()=>P, reload:()=>{P=JSON.parse(JSON.stringify(P));}, replay:commandId=>hvRunCommittedTransaction({commandId,source:"tower.trial",reason:"tower",mutate:()=>{throw Error("duplicate must never mutate");}}) };')
      (prepareTowerSelectTrial, receipt, save, player({ revision: 0 }));
    const IDs = () => Object.keys(harness.current().receipts || {}).filter(id => id.startsWith('tower.trial:'));
    harness.select('intact');
    assert.equal(harness.current().tower.selectedTrial, 'intact');
    const first = IDs()[0];
    harness.select('intact'); // deselect
    assert.equal(harness.current().tower.selectedTrial, null);
    const deselect = IDs()[1];
    harness.reload();
    harness.select('intact'); // a new legitimate command on the same floor
    assert.equal(harness.current().tower.selectedTrial, 'intact');
    harness.select('swift');
    assert.equal(harness.current().tower.selectedTrial, 'swift');
    harness.select('intact');
    assert.equal(harness.current().tower.selectedTrial, 'intact');
    assert.equal(IDs().length, 5);
    assert.equal(harness.current().revision, 5);
    const snapshot = JSON.stringify(harness.current());
    for (const id of [first, deselect]) {
      const replay = harness.replay(id);
      assert.equal(replay.ok, true);
      assert.equal(replay.duplicate, true);
      assert.equal(JSON.stringify(harness.current()), snapshot);
    }
    assert.equal(harness.current().gold, 200);
    assert.equal(harness.current().gems, 10);
    assert.equal(harness.current().stamina, 20);
    assert.equal(harness.current().tower.sigils, 0);
    assert.equal(harness.current().tower.floor, 1);
  }
});

test('L22-P1: required power rises with the floor and floor 1 sits under a 6-hero start', () => {
  assert.equal(towerRequiredPower(1), TOWER_POWER_BASE);
  assert.equal(towerRequiredPower(2), TOWER_POWER_BASE + TOWER_POWER_PER_FLOOR);
  assert.equal(towerRequiredPower(10) > towerRequiredPower(2), true);
  assert.equal(TOWER_POWER_BASE < 4800, true);
});

test('L22-P2: under-power attempt spends stamina, keeps the floor, and records the stuck clock', () => {
  const now = 1_700_000_000_000;
  const state = player({ tower: { ...emptyTower(), floor: 12 } });
  const required = towerRequiredPower(12);
  const weak = Math.floor(required * 0.7);
  const gate = towerPowerGate(state, { teamPower: weak, now });
  assert.equal(gate.pass, false);
  const attempt = prepareTowerAttempt(state, { teamPower: weak, now });
  assert.equal(attempt.ok, true);
  assert.equal(attempt.passed, false);
  assert.equal(attempt.stamina, 20 - TOWER_CLIMB_STAMINA);
  assert.equal(attempt.tower.floor, 12);
  assert.equal(attempt.tower.stuckFloor, 12);
  assert.equal(attempt.tower.stuckSince, now);
  assert.equal(attempt.gold, 200);
  assert.deepEqual(attempt.clearedChapters, [0]);
  assert.equal(state.tower.floor, 12);
  assert.equal(state.stamina, 20);
  assert.equal(prepareTowerAttempt(player({ stamina: 0 }), { teamPower: 99999 }).code, 'INSUFFICIENT_STAMINA');
  const later = now + TOWER_DAY_MS;
  const again = prepareTowerAttempt(
    { ...state, tower: attempt.tower, stamina: 15 },
    { teamPower: weak, now: later }
  );
  assert.equal(again.passed, false);
  assert.equal(again.tower.stuckSince, now);
  assert.equal(again.tower.floor, 12);
});

test('L22-P3: a near-miss can pass after a few catch-up days and the bonus caps', () => {
  const now = 1_700_000_000_000;
  const floor = 8;
  const required = towerRequiredPower(floor);
  const power = Math.floor(required * 0.82);
  const stuck = { ...emptyTower(), floor, stuckFloor: floor, stuckSince: now };
  const day0 = prepareTowerAttempt(player({ tower: stuck }), { teamPower: power, now });
  assert.equal(day0.passed, false);
  const later = now + 3 * TOWER_DAY_MS;
  const day3 = prepareTowerAttempt(player({ tower: stuck }), { teamPower: power, now: later });
  assert.equal(day3.passed, true);
  assert.equal(day3.tower.floor, floor + 1);
  assert.equal(day3.tower.stuckSince, 0);
  assert.equal(day3.gate.days, 3);
  assert.equal(day3.gate.effective, Math.round(power * (1 + TOWER_CATCHUP_PER_DAY * 3)));
  const capped = towerPowerGate(player({ tower: stuck }), {
    teamPower: power,
    now: now + 20 * TOWER_DAY_MS
  });
  assert.equal(capped.days, TOWER_CATCHUP_MAX_DAYS);
});

const ui = readFileSync(new URL('../src/ui/tower-runtime.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/ui/tower-screen.css', import.meta.url), 'utf8');
const inject = readFileSync(new URL('../scripts/tower-runtime-v1.mjs', import.meta.url), 'utf8');

test('L22-T4: hub landmark and lacquer climb screen are wired', () => {
  assert.match(ui, /data-tower-climb/);
  assert.match(ui, /data-art-go="tower"/);
  assert.match(ui, /prepareTowerAttempt/);
  assert.match(ui, /prepareTowerClimb/);
  assert.match(ui, /Leo tầng/);
  assert.match(css, /#hvTowerRoot/);
  assert.match(css, /\.hv-tower-climb/);
  assert.match(inject, /tower-progress\.mjs/);
  new Function(ui);
});

test('L22-P4: climb screen shows the power gate and auto-resolves attempts', () => {
  assert.match(ui, /prepareTowerAttempt/);
  assert.match(ui, /towerPowerGate/);
  assert.match(ui, /data-tower-power/);
  assert.match(ui, /Lực chiến/);
  assert.match(css, /\.hv-tower-power/);
  assert.match(css, /\.hv-tower-power-bar/);
  new Function(ui);
});
