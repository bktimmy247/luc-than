// Ke hoach #543 viec 1.3: chan ban luu vo ly. Ham thuan, khong dung store.
// Nguyen tac: chi chan dieu KHONG THE xay ra trong game (so am, NaN, kieu sai, tuong khong ton tai,
// cap/sao vuot toi da). Khong chan so lon nhung dat duoc.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { extractCatalogFromRuntimeSource } from '../catalog/extract-catalog.mjs';
import { STARTER_HERO_IDS } from './gift-rewards.mjs';

// Hang so lay tu code game (index.html): levelUpHero "Đã đạt cấp tối đa (30)", starUpHero "sao tối đa (6★)".
export const HERO_MAX_LEVEL = 30;
export const HERO_MAX_STARS = 6;
export const CURRENCY_KEYS = Object.freeze(['gold', 'gems', 'stamina', 'tinh', 'hoat', 'so', 'essence', 'pity', 'summonCount', 'itemSeq']);

export function buildSaveCatalog({ root = process.cwd(), indexHtml } = {}) {
  let source = indexHtml;
  if (source == null) { try { source = readFileSync(join(root, 'index.html'), 'utf8'); } catch { source = ''; } }
  const heroIds = new Set(STARTER_HERO_IDS);
  let chapterCount = 0;
  try {
    const cat = extractCatalogFromRuntimeSource(source);
    Object.keys(cat.heroes || {}).forEach(id => heroIds.add(id));
    (cat.playableIds || []).forEach(id => heroIds.add(id));
    chapterCount = Array.isArray(cat.chapters) ? cat.chapters.length : Object.keys(cat.chapters || {}).length;
  } catch {}
  // Moi id tuong xuat hien trong ban luu mac dinh cua game (defaultPlayer) cung la tuong that.
  for (const m of source.matchAll(/heroes\.([a-z0-9_]+)\.owned=true/g)) heroIds.add(m[1]);
  const dp = source.indexOf('function defaultPlayer');
  if (dp >= 0) for (const m of source.slice(dp, dp + 8000).matchAll(/"([a-z][a-z0-9_]+)"/g)) heroIds.add(m[1]);
  const dir = join(root, 'assets/characters');
  if (existsSync(dir)) for (const slug of readdirSync(dir)) {
    try { const h = JSON.parse(readFileSync(join(dir, slug, 'hero.json'), 'utf8')); if (h?.id) heroIds.add(h.id); } catch {}
  }
  return { heroIds, chapterCount };
}

const isNonNegInt = v => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

export function checkSaveSanity(save, catalog) {
  const problems = [];
  const bad = (path, reason) => problems.push({ path, reason });
  if (!save || typeof save !== 'object' || Array.isArray(save)) return { ok: false, problems: [{ path: '', reason: 'not-object' }] };
  for (const key of CURRENCY_KEYS) {
    if (!(key in save) || save[key] == null) continue;
    if (!isNonNegInt(save[key])) bad(key, typeof save[key] !== 'number' ? 'not-number' : !Number.isFinite(save[key]) ? 'not-finite' : save[key] < 0 ? 'negative' : 'not-integer');
  }
  if ('codes' in save && save.codes != null) {
    if (!Array.isArray(save.codes)) bad('codes', 'not-array');
    else save.codes.forEach((c, i) => { if (typeof c !== 'string') bad(`codes.${i}`, 'not-string'); });
  }
  if (save.heroes != null) {
    if (typeof save.heroes !== 'object' || Array.isArray(save.heroes)) bad('heroes', 'not-object');
    else for (const [id, h] of Object.entries(save.heroes)) {
      if (!h || typeof h !== 'object') { bad(`heroes.${id}`, 'not-object'); continue; }
      if (h.owned !== true) continue;
      if (catalog?.heroIds && !catalog.heroIds.has(id)) bad(`heroes.${id}`, 'unknown-hero');
      if (h.level != null && !(Number.isInteger(h.level) && h.level >= 1 && h.level <= HERO_MAX_LEVEL)) bad(`heroes.${id}.level`, 'out-of-range');
      if (h.stars != null && !(Number.isInteger(h.stars) && h.stars >= 1 && h.stars <= HERO_MAX_STARS)) bad(`heroes.${id}.stars`, 'out-of-range');
    }
  }
  if (save.tower != null && typeof save.tower === 'object') {
    for (const k of ['floor', 'best', 'sigils']) if (save.tower[k] != null && !isNonNegInt(save.tower[k])) bad(`tower.${k}`, 'not-non-negative-integer');
  }
  if (save.clearedChapters != null) {
    if (!Array.isArray(save.clearedChapters)) bad('clearedChapters', 'not-array');
    else {
      save.clearedChapters.forEach((c, i) => { if (!isNonNegInt(c)) bad(`clearedChapters.${i}`, 'not-non-negative-integer'); });
      if (catalog?.chapterCount && new Set(save.clearedChapters).size > catalog.chapterCount) bad('clearedChapters', 'more-than-real-chapters');
    }
  }
  return problems.length ? { ok: false, problems } : { ok: true };
}

// POST /api/profile (viec 1.3 muc 6)
export function checkProfileSanity(body, catalog) {
  const problems = [];
  const bad = (path, reason) => problems.push({ path, reason });
  for (const k of ['power', 'towerBest', 'chapter']) {
    if (body?.[k] == null) continue;
    if (!isNonNegInt(body[k])) bad(k, 'not-non-negative-integer');
  }
  if (catalog?.chapterCount && isNonNegInt(body?.chapter) && body.chapter > catalog.chapterCount) bad('chapter', 'more-than-real-chapters');
  if (body?.squad != null) {
    if (!Array.isArray(body.squad)) bad('squad', 'not-array');
    else {
      if (body.squad.length > 6) bad('squad', 'too-many');
      body.squad.forEach((s, i) => { const id = s && typeof s === 'object' ? s.id : s; if (typeof id !== 'string' || (catalog?.heroIds && !catalog.heroIds.has(id))) bad(`squad.${i}`, 'unknown-hero'); });
    }
  }
  return problems.length ? { ok: false, problems } : { ok: true };
}
