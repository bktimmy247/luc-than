// QA: one detail frame for the whole roster (Tich Dao is the reference).
//
// Opens EVERY hero of the live roster at 420x900 and asserts, with numbers:
//   1. #hvHeroDetailRoot carries data-vc-layout (shared 9:16 frame)
//   2. .hstage paints no per-hero showcase jpg (background-image: none)
//   3. the idle canvas is visible (display, box, and real alpha pixels)
//   4. the measured foot line (median of the per-frame foot band sampled over one whole idle
//      loop: opaque alpha, >=2px horizontal run, 15-85% of the cell width - sparks/ground
//      haze at the canvas edge do not count) sits within 6px of .vc-power-row's top
//   5. no broken image inside the detail root
//   6. the header name is live text (font-size > 0, no background image)
//
// Usage: node scripts/qa-hero-detail-frame.mjs [--port 18107] [--json out.json] [--only id,id]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const argOf = (flag, dflt) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : dflt; };
const PORT = Number(argOf('--port', 18107));
const OUT = argOf('--json', 'tmp/hero-detail-frame-qa.json');
const ONLY = (argOf('--only', '') || '').split(',').filter(Boolean);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = `http://127.0.0.1:${PORT}`;
const MAX_GAP_PX = 6;

function startServer() {
  const proc = spawn(process.execPath, ['scripts/qa-static-server.mjs', String(PORT)], { stdio: 'ignore' });
  return new Promise(async resolve => {
    for (let i = 0; i < 60; i++) {
      try { const r = await fetch(`${BASE}/index.html`); if (r.ok) return resolve(proc); } catch {}
      await new Promise(r => setTimeout(r, 250));
    }
    throw new Error('static server did not start');
  });
}

async function launchChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'hd-frame-qa-'));
  const dbg = PORT + 100;
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=420,900', 'about:blank'], { stdio: 'ignore' });
  const base = `http://127.0.0.1:${dbg}`;
  for (let i = 0; i < 80; i++) { try { const r = await fetch(base + '/json/version'); if (r.ok) break; } catch {} await new Promise(r => setTimeout(r, 300)); }
  const list = await (await fetch(base + '/json/list')).json();
  return { proc, profile, page: list.find(t => t.type === 'page') };
}

async function attach(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws fail')); });
  let id = 0; const pending = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}, t = 90000) => new Promise((res, rej) => {
    const myId = ++id; const timer = setTimeout(() => { pending.delete(myId); rej(new Error('timeout ' + method)); }, t);
    pending.set(myId, m => { clearTimeout(timer); m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); });
    ws.send(JSON.stringify({ id: myId, method, params }));
  });
  return {
    send,
    close: () => ws.close(),
    async eval(expr, t = 90000) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }, t);
      if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result?.value;
    },
    async goto(url, ms = 1500) { await send('Page.enable'); await send('Page.navigate', { url }); await new Promise(r => setTimeout(r, ms)); },
    async resize(w, h, dsf = 1) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dsf, mobile: false, screenWidth: w, screenHeight: h }); },
  };
}

