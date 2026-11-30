// QA: record Thổ A's new basic (3 javelins, true dmg) and ultimate (shield front allies, no dmg) as MP4.
// node scripts/qa-tho-a-video.mjs <outDir> <port>
import { launch, attach } from './qa-run.mjs';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const OUT = process.argv[2] || 'C:/Users/Admin/aicoworker/openclaw/workspace-main/tmp/tho-a-1130';
const PORT = process.argv[3] || '18093';
mkdirSync(OUT, { recursive: true });

const P = (sid, slot) => ({ id: 'p-' + sid, sourceId: sid, team: 'player', slot });
const E = (sid, slot) => ({ id: 'e-' + sid + slot, sourceId: sid, team: 'enemy', slot, accent: '#ed806b' });
const cfg = { heroes: [
  P('hero_splus_tho_a', 0), P('khaos', 1), P('bach_dien', 2),
  E('hero_splus_cuong_dong', 0), E('hero_splus_hac_pha', 1), E('hero_splus_lac_an', 3)
], timingScale: 1 };

const b = await launch({ width: 390, height: 844 });
async function record(seconds, tag, actionFn) {
  const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: false, screenWidth: 390, screenHeight: 844 });
  await c.eval(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await c.goto(`http://127.0.0.1:${PORT}/battle.html?qaPhase01=1`, 3000);
  await c.eval(`window.__vErr=[];addEventListener('error',e=>__vErr.push(e.message));1`);
  await c.send('Runtime.evaluate', { expression: 'window.__waitUnits=new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits().length>=2){clearInterval(t);r(true);}},100);});', returnByValue: true });
  await c.eval('window.__waitUnits', { timeoutMs: 15000 });
  await c.eval(`document.getElementById('startBattle').click();1`);
  await new Promise(r => setTimeout(r, 2500));

  const frames = [];
  const onEvt = (m) => {
    if (m.method !== 'Page.screencastFrame') return;
    frames.push({ data: m.params.data, ts: m.params.metadata.timestamp });
    c.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
  };
  c.onEvent(onEvt);
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
  await actionFn(c);
  await new Promise(r => setTimeout(r, seconds * 1000));
  await c.send('Page.stopScreencast').catch(() => {});
  const errors = JSON.parse(await c.eval('JSON.stringify(window.__vErr)'));
  await c.close();

  if (frames.length < 10) { console.log(JSON.stringify({ tag, error: 'too few frames', frames: frames.length, errors })); return null; }
  const FRAMES = join(OUT, `frames-${tag}`);
  rmSync(FRAMES, { recursive: true, force: true }); mkdirSync(FRAMES, { recursive: true });
  const lines = ['ffconcat version 1.0'];
  frames.forEach((f, i) => {
    const name = String(i).padStart(5, '0') + '.jpg';
    writeFileSync(join(FRAMES, name), Buffer.from(f.data, 'base64'));
    const dur = i + 1 < frames.length ? Math.max(0.001, frames[i + 1].ts - f.ts) : 0.05;
    lines.push(`file '${name}'`, `duration ${dur.toFixed(4)}`);
  });
  lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`);
  writeFileSync(join(FRAMES, 'list.ffconcat'), lines.join('\n') + '\n');
  const mp4 = join(OUT, `tho-a-${tag}.mp4`);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(FRAMES, 'list.ffconcat'),
    '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-b:v', '1200k', mp4]);
  rmSync(FRAMES, { recursive: true, force: true });
  console.log(JSON.stringify({ tag, mp4, frames: frames.length, errors }));
  return mp4;
}

try {
  await record(14, 'atk', async (c) => {
    await c.eval(`void(window.__f1=__HON_VIET__.qaForceAuthoredAction('p-hero_splus_tho_a','basic'))`);
    await new Promise(r => setTimeout(r, 7000));
    await c.eval(`void(window.__f2=__HON_VIET__.qaForceAuthoredAction('p-hero_splus_tho_a','basic'))`);
  });
  await record(6, 'ulti', async (c) => {
    await c.eval(`void(window.__fu=__HON_VIET__.qaForceAuthoredAction('p-hero_splus_tho_a','ultimate'))`);
  });
} finally {
  await b.kill();
}
