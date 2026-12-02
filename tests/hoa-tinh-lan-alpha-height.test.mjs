import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const dir = 'assets/characters/hoa-tinh-lan';
const meta = JSON.parse(readFileSync(join(dir, 'runtime-meta.json'), 'utf8'));

async function medianAlphaHeight(clip) {
  const heights = [];
  for (const page of clip.pages) {
    const image = sharp(join(dir, page.file)).ensureAlpha();
    const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < page.frames; i++) {
      const x = (i % page.cols) * clip.cellW;
      const y = Math.floor(i / page.cols) * clip.cellH;
      assert.ok(x + clip.cellW <= info.width && y + clip.cellH <= info.height);
      let top = clip.cellH, bottom = -1;
      for (let yy = 0; yy < clip.cellH; yy++) {
        for (let xx = 0; xx < clip.cellW; xx++) {
          if (data[((y + yy) * info.width + x + xx) * info.channels + 3]) {
            top = Math.min(top, yy);
            bottom = Math.max(bottom, yy);
          }
        }
      }
      assert.ok(bottom >= top, `empty frame ${i} in ${page.file}`);
      heights.push(bottom - top + 1);
    }
  }
  assert.equal(heights.length, clip.frames);
  heights.sort((a, b) => a - b);
  const middle = Math.floor(heights.length / 2);
  return heights.length % 2 ? heights[middle] : (heights[middle - 1] + heights[middle]) / 2;
}

test('Hỏa Tinh Lân hit alpha height remains within 2% of idle after per-clip correction', async () => {
  const { idle, hit } = meta.clips;
  // These clips share the same hero, body registration and renderer; those
  // factors cancel. Read every source frame, not precomputed height data.
  const idleHeight = await medianAlphaHeight(idle);
  const hitHeight = await medianAlphaHeight(hit);
  const factors = JSON.parse(readFileSync('src/runtime/authored-alpha-scale.json', 'utf8'))['hoa-tinh-lan'];
  const ratio = hitHeight * factors.hit / (idleHeight * factors.idle);
  assert.ok(Math.abs(ratio - 1) <= 0.02, `corrected hit/idle alpha height ${ratio}`);
  const withoutHitCorrection = hitHeight / (idleHeight * factors.idle);
  assert.ok(Math.abs(withoutHitCorrection - 1) > 0.02, 'the hit regression must fail without its correction');
});