// Assertion probe. Everything here is measured from the live DOM + canvas alpha.
const PROBE = `(async function(){
  const fails = [];
  const R = el => { const r = el.getBoundingClientRect(); return {x:+r.x.toFixed(2),y:+r.y.toFixed(2),w:+r.width.toFixed(2),h:+r.height.toFixed(2),top:+r.top.toFixed(2),bottom:+r.bottom.toFixed(2)}; };
  const root = document.getElementById('hvHeroDetailRoot');
  if (!root) return {fails:['no detail root']};
  if (!root.hasAttribute('data-vc-layout')) fails.push('no data-vc-layout');
  const stage = document.querySelector('#hdBody > .hstage');
  if (!stage) return {fails:[...fails,'no .hstage']};
  const bg = getComputedStyle(stage).backgroundImage;
  if (bg && bg !== 'none') fails.push('hstage background: ' + bg.slice(0, 60));
  const power = stage.querySelector('.vc-power-row');
  if (!power) fails.push('no .vc-power-row');
  const canvas = stage.querySelector(':scope > canvas');
  let art = null, gap = null, bboxGap = null, figH = null;
  if (!canvas) fails.push('no idle canvas');
  else {
    const cs = getComputedStyle(canvas);
    const box = R(canvas);
    if (cs.display === 'none' || box.w < 8 || box.h < 8) fails.push('canvas hidden/zero: ' + cs.display + ' ' + box.w + 'x' + box.h);
    const sw = 96, sh = Math.max(8, Math.round(sw * canvas.height / canvas.width));
    const s = document.createElement('canvas'); s.width = sw; s.height = sh;
    const c = s.getContext('2d', {willReadFrequently:true});
    const x0 = Math.floor(sw * 0.15), x1 = Math.ceil(sw * 0.85);
    // The idle is animated: sample frames evenly over ONE WHOLE LOOP (metadata duration when
    // there is an authored atlas, else ~2s) and take the MEDIAN foot line. A single spark, or
    // the bobbing phase the probe happens to catch, can no longer decide the verdict.
    const heroId = stage.dataset.heroId || '';
    const meta = (typeof AUTHORED_DETAIL_IDLE === 'object' && AUTHORED_DETAIL_IDLE[heroId]) || null;
    const loop = meta && meta.durationMs > 200 ? meta.durationMs : 0;
    const N = loop ? 16 : 14;
    const step = loop ? Math.min(400, Math.max(40, loop / N)) : 150;
    const foots = [], bots = [], tops = [];
    for (let i = 0; i < N; i++) {
      c.clearRect(0, 0, sw, sh);
      c.drawImage(canvas, 0, 0, sw, sh);
      const d = c.getImageData(0,0,sw,sh).data;
      let top = -1, bottom = -1, foot = -1;
      for (let y = 0; y < sh; y++) {
        let row = false, run = 0;
        for (let x = 0; x < sw; x++) {
          const a = d[(y*sw+x)*4+3];
          if (a > 8) row = true;
          if (x >= x0 && x < x1) { if (a > 90) { if (++run >= 2) foot = y; } else run = 0; }
        }
        if (!row) continue;
        if (top < 0) top = y;
        bottom = y;
      }
      if (bottom >= 0) {
        tops.push(top / sh); bots.push((bottom + 1) / sh);
        if (foot >= 0) foots.push((foot + 1) / sh);
      }
      await new Promise(r => setTimeout(r, step));
    }
    const med = a => { const v = [...a].sort((x, y) => x - y); const m = v.length >> 1; return v.length ? (v.length % 2 ? v[m] : (v[m-1] + v[m]) / 2) : null; };
    const footMed = med(foots), bboxBotMed = med(bots);
    if (bboxBotMed == null) fails.push('canvas has no visible pixels');
    else {
      art = {figTop: +(med(tops)).toFixed(4), figBottom: +bboxBotMed.toFixed(4), foot: footMed == null ? null : +footMed.toFixed(4),
        frames: foots.length, loopMs: loop || null, footSpread: foots.length ? +(Math.max(...foots) - Math.min(...foots)).toFixed(4) : null};
      figH = +((bboxBotMed - med(tops))).toFixed(4);
      const anchor = footMed == null ? bboxBotMed : footMed;
      if (power) {
        const p = R(power);
        gap = +((p.top - (box.top + anchor * box.h))).toFixed(2);
        bboxGap = +((p.top - (box.top + bboxBotMed * box.h))).toFixed(2);
        if (Math.abs(gap) > ${MAX_GAP_PX}) fails.push('foot off power-row: ' + gap + 'px');
        const declared = parseFloat(root.dataset.vcIdleFoot || '');
        if (Number.isFinite(declared) && Math.abs(declared - anchor) > 0.03) {
          fails.push('runtime foot ' + declared.toFixed(4) + ' vs live ' + anchor.toFixed(4));
        }
      }
    }
    if (canvas.classList.contains('vc-idle-fitting')) fails.push('canvas still fitting');
  }
  // Skill seals: the three detail shortcuts must show a real <img> (naturalWidth > 0),
  // never a lettered seal — the owner-approved icon set replaced the letter placeholders.
  const seals = [];
  for (const slot of ['basic', 'ultimate', 'passive']) {
    const cell = root.querySelector('.hv-scene-skill[data-skill-slot="' + slot + '"]');
    const seal = cell && cell.querySelector('.hv-scene-skill-seal');
    if (!seal) { seals.push({ slot, kind: 'missing' }); fails.push('seal missing: ' + slot); continue; }
    const img = seal.querySelector('img');
    const letter = seal.classList.contains('vc-letter-seal');
    const loaded = !!(img && img.complete && img.naturalWidth > 0);
    seals.push({ slot, kind: img ? 'img' : (letter ? 'letter' : 'empty'), letter,
      src: img ? img.getAttribute('src') : null, nw: img ? img.naturalWidth : 0, text: img ? '' : (seal.textContent || '').trim() });
    if (!loaded) fails.push('seal not loaded img: ' + slot + (img ? ' src=' + img.getAttribute('src') : ' (letter "' + (seal.textContent || '').trim() + '")'));
  }
  const broken = [...root.querySelectorAll('img')].filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src'));
  if (broken.length) fails.push('broken img: ' + broken.slice(0, 3).join(','));
  const title = root.querySelector('[data-hd-title]');
  let titleInfo = null;
  if (!title) fails.push('no title');
  else {
    const tcs = getComputedStyle(title);
    titleInfo = {text: (title.textContent || '').trim(), fs: +parseFloat(tcs.fontSize).toFixed(2), bg: tcs.backgroundImage};
    if (!titleInfo.text) fails.push('title empty');
    if (titleInfo.bg !== 'none') fails.push('title painted as image');
    if (!(titleInfo.fs >= 10)) fails.push('title font-size ' + titleInfo.fs);
  }
  return {
    heroId: stage.dataset.heroId || root.dataset.heroId || '',
    fails, gap, bboxGap, figH, art,
    stage: R(stage), power: power ? R(power) : null,
    canvas: canvas ? {...R(canvas), id: canvas.id, iw: canvas.width, ih: canvas.height} : null,
    idleH: root.style.getPropertyValue('--vc-idle-h') || '',
    shiftU: root.style.getPropertyValue('--vc-idle-shift-u') || '',
    fit: root.dataset.vcIdleFit || '',
    title: titleInfo,
    seals,
    sealLetters: seals.filter(s => s.kind === 'letter').map(s => s.slot),
  };
})()`;

