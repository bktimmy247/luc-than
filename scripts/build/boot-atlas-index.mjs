import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Compile the exact battle variants shipped with this build, avoiding a
// request per hero (and a readiness-manifest fetch) on the cold boot path.
export function buildBootAtlasIndex(root) {
  const characters = join(root, 'assets/characters');
  const readiness = JSON.parse(readFileSync(join(root, 'battle-readiness-assets.json'), 'utf8'));
  const ready = Object.create(null);
  for (const row of readiness) {
    if (row.source && row.src && ['desktop', 'mobile'].includes(row.profile) && existsSync(join(root, row.src))) {
      (ready[row.source] ||= {})[row.profile] = row.src;
    }
  }
  const bySlug = Object.create(null);
  const idleBySlug = Object.create(null);
  const clipFiles = clip => [clip?.file, ...(clip?.pages || []).map(page => page?.file)].filter(Boolean);
  for (const slug of readdirSync(characters).sort()) {
    const dir = join(characters, slug);
    const manifest = join(dir, 'runtime-meta.json');
    if (!existsSync(manifest)) continue;
    const meta = JSON.parse(readFileSync(manifest, 'utf8'));
    bySlug[slug] = [...new Set(Object.values(meta.clips || {}).flatMap(clipFiles))];
    const idle = [...new Set(clipFiles(meta.clips?.idle))];
    if (idle.length) idleBySlug[slug] = idle;
  }
  return { bySlug, idleBySlug, ready };
}

export function installBootAtlasIndex(root) {
  const dist = join(root, 'dist/index.html');
  const html = readFileSync(dist, 'utf8');
  const anchor = '<script id="hv-team-3d-js">';
  if (!html.includes(anchor)) throw new Error('Boot atlas index: missing team runtime');
  // Escape the HTML script end token even if a malformed asset name contains it.
  const json = JSON.stringify(buildBootAtlasIndex(root)).replaceAll('<', '\\u003c');
  writeFileSync(dist, html.replace(anchor, () => anchor + 'window.HV_BOOT_ATLAS_INDEX=' + json + ';\n'));
}
