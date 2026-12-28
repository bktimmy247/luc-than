import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('src/ui/folded/result-v7-head.html');
const lower=css.slice(css.indexOf('/* Lower receipt panels only'));
test('GHD panel styles are restricted to the existing lower reward/tip surface',()=>{
 assert.ok(lower.startsWith('/* Lower receipt panels only'));
 assert.match(lower,/panel-wood\.webp/); assert.match(lower,/wood\.webp/);
 assert.match(lower,/\.irv-rewards \.irv-grid,\s*#integratedResultV6\.irv-v7 \.irv-tips \.irv-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(lower,/\.irv-tip\{[^}]+grid-template-columns:clamp/);
 assert.match(lower,/\.irv-grid:has\(\.irv-loot:nth-child\(3\)\)/);
 assert.match(lower,/overflow-x:hidden/);assert.match(lower,/min-height:44px/);
 // No custom styles for result titles, heroes, MVP plaque, actions, or animation.
 assert.doesNotMatch(lower,/\.rv7-title\s*\{|\.irv-hero(?:-wrap)?\s*\{|\.irv-result\s*\{|\.irv-actions\s*\{|@keyframes|animation:/);
});
test('real existing renderer and hint asset/route map remain the owners',()=>{
 const body=read('src/ui/folded/result-v7-body.html');
 assert.match(body,/const originalShow=window\.__showIntegratedResultV6/);
 for(const token of ['tip-treo-may-d387c489.webp','tip-tang-cap-c94eade3.webp','tip-chieu-mo-ac405e7e.webp','tip-trang-bi-3a695359.webp'])assert.match(body,new RegExp(token.replace('.','\\.')));
 const contract=read('scripts/result-screen-contract-v1.mjs');
 assert.match(contract,/function renderResultRewards\(snap\)/);assert.match(contract,/progress\.rewardDetails/);assert.match(contract,/data-reward-id/);
});
