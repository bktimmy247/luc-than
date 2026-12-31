import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const marker='/* GHD skill popup, owner-approved Sơn mài đỏ.';
const scope='html body #hvHeroDetailRoot[data-vc-layout] .vc-detail-sheet[open][data-sheet-view="skills"]';
test('one skin applies only to the skill dialog, with existing GHD art and synchronized fold',()=>{
 const src=read('src/ui/hero-detail-vo-cac.css'),fold=read('src/ui/folded/core-screen-polish-v1-head.html');
 assert.ok(fold.includes(src),'folded CSS must contain exact source');
 const added=src.slice(src.indexOf(marker));
 assert.ok(added.startsWith(marker));
 for(const rule of added.matchAll(/(^|\n)\s*([^{}]+)\{/g)){
  const selector=rule[2].trim();
  if(selector.startsWith('@media'))continue;
  assert.ok(selector.includes(scope),selector);
 }
 for(const asset of ['wood.webp','plaque.webp','btn-red.webp'])assert.ok(added.includes('assets/ui/kit/ghd/'+asset));
 assert.ok(added.includes('background-color:#41160e!important'));
 assert.ok(added.includes('overflow-y:auto!important'));assert.ok(added.includes('min-height:0'));
 assert.ok(added.includes('background:none!important;text-shadow:none!important;font:inherit!important'));
 assert.ok(added.includes('aria-pressed="true"'));assert.ok(added.includes('font:700 clamp(16px,4.5vw,19px)'));
});
test('skill popup preserves real skill description and derives cost from original heading',()=>{
 for(const p of ['src/ui/hero-detail-tabs.js','src/ui/folded/hero-detail-tabs-body.html']){
  const src=read(p);
  assert.ok(src.includes('skillPopupSummary?.remove(); skillPopupSummary = null;'));
  assert.ok(src.includes("kind.textContent = labels[target.dataset.skillSlot] || 'Kỹ năng'"));
  assert.ok(src.includes("amount.textContent = cost + ' Nộ'"));
  assert.ok(src.includes('target.prepend(skillPopupSummary)'));
  assert.ok(src.includes('sheet.append(brandBar, sheetHeader, skillChoices, workspace, understood)'));
  const r=src.match(/const cost = name\?\.match\((\/.*?\/)\)\?\.\[1\]/);
  assert.ok(r);const regex=Function('return '+r[1])();
  assert.equal('★ Tuyệt kỹ — Bão Phong Vũ Tiễn · 60 MP'.match(regex)[1],'60');
  assert.equal('✦ Nội tại — Phong Khắc'.match(regex),null);
  assert.equal('⚔ Công thường — Kỹ năng · 10 MP'.match(regex)[1],'10');
 }
});
