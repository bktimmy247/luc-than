// Tap-to-battle timing probe (no deps): static server + headless Chrome over CDP.
// Usage: node tests/e2e/tap-to-battle.mjs <distDir> <outDir> [label]
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import os from 'node:os';

const dist = resolve(process.argv[2] || 'dist');
const outDir = resolve(process.argv[3] || 'artifacts/tap-to-battle');
const label = process.argv[4] || 'run';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = join(dist, p);
  if (!f.startsWith(dist) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  try { const b = await readFile(f); res.writeHead(200, { 'content-type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'max-age=3600' }); res.end(b); }
  catch { res.writeHead(500); res.end(); }
});
// Stub /api so the guest flow does not hang on network.
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const chromeCandidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
const chrome = chromeCandidates.find(p => existsSync(p));
const profile = join(os.tmpdir(), 'tap2battle-' + Date.now());
const dbgPort = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-sandbox', 'about:blank'], { stdio: 'ignore' });
let wsUrl;
for (let i = 0; i < 100 && !wsUrl; i++) { await sleep(150); try { const j = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json(); wsUrl = j.find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) throw new Error('no CDP');
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pending = new Map(); const listeners = [];
ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const { r, j } = pending.get(m.id); pending.delete(m.id); m.error ? j(new Error(m.error.message)) : r(m.result); } else listeners.forEach(l => l(m)); };
const send = (method, params = {}) => new Promise((r, j) => { const i = ++id; pending.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
async function waitFor(expr, timeout = 30000, step = 100) { const t = Date.now(); while (Date.now() - t < timeout) { try { if (await ev(expr)) return true; } catch {} await sleep(step); } return false; }

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await send('Emulation.setUserAgentOverride', { userAgent: UA });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
// Probe installed before any page script: watches #battleScreen visibility via MutationObserver + rAF sampling.
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{ if(window.top!==window) return; const P=window.__T2B={samples:0,legacyVisible:false,legacyVisibleAt:[],ready:null,overlay:null,frameLoad:null,firstFrame:null,t0:null};
  const vis=()=>{ const el=document.getElementById('battleScreen'); if(!el) return false; const cs=getComputedStyle(el); const r=el.getBoundingClientRect(); return cs.display!=='none'&&cs.visibility!=='hidden'&&+cs.opacity>0&&r.width>0&&r.height>0; };
  const check=()=>{ P.samples++; if(vis()){ P.legacyVisible=true; if(P.legacyVisibleAt.length<50) P.legacyVisibleAt.push(P.t0==null?-1:Math.round(performance.now()-P.t0)); }
    if(P.t0!=null){ const ov=document.getElementById('hvBattleOverlay'); if(P.overlay==null&&ov&&ov.classList.contains('is-open')) P.overlay=Math.round(performance.now()-P.t0);
      const fr=document.getElementById('hvBattleFrame'); if(P.firstFrame==null&&fr){ try{ const d=fr.contentDocument; const cv=d&&[...d.querySelectorAll('canvas')].find(c=>c.width>32&&c.height>32&&c.getBoundingClientRect().width>0); if(cv){ const t=document.createElement('canvas'); t.width=24;t.height=24; const x=t.getContext('2d'); x.drawImage(cv,0,0,24,24); const px=x.getImageData(0,0,24,24).data; let n=0; for(let i=0;i<px.length;i+=4){ if(px[i+3]>0&&(px[i]+px[i+1]+px[i+2])>30) n++; } if(n>40) P.firstFrame=Math.round(performance.now()-P.t0); } }catch(e){} } } };
  const loop=()=>{ check(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  new MutationObserver(check).observe(document,{subtree:true,attributes:true,childList:true,attributeFilter:['class','style','hidden']});
  addEventListener('message',e=>{ if(e.data&&e.data.type==='battle-ready'&&P.t0!=null&&P.ready==null) P.ready=Math.round(performance.now()-P.t0); });
  document.addEventListener('load',e=>{ if(e.target&&e.target.id==='hvBattleFrame'&&P.t0!=null&&P.frameLoad==null&&e.target.src&&e.target.src!=='about:blank') P.frameLoad=Math.round(performance.now()-P.t0); },true);
})();` });

await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
await waitFor(`!!document.getElementById('hvLoginContinue')||typeof navTo==='function'`, 60000);
await sleep(1500);
await ev(`(()=>{const b=document.getElementById('hvLoginContinue'); if(b&&b.getBoundingClientRect().width) b.click(); return true;})()`);
await sleep(500);
// Wait for the resource boot loader (#hvBoot) to finish and leave the DOM.
if (!await waitFor(`window.HV_BOOT_DONE===true&&!document.getElementById('hvBoot')`, 120000, 250)) console.error('warn: boot loader still present');
// Dismiss any story/tutorial overlays by going to campaign directly.
await ev(`(navTo('campaign'),true)`);
const vis = sel => `(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(x).visibility!=='hidden';}); return !!e;})()`;
await sleep(800);
// Giang Hồ Đồ map overlay: "Vào ải" closes it to reveal the idle scene.
if (await waitFor(vis('[data-cm-go]'), 5000)) { await ev(`(()=>{const e=[...document.querySelectorAll('[data-cm-go]')].find(x=>x.getBoundingClientRect().width>0); e&&e.click(); return true;})()`); }
const okScene = await waitFor(vis('button[data-hv-afk-challenge]'), 20000);
if (!okScene) throw new Error('campaign scene Khiêu chiến not visible');
await sleep(1500);
// Khiêu chiến (opens formation preparation) then Xuất chiến = the tap into battle.
await ev(`(()=>{const e=[...document.querySelectorAll('button[data-hv-afk-challenge]')].find(x=>x.getBoundingClientRect().width>0); e.click(); return true;})()`);
if (!await waitFor(vis('[data-scene-action="launch"]'), 10000)) console.error('warn: launch button not visible');
await waitFor(`(()=>{const b=[...document.querySelectorAll('[data-scene-action="launch"]')].find(x=>x.getBoundingClientRect().width>0);return b&&!b.disabled;})()`, 10000);
await sleep(1200); // let the prep screen settle (prewarm window)
await mkdir(outDir, { recursive: true });
const shotsDir = join(outDir, 'frames'); await rm(shotsDir, { recursive: true, force: true }); await mkdir(shotsDir, { recursive: true });
const rect = await ev(`(()=>{const b=[...document.querySelectorAll('[data-scene-action="launch"]')].find(x=>x.getBoundingClientRect().width>0);const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
await ev(`(()=>{const P=window.__T2B;P.marks={};for(const n of ['launchPreparedBattle','startChapter','runBattle','startFight']){const f=window[n];if(typeof f!=='function')continue;window[n]=function(...a){if(P.marks[n]==null&&P.t0!=null)P.marks[n]=Math.round(performance.now()-P.t0);return f.apply(this,a);};}
  // t0 = the tap itself: the touchstart event timestamp (excludes CDP/headless input-dispatch latency).
  // t0 = when the game receives the tap (capturing click on window), so headless touch-emulation
  // dispatch latency (varies 100-400 ms run to run) is excluded from every number.
  addEventListener('click',()=>{if(P.armed&&!P.tapped){P.tapped=true;const now=performance.now();P.marks.inputDispatchMs=Math.round(now-P.armT);P.t0=now;}},true);
  P.armT=performance.now();P.t0=null;P.armed=true;return true;})()`);
await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x, y: rect.y }] });
await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
// Screenshots every 100 ms for 3 s, real-time scheduled.
const start = Date.now(); const shots = [];
for (let i = 0; i < 30; i++) {
  const due = start + i * 100; const wait = due - Date.now(); if (wait > 0) await sleep(wait);
  const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70, captureBeyondViewport: false });
  const f = join(shotsDir, `f${String(i).padStart(3, '0')}.jpg`); await writeFile(f, Buffer.from(s.data, 'base64')); shots.push({ i, at: Date.now() - start });
}
await waitFor(`window.__T2B.firstFrame!=null&&window.__T2B.ready!=null`, 15000);
const res = await ev(`JSON.parse(JSON.stringify(window.__T2B))`);
const result = { label, tapToOverlayMs: res.overlay, tapToIframeLoadMs: res.frameLoad, tapToBattleReadyMs: res.ready, tapToFirstFrameMs: res.firstFrame, legacyScreenVisible: res.legacyVisible, legacyVisibleAtMs: res.legacyVisibleAt, marks: res.marks, samples: res.samples, shots };
await writeFile(join(outDir, 'result.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ ...result, shots: shots.length }));
ws.close(); proc.kill(); server.close();
setTimeout(async () => { await rm(profile, { recursive: true, force: true }).catch(() => {}); process.exit(0); }, 800);
