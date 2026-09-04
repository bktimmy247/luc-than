const REQUIRED = ['id', 'heroId', 'kind', 'parts', 'timing', 'targeting'];
const EVENT_PARTS = [['cast', 'cast'], ['release', 'projectile'], ['release', 'wave'], ['release', 'link'], ['impact', 'impact'], ['status', 'status'], ['status', 'shield'], ['sfx', 'sfx']];

export function validateSkillDefinition(skill, { availableAssets = null } = {}) {
  const issues = [];
  if (!skill || skill.schema !== 'hon-viet-skill/v1') issues.push('invalid-schema');
  for (const field of REQUIRED) if (!skill?.[field]) issues.push(`missing-${field}`);
  if (skill?.parts && !Object.keys(skill.parts).length) issues.push('empty-parts');
  if (availableAssets) {
    for (const [name, path] of Object.entries(skill.parts || {})) if (!availableAssets.has(path)) issues.push(`missing-asset:${name}`);
  }
  return { valid: issues.length === 0, issues, skill: skill ? structuredClone(skill) : null };
}

export function normalizeSkillDefinition(skill) {
  const result = validateSkillDefinition(skill);
  if (!result.valid) throw new Error(`SkillSystem: ${result.issues.join(', ')}`);
  return Object.freeze({ ...result.skill, parts: Object.freeze({ ...result.skill.parts }), timing: Object.freeze({ ...result.skill.timing }), targeting: Object.freeze({ ...result.skill.targeting }) });
}

export function createSkillSystem(skills = []) {
  const definitions = skills.map(normalizeSkillDefinition);
  const byId = new Map(definitions.map((skill) => [skill.id, skill]));
  return {
    getById: (id) => byId.get(id) || null,
    get: (heroId, kind) => definitions.find((skill) => skill.heroId === heroId && (skill.kind === kind || skill.id.endsWith(`.${kind}`))) || null,
    listHero: (heroId) => definitions.filter((skill) => skill.heroId === heroId),
    listAll: () => definitions.slice(),
    validate: (skill, options) => validateSkillDefinition(skill, options),
    resolveActionPlan({ heroId, kind, actorId, targetIds = [] } = {}) {
      const skill = this.get(heroId, kind);
      if (!skill) return { valid: false, issues: ['skill-not-found'], plan: null };
      const events = [];
      for (const [event, part] of EVENT_PARTS) if (skill.parts[part]) events.push({ event, part, timing: skill.timing });
      return { valid: true, issues: [], plan: { skillId: skill.id, heroId, kind, actorId: actorId || null, targetIds: [...targetIds], targeting: skill.targeting, anchors: skill.anchors || null, timing: skill.timing, effect: skill.effect || null, parts: skill.parts, events } };
    },
  };
}
