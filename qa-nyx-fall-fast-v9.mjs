// NYX fast proof v9 (1280x720, x1, ~21 s): fast basic + fast knockdown + 80 ms jerk.
// Enemies Hoa Tinh Lan + Bach Ho Sat Than (both authored, neither declares fallOnHit), high HP.
// Warm-up basic first (clips/sfx decoded), then two forced NYX basics exactly one attack cadence (1101 ms) apart.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';

const PROOF = 'C:/Users/Admin/aicoworker/openclaw/workspace-main/projects/luc-than-vfx-timing/proof/nyx';
const RAW = join(PROOF, '_raw_v9');
const FRAMES = join(PROOF, '_frames_v9');
rmSync(RAW, { recursive: true, force: true }); mkdirSync(RAW, { recursive: true });
rmSync(FRAMES, { recursive: true, force: true }); mkdirSync(FRAMES, { recursive: true });
const DIST = join(process.cwd(), 'dist');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = join(DIST, p);
  if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(18109);
const PORT = 9579, profile = mkdtempSync(join(tmpdir(), 'qa-nyx-v9-'));
const proc = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const base = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 60; i++) { try { if ((await fetch(base + '/json/version')).ok) break; } catch {} await new Promise(r => setTimeout(r, 350)); }
const page = (await (await fetch(base + '/json/list')).json()).find(t => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0, recording = null, frameCount = 0; const pend = new Map();
const send = (method, params = {}) => new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Page.screencastFrame') {
    if (recording) { frameCount++; writeFileSync(`${recording}/f-${String(frameCount).padStart(5, '0')}.jpg`, Buffer.from(m.params.data, 'base64')); }
    send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
  }
};
const ev = async x => {
  const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails).slice(0, 600));
  return r.result?.result?.value;
};
const P = (id, sid, slot) => ({ id, sourceId: sid, team: 'player', slot });
const E = (id, sid, slot, hp) => ({ id, sourceId: sid, team: 'enemy', slot, hp });
const cfg = { heroes: [P('p-nyx', 'hero_splus_nyx', 1), P('p-htl', 'hero_splus_hoa_tinh_lan', 0),
  E('e-bh', 'hero_splus_bach_ho_sat_than', 0, 90000), E('e-htl', 'hero_splus_hoa_tinh_lan', 3, 50000)], timingScale: 1 };

await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await ev(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
await send('Page.enable');
await send('Page.navigate', { url: 'http://127.0.0.1:18109/battle.html?qaPhase01=1&qa=nyx-fall-v9' });
await new Promise(r => setTimeout(r, 7000));
await ev(`window.__w=new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits().length>=3){clearInterval(t);r(1);}},100);});`);
await ev('window.__w');
await ev(`document.getElementById('startBattle').click();1`);
await new Promise(r => setTimeout(r, 3000));
await ev(`(()=>{try{state.speed=1;state.sound=false}catch(_){}return 1})()`);
await ev(`(()=>{const t=typeof advanceTurn;try{window.advanceTurn=()=>{};}catch(_){}return t})()`);
console.log('REACTIONS', await ev(`(()=>{const g=window.__HON_VIET__.getUnits();const r=id=>{const u=g.find(x=>x.id===id);const d=window.__HV_GHOST_DEBUG.def(u);return {id,hero:d?.id,reactions:d?.battle?.reactions||null,tempo:d?.battle?.tempo||null};};return {nyx:r('p-nyx'),victim:r('e-htl'),other:r('e-bh')};})()`));

const pageT0 = await ev('performance.now()');
const snap = `(()=>{const u=window.__HON_VIET__.getUnits().find(x=>x.id==='e-htl');const m=window.__HV_GHOST_DEBUG.motions().get(u.id);return {t:performance.now(),hp:u.hp,m:m?{kind:m.kind,start:m.start,speed:m.speed,fall:!!m.fall,fallCount:m.fallCount,jerkAt:m.jerkAt,jerkMs:m.jerkMs,jerkFrom:m.jerkFrom,jerkTo:m.jerkTo,fallEnd:m.fallEnd,duration:m.duration,frameMs:m.frameMs,holdMs:m.holdMs,standMs:m.standMs,delayMs:m.delayMs,frameFrom:m.frameFrom,frameTo:m.frameTo,segs:m.fallSegs}:null}})()`;
const fire = async () => { await ev(`void window.__HON_VIET__.qaForceAuthoredAction('p-nyx','basic');1`); return ev('performance.now()'); };
const motionNow = () => ev(`(()=>{const u=window.__HON_VIET__.getUnits().find(x=>x.id==='e-htl');const m=window.__HV_GHOST_DEBUG.motions().get(u.id);return m&&m.fall?m.start:null})()`);

// Warm up: decode clips + prepare sfx so the measured pair has no cold-start latency.
await fire();
await new Promise(r => setTimeout(r, 3500));

recording = RAW; frameCount = 0;
await send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1, maxWidth: 1280, maxHeight: 720 });
const t0 = Date.now();
const waitTo = async ms => { const left = ms - (Date.now() - t0); if (left > 0) await new Promise(r => setTimeout(r, left)); };
const CADENCE = 1101;

