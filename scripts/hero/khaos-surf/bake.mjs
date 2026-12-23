// Bakes the ink sheets of Khaos's basic attack "Cưỡi Mây Quật Bút" and registers them in assets/vfx/khaos/provenance.json.
//   CHROME_PATH=/path/to/chrome node scripts/hero/khaos-surf/bake.mjs
// Fixed seeds: the same browser gives the same drawings. Old vfx-surf-* files are replaced (names carry the content hash).
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = process.cwd(), dir = join(root, 'assets/vfx/khaos'), metaPath = join(dir, 'provenance.json');
const chrome = process.env.CHROME_PATH || ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync);
if (!chrome) throw new Error('set CHROME_PATH');
const sleep = ms => new Promise(r => setTimeout(r, ms)), profile = mkdtempSync(join(tmpdir(), 'khaos-surf-'));
const proc = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
try {
  const active = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(active); i++) await sleep(100);
  const port = readFileSync(active, 'utf8').split('\n')[0];
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).then(r => r.json());
  const ws = new WebSocket(target.webSocketDebuggerUrl), pending = new Map(); let seq = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)(m); pending.delete(m.id); } };
  const evaluate = async expression => { const m = await new Promise(ok => { pending.set(++seq, ok); ws.send(JSON.stringify({ id: seq, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
    if (m.error || m.result.exceptionDetails) throw new Error(JSON.stringify(m.error || m.result.exceptionDetails).slice(0, 600)); return m.result.result.value; };
  await evaluate(readFileSync(new URL('./render.js', import.meta.url), 'utf8'));
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
  for (const f of readdirSync(dir)) if (f.startsWith('vfx-surf-')) rmSync(join(dir, f));
  let decoded = 0, packed = 0;
  for (const name of await evaluate('SHEET_NAMES')) {
    const s = await evaluate(`bakeSheet(${JSON.stringify(name)})`), bytes = Buffer.from(s.b64, 'base64'), sha256 = createHash('sha256').update(bytes).digest('hex'), file = `${name}-${sha256.slice(0, 8)}.webp`;
    writeFileSync(join(dir, file), bytes); decoded += s.atlasWidth * s.atlasHeight * 4; packed += bytes.length;
    meta.clips[name] = { file, frames: s.frames, cols: s.cols, rows: s.rows, cellW: s.cellW, cellH: s.cellH, atlasWidth: s.atlasWidth, atlasHeight: s.atlasHeight, frameMs: s.frameMs, blend: null, pivot: s.pivot, foot: s.foot,
      pxPerBody: s.px, role: 'basic attack Cưỡi Mây Quật Bút (hero.json battle.actions.basic.surf)', generator: 'scripts/hero/khaos-surf/bake.mjs (own renderer, fixed seeds)', sha256, bytes: bytes.length };
    console.log(name, `${s.frames}f ${s.atlasWidth}x${s.atlasHeight}`, (s.atlasWidth * s.atlasHeight * 4 / 1048576).toFixed(1) + ' MiB', (bytes.length / 1024).toFixed(0) + ' KB');
  }
  writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');
  console.log('decoded', (decoded / 1048576).toFixed(1), 'MiB, files', (packed / 1024).toFixed(0), 'KB');
  ws.close();
} finally { proc.kill('SIGKILL'); await sleep(200); rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); }
