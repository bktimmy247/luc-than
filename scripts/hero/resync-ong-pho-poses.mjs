// Copies src/runtime/ong-pho-poses.js (atlas map + score) into its fold in battle.html.
// Usage: node scripts/hero/resync-ong-pho-poses.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = process.cwd(), file = join(root, 'battle.html'), html = readFileSync(file, 'utf8');
const runtime = readFileSync(join(root, 'src/runtime/ong-pho-poses.js'), 'utf8');
const open = html.indexOf('/* ONG_PHO_POSES begin'), start = html.indexOf('\n', open) + 1, end = html.indexOf('  /* ONG_PHO_POSES end */', start);
if (open < 0 || end < 0) throw new Error('ONG_PHO_POSES fold markers not found');
const out = html.slice(0, start) + runtime + html.slice(end);
if (process.argv.includes('--check')) { console.log(out === html ? 'IN SYNC' : 'STALE'); process.exit(out === html ? 0 : 1); }
if (out !== html) writeFileSync(file, out);
console.log(out === html ? 'unchanged' : 'battle.html resynced');
