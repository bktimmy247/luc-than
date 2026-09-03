export function living(fighters = []) {
  return fighters.filter((fighter) => Number(fighter?.hp ?? fighter?.hpMax ?? 0) > 0 && !fighter?.dead);
}

export function selectTargets(rule, { actor, fighters = [] } = {}) {
  const allies = living(fighters.filter((fighter) => fighter.team === actor?.team));
  const enemies = living(fighters.filter((fighter) => fighter.team !== actor?.team));
  switch (rule?.type) {
    case 'lowestHealthAlly': {
      const pool = rule.includeCaster === false ? allies.filter((fighter) => fighter.id !== actor?.id) : allies;
      return pool.slice().sort((a, b) => (a.hp / Math.max(1, a.hpMax)) - (b.hp / Math.max(1, b.hpMax)) || String(a.id).localeCompare(String(b.id))).slice(0, 1);
    }
    case 'allAllies': return allies;
    case 'allEnemies': return enemies;
    case 'singleEnemy': return enemies.slice(0, 1);
    case 'self': return actor ? [actor] : [];
    default: return [];
  }
}
