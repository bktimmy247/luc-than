import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const source = readFileSync(join(root, 'battle.html'), 'utf8').replace(/\r\n/g, '\n');
const targetPath = join(root, 'dist', 'battle.html');
let target = readFileSync(targetPath, 'utf8').replace(/\r\n/g, '\n');
const start = '  // Bạch Diện Thần Quân — Extreme v6 atlas integration';
const end = '  // v3.13: authored status icon art generated for the Hồn Việt combat HUD.';
const startIndex = source.indexOf(start);
const endIndex = source.indexOf(end, startIndex);
if (startIndex < 0 || endIndex < 0) throw new Error('Bạch Diện v6 source runtime block missing');
const block = source.slice(startIndex, endIndex).trimEnd();
if (!target.includes('function drawBachDienHero(')) {
  const targetEnd = target.indexOf(end);
  if (targetEnd < 0) throw new Error('Bạch Diện v6 insertion marker missing in dist battle');
  target = target.slice(0, targetEnd) + block + '\n\n' + target.slice(targetEnd);
}
if (!target.includes('drawBachDienHero(context,unit,time)')) {
  const old = 'drawLinhDongHero(context,unit,time) || drawThayMoIdleQa';
  if (!target.includes(old)) throw new Error('Bạch Diện draw delegate anchor missing');
  target = target.replace(old, 'drawLinhDongHero(context,unit,time) || drawBachDienHero(context,unit,time) || drawThayMoIdleQa');
}
if (!target.includes('drawBachDienFx(ctx,time);')) {
  const old = 'drawLinhDongFx(ctx,time);';
  if (!target.includes(old)) throw new Error('Bạch Diện VFX draw anchor missing');
  target = target.replace(old, old + '\n    drawBachDienFx(ctx,time);');
}
writeFileSync(targetPath, target, 'utf8');
console.log('Bạch Diện Extreme v6 runtime injected into dist battle');
