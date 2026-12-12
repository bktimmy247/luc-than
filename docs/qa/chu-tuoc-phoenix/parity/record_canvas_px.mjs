// Read the LIVE page canvas pixels directly (not a re-dumped offscreen buffer) at the d=20 freeze,
// and measure torso orange% on that PNG with the same formula as render_live_inputs.py torso_orange.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
const OUT = resolve('docs/qa/chu-tuoc-phoenix/parity/livecanvas'); mkdirSync(OUT, { recursive: true });
const PORT = 18548, DBG = 9448, sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const server = spawn('python', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', 'dist'], { stdio: 'ignore' });
const profile = join(OUT, '_profile');
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression, awaitPromise = true) => { const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800)); return r.result.value; };
try {
  let list; for (let n = 0; n < 60 && !list; n++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json(); } catch {} }
  ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const P = (sid, slot) => ({ id: 'p-' + slot, sourceId: sid, team: 'player', slot }), E = (sid, slot) => ({ id: 'e-' + slot, sourceId: sid, team: 'enemy', slot });
  const FOES = ['khaos', 'hero_splus_kim_o_chien_than', 'hero_splus_bach_ho_sat_than', 'hero_splus_tam_lo_hong_nu', 'hero_splus_chuc_long_hoa_dong'], SLOTS = [0, 1, 2, 4, 3];
  const NE = 4;
  const cfg = { heroes: [P('hero_splus_chu_tuoc_hoa_than', 0), P('khaos', 1), ...FOES.slice(0, NE).map((f, k) => E(f, SLOTS[k]))], timingScale: 1 };
  await ev(`window.name=${JSON.stringify('hvBattleConfig:' + encodeURIComponent(JSON.stringify(cfg)))};1`);
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/battle.html?qaPhase01=1` });
  await sleep(3000);
  await ev(`new Promise(r=>{const t=setInterval(()=>{if(window.__HON_VIET__?.getUnits?.().length>=2){clearInterval(t);r(1)}},100)})`);
  await ev(`window.__vErr=[];addEventListener('error',e=>__vErr.push((e.message||'')+' @@ '+((e.error&&e.error.stack)||'').split('\\n').slice(0,4).join(' | ')));document.getElementById('startBattle')?.click();1`);
  await sleep(3000);
  await ev(`window.__HV_VFX_TIMING_PROOF_ENABLED=true;window.__HV_VFX_TIMING_PROOF=[];1`);
  const actor = await ev(`(__HON_VIET__.getUnits().find(u=>String(u.sourceId).includes('chu_tuoc'))||{}).id`);
  await ev(`void(window.__f=__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(actor)},'ultimate'));1`, false);
  const t0 = Date.now(); let gotIt = false, dump = null, pngDataUrl = null;
  while (Date.now() - t0 < 9000 && !gotIt) {
    await sleep(5);
    const bl0 = JSON.parse(await ev("JSON.stringify(window.__HV_SWEEP_BURNS?.()||[])") || '[]');
    const e0 = bl0.find(x => x.id === 'e-0');
    if (e0) {
      await ev('window.__HV_BURN_FREEZE_D=20;1'); await sleep(450);
      const bl = JSON.parse(await ev("JSON.stringify(window.__HV_SWEEP_BURNS?.()||[])") || '[]');
      const b0 = bl.find(x => x.id === 'e-0' && x.dbg && x.dbg.d === 20);
      if (b0) {
        // read the canvas pixels directly in-page via getImageData, base64-encode as PNG via a scratch canvas's toDataURL
        pngDataUrl = await ev(`(()=>{const c=document.querySelector('canvas');return c.toDataURL('image/png');})()`);
        dump = JSON.parse(await ev("JSON.stringify(window.__HV_BURN_DUMP?.())") || 'null');
        const burnsNow = JSON.parse(await ev("JSON.stringify(window.__HV_SWEEP_BURNS?.()||[])") || '[]');
        const e0now = burnsNow.find(x => x.id === 'e-0');
        if (dump && e0now) { dump.footDx = e0now.footDx; dump.footDy = e0now.footDy; dump.topDy = e0now.topDy; dump.rect = e0now.rect; dump.bhDev = e0now.bhDev; }
        await ev('window.__HV_BURN_FREEZE_D=null;1');
        gotIt = true;
      }
    }
  }
  if (pngDataUrl) writeFileSync(join(OUT, 'live-canvas-d20.png'), Buffer.from(pngDataUrl.split(',')[1], 'base64'));
  if (dump) writeFileSync(join(OUT, 'live-canvas-dump.json'), JSON.stringify(dump));
  console.log('done', !!pngDataUrl, !!dump);
} finally {
  try { chrome.kill(); } catch {}
  try { server.kill(); } catch {}
}