const server = await startServer();
const chrome = await launchChrome();
const c = await attach(chrome.page.webSocketDebuggerUrl);
const rows = [];
let rosterCount = 0, rosterSource = '';
try {
  await c.resize(420, 900, 1);
  await c.goto(`${BASE}/index.html?qa=unlock-all`, 1500);
  await c.eval(`new Promise(res=>{const t0=Date.now();(function p(){const n=(typeof DATA!=='undefined'&&DATA.heroes)?Object.keys(DATA.heroes).length:0;if(typeof navTo==='function'&&document.getElementById('hvLoginContinue')&&n>20)return res(n);if(Date.now()-t0>40000)return res(-1);setTimeout(p,200);})();})`);
  await c.eval(`(function(){document.getElementById('hvLoginContinue')?.click();const b=document.getElementById('hvBoot');if(b)b.style.setProperty('display','none','important');return 1;})()`);
  await new Promise(r => setTimeout(r, 1200));
  const meta = await c.eval(`(function(){
    const roster = (typeof activeRosterIds === 'function') ? activeRosterIds() : [];
    return {
      roster: roster,
      rosterArray: typeof OFFICIAL_ROSTER_12_IDS !== 'undefined' ? OFFICIAL_ROSTER_12_IDS.length : -1,
      dataHeroes: (typeof DATA !== 'undefined' && DATA.heroes) ? Object.keys(DATA.heroes).length : -1,
      authored: (typeof AUTHORED_DETAIL_IDLE !== 'undefined') ? Object.keys(AUTHORED_DETAIL_IDLE).length : -1,
      cards: document.querySelectorAll('[data-hero-id]:not(.hstage)').length,
    };
  })()`);
  rosterSource = `activeRosterIds()=${meta.roster.length}, OFFICIAL_ROSTER_12_IDS=${meta.rosterArray}, DATA.heroes=${meta.dataHeroes}, AUTHORED_DETAIL_IDLE=${meta.authored}, hero cards rendered=${meta.cards}`;
  let ids = meta.roster;
  if (ONLY.length) ids = ids.filter(id => ONLY.includes(id));
  rosterCount = ids.length;
  for (const id of ids) {
    try {
      await c.eval(`(async()=>{if(typeof navTo==='function')navTo('heroes');await new Promise(r=>setTimeout(r,450));return 1;})()`);
      const opened = await c.eval(`new Promise(res=>{const t0=Date.now();const id=${JSON.stringify(id)};(function p(){const card=document.querySelector('[data-hero-id="'+id+'"]:not(.hstage)');if(card){card.click();return res(true);}if(Date.now()-t0>15000){return res(false);}if(typeof renderHeroes==='function'&&Date.now()-t0>2000)renderHeroes();setTimeout(p,300);})();})`);
      if (!opened) { rows.push({ heroId: id, fails: ['roster card missing'], gap: null }); continue; }
      // Chờ canvas CỦA TƯỚNG NÀY đo xong (canvas được tạo lại mỗi lần mở), tối đa 10s.
      await c.eval(`new Promise(res=>{const t0=Date.now();const id=${JSON.stringify(id)};(function p(){const stage=document.querySelector('#hdBody > .hstage');const cv=stage&&stage.querySelector(':scope > canvas');const st=cv&&cv.dataset.vcIdleFit;if(stage&&stage.dataset.heroId===id&&st==='ok')return res('ok');if(Date.now()-t0>10000)return res(st||'');setTimeout(p,120);})();})`);
      const row = await c.eval(PROBE);
      rows.push({ heroId: id, ...row });
    } catch (e) {
      rows.push({ heroId: id, fails: ['probe error: ' + e.message], gap: null });
    }
  }
} finally {
  try { c.close(); } catch {}
  try { chrome.proc.kill('SIGKILL'); } catch {}
  await new Promise(r => setTimeout(r, 600));
  try { rmSync(chrome.profile, { recursive: true, force: true }); } catch {}
  try { server.kill('SIGKILL'); } catch {}
}

