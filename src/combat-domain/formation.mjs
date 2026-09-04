import { isHeroOwned } from './roster-state.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));
const preferredSlots = (member) => member.slot != null ? [Number(member.slot)] : member.row === 'back' ? [3, 4, 5] : [0, 1, 2];

export function validateFormation(formation, roster = null) {
  const members = Array.isArray(formation?.members) ? formation.members : [];
  const issues = [];
  if (members.length > 6) issues.push('over-cap');
  if (new Set(members.map((member) => member.heroId)).size !== members.length) issues.push('duplicate-hero');
  if (new Set(members.map((member) => member.slot)).size !== members.length) issues.push('duplicate-slot');
  if (members.some((member) => !Number.isInteger(member.slot) || member.slot < 0 || member.slot > 5)) issues.push('invalid-slot');
  if (roster && members.some((member) => !isHeroOwned(roster, member.heroId))) issues.push('hero-not-owned');
  return { valid: issues.length === 0, issues };
}

export function normalizeFormation(squad = [], roster = null) {
  const usedHeroes = new Set(), usedSlots = new Set(), members = [];
  for (const raw of squad || []) {
    const heroId = String(raw?.heroId || raw?.id || '');
    if (!heroId || usedHeroes.has(heroId) || (roster && !isHeroOwned(roster, heroId))) continue;
    const slot = preferredSlots(raw).find((candidate) => candidate >= 0 && candidate < 6 && !usedSlots.has(candidate));
    if (slot == null) continue;
    usedHeroes.add(heroId); usedSlots.add(slot);
    members.push({ heroId, slot, row: slot < 3 ? 'front' : 'back' });
  }
  return { schema: 'hon-viet-formation/v1', team: 'ally', members: members.sort((a, b) => a.slot - b.slot) };
}

export function assignFormationSlot(formation, heroId, slot, roster = null) {
  const next = normalizeFormation(formation?.members || formation, roster);
  if (roster && !isHeroOwned(roster, heroId)) return { ok: false, reason: 'hero-not-owned', formation: next };
  if (!Number.isInteger(slot) || slot < 0 || slot > 5) return { ok: false, reason: 'invalid-slot', formation: next };
  const previous = next.members.find((member) => member.heroId === heroId);
  const occupant = next.members.find((member) => member.slot === slot);
  const members = next.members.filter((member) => member.heroId !== heroId && member.heroId !== occupant?.heroId);
  members.push({ heroId, slot, row: slot < 3 ? 'front' : 'back' });
  return { ok: true, formation: { ...next, members: members.sort((a, b) => a.slot - b.slot) }, swapped: previous?.heroId || occupant?.heroId || null };
}

export function formationSnapshot(formation) {
  const normalized = normalizeFormation(formation?.members || formation);
  return { schema: normalized.schema, team: normalized.team, size: normalized.members.length, members: clone(normalized.members) };
}
