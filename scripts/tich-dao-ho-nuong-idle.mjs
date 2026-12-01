// Rebuild Tich Dao's authored idle pages, standing pose and avatar from the owner-approved
// Ho Nuong six-state detail atlas (assets/characters/tich-dao/detail-a1213647.webp).
//
// Why: the hero folder keeps its internal id (hero_splus_tich_dao) and its approved battle
// clips (idle/run/basic/ultimate/hit/fall-die, battleScale 1.5, ultimate timings, mist VFX),
// but the portrait/detail idle surfaces still carried the previous character's art through
// idle-authored-*.webp and avatar.webp. Those two artefacts are derived here from the new
// detail atlas with one shared uniform framing: content bbox centred horizontally, foot on
// the cell bottom, so the detail viewport, the campaign idle packs and the roster portrait
// all keep their existing geometry (480x440 cells, 3 columns, 9 frames per page).
//
// Usage: node scripts/tich-dao-ho-nuong-idle.mjs [repoRoot]
import sharp from 'sharp';
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join, resolve} from 'node:path';

const root = resolve(process.argv[2] || '.');
const dir = join(root, 'assets/characters/tich-dao');
const metaPath = join(dir, 'runtime-meta.json');
const CELL_W = 480, CELL_H = 440, PAGE_FRAMES = 9, PAGE_COLS = 3;
const ALPHA_MIN = 8;

const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const round3 = n => Math.round(n * 1000) / 1000;

const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
const detail = meta.detail;
if (!detail?.file) throw new Error('runtime-meta.detail missing');
const frames = detail.frames, cols = detail.cols;
if (detail.cellW !== CELL_W || detail.cellH !== CELL_H) throw new Error('detail cell must be ' + CELL_W + 'x' + CELL_H);
const atlas = join(dir, detail.file);

const {data, info} = await sharp(atlas).ensureAlpha().raw().toBuffer({resolveWithObject:true});
if (info.width !== cols * CELL_W) throw new Error('detail atlas width ' + info.width + ' != cols*cellW');

const cellBuffer = index => {
  const col = index % cols, row = Math.floor(index / cols);
  const out = Buffer.alloc(CELL_W * CELL_H * 4);
  for (let y = 0; y < CELL_H; y++) {
    const src = ((row * CELL_H + y) * info.width + col * CELL_W) * 4;
    data.copy(out, y * CELL_W * 4, src, src + CELL_W * 4);
  }
  return out;
};

// One bbox for the whole loop: every frame is framed identically, so the animation cannot shift.
let x0 = CELL_W, y0 = CELL_H, x1 = -1, y1 = -1;
for (let i = 0; i < frames; i++) {
  const cell = cellBuffer(i);
  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      if (cell[(y * CELL_W + x) * 4 + 3] > ALPHA_MIN) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
}
if (x1 < 0) throw new Error('detail atlas is fully transparent');
const boxW = x1 - x0 + 1, boxH = y1 - y0 + 1;
// Keep the body height every other surface already assumes for this hero (battle clips normalise
// to the same line, presentation.json registers the idle pages with it), so the rerun cannot
// change the drawn stature. The pack's own framing leaves empty rows under the feet; scaling the
// shared content box up to the registered body height puts the feet back on the cell bottom.
const presentation = JSON.parse(readFileSync(join(dir, 'presentation.json'), 'utf8'));
const bodyHeight = presentation.clips['idle-authored-0']?.bodyHeight;
if (!(bodyHeight > 0)) throw new Error('presentation.json must register idle-authored-0.bodyHeight');
const fit = bodyHeight / boxH;
const drawW = Math.round(boxW * fit), drawH = Math.round(boxH * fit);
const offsetX = Math.round((CELL_W - drawW) / 2), offsetY = CELL_H - drawH;

const framed = [];
for (let i = 0; i < frames; i++) {
  let piece = await sharp(cellBuffer(i), {raw:{width:CELL_W, height:CELL_H, channels:4}})
    .extract({left:x0, top:y0, width:boxW, height:boxH})
    .resize(drawW, drawH, {fit:'fill', kernel:'lanczos3'})
    .png()
    .toBuffer();
  let left = offsetX;
  if (drawW > CELL_W) {
    // The content box is a few pixels wider than the legacy cell; trim the empty fringe evenly.
    left = 0;
    piece = await sharp(piece).extract({left:Math.floor((drawW - CELL_W) / 2), top:0, width:CELL_W, height:drawH}).png().toBuffer();
  }
  framed.push(await sharp({create:{width:CELL_W, height:CELL_H, channels:4, background:{r:0, g:0, b:0, alpha:0}}})
    .composite([{input:piece, left, top:offsetY}])
    .png()
    .toBuffer());
}

