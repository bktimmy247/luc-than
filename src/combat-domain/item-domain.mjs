import { normalizeInventoryState } from './inventory-state.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));
const integer = (value) => Math.max(0, Math.floor(Number(value) || 0));
const fail = (state, reason, detail = {}) => ({ ok: false, reason, state: normalizeInventoryState(state), ...detail });

export function addItem(state, itemId, quantity = 1) {
  const next = normalizeInventoryState(state);
  if (!itemId || Number(quantity) <= 0) return fail(next, 'invalid-item-quantity', { itemId });
  const delta = integer(quantity);
  next.items[itemId] = (next.items[itemId] || 0) + delta;
  return { ok: true, itemId, delta, state: next };
}

export function spendItem(state, itemId, quantity = 1) {
  const next = normalizeInventoryState(state);
  const cost = integer(quantity);
  if (!itemId || cost <= 0) return fail(next, 'invalid-item-quantity', { itemId });
  if ((next.items[itemId] || 0) < cost) return fail(next, 'insufficient-item', { itemId, required: cost, available: next.items[itemId] || 0 });
  next.items[itemId] -= cost;
  if (next.items[itemId] === 0) delete next.items[itemId];
  return { ok: true, itemId, delta: -cost, state: next };
}

export function hasItem(state, itemId, quantity = 1) {
  const next = normalizeInventoryState(state);
  return Boolean(itemId && (next.items[itemId] || 0) >= integer(quantity));
}

export function mergeItems(state, recipe = {}) {
  const next = normalizeInventoryState(state);
  const inputs = Object.entries(recipe.inputs || {}).map(([itemId, quantity]) => [itemId, integer(quantity)]);
  if (!recipe.output?.itemId || !inputs.length || inputs.some(([, quantity]) => quantity <= 0)) return fail(next, 'invalid-recipe');
  const missing = inputs.find(([itemId, quantity]) => !hasItem(next, itemId, quantity));
  if (missing) return fail(next, 'insufficient-item', { itemId: missing[0], required: missing[1], available: next.items[missing[0]] || 0 });
  for (const [itemId, quantity] of inputs) { next.items[itemId] -= quantity; if (next.items[itemId] === 0) delete next.items[itemId]; }
  const outputId = recipe.output.itemId, outputQuantity = integer(recipe.output.quantity || 1);
  next.items[outputId] = (next.items[outputId] || 0) + outputQuantity;
  return { ok: true, operation: 'merge', consumed: Object.fromEntries(inputs), produced: { itemId: outputId, quantity: outputQuantity }, state: next };
}

export function itemSnapshot(state) {
  const next = normalizeInventoryState(state);
  return { schema: 'hon-viet-item-domain/v1', items: clone(next.items) };
}
