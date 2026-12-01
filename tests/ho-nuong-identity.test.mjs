// Hồ Nương identity regression (2026-11-28).
// The hero keeps its internal id hero_splus_tich_dao and its approved battle clips, but every
// displayed name, the avatar and the idle portrait/idle must come from the Hồ Nương pack.
// These checks read the real files the UI loads (domain metadata, generated idle pages, the
// built dist), so a later rebuild that silently puts the old art back fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
import {getSplusHero} from '../src/domain/hero/splus-catalog.mjs';
import {rosterPortraitSource, rosterPortraitLandmark} from '../src/domain/hero/roster-portrait.mjs';

const root = process.cwd();
const dir = join(root, 'assets/characters/tich-dao');
const meta = JSON.parse(readFileSync(join(dir, 'runtime-meta.json'), 'utf8'));

const raw = async (file, extract) => {
  let img = sharp(file).ensureAlpha();
  if (extract) img = img.extract(extract);
  return img.raw().toBuffer({resolveWithObject:true});
};

const bbox = (data, width, height) => {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  assert.ok(x1 >= 0, 'frame is empty');
  return {left:x0, top:y0, width:x1 - x0 + 1, height:y1 - y0 + 1};
};

// Same framing regardless of where the character sits in its atlas cell.
const normalised = async (file, extract) => {
  const {data, info} = await raw(file, extract);
  const box = bbox(data, info.width, info.height);
  return sharp(data, {raw:{width:info.width, height:info.height, channels:4}})
    .extract(box).resize(120, 110, {fit:'fill'}).raw().toBuffer();
};

const distance = (a, b) => {
  let sum = 0;
  for (let i = 0; i < a.length; i += 4) {
    const aa = a[i + 3] / 255, ab = b[i + 3] / 255;
    for (let c = 0; c < 3; c++) sum += Math.abs(a[i + c] * aa - b[i + c] * ab);
  }
  return sum / (a.length / 4) / 3;
};

test('Hồ Nương: display identity changed, internal id and battle scale untouched', () => {
  const hero = getSplusHero('tich_dao');
  assert.equal(hero?.id, 'hero_splus_tich_dao');
  assert.equal(hero?.name, 'Hồ Nương');
  assert.equal(hero?.fullName, 'Ảnh Sát Song Kiếm — Hồ Nương');
  assert.equal(meta.clips.idle.file, 'idle-0-fb32721c.webp', 'battle idle clip stays the approved pack');
});

test('Hồ Nương: host installer writes the new name and no legacy one', () => {
  const src = readFileSync(join(root, 'scripts/tich-dao-runtime-v1.mjs'), 'utf8');
  assert.match(src, /displayName:'Hồ Nương'/);
  assert.match(src, /name:'Hồ Nương'/);
  assert.doesNotMatch(src, /Tịch Dao/);
});

test('Hồ Nương: roster portrait is the new idle, not the legacy portrait', () => {
  // The build writes the open-eye cell under a content-hashed name; src keeps a token
  // that installTichDao() replaces with the generated file.
  assert.match(rosterPortraitSource('tich_dao', 'x'), /^(__TICH_DAO_ROSTER_PORTRAIT__|assets\/characters\/tich-dao\/roster-open-eyes-[0-9a-f]{8}\.webp)$/);
  assert.ok(rosterPortraitLandmark('assets/characters/tich-dao/roster-open-eyes-a1b2c3d4.webp'));
});

test('Hồ Nương: idle pages, roster portrait and avatar are painted from the new detail atlas', async () => {
  const {cellW, cellH} = meta.detail;
  const detailFrame = i => ({left:(i % meta.detail.cols) * cellW, top:Math.floor(i / meta.detail.cols) * cellH, width:cellW, height:cellH});
  const reference = await normalised(join(dir, meta.detail.file), detailFrame(0));

  assert.equal(meta.idleVisual.pages, Math.ceil(meta.idle.frames / meta.idleVisual.pageFrames));
  assert.equal(meta.idleVisual.cellW, cellW);
  assert.equal(meta.idleVisual.cellH, cellH);

  // idle-authored-0 frame 0 is the roster/detail idle frame; it must be the same drawing.
  const idlePage = await normalised(join(dir, meta.clips['idle-authored-0'].file), {left:0, top:0, width:cellW, height:cellH});
  assert.ok(distance(idlePage, reference) < 12, 'idle page frame 0 must match the approved Hồ Nương detail frame');

  const avatar = await normalised(join(dir, meta.idleVisual.avatar));
  assert.ok(distance(avatar, reference) < 12, 'avatar must be cut from the approved Hồ Nương detail frame');

  // Every page the detail viewer requests must exist and carry the declared frame count.
  for (let p = 0; p < meta.idleVisual.pages; p++) {
    const clip = meta.clips['idle-authored-' + p];
    assert.ok(clip, 'clip descriptor for page ' + p);
    const file = join(dir, clip.file);
    assert.ok(existsSync(file), file);
    const info = await sharp(file).metadata();
    assert.equal(info.width, clip.cols * cellW);
    assert.equal(info.height, clip.rows * cellH);
    assert.equal(clip.cellW, cellW);
    assert.equal(clip.cellH, cellH);
  }

  // Foot line: the framed cell keeps the character standing on the cell bottom.
  const {data, info} = await raw(join(dir, meta.clips['idle-authored-0'].file), {left:0, top:0, width:cellW, height:cellH});
  const box = bbox(data, info.width, info.height);
  assert.ok(box.top + box.height >= cellH - 2, 'character must stand on the cell bottom, got ' + (box.top + box.height));
});

test('Hồ Nương: built dist serves the new name and regenerated roster portrait', async t => {
  const dist = join(root, 'dist');
  const html = join(dist, 'index.html');
  if (!existsSync(html)) return t.skip('dist not built');
  const page = readFileSync(html, 'utf8');
  assert.match(page, /tich_dao:\{slug:'tich-dao',displayName:'Hồ Nương'/);
  assert.match(page, /name:'Hồ Nương',role:'Ảnh Sát Song Kiếm'/);
  // Chỉ DỮ LIỆU hiển thị phải mang tên mới: tên cũ không được còn là chuỗi literal nào
  // (comment kỹ thuật vẫn nhắc "Tịch Dao" khi nói về khung chi tiết chuẩn).
  assert.doesNotMatch(page, /(['\"])Tịch Dao\1/);
  const detailRuntime = page.match(/function startTichDaoDetailIdle/);
  assert.ok(detailRuntime, 'detail idle runtime installed');
  assert.match(page, /meta\.files&&meta\.files\[page\]/);

  const rosterDir = join(dist, 'assets/characters/tich-dao');
  const builtName = readdirSync(rosterDir).find(f => /^roster-open-eyes-[0-9a-f]{8}\.webp$/.test(f));
  assert.ok(builtName, 'build regenerates the roster portrait under a content-hashed name');
  const built = join(rosterDir, builtName);
  const a = await normalised(built);
  const b = await normalised(join(dir, meta.clips['idle-authored-0'].file), {left:0, top:0, width:meta.detail.cellW, height:meta.detail.cellH});
  assert.ok(distance(a, b) < 8, 'dist roster portrait must be the Hồ Nương idle frame, not the legacy art');

  const campaign = join(dist, 'assets/characters/tich-dao/campaign', meta.clips['idle-authored-0'].file);
  assert.ok(existsSync(campaign), 'campaign idle pack rebuilt');
  const campaignInfo = await sharp(campaign).metadata();
  assert.equal(campaignInfo.width, 720, 'campaign page = 3 columns of 240px');
});
