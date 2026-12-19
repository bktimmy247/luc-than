import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Hắc Thị uses a flowing night shelf, not eight spots painted into the frame', () => {
  const css = read('src/ui/shop-screen.css');
  const folded = read('src/ui/folded/shop-runtime-v1-head.html');
  assert.ok(folded.includes(css), 'build fragment matches CSS source');
  assert.match(css, /\.hv-shop-canopy\{[\s\S]*?shop-lacquer-frame\.png/);
  assert.match(css, /\.hv-shop-shelf\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)[^}]*overflow-y:auto/);
  assert.match(css, /@media\(min-width:720px\)\{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css, /\.hv-shop-card \.hv-shop-buy\{[^}]*min-height:44px/);
  const runtime = read('src/ui/folded/shop-runtime-v1-body.html');
  assert.doesNotMatch(runtime, /CARD_[XY]/);
  assert.match(runtime, /data-shop-detail=/);
  assert.match(runtime, /shelf\.scrollTop = previousScroll/);
  assert.match(runtime, /detail\?\.focus\(\{ preventScroll: true \}\)/);
});
