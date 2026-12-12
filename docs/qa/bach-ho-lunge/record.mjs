// Proof recorder: Bạch Hổ Sát Thần pounce lunge-and-bite ultimate in the real battle page (dist build).
// node docs/qa/bach-ho-lunge/record.mjs <outDir> [enemyCount=3]
// Captures ult-lunge.mp4 + anticipation / mid-dash / bite / recovery screenshots + report.json (timing markers).
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
const OUT = resolve(process.argv[2] || 'docs/qa/bach-ho-lunge/out');
const NE = Number(process.argv[3] || 3); mkdirSync(OUT, { recursive: true });
const FR = join(OUT, '_frames'); rmSync(FR, { recursive: true, force: true }); mkdirSync(FR);
const PORT = 18534, DBG = 9334, sleep = ms => new Promise(r => setTimeout(r, ms));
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
  const FOES = ['khaos', 'hero_splus_kim_o_chien_than', 'hero_splus_tam_lo_hong_nu', 'hero_splus_chuc_long_hoa_dong', 'hero_splus_bach_ho_sat_than'], SLOTS = [0, 1, 2, 4, 3];
  const cfg = { heroes: [P('hero_splus_bach_ho_sat_than', 0), P('khaos', 1), ...FOES.slice(0, NE).map((f, k) => E(f, SLOTS[k]))], timingScale: 1 };
  await ev(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/battle.html?qaPhase01=1` });
  await sleep(3000);
  await ev(`new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits?.().length>=2){clearInterval(t);r(1)}},100)})`);
  await ev(`window.__vErr=[];addEventListener('error',e=>__vErr.push(e.message));document.getElementById('startBattle')?.click();1`);
  await sleep(3000);
  const frames = [];
  listeners.push(d => { if (d.method === 'Page.screencastFrame') { frames.push({ data: d.params.data, ts: d.params.metadata.timestamp, wall: Date.now() / 1000 }); send('Page.screencastFrameAck', { sessionId: d.params.sessionId }).catch(() => {}); } });
  await ev(`window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];1`);
  await send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
  await sleep(300);
  const pageNow0 = await ev('performance.now()'), wall0 = Date.now() / 1000;
  const actor = await ev(`(__HON_VIET__.getUnits().find(u=>String(u.sourceId).includes('bach_ho_sat_than')&&u.team==='player')||{}).id`);
  report.actor = actor;
  await ev(`void(window.__f=__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(actor)},'ultimate'));1`, false);
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) { await sleep(120); }
  await send('Page.stopScreencast').catch(() => {});
  report.timing = await ev(`JSON.stringify(window.__HV_VFX_TIMING_PROOF||[])`);
  report.errors = await ev(`JSON.stringify(window.__vErr||[])`);
  report.enemies = await ev(`JSON.stringify(__HON_VIET__.getUnits().filter(u=>u.team!=='player').map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp})))`);
  report.frames = frames.length;
  const marks = JSON.parse(report.timing), toWall = t => wall0 + (t - pageNow0) / 1000;
  const pick = (t, name) => { if (!frames.length) return; const w = toWall(t); let best = frames[0]; for (const f of frames) if (Math.abs(f.wall - w) < Math.abs(best.wall - w)) best = f; writeFileSync(join(OUT, name), Buffer.from(best.data, 'base64')); };
  const rel = marks.find(m => m.marker === 'release');
  // The timing proof emits release/vfx-end; the bite (hit) is release + (hits[0]-release)/tempo in wall ms.
  const hj = JSON.parse((await import('node:fs')).readFileSync('assets/characters/bach-ho-sat-than/hero.json', 'utf8'));
  const hu = hj.battle.actions.ultimate, tempo = hj.battle.tempo?.ultimate || 1;
  const hitOffset = (hu.hits[0] - hu.release) / tempo;
  const hitAt = rel ? rel.at + hitOffset : null;
  report.hitOffsetWallMs = hitOffset;
  // anticipation = crouch before the dash; mid-dash = just before release (dash lands on release);
  // bite = the jaws-snap hit; recovery = spring-back home + settle.
  if (rel) pick(rel.at - 380, 'anticipation.jpg');
  // Ease-in dash (p²): late-dash is where the tiger is clearly between slot and target with ghosts trailing.
  if (rel) pick(rel.at - 50, 'mid-dash.jpg');
  if (hitAt) pick(hitAt + 40, 'bite.jpg');
  if (hitAt) pick(hitAt + 1150, 'recovery.jpg');
  const lines = ['ffconcat version 1.0'];
  frames.forEach((f, i) => { const n = String(i).padStart(5, '0') + '.jpg'; writeFileSync(join(FR, n), Buffer.from(f.data, 'base64')); lines.push(`file '${n}'`, `duration ${(i + 1 < frames.length ? Math.max(.001, frames[i + 1].ts - f.ts) : .05).toFixed(4)}`); });
  if (frames.length) { lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`); writeFileSync(join(FR, 'list.ffconcat'), lines.join('\n') + '\n');
    execFileSync(FFMPEG, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(FR, 'list.ffconcat'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', join(OUT, 'ult-lunge.mp4')]); }
} finally {
  try { ws?.close(); } catch {} chrome.kill(); server.kill();
  await sleep(800); rmSync(FR, { recursive: true, force: true }); try { rmSync(profile, { recursive: true, force: true }); } catch {}
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 1)); console.log(JSON.stringify(report).slice(0, 2500));
}