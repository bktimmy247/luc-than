// Proof recorder: real built authored ultimate, Tu La by default; 3 enemies, no renderer mock.
// node docs/qa/kimo-solar/record.mjs <outDir> [tag]   (needs `npm run build`; Chrome via CHROME_PATH or default)
// Writes <tag>.mp4 (30 fps), <tag>-<beat>.jpg stills picked by page time, report.json (timing marks, JS errors, solar probe).
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
const OUT = resolve(process.argv[2] || 'docs/qa/kimo-solar/out'), TAG = process.argv[3] || 'ult-solar';
mkdirSync(OUT, { recursive: true });
const FR = join(OUT, TAG+'-frames'); rmSync(FR, { recursive: true, force: true }); mkdirSync(FR);
const SPEED=Number(process.argv[4])||1, HERO=process.argv[5]||'hero_splus_nghiep_hoa_tu_la';
const PORT = 18573, DBG = 9373, sleep = ms => new Promise(r => setTimeout(r, ms));
const VIEW=process.env.TULA_MOBILE?{width:844,height:390}:{width:1280,height:720};
const CHROME = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const FFMPEG = existsSync('C:/ffmpeg/bin/ffmpeg.exe') ? 'C:/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg';
const server = spawn('python', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist'], { stdio: 'ignore' });
const profile = join(OUT, '_profile');
const chrome = spawn(CHROME, ['--headless=new', '--mute-audio', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
let ws, id = 0; const pending = new Map(), listeners = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression, awaitPromise = true) => { const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };
const report = { frames: 0,viewport:VIEW,audio:'silent screencast; game audio unchanged' };
try {
  let list; for (let n = 0; n < 60 && !list; n++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json(); } catch {} }
  ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } else listeners.forEach(f => f(d)); };
  await send('Page.enable'); await send('Runtime.enable');
  const consoleErr = [];
  listeners.push(d => { if (d.method === 'Runtime.exceptionThrown') consoleErr.push(JSON.stringify(d.params.exceptionDetails).slice(0, 400)); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') consoleErr.push(d.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300)); });
  await send('Emulation.setDeviceMetricsOverride', { ...VIEW, deviceScaleFactor: 1, mobile: !!process.env.TULA_MOBILE });
  const P = (sid, slot) => ({ id: 'p-' + slot, sourceId: sid, team: 'player', slot }), E = (sid, slot) => ({ id: 'e-' + slot, sourceId: sid, team: 'enemy', slot });
  // Stable targets shared by baseline and candidate: Khaos, Chu Tuoc and Bach Ho
  const cfg = { heroes: [P(HERO, 0), E('khaos', 0), E('hero_splus_chu_tuoc_hoa_than', 1), E('hero_splus_bach_ho_sat_than', 2)], timingScale: 1 };
  await ev(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/battle.html?qaPhase01=1` });
  await sleep(3000);
  await ev(`new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits?.().length>=2){clearInterval(t);r(1)}},100)})`);
  await ev(`window.__vErr=[];addEventListener('error',e=>__vErr.push((e.message||'')+' @@ '+((e.error&&e.error.stack)||'').split('\\n').slice(0,4).join(' | ')));document.getElementById('startBattle')?.click();1`);
  await sleep(3500);
  await ev(`(()=>{let n=0;while(__HON_VIET__.getState().speed!==${SPEED}&&n++<4)document.querySelector('#speedButton').click();})()`);
  const frames = []; let firstFrameResolve; const firstFrameP = new Promise(r => firstFrameResolve = r);
  listeners.push(d => { if (d.method === 'Page.screencastFrame') { frames.push({ data: d.params.data, ts: d.params.metadata.timestamp }); if (frames.length === 1) firstFrameResolve(d.params.metadata.timestamp); send('Page.screencastFrameAck', { sessionId: d.params.sessionId }).catch(() => {}); } });
  await ev(`window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];1`);
  await send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
  await sleep(600);
  // screencast metadata.timestamp is Unix-epoch seconds, so pair it with Date.now() (NOT the monotonic frame ts).
  const pageNow0 = await ev('performance.now()'), wall0 = Date.now() / 1000;
  report.calib = { dateNow0: wall0, perfNow0: pageNow0, lastFrameTs: frames.length ? frames[frames.length - 1].ts : null, nFrames: frames.length };
  const actor = await ev(`(__HON_VIET__.getUnits().find(u=>u.id==='p-0')||{}).id`);
  report.actor = actor;
  report.canvas = JSON.parse(await ev(`JSON.stringify((()=>{const c=document.querySelector('canvas');const r=c.getBoundingClientRect();return {w:c.width,h:c.height,cw:c.clientWidth,ch:c.clientHeight,rect:[r.x,r.y,r.width,r.height],dpr:devicePixelRatio,inner:[innerWidth,innerHeight]}})())`));
  report.hpBefore = JSON.parse(await ev(`JSON.stringify(__HON_VIET__.getUnits().map(u=>({id:u.id,hp:u.hp,energy:u.energy})))`));
  await ev(`void(window.__f=__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(actor)},'ultimate'));1`, false);
  const probes = []; const t0 = Date.now(); report.speed=SPEED;report.hero=HERO;
  while (Date.now() - t0 < 9500) { await sleep(250); try { probes.push(JSON.parse(await ev('JSON.stringify(window.__HV_AUTHORED_QA?.().actions||[])'))); } catch {} }
  await send('Page.stopScreencast').catch(() => {});
  report.hpAfter = JSON.parse(await ev(`JSON.stringify(__HON_VIET__.getUnits().map(u=>({id:u.id,hp:u.hp,energy:u.energy})))`));
  report.phaseTrace=await ev('window.__HV_BATTLE_PHASE1_TRACE?.events?.()||[]');
  report.audioTiming=await ev('window.HonVietSfx?.timingEvents?.()||[]');
  report.frameTimes=frames.map(f=>f.ts);
  report.timing = JSON.parse(await ev(`JSON.stringify(window.__HV_VFX_TIMING_PROOF||[])`));
  report.solar = probes.filter(p => p.length).map(p => p[0].last).filter(Boolean);
  report.solarProbe = probes.filter(p => p.length).map(p => p[0]);
  report.solarError = await ev('window.__HV_SOLAR_ERROR||null');
  report.errors = JSON.parse(await ev(`JSON.stringify(window.__vErr||[])`)).concat(consoleErr);
  report.frames = frames.length;
  const rel = report.timing.find(m => m.marker === 'release'), shafts = report.timing.filter(m => m.marker === 'solar-shaft');
  report.release = rel?.at; report.shaftMs = shafts.map(s => Math.round(s.at - (rel?.at || 0)));
  const toWall = t => wall0 + (t - pageNow0) / 1000;
  const pick = (t, name) => { if (!frames.length) return; const w = toWall(t); let best = frames[0]; for (const f of frames) if (Math.abs(f.ts - w) < Math.abs(best.ts - w)) best = f; writeFileSync(join(OUT, name), Buffer.from(best.data, 'base64')); };
  // cast start = release - 467 ms (release marker is demo f44); demo frame f <-> cast + (f-30)/30 s
  const sp = null;
  report.solarClock = sp ? { start: sp.start, clock: sp.clock, costMax: probes.reduce((m, p) => Math.max(m, p[0]?.costMax || 0), 0), costAvg: probes.filter(p => p.length).slice(-1)[0]?.[0]?.costAvg } : null;
  // exact demo-frame -> page-time map through the cast's own VFX clock (vfx-clock.js vfxClockWall)
  const wallOf = sp ? (src => { const c = sp.clock; return sp.start + (src <= c.release ? src / c.speed : c.release / c.speed + (src - c.release) / c.rate); }) : null;
  report.probes=probes;
  const cast=report.phaseTrace.find(m=>m.type==='action:start'&&m.actorId===actor&&m.skillId==='ultimate'),contact=report.phaseTrace.find(m=>m.type==='marker:impact'&&m.actionId===cast?.actionId);
  if(rel)pick(rel.at-240,`${TAG}-charge.jpg`);
  if(contact)for(const [dt,name] of [[0,'contact'],[150,'plus150'],[400,'plus400'],[1100,'aftermath']])pick(pageNow0+(contact.at/1000-wall0)*1000+dt,`${TAG}-${name}.jpg`);
  report.contact=contact||null;
  const lines = ['ffconcat version 1.0'];
  frames.forEach((f, i) => { const n = String(i).padStart(5, '0') + '.jpg'; writeFileSync(join(FR, n), Buffer.from(f.data, 'base64')); lines.push(`file '${n}'`, `duration ${(i + 1 < frames.length ? Math.max(.001, frames[i + 1].ts - f.ts) : .05).toFixed(4)}`); });
  if (frames.length) { lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`); writeFileSync(join(FR, 'list.ffconcat'), lines.join('\n') + '\n');
    execFileSync(FFMPEG, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(FR, 'list.ffconcat'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', join(OUT, TAG + '.mp4')]); }
} finally {
  try { ws?.close(); } catch {} chrome.kill(); server.kill();
  await sleep(800); for (const f of (await import('node:fs')).readdirSync(FR)) if (f==='list.ffconcat') rmSync(join(FR, f), { force: true });
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  writeFileSync(join(OUT, TAG+'-report.json'), JSON.stringify(report, null, 1)); console.log(JSON.stringify({tag:TAG,speed:SPEED,frames:report.frames,errors:report.errors||[],contact:report.contact||null}));
}
