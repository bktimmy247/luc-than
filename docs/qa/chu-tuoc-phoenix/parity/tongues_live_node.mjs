// Offline: run the JS authoredTongues on the EXACT live dump inputs (keep, anchors, bh, k, f, amt)
// and report the torso tg-only orange% with the same box as __HV_BURN_DUMP. Also runs k=1-equivalent.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import sharp from 'sharp';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
const ROOT = path.resolve(HERE, '../../../../');
const ctx = { Math, Float32Array, Uint8Array, Uint32Array, Int32Array, BigInt, Map, Array, Number, console };
vm.createContext(ctx);
for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/authored-fire.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).dump || JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const png = Buffer.from(d.keep.split(',')[1], 'base64');
const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, keep = new Float32Array(W * H);
for (let q = 0; q < W * H; q++) keep[q] = data[q * 4 + 3] / 255;
const anchors = d.anchors.map(A => [A.x, A.y, A.ph, A.hot]);
const fBX = d.footOx - d.ox0, fBY = d.footOy - d.oy0, bh = d.bh;
function torso(tg) {
  const cx = Math.round(fBX), cy = Math.round(fBY - 0.55 * bh), h = Math.round(0.18 * bh); let n = 0, o = 0;
  for (let y = cy - h; y < cy + h; y++) for (let x = cx - h; x < cx + h; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const q = (y * W + x) * 3; n++; if (tg[q] * 255 > 160 && tg[q + 1] * 255 > 60 && tg[q + 2] * 255 < 120) o++; }
  return +(o / n * 100).toFixed(2);
}
const run = (label, k) => { const T = ctx.authoredTongues(W, H, anchors, keep, bh, d.f, d.amt, k); console.log(label, 'k', k.toFixed(3), 'torso tg orange%', torso(T.tg)); };
console.log('W,H', W, H, 'bh', bh, 'f', d.f, 'amt', d.amt.toFixed(3), 'foot', fBX.toFixed(1), fBY.toFixed(1));
run('LIVE k', d.k);
run('k=1  ', 1);
// supersample: render at demo scale (1/k), area-downsample back to W x H
{
  const s = 1 / d.k, W2 = Math.ceil(W * s), H2 = Math.ceil(H * s);
  const big = await sharp(png).ensureAlpha().resize(W2, H2, { kernel: 'cubic' }).raw().toBuffer();
  const keep2 = new Float32Array(W2 * H2); for (let q = 0; q < W2 * H2; q++) keep2[q] = big[q * 4 + 3] / 255;
  const an2 = anchors.map(([x, y, ph, hot]) => [x * s, y * s, ph, hot]);
  const T = ctx.authoredTongues(W2, H2, an2, keep2, bh * s, d.f, d.amt, 1);
  const tg = ctx.authoredDownsample3(T.tg, W2, H2, W, H);
  console.log('SUPERSAMPLED s', s.toFixed(3), 'torso tg orange%', torso(tg));
  // same at BIG res (no downsample)
  const cx = Math.round(fBX * s), cy = Math.round((fBY - 0.55 * bh) * s), h = Math.round(0.18 * bh * s); let n = 0, o = 0;
  for (let y = cy - h; y < cy + h; y++) for (let x = cx - h; x < cx + h; x++) { if (x < 0 || y < 0 || x >= W2 || y >= H2) continue; const q = (y * W2 + x) * 3; n++; if (T.tg[q] * 255 > 160 && T.tg[q + 1] * 255 > 60 && T.tg[q + 2] * 255 < 120) o++; }
  console.log('BIG-res (demo scale) torso tg orange%', +(o / n * 100).toFixed(2), 'W2,H2', W2, H2);
  let kc = 0; for (let q = 0; q < W2 * H2; q++) kc += keep2[q]; console.log('keep2 mean', (kc / (W2 * H2)).toFixed(4));
}
