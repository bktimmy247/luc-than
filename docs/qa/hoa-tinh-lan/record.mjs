// QA OVERLAY video (not a clean build): records basic + ultimate of Hoả Tinh Lân from .qa/battle-overlay.html.
// Video = CDP screencast. Audio = rebuilt with ffmpeg from the SAME wav files at the times HonVietSfx.play was
// called in the page (logged in-page), so the mp4 shows true cue/visual sync. Damage pops are logged too.
import { launch, attach } from './qa-run.mjs';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
const OUT = 'C:/Users/Admin/aicoworker/openclaw/workspace-main/tmp/hoa-tinh-lan-1201';
const WORK = 'C:/lt/wt-hoa-tinh-lan/.qa/rec';
const PORT = '18471', SFX = { dist: 'C:/lt/luc-than-main/dist/assets/audio/sfx/', wt: 'C:/lt/wt-hoa-tinh-lan/assets/audio/sfx/' };
mkdirSync(OUT, { recursive: true }); mkdirSync(WORK, { recursive: true });
const P = (sid, slot) => ({ id: 'p-' + sid, sourceId: sid, team: 'player', slot });
const E = (sid, slot) => ({ id: 'e-' + sid + slot, sourceId: sid, team: 'enemy', slot, accent: '#ed806b' });
const cfg = { heroes: [P('hero_splus_hoa_tinh_lan', 0), P('khaos', 1), P('bach_dien', 2), E('luc_anh', 0), E('dinh_loi', 1), E('ong_hang_pho', 3)], timingScale: 1 };
const server = spawn('python', ['C:/lt/wt-hoa-tinh-lan/.qa/server.py', PORT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1000));
const b = await launch({ width: 1280, height: 720 });
const report = {};
async function record(tag, action, seconds) {
  const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await c.eval(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await c.goto(`http://127.0.0.1:${PORT}/battle.html?qaPhase01=1`, 3000);
  await c.eval(`window.__vErr=[];addEventListener('error',e=>__vErr.push(e.message));1`);
  await c.send('Runtime.evaluate', { expression: 'window.__waitUnits=new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits().length>=2){clearInterval(t);r(true);}},100);});', returnByValue: true });
  await c.eval('window.__waitUnits', { timeoutMs: 15000 });
  await c.eval(`document.getElementById('startBattle').click();1`);
  await new Promise(r => setTimeout(r, 2500));
  // in-page logs: sfx plays (cue, ms) + damage events by Hoả Tinh Lân
  await c.eval(`(()=>{window.__sfxLog=[];window.__dmgLog=[];const S=window.HonVietSfx;const op=S.play;S.play=function(cue,o){__sfxLog.push({cue,t:performance.now(),rate:o&&o.playbackRate||1});return op.apply(this,arguments)};
    const ev=window.__HON_VIET__;setInterval(()=>{},1000);
    const e=typeof splusCombat==='function'?splusCombat():null;
    const hp={};for(const u of ev.getUnits())hp[u.id]=u.hp;window.__dmgPoll=setInterval(()=>{for(const u of ev.getUnits()){if(u.team!=='player'&&u.hp<hp[u.id])__dmgLog.push({t:performance.now(),target:u.id,amount:hp[u.id]-u.hp});hp[u.id]=u.hp;}},4);return 1})()`);
  const frames = [];
  c.onEvent(m => { if (m.method !== 'Page.screencastFrame') return; frames.push({ data: m.params.data, ts: m.params.metadata.timestamp }); c.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {}); });
  const t0wall = Date.now() / 1000;
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
  await new Promise(r => setTimeout(r, 400));
  const pageNow0 = await c.eval('performance.now()'); const wall0 = Date.now() / 1000;
  await c.eval(`void(window.__f=__HON_VIET__.qaForceAuthoredAction('p-hero_splus_hoa_tinh_lan','${action}'))`);
  await new Promise(r => setTimeout(r, seconds * 1000));
  await c.send('Page.stopScreencast').catch(() => {});
  const sfxLog = JSON.parse(await c.eval('JSON.stringify(__sfxLog)'));
  const dmgLog = JSON.parse(await c.eval('JSON.stringify(__dmgLog)'));
  const qa = JSON.parse(await c.eval('JSON.stringify(window.__HV_AUTHORED_QA?.()||{})'));
  const errors = JSON.parse(await c.eval('JSON.stringify(__vErr)'));
  await c.close();
  // map page time -> screencast timestamp (both wall clock based)
  const toTs = t => wall0 + (t - pageNow0) / 1000;
  const FR = join(WORK, tag); rmSync(FR, { recursive: true, force: true }); mkdirSync(FR, { recursive: true });
  const T0 = frames[0].ts, lines = ['ffconcat version 1.0'];
  frames.forEach((f, i) => { const n = String(i).padStart(5, '0') + '.jpg'; writeFileSync(join(FR, n), Buffer.from(f.data, 'base64')); lines.push(`file '${n}'`, `duration ${(i + 1 < frames.length ? Math.max(.001, frames[i + 1].ts - f.ts) : .05).toFixed(4)}`); });
  lines.push(`file '${String(frames.length - 1).padStart(5, '0')}.jpg'`);
  writeFileSync(join(FR, 'list.ffconcat'), lines.join('\n') + '\n');
  const cues = cfgCues(); const inputs = [], filt = []; let k = 0;
  for (const s of sfxLog) { const f = cues[s.cue]; if (!f) continue; const at = Math.max(0, (toTs(s.t) - T0) * 1000); inputs.push('-i', f); filt.push(`[${k + 1}:a]aresample=44100,asetrate=44100*${s.rate},aresample=44100,adelay=${Math.round(at)}|${Math.round(at)}[a${k}]`); k++; }
  const mp4 = join(OUT, `hoa-tinh-lan-${tag}.mp4`);
  const args = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(FR, 'list.ffconcat'), ...inputs];
  if (k) args.push('-filter_complex', filt.join(';') + ';' + Array.from({ length: k }, (_, i) => `[a${i}]`).join('') + `amix=inputs=${k}:normalize=0[aout]`, '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '128k');
  args.push('-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-shortest', mp4);
  execFileSync('ffmpeg', args);
  rmSync(FR, { recursive: true, force: true });
  const rel = t => Math.round((toTs(t) - T0) * 1000);
  report[tag] = { mp4, frames: frames.length, errors, sfx: sfxLog.map(s => ({ cue: s.cue, ms: rel(s.t), file: !!cues[s.cue] })), damage: dmgLog.map(d => ({ ms: rel(d.t), target: d.target, amount: Math.round(d.amount), action: d.action })), qaStage: qa.actions };
}
function cfgCues() {
  const m = {}; const add = (cue, rel) => { const p = existsSync(SFX.wt + rel) ? SFX.wt + rel : SFX.dist + rel; if (existsSync(p)) m[cue] = p; };
  const hero = JSON.parse(execFileSync('node', ['-e', "process.stdout.write(require('fs').readFileSync('C:/lt/wt-hoa-tinh-lan/assets/characters/hoa-tinh-lan/hero.json','utf8'))"]).toString());
  for (const [k, v] of Object.entries(hero.sfx)) add(k, v);
  add('ulti-name', 'ulti-name.wav'); add('ulti-name', 'ulti-name.mp3');
  return m;
}
try {
  await record('basic', 'basic', 7);
  await record('ulti', 'ultimate', 9);
} finally { await b.kill(); server.kill(); }
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1).slice(0, 6000));
