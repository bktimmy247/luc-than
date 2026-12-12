// Proof recorder: Chu Tước Hoả Thần phoenix-sweep ultimate in the real battle page (dist build).
// node docs/qa/chu-tuoc-phoenix/record.mjs <outDir>   (needs `npm run build`; Chrome via CHROME_PATH or default)
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
// args: <outDir> [enemyCount=4] [tag=''] [video=1]
const OUT = resolve(process.argv[2] || 'docs/qa/chu-tuoc-phoenix/out');
const NE = Number(process.argv[3] || 4), TAG = process.argv[4] || '', VIDEO = process.argv[5] !== '0'; mkdirSync(OUT, { recursive: true });
const FR = join(OUT, '_frames'); rmSync(FR, { recursive: true, force: true }); mkdirSync(FR);
const PORT = 18547, DBG = 9447, sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const FFMPEG = existsSync('C:/ffmpeg/bin/ffmpeg.exe') ? 'C:/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg';
const server = spawn('python', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist'], { stdio: 'ignore' });
const profile = join(OUT, '_profile');
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
let ws, id = 0; const pending = new Map(), listeners = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression, awaitPromise = true) => { const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
const report = { frames: 0 };
try {
  let list; for (let n = 0; n < 60 && !list; n++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json(); } catch {} }
  ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } else listeners.forEach(f => f(d)); };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const P = (sid, slot) => ({ id: 'p-' + slot, sourceId: sid, team: 'player', slot }), E = (sid, slot) => ({ id: 'e-' + slot, sourceId: sid, team: 'enemy', slot });
  const FOES = ['khaos', 'hero_splus_kim_o_chien_than', 'hero_splus_bach_ho_sat_than', 'hero_splus_tam_lo_hong_nu', 'hero_splus_chuc_long_hoa_dong'], SLOTS = [0, 1, 2, 4, 3];
  const cfg = { heroes: [P('hero_splus_chu_tuoc_hoa_than', 0), P('khaos', 1), ...FOES.slice(0, NE).map((f, k) => E(f, SLOTS[k]))], timingScale: 1 };
  await ev(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/battle.html?qaPhase01=1` });
  await sleep(3000);
  await ev(`new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits?.().length>=2){clearInterval(t);r(1)}},100)})`);
  await ev(`window.__vErr=[];addEventListener('error',e=>__vErr.push((e.message||'')+' @@ '+((e.error&&e.error.stack)||'').split('\\n').slice(0,4).join(' | ')));document.getElementById('startBattle')?.click();1`);
  await sleep(3000);
  const frames = [];
  listeners.push(d => { if (d.method === 'Page.screencastFrame') { frames.push({ data: d.params.data, ts: d.params.metadata.timestamp }); send('Page.screencastFrameAck', { sessionId: d.params.sessionId }).catch(() => {}); } });
  await ev(`window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];1`);
  await send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
  await sleep(300);
  const pageNow0 = await ev('performance.now()'), wall0 = Date.now() / 1000;
  const actor = await ev(`(__HON_VIET__.getUnits().find(u=>String(u.sourceId).includes('chu_tuoc'))||{}).id`);
  report.actor = actor;
  await ev(`void(window.__f=__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(actor)},'ultimate'));1`, false);
  let shot = false; const t0 = Date.now();
  while (Date.now() - t0 < 9000) {
    await sleep(5);
    if (!report.d20Shot) { const bl0 = JSON.parse(await ev("JSON.stringify(window.__HV_SWEEP_BURNS?.()||[])") || '[]'); const e0 = bl0.find(x => x.id === 'e-0'); if (e0) { await ev('window.__HV_BURN_FREEZE_D=20;1'); await sleep(450); } const bl = e0 ? JSON.parse(await ev("JSON.stringify(window.__HV_SWEEP_BURNS?.()||[])") || '[]') : []; const b0 = bl.find(x => x.id === 'e-0' && x.dbg && x.dbg.d === 20); if (b0) { const s3 = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, (TAG || 'ult') + '-d20.png'), Buffer.from(s3.data, 'base64')); report.d20 = bl; report.d20Shot = true; report.dump = JSON.parse(await ev("JSON.stringify(window.__HV_BURN_DUMP?.())") || 'null'); writeFileSync(join(OUT, (TAG || 'ult') + '-dump.json'), JSON.stringify(report.dump)); await ev('window.__HV_BURN_FREEZE_D=null;1'); } else if (e0) { await ev('window.__HV_BURN_FREEZE_D=null;1'); } }
    if (!report.burnShot) { const n = await ev(`(window.__HV_VFX_TIMING_PROOF||[]).filter(x=>x.marker==='sweep-hit').length`); if (n >= NE) { await sleep(700); report.burnList = await ev("JSON.stringify(window.__HV_SWEEP_BURNS?.())"); const s2 = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, TAG ? TAG + '-burn.png' : 'ult-burn.png'), Buffer.from(s2.data, 'base64')); report.burnShot = true;
      const iso = await ev('JSON.stringify(window.__HV_BURN_ISOLATE?.()||[])'); report.isolate = JSON.parse(iso).map(x => ({ id: x.id, anchors: x.anchors, amt: x.amt, w: x.w, h: x.h }));
      for (const x of JSON.parse(iso)) writeFileSync(join(OUT, (TAG || 'ult') + '-iso-' + x.id + '.png'), Buffer.from(x.png.split(',')[1], 'base64')); } }
    if (!shot) { const n = await ev(`(window.__HV_VFX_TIMING_PROOF||[]).filter(x=>x.marker==='sweep-hit').length`); if (n >= Math.max(1, Math.ceil(NE / 2))) { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(OUT, TAG ? TAG + '-mid.png' : 'ult-sweep.png'), Buffer.from(s.data, 'base64')); shot = true; } }
  }
  await send('Page.stopScreencast').catch(() => {});
  report.timing = await ev(`JSON.stringify(window.__HV_VFX_TIMING_PROOF||[])`);
  report.burn = await ev(`JSON.stringify(__HON_VIET__.getUnits().filter(u=>u.team!=='player').map(u=>({id:u.id,statuses:(u.statuses||[]).map(s=>s.name||s.id||s.status||s)})))`);
  report.canvas = JSON.parse(await ev(`JSON.stringify((()=>{const c=document.querySelector('canvas');return c?{w:c.width,h:c.height}:null})())`));
  report.errors = await ev(`JSON.stringify(window.__vErr||[])`);
  report.frames = frames.length;
  // Pick frames by page time (screencast timestamps are wall-clock seconds): summon = release-200ms, burn = hit+330ms.
  const marks = JSON.parse(report.timing), toWall = t => wall0 + (t - pageNow0) / 1000;
  const pick = (t, name) => { if (!frames.length) return; const w = toWall(t); let best = frames[0]; for (const f of frames) if (Math.abs(f.ts - w) < Math.abs(best.ts - w)) best = f; writeFileSync(join(OUT, name), Buffer.from(best.data, 'base64')); };
  const rel = marks.find(m => m.marker === 'release'), hits = marks.filter(m => m.marker === 'sweep-hit');
  if (rel) pick(rel.at - 200, (TAG || 'ult') + '-summon.jpg');
  if (hits.length) pick(hits[hits.length - 1].at + 330, (TAG || 'ult') + '-burnframe.jpg');
  if (hits.length) pick(hits[hits.length - 1].at + 1300, (TAG || 'ult') + '-linger.jpg');
  if (hits.length) pick(hits[hits.length - 1].at + 650, (TAG || 'ult') + '-burn600.jpg');
  const lines = ['ffconcat version 1.0'];
  frames.forEach((f, i) => { const n = String(i).padStart(5, '0') + '.jpg'; writeFileSync(join(FR, n), Buffer.from(f.data, 'base64')); lines.push(`file '${n}'`, `duration ${(i + 1 < frames.length ? Math.max(.001, frames[i + 1].ts - f.ts) : .05).toFixed(4)}`); });
  if (frames.length && VIDEO) { lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`); writeFileSync(join(FR, 'list.ffconcat'), lines.join('\n') + '\n');
    execFileSync(FFMPEG, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(FR, 'list.ffconcat'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', join(OUT, TAG ? TAG + '.mp4' : 'ult-sweep.mp4')]); }
} finally {
  try { ws?.close(); } catch {} chrome.kill(); server.kill();
  await sleep(800); rmSync(FR, { recursive: true, force: true }); try { rmSync(profile, { recursive: true, force: true }); } catch {}
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 1)); console.log(JSON.stringify(report).slice(0, 3000));
}
