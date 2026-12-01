// QA OVERLAY (not a clean build): copy of C:/lt/luc-than-main/dist/battle.html (main 31412d6b build, 2026-11-28)
// with ONLY Hoả Tinh Lân's branch changes injected: runtime authored-hero.js, hoa_tinh_lan battle descriptor,
// AUTHORED_KITS hit counts, SFX cue map, cinematic hook. Written to .qa/battle-overlay.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadAuthoredHeroes, battleDescriptor } from '../scripts/authored-hero-install.mjs';
const WT = 'C:/lt/wt-hoa-tinh-lan';
let s = readFileSync('C:/lt/luc-than-main/dist/battle.html', 'utf8');
const one = (a, b, label) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(label + ' count ' + n); s = s.replace(a, () => b); };

// 1) runtime: replace the text between the descriptor table and performSplusAction with the branch runtime
const ids = s.indexOf('var AUTHORED_HERO_IDS='), idsEnd = s.indexOf(';\n', ids) + 2;
const perf = s.indexOf('async function performSplusAction(actor, action, target) {');
if (ids < 0 || perf < idsEnd) throw new Error('runtime anchors');
s = s.slice(0, idsEnd) + readFileSync(join(WT, 'src/runtime/authored-hero.js'), 'utf8') + '\n' + s.slice(perf);

// 2) descriptor for hoa_tinh_lan inside var AUTHORED_HEROES={...}
const heroes = loadAuthoredHeroes(WT).filter(h => h.hero.slug === 'hoa-tinh-lan');
if (heroes.length !== 1) throw new Error('hero not loaded');
const d = battleDescriptor(heroes[0]);
const tStart = s.indexOf('var AUTHORED_HEROES='), tEnd = s.indexOf(';\n', tStart);
const table = JSON.parse(s.slice(tStart + 'var AUTHORED_HEROES='.length, tEnd));
if (!table.hero_splus_hoa_tinh_lan) throw new Error('no hoa in table');
table.hero_splus_hoa_tinh_lan = d;
s = s.slice(0, tStart) + 'var AUTHORED_HEROES=' + JSON.stringify(table) + s.slice(tEnd);

// 3) kit hit counts (serialized engine)
one('hoa_tinh_lan:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}}', 'hoa_tinh_lan:{basic:{hits:6,area:false},ultimate:{hits:2,area:true}}', 'kits');

// 4) SFX cue map: add the new cues next to the existing ones (every occurrence of the map)
const oldPair = '"hoa-tinh-lan-basic":"hoa-tinh-lan/basic.wav"';
const add = Object.entries(heroes[0].hero.sfx).filter(([k]) => !/^hoa-tinh-lan-(basic|ultimate|hit)$/.test(k)).map(([k, v]) => `"${k}":"${v}"`).join(',');
const n = s.split(oldPair).length - 1; if (!n) throw new Error('sfx map');
s = s.split(oldPair).join(oldPair + ',' + add);

// 5) cinematic hook before units are drawn (same anchor the installer patches)
one('    units.slice().sort((a, b) => {', "    if (typeof drawAuthoredCinematic === 'function') drawAuthoredCinematic(ctx, time);\n    units.slice().sort((a, b) => {", 'hook');
writeFileSync(join(WT, '.qa/battle-overlay.html'), s);
console.log('overlay ok, sfx maps patched:', n, 'hits', JSON.stringify(d.battle.actions.basic.hits), JSON.stringify(d.battle.actions.ultimate.hits));
