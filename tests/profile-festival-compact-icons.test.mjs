import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
test('profile wallet uses canonical resources with live formatted balance in both owners',()=>{
 for(const p of ['src/ui/profile-runtime.js','src/ui/folded/profile-v1-body.html']){
  const wallet=read(p).match(/<div class="hv-pf-wallet">.*?<\/div>/)[0];
  assert.match(wallet,/assets\/items\/materials\/gold\.png" alt="Vàng"> \$\{fmt\(P && P.gold\)\}/);
  assert.match(wallet,/assets\/ui\/festival\/bbr\/gems\.png" alt="Ngọc"> \$\{fmt\(P && P.gems\)\}/);
 }
 for(const p of ['src/ui/profile-screen.css','src/ui/folded/profile-v1-head.html'])assert.match(read(p),/\.hv-pf-wallet-icon\{width:20px;height:20px;object-fit:contain/);
});
test('festival chips and BBR late refresh share canonical assets with dynamic labels',()=>{
 const shell=read('src/ui/festival-runtime.js');
 assert.match(shell,/data-fest-so aria-label="\$\{fmt\(P.so\)\} Sò"><img class="hv-fest-chip-icon" src="assets\/ui\/festival\/bbr\/so.png"/);
 assert.match(shell,/data-fest-gold aria-label="\$\{fmt\(P.gold\)\} Vàng"><img class="hv-fest-chip-icon" src="assets\/items\/materials\/gold.png"/);
 for(const p of ['src/ui/bach-bao-ruong-runtime.js','src/ui/folded/bach-bao-ruong-v1-body.html']){
  const s=read(p);assert.match(s,/const count = \(Number\(P.so\)\|\|0\)\.toLocaleString\('vi-VN'\)/);assert.match(s,/el.setAttribute\('aria-label', count \+ ' Sò'\)/);
 }
 assert.match(read('src/ui/festival-screen.css'),/\.hv-fest-chip-icon\{width:20px;height:20px;object-fit:contain/);
});
test('compact result rule is defeat-only, and shared actions retain hit targets',()=>{
 const s=read('src/ui/folded/result-v7-head.html');
 assert.match(s,/@media \(max-width:360px\)\{\s*#integratedResultV6.irv-v7.irv-defeat .irv-tips/);
 assert.match(s,/@media \(max-width:360px\) and \(max-height:620px\)/);
 assert.match(s,/min-height:44px!important;width:100%!important;min-width:0!important/);
});
