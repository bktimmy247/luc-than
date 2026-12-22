// Ke hoach #543 viec 1.3 muc 4: dem bao nhieu ban luu that se bi chan neu bat SAVE_SANITY_MODE=enforce.
// CHI DOC. Chi chay khi chu du an cho phep.
// Usage:
//   DATABASE_URL=... node scripts/tools/save-sanity-audit.mjs          (Postgres, SELECT only)
//   node scripts/tools/save-sanity-audit.mjs --file path/to/db.json     (file store)
import { readFileSync } from 'node:fs';
import { buildSaveCatalog, checkSaveSanity } from '../../src/domain/profile/save-sanity.mjs';

const catalog = buildSaveCatalog();
const fileArg = process.argv.indexOf('--file');
let rows = [];
if (fileArg > 0) {
  const raw = JSON.parse(readFileSync(process.argv[fileArg + 1], 'utf8'));
  rows = (raw.saves || []).map(([userId, save]) => ({ user_id: userId, save }));
} else {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) { console.error('Thiếu DATABASE_URL hoặc --file.'); process.exit(2); }
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(url);
  rows = await sql`SELECT user_id, save FROM hv_saves`;
}
const reasons = new Map();
let blocked = 0;
for (const row of rows) {
  const r = checkSaveSanity(row.save, catalog);
  if (r.ok) continue;
  blocked++;
  for (const p of r.problems) {
    const key = p.path.replace(/^heroes\.[^.]+/, 'heroes.*').replace(/\.\d+$/, '.N') + ':' + p.reason;
    reasons.set(key, (reasons.get(key) || 0) + 1);
  }
}
console.log(JSON.stringify({ total: rows.length, blocked, reasons: Object.fromEntries([...reasons].sort((a, b) => b[1] - a[1])) }, null, 2));
