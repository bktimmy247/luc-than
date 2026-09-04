const RESOURCE_KEYS = Object.freeze(['gold', 'gems', 'shards', 'dreamEssence', 'spark', 'tinh', 'hoat']);
const clone = (value) => JSON.parse(JSON.stringify(value));
const integer = (value) => Math.max(0, Math.floor(Number(value) || 0));

export function normalizeInventoryState(state = {}) {
  const source = state?.resources && typeof state.resources === 'object' ? state.resources : state;
  const resources = Object.fromEntries(RESOURCE_KEYS.map((key) => [key, integer(source?.[key])]));
  const items = {};
  for (const [itemId, quantity] of Object.entries(state?.items || {})) items[String(itemId)] = integer(quantity);
  return { schema: 'hon-viet-inventory-state/v1', resources, items };
}

const fail = (state, reason, detail = {}) => ({ ok: false, reason, state: normalizeInventoryState(state), ...detail });

export function addResource(state, resource, amount) {
  const next = normalizeInventoryState(state);
  if (!RESOURCE_KEYS.includes(resource)) return fail(next, 'unknown-resource', { resource });
  const delta = integer(amount);
  if (Number(amount) < 0) return fail(next, 'invalid-amount', { resource });
  next.resources[resource] += delta;
  return { ok: true, resource, delta, state: next };
}

export function spendResource(state, resource, amount) {
  const next = normalizeInventoryState(state);
  if (!RESOURCE_KEYS.includes(resource)) return fail(next, 'unknown-resource', { resource });
  const cost = integer(amount);
  if (Number(amount) < 0) return fail(next, 'invalid-amount', { resource });
  if (next.resources[resource] < cost) return fail(next, 'insufficient-resource', { resource, required: cost, available: next.resources[resource] });
  next.resources[resource] -= cost;
  return { ok: true, resource, delta: -cost, state: next };
}

export function spendResourcesAtomically(state, costs = {}) {
  const next = normalizeInventoryState(state);
  const entries = Object.entries(costs).map(([resource, amount]) => [resource, Number(amount)]);
  if (entries.some(([resource, amount]) => !RESOURCE_KEYS.includes(resource) || !Number.isInteger(amount) || amount < 0)) return fail(next, 'invalid-costs');
  const missing = entries.find(([resource, amount]) => next.resources[resource] < amount);
  if (missing) return fail(next, 'insufficient-resource', { resource: missing[0], required: missing[1], available: next.resources[missing[0]] });
  for (const [resource, amount] of entries) next.resources[resource] -= amount;
  return { ok: true, costs: Object.fromEntries(entries), state: next };
}

export function hasResource(state, resource, amount = 1) {
  const next = normalizeInventoryState(state);
  return RESOURCE_KEYS.includes(resource) && next.resources[resource] >= integer(amount);
}

export function inventorySnapshot(state) {
  const next = normalizeInventoryState(state);
  return { schema: next.schema, resources: clone(next.resources), items: clone(next.items) };
}

export { RESOURCE_KEYS };
