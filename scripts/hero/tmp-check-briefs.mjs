import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { validateBrief } from './scaffold-lib.mjs';
const dir = 'C:/lt/briefs';
let ok = 0;
for (const f of readdirSync(dir).filter(n => n.endsWith('.json')).sort()) {
  try {
    const b = JSON.parse(readFileSync(join(dir, f), 'utf8').replace(/^\uFEFF/, ''));
    const r = validateBrief(b);
    const errs = Array.isArray(r) ? r : (r && r.errors) || [];
    if (errs.length) console.log(`FAIL ${f}: ${errs.slice(0, 3).join(' | ')}`);
    else { ok++; console.log(`OK   ${f}  id=${b.id || b.heroId || '?'}`); }
  } catch (e) { console.log(`ERR  ${f}: ${e.message.slice(0, 160)}`); }
}
console.log(`valid ${ok}`);
