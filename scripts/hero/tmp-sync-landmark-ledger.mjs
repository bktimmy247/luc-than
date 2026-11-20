// Run ONLY after batch-720.mjs exits. It held a stale in-memory ledger while we visually reviewed portrait grids,
// so manual updates to ledger.json during its execution would be overwritten. This syncs verified reviews after exit.
import { readFileSync, writeFileSync } from 'node:fs';
const lp='C:/lt/packs/_batch720/ledger.json';
const rp='C:/lt/packs/_batch720/landmark-review.json';
const l=JSON.parse(readFileSync(lp,'utf8'));
const r=JSON.parse(readFileSync(rp,'utf8'));
for(const [slug,review] of Object.entries(r)){
  if(review.status!=='PASS')continue;
  const h=l.heroes[slug];
  if(h?.status==='LANDMARK'){
    h.status='PASS';h.step='ready-for-build';h.reason=`portrait landmark ${review.coordinates} reviewed; check PASS`;
    h.updatedAt=new Date().toISOString();
    console.log(`synced ${slug}: PASS`);
  }
}
writeFileSync(lp,JSON.stringify(l,null,1)+'\n','utf8');
