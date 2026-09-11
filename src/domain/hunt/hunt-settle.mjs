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
    gold: asInt(p.gold, 0), gems: asInt(p.gems, 0), so: asInt(p.so, 0), stamina: asInt(p.stamina, 0),
    shards: cloneMap(p.shards),
    clearedChapters: Array.isArray(p.clearedChapters) ? p.clearedChapters.slice() : [],
    hunt: normalizeHunt(p.hunt, day)
  };
}
function withHunt(base, hunt, extra) {
  return {
    ok: true, gold: base.gold, gems: base.gems, so: base.so, stamina: base.stamina,
    shards: cloneMap(base.shards), clearedChapters: base.clearedChapters.slice(),
    hunt, toasts: [], mails: [], journals: [], chat: null, toast: '', ...extra
  };
}
function pushMilestone(result, bz, key) {
  const rw = HUNT_MARK_MILESTONES[key];
  if (!rw) return;
  result.gold += rw.gold; result.gems += rw.gems;
  if (rw.shards) result.shards[bz.drop] = asInt(result.shards[bz.drop], 0) + rw.shards;
  result.mails.push({ from: 'Doi San Mong', title: 'Moc ' + key + ' San An', body: bz.name, gold: Math.round(rw.gold / 2) });
  result.toasts.push(rw.label);
}
function claimMilestones(result, bz) {
  const n = huntMarkCount(result.hunt, bz.id);
  const got = result.hunt.claimedMarks[bz.id] || [];
  result.hunt.claimedMarks[bz.id] = got;
  const claimed = [];
  for (const k of HUNT_MARK_KEYS) {
    if (n < k || got.includes(k)) continue;
    got.push(k); pushMilestone(result, bz, k); claimed.push(k);
  }
  return claimed;
}
export function prepareHuntSettle(player, { day, dmg, killed, addsDown, hpMax, chapters } = {}) {
  if (hpMax == null && dmg == null) return huntFail('MISSING_SNAPSHOT', 'No hunt snapshot');
  const d = asInt(day, 0);
  const base = snapshot(player, d);
  if (chapters) base.clearedChapters = Array.isArray(chapters) ? chapters.slice() : base.clearedChapters;
  const bz = todayBoss(d);
  const hunt = normalizeHunt(base.hunt, d);
  const damage = Math.max(0, asInt(dmg, 0));
  const maxHp = Math.max(1, asInt(hpMax, huntBossHp(base.clearedChapters)));
  const didKill = !!killed; const fieldClear = !!addsDown;
  let goldGain = Math.floor(damage / HUNT_GOLD_PER_DMG);
  let shardGain = Math.floor(damage / HUNT_SHARD_PER_DMG);
  const cid = hunt.contract; const contract = HUNT_CONTRACTS[cid];
  let contractOK = false; let contractBonus = '';
  if (!hunt.contractDone && cid === 'break_core') contractOK = damage >= maxHp * HUNT_CORE_RATIO;
  if (!hunt.contractDone && cid === 'clean_field') contractOK = fieldClear;
  if (!hunt.contractDone && cid === 'finisher') contractOK = didKill;
  const result = withHunt(base, hunt, { gold: base.gold, gems: base.gems, so: base.so + HUNT_SO_PER_HUNT, dmg: damage, killed: didKill, addsDown: fieldClear, boss: bz, contractId: cid || null, contractOK: false });
  if (contractOK && contract) {
    hunt.contractDone = true;
    hunt.marks[bz.id] = huntMarkCount(hunt, bz.id) + (contract.marks || 0);
    if (cid === 'break_core') { const bonus = Math.floor(goldGain * HUNT_CORE_GOLD_BONUS); goldGain += bonus; contractBonus = 'core'; }
    if (cid === 'clean_field') { shardGain += HUNT_CLEAN_EXTRA_SHARDS; contractBonus = 'clean'; }
    if (cid === 'finisher') { result.gems += HUNT_FINISHER_GEMS; contractBonus = 'kill'; }
    result.journals.push(contract.name); result.contractOK = true;
  }
  result.gold += goldGain;
  if (shardGain > 0) result.shards[bz.drop] = asInt(result.shards[bz.drop], 0) + shardGain;
  if (didKill) {
    result.gems += HUNT_KILL_GEMS;
    result.journals.push(bz.name);
    result.mails.push({ from: 'Doi San Mong', title: bz.name, body: 'loot', gold: HUNT_KILL_MAIL_GOLD });
    result.chat = bz.name;
  }
  hunt.best[bz.id] = Math.max(asInt(hunt.best[bz.id], 0), damage);
  result.milestones = claimMilestones(result, bz);
  result.goldGain = goldGain; result.shardGain = shardGain;
  result.toast = 'hunt ' + damage; result.toasts.unshift(result.toast);
  return result;
}
export { prepareHuntDay, prepareSelectContract, prepareHuntStart } from './hunt-day.mjs';