const failed = rows.filter(r => (r.fails || []).length);
const pad = s => String(s).padEnd(26);
console.log('\nROSTER: ' + rosterSource);
console.log('Tested: ' + rows.length + ' heroes, PASS ' + (rows.length - failed.length) + ', FAIL ' + failed.length + '\n');
console.log(pad('HERO') + pad('HEIGHT%') + pad('SHIFT_U') + pad('FOOT GAP') + pad('SILH. GAP') + pad('FOOT') + pad('TITLE') + pad('SEALS') + 'RESULT');
for (const r of rows) {
  const ok = !(r.fails || []).length;
  const seals = (r.seals || []).map(s => s.kind === 'img' ? s.slot[0] + ':' + s.nw : s.slot[0] + ':' + s.kind).join(' ');
  console.log(pad(r.heroId) + pad(r.idleH || '-') + pad(r.shiftU || '-') + pad(r.gap == null ? '-' : r.gap + 'px') +
    pad(r.bboxGap == null ? '-' : r.bboxGap + 'px') + pad(r.art && r.art.foot != null ? r.art.foot : '-') +
    pad(r.title && r.title.text ? 'text ' + r.title.fs + 'px' : '-') + pad(seals || '-') + (ok ? 'PASS' : 'FAIL: ' + r.fails.join('; ')));
}
const letterRows = rows.filter(r => (r.sealLetters || []).length);
console.log('\nSeal letters remaining (' + letterRows.length + '): ' + (letterRows.map(r => r.heroId + '[' + r.sealLetters.join('/') + ']').join(', ') || 'none'));
writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), rosterSource, maxGapPx: MAX_GAP_PX, rows }, null, 2), 'utf8');
console.log('\nWrote ' + OUT);
if (failed.length) {
  console.log('FAIL list: ' + failed.map(r => r.heroId).join(', '));
  process.exitCode = 1;
}
