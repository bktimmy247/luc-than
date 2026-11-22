// QA: record a real battle with an authored hero as an MP4 (owner wants to SEE the hero in motion).
// Same battle setup as qa-authored-battle.mjs; frames come from Page.captureScreenshot at a fixed interval.
// Usage: node scripts/qa-battle-video.mjs <heroKey> <assetSlug> <tag> [seconds] [scale]
//   needs scripts/qa-static-server.mjs serving dist/ on :18091
import { launch, attach } from './qa-run.mjs';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const [id = 'kinh_ho_yeu', slug = 'kinh-ho-yeu', tag = 'video', secArg = '40', scaleArg = '2'] = process.argv.slice(2);
const seconds = Number(secArg) || 40;
const dpr = Number(scaleArg) || 2; // render at 2x so the clip shows real asset detail, like a retina phone
const OUT = join('docs', 'qa', slug);
const FRAMES = join(OUT, `video-${tag}-frames`);
rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });

const P = (sid, slot) => ({ id: 'p-' + sid, sourceId: sid, team: 'player', slot });
const E = (sid, slot) => ({ id: 'e-' + sid + slot, sourceId: sid, team: 'enemy', slot, accent: '#ed806b' });
const cfg = { heroes: [
  P(id, 1), P('khaos', 0), P('bach_dien', 4),
  E('hero_splus_cuong_dong', 0), E('hero_splus_hac_pha', 1), E('hero_splus_lac_an', 3), E('hero_splus_thiem_ngan', 4)
], timingScale: 1 };

const b = await launch({ width: 390, height: 844 });
const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: dpr, mobile: false, screenWidth: 390, screenHeight: 844 });
await c.eval(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
await c.goto('http://127.0.0.1:18091/battle.html?qa=video-' + id, 3500);
await c.eval(`(()=>{window.__vErr=[];addEventListener('error',e=>__vErr.push(e.message));})();1`);
await c.eval(`document.getElementById('startBattle').click();1`);
await new Promise(r => setTimeout(r, 2500));
await c.eval(`document.getElementById('autoButton').click();1`);

// Screencast: Chrome pushes frames as the page repaints (captureScreenshot was ~0.6 s/frame at 2x = slideshow).
// Each frame carries its own timestamp, so the video is rebuilt at true game speed with an ffconcat list.
const frames = [];
c.onEvent((m) => {
  if (m.method !== 'Page.screencastFrame') return;
  frames.push({ data: m.params.data, ts: m.params.metadata.timestamp });
  c.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
});
await c.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
await new Promise(r => setTimeout(r, seconds * 1000));
await c.send('Page.stopScreencast').catch(() => {});
const errors = JSON.parse(await c.eval('JSON.stringify(window.__vErr)'));
await b.kill();

if (frames.length < 10) { console.log(JSON.stringify({ error: 'too few frames', frames: frames.length, errors })); process.exit(1); }
const lines = ['ffconcat version 1.0'];
frames.forEach((f, i) => {
  const name = String(i).padStart(5, '0') + '.jpg';
  writeFileSync(join(FRAMES, name), Buffer.from(f.data, 'base64'));
  const dur = i + 1 < frames.length ? Math.max(0.001, frames[i + 1].ts - f.ts) : 0.05;
  lines.push(`file '${name}'`, `duration ${dur.toFixed(4)}`);
});
lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`);
writeFileSync(join(FRAMES, 'list.ffconcat'), lines.join('\n') + '\n');
const span = frames.at(-1).ts - frames[0].ts;
const mp4 = join(OUT, `video-${tag}.mp4`);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(FRAMES, 'list.ffconcat'),
  '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
rmSync(FRAMES, { recursive: true, force: true });
console.log(JSON.stringify({ mp4, frames: frames.length, avgFps: +(frames.length / span).toFixed(1), seconds: +span.toFixed(1), dpr, errors }));
