import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const root = process.cwd();
const out = join(root, 'dist');
const zipPath = join(root, 'artifacts', 'linh-dong', 'linh-dong-agent-assets-q80-580.zip');
const required = [
  'assets/characters/linh-dong/idle-atlas.webp',
  'assets/characters/linh-dong/run-atlas.webp',
  'assets/characters/linh-dong/hit-atlas.webp',
  'assets/characters/linh-dong/fall-atlas.webp',
  'assets/characters/linh-dong/basic-atlas.webp',
  'assets/characters/linh-dong/ultimate-atlas.webp',
  'assets/characters/linh-dong/skill1_vfx-atlas.webp',
  'assets/characters/linh-dong/ultimate_vfx-atlas.webp',
  'assets/audio/sfx/linh-dong/atk.wav',
  'assets/audio/sfx/linh-dong/ult.wav'
];

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

function canonicalDestination(extractedRoot, file) {
  const rel = relative(extractedRoot, file).replaceAll('\\', '/');
  if (rel.startsWith('assets/')) return join(out, rel);

  const characterMarker = rel.indexOf('characters/linh-dong/');
  if (characterMarker >= 0) {
    return join(out, 'assets', rel.slice(characterMarker));
  }
  const audioMarker = rel.indexOf('audio/sfx/linh-dong/');
  if (audioMarker >= 0) {
    return join(out, 'assets', rel.slice(audioMarker));
  }

  const lower = rel.toLowerCase();
  if (lower.endsWith('package-manifest.json') || lower.endsWith('integration-handoff.md')) {
    return join(out, 'docs', 'linh-dong', rel.split('/').at(-1));
  }
  // Accept a package-root layout as well as the already-normalized assets/ layout.
  // Only known canonical runtime filenames are admitted; raw source frames are not
  // silently treated as runtime atlases.
  const basename = rel.split('/').at(-1);
  const canonicalAtlases = new Set([
    'idle-atlas.webp', 'run-atlas.webp', 'hit-atlas.webp', 'fall-atlas.webp',
    'basic-atlas.webp', 'ultimate-atlas.webp', 'skill1_vfx-atlas.webp', 'ultimate_vfx-atlas.webp',
    'avatar.webp', 'card.webp', 'master.webp', 'avatar-square.png', 'runtime-meta.json', 'ASSET.md'
  ]);
  if (canonicalAtlases.has(basename)) return join(out, 'assets', 'characters', 'linh-dong', basename);
  if (/^(?:atk|ld_atk_sfx)\.(?:wav|ogg)$/i.test(basename)) return join(out, 'assets', 'audio', 'sfx', 'linh-dong', basename.startsWith('ld_') ? basename.replace(/^ld_atk_sfx/i, 'atk') : basename);
  if (/^(?:ult|ld_ult_sfx)\.(?:wav|ogg)$/i.test(basename)) return join(out, 'assets', 'audio', 'sfx', 'linh-dong', basename.startsWith('ld_') ? basename.replace(/^ld_ult_sfx/i, 'ult') : basename);
  return null;
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function installLinhDongPackage() {
  if (!existsSync(zipPath)) {
    throw new Error(`Linh Đồng asset package missing: ${zipPath}`);
  }

  const extractionRoot = mkdtempSync(join(tmpdir(), 'hon-viet-linh-dong-'));
  try {
    const extraction = spawnSync('unzip', ['-q', '-o', zipPath, '-d', extractionRoot], { encoding: 'utf8' });
    if (extraction.error) throw extraction.error;
    if (extraction.status !== 0) {
      // Info-ZIP returns 1 for a warning when a Windows-created archive uses
      // backslashes in entry names. It still extracts the entries, and walk()
      // normalizes those separators before admitting canonical runtime paths.
      const extractedFiles = walk(extractionRoot);
      if (extractedFiles.length === 0) {
        throw new Error(`Linh Đồng ZIP extraction failed (${extraction.status}): ${extraction.stderr || 'no entries extracted'}`);
      }
      console.warn(`Linh Đồng ZIP emitted a non-fatal unzip warning; continuing with ${extractedFiles.length} extracted entries`);
    }
    const packageFiles = walk(extractionRoot);
    const manifest = packageFiles.find(path => path.toLowerCase().endsWith('package-manifest.json'));
    const handoff = packageFiles.find(path => path.toLowerCase().endsWith('integration-handoff.md'));
    if (!manifest || !handoff) {
      throw new Error('Linh Đồng package must contain PACKAGE-MANIFEST.json and INTEGRATION-HANDOFF.md');
    }
    const manifestText = readFileSync(manifest, 'utf8');
    const handoffText = readFileSync(handoff, 'utf8');
    if (!/linh[ _-]?dong|hero_splus_linh_dong/i.test(manifestText) || !/linh[ _-]?dong|hero_splus_linh_dong/i.test(handoffText)) {
      throw new Error('Linh Đồng package manifest/handoff identity check failed');
    }

    let copied = 0;
    for (const source of packageFiles) {
      const destination = canonicalDestination(extractionRoot, source);
      if (!destination) continue;
      const safeDestination = resolve(destination);
      if (!safeDestination.startsWith(resolve(out) + '/')) {
        throw new Error(`Refusing asset path outside dist: ${destination}`);
      }
      mkdirSync(dirname(safeDestination), { recursive: true });
      copyFileSync(source, safeDestination);
      copied += 1;
    }

    const missing = required.filter(path => !existsSync(join(out, path)));
    if (missing.length) {
      throw new Error(`Linh Đồng package did not produce required runtime files: ${missing.join(', ')}`);
    }

    const fingerprint = {
      schema: 'hon-viet-linh-dong-static-fingerprint/v1',
      package: 'artifacts/linh-dong/linh-dong-agent-assets-q80-580.zip',
      manifest: 'docs/linh-dong/PACKAGE-MANIFEST.json',
      handoff: 'docs/linh-dong/INTEGRATION-HANDOFF.md',
      files: Object.fromEntries(required.map(path => [path, {
        bytes: statSync(join(out, path)).size,
        sha256: sha256(join(out, path))
      }]))
    };
    writeFileSync(join(out, 'assets', 'characters', 'linh-dong', 'static-fingerprint.json'), `${JSON.stringify(fingerprint, null, 2)}\n`);
    console.log(`Linh Đồng package installed: ${copied} files; ${required.length} runtime fingerprints recorded`);
    return fingerprint;
  } finally {
    rmSync(extractionRoot, { recursive: true, force: true });
  }
}

installLinhDongPackage();