const samples = [], fires = [];
const sampler = (async () => { while (Date.now() - t0 < 21000) { try { samples.push(await ev(snap)); } catch { break; } await new Promise(r => setTimeout(r, 25)); } })();
await waitTo(1500);
const f1 = await fire();
// Fire the second slash one attack cadence later, on the PAGE clock (timers drift ~45 ms on Windows). Warm-up
// keeps call->hit ~1.0 s, so hit 1 has landed; the hit-to-hit gap then measures ~1.10-1.12 s.
const waitPage = async target => { for (;;) { const now = await ev('performance.now()'); if (now >= target) return now; await new Promise(r => setTimeout(r, 10)); } };
const call2 = await waitPage(f1 + CADENCE - 115);
const f2 = await fire();
const landed = !!(await motionNow());
fires.push({ n: 1, page: f1, firstHitLanded: landed }, { n: 2, page: f2, gap: f2 - f1, scheduled: call2 - f1 });
// One more, well after the chain, so the quick stand-up is visible on its own.
await waitTo(1500 + 3000);
fires.push({ n: 3, page: await fire(), gap: 'stand-alone' });
await sampler;
const seconds = (Date.now() - t0) / 1000;
await send('Page.stopScreencast');
const enemyIds = await ev(`window.__HON_VIET__.getUnits().filter(x=>x.team==='enemy').map(x=>({id:x.id,sourceId:x.sourceId,name:x.name,hp:x.hp}))`);
console.log('fires', JSON.stringify(fires));
console.log('frames', frameCount, 'seconds', seconds.toFixed(2), 'fps', (frameCount / seconds).toFixed(2));
console.log('ENEMIES', JSON.stringify(enemyIds));
ws.close(); proc.kill('SIGKILL'); srv.close();
await new Promise(r => setTimeout(r, 800));
try { rmSync(profile, { recursive: true, force: true }); } catch {}

const fps = Math.max(10, Math.min(60, frameCount / seconds));
const mp4 = join(PROOF, 'nyx-battle-x1.mp4');
let r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', fps.toFixed(3), '-i', join(RAW, 'f-%05d.jpg'),
  '-vf', 'scale=1280:720:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', mp4], { encoding: 'utf8' });
console.log('mp4', r.status, (r.stderr || '').slice(0, 200));
r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', mp4, '-vf', 'fps=5', '-frames:v', '100', join(FRAMES, 'f-%03d.png')], { encoding: 'utf8' });
console.log('frames100', r.status, (r.stderr || '').slice(0, 200));

