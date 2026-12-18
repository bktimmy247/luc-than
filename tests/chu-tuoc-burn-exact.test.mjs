// Chu Tước ult burn perf pass (18/12/2026): the per-pixel fire core was sped up (row/column terms hoisted,
// zero rows skipped, blur limited to the non-zero box, buffers reused). Owner rule: the picture must not change.
// These tests run the new functions next to the previous formulas and require bit-identical Float32 output.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const rd = p => readFileSync(new URL(p, root), 'utf8');
const ctx = vm.createContext({Math, Float32Array, Float64Array, Uint8Array, Map, Array, Number});
vm.runInContext(rd('src/runtime/numpy-rng.js') + '\n' + rd('src/runtime/authored-fire.js'), ctx);

// previous formulas (main before 18/12), kept here only as the reference
const SS = (e0, e1, x) => { let t = (x - e0) / (e1 - e0); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
function refGround(W, H, cx, cy, w, t, amt) {
  const flick = ctx.authoredNoise2(Math.floor(t * 15) + 100, 60, 34, W, H), out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x - cx) / w, v = (cy - y) / (w * 0.55), fl = flick[y * W + x], vc = v < 0 ? 0 : v;
    let f = Math.exp(-u * u * 2.2) * Math.exp(-vc * (2.2 + 1.5 * (1 - fl))) * SS(-0.12, 0.05, v) * (0.5 + 0.7 * fl);
    f *= amt; const o = (y * W + x) * 3; out[o] = f; out[o + 1] = f * 0.55 * (0.6 + 0.4 * f); out[o + 2] = f * 0.12;
  }
  return out;
}
function refSmoke(W, H, cx, base, h, w, t, amt, N1, N2) {
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x - cx) / w, v = (base - y) / h, wob = 0.25 * Math.sin(v * 7 - t * 5) + 0.15 * (N2[y * W + x] - 0.5) * 2, vc = v < 0 ? 0 : v;
    const body = Math.exp(-((u - wob * v) ** 2) / (0.25 + 0.6 * vc)) * SS(0, 0.15, v) * (1 - SS(0.7, 1.1, v));
    let a = body * (0.55 + 0.45 * N1[y * W + x]) * amt; a = a < 0 ? 0 : a > 0.85 ? 0.85 : a; out[y * W + x] = a;
  }
  return out;
}
function refBlur(src, W, H, radius) {
  const sigma = radius, r = Math.max(1, Math.ceil(sigma * 3)), k = new Float32Array(2 * r + 1); let ks = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); k[i + r] = v; ks += v; }
  for (let i = 0; i < k.length; i++) k[i] /= ks;
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let i = -r; i <= r; i++) { let xx = x + i; if (xx < 0) xx = 0; if (xx >= W) xx = W - 1; s += k[i + r] * src[y * W + xx]; } tmp[y * W + x] = s; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let i = -r; i <= r; i++) { let yy = y + i; if (yy < 0) yy = 0; if (yy >= H) yy = H - 1; s += k[i + r] * tmp[yy * W + x]; } out[y * W + x] = s; }
  return out;
}
const same = (a, b, what) => { assert.equal(a.length, b.length, what); for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) assert.fail(`${what}: index ${i} ${a[i]} != ${b[i]}`); };

