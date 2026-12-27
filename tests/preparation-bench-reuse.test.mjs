import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const source = read('src/ui/campaign-scene.js');
const start = source.indexOf('function renderPreparationBench(');
const fn = source.slice(start, source.indexOf('function renderPreparationField(',start)).trim();

test('the shipped campaign runtime includes the same bench renderer', () => {
  assert.ok(read('src/ui/folded/afk-chest-runtime-v1-body.html').includes(fn));
});

test('formation edits and element filters reuse the existing cards and update their accessible state', () => {
  let builds = 0, element = 'all';
  const makeCard = id => {
    const attrs = new Map(), classes = new Set(), tick = { textContent: '' }, cap = { textContent: '' };
    return {
      dataset: { sceneHero: id }, attrs, classes, tick, cap, hidden: false,
      querySelector: sel => sel === 'small' ? cap : tick,
      getAttribute: key => attrs.get(key),
      setAttribute: (key, val) => attrs.set(key,val),
      classList: { toggle(name,on) { if(on) classes.add(name); else classes.delete(name); } },
    };
  };
  const bench = {
    dataset: {}, children: [],
    set innerHTML(html) {
      builds++;
      this.children = [...html.matchAll(/data-scene-hero="([^"]+)"/g)].map(match=>makeCard(match[1]));
      assert.equal((html.match(/loading="lazy" decoding="async"/g) || []).length,this.children.length);
    },
    querySelectorAll(key) { return key === '[data-scene-hero]' ? this.children : []; },
  };
  const c = {
    sceneState: { root: { querySelector: key => key === '[data-prep-bench]' ? bench : { dataset: { sceneElement: element } } } },
    DATA: { heroes: { an: { name: 'Bé An', he: 'moc' }, lin: { name: 'Tiểu Linh', he: 'thuy' } } },
    escapeScene: s=>s, portraitSrc: id=>id+'.webp', heroLevel: ()=>3, heroStars: ()=>4,
  };
  const render = runInNewContext(fn + '\nrenderPreparationBench',c);
  render(['an','lin'],[{id:'an'}]);
  const [an,lin] = bench.children;
  assert.equal(an.attrs.get('aria-label'),'Gỡ Bé An');
  assert.equal(an.tick.textContent,'✓');
  assert.equal(lin.cap.textContent,'★★★★ · Cấp 3');
  assert.equal(an.cap.textContent,'★★★★ · Cấp 3');
  element = 'thuy';
  render(['an','lin'],[{id:'lin'}]);
  assert.equal(builds,1);
  assert.equal(bench.children[0],an);
  assert.equal(bench.children[1],lin);
  assert.equal(an.hidden,true);
  assert.equal(lin.hidden,false);
  assert.equal(an.classes.has('is-deployed'),false);
  assert.equal(lin.attrs.get('aria-pressed'),'true');
  assert.equal(lin.cap.textContent,'★★★★ · Cấp 3','selected card keeps the real progression caption');
  assert.equal(lin.tick.textContent,'✓','selection is still visible');
  element = 'all';
  render(['an'],[]);
  assert.equal(builds,2,'a roster change must still rebuild');
  assert.equal(bench.children.length,1);
  assert.equal(bench.children[0].hidden,false);
});

test('next portraits acquire a source only near the scroller; browsers without an observer still load them', () => {
  const makeImage = value => ({ dataset: { benchSrc:value }, isConnected:true });
  const nearby = makeImage('near.webp'), far = makeImage('far.webp');
  const scroller = {};
  const context = images => {
    const bench = { dataset: { rosterKey:'' }, querySelectorAll: key => key.startsWith('img') ? images : [] };
    return { sceneState: { root: { querySelector: sel =>
      sel === '[data-prep-bench]' ? bench : sel === '.cs-prep-scroll' ? scroller : null } }, DATA:{} };
  };
  let io;
  const c = context([nearby, far]);
  c.IntersectionObserver = class {
    constructor(cb, opts) { this.cb = cb; this.opts = opts; this.targets = new Set(); io=this; }
    observe(el) { this.targets.add(el); }
    unobserve(el) { this.targets.delete(el); }
  };
  const render = runInNewContext(fn + '\nrenderPreparationBench',c);
  render([],[]);
  assert.equal(io.opts.root,scroller);
  assert.equal(io.targets.size,2);
  assert.equal(nearby.src,undefined);
  io.cb([{target:nearby,isIntersecting:true},{target:far,isIntersecting:false}]);
  assert.equal(nearby.src,'near.webp');
  assert.equal(nearby.dataset.benchSrc,undefined);
  assert.equal(far.src,undefined);
  assert.equal(io.targets.size,1);
  render([],[]);
  assert.equal(io.targets.size,1,'ordinary rerenders preserve the observer');
  const fallback = makeImage('fallback.webp');
  runInNewContext(fn + '\nrenderPreparationBench([],[])',context([fallback]));
  assert.equal(fallback.src,'fallback.webp');
});
