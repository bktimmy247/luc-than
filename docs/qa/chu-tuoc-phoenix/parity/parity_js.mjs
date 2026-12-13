// JS side of the numeric parity proof. Reproduces the demo fire pipeline from the EXACT
// composited base (py-base.png) + keep mask (py-keep.npy) + anchors (py-meta.json) that Python
// produced, using the ported fire core. Writes js-frame.png + diff heatmap + stats.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(HERE, '../../../../');
// load classic-script fire core + rng into this scope
const load = f => { const code = fs.readFileSync(path.join(root, 'src/runtime', f), 'utf8'); (0, eval)(code); };
// eval in global scope so var/function globals are visible
global.eval(fs.readFileSync(path.join(root, 'src/runtime/numpy-rng.js'), 'utf8'));
global.eval(fs.readFileSync(path.join(root, 'src/runtime/authored-fire.js'), 'utf8'));

function readNpy(p) {
  const b = fs.readFileSync(p);
  const hlen = b.readUInt16LE(8);
  const header = b.slice(10, 10 + hlen).toString('latin1');
  const m = header.match(/'descr':\s*'([^']+)'/); const shape = header.match(/'shape':\s*\(([^)]*)\)/)[1].split(',').map(s => parseInt(s.trim())).filter(x => !isNaN(x));
  const data = b.slice(10 + hlen);
  const n = shape.reduce((a, c) => a * c, 1);
  const f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = data.readFloatLE(i * 4);
  return { data: f, shape };
}
const W = 1280, H = 720;
const meta = JSON.parse(fs.readFileSync(path.join(HERE, 'py-meta.json'), 'utf8'));
const { n, d, f, px, py, bh } = meta; const t = f / 30;
const anchors = meta.anchors;
const keep = readNpy(path.join(HERE, 'py-keep.npy')).data;
const baseRaw = await sharp(path.join(HERE, 'py-base.png')).raw().toBuffer({ resolveWithObject: true });
const fr = new Float32Array(W * H * 3);
for (let i = 0; i < W * H * 3; i++) fr[i] = baseRaw.data[i] / 255;
const N1 = authoredNoise2(1, 40, 24, W, H), N2 = authoredNoise2(2, 90, 50, W, H);
const add = new Float32Array(W * H * 3);
// smoke (normal)
const sa = authoredSm((d - 2) / 10) * (1 - authoredSm((d - 30) / 40));
if (d >= 2) {
  const al = authoredSmokeCol(W, H, px + 10 + 0.5 * d, py - 60, 360, 60, t + n, sa * 0.8, N1, N2);
  for (let q = 0; q < W * H; q++) { const a = al[q], o = q * 3; fr[o] = fr[o] * (1 - a) + 0.17 * a; fr[o + 1] = fr[o + 1] * (1 - a) + 0.11 * a; fr[o + 2] = fr[o + 2] * (1 - a) + 0.08 * a; }
}
const sc_ = authoredSm(d / 6) * (1 - authoredSm((d - 20) / 60));
const b = authoredSm(d / 4) * (1 - authoredSm((d - 14) / 46));
if (sc_ > 0) { const r = authoredRadial(W, H, px, py - 8, 170, 38, [0.50, 0.17, 0.03], 1.4); for (let i = 0; i < add.length; i++) add[i] += r[i] * sc_ * 0.8; }
if (b > 0) {
  const fl = authoredGroundFire(W, H, px, py - 2, 165, t + n * 1.7, b * 1.7);
  const fb = authoredGroundFire(W, H, px + 6 * Math.sin(t * 9 + n), py - 95, 95, t * 1.3 + n, b * 1.25);
  const { tg, th } = authoredTongues(W, H, anchors, keep, bh, f, b, 1);
  for (let q = 0; q < W * H; q++) { const o = q * 3, occ = 1 - 0.3 * th[q];
    fr[o] = fr[o] * occ + tg[o] * 0.5; fr[o + 1] = fr[o + 1] * occ + tg[o + 1] * 0.5; fr[o + 2] = fr[o + 2] * occ + tg[o + 2] * 0.5;
    add[o] += fl[o] + fb[o] * 0.15 + tg[o] * 0.35; add[o + 1] += fl[o + 1] + fb[o + 1] * 0.15 + tg[o + 1] * 0.35; add[o + 2] += fl[o + 2] + fb[o + 2] * 0.15 + tg[o + 2] * 0.35; }
}
const ea = Math.max(b, sc_ * 0.6);
const lay = new Float32Array(W * H * 3);
authoredEmbersGold(W, H, lay, t * 0.8 + n * 0.37, [px - 120, py - 330, px + 120, py], ea * 0.8, [1.0, 0.78, 0.3], 70, 2.2, 1);
for (let i = 0; i < add.length; i++) add[i] += lay[i];
const out = authoredGrade(fr, add, W, H);
const o8 = Buffer.alloc(W * H * 3); for (let i = 0; i < o8.length; i++) o8[i] = Math.round(out[i] * 255);
await sharp(o8, { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(HERE, 'js-frame.png'));
// compare
const pyRaw = await sharp(path.join(HERE, 'py-frame.png')).raw().toBuffer();
let sum = 0, gt10 = 0, gt10any = 0, maxd = 0;
const heat = Buffer.alloc(W * H * 3);
for (let q = 0; q < W * H; q++) {
  let pd = 0, pa = 0;
  for (let c = 0; c < 3; c++) { const dd = Math.abs(o8[q * 3 + c] - pyRaw[q * 3 + c]); sum += dd; pd += dd; if (dd > pa) pa = dd; if (dd > maxd) maxd = dd; }
  if (pd / 3 > 10) gt10++; if (pa > 10) gt10any++;
  const v = Math.min(255, pa * 4); heat[q * 3] = v; heat[q * 3 + 1] = Math.max(0, v - 120); heat[q * 3 + 2] = 0;
}
const mean = sum / (W * H * 3);
await sharp(heat, { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(HERE, 'diff-heatmap.png'));
const stats = { enemy: n, d, frame: f, meanAbsDiff: +mean.toFixed(4), pctPixelsMeanGt10: +(100 * gt10 / (W * H)).toFixed(3), pctPixelsAnyGt10: +(100 * gt10any / (W * H)).toFixed(3), maxChannelDiff: maxd, target: 'meanAbsDiff < 3', pass: mean < 3 };
fs.writeFileSync(path.join(HERE, 'parity-stats.json'), JSON.stringify(stats, null, 2));
console.log(JSON.stringify(stats, null, 2));