import { createWriteStream, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { execFileSync, execSync } from 'node:child_process';

const DRIVE_ID = '1AvfO_rxKifNThdBA9huqr59ER0b0xnvF';
const EXPECTED = 467985249;
const tmp = '/tmp/chan-menh-native-motion';
mkdirSync(tmp, { recursive: true });
mkdirSync('dist', { recursive: true });

function sh(command, options = {}) {
  console.log('+', command);
  return execSync(command, { stdio: 'inherit', ...options });
}

console.log('Preparing libucl runtime...');
try {
  execFileSync('python3', ['-c', 'import ctypes; ctypes.CDLL("libucl.so.1")']);
} catch {
  sh(`rm -rf ${tmp}/ucl && mkdir -p ${tmp}/ucl && cd ${tmp}/ucl && apt-get download libucl1 && dpkg-deb -x libucl1_*.deb root`);
  const lib = execSync(`find ${tmp}/ucl/root -name 'libucl.so.1*' -type f | head -1`, { encoding: 'utf8' }).trim();
  if (!lib) throw new Error('libucl.so.1 not found after package extraction');
  process.env.LD_LIBRARY_PATH = [lib.substring(0, lib.lastIndexOf('/')), process.env.LD_LIBRARY_PATH || ''].filter(Boolean).join(':');
  console.log('LD_LIBRARY_PATH=', process.env.LD_LIBRARY_PATH);
}

const pakPath = `${tmp}/image_3.pak`;
const url = `https://drive.usercontent.google.com/download?id=${DRIVE_ID}&export=download&confirm=t`;
console.log('Downloading owner-supplied image_3.pak...');
const response = await fetch(url, { redirect: 'follow' });
if (!response.ok || !response.body) throw new Error(`Drive download failed: ${response.status}`);
await pipeline(Readable.fromWeb(response.body), createWriteStream(pakPath));
const size = Number(execSync(`stat -c%s "${pakPath}"`, { encoding: 'utf8' }).trim());
console.log('Downloaded bytes:', size);
if (size !== EXPECTED) throw new Error(`image_3.pak size ${size} != ${EXPECTED}`);

const out = `${tmp}/native-actor-motion.json`;
execFileSync('python3', [
  'research-sandbox/extract_actor_motion_reference.py',
  '--pak', pakPath,
  '--contract', 'research-sandbox/native-starter-actor-contract.json',
  '--out', out
], { stdio: 'inherit', env: process.env });

const result = JSON.parse(execSync(`cat "${out}"`, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
if (result.status !== 'DERIVED_FROM_EXACT_NATIVE_SPR') throw new Error('unexpected motion status');
if (result.resource_receipts?.length !== 10) throw new Error('expected 10 verified reference resources');
if (!result.resource_receipts.every(x => x.sha256_match)) throw new Error('one or more SHA checks failed');
if (result.actions.FreeNormalStand.frames !== 80 || result.actions.FreeNormalStand.frames_per_direction !== 10) throw new Error('Stand topology mismatch');
if (result.actions.FreeRun.frames !== 128 || result.actions.FreeRun.frames_per_direction !== 16) throw new Error('Run topology mismatch');

copyFileSync(out, 'dist/native-actor-motion.json');
const standUnique = result.actions.FreeNormalStand.direction_templates.map(d => d.unique_body_frames);
const runUnique = result.actions.FreeRun.direction_templates.map(d => d.unique_body_frames);
writeFileSync('dist/index.html', `<!doctype html><meta charset="utf-8"><title>Chân Mệnh native motion research</title><pre>${JSON.stringify({
  status: result.status,
  verifiedResources: result.resource_receipts.length,
  stand: { frames: 80, fpd: 10, uniqueBodyFramesByDirection: standUnique },
  run: { frames: 128, fpd: 16, uniqueBodyFramesByDirection: runUnique },
  referencePixelsRetained: result.reference_pixels_retained,
  historicalRigRequired: result.historical_rig_required
}, null, 2)}</pre>`);

console.log('Motion research build complete.');
