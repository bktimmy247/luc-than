import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// This effect is rendered by battle's readiness profile, not the host's hero
// detail or campaign. Keep the full-size campaign basic effect and hero poses.
const battleOnly = 'assets/characters/linh-dong/ultimate_vfx-atlas.webp';

export function buildBootAtlasIndex(root) {
  const characters = join(root, 'assets/characters');
  const readiness = JSON.parse(readFileSync(join(root, 'battle-readiness-assets.json'), 'utf8'));
  const variants = readiness.filter(row => row.source === battleOnly);
  const desktop = variants.find(row => row.profile === 'desktop')?.src;
  const mobile = variants.find(row => row.profile === 'mobile')?.src;
  if (!desktop || !mobile || ![desktop, mobile].every(src => existsSync(join(root, src)))) {
    throw new Error('Missing Linh Đồng battle ult VFX atlas for boot');
  }
  const bySlug = Object.create(null);
  for (const slug of readdirSync(characters).sort()) {
    const dir = join(characters, slug);
    const manifest = join(dir, 'runtime-meta.json');
    if (!existsSync(manifest)) continue;
    const meta = JSON.parse(readFileSync(manifest, 'utf8'));
    const files = new Set();
    for (const clip of Object.values(meta.clips || {})) {
      if (clip?.file) files.add(clip.file);
      for (const page of clip?.pages || []) if (page?.file) files.add(page.file);
    }
    bySlug[slug] = [...files];
  }
  return { bySlug, battleOnly, desktop, mobile };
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
