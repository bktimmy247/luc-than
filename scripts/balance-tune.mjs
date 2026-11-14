// Tự cân bằng: chạy vòng tròn, chỉnh hệ số tướng ngoài 40–60%, lặp lại; ghi src/domain/hero/roster80-tuning.mjs.
// node scripts/balance-tune.mjs [rounds=5] [teams=1200]
import { writeFileSync, readFileSync } from 'node:fs';
const ROUNDS = +(process.argv[2] || 5), TEAMS = +(process.argv[3] || 1200);
const file = new URL('../src/domain/hero/roster80-tuning.mjs', import.meta.url);
let tuning = {};
try { tuning = JSON.parse(readFileSync(file, 'utf8').match(/=\s*Object\.freeze\((\{[\s\S]*\})\)/)[1]); } catch {}
const write = t => writeFileSync(file, '// Hệ số cân bằng theo tướng — sinh bởi scripts/balance-tune.mjs (mô phỏng vòng tròn, cùng mức đầu tư).\n// Nhân vào sát thương, hồi máu và khiên mà tướng tạo ra. 1 = giữ nguyên.\nexport const ROSTER80_TUNING = Object.freeze(' + JSON.stringify(t, null, 1) + ');\n');
for (let r = 1; r <= ROUNDS; r++) {
  write(tuning);
  const { run } = await import('./balance-roundrobin.mjs?round=' + r + '&t=' + Date.now());
  const res = run(TEAMS, 1, undefined, tuning);
  const off = res.heroes.filter(h => h.winRate > 0.58 || h.winRate < 0.42);
  console.log(`vòng ${r}: ${res.games} trận, ngoài 42–58%: ${off.length}, min ${Math.min(...res.heroes.map(h => h.winRate)).toFixed(3)}, max ${Math.max(...res.heroes.map(h => h.winRate)).toFixed(3)}`);
  if (!off.length) break;
  for (const h of res.heroes) {
    const cur = tuning[h.key] ?? 1;
    const step = Math.pow(0.5 / Math.min(0.95, Math.max(0.05, h.winRate)), 0.7);
    const next = Math.min(2.5, Math.max(0.2, cur * step));
    tuning[h.key] = +next.toFixed(3);
  }
}
write(tuning);
console.log('ghi', file.pathname);