test('ground fire is bit-identical to the previous formula, also into a reused buffer', () => {
  const W = 120, H = 110, buf = new Float32Array(W * H * 3).fill(7);
  for (const [cx, cy, w, t, amt] of [[60, 90, 66, 4.9, 1.7], [64, 52, 38, 6.3, 1.25], [10, 108, 70, 5.1, 0.4]]) {
    same(ctx.authoredGroundFire(W, H, cx, cy, w, t, amt), refGround(W, H, cx, cy, w, t, amt), 'fresh');
    same(ctx.authoredGroundFire(W, H, cx, cy, w, t, amt, buf), refGround(W, H, cx, cy, w, t, amt), 'reused');
  }
});
test('smoke column is bit-identical to the previous formula, also into a reused buffer', () => {
  const W = 120, H = 110, N1 = ctx.authoredNoise2(1, 40, 24, W, H), N2 = ctx.authoredNoise2(2, 90, 50, W, H), buf = new Float32Array(W * H).fill(3);
  for (const [cx, base, h, w, t, amt] of [[64, 80, 144, 24, 5.2, 0.6], [50, 100, 144, 24, 7.9, 0.3]]) {
    same(ctx.authoredSmokeCol(W, H, cx, base, h, w, t, amt, N1, N2), refSmoke(W, H, cx, base, h, w, t, amt, N1, N2), 'fresh');
    same(ctx.authoredSmokeCol(W, H, cx, base, h, w, t, amt, N1, N2, buf), refSmoke(W, H, cx, base, h, w, t, amt, N1, N2), 'reused');
  }
});
test('blur over the non-zero box equals the full-frame blur (sparse, edge-touching and empty maps)', () => {
  const W = 90, H = 80;
  const sparse = new Float32Array(W * H); for (let y = 30; y < 50; y++) for (let x = 40; x < 47; x++) sparse[y * W + x] = (x * 7 + y) % 3 ? 190 : 255;
  const edge = new Float32Array(W * H); for (let y = 0; y < 6; y++) for (let x = W - 4; x < W; x++) edge[y * W + x] = 110;
  for (const m of [sparse, edge, new Float32Array(W * H)]) for (const r of [0.9, 2.2, 1.2 * 1.3]) same(ctx.authoredGaussBlur(m, W, H, r), refBlur(m, W, H, r), 'blur ' + r);
});
test('battle.html carries the same fire/hero runtime text as src/runtime', () => {
  const html = rd('battle.html');
  for (const f of ['authored-fire.js', 'authored-hero.js']) assert.ok(html.includes(rd('src/runtime/' + f)), f + ' embedded verbatim');
});
test('buffer-to-canvas writes give the same bytes as before (reused ImageData, optional scale)', () => {
  const hero = rd('src/runtime/authored-hero.js'), grab = n => { const i = hero.indexOf('function ' + n + '('); return hero.slice(i, hero.indexOf('\n', hero.indexOf('c.putImageData(id,0,0);}', i))); };
  const s = vm.createContext({Math, Uint8ClampedArray});
  vm.runInContext([grab('authoredImageData'), grab('authoredPutRGB'), grab('authoredPutA')].join('\n'), s);
  const canvas = () => { const put = []; const c = {createImageData: (w, h) => ({width: w, height: h, data: new Uint8ClampedArray(w * h * 4)}), putImageData: id => put.push(Uint8Array.from(id.data))}; return {getContext: () => c, put}; };
  const W = 37, H = 23, rgb = new Float32Array(W * H * 3), a = new Float32Array(W * H);
  for (let i = 0; i < rgb.length; i++) rgb[i] = ((i * 7919) % 1300) / 1000 - 0.1;
  for (let i = 0; i < a.length; i++) a[i] = ((i * 104729) % 1400) / 1000 - 0.2;
  const refRGB = src => { const d = new Uint8ClampedArray(W * H * 4); for (let q = 0; q < W * H; q++) { const o = q * 4; d[o] = Math.min(255, Math.max(0, Math.round(src[q * 3] * 255))); d[o + 1] = Math.min(255, Math.max(0, Math.round(src[q * 3 + 1] * 255))); d[o + 2] = Math.min(255, Math.max(0, Math.round(src[q * 3 + 2] * 255))); d[o + 3] = 255; } return Uint8Array.from(d); };
  const refA = (r, g, b, mul) => { const d = new Uint8ClampedArray(W * H * 4); for (let q = 0; q < W * H; q++) { const o = q * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; let al = a[q] * mul; al = al < 0 ? 0 : al > 1 ? 1 : al; d[o + 3] = Math.round(al * 255); } return Uint8Array.from(d); };
  const cv = canvas();
  s.authoredPutRGB(cv, rgb, W, H); s.authoredPutRGB(cv, rgb, W, H, 0.5); s.authoredPutRGB(cv, rgb, W, H, 0.37);
  s.authoredPutA(cv, a, W, H, 30, 20, 15, 0.8); s.authoredPutA(cv, a, W, H, 255, 170, 60, 1.3);
  const scaled = m => rgb.map(v => v * m); // the old code copied into a new Float32Array first
  same(cv.put[0], refRGB(rgb), 'rgb'); same(cv.put[1], refRGB(scaled(0.5)), 'rgb x.5'); same(cv.put[2], refRGB(scaled(0.37)), 'rgb x.37');
  same(cv.put[3], refA(30, 20, 15, 0.8), 'alpha smoke'); same(cv.put[4], refA(255, 170, 60, 1.3), 'alpha occ');
});
