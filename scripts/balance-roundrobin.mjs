// Owner 2026-11-14: đo cân bằng ở CÙNG mức đầu tư (mọi tướng cùng chỉ số nền) — chỉ cơ chế chiêu, vai trò, hệ quyết định.
// node scripts/balance-roundrobin.mjs [teams=400] [seeds=3] > out.json
import { createSplusCombat } from '../src/domain/combat/splus-mechanics.mjs';
import { SPLUS_HEROES as BASE_HEROES } from '../src/domain/hero/splus-catalog.mjs';
import { SPLUS_EXTRA_HEROES } from '../src/domain/hero/splus-extras.mjs';
import { ROSTER80_HEROES, ROSTER80_KEYS } from '../src/domain/hero/roster80-kits.mjs';
const SPLUS_HEROES = [...BASE_HEROES, ...SPLUS_EXTRA_HEROES, ...ROSTER80_HEROES];
// Owner 2026-11-14: roster mới 21 tướng (bỏ 42 tướng cũ); 16 tướng đã có kit trong splus engine.
export const ROSTER_2026_11 = ['bach_dien','van_phong','be_an','co_nuong','hong_thuong','ky_van','lang_chan','lang_nguyet','lang_tieu','lang_van','linh_dong','nguyet_diep','tich_dao','tieu_linh','tieu_phong','tinh_mac'];
import Core from '../src/domain/combat/hon-viet-core.mjs';
import { pathToFileURL } from 'node:url';

const byKey = new Map(); for (const h of SPLUS_HEROES) if (!byKey.has(h.key) || h.catalogKind) byKey.set(h.key, h);
function rand(seed) { let x = seed >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }

export function fight(A, B, seed = 1, tuning) {
  const rng = rand(seed), units = [];
  for (const [team, keys] of [['player', A], ['enemy', B]]) keys.forEach((key, slot) => {
    const h = byKey.get(key);
    units.push({ id: team + ':' + slot, sourceId: h.id, team, slot, archetype: h.role, role: h.role, element: h.element, he: h.element,
      hp: 2000, maxHp: 2000, atk: 180, def: 50, energy: 35, accuracy: 100, evasion: 0, crit: 10, critRes: 0, critDamage: 1.55, statuses: [] });
  });
  let queue = [];
  const engine = createSplusCombat({ units, mutate: true, rng, tuning, onEvent: e => {
    if (e.type === 'extraTurn') queue.unshift(e.sourceId);
    if (e.type === 'actionDelay') { const i = queue.indexOf(e.targetId); if (i >= 0) queue.push(...queue.splice(i, 1)); }
  } });
  engine.start();
  const objective = Core.normalizeBattleObjective({ type: 'challenge', maxRounds: 15 });
  const evaluate = round => Core.evaluateBattleObjective(objective, { round, players: units.filter(u => u.team === 'player' && u.hp > 0), enemies: units.filter(u => u.team === 'enemy' && u.hp > 0) });
  for (let round = 1; round <= 15; round++) {
    engine.beginRound(round); queue = Core.buildTurnOrder(units).slice(); let guard = 0;
    while (queue.length) {
      if (++guard > 400) break;
      const id = queue.shift(), u = engine.unit(id); if (!u || u.hp <= 0) continue;
      engine.beginTurn(id); const action = engine.chooseAction(id);
      if (action) { const t = engine.targets(id, action)[0]; if (t) engine.act(id, action, t.id); }
      const end = evaluate(round); if (end) return end.winner === 'player' ? 1 : end.winner === 'enemy' ? 0 : 0.5;
    }
    engine.finishRound(); const end = evaluate(round); if (end) return end.winner === 'player' ? 1 : end.winner === 'enemy' ? 0 : 0.5;
  }
  const hpLeft = side => units.filter(u => u.team === side).reduce((a, u) => a + Math.max(0, u.hp) / u.maxHp, 0);
  const a = hpLeft('player'), b = hpLeft('enemy');
  return a > b ? 1 : a < b ? 0 : 0.5;
}

export function run(nTeams = 400, seeds = 3, keys = ROSTER80_KEYS, tuning) {
  keys = keys.filter(k => byKey.has(k)); const r = rand(20261114);
  const pick = () => { const pool = keys.slice(), t = []; while (t.length < 6) t.push(pool.splice((r() * pool.length) | 0, 1)[0]); return t; };
  const stat = new Map(keys.map(k => [k, { w: 0, n: 0 }]));
  const roleStat = {}, elStat = {};
  let games = 0;
  for (let i = 0; i < nTeams; i++) {
    const A = pick(), B = pick();
    for (let s = 1; s <= seeds; s++) {
      // đổi bên để triệt lợi thế đi trước
      for (const [X, Y] of [[A, B], [B, A]]) {
        const res = fight(X, Y, i * 31 + s, tuning); games++;
        for (const k of X) { const st = stat.get(k); st.w += res; st.n++; }
        for (const k of Y) { const st = stat.get(k); st.w += 1 - res; st.n++; }
      }
    }
  }
  const heroes = keys.map(k => { const h = byKey.get(k), st = stat.get(k); return { key: k, name: h.name, role: h.role, element: h.element, winRate: +(st.w / st.n).toFixed(3), games: st.n }; })
    .sort((a, b) => b.winRate - a.winRate);
  for (const h of heroes) {
    (roleStat[h.role] ||= []).push(h.winRate); (elStat[h.element] ||= []).push(h.winRate);
  }
  const avg = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3)]));
  return { roster: keys, scope: 'Cùng chỉ số nền cho mọi tướng (2000 HP/180 Công/50 Thủ); đội 6 tướng S+ ngẫu nhiên; đổi bên mỗi cặp.', games, heroes, byRole: avg(roleStat), byElement: avg(elStat) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(run(+(process.argv[2] || 400), +(process.argv[3] || 3)), null, 1));
}
