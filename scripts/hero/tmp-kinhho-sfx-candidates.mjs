import { readFileSync } from 'node:fs';
import { planRole, sectFor, kiemtheCandidates } from './sfx-lib.mjs';
const brief=JSON.parse(readFileSync('C:/lt/briefs/kinh-ho-yeu.json','utf8'));
const skillpack=JSON.parse(readFileSync('C:/Users/Admin/aicoworker/openclaw/workspace-main/knowledge/kiemthe-skillpack/data/skillpack.json','utf8'));
const sect=sectFor(brief,skillpack.phai);
console.log('element',brief.he,'sect',sect);
for(const role of ['basic','basic-hit','ultimate','ultimate-vfx','ultimate-hit']){
 const plan=planRole(role,{have:null,brief,sects:skillpack.phai,skillpack,pixabayIndex:{items:[]}});
 const cands=kiemtheCandidates(skillpack,{sect,role}).slice(0,5).map(x=>({code:x.ma,file:x.file,sect:x.phai}));
 console.log(role,JSON.stringify({plan,cands},null,1));
}
