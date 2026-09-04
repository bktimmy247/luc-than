const ACTION_COSTS = Object.freeze({ basic: 0, skill: 25, ultimate: 60 });
const clone = (value) => JSON.parse(JSON.stringify(value));
const alive = (fighters = []) => fighters.filter((fighter) => Number(fighter?.hp ?? 0) > 0 && !fighter?.dead);
const hpRatio = (fighter) => Number(fighter?.hp ?? 0) / Math.max(1, Number(fighter?.hpMax ?? fighter?.maxHp ?? 1));

export function selectPolicyTarget(actor, candidates = [], priority = 'opposite') {
  const pool = alive(candidates);
  if (!pool.length) return null;
  const byWeak = (a, b) => hpRatio(a) - hpRatio(b) || Number(a.slot ?? 99) - Number(b.slot ?? 99) || String(a.id).localeCompare(String(b.id));
  if (priority === 'weakest') return pool.slice().sort(byWeak)[0];
  if (priority === 'rage') return pool.slice().sort((a, b) => Number(b.energy ?? b.mp ?? 0) - Number(a.energy ?? a.mp ?? 0) || byWeak(a, b))[0];
  if (priority === 'backline') return (pool.filter((fighter) => Number(fighter.slot) >= 3).sort(byWeak)[0] || pool.slice().sort(byWeak)[0]);
  const actorSlot = Number(actor?.slot ?? 0);
  return pool.slice().sort((a, b) => Math.abs(Number(a.slot ?? 99) - actorSlot) - Math.abs(Number(b.slot ?? 99) - actorSlot) || byWeak(a, b))[0];
}

export function chooseAction(actor, { allies = [], enemies = [], priority = 'opposite', randomValue = 0.5, cooldownReady = () => true } = {}) {
  const opponents = alive(enemies), friendly = alive(allies);
  const target = selectPolicyTarget(actor, opponents, priority);
  if (!target) return Object.freeze({ valid: false, reason: 'no-target', plan: null });
  const energy = Number(actor?.energy ?? actor?.mp ?? 0);
  const ultimateReady = energy >= ACTION_COSTS.ultimate && cooldownReady('ultimate');
  const skillReady = energy >= ACTION_COSTS.skill && cooldownReady('skill');
  const action = ultimateReady && Number(randomValue) >= 0.18 ? 'ultimate' : skillReady && Number(randomValue) >= 0.20 ? 'skill' : 'basic';
  return Object.freeze({ valid: true, reason: action === 'ultimate' ? 'ultimate-ready' : action === 'skill' ? 'skill-ready' : 'fallback-basic', plan: Object.freeze({ action, targetId: target.id, actorId: actor.id, targetPriority: priority, energy, costs: ACTION_COSTS, alliesAlive: friendly.length, enemiesAlive: opponents.length }) });
}

export function decisionSnapshot(decision) {
  return decision ? clone(decision) : null;
}
