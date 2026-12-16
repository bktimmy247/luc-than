// Phase 0 of the server battle-verification plan: can the real battle replay?
//
// Runs the real built battle.html (Chromium + CDP, nothing mocked) with a fixed
// 6v6 of real authored heroes and a fixed combatSeed, several times:
//   A1, A2 : same seed, instant skip      -> must produce the same result
//   B      : other seed, instant skip     -> should differ (proves the seed matters)
//   A-play : same seed, played at x3      -> shows whether presentation timing changes rules
// For every run it records the winner, rounds, actions, final HP of every unit,
// a hash of the combat replay, the rule-RNG call count, how many times
// Math.random was called while the battle ran (and from where), and wall time.
// It never writes a save and never talks to the API.
import { mkdirSync, readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startBrowser } from './qa-battle-readiness-browser.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const STAT_SCALE = 10; // index.html COMBAT_STAT_SCALE

export function allHeroes(root = process.cwd()) { return pickHeroes(root, Infinity, 1); }

// Ke hoach #543 viec 0.1: moi tuong ra tran it nhat mot lan, ca hai phe (xoay vong doi).
export function rotationMatchups(heroes) {
  const groups = [];
  for (let i = 0; i < heroes.length; i += 12) {
    const g = heroes.slice(i, i + 12);
    for (let k = 0; g.length < 12; k++) g.push(heroes[k % heroes.length]);
    groups.push(g);
  }
  const out = [];
  groups.forEach((g, i) => {
    out.push({ id: `G${i + 1}`, roster: g });
    out.push({ id: `G${i + 1}-swap`, roster: [...g.slice(6), ...g.slice(0, 6)] });
  });
  return out;
}

export function pickHeroes(root = process.cwd(), count = 12, min = count) {
  const dir = join(root, 'assets/characters');
  const heroes = [];
  for (const slug of readdirSync(dir).sort()) {
    const file = join(dir, slug, 'hero.json');
    if (!existsSync(file)) continue;
    try {
      const h = JSON.parse(readFileSync(file, 'utf8'));
      const st = h?.host?.stats;
      if (!h.sourceId || !st) continue;
      heroes.push({ sourceId: h.sourceId, name: h.host.name || slug, stats: st, rarity: h.host.rarity || 'sr' });
    } catch { /* skip unreadable hero */ }
    if (heroes.length >= count) break;
  }
  if (heroes.length < min) throw new Error(`Need ${count} authored heroes, found ${heroes.length}`);
  return heroes;
}

export function configFor(seed, sessionId, roster, { boss = false } = {}) {
  return {
    embedded: true,
    referenceSimple: !boss,
    autoStart: true,
    sessionId,
    battleId: 'qa-determinism',
    combatSeed: seed,
    playerTeamName: 'Đội A',
    enemyTeamName: 'Đội B',
    battleTitle: 'Kiểm tra tất định',
    chapterTitle: 'QA',
    location: 'Sân thử',
    timingScale: 1,
    objective: boss ? { type: 'eliminate', maxRounds: 15, targetId: `enemy-${roster[6].sourceId}` } : { type: 'challenge', maxRounds: 15 },
    rewardPreview: [],
    heroes: roster.map((h, i) => {
      const team = i < 6 ? 'player' : 'enemy';
      return {
        id: `${team}-${h.sourceId}`,
        sourceId: h.sourceId,
        team,
        slot: i % 6,
        name: h.name,
        title: 'QA',
        initial: h.name.slice(0, 1),
        hp: Math.max(1, Math.round(h.stats.hp || 800)) * STAT_SCALE,
        atk: Math.max(1, Math.round(h.stats.atk || 100)) * STAT_SCALE,
        def: Math.max(0, Math.round(h.stats.def || 40)) * STAT_SCALE,
        speed: Math.round(h.stats.spd || 100),
        level: 30,
        stars: 3,
        rarity: h.rarity === 'ssr' ? 4 : 3
      };
    })
  };
}

