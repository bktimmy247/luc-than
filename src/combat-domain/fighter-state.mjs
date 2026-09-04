const clone = (value) => JSON.parse(JSON.stringify(value));

export function normalizeTeam(team) {
  if (team === 'player' || team === 'ally' || team === 'allies') return 'ally';
  if (team === 'enemy' || team === 'enemies') return 'enemy';
  return team || 'ally';
}

export function normalizeFighterState(fighter, { team = null, slot = null } = {}) {
  if (!fighter?.id) throw new Error('FighterState requires id');
  const source = clone(fighter);
  const hpMax = Math.max(1, Number(source.hpMax ?? source.maxHp ?? source.hp ?? 1));
  const hp = Math.max(0, Math.min(hpMax, Number(source.hp ?? hpMax)));
  return {
    ...source,
    schema: 'hon-viet-fighter-state/v1',
    id: String(source.id),
    team: normalizeTeam(team || source.team),
    slot: Number.isInteger(slot ?? source.slot) ? Number(slot ?? source.slot) : null,
    hpMax,
    hp,
    dead: Boolean(source.dead || hp <= 0),
    energy: Math.max(0, Number(source.energy ?? source.mp ?? 0)),
    statuses: Array.isArray(source.statuses) ? source.statuses : [],
    cooldowns: source.cooldowns && typeof source.cooldowns === 'object' ? source.cooldowns : {},
  };
}

export function isFighterAlive(fighter) {
  return Boolean(fighter && Number(fighter.hp) > 0 && !fighter.dead);
}

export function setFighterHp(fighter, hp) {
  if (!fighter) return fighter;
  const hpMax = Math.max(1, Number(fighter.hpMax ?? fighter.maxHp ?? 1));
  const nextHp = Math.max(0, Math.min(hpMax, Number(hp) || 0));
  return { ...fighter, hp: nextHp, hpMax, dead: nextHp <= 0 };
}

export function markFighterDead(fighter) {
  return fighter ? { ...fighter, hp: 0, dead: true } : fighter;
}

export function fighterSnapshot(fighter) {
  if (!fighter) return null;
  return normalizeFighterState(fighter);
}
