const huntFail = (code, message) => ({ ok: false, code, message });

export const HUNT_COST = 6;
export const HUNT_ATTEMPTS_PER_DAY = 2;
export const HUNT_TURN_LIMIT = 60;
export const HUNT_BOSS_HP_BASE = 45000;
export const HUNT_BOSS_HP_PER_CHAPTER = 0.35;
export const HUNT_ATK_PER_CHAPTER = 0.15;
export const HUNT_GOLD_PER_DMG = 40;
export const HUNT_SHARD_PER_DMG = 6000;
export const HUNT_KILL_GEMS = 40;
export const HUNT_KILL_MAIL_GOLD = 300;
export const HUNT_SO_PER_HUNT = 1;
export const HUNT_ADD_HP = 900;
export const HUNT_CORE_RATIO = 0.3;
export const HUNT_CORE_GOLD_BONUS = 0.25;
export const HUNT_CLEAN_EXTRA_SHARDS = 1;
export const HUNT_FINISHER_GEMS = 20;

export const HUNT_BOSSES = Object.freeze([
  Object.freeze({ id: 'ca_voi_nuot_trang', name: 'Ca Voi Nuot Trang', col: '#5a7fd6', drop: 'hon_cay_bang', desc: 'moon whale', mech: Object.freeze({ name: 'Thuy Trieu', fx: Object.freeze({ kind: 'shield', target: 'aoe_ally', power: 1.0 }) }) }),
  Object.freeze({ id: 'nhen_det_ac_mong', name: 'Nhen Det Ac Mong', col: '#8a5fae', drop: 'ong_ke_that_nghiep', desc: 'nightmare spider', mech: Object.freeze({ name: 'To Doc', fx: Object.freeze({ kind: 'fear', target: 'aoe_enemy', power: 1.0 }) }) }),
  Object.freeze({ id: 'dong_ho_cat_vo', name: 'Dong Ho Cat Vo', col: '#d6b45a', drop: 'ky_lan_ca_phe', desc: 'broken hourglass', mech: Object.freeze({ name: 'Cat Nguoc', fx: Object.freeze({ kind: 'haste', target: 'aoe_ally', power: 1.0 }) }) })
]);

export const HUNT_CONTRACTS = Object.freeze({
  break_core: Object.freeze({ name: 'Pha Loi', icon: 'x', desc: '30 percent', marks: 1, reward: '+1 mark +25 gold' }),
  clean_field: Object.freeze({ name: 'Quet Mong Tinh', icon: 'x', desc: 'both adds', marks: 1, reward: '+1 mark +1 shard' }),
  finisher: Object.freeze({ name: 'Doat Menh', icon: 'x', desc: 'kill', marks: 2, reward: '+2 mark +20 gems' })
});

export const HUNT_CONTRACT_IDS = Object.freeze(Object.keys(HUNT_CONTRACTS));
export const HUNT_MARK_MILESTONES = Object.freeze({
  3: Object.freeze({ gold: 250, gems: 5, label: 'Doc Nhip' }),
  7: Object.freeze({ gold: 500, gems: 10, shards: 1, label: 'Boc Mong' }),
  12: Object.freeze({ gold: 900, gems: 20, shards: 2, label: 'Tho San Dem' })
});
export const HUNT_MARK_KEYS = Object.freeze([3, 7, 12]);
export const LIVE_HUNT = Object.freeze({ cost: HUNT_COST, attemptsPerDay: HUNT_ATTEMPTS_PER_DAY, turnLimit: HUNT_TURN_LIMIT, bosses: HUNT_BOSSES.length, contracts: HUNT_CONTRACT_IDS.length });

function asInt(value, fallback = 0) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? n : fallback;
}
function cloneMap(src) {
  const out = {};
  if (src && typeof src === 'object') {
    for (const key of Object.keys(src)) {
      const val = src[key];
      out[key] = val && typeof val === 'object' && !Array.isArray(val) ? { ...val } : val;
    }
  }
  return out;
}
function cloneClaimed(src) {
  const out = {};
  if (src && typeof src === 'object') {
    for (const key of Object.keys(src)) out[key] = Array.isArray(src[key]) ? src[key].slice() : [];
  }
  return out;
}
export function emptyHunt() {
  return { day: -1, attempts: HUNT_ATTEMPTS_PER_DAY, contract: null, contractDone: false, best: {}, marks: {}, claimedMarks: {} };
}
export function normalizeHunt(src, day) {
  const h = src && typeof src === 'object' ? src : {};
  const next = { day: asInt(h.day, -1), attempts: Math.max(0, asInt(h.attempts, HUNT_ATTEMPTS_PER_DAY)), contract: HUNT_CONTRACTS[h.contract] ? h.contract : null, contractDone: !!h.contractDone, best: cloneMap(h.best), marks: cloneMap(h.marks), claimedMarks: cloneClaimed(h.claimedMarks) };
  const d = asInt(day, next.day);
  if (next.day !== d) { next.day = d; next.attempts = HUNT_ATTEMPTS_PER_DAY; next.contract = null; next.contractDone = false; }
  return next;
}
export function todayBoss(day = 0) {
  const n = HUNT_BOSSES.length;
  const idx = ((asInt(day, 0) % n) + n) % n;
  return HUNT_BOSSES[idx];
}
export function chapterCount(chapters) {
  return Array.isArray(chapters) ? chapters.length : asInt(chapters, 0);
}
export function huntBossHp(chapters) {
  return Math.round(HUNT_BOSS_HP_BASE * (1 + HUNT_BOSS_HP_PER_CHAPTER * chapterCount(chapters)));
}
export function huntAtkMult(chapters) {
  return 1 + HUNT_ATK_PER_CHAPTER * chapterCount(chapters);
}
export function huntEncounter(day, chapters) {
  const bz = todayBoss(day);
  const am = huntAtkMult(chapters);
  return Object.freeze([
    Object.freeze({ id: 'add1', name: 'Mong Tinh', col: '#6a6f9a', row: 'front', skill: null, stats: Object.freeze({ hp: HUNT_ADD_HP, atk: Math.round(110 * am), def: 50, spd: 96 }) }),
    Object.freeze({ id: 'huntboss', name: bz.name, col: bz.col, row: 'front', role: 'Boss Mong', stats: Object.freeze({ hp: huntBossHp(chapters), atk: Math.round(150 * am), def: 95, spd: 85 }), skill: bz.mech }),
    Object.freeze({ id: 'add2', name: 'Mong Tinh', col: '#6a6f9a', row: 'back', skill: null, stats: Object.freeze({ hp: HUNT_ADD_HP, atk: Math.round(105 * am), def: 50, spd: 92 }) })
  ]);
}
export function huntMarkCount(hunt, bossId) {
  return asInt(hunt && hunt.marks && hunt.marks[bossId], 0);
}
export { prepareHuntDay, prepareSelectContract, prepareHuntStart } from './hunt-day.mjs';
export { prepareHuntSettle } from './hunt-settle.mjs';
