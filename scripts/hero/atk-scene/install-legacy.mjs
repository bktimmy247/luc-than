// node scripts/hero/atk-scene/install-legacy.mjs <slug>... : same job as install.mjs for a hero that still runs on its own battle
// code. Writes the baked files under assets/vfx/<slug>/ and assets/characters/<slug>/basic-scene.json (sheets, seats, markers,
// cues). Then run scripts/hero/resync-authored-runtime.mjs.
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const BAKED = process.env.BAKED, read = f => JSON.parse(readFileSync(f, 'utf8')), sha = b => createHash('sha256').update(b).digest('hex');
const cfg = read('scripts/hero/atk-scene/heroes.json'), sheets = read('scripts/hero/atk-scene/legacy-clips.json');
for (const slug of process.argv.slice(2)) {
  const c = cfg[slug], S = sheets[slug], dir = `assets/vfx/${slug}/`, from = BAKED + slug + '/';
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (/^atk-scene-/.test(f)) rmSync(dir + f);
  const webp = readdirSync(from).find(f => f.endsWith('.webp')), img = readFileSync(from + webp), sc = read(from + 'atk-scene.json'), js = Buffer.from(JSON.stringify(sc)), jf = `atk-scene-${sha(js).slice(0, 8)}.json`;
  writeFileSync(dir + webp, img); writeFileSync(dir + jf, js);
  const { w, h } = sc.atlas, used = new Set(['idle', ...sc.frames.map(f => f[1])]), clips = {};
  for (const k of used) { if (!S.clips[k]) throw new Error(`${slug}: no sheet for ${k}`); clips[k] = S.clips[k]; }
  clips['vfx-atk-scene'] = { frames: 1, cellW: w, cellH: h, pivot: 0, foot: 0, pageFrames: 1, frameMs: 1000, pages: [{ src: dir + webp, frames: 1, cols: 1, rows: 1, atlasWidth: w, atlasHeight: h }] };
  const out = { schema: 'an-ba-dao-legacy-basic-scene/v1', slug, sourceId: S.sourceId, ...(S.cast ? { cast: S.cast } : {}), name: c.name, source: 'owner 24/12/2026: đòn đánh thường mới, vẽ sẵn bằng scripts/hero/atk-scene', generator: 'scripts/hero/atk-scene/bake.mjs (own renderer, fixed seeds)', sha256: { atlas: sha(img), scene: sha(js) },
    battle: { actions: { basic: { clip: 'basic', release: c.release, hits: c.hits, vfxEnd: sc.total, recovery: sc.total,
      scene: { src: dir + jf, vfx: 'vfx-atk-scene', dim: c.dim, shake: c.shake, clips: [...used] }, sfx: c.cues.map(s => ({ cue: s.cue, at: 'hit', ...(s.lead ? { lead: s.lead } : {}), ...(s.hit != null ? { hit: s.hit } : {}) })) } } }, clips };
  writeFileSync(`assets/characters/${slug}/basic-scene.json`, JSON.stringify(out, null, 1) + '\n');
  console.log(slug, webp, jf, Object.keys(clips).join(' '));
}
