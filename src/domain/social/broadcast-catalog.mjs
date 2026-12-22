// Ke hoach #543 viec 1.2: danh muc that cho loa he thong (may chu doc tu index.html + assets/characters).
// Chi doc, khong doi du lieu game.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { extractCatalogFromRuntimeSource } from '../catalog/extract-catalog.mjs';

const clean = (v, max = 24) => String(v == null ? '' : v).replace(/[<>&"'`\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

function literalAfter(source, marker) {
  const at = source.indexOf(marker);
  if (at < 0) return null;
  const start = source.indexOf('{', at);
  let depth = 0, quote = null;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0) {
      try { return vm.runInNewContext('(' + source.slice(start, i + 1) + ')', {}, { timeout: 200 }); } catch { return null; }
    } }
  }
  return null;
}

export function buildBroadcastCatalog({ root = process.cwd(), indexHtml } = {}) {
  let source = indexHtml;
  if (source == null) { try { source = readFileSync(join(root, 'index.html'), 'utf8'); } catch { source = ''; } }
  const heroes = new Map(); // id -> { name, rarity }
  try {
    const cat = extractCatalogFromRuntimeSource(source);
    for (const [id, h] of Object.entries(cat.heroes || {})) if (h?.name) heroes.set(id, { name: h.name, rarity: String(h.rarity || '').toLowerCase() });
  } catch {}
  const dir = join(root, 'assets/characters');
  if (existsSync(dir)) {
    for (const slug of readdirSync(dir)) {
      try {
        const h = JSON.parse(readFileSync(join(dir, slug, 'hero.json'), 'utf8'));
        if (h?.id && h.host?.name && !heroes.has(h.id)) heroes.set(h.id, { name: h.host.name, rarity: String(h.host.rarity || '').toLowerCase() });
      } catch {}
    }
  }
  const setNames = literalAfter(source, 'const ITEM_SET_NAME=') || {};
  const pieceNames = literalAfter(source, 'const ITEM_PIECE_NAME=') || {};
  const hunt = literalAfter(source, 'const HUNT=') || {};
  const bosses = new Set((hunt.bosses || []).map(b => clean(b.name)).filter(Boolean));
  if (bosses.size) bosses.add('Boss Săn');
  return { heroes, setNames, pieceNames, bosses };
}

export function itemDisplayName(it, catalog) {
  if (!it || typeof it !== 'object') return '';
  const set = catalog.setNames[it.rar], piece = catalog.pieceNames[it.art] || catalog.pieceNames[it.slot];
  return set && piece ? set + ' ' + piece : '';
}

const ITEM_RARITY_FOR_DROP = { legend: 'ssr', epic: 'ss' };
const PRIZE_RE = /^[1-9]\d{0,2} Rương Chí Bảo$/;

// Kiem du lieu su kien theo danh muc that (+ ban luu neu co). Tra { ok, reason }.
export function verifyBroadcastData(event, data, { catalog, save } = {}) {
  const d = data && typeof data === 'object' ? data : {};
  if (!catalog) return { ok: false, reason: 'NO_CATALOG' };
  if (event === 'ssr') {
    if (!catalog.heroes.size) return { ok: false, reason: 'DISABLED' };
    const names = (Array.isArray(d.heroes) ? d.heroes : []).map(n => clean(n, 20)).filter(Boolean);
    if (!names.length || names.length > 10) return { ok: false, reason: 'BAD_DATA' };
    for (const name of names) {
      const ids = [...catalog.heroes].filter(([, h]) => clean(h.name, 20) === name);
      if (!ids.length) return { ok: false, reason: 'UNKNOWN_HERO' };
      const ssr = ids.filter(([, h]) => h.rarity === 'ssr');
      if (!ssr.length) return { ok: false, reason: 'NOT_SSR' };
      if (!save || typeof save !== 'object') return { ok: false, reason: 'NO_SAVE' };
      if (!ssr.some(([id]) => save.heroes?.[id]?.owned === true)) return { ok: false, reason: 'NOT_OWNED' };
    }
    return { ok: true };
  }
  if (event === 'enhance') {
    const lv = Number(d.level);
    if (!Number.isInteger(lv) || lv < 10 || lv > 30) return { ok: false, reason: 'BAD_LEVEL' };
    if (!Object.keys(catalog.setNames).length) return { ok: false, reason: 'DISABLED' };
    const item = clean(d.item);
    if (!save || typeof save !== 'object') return { ok: false, reason: 'NO_SAVE' };
    const inv = Array.isArray(save.inventory) ? save.inventory : [];
    const hit = inv.some(it => Number(it?.lvl) >= lv && clean(itemDisplayName(it, catalog)) === item);
    return hit ? { ok: true } : { ok: false, reason: 'NOT_OWNED' };
  }
  if (event === 'boss_drop') {
    const rar = ITEM_RARITY_FOR_DROP[String(d.rarity || '').toLowerCase()];
    if (!rar || !catalog.bosses.size) return { ok: false, reason: rar ? 'DISABLED' : 'BAD_RARITY' };
    if (!catalog.bosses.has(clean(d.boss))) return { ok: false, reason: 'UNKNOWN_BOSS' };
    const set = catalog.setNames[rar];
    const pieces = new Set(Object.values(catalog.pieceNames));
    const item = clean(d.item);
    if (!set || !item.startsWith(set + ' ') || !pieces.has(item.slice(set.length + 1))) return { ok: false, reason: 'UNKNOWN_ITEM' };
    return { ok: true };
  }
  if (event === 'bbr_jackpot') {
    return PRIZE_RE.test(clean(d.prize, 30)) ? { ok: true } : { ok: false, reason: 'UNKNOWN_PRIZE' };
  }
  return { ok: false, reason: 'BAD_EVENT' };
}
