// Full torso_orange (fr/add/grade composite, same formula as render_live_inputs.py torso_orange) in JS,
// using the LIVE-mapped-to-demo-scale inputs (live-anchors-demo.json / live-keep-demo.f32), to match Python's 4.16.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import sharp from 'sharp';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
const ROOT = path.resolve(HERE, '../../../../');
const ctx = { Math, Float32Array, Uint8Array, Uint32Array, Int32Array, BigInt, Map, Array, Number, console };
vm.createContext(ctx);
for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/authored-fire.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
const meta = JSON.parse(fs.readFileSync(path.join(HERE, 'live-anchors-demo.json'), 'utf8'));
const W = meta.W, H = meta.H;
const keep = new Float32Array(fs.readFileSync(path.join(HERE, 'live-keep-demo.f32')).buffer.slice(0));
const f = 165, amt = 0.953, n = 0;
const T = ctx.authoredTongues(W, H, meta.anchors, keep, 247, f, amt, 1);
const t = f / 30;
const fl = ctx.authoredGroundFire(W, H, 690, 540 - 2, 165, t + n * 1.7, amt * 1.7);
const fb = ctx.authoredGroundFire(W, H, 690 + 6 * Math.sin(t * 9 + n), 540 - 95, 95, t * 1.3 + n, amt * 1.25);
// py-base.png as the backdrop
const base8 = await sharp(path.join(HERE, 'py-base.png')).raw().toBuffer();
const KN = 0.74, TOP = 0.97, SPAN = TOP - KN;
const out = new Uint8Array(W * H * 3);
for (let q = 0; q < W * H; q++) {
  const o = q * 3;
  for (let c = 0; c < 3; c++) {
    const b = base8[o + c] / 255;
    const frv = b * (1 - 0.3 * T.th[q]) + T.tg[o + c] * 0.5;
    let add = fl[o + c] + fb[o + c] * 0.15 + T.tg[o + c] * 0.35;
    let v = frv + add * (1 - 0.35 * frv);
    if (v > KN) v = KN + (1 - Math.exp(-(v - KN) / SPAN)) * SPAN;
    out[o + c] = Math.round(Math.min(1, Math.max(0, v)) * 255);
  }
}
const cx = 690, cy = Math.trunc(540 - 0.55 * 247), h = Math.trunc(0.18 * 247);
let cnt = 0, orange = 0;
for (let y = cy - h; y < cy + h; y++) for (let x = cx - h; x < cx + h; x++) {
  const q = (y * W + x) * 3; cnt++;
  if (out[q] > 160 && out[q + 1] > 60 && out[q + 2] < 120) orange++;
}
console.log('JS full-composite (LIVE-inputs) torso orange%', +(orange / cnt * 100).toFixed(2));
