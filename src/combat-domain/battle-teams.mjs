import { isFighterAlive, normalizeFighterState } from './fighter-state.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));
const MAX_TEAM_SIZE = 6;

export function validateBattleTeams(teams = {}) {
  const issues = [];
  const allies = Array.isArray(teams.allies) ? teams.allies : [];
  const enemies = Array.isArray(teams.enemies) ? teams.enemies : [];
  if (!allies.length) issues.push('empty-allies');
  if (!enemies.length) issues.push('empty-enemies');
  if (allies.length > MAX_TEAM_SIZE) issues.push('allies-over-cap');
  if (enemies.length > MAX_TEAM_SIZE) issues.push('enemies-over-cap');
  const ids = [...allies, ...enemies].map((fighter) => fighter?.id).filter(Boolean);
  if (new Set(ids).size !== ids.length) issues.push('duplicate-fighter-id');
  if (allies.some((fighter) => fighter.team !== 'ally')) issues.push('ally-team-mismatch');
  if (enemies.some((fighter) => fighter.team !== 'enemy')) issues.push('enemy-team-mismatch');
  return { valid: issues.length === 0, issues };
}

export function createBattleTeams({ allies = [], enemies = [] } = {}) {
  const teams = {
    schema: 'hon-viet-battle-teams/v1',
    allies: allies.map((fighter, index) => normalizeFighterState(fighter, { team: 'ally', slot: fighter.slot ?? index })),
    enemies: enemies.map((fighter, index) => normalizeFighterState(fighter, { team: 'enemy', slot: fighter.slot ?? index })),
  };
  const validation = validateBattleTeams(teams);
  if (!validation.valid) throw new Error(`BattleTeams: ${validation.issues.join(', ')}`);
  return teams;
}

export function allFighters(teams) {
  return [...(teams?.allies || []), ...(teams?.enemies || [])];
}

export function findTeamFighter(teams, fighterId) {
  return allFighters(teams).find((fighter) => fighter.id === fighterId) || null;
}

export function livingTeam(teams, team) {
  return (teams?.[team] || []).filter(isFighterAlive);
}

export function teamSummary(teams, team) {
  const fighters = teams?.[team] || [];
  return { team, total: fighters.length, alive: livingTeam(teams, team).length, defeated: fighters.filter((fighter) => !isFighterAlive(fighter)).length };
}

export function normalizeBattleTeams(teams) {
  return { schema: 'hon-viet-battle-teams/v1', allies: (teams?.allies || []).map((fighter, index) => normalizeFighterState(fighter, { team: 'ally', slot: fighter.slot ?? index })), enemies: (teams?.enemies || []).map((fighter, index) => normalizeFighterState(fighter, { team: 'enemy', slot: fighter.slot ?? index })) };
}
