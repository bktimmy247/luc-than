// Proof capture for Bang Lang: REAL battle at x1, 1280x720.
// Pass A (size): Bang Lang slot 0 + Hoa Tinh Lan slot 3 on the SAME front row, idle, uncropped PNG,
//                plus the renderer's own body height for every state (alpha bbox of D.spriteBody).
// Pass B (video): Bang Lang alone vs 2 enemies, x1; records her basic (lunge + slam) and forces the
//                ultimate through the generic QA hook qaForceAuthoredAction (needs ?qaPhase01=1).
// Usage: QA_PORT=18192 node scripts/qa-bang-lang-proof.mjs [seconds]
import { launch, attach } from './qa-run.mjs';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const PORT = Number(process.env.QA_PORT || 18192);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const OUT = 'C:/Users/Admin/aicoworker/openclaw/workspace-main/projects/luc-than-vfx-timing/proof/bang-lang';
const TMP = join('docs', 'qa', 'bang-lang', 'proof-frames');
const seconds = Number(process.argv[2] || 32);
const KEY = 'hero_splus_bang_lang';
const UID = 'p-hero_splus_bang_lang';

const served = await (await fetch(ORIGIN + '/battle.html')).text();
if (!served.includes('hero_splus_bang_lang')) {
  console.error(`WRONG BUILD on :${PORT} - served battle.html has no hero_splus_bang_lang (${served.length} bytes)`);
  process.exit(2);
}
if (!served.includes('qaForceAuthoredAction')) console.warn('WARN: dist has no qaForceAuthoredAction hook');

mkdirSync(OUT, { recursive: true });

const P = (sid, slot, extra = {}) => ({ id: 'p-' + sid, sourceId: sid, team: 'player', slot, ...extra });
const E = (sid, slot) => ({ id: 'e-' + sid + slot, sourceId: sid, team: 'enemy', slot, accent: '#ed806b' });

async function open(cfg, tag) {
  const b = await launch({ width: 1280, height: 720 });
  const c = await attach((await (await fetch(b.base + '/json/list')).json()).find(t => t.type === 'page').webSocketDebuggerUrl);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false, screenWidth: 1280, screenHeight: 720 });
  await c.eval(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await c.goto(ORIGIN + '/battle.html?qaPhase01=1&qa=' + tag, 4200);
  await c.eval(`(()=>{window.__pErr=[];addEventListener('error',e=>__pErr.push(e.message));})();1`);
  await c.eval(`document.getElementById('startBattle').click();1`);
  await new Promise(r => setTimeout(r, 2800));
  return { b, c };
}

// Renderer-truth measure: paint one frame of each state at the hero's battle scale on a scratch
// canvas and read the alpha bounding box (D.spriteBody = window.__HV_GHOST_DEBUG.spriteBody).
const MEASURE = `(()=>{
  const g=window.__HV_GHOST_DEBUG, HV=window.__HON_VIET__;
  const u=HV.getUnits().find(x=>x.sourceId==='${KEY}'||x.id==='${UID}');
  if(!g||!u)return JSON.stringify({error:'no unit/debug hook'});
  const d=g.def(u), scale=g.scale(u), out={unit:{id:u.id,x:Math.round(u.x),y:Math.round(u.y)},scale:+scale.toFixed(4),states:{}};
  for(const key of ['idle','run','basic','ultimate','hit','fall-die']){
    if(!d.clips[key])continue;
    const fix=g.clipFix(d,key)||1, cv=document.createElement('canvas');
    cv.width=900;cv.height=900;const ctx=cv.getContext('2d');
    const s=scale*fix;
    const ok=g.spriteBody(ctx,d,key,0,450,820,s,false);
    if(!ok){out.states[key]={error:'not-ready'};continue;}
    const px=ctx.getImageData(0,0,900,900).data;
    let x0=900,y0=900,x1=-1,y1=-1;
    for(let y=0;y<900;y++)for(let x=0;x<900;x++){if(px[(y*900+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
    out.states[key]={w:x1-x0+1,h:y1-y0+1,frameCell:key==='idle'?d.clips.idle.body:undefined};
  }
  return JSON.stringify(out);
})()`;