const sec = t => Math.round(((t - pageT0) / 1000) * 1000) / 1000;
const timeline = { video: 'nyx-battle-x1.mp4', size: '1280x720', speed: 1, pageT0, victims: enemyIds, cadenceMs: CADENCE, markers: [], hits: [], falls: [] };
const fallProgress = (m, el) => {
  const segs = m.segs;
  if (!Array.isArray(segs) || !segs.length) return Math.max(0, Math.min(1, el / Math.max(1, m.frameMs || 600)));
  if (el <= 0) return Math.max(0, Math.min(1, segs[0].p0));
  for (const s of segs) {
    if (el <= s.end) {
      if (el <= s.start) return Math.max(0, Math.min(1, s.p0));
      const k = (el - s.start) / Math.max(1, s.end - s.start);
      return Math.max(0, Math.min(1, s.p0 + (s.p1 - s.p0) * k));
    }
  }
  return 1;
};
const drawnFrame = s => {
  const m = s.m; if (!m || !m.fall) return -1;
  const el = Math.max(0, (s.t - m.start) * (m.speed || 1));
  if (el >= m.duration) return -1;
  const from = Number.isFinite(m.frameFrom) ? m.frameFrom : 9, to = Number.isFinite(m.frameTo) ? m.frameTo : 15;
  if (Number(m.delayMs) > 0 && el < m.delayMs) return Math.max(0, Math.min(from, Math.round(el / m.delayMs * from)));
  const p = fallProgress(m, el), span = Math.max(1, to - from);
  return Math.min(to, from + Math.round(p * span));
};
let cur = null;
const closeFall = f => { if (!f || f.closed) return; f.closed = 1; timeline.markers.push({ kind: 'fall-end', at: sec(f.start + f.fallEnd), fall: f.count }); };
for (const s of samples) {
  const m = s.m;
  if (m && m.fall && (!cur || cur.start !== m.start)) {
    closeFall(cur);
    const prevP = cur ? fallProgress({ segs: cur.segs, frameMs: cur.frameMs }, s.t - cur.start) : null;
    cur = { count: m.fallCount, start: m.start, fallEnd: m.fallEnd, frameMs: m.frameMs, holdMs: m.holdMs, standMs: m.standMs, delayMs: m.delayMs, segs: m.segs, lastJerk: Number.isFinite(m.jerkAt) ? m.jerkAt : null, restart: !!prevP };
    if (prevP !== null) timeline.markers.push({ kind: 'jerk', at: sec(m.start), mode: 'refall', from: Math.round(prevP * 1000) / 1000, to: 0 });
    timeline.hits.push({ kind: 'hit', at: sec(m.start), hp: s.hp, fallCount: m.fallCount, restart: !!prevP });
    timeline.markers.push({ kind: 'hit', at: sec(m.start), hp: s.hp, fallCount: m.fallCount, restart: !!prevP });
    timeline.markers.push({ kind: 'fall-start', at: sec(m.start), fall: m.fallCount, cycleMs: m.frameMs + m.holdMs + m.standMs, fromJson: 'attacker:hero_splus_nyx' });
    timeline.falls.push({ fall: m.fallCount, start: sec(m.start), jerkAt: null, end: sec(m.start + m.fallEnd) });
  }
  if (m && m.fall && cur && Number.isFinite(m.jerkAt) && m.jerkAt !== cur.lastJerk) {
    cur.lastJerk = m.jerkAt; cur.fallEnd = m.fallEnd; cur.segs = m.segs;
    const at = m.start + m.jerkAt;
    timeline.hits.push({ kind: 'hit', at: sec(at), hp: s.hp, fallCount: m.fallCount, jerk: true, progress: Math.round(m.jerkFrom * 1000) / 1000 });
    timeline.markers.push({ kind: 'hit', at: sec(at), hp: s.hp, fallCount: m.fallCount, jerk: true });
    timeline.markers.push({ kind: 'jerk', at: sec(at), from: Math.round(m.jerkFrom * 1000) / 1000, to: Math.round(m.jerkTo * 1000) / 1000, ms: m.jerkMs });
    const f = timeline.falls.find(x => x.fall === m.fallCount);
    if (f) { f.jerkAt = sec(at); f.end = sec(m.start + m.fallEnd); }
  }
  if (cur && !(m && m.fall)) {
    closeFall(cur);
    timeline.markers.push({ kind: 'stand-up', at: sec(s.t), fall: cur.count });
    cur = null;
  }
}
closeFall(cur);
timeline.markers.sort((a, b) => a.at - b.at);
const hitPts = timeline.hits.filter(h => !h.jerk);
timeline.global = {
  firstHit: hitPts[0]?.at, secondHit: timeline.hits.find(h => h.jerk || h !== timeline.hits[0])?.at,
  hitGapMs: timeline.hits.length > 1 ? Math.round((timeline.hits[1].at - timeline.hits[0].at) * 1000) : null,
  jerkProgress: Math.round((timeline.hits.find(h => h.jerk)?.progress ?? NaN) * 1000) / 1000,
  jerk: timeline.markers.find(x => x.kind === 'jerk')?.at,
  standUp: timeline.markers.find(x => x.kind === 'stand-up')?.at,
  calls: fires.map(f => ({ n: f.n, at: sec(f.page), gap: typeof f.gap === 'number' ? Math.round(f.gap) : f.gap })),
};
timeline.raw = samples.filter(s => s.m).map(s => ({ t: s.t, kind: s.m.kind, start: s.m.start, fc: s.m.fallCount, ja: s.m.jerkAt, fe: s.m.fallEnd, dur: s.m.duration }));
timeline.frameTrace = samples.filter(s => s.m && s.m.fall).map(s => ({ at: sec(s.t), frame: drawnFrame(s), fc: s.m.fallCount }));
writeFileSync(join(PROOF, 'nyx-fall-fast-timeline-v9.json'), JSON.stringify(timeline, null, 2));
console.log('TIMELINE', JSON.stringify(timeline.markers));
console.log('GLOBAL', JSON.stringify(timeline.global));
console.log('PROBE', spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=width,height,avg_frame_rate,nb_frames', '-of', 'default=nw=1', mp4], { encoding: 'utf8' }).stdout);
process.exit(0);

