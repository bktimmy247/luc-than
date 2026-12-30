import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('src/ui/hero-detail-vo-cac.css');
const marker='/* GHD Chi tiết tướng, owner-approved red lacquer shell.';
const end='/* GHD skill popup, owner-approved Sơn mài đỏ.';
const scope='html body #hvHeroDetailRoot[data-vc-layout] dialog.vc-detail-sheet[open][data-sheet-view="attributes"]';
const skin=source.slice(source.indexOf(marker),source.indexOf(end));
test('only Chi tiết attributes sheet gets the new lacquer; exact source/fold sync',()=>{
 assert.ok(skin.startsWith(marker));assert.ok(read('src/ui/folded/core-screen-polish-v1-head.html').includes(source));
 for(const rule of skin.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/(^|\n)\s*([^{}]+)\{/g)){
  const selector=rule[2].trim();if(selector.startsWith('@media'))continue;
  assert.ok(selector.startsWith(scope),selector);
  assert.ok(!selector.includes('[data-sheet-view="skills"]'),selector);
 }
 for(const asset of ['wood.webp','plaque.webp','back.webp','tab-wood.webp','btn-jade.webp'])assert.ok(skin.includes('assets/ui/kit/ghd/'+asset));
 assert.ok(skin.includes('background-color:#45130d!important'));assert.ok(skin.includes('overflow-y:auto!important'));
 assert.ok(skin.includes('min-height:44px!important'));assert.ok(skin.includes('position:sticky!important'));
 assert.ok(skin.includes('prefers-reduced-motion:reduce'));assert.ok(skin.includes('text-transform:none!important'));
});
test('real rendering and interaction owners stay unchanged; skill theme remains separate',()=>{
 for(const p of ['src/ui/hero-detail-tabs.js','src/ui/folded/hero-detail-tabs-body.html']){
  const js=read(p);assert.ok(js.includes("const detailTrigger = feature('Chi tiết', 'details', () => reveal('attributes', null, detailTrigger));"));
  assert.ok(js.includes("['attributes', 'breakthrough', 'bonds', 'mastery'].includes(tabKey)"));
  assert.ok(js.includes("panels.get('attributes').prepend(vcStatTable(heroStats(id)))"));
  assert.ok(js.includes('close.addEventListener(\'click\', () => sheet.close())'));
  assert.ok(js.includes('skillPopupSummary?.remove(); skillPopupSummary = null;'));
 }
 assert.ok(source.slice(source.indexOf(end)).includes('background-color:#41160e!important'));
});
