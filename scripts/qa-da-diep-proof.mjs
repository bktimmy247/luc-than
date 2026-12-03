// Proof capture for Da Diep: REAL battle at x1, 1280x720.
// Pass A (size): Dạ Diệp slot 0 + Hoả Tinh Lân slot 3, SAME front row, idle -> uncropped PNG.
// Pass B (video): Dạ Diệp alone vs 2 enemies so her turns come fast enough for one clip with
//                 basic (lunge to the front enemy, then back) AND ultimate (butterfly vortex).
// window.__ddUlti is a QA-only hook patched into dist (gitignored) and enabled after her basic.
// Usage: QA_PORT=18191 node scripts/qa-da-diep-proof.mjs [seconds]
import { launch, attach } from './qa-run.mjs';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const PORT = Number(process.env.QA_PORT || 18191);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const OUT = 'C:/Users/Admin/aicoworker/openclaw/workspace-main/projects/luc-than-vfx-timing/proof/da-diep';
const TMP = join('docs', 'qa', 'da-diep', 'proof-frames');
const seconds = Number(process.argv[2] || 26);

const served = await (await fetch(ORIGIN + '/battle.html')).text();
if (!served.includes('hero_splus_da_diep')) {
  console.error(`WRONG BUILD on :${PORT} - served battle.html has no hero_splus_da_diep (${served.length} bytes)`);
  process.exit(2);
}
if (!served.includes('__ddUlti')) console.warn('WARN: dist has no __ddUlti hook');

mkdirSync(OUT, { recursive: true });
rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });

const P = (sid, slot, extra = {}) => ({ id: 'p-' + sid, sourceId: sid, team: 'player', slot, ...extra });
const E = (sid, slot) => ({ id: 'e-' + sid + slot, sourceId: sid, team: 'enemy', slot, accent: '#ed806b' });

async function open(cfg, tag) {
  const b = await launch({ width: 1280, height: 720 });
  const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 720 });
  await c.eval(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await c.goto(ORIGIN + '/battle.html?qa=' + tag, 4200);
  await c.eval(`(()=>{window.__pErr=[];addEventListener('error',e=>__pErr.push(e.message));window.__ddUlti=false;})();1`);
  await c.eval(`document.getElementById('startBattle').click();1`);
  await new Promise(r => setTimeout(r, 2600));
  return { b, c };
}

// ---- Pass A: size comparison, both idle in the same row
const sizeCfg = { heroes: [
  P('da_diep', 0), P('hoa_tinh_lan', 3),
  E('hero_splus_cuong_dong', 0), E('hero_splus_thiem_ngan', 4)
], timingScale: 1 };
{
  const { b, c } = await open(sizeCfg, 'proof-dd-size');
  await c.shot(join(OUT, 'da-diep-vs-htl-size.png'));
  await b.kill();
}

// ---- Pass B: motion video (basic lunge + ultimate)
const vidCfg = { heroes: [
  P('da_diep', 0, { energy: 0, hp: 2600 }),
  E('hero_splus_cuong_dong', 0), E('hero_splus_thiem_ngan', 4)
], timingScale: 1 };
const { b, c } = await open(vidCfg, 'proof-dd-video');
const frames = [];
c.onEvent((m) => {
  if (m.method !== 'Page.screencastFrame') return;
  frames.push({ data: m.params.data, ts: m.params.metadata.timestamp });
  c.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
});
await c.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
await c.eval(`document.getElementById('autoButton').click();1`);

const st = () => c.eval(`(()=>{const u=__HON_VIET__.getUnits().find(x=>x.id==='p-da_diep');return u?{x:Math.round(u.x),hp:Math.round(u.hp),state:u.state,energy:Math.round(u.energy||0)}:null;})()`);
const marks = [];
let atTarget = false, sawAttack = false, ultOn = false, sawUlt = false;
const t0 = Date.now();
while (Date.now() - t0 < seconds * 1000) {
  await new Promise(r => setTimeout(r, 100));
  const s = await st().catch(() => null);
  if (!s) continue;
  const rel = +((Date.now() - t0) / 1000).toFixed(1);
  if (!atTarget && s.state === 'attack' && s.x > 640) { await c.shot(join(OUT, 'da-diep-at-target.png')); atTarget = true; marks.push({ t: rel, ev: 'at-target', x: s.x }); }
  if (s.state === 'attack') sawAttack = true;
  if (!ultOn && sawAttack && (s.state === 'idle' || s.state === 'hit')) { await c.eval(`window.__ddUlti=true;1`); ultOn = true; marks.push({ t: rel, ev: 'force-ulti' }); }
  if (s.state === 'ultimate') { if (!sawUlt) marks.push({ t: rel, ev: 'ultimate', energy: s.energy }); sawUlt = true; }
}
await c.send('Page.stopScreencast').catch(() => {});
const errRaw = await c.eval('JSON.stringify(window.__pErr || [])').catch(() => '[]');
const cacheRaw = await c.eval(`JSON.stringify((window.__HV_NATIVE_ATLAS_CACHE&&window.__HV_NATIVE_ATLAS_CACHE.inspect().entries||[]).filter(e=>/da-diep/.test(e.key)).map(e=>e.key))`).catch(() => '[]');
await b.kill();
writeFileSync(join(OUT, 'qa-marks.json'), JSON.stringify({ marks, seconds }, null, 1));

if (frames.length < 10) { console.log(JSON.stringify({ error: 'too few frames', frames: frames.length, errors: errRaw })); process.exit(1); }
const lines = ['ffconcat version 1.0'];
frames.forEach((f, i) => {
  const name = String(i).padStart(5, '0') + '.jpg';
  writeFileSync(join(TMP, name), Buffer.from(f.data, 'base64'));
  const dur = i + 1 < frames.length ? Math.max(0.001, frames[i + 1].ts - f.ts) : 0.05;
  lines.push(`file '${name}'`, `duration ${dur.toFixed(4)}`);
});
lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`);
writeFileSync(join(TMP, 'list.ffconcat'), lines.join('\n') + '\n');
const span = frames.at(-1).ts - frames[0].ts;
const mp4 = join(OUT, 'da-diep-battle-x1.mp4');
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(TMP, 'list.ffconcat'),
  '-vf', 'fps=30,scale=1280:720', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
console.log(JSON.stringify({ mp4, frames: frames.length, seconds: +span.toFixed(1), atTarget, sawUlt, marks, errors: JSON.parse(errRaw || '[]'), daDiepAtlases: JSON.parse(cacheRaw || '[]'), tmp: TMP }));
