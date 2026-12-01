// RULE (owner, 2026-12-01): every hero avatar uses Tiểu Linh's portrait frame.
// Tiểu Linh's approved portrait is 569x446 px: the idle frame-0 body (527x403) inside a
// transparent frame with 21 px padding, lossless webp, hash file name. This script
// re-frames every other authored hero onto that exact canvas: the trimmed idle frame-0
// body is scaled (never distorted) to fit 527x403, centred horizontally and sitting on
// the same 21 px bottom padding. The source is the full-resolution `detail` atlas when
// the pack ships one (otherwise idle page 0). Tiểu Linh herself is left untouched - she
// IS the reference.
//
// Usage: node scripts/hero-portrait-standard.mjs [--dry] [--only slug,slug]
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

export const PORTRAIT_FRAME = Object.freeze({
  width: 569, height: 446, bodyWidth: 527, bodyHeight: 403, pad: 21,
  reference: 'tieu-linh', referenceFile: 'portrait-5e51851b.webp'
});
const MAX_UPSCALE = 1.6;

const root = process.cwd();
const dir = join(root, 'assets/characters');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const onlyArg = args.find(a => a.startsWith('--only'));
const only = onlyArg ? (onlyArg.split('=')[1] || args[args.indexOf(onlyArg) + 1] || '').split(',').filter(Boolean) : null;
const slugs = only || readdirSync(dir).filter(s => existsSync(join(dir, s, 'hero.json')));

export async function standardPortrait(slugDir) {
  const meta = JSON.parse(readFileSync(join(slugDir, 'runtime-meta.json'), 'utf8'));
  const idle = meta.clips?.idle;
  const src = meta.detail || (idle?.pages?.[0] ? { file: idle.pages[0].file, cellW: idle.cellW, cellH: idle.cellH } : null);
  if (!src) throw new Error(`${slugDir}: no idle or detail atlas`);
  const cell = await sharp(join(slugDir, src.file))
    .extract({ left: 0, top: 0, width: src.cellW, height: src.cellH }).png().toBuffer();
  const trimmed = await sharp(cell).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const tw = trimmed.info.width, th = trimmed.info.height;
  const scale = Math.min(PORTRAIT_FRAME.bodyHeight / th, PORTRAIT_FRAME.bodyWidth / tw);
  const w = Math.max(1, Math.round(tw * scale)), h = Math.max(1, Math.round(th * scale));
  const body = await sharp(trimmed.data).resize(w, h, { kernel: 'lanczos3' }).png().toBuffer();
  const out = await sharp({ create: { width: PORTRAIT_FRAME.width, height: PORTRAIT_FRAME.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: body, left: Math.round((PORTRAIT_FRAME.width - w) / 2), top: PORTRAIT_FRAME.height - PORTRAIT_FRAME.pad - h }])
    .webp({ lossless: true }).toBuffer();
  return { buf: out, source: src.file, sourceCell: `${src.cellW}x${src.cellH}`, trimmed: `${tw}x${th}`, body: `${w}x${h}`, scale: Number(scale.toFixed(3)) };
}

const report = [];
for (const slug of slugs) {
  if (slug === PORTRAIT_FRAME.reference) { report.push({ slug, skipped: 'reference' }); continue; }
  const slugDir = join(dir, slug), heroPath = join(slugDir, 'hero.json');
  const hero = JSON.parse(readFileSync(heroPath, 'utf8'));
  const { buf, ...info } = await standardPortrait(slugDir);
  const name = `portrait-${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`;
  const previous = hero.art?.portrait;
  report.push({ slug, previous, next: `assets/characters/${slug}/${name}`, bytes: buf.length, ...info,
    capped: info.scale > MAX_UPSCALE });
  if (dry) continue;
  for (const old of readdirSync(slugDir)) if (/^portrait-[0-9a-f]{8}\.webp$/.test(old) && old !== name) unlinkSync(join(slugDir, old));
  writeFileSync(join(slugDir, name), buf);
  hero.art = { ...hero.art, portrait: `assets/characters/${slug}/${name}` };
  delete hero.art.landmark;
  writeFileSync(heroPath, JSON.stringify(hero, null, 2) + '\n');
  // The S+ profile module carries its own art.portrait (roster / detail surfaces read it).
  // Some modules are named after an alias (van-phong -> bach-y-van-phong), so replace the
  // previous path in every module instead of guessing the file name.
  const previousFile = String(previous || '').split('/').pop();
  for (const modName of readdirSync(join(root, 'src', 'domain', 'hero'))) {
    if (!modName.endsWith('.mjs')) continue;
    const modPath = join(root, 'src', 'domain', 'hero', modName);
    const src = readFileSync(modPath, 'utf8');
    let next = src;
    if (previousFile && /^portrait-[0-9a-f]{8}\.webp$/.test(previousFile)) {
      next = next.split(`assets/characters/${slug}/${previousFile}`).join(hero.art.portrait);
    }
    next = next.replace(new RegExp(`assets/characters/${slug}/portrait-[0-9a-f]{8}\\.webp`, 'g'), hero.art.portrait);
    if (next !== src) writeFileSync(modPath, next);
  }
}
const capped = report.filter(r => r.capped);
console.log(JSON.stringify({ dry, heroes: report.length, capped: capped.map(c => [c.slug, c.scale]), report }, null, dry ? 1 : 0));
