import { awaken, levelUp, normalizeHeroProgression, starUp } from './hero-progression.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));
const operations = { levelUp, starUp, awaken };

export function createUpgradeHeroCommand({ commandId, heroId, operation = 'levelUp' } = {}) {
  return { schema: 'hon-viet-progression-command/v1', type: 'UpgradeHero', commandId, heroId, operation };
}

export function validateUpgradeHero(command, { heroes = {}, progressions = {}, resources = {} } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-progression-command/v1' || command?.type !== 'UpgradeHero') return reject('invalid-schema');
  if (!operations[command.operation]) return reject('unsupported-operation', { operation: command.operation });
  const hero = heroes[command.heroId];
  if (!hero) return reject('unknown-hero');
  if (hero.owned === false) return reject('hero-not-owned');
  const progression = normalizeHeroProgression(progressions[command.heroId] || { heroId: command.heroId, level: hero.level, stars: hero.stars, awakening: hero.awakening });
  const result = operations[command.operation](progression, resources);
  return result.ok ? { accepted: true, heroId: command.heroId, operation: command.operation, result } : result;
}

export function createHeroCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = `${command?.heroId || 'unknown'}:${command?.operation || 'unknown'}:${command?.commandId || 'unknown'}`;
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateUpgradeHero(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key, event: { schema: 'hon-viet-hero-command-event/v1', type: 'UpgradeHeroAccepted', commandId: command.commandId, heroId: command.heroId, operation: command.operation } };
    },
  };
}
