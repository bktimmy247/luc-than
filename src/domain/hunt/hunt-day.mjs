import {
  HUNT_ATTEMPTS_PER_DAY,
  HUNT_CLEAN_EXTRA_SHARDS,
  HUNT_CONTRACTS,
  HUNT_CORE_GOLD_BONUS,
  HUNT_CORE_RATIO,
  HUNT_COST,
  HUNT_FINISHER_GEMS,
  HUNT_GOLD_PER_DMG,
  HUNT_KILL_GEMS,
  HUNT_KILL_MAIL_GOLD,
  HUNT_MARK_KEYS,
  HUNT_MARK_MILESTONES,
  HUNT_SHARD_PER_DMG,
  HUNT_SO_PER_HUNT,
  huntBossHp,
  huntEncounter,
  huntMarkCount,
  normalizeHunt,
  todayBoss
} from './hunt-run.mjs';

const huntFail = (code, message) => ({ ok: false, code, message });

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

function snapshot(player, day) {
  const p = player && typeof player === 'object' ? player : {};
  return {
    gold: asInt(p.gold, 0),
    gems: asInt(p.gems, 0),
    so: asInt(p.so, 0),
    stamina: asInt(p.stamina, 0),
    shards: cloneMap(p.shards),
    clearedChapters: Array.isArray(p.clearedChapters) ? p.clearedChapters.slice() : [],
    hunt: normalizeHunt(p.hunt, day)
  };
}

function withHunt(base, hunt, extra) {
  return {
    ok: true,
    gold: base.gold,
    gems: base.gems,
    so: base.so,
    stamina: base.stamina,
    shards: cloneMap(base.shards),
    clearedChapters: base.clearedChapters.slice(),
    hunt,
    toasts: [],
    mails: [],
    journals: [],
    chat: null,
    toast: '',
    ...extra
  };
}

export function prepareHuntDay(player, { day } = {}) {
  const src = player && typeof player === 'object' ? player : {};
  const prevDay = src.hunt && typeof src.hunt === 'object' ? asInt(src.hunt.day, -1) : -1;
  const d = asInt(day, prevDay);
  const hunt = normalizeHunt(src.hunt, d);
  const refreshed = prevDay !== d;
  return withHunt(snapshot(player, d), hunt, { refreshed });
}

export function prepareSelectContract(player, { id, day } = {}) {
  const d = asInt(day, 0);
  const base = snapshot(player, d);
  if (!HUNT_CONTRACTS[id]) return huntFail('UNKNOWN_CONTRACT', 'San Khe khong ton tai.');
  if (base.hunt.attempts < HUNT_ATTEMPTS_PER_DAY) {
    return huntFail('CONTRACT_LOCKED', 'San Khe da khoa sau lan san dau.');
  }
  const hunt = normalizeHunt(base.hunt, d);
  hunt.contract = id;
  hunt.contractDone = false;
  return withHunt(base, hunt, { contract: id });
}

export function prepareHuntStart(player, { day, stamina, chapters } = {}) {
  const d = asInt(day, 0);
  const base = snapshot(player, d);
  if (stamina != null) base.stamina = asInt(stamina, 0);
  if (chapters) base.clearedChapters = Array.isArray(chapters) ? chapters.slice() : base.clearedChapters;
  if (base.hunt.attempts <= 0) return huntFail('NO_ATTEMPTS', 'Het luot san hom nay.');
  if (!base.hunt.contract) return huntFail('NO_CONTRACT', 'Chon mot San Khe truoc khi vao san.');
  if (base.stamina < HUNT_COST) return huntFail('INSUFFICIENT_STAMINA', 'Khong du Do Tinh Tao');
  const hunt = normalizeHunt(base.hunt, d);
  hunt.attempts -= 1;
  return withHunt(base, hunt, {
    stamina: base.stamina - HUNT_COST,
    encounter: huntEncounter(d, base.clearedChapters),
    boss: todayBoss(d)
  });
}