// ---- Pass A: size comparison, both idle in the same row
const sizeCfg = { heroes: [
  P(KEY, 1), P('hoa_tinh_lan', 0),
  E('hero_splus_cuong_dong', 0), E('hero_splus_thiem_ngan', 4)
], timingScale: 1 };
let measure = null;
{
  const { b, c } = await open(sizeCfg, 'proof-bl-size');
  for (let i = 0; i < 4; i++) {
    measure = JSON.parse(await c.eval(MEASURE));
    await new Promise(r => setTimeout(r, 1200));
  }
  await c.shot(join(OUT, 'bl-vs-htl-size.png'));
  writeFileSync(join(OUT, 'bl-body-measure.json'), JSON.stringify(measure, null, 1));
  await b.kill();
}

// ---- Pass B: motion video (basic lunge + ultimate + shield aura)
const vidCfg = { heroes: [
  P(KEY, 0, { energy: 0, hp: 4000, maxHp: 4000 }),
  E('hero_splus_cuong_dong', 0), E('hero_splus_thiem_ngan', 3)
], timingScale: 1 };
const { b, c } = await open(vidCfg, 'proof-bl-video');
const frames = [];
c.onEvent((m) => {
  if (m.method !== 'Page.screencastFrame') return;
  frames.push({ data: m.params.data, ts: m.params.metadata.timestamp });
  c.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
});
await c.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
await c.eval(`document.getElementById('autoButton').click();1`);

const st = () => c.eval(`(()=>{const u=window.__HON_VIET__.getUnits().find(x=>x.id==='${UID}');return u?{x:Math.round(u.x),hp:Math.round(u.hp),state:u.state,energy:Math.round(u.energy||0),shield:Math.round(u.shield||0)}:null;})()`);
const marks = [];
let sawAttack = false, sawUlt = false, ultForced = false, shieldShot = false;
const t0 = Date.now();
while (Date.now() - t0 < seconds * 1000) {
  await new Promise(r => setTimeout(r, 100));
  const s = await st().catch(() => null);
  if (!s) continue;
  const rel = +((Date.now() - t0) / 1000).toFixed(1);
  if (s.state === 'attack') {
    if (!sawAttack) marks.push({ t: rel, ev: 'basic-start', x: s.x });
    sawAttack = true;
  }
  if (sawAttack && !ultForced && (s.state === 'idle' || s.state === 'hit')) {
    ultForced = true;
    await c.eval(`void(window.__fu=window.__HON_VIET__.qaForceAuthoredAction('${UID}','ultimate'))`);
    marks.push({ t: rel, ev: 'force-ultimate' });
  }
  if (s.state === 'ultimate' && !sawUlt) { sawUlt = true; marks.push({ t: rel, ev: 'ultimate', energy: s.energy }); }
  if (s.shield > 0 && !shieldShot) {
    shieldShot = true;
    marks.push({ t: rel, ev: 'shield-up', shield: s.shield });
    await c.shot(join(OUT, 'bl-shield-aura.png'));
  }
}
await c.send('Page.stopScreencast').catch(() => {});
const measureVideo = JSON.parse(await c.eval(MEASURE).catch(() => '{}'));
writeFileSync(join(OUT, 'bl-body-measure-video.json'), JSON.stringify(measureVideo, null, 1));
const errRaw = await c.eval('JSON.stringify(window.__pErr || [])').catch(() => '[]');
const paints = await c.eval('String(window.__HV_SHIELD_PAINTS||0)').catch(() => '0');
marks.push({ ev: 'shield-paints', frames: Number(paints) });
await b.kill();
writeFileSync(join(OUT, 'qa-marks.json'), JSON.stringify({ marks, seconds, measure }, null, 1));

if (frames.length < 10) { console.log(JSON.stringify({ error: 'too few frames', frames: frames.length, errors: errRaw })); process.exit(1); }
rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });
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
const mp4 = join(OUT, 'bl-battle-x1.mp4');
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(TMP, 'list.ffconcat'),
  '-vf', 'fps=30,scale=1280:720', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4]);
console.log(JSON.stringify({ mp4, frames: frames.length, seconds: +span.toFixed(1), sawAttack, sawUlt, shieldShot, marks, errors: JSON.parse(errRaw || '[]'), measure }));
