import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { LICH_LUYEN_SPOKES, lichSpokeLocked } from '../src/domain/daily/daily-run.mjs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const ui = read('src/ui/daily-runtime.js');
const fold = read('src/ui/folded/daily-runtime-v1-body.html');

function projection(source, chapters) {
  const start = source.indexOf('  function paintLichHall()');
  const end = source.indexOf('  function ensureLichRoot()', start);
  assert.ok(start >= 0 && end > start, 'missing the Sân Đình layout painter');
  const elements = Object.fromEntries(['open','locked','soon','locked-section','gold','gems','stam'].map(k=>[k,{}]));
  const env = { document:{getElementById:()=>({querySelector:s=>elements[s.slice(11,-1)]})}, P:{clearedChapters:chapters,gold:123,gems:456,stamina:12}, LICH_LUYEN_SPOKES, lichSpokeLocked, fmt:String };
  const helpersStart = source.indexOf('  function spokeIcon(');
  assert.ok(helpersStart >= 0 && helpersStart < start);
  vm.runInNewContext(source.slice(helpersStart,end)+'\npaintLichHall();',env);
  const keys = k=>[...(elements[k].innerHTML??'').matchAll(/data-lich-spoke="([^"]+)"/g)].map(x=>x[1]);
  return {open:keys('open'),locked:keys('locked'),soon:keys('soon'),elements};
}
test('LL1/2: initial layout has two playable areas, four gated and five upcoming, with live currencies', ()=>{
  for (const text of [ui,fold]) {
    const p=projection(text,[]);
    assert.deepEqual(p.open,['campaign','train']);
    assert.deepEqual(p.locked,['tower','arena','expedition','hunt']);
    assert.deepEqual(p.soon,['hold','forgegate','abyss','palace','drill']);
    for(const n of [1,2,3])assert.match(p.elements.locked.innerHTML,new RegExp('Vượt Chương '+n));
    assert.equal(p.elements.gold.textContent,'🪙 123');
    assert.match(text,/<details class="hv-lich-soon">/);
    assert.doesNotMatch(text,/var\(--lich-r\)/);
  }
});
test('LL2: progression moves the actual areas, never opens unfinished ones', ()=>{
  assert.deepEqual(projection(ui,[0,1]).open,['campaign','train','tower','expedition']);
  const all=projection(ui,[0,1,2]);
  assert.equal(all.open.length,6);
  assert.equal(all.soon.length,5);
  assert.equal(all.elements['locked-section'].hidden,true);
});
