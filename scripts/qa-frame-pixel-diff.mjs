// Pixel diff between two PNG frames: % of pixels that differ (any channel > threshold),
// plus a per-band breakdown so a layout change and an art change can be told apart.
// Usage: node scripts/qa-frame-pixel-diff.mjs a.png b.png [--threshold 8]
import sharp from 'sharp';

const [a, b] = process.argv.slice(2);
const thArg = process.argv.indexOf('--threshold');
const TH = thArg > 0 ? Number(process.argv[thArg + 1]) : 8;
if (!a || !b) { console.error('usage: node qa-frame-pixel-diff.mjs a.png b.png'); process.exit(2); }

const load = async p => {
  const img = sharp(p).ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};
const A = await load(a), B = await load(b);
if (A.width !== B.width || A.height !== B.height) {
  console.log(`SIZE DIFF ${A.width}x${A.height} vs ${B.width}x${B.height}`);
  process.exit(1);
}
const { width: W, height: H } = A;
const bands = [
  ['title/header', 0, Math.round(H * 0.14)],
  ['character', Math.round(H * 0.14), Math.round(H * 0.55)],
  ['power+skills', Math.round(H * 0.55), Math.round(H * 0.72)],
  ['stats/upgrade', Math.round(H * 0.72), Math.round(H * 0.86)],
  ['feature menu', Math.round(H * 0.86), H],
];
let diff = 0, maxSeen = 0;
const bandDiff = bands.map(() => 0), bandTotal = bands.map(([, y0, y1]) => (y1 - y0) * W);
for (let y = 0; y < H; y++) {
  const band = bands.findIndex(([, y0, y1]) => y >= y0 && y < y1);
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const d = Math.max(
      Math.abs(A.data[i] - B.data[i]),
      Math.abs(A.data[i + 1] - B.data[i + 1]),
      Math.abs(A.data[i + 2] - B.data[i + 2]),
      Math.abs(A.data[i + 3] - B.data[i + 3]),
    );
    if (d > maxSeen) maxSeen = d;
    if (d > TH) { diff++; if (band >= 0) bandDiff[band]++; }
  }
}
const pct = v => ((v / (W * H)) * 100).toFixed(2) + '%';
console.log(`frame diff: ${pct(diff)} pixels differ (threshold > ${TH}/255), max channel delta ${maxSeen}`);
for (let i = 0; i < bands.length; i++) {
  const p = bandTotal[i] ? ((bandDiff[i] / bandTotal[i]) * 100).toFixed(2) + '%' : 'n/a';
  console.log(`  ${bands[i][0].padEnd(15)} ${p} of that band`);
}
