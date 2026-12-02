import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { loadAuthoredHeroes } from '../scripts/authored-hero-install.mjs';
import { loadHeroPresentations } from '../scripts/hero-presentation-registry.mjs';

const scales = JSON.parse(readFileSync('src/runtime/authored-alpha-scale.json', 'utf8'));
const heroes = loadAuthoredHeroes(process.cwd()).filter(h => h.hero.battle?.owner !== 'legacy');
const registry = loadHeroPresentations();

async function alphaMedian(base, clip) {
  const heights = [];
  for (const page of clip.pages) {
    const { data, info } = await sharp(join(base, page.file)).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
    const w = clip.cellW, h = clip.cellH, cols = page.cols || clip.cols;
    for (let frame = 0; frame < page.frames; frame++) {
      const x = (frame % cols) * w, y = Math.floor(frame / cols) * h;
      assert.ok(x + w <= info.width && y + h <= info.height);
      const hasAlpha = yy => {
        const start = (y + yy) * info.width + x;
        for (let xx = 0; xx < w; xx++) if (data[start + xx]) return true;
        return false;
      };
      let top = 0, bottom = h - 1;
      while (top < h && !hasAlpha(top)) top++;
      while (bottom >= top && !hasAlpha(bottom)) bottom--;
      assert.ok(bottom >= top, `${base}/${page.file} frame ${frame} empty`);
      heights.push(bottom - top + 1);
    }
  }
  assert.equal(heights.length, clip.frames);
  heights.sort((a,b) => a-b);
  const i = Math.floor(heights.length / 2);
  return heights.length % 2 ? heights[i] : (heights[i-1] + heights[i]) / 2;
}

test('authored hero clip alpha medians match the canonical idle after installed corrections', async () => {
  assert.equal(heroes.length, 55, 'update measurement coverage when the renderer inventory changes');
  assert.deepEqual(Object.keys(scales).sort(), heroes.map(h => h.hero.slug).sort());
  const ref = heroes.find(h => h.hero.slug === 'hoa-tinh-lan');
  const refScale = registry.scales[registry.aliases[ref.hero.slug]];
  const target = await alphaMedian(ref.base, ref.meta.clips.idle) * refScale;
  let count = 0;
  for (const h of heroes) {
    const slug = h.hero.slug, visualScale = registry.scales[registry.aliases[slug]];
    assert.deepEqual(Object.keys(scales[slug]).sort(), Object.keys(h.meta.clips).sort(), `${slug} clip inventory`);
    for (const [key, clip] of Object.entries(h.meta.clips)) {
      const factor = scales[slug][key];
      assert.ok(Number.isFinite(factor) && factor > 0, `${slug}/${key} missing correction`);
      const median = await alphaMedian(h.base, clip);
      const ratio = median * visualScale * factor / target;
      assert.ok(Math.abs(ratio - 1) <= .02, `${slug}/${key}: corrected ratio ${ratio}`);
      count++;
    }
  }
  assert.equal(count, 330);
});
