// node scripts/balance-summary.mjs <rr.json>  — tóm tắt kết quả mô phỏng vòng tròn
import { readFileSync } from 'node:fs';
import { ROSTER80_HEROES, ROSTER80_EXISTING_SSR, ROSTER80_EXISTING_S } from '../src/domain/hero/roster80-kits.mjs';
const j = JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
const rar = k => ROSTER80_HEROES.find(h => h.key === k)?.rarity || (ROSTER80_EXISTING_S.includes(k) ? 'S' : 'SSR');
const h = j.heroes.map(x => ({ ...x, rarity: rar(x.key) }));
const out = h.filter(x => x.winRate > 0.6 || x.winRate < 0.4);
console.log('games', j.games, 'heroes', h.length, 'ngoài 40-60%:', out.length);
for (const x of h) if (x.winRate > 0.6) console.log('MẠNH', (x.winRate * 100).toFixed(1), x.key, x.rarity, x.role, x.element);
for (const x of h) if (x.winRate < 0.4) console.log('YẾU ', (x.winRate * 100).toFixed(1), x.key, x.rarity, x.role, x.element);
const grp = f => { const o = {}; for (const x of h) (o[f(x)] ||= []).push(x.winRate); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(v.reduce((a, b) => a + b, 0) / v.length * 100).toFixed(1)])); };
console.log('vai', JSON.stringify(grp(x => x.role)));
console.log('hệ', JSON.stringify(grp(x => x.element)));
console.log('bậc', JSON.stringify(grp(x => x.rarity)));
