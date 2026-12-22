// Owner 22/12/2026: "các vòng thương đang bị to quá nên vượt mép trên bản web e co nhỏ các vòng lại đảm bảo nhìn thấy
// toàn bộ các vòng". The Long Kỳ Lệnh Chủ ring (ultimate.spearTube) must sit whole inside the screen on every caster slot,
// on wide web windows and on phones, also with the cast's own camera push/zoom at full strength.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../src/runtime/authored-hero.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('function authoredVisibleWorldRect'), src.indexOf('function drawAuthoredSpearTubes'));
const hero = JSON.parse(readFileSync(new URL('../assets/characters/long-ky-lenh-chu/hero.json', import.meta.url), 'utf8'));
const spec = hero.battle.actions.ultimate, st = spec.spearTube;
const WORLD = { width: 1600, height: 870 };
const VIEWS = [[1920, 940, 'desktop'], [1366, 657, 'desktop'], [1280, 720, 'desktop'], [2560, 1080, 'desktop'], [844, 390, 'desktop'], [390, 844, 'portrait']];
const SLOTS = { desktop: [[535, 340], [535, 520], [535, 700], [365, 340], [365, 520], [365, 700]], portrait: [[730, 340], [730, 520], [730, 700], [640, 340], [640, 520], [640, 700]] };

test('Long Ky ultimate rings stay inside the visible screen on every slot and viewport', () => {
  for (const [w, h, kind] of VIEWS) {
    const scale = Math.max(w / WORLD.width, h / WORLD.height);
    const view = { width: w, height: h, scale, offsetX: (w - WORLD.width * scale) / 2, offsetY: (h - WORLD.height * scale) / 2 };
    for (const [x, y] of SLOTS[kind]) {
      const bh = 202 * (kind === 'desktop' ? 0.74 : 0.34) * (0.83 + (y - 290) / 1500);
      const ctx = vm.createContext({ WORLD, view, Math, Number, authoredBodyHeight: () => bh, authoredFacing: () => 1, getUnit: () => ({ x: 1150, y: 520 }) });
      vm.runInContext(body, ctx);
      const o = ctx.authoredSpearTubeOrigin({ x, y, homeAnchor: { x, y } }, st, { spec, targets: ['foe'] });
      const R = (st.fitExtent || 0.49) * o.size, X = (st.fitExtentX || st.fitExtent || 0.49) * o.size, sx = v => v * scale, where = `${w}x${h} slot ${x},${y}`;
      assert.ok(o.k > 0 && o.k <= 1, where + ' shrink factor');
      assert.ok(sx(o.y - R) + view.offsetY >= 0, where + ' top edge');
      assert.ok(sx(o.x - X) + view.offsetX >= 0, where + ' left edge');
      assert.ok(sx(o.x + X) + view.offsetX <= w, where + ' right edge');
      assert.ok(sx(o.y + R) + view.offsetY <= h, where + ' bottom edge');
    }
  }
});

test('Long Ky rings keep their authored size where they already fit', () => {
  const view = { width: 1280, height: 720, scale: 720 / 870, offsetX: (1280 - 1600 * 720 / 870) / 2, offsetY: 0 };
  const bh = 202 * 0.74 * (0.83 + (700 - 290) / 1500);
  const ctx = vm.createContext({ WORLD, view, Math, Number, authoredBodyHeight: () => bh, authoredFacing: () => 1, getUnit: () => ({ x: 1150, y: 520 }) });
  vm.runInContext(body, ctx);
  const o = ctx.authoredSpearTubeOrigin({ x: 535, y: 700, homeAnchor: { x: 535, y: 700 } }, st, { spec, targets: ['foe'] });
  assert.equal(o.k, 1);
  assert.equal(o.size, bh * st.tubeScale);
});

