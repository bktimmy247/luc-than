// JS authoredTongues on the EXACT inputs Python used in render_live_inputs.py (demo frame scale, k=1).
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
const ROOT = path.resolve(HERE, '../../../../');
const ctx = { Math, Float32Array, Uint8Array, Uint32Array, Int32Array, BigInt, Map, Array, Number, console };
vm.createContext(ctx);
for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/authored-fire.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
const meta = JSON.parse(fs.readFileSync(path.join(HERE, 'live-anchors-demo.json'), 'utf8'));
const W = meta.W, H = meta.H;
const keep = new Float32Array(fs.readFileSync(path.join(HERE, 'live-keep-demo.f32')).buffer.slice(0));
const T = ctx.authoredTongues(W, H, meta.anchors, keep, 247, 165, 0.953, 1);
const cx = 690, cy = Math.trunc(540 - 0.55 * 247), h = Math.trunc(0.18 * 247); let n = 0, o = 0, mx = 0, sum = 0;
for (let y = cy - h; y < cy + h; y++) for (let x = cx - h; x < cx + h; x++) { const q = (y * W + x) * 3; n++; if (T.tg[q] * 255 > 160 && T.tg[q + 1] * 255 > 60 && T.tg[q + 2] * 255 < 120) o++; }
for (let i = 0; i < T.tg.length; i++) { sum += T.tg[i]; if (T.tg[i] > mx) mx = T.tg[i]; }
console.log('JS same-inputs torso tg orange%', +(o / n * 100).toFixed(2), 'tg max', mx.toFixed(3), 'tg mean', (sum / T.tg.length).toFixed(4));
fs.writeFileSync(path.join(HERE, 'js-same-tg.f32'), Buffer.from(T.tg.buffer));
