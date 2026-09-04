const clone = (value) => JSON.parse(JSON.stringify(value));

export function validateSaveState(save) {
  const issues = [];
  if (!save || typeof save !== 'object' || Array.isArray(save)) issues.push('invalid-object');
  if (save && save.schema && save.schema !== 'hon-viet-save/v2') issues.push('unsupported-schema');
  if (save && !save.schema && Number(save.v) !== 1) issues.push('unsupported-version');
  return { valid: issues.length === 0, issues };
}

export function migrateSaveState(save) {
  const validation = validateSaveState(save);
  if (!validation.valid) return { ok: false, issues: validation.issues, state: null };
  if (save.schema === 'hon-viet-save/v2') return { ok: true, migrated: false, state: clone(save) };
  const source = clone(save);
  const squad = Array.isArray(source.squad) ? source.squad : [];
  const formation = {
    schema: 'hon-viet-formation/v1', team: 'ally',
    members: squad.slice(0, 6).map((member, slot) => ({ heroId: String(member.id || member.heroId), slot, row: member.row || (slot < 3 ? 'front' : 'back') })),
  };
  const state = {
    ...source,
    schema: 'hon-viet-save/v2', v: 2,
    resources: { gold: Math.max(0, Number(source.gold) || 0), gems: Math.max(0, Number(source.gems) || 0), shards: clone(source.shards || {}) },
    formation,
    meta: { ...(source.meta || {}), previousVersion: Number(source.v) || 1, migration: 'v1-to-v2' },
  };
  return { ok: true, migrated: true, state };
}
