// Runs tap-to-battle.mjs N times and prints the median of each metric.
// Usage: node tests/e2e/tap-to-battle-runs.mjs <distDir> <outDir> <label> [runs=3]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [dist, out, label, runsArg] = process.argv.slice(2);
const runs = Number(runsArg || 3), all = [];
for (let i = 0; i < runs; i++) {
  const dir = i === 0 ? out : join(out, 'run' + i);
  execFileSync(process.execPath, [new URL('./tap-to-battle.mjs', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), dist, dir, label], { stdio: 'inherit' });
  all.push(JSON.parse(readFileSync(join(dir, 'result.json'), 'utf8')));
}
const med = k => { const v = all.map(r => r[k]).filter(x => x != null).sort((a, b) => a - b); return v.length ? v[(v.length - 1) >> 1] : null; };
const summary = { label, runs, median: { tapToOverlayMs: med('tapToOverlayMs'), tapToIframeLoadMs: med('tapToIframeLoadMs'), tapToBattleReadyMs: med('tapToBattleReadyMs'), tapToFirstFrameMs: med('tapToFirstFrameMs') }, legacyScreenVisibleAnyRun: all.some(r => r.legacyScreenVisible), perRun: all.map(r => ({ o: r.tapToOverlayMs, l: r.tapToIframeLoadMs, r: r.tapToBattleReadyMs, f: r.tapToFirstFrameMs, legacy: r.legacyScreenVisible })) };
writeFileSync(join(out, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary));
