import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = 'assets/vfx/khiet-dan/';
const clips = JSON.parse(readFileSync(root + 'provenance.json', 'utf8')).clips;
const digest = file => createHash('sha256').update(readFileSync(root + file)).digest('hex');

test('Khiết Đan basic holds uncropped frames while preserving timing', async () => {
  const c = clips['vfx-basic'];
  assert.equal(c.frames, 16); assert.equal(c.frameMs, 60);
  assert.deepEqual(c.sourceFrames, [38,38,38,38,38,38,38,44,51,57,63,70,76,82,82,82]);
  assert.equal(digest(c.file), c.sha256);
  const image = sharp(root + c.file);
  const cell = async i => { const b = await image.clone().extract({ left:(i%8)*c.cellW, top:Math.floor(i/8)*c.cellH, width:c.cellW, height:c.cellH }).ensureAlpha().raw().toBuffer(); for(let j=0;j<b.length;j+=4) if(b[j+3]===0) b.fill(0,j,j+3); return b; };
  const first = await cell(6), last = await cell(13);
  for (let i=0;i<6;i++) assert.deepEqual(await cell(i), first);
  for (let i=14;i<16;i++) assert.deepEqual(await cell(i), last);
});

test('Khiết Đan meteor uses one padded, stable sprite', async () => {
  const c = clips['vfx-ultimate'];
  const impact = clips['vfx-ultimate-impact'];
  assert.equal(impact.blend,'source-over');
  assert.equal(digest(impact.file),impact.sha256);
  const white = await sharp(root+impact.file).ensureAlpha().raw().toBuffer();
  for(let i=0;i<white.length;i+=4) if(white[i+3]) assert.ok(white[i]===white[i+1]&&white[i+1]===white[i+2],'impact is not neutral white');
  assert.equal(c.frames, 1); assert.deepEqual(c.sourceFrames, [30]);
  assert.equal(digest(c.file), c.sha256);
  const { data, info } = await sharp(root + c.file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(let x=0;x<info.width;x++) for(const y of [0,info.height-1]) assert.equal(data[(y*info.width+x)*4+3],0);
  for(let y=0;y<info.height;y++) for(const x of [0,info.width-1]) assert.equal(data[(y*info.width+x)*4+3],0);
});
