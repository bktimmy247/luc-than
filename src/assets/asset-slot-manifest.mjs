const KINDS = new Set(['character', 'vfx', 'icon', 'result']);
const STATUSES = new Set(['placeholder', 'unapproved', 'approved']);
const clone = (value) => JSON.parse(JSON.stringify(value));

export function createAssetSlotManifest({ slots = {} } = {}) {
  return { schema: 'hon-viet-asset-slot-manifest/v1', slots: clone(slots) };
}

export function validateAssetSlotManifest(manifest) {
  const issues = [];
  if (manifest?.schema !== 'hon-viet-asset-slot-manifest/v1') issues.push('invalid-schema');
  for (const [slotId, slot] of Object.entries(manifest?.slots || {})) {
    if (!slotId.includes('.')) issues.push(`invalid-slot:${slotId}`);
    if (!KINDS.has(slot?.kind)) issues.push(`invalid-kind:${slotId}`);
    if (!STATUSES.has(slot?.status)) issues.push(`invalid-status:${slotId}`);
    if (!slot?.fallback) issues.push(`missing-fallback:${slotId}`);
    if (slot?.status === 'approved' && !slot.source) issues.push(`approved-without-source:${slotId}`);
    if (slot?.pivot && (slot.pivot.x < 0 || slot.pivot.x > 1 || slot.pivot.y < 0 || slot.pivot.y > 1)) issues.push(`invalid-pivot:${slotId}`);
  }
  return { valid: issues.length === 0, issues };
}

export function resolveAssetSlot(manifest, slotId) {
  const slot = manifest?.slots?.[slotId];
  if (!slot) return { slotId, source: 'missing', approved: false, url: null };
  const approved = slot.status === 'approved' && Boolean(slot.source);
  return { slotId, kind: slot.kind, status: slot.status, approved, source: approved ? 'asset' : 'fallback', url: approved ? slot.source : slot.fallback, logicalSize: slot.logicalSize || null, pivot: slot.pivot || null };
}
