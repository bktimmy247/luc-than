#!/usr/bin/env node
// Writes the layered ultimate cues from assets/audio/sfx/_ult-layers/lock.json (built by build-ult-layers.py) into each
// hero.json: one entry per cue appended to battle.actions.ultimate.sfx, and cue -> file in the top-level sfx map.
// Owner 14/12/2026: "Âm gốc + âm miễn phí" then "Làm cả 58 tướng". Existing entries are left exactly as they are; the
// file keeps its own number formatting (e.g. "2.0"), because only the inserted lines are new text.
// Usage: node scripts/hero/apply-ult-layers.mjs [--check]   (--check prints IN SYNC or what differs, exit 1 if stale)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const LOCK = path.join(ROOT, 'assets/audio/sfx/_ult-layers/lock.json');
export const ULT_LAYER_SOURCE = "owner 14/12/2026 'Âm gốc + âm miễn phí' -> 'Làm cả 58 tướng': layered from recorded sounds already in the repo (game + Pixabay), see assets/audio/sfx/_ult-layers";
export const ULT_LAYER_PRIORITY = 0.5;
const LAYER_CUE = /-ult-layer-(boom|follow|strike)$/;

export function entryFor(c) {
  const e = { cue: c.cue, at: c.at, lead: Number(c.lead) || 0 };
  if (c.hit != null) e.hit = c.hit;
  e.priority = ULT_LAYER_PRIORITY;
  e.source = ULT_LAYER_SOURCE;
  return e;
}

// Line LCS so the original text survives wherever the JSON did not change.
function merge(original, before, after) {
  const o = original.split('\n'), a = before.split('\n'), b = after.split('\n');
  if (o.length !== a.length) throw new Error('original and re-serialised line counts differ');
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { out.push(o[i]); i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) out.push(b[j++]);
    else i++;
  }
  return out.join('\n');
}

export function applyHero(text, cues) {
  const hero = JSON.parse(text), before = JSON.stringify(hero, null, 2) + '\n';
  const ult = hero.battle.actions.ultimate;
  ult.sfx = (ult.sfx || []).filter(s => !LAYER_CUE.test(s.cue)).concat(cues.map(entryFor));
  hero.sfx ||= {};
  for (const k of Object.keys(hero.sfx)) if (LAYER_CUE.test(k) && !cues.some(c => c.cue === k)) delete hero.sfx[k];
  for (const c of cues) hero.sfx[c.cue] = c.file;
  return merge(text, before, JSON.stringify(hero, null, 2) + '\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const check = process.argv.includes('--check');
  const lock = JSON.parse(fs.readFileSync(LOCK, 'utf8'));
  const bad = [];
  // Every hero: a slug missing from lock.json (e.g. listed in recipes.json "exclude") loses its layer cues.
  for (const slug of fs.readdirSync(path.join(ROOT, 'assets/characters')).sort()) {
    const f = path.join(ROOT, 'assets/characters', slug, 'hero.json');
    if (!fs.existsSync(f)) continue;
    const text = fs.readFileSync(f, 'utf8'), cues = lock.heroes[slug]?.cues || [];
    if (!cues.length && !/-ult-layer-(boom|follow|strike)"/.test(text)) continue;
    const next = applyHero(text, cues);
    if (next === text) continue;
    if (check) bad.push(slug); else { fs.writeFileSync(f, next); console.log('updated', slug); }
  }
  if (check) { console.log(bad.length ? `STALE: ${bad.join(', ')}` : 'IN SYNC'); process.exit(bad.length ? 1 : 0); }
}
