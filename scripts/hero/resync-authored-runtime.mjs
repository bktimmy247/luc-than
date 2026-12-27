// Re-applies the folded authored-hero runtime block in source battle.html (S6 pre-applied fold) from
// src/runtime/authored-hero.js + hero packs, exactly as authored-hero-install's patchAuthoredBattle builds it.
// Usage: node scripts/hero/resync-authored-runtime.mjs [--check]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadAuthoredHeroes, battleDescriptor, patchAuthoredBattle, legacySceneTable } from '../authored-hero-install.mjs';
const root = process.cwd(), MARK = '/* AUTHORED_HERO_RUNTIME_V1 */', END = 'async function performSplusAction(actor, action, target) {';
const file = join(root, 'battle.html'), src = readFileSync(file, 'utf8');
const a = src.indexOf(MARK), b = src.indexOf(END, a);
if (a < 0 || b < 0) throw new Error('fold markers not found');
const heroes = loadAuthoredHeroes(root), descriptors = heroes.map(battleDescriptor);
const timing = JSON.parse(readFileSync(join(root, 'src/runtime/vfx-timing.json'), 'utf8'));
const clock = readFileSync(join(root, 'src/runtime/vfx-clock.js'), 'utf8');
const runtime = `var VFX_TIMING=${JSON.stringify(timing)};\n${clock}\n` + readFileSync(join(root, 'src/runtime/numpy-rng.js'), 'utf8') + '\n' + readFileSync(join(root, 'src/runtime/authored-fire.js'), 'utf8') + '\n' + readFileSync(join(root, 'src/runtime/authored-hero.js'), 'utf8') + '\n' + readFileSync(join(root, 'src/runtime/ult-acting.js'), 'utf8') + '\n' + readFileSync(join(root, 'src/runtime/ult-painters.js'), 'utf8') + '\n' + legacySceneTable(root) + readFileSync(join(root, 'src/runtime/legacy-basic-scene.js'), 'utf8');
const bd = descriptors.filter((_, i) => heroes[i].hero.battle?.owner !== 'legacy');
const scalePath = join(root, 'src/runtime/authored-alpha-scale.json');
if (existsSync(scalePath)) { const sc = JSON.parse(readFileSync(scalePath, 'utf8')); for (const d of bd) for (const k of Object.keys(heroes.find(h => h.hero.slug === d.slug).meta.clips)) d.clips[k].scaleFix = sc[d.slug][k]; }
// Build the fresh block by running the generator on a minimal stub, then splice it in.
// Same template as patchAuthoredBattle (scripts/authored-hero-install.mjs).
void patchAuthoredBattle;
const table = Object.fromEntries(bd.map(d => [d.sourceId, d])), ids = Object.fromEntries(bd.map(d => [d.id, d.sourceId]));
const block = `${MARK}\nvar AUTHORED_HEROES=${JSON.stringify(table)};\nvar AUTHORED_HERO_IDS=${JSON.stringify(ids)};\n${runtime}\n`;
const out = src.slice(0, a) + block + src.slice(b);
if (process.argv.includes('--check')) { console.log(out === src ? 'IN SYNC' : 'STALE'); process.exit(out === src ? 0 : 1); }
writeFileSync(file, out); console.log(out === src ? 'unchanged' : 'battle.html resynced', block.length);