const idleDurations = meta.idle?.frameDurationsMs;
if (!Array.isArray(idleDurations) || idleDurations.length !== frames) {
  throw new Error('meta.idle.frameDurationsMs must describe ' + frames + ' frames');
}

const pages = Math.ceil(frames / PAGE_FRAMES);
for (let p = 0; p < pages; p++) {
  const slice = framed.slice(p * PAGE_FRAMES, (p + 1) * PAGE_FRAMES);
  const rows = Math.ceil(slice.length / PAGE_COLS);
  // Content-hashed name: /assets is immutable for a year, so a reused name would keep
  // serving the retired Tich Dao art from the player's cache.
  const pageBuf = await sharp({create:{width:PAGE_COLS * CELL_W, height:rows * CELL_H, channels:4, background:{r:0, g:0, b:0, alpha:0}}})
    .composite(slice.map((input, i) => ({input, left:(i % PAGE_COLS) * CELL_W, top:Math.floor(i / PAGE_COLS) * CELL_H})))
    .webp({quality:90, alphaQuality:100, effort:5})
    .toBuffer();
  const pageFile = 'idle-a' + p + '-' + createHash('sha256').update(pageBuf).digest('hex').slice(0, 8) + '.webp';
  writeFileSync(join(dir, pageFile), pageBuf);
  meta.clips['idle-authored-' + p] = {
    file:pageFile, cols:PAGE_COLS, rows, frames:slice.length,
    cellW:CELL_W, cellH:CELL_H,
    durationMs:round3(slice.reduce((sum, _, i) => sum + idleDurations[p * PAGE_FRAMES + i], 0)),
    frameDurationsMs:idleDurations.slice(p * PAGE_FRAMES, (p + 1) * PAGE_FRAMES),
    content:{frameHeightPx:drawH, scale:1}
  };
}
// Drop stale page descriptors from an older, longer pack.
for (const key of Object.keys(meta.clips)) {
  if (key.startsWith('idle-authored-') && Number(key.slice('idle-authored-'.length)) >= pages) delete meta.clips[key];
}

const standingBuf = await sharp(framed[0]).webp({quality:90, alphaQuality:100, effort:5}).toBuffer();
const standingFile = 'standing-' + createHash('sha256').update(standingBuf).digest('hex').slice(0, 8) + '.webp';
writeFileSync(join(dir, standingFile), standingBuf);
const avatarBuf = await sharp(framed[0]).trim({threshold:ALPHA_MIN}).webp({quality:92, alphaQuality:100, effort:5}).toBuffer();
const avatarFile = 'avatar-' + createHash('sha256').update(avatarBuf).digest('hex').slice(0, 8) + '.webp';
writeFileSync(join(dir, avatarFile), avatarBuf);
meta.clips.standing = { ...(meta.clips.standing || {}), file: standingFile };

meta.idleVisual = {
  ...meta.idleVisual,
  schema:'honviet.authored-idle/v1',
  sourcePack:'detail-a1213647.webp — kiemthe-animation-packager 20261127-192239, Hồ Nương labeled idle',
  sourcePackSha256:sha256(atlas),
  frames,
  durationMs:round3(idleDurations.reduce((a, b) => a + b, 0)),
  frameDurationsMs:[...idleDurations],
  pageFrames:PAGE_FRAMES, pages, cols:PAGE_COLS, cellW:CELL_W, cellH:CELL_H, pivot:'bottom-center',
  contentOffset:[Math.max(offsetX, 0), offsetY], contentSize:[Math.min(drawW, CELL_W), drawH],
  avatar:avatarFile, avatarFrame:0, files:Array.from({length:pages},(_,i)=>meta.clips['idle-authored-'+i].file),
  fitPolicy:'one uniform scale of the shared content box into the 480x440 cell, centred horizontally, foot on the cell bottom (440)'
};
delete meta.idleVisual.loop;
delete meta.idleVisual.avatarFileSha256;
delete meta.idleVisual.runtimeArtifactSha256;

const artifacts = {};
for (const file of [standingFile, avatarFile, ...Array.from({length:pages}, (_, i) => meta.clips['idle-authored-' + i].file)]) {
  artifacts[file] = sha256(join(dir, file));
}
meta.idleVisual.runtimeArtifactSha256 = artifacts;
meta.idleVisual.avatarFileSha256 = artifacts[avatarFile];

writeFileSync(metaPath, JSON.stringify(meta, null, 1) + '\n');
console.log('ho-nuong idle: ' + frames + ' frames -> ' + pages + ' page(s); content ' + boxW + 'x' + boxH +
  ' -> ' + drawW + 'x' + drawH + ' at ' + offsetX + ',' + offsetY + '; avatar ' + artifacts[avatarFile].slice(0, 12));