// Owner 22/12/2026 ("vòng thương sau mày làm thành elip ... tao còn gửi hình game mẫu"): the spears stand on an upright
// ellipse, level and parallel. Every spear, in every phase before it leaves, stays inside the reach the fit uses.
test('Long Ky ring is an upright ellipse that stays inside the fitted reach', () => {
  assert.ok(st.ring, 'spearTube.ring is set');
  const ringSrc = src.slice(src.indexOf('function authoredRingSpin'), src.indexOf('function drawAuthoredRingSpear'));
  const ctx = vm.createContext({ Math, Number });
  vm.runInContext(ringSrc, ctx);
  const o = { x: 0, y: 0, size: 300, f: 1 }, info = { spec }, n = spec.hits.length;
  const W = st.ring.wheel ? st.ring.wheel.ms : 0;   // the ellipse starts once the first ring has turned onto it
  const first = spec.hits[0] - st.lead - spec.release - W, last = spec.hits[n - 1] - st.lead - spec.release - W;
  assert.equal(first, st.ring.pull[1], 'the pull-back ends on the first shot');
  const len = (st.ring.r * o.size) * st.ring.len;
  let maxX = 0, maxY = 0;
  for (let t = 0; t <= last; t += 10) for (let i = 0; i < n; i++) {
    const p = ctx.authoredSpearRingPose(info, st, o, t, i);
    maxX = Math.max(maxX, Math.abs(p.x) + len * p.scale / 2);
    maxY = Math.max(maxY, Math.abs(p.y) + len * p.scale * 40 / 100 / 2 * (st.ring.thick || 1));
  }
  assert.ok(maxY <= st.fitExtent * o.size, `vertical reach ${maxY} <= ${st.fitExtent * o.size}`);
  assert.ok(maxX <= st.fitExtentX * o.size, `horizontal reach ${maxX} <= ${st.fitExtentX * o.size}`);
  assert.ok(maxY > 1.6 * (maxX - len / 2), 'taller than wide');
});

// Owner 22/12/2026 ("cái vòng đầu tiên này cũng cần chậm 1 giây", "giảm khoảng nửa 1/3 giây đi", "vòng đầu thì e thêm hiệu ứng hội tụ
// cả tinh tuý ánh sáng vào vòng đầu tiên", then "cái vòng thương thứ nhất đang bị bỏ qua"): before the ellipse there is a round,
// face-on first ring for about a second, inside the same fitted reach, and it hands every spear over to its ellipse place.
test('Long Ky first spear ring plays before the ellipse and hands over smoothly', () => {
  const w = st.ring.wheel;
  assert.ok(w, 'spearTube.ring.wheel is set');
  assert.ok(w.ms >= 800 && w.ms <= 1200, `first ring lasts ${w.ms} ms`);
  const ringSrc = src.slice(src.indexOf('function authoredRingSpin'), src.indexOf('function drawAuthoredRingSpear'));
  const ctx = vm.createContext({ Math, Number });
  vm.runInContext(ringSrc, ctx);
  const n = spec.hits.length, first = spec.hits[0] - st.lead - spec.release;
  assert.ok(first > w.ms, 'no spear leaves before the first ring has turned onto the ellipse');
  for (const f of [1, -1]) {
    const o = { x: 0, y: 0, size: 300, f }, info = { spec }, len = (st.ring.r * o.size) * st.ring.len;
    let maxX = 0, maxY = 0, wideX = 0, wideY = 0;
    for (let t = 0; t < w.ms; t += 10) for (let i = 0; i < n; i++) {
      const p = ctx.authoredSpearWheelPose(info, st, o, t, i), half = len * p.scale / 2, thin = len * p.scale * 40 / 100 / 2 * (st.ring.thick || 1);
      const c = Math.abs(Math.cos(p.rot)), s = Math.abs(Math.sin(p.rot));   // the spear lies along its drawn angle
      maxX = Math.max(maxX, Math.abs(p.x) + half * c + thin * s); maxY = Math.max(maxY, Math.abs(p.y) + half * s + thin * c);
      if (t >= 400 && t <= w.ms - w.turn) { wideX = Math.max(wideX, Math.abs(p.x)); wideY = Math.max(wideY, Math.abs(p.y)); }
    }
    assert.ok(maxY <= st.fitExtent * o.size, `first ring vertical reach ${maxY}`);
    assert.ok(maxX <= st.fitExtentX * o.size, `first ring horizontal reach ${maxX}`);
    assert.ok(Math.abs(wideX - wideY) < 0.05 * wideY, `first ring is round (${wideX} x ${wideY})`);
    for (let i = 0; i < n; i++) {
      const a = ctx.authoredSpearWheelPose(info, st, o, w.ms - 0.001, i), b = ctx.authoredSpearRingPose(info, st, o, 0, i);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.5 && Math.abs(a.rot) < 1e-3 && Math.abs(a.scale - b.scale) < 1e-3, `spear ${i} lands on its ellipse place`);
    }
  }
});
