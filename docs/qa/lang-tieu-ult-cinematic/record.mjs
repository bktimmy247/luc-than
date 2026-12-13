// Proof recorder: one authored ultimate in the real battle page (dist build), 3 enemies.
// node docs/qa/lang-tieu-ult-cinematic/record.mjs <heroKey> <tag> [outDir]
// heroKey: lang-tieu | chu-tuoc-hoa-than | bach-ho-sat-than | kim-o-chien-than
// Writes <tag>.mp4, <tag>-<beat>.jpg stills, report.json (timing, JS errors, frame luma, camera).
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const KEY = process.argv[2] || 'lang-tieu';
const TAG = process.argv[3] || KEY;
const OUT = resolve(process.argv[4] || join('docs/qa/lang-tieu-ult-cinematic', 'out'));
mkdirSync(OUT, { recursive: true });
const FR = join(OUT, '_frames_' + TAG); rmSync(FR, { recursive: true, force: true }); mkdirSync(FR);

const HEROES = {
  'lang-tieu': { slug: 'lang-tieu', sourceId: 'hero_splus_lang_tieu', match: 'lang_tieu' },
  'chu-tuoc-hoa-than': { slug: 'chu-tuoc-hoa-than', sourceId: 'hero_splus_chu_tuoc_hoa_than', match: 'chu_tuoc' },
  'bach-ho-sat-than': { slug: 'bach-ho-sat-than', sourceId: 'hero_splus_bach_ho_sat_than', match: 'bach_ho_sat_than' },
  'kim-o-chien-than': { slug: 'kim-o-chien-than', sourceId: 'hero_splus_kim_o_chien_than', match: 'kim_o' },
};
const H = HEROES[KEY];
if (!H) throw new Error('unknown heroKey ' + KEY);
const hj = JSON.parse(readFileSync(join('assets/characters', H.slug, 'hero.json'), 'utf8'));
const ult = hj.battle.actions.ultimate;
const CAST_MS = 14000;