function hostHtml(config) {
  const safe = JSON.stringify(config).replace(/</g, '\\u003c');
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,#battle{margin:0;width:100%;height:100%;border:0;background:#041211}body{overflow:hidden}</style>
<iframe id="battle" title="Determinism battle"></iframe>
<script>
window.__messages=[];
window.addEventListener('message',e=>{if(e.data?.source==='hon-viet-battle')window.__messages.push(e.data)});
const config=${safe};
const frame=document.getElementById('battle');
frame.dataset.config=JSON.stringify(config);
frame.src='battle.html?embedded=1&session='+encodeURIComponent(config.sessionId);
<\/script>`;
}

// Installed in every frame before its scripts run: counts Math.random calls
// while a battle is in progress, grouped by the first non-wrapper stack line.
const RANDOM_PROBE = `(()=>{const orig=Math.random;const sites=new Map();let total=0;
Math.random=function(){try{const s=window.__HON_VIET__?.getState?.();if(s&&s.mode==='battle'){total++;const line=(new Error().stack||'').split('\\n')[2]||'?';const key=line.replace(/https?:\\/\\/[^/]+\\//,'').replace(/:\\d+\\)?$/,'').trim().slice(0,140);sites.set(key,(sites.get(key)||0)+1);}}catch(e){}return orig.call(Math);};
window.__qaRandom=()=>({total,sites:[...sites.entries()].sort((a,b)=>b[1]-a[1]).slice(0,25)});})();`;

const ex = body => `(()=>{${body}})()`;
const FRAME = `const f=document.querySelector('#battle'),w=f.contentWindow,d=f.contentDocument;`;

async function runOne(browser, name, seed, roster, { skip = true, speed = 1, timeoutMs = 120000, boss = false, autoToggle = false, matchup = null } = {}) {
  const sessionId = `det-${name}`;
  // In tien do tung tran: truoc day script chi in sau moi cap coverage, nen
  // khoang im lang trong luc chay tran played x3 de bi tuong la treo.
  const startedAt = Date.now();
  console.log(`[det] start ${name} seed=${seed} skip=${skip} speed=${speed} timeoutMs=${timeoutMs} at=${new Date().toISOString()}`);
  writeFileSync(resolve('dist/qa-determinism-host.html'), hostHtml(configFor(seed, sessionId, roster, { boss })));
  const page = await browser.page(1280, 800, 1);
  const run = { name, seed, skip, speed, boss, autoToggle, matchup, roster: roster.map(h => h.sourceId), errors: [] };
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: RANDOM_PROBE });
    const navAt = Date.now();
    await page.send('Page.navigate', { url: browser.origin + '/qa-determinism-host.html?run=' + name });
    await page.wait(ex(`${FRAME}return !!w?.__HON_VIET__ && w.__HON_VIET__.getState().mode==='battle';`), 60000);
    run.loadMs = Date.now() - navAt;
    for (let n = 1; n < speed; n++) await page.evaluate(ex(`${FRAME}d.querySelector('#speedButton')?.click();return true;`));
    await page.wait(ex(`${FRAME}return w.__HON_VIET__.getState().actionCount>=1;`), 60000);
    const started = Date.now();
    if (skip) await page.evaluate(ex(`${FRAME}const b=d.querySelector('#embeddedSkipButton');b?.click();return !!b;`));
    let toggled = 0;
    while (Date.now() - started < timeoutMs) {
      const st = await page.evaluate(ex(`${FRAME}const s=w.__HON_VIET__?.getState?.();return s?{mode:s.mode,auto:s.auto,actions:s.actionCount}:null;`));
      if (st?.mode === 'result') break;
      // Thao tac tay (viec 0.3): tat Tu dong roi bat lai giua tran. Ghi nhan xem co lam lech ket qua khong.
      if (autoToggle && st?.mode === 'battle' && toggled < 6 && st.actions >= 4 + toggled * 6) {
        await page.evaluate(ex(`${FRAME}d.querySelector('#autoButton')?.click();return true;`));
        await sleep(400);
        await page.evaluate(ex(`${FRAME}if(!w.__HON_VIET__.getState().auto)d.querySelector('#autoButton')?.click();return true;`));
        toggled++;
      }
      await sleep(skip ? 50 : 250);
    }
    run.autoToggles = toggled;
    run.elapsedMs = Date.now() - started;
    run.battleMs = run.elapsedMs;
    try { const heap = await page.send('Runtime.getHeapUsage', {}); run.heapUsedMB = Math.round((heap?.usedSize || 0) / 1048576 * 10) / 10; } catch { run.heapUsedMB = null; }
    run.result = await page.evaluate(ex(`${FRAME}
      const s=w.__HON_VIET__.getState();
      const units=(w.__HON_VIET__.getUnits?.()||[]).map(u=>({id:u.id,team:u.team,hp:Math.round(Number(u.hp)||0),maxHp:Math.round(Number(u.maxHp)||0),energy:Math.round(Number(u.energy)||0)})).sort((a,b)=>a.id<b.id?-1:1);
      let replay=null;try{replay=w.__HV_COMBAT_LAST_REPLAY||null;}catch(e){}
      return {mode:s.mode,winner:s.result,round:s.round,actionCount:s.actionCount,reason:s.objective?.reason||null,units,replay,random:w.__qaRandom?.()||null};
    `));
    const r = run.result;
    run.replayHash = r.replay ? createHash('sha256').update(r.replay).digest('hex').slice(0, 16) : null;
    try {
      // core.serializeReplay -> streamlineReplay: { seed, winner, reason, counters, rounds:[{moves:[{actions:[{rngCalls}]}]}], events }
      const parsed = r.replay ? JSON.parse(r.replay) : null;
      const actions = (parsed?.rounds || []).flatMap(round => (round.moves || []).flatMap(m => m.actions || []));
      run.replaySeed = parsed?.seed ?? null;
      run.replayRounds = Array.isArray(parsed?.rounds) ? parsed.rounds.length : null;
      run.replayMoves = Array.isArray(parsed?.rounds) ? parsed.rounds.reduce((n, x) => n + (x.moves || []).length, 0) : null;
      run.replayActions = parsed ? actions.length : null;
      run.ruleRngCalls = parsed ? actions.reduce((n, a) => n + (Array.isArray(a.rngCalls) ? a.rngCalls.length : 0), 0) : null;
      run.replayEvents = Array.isArray(parsed?.events) ? parsed.events.length : null;
      run.replayNonEmpty = !!parsed && (run.replayActions > 0 || run.replayEvents > 0);
    } catch { run.replayActions = null; run.replayNonEmpty = false; }
    run.outcomeHash = createHash('sha256').update(JSON.stringify({ w: r.winner, r: r.round, a: r.actionCount, u: r.units })).digest('hex').slice(0, 16);
    delete r.replay;
    run.exceptions = page.events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => e.params?.exceptionDetails?.exception?.description?.slice(0, 300) || 'exception');
    if (r.mode !== 'result') run.errors.push('Battle did not reach the result screen in time.');
  } catch (error) {
    run.errors.push(String(error.stack || error));
  } finally {
    await page.close();
    console.log(`[det] done ${name} in ${Date.now() - startedAt}ms mode=${run.result?.mode ?? '?'} errors=${run.errors.length}`);
  }
  return run;
}

const median = xs => { const v = xs.filter(Number.isFinite).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
const max = xs => { const v = xs.filter(Number.isFinite); return v.length ? Math.max(...v) : null; };
function stats(runs) {
  return { n: runs.length, loadMs: { median: median(runs.map(r => r.loadMs)), max: max(runs.map(r => r.loadMs)) },
    battleMs: { median: median(runs.map(r => r.battleMs)), max: max(runs.map(r => r.battleMs)) },
    actions: { median: median(runs.map(r => r.result?.actionCount)), max: max(runs.map(r => r.result?.actionCount)) },
    heapUsedMB: { median: median(runs.map(r => r.heapUsedMB)), max: max(runs.map(r => r.heapUsedMB)) } };
}
const summary = r => ({ name: r.name, loadMs: r.loadMs, battleMs: r.battleMs, winner: r.result?.winner, round: r.result?.round, actions: r.result?.actionCount, outcome: r.outcomeHash, replay: r.replayHash, replayActions: r.replayActions, ruleRng: r.ruleRngCalls, mathRandom: r.result?.random?.total, heapMB: r.heapUsedMB, exceptions: r.exceptions?.length, errors: r.errors?.length ? r.errors : undefined });

export async function run() {
  const args = process.argv.slice(2);
  const noPlayed = args.includes('--no-played');
  const seeds = ['det-seed-A', 'det-seed-B', 'det-seed-C'];
  const out = resolve('evidence/determinism');
  mkdirSync(out, { recursive: true });
  const heroes = allHeroes();
  const roster = heroes.slice(0, 12);
  const browser = await startBrowser();
  const report = { scope: 'Real built battle.html, real authored heroes, fixed combatSeed. Chromium only. No save, no API.', revision: process.env.GITHUB_SHA || 'local', heroCount: heroes.length, roster: roster.map(h => h.sourceId), runs: [], coverage: [], cost: {} };
  // Ghi report ngay ca khi bi watchdog cat: bang chung mot phan con hon khong co.
  const finish = () => {
    const byName = Object.fromEntries(report.runs.map(r => [r.name, r]));
    const a1 = byName['A1-skip'], a2 = byName['A2-skip'], b = byName['B-skip'], a3 = byName['A3-play-x3'], a4 = byName['A4-play-x3-auto-toggle'];
    const covered = new Map();
    for (const c of report.coverage) c.roster.forEach((id, i) => { const e = covered.get(id) || { player: 0, enemy: 0 }; e[i < 6 ? 'player' : 'enemy']++; covered.set(id, e); });
    const diverging = report.coverage.filter(c => !c.same);
    const allSites = new Map();
    for (const r of [...report.runs]) for (const [k, n] of r.result?.random?.sites || []) allSites.set(k, (allSites.get(k) || 0) + n);
    for (const c of report.coverage) for (const [k, n] of c.randomSites) allSites.set(k, (allSites.get(k) || 0) + n);
    report.verdict = {
      sameSeedSameOutcome: !!a1?.outcomeHash && a1.outcomeHash === a2?.outcomeHash,
      sameSeedSameReplay: !!a1?.replayHash && a1.replayHash === a2?.replayHash,
      replayNonEmpty: !!a1?.replayNonEmpty,
      // Honest finding (khong phai loi doc truong): tran S+ chay qua SPLUS42/performSplusAction,
      // khong goi recordCombatAction, nen __HV_COMBAT_LAST_REPLAY chi la vo rong.
      replayRecordingPopulated: !!a1?.replayNonEmpty,
      replayRecordingNote: a1?.replayNonEmpty ? null : '__HV_COMBAT_LAST_REPLAY has 0 rounds / 0 events for S+ battles: the S+ path (splusCombat().act) never calls recordCombatAction, so only the skeleton (seed, winner, counters=0) is serialised.',
      otherSeedDiffers: !!a1?.outcomeHash && a1.outcomeHash !== b?.outcomeHash,
      playedMatchesSkip: a3 ? !!a3.outcomeHash && a3.outcomeHash === a1.outcomeHash : null,
      autoToggleMatchesSkip: a4 ? !!a4.outcomeHash && a4.outcomeHash === a1.outcomeHash : null,
      skipMs: [a1?.elapsedMs, a2?.elapsedMs, b?.elapsedMs],
      mathRandomDuringBattle: report.runs.map(r => r.result?.random?.total ?? null),
      mathRandomSites: [...allSites].sort((x, y) => y[1] - x[1]).slice(0, 20),
      heroesTotal: heroes.length,
      heroesCovered: covered.size,
      heroesOnBothSides: [...covered.values()].filter(e => e.player && e.enemy).length,
      coverageBattles: report.coverage.length * 2,
      coverageSeeds: seeds,
      coverageAllSame: diverging.length === 0,
      divergingMatchups: diverging.map(c => ({ matchup: c.matchup, seed: c.seed, roster: c.roster })),
      missingHeroes: heroes.map(h => h.sourceId).filter(id => !covered.has(id))
    };
    writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ verdict: report.verdict, runs: report.runs.map(summary), cost: Object.fromEntries(Object.entries(report.cost).map(([k, v]) => [k, { ...v, runs: undefined }])) }, null, 2));
  };
  const budgetMs = Number(process.env.QA_DET_TIMEOUT_MS || 3500000);
  const watchdog = setTimeout(() => {
    report.aborted = `watchdog: qua ${budgetMs}ms (QA_DET_TIMEOUT_MS), ghi bao cao mot phan`;
    console.error(`[det] WATCHDOG ${report.aborted}`);
    try { finish(); } catch (error) { console.error(error); }
    process.exit(2);
  }, budgetMs);
  try {
    // 0.1 four classic runs
    report.runs.push(await runOne(browser, 'A1-skip', 'det-seed-A', roster));
    report.runs.push(await runOne(browser, 'A2-skip', 'det-seed-A', roster));
    report.runs.push(await runOne(browser, 'B-skip', 'det-seed-B', roster));
    // Played at x3 locally takes ~8 minutes on a slow machine (CI: ~5.5 min), so
    // the limit leaves room rather than reporting a false "not deterministic".
    if (!noPlayed) report.runs.push(await runOne(browser, 'A3-play-x3', 'det-seed-A', roster, { skip: false, speed: 3, timeoutMs: 720000 }));
    if (!noPlayed) report.runs.push(await runOne(browser, 'A4-play-x3-auto-toggle', 'det-seed-A', roster, { skip: false, speed: 3, timeoutMs: 720000, autoToggle: true }));
    // 0.1 coverage: every hero, both sides, several seeds, each seed twice
    for (const m of rotationMatchups(heroes)) {
      for (const seed of seeds) {
        const first = await runOne(browser, `${m.id}-${seed}-1`, seed, m.roster, { matchup: m.id });
        const second = await runOne(browser, `${m.id}-${seed}-2`, seed, m.roster, { matchup: m.id });
        report.coverage.push({ matchup: m.id, seed, roster: first.roster, outcome: [first.outcomeHash, second.outcomeHash], replay: [first.replayHash, second.replayHash],
          same: !!first.outcomeHash && first.outcomeHash === second.outcomeHash && first.replayHash === second.replayHash,
          winner: first.result?.winner, round: first.result?.round, actions: first.result?.actionCount, replayActions: first.replayActions, ruleRng: first.ruleRngCalls,
          mathRandom: [first.result?.random?.total, second.result?.random?.total], randomSites: first.result?.random?.sites?.slice(0, 8) || [], battleMs: [first.battleMs, second.battleMs], errors: [...first.errors, ...second.errors] });
        console.log(`${m.id} ${seed}: ${report.coverage.at(-1).same ? 'same' : 'DIFF'} ${first.result?.winner} r${first.result?.round} a${first.result?.actionCount}`);
      }
    }
    // 0.2 cost: normal 6v6, boss-objective 6v6, longest (identical teams, 15 rounds), 5x each
    const mirror = [...roster.slice(0, 6), ...roster.slice(0, 6)];
    for (const [key, opts, r] of [['normal6v6', {}, roster], ['boss6v6', { boss: true }, roster], ['mirrorLongest', {}, mirror]]) {
      const runs = [];
      for (let i = 0; i < 5; i++) runs.push(await runOne(browser, `cost-${key}-${i}`, `det-cost-${i}`, r, opts));
      report.cost[key] = { ...stats(runs), rounds: runs.map(x => x.result?.round), runs: runs.map(summary) };
    }
  } finally {
    await browser.close();
  }
  clearTimeout(watchdog);
  finish();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
