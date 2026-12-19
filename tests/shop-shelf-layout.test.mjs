import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');

test('Hắc Thị uses one live display item, one checkout, and a horizontal selector', () => {
  const js = read('src/ui/shop-runtime.js');
  const fold = read('src/ui/folded/shop-runtime-v1-body.html');
  for (const body of [js, fold]) {
    assert.equal((body.match(/data-shop-buy disabled/g) || []).length, 1);
    assert.match(body, /class="hv-night-slot"[^>]+data-shop-select/);
    const browse = body.slice(body.indexOf("shelf.addEventListener('click'"), body.indexOf("buy.addEventListener('click'"));
    assert.match(browse, /select\(stock\.find/);
    assert.doesNotMatch(browse, /buyShop\(/);
    assert.match(body, /buyShop\(selected\.k\)/);
    assert.match(body, /if \(shop\.day !== dayNow\(\)\)/);
    assert.match(body, /shelf\.scrollLeft = oldLeft/);
  }
  const css = read('src/ui/shop-screen.css');
  assert.ok(read('src/ui/folded/shop-runtime-v1-head.html').includes(css.trim()));
  assert.match(css, /\[data-scity="night"\][^{]+\{\s*background-image:url\('assets\/ui\/shop\/hac-thi-antique.webp'\)/);
  assert.match(css, /touch-action:pan-x pinch-zoom/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.ok(statSync(file('assets/ui/shop/hac-thi-antique.webp')).size < 110 * 1024);
  assert.ok(statSync(file('assets/ui/shop/hac-thi-jade.webp')).size < 50 * 1024);
});