const PORT = 18552, DBG = 9352, sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const FFMPEG = existsSync('C:/ffmpeg/bin/ffmpeg.exe') ? 'C:/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg';
const server = spawn('python', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist'], { stdio: 'ignore' });
const profile = join(OUT, '_profile_' + TAG);
const chrome = spawn(CHROME, ['--headless=new', '--mute-audio', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
let ws, id = 0; const pending = new Map(), listeners = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression, awaitPromise = true) => { const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
const report = { hero: H.slug, frames: 0 };

const luma = async buf => (await sharp(buf).greyscale().stats()).channels[0].mean;
const diff = async (a, b) => {
  const A = await sharp(a).greyscale().resize(64, 36, { fit: 'fill' }).raw().toBuffer();
  const B = await sharp(b).greyscale().resize(64, 36, { fit: 'fill' }).raw().toBuffer();
  let s = 0; for (let i = 0; i < A.length; i++) s += Math.abs(A[i] - B[i]);
  return +(s / A.length).toFixed(2);
};

try {
  let list; for (let n = 0; n < 60 && !list; n++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json(); } catch {} }
  ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } else listeners.forEach(f => f(d)); };
  await send('Page.enable'); await send('Runtime.enable');
  const consoleErr = [];
  listeners.push(d => {
    if (d.method === 'Runtime.exceptionThrown') consoleErr.push(JSON.stringify(d.params.exceptionDetails).slice(0, 400));
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') consoleErr.push(d.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const P = (sid, slot) => ({ id: 'p-' + slot, sourceId: sid, team: 'player', slot }), E = (sid, slot) => ({ id: 'e-' + slot, sourceId: sid, team: 'enemy', slot });
  const FOES = ['khaos', 'hero_splus_chu_tuoc_hoa_than', 'hero_splus_bach_ho_sat_than', 'hero_splus_kim_o_chien_than', 'hero_splus_tam_lo_hong_nu'];
  const foes = FOES.filter(f => f !== H.sourceId).slice(0, 3);
  const cfg = { heroes: [P(H.sourceId, 0), ...foes.map((f, k) => E(f, k))], timingScale: 1 };
  await ev(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/battle.html?qaPhase01=1` });
  await sleep(3000);
  await ev(`new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits?.().length>=2){clearInterval(t);r(1)}},100)})`);
  await ev(`window.__vErr=[];addEventListener('error',e=>__vErr.push((e.message||'')+' @@ '+((e.error&&e.error.stack)||'').split('\\n').slice(0,4).join(' | ')));document.getElementById('startBattle')?.click();1`);
  await sleep(3500);
  const frames = [];
  listeners.push(d => { if (d.method === 'Page.screencastFrame') { frames.push({ data: d.params.data, ts: d.params.metadata.timestamp }); send('Page.screencastFrameAck', { sessionId: d.params.sessionId }).catch(() => {}); } });
  await send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1 });
  await ev(`window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];1`);
  await sleep(500);
  const pageNow0 = await ev('performance.now()'), wall0 = Date.now() / 1000;
  const actor = await ev(`(__HON_VIET__.getUnits().find(u=>String(u.sourceId).includes(${JSON.stringify(H.match)})&&u.team==='player')||{}).id`);
  report.actor = actor;
  // idle reference still (pre-cast)
  const idleAt = Date.now();
  await sleep(400);
  const idleFrame = [...frames].reverse().find(f => f.ts >= idleAt / 1000) || frames[frames.length - 1];
  writeFileSync(join(OUT, TAG + '-idle.jpg'), Buffer.from(idleFrame.data, 'base64'));
  await ev(`void(window.__f=__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(actor)},'ultimate'));1`, false);
  const t0 = Date.now(); const probes = [];
  while (Date.now() - t0 < CAST_MS) {
    await sleep(400);
    try { probes.push(JSON.parse(await ev(`JSON.stringify({qa:window.__HV_AUTHORED_QA?.(),cam:(typeof cameraZoom!=='undefined'?{zoom:cameraZoom,shakeX:(typeof shakeX!=='undefined'?shakeX:null),shakeY:(typeof shakeY!=='undefined'?shakeY:null)}:null)})`))); } catch {}
  }
  await send('Page.stopScreencast').catch(() => {});
  report.probes = probes;
  report.timing = JSON.parse(await ev(`JSON.stringify(window.__HV_VFX_TIMING_PROOF||[])`));
  report.errors = JSON.parse(await ev(`JSON.stringify(window.__vErr||[])`)).concat(consoleErr);
  report.frames = frames.length;
  if (!frames.length) throw new Error('no frames captured');
  const toWall = t => wall0 + (t - pageNow0) / 1000;
  const pick = (t, name) => { const w = toWall(t); let best = frames[0]; for (const f of frames) if (Math.abs(f.ts - w) < Math.abs(best.ts - w)) best = f; writeFileSync(join(OUT, name), Buffer.from(best.data, 'base64')); return best; };
  const rel = report.timing.find(m => m.marker === 'release');
  report.release = rel ? rel.at : null;
  const endAt = report.timing.find(m => m.marker === 'vfx-end');
  if (rel) pick(rel.at, TAG + '-release.jpg');
  if (rel) pick(rel.at + (ult.hits[0] > ult.release ? (ult.hits[0] - ult.release) : 120), TAG + '-hit.jpg');
  pick(CAST_MS - 800, TAG + '-end.jpg');
  // luma of all frames in cast window
  const lumas = [];
  for (const f of frames) { if (f.ts >= wall0 + (report.release ? 0 : 0)) { try { lumas.push({ ts: f.ts, l: +(await luma(Buffer.from(f.data, 'base64'))).toFixed(1) }); } catch {} } }
  report.luma = { min: Math.min(...lumas.map(x => x.l)), max: Math.max(...lumas.map(x => x.l)), blackFrames: lumas.filter(x => x.l < 9).length, samples: lumas.length };
  const endFrame = frames[frames.length - 1];
  report.endVsIdleDiff = await diff(Buffer.from(idleFrame.data, 'base64'), Buffer.from(endFrame.data, 'base64'));
  report.cam = probes.map(p => p.cam).filter(Boolean);
  report.camPeak = report.cam.reduce((m, c) => Math.max(m, c.zoom || 0), 0);
  report.camEnd = report.cam.length ? report.cam[report.cam.length - 1] : null;
  report.stages = [...new Set(probes.flatMap(p => (p.qa?.actions || []).map(a => a.stage)))];
  report.hpAfter = probes.length ? (probes[probes.length - 1].qa?.units || []).filter(u => u.team !== 'player').map(u => ({ id: u.id, hp: u.hp })) : null;
  report.releaseMarker = rel ? rel.at : null; report.endMarker = endAt ? endAt.at : null;

  const lines = ['ffconcat version 1.0'];
  frames.forEach((f, i) => { const n = String(i).padStart(5, '0') + '.jpg'; writeFileSync(join(FR, n), Buffer.from(f.data, 'base64')); lines.push(`file '${n}'`, `duration ${(i + 1 < frames.length ? Math.max(.001, frames[i + 1].ts - f.ts) : .05).toFixed(4)}`); });
  lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`);
  writeFileSync(join(FR, 'list.ffconcat'), lines.join('\n') + '\n');
  execFileSync(FFMPEG, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(FR, 'list.ffconcat'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', join(OUT, TAG + '.mp4')]);
} finally {
  try { ws?.close(); } catch {} chrome.kill(); server.kill();
  await sleep(600);
  try { for (const f of readdirSync(FR)) rmSync(join(FR, f), { force: true }); rmSync(FR, { recursive: true, force: true }); } catch {}
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  writeFileSync(join(OUT, 'report-' + TAG + '.json'), JSON.stringify(report, null, 1));
  const { probes, ...brief } = report;
  console.log(JSON.stringify(brief).slice(0, 2500));
}
