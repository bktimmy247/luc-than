#!/usr/bin/env node
// S2 guardrails: drives the built dist (390x844, portrait) through the real
// guest -> hub -> campaign -> battle -> result -> back flow, and pins:
//   1. structure goldens (DOM text / ids / visibility of key elements)
//   2. screenshot goldens with a tolerant pixel diff (masked animated regions)
//   3. negative guards (retired screens must never come back)
//   4. the save migration mong_gioi_save_v1 -> an_ba_dao_save_v1
//
// No npm dependencies: static server + headless Chrome over CDP + a tiny PNG
// decoder (zlib) for the pixel diff. Reuses the stack of tests/e2e/tap-to-battle.mjs.
//
// Usage:
//   node tests/e2e/guardrails.mjs --dist dist --out artifacts/guardrails
//   node tests/e2e/guardrails.mjs --update          # regenerate goldens for THIS platform
//   node tests/e2e/guardrails.mjs --only-flow       # skip golden comparisons
// Env: CHROME_PATH points at the Chrome/Chromium binary (CI sets it).
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, mkdir, writeFile, rm, readdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';

const argv = process.argv.slice(2);
const arg = (name, fallback = null) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : i >= 0 ? true : fallback;
};
const DIST = resolve(arg('--dist', 'dist'));
const OUT = resolve(arg('--out', 'artifacts/guardrails'));
const UPDATE = Boolean(arg('--update', false));
const ONLY_FLOW = Boolean(arg('--only-flow', false));
const STRICT_SCREENS = Boolean(arg('--strict-screens', false));
const CI = Boolean(arg('--ci', false));
const PLATFORM = process.platform; // win32 | linux | darwin
const GOLDEN_ROOT = resolve(arg('--golden', 'tests/golden/guardrails'));
const VIEWPORT = { width: 390, height: 844 };
const TOLERANCE = 12; // per-channel delta counted as a differing pixel
const MAX_DIFF_RATIO = 0.004; // 0.4% of pixels

const checks = [];
const notes = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok: Boolean(ok), detail: String(detail) });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`);
  return Boolean(ok);
}
function note(msg) {
  notes.push(msg);
  console.log('note ' + msg);
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ---------------------------------------------------------------------------
// Static server for dist (same MIME table as the existing tap-to-battle e2e).
// ---------------------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.apng': 'image/apng', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf'
};
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
  try {
    const b = await readFile(f);
    res.writeHead(200, { 'content-type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(b);
  } catch { res.writeHead(500); res.end(); }
});

// ---------------------------------------------------------------------------
// PNG decode (8-bit, non-interlaced; colour types 0/2/4/6) + tolerant diff.
// ---------------------------------------------------------------------------
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let off = 8, width = 0, height = 0, colorType = 6, bitDepth = 8, interlace = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    off += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9]; interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
  }
  if (bitDepth !== 8 || interlace !== 0) throw new Error(`unsupported PNG (depth ${bitDepth}, interlace ${interlace})`);
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error('unsupported colour type ' + colorType);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const line = raw.subarray(pos, pos + stride);
    pos += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= channels ? prev[x - channels] : 0;
      const v = line[x];
      let r;
      switch (filter) {
        case 0: r = v; break;
        case 1: r = v + a; break;
        case 2: r = v + b; break;
        case 3: r = v + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
          break;
        }
        default: throw new Error('bad filter ' + filter);
      }
      cur[x] = r & 0xff;
    }
  }
  return { width, height, channels, data: out };
}

function diffPng(bufA, bufB, masks = []) {
  const a = decodePng(bufA), b = decodePng(bufB);
  if (a.width !== b.width || a.height !== b.height) {
    return { ok: false, reason: `size ${a.width}x${a.height} != ${b.width}x${b.height}`, ratio: 1, diff: a.width * a.height };
  }
  const { width, height, channels } = a;
  let diff = 0, total = 0, minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (masks.some(([mx, my, mw, mh]) => x >= mx && x < mx + mw && y >= my && y < my + mh)) continue;
      const i = (y * width + x) * channels, j = i; // same geometry
      const dr = Math.abs(a.data[i] - b.data[j]);
      const dg = Math.abs(a.data[i + 1] - b.data[j + 1]);
      const db = Math.abs(a.data[i + 2] - b.data[j + 2]);
      total++;
      if (Math.max(dr, dg, db) > TOLERANCE) {
        diff++;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  const ratio = total ? diff / total : 0;
  return {
    ok: ratio <= MAX_DIFF_RATIO, ratio, diff, total,
    bbox: maxX >= 0 ? [minX, minY, maxX - minX + 1, maxY - minY + 1] : null
  };
}

// ---------------------------------------------------------------------------
// Browser (headless Chrome via CDP).
// ---------------------------------------------------------------------------
async function startBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ].filter(Boolean);
  const chrome = candidates.find((p) => existsSync(p));
  if (!chrome) throw new Error('no Chrome/Chromium found (set CHROME_PATH)');
  const profile = join(os.tmpdir(), 'gr-' + Date.now() + '-' + Math.floor(Math.random() * 1e6));
  const dbg = 9200 + Math.floor(Math.random() * 600);
  const proc = spawn(chrome, [
    '--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
    '--disable-gpu-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'
  ], { stdio: 'ignore' });
  let wsUrl;
  for (let i = 0; i < 120 && !wsUrl; i++) {
    await sleep(150);
    try {
      const j = await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json();
      wsUrl = j.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
    } catch {}
  }
  if (!wsUrl) throw new Error('no CDP endpoint');
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { r, j } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? j(new Error(m.error.message)) : r(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((r, j) => {
    const i = ++id; pending.set(i, { r, j });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  return { chrome, proc, ws, send, profile };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  const b = await startBrowser();
  const { send } = b;
  const ev = async (expression, ctx = null) => {
    const params = { expression, awaitPromise: true, returnByValue: true };
    if (ctx) params.contextId = ctx;
    const r = await send('Runtime.evaluate', params);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const inFrame = (expr) => `(()=>{const f=document.getElementById('hvBattleFrame');if(!f||!f.contentDocument)return null;const w=f.contentWindow;return w.eval(${JSON.stringify(expr)});})()`;
  async function waitFor(expr, timeout = 30000, step = 100) {
    const t = Date.now();
    while (Date.now() - t < timeout) {
      try { if (await ev(expr)) return true; } catch {}
      await sleep(step);
    }
    return false;
  }
  const shot = async (name) => {
    await ev(`(()=>{const t=document.getElementById('toast');if(t)t.classList.remove('show');return true;})()`);
    await sleep(60);
    const s = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const buf = Buffer.from(s.data, 'base64');
    await writeFile(join(OUT, name + '.png'), buf);
    return buf;
  };

  // Deterministic boot: fixed RNG seed, reduced motion, no transitions.
  const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setUserAgentOverride', { userAgent: UA });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{
      let s=20261206;
      Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
      window.__GR={};
      addEventListener('message',(e)=>{const m=e.data;if(!m||m.source!=='hon-viet-battle')return;if(m.type==='battle-ready'&&__GR.tapAt&&__GR.readyMs==null)__GR.readyMs=Math.round(performance.now()-__GR.tapAt);if(m.type==='battle-result'&&__GR.tapAt&&__GR.resultMs==null)__GR.resultMs=Math.round(performance.now()-__GR.tapAt);});
      // Zero the durations instead of removing the animations: many screens end at
      // opacity/transform set by the LAST keyframe with fill-mode both, so
      // animation:none would leave them stuck at their (hidden) base style.
      const css='*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important}';
      const add=()=>{try{const st=document.createElement('style');st.textContent=css;document.head&&document.head.appendChild(st);}catch(e){}};
      if(document.head)add();else addEventListener('DOMContentLoaded',add,{once:true});
    })();`
  });

  // ---- static negative guards (built dist + the html sources) -----------------
  const REPO_ROOT = resolve(DIST, '..');
  const staticTargets = [['dist', DIST], ['src', REPO_ROOT]]
    .map(([label, dir]) => ({ label, index: join(dir, 'index.html'), battle: join(dir, 'battle.html') }))
    .filter((t) => existsSync(t.index) && existsSync(t.battle));
  check('neg.targets-found', staticTargets.length > 0, staticTargets.map((t) => t.label).join(','));
  for (const target of staticTargets) {
    const idxHtml = readFileSync(target.index, 'utf8');
    const batHtml = readFileSync(target.battle, 'utf8');
    const p = target.label + '.';
    check(`neg.${p}battle.no-introPanel`, !/id="introPanel"/.test(batHtml));
    check(`neg.${p}battle.no-reserveDeck`, !/id="reserveDeck"/.test(batHtml));
    check(`neg.${p}battle.no-battleScreen`, !/id="battleScreen"/.test(batHtml));
    check(`neg.${p}index.no-battleScreen`, !/id="battleScreen"/.test(idxHtml));
    check(`neg.${p}index.no-TIEP-TUC-CHINH-CHIEN`, !idxHtml.includes('TIẾP TỤC CHINH CHIẾN'));
    check(`neg.${p}index.no-introPanel`, !/id="introPanel"/.test(idxHtml));
    check(`neg.${p}index.no-reserveDeck`, !/id="reserveDeck"/.test(idxHtml));
  }

  // ---- flow ------------------------------------------------------------------
  await send('Page.navigate', { url: `${base}/index.html` });
  if (!await waitFor(`!!document.getElementById('hvLoginContinue')`, 90000)) throw new Error('login screen did not appear');
  await sleep(900); // settle entrance animation (disabled) + boot probe
  const loginShot = await shot('01-login');

  const structures = {};
  const shots = { login: loginShot };

  const structureSpec = {
    login: { doc: 'main', items: [
      ['root', '#hvLoginRoot'], ['welcome', '#hvLoginWelcome'], ['cta', '#hvLoginContinue'],
      ['who', '#hvLoginWho'], ['pills', '#hvLoginWelcome .hv-login-pill']
    ] },
    hub: { doc: 'main', items: [
      ['screen', '#hubScreen'], ['stage', '#mainStage'], ['dock', '.art-dock'],
      ['dockButtons', '.art-dock .art-action'], ['sideActions', '.art-side .art-action'],
      ['landmarks', '.art-center-links .art-landmark'], ['chat', '#hvHubChat']
    ] },
    map: { doc: 'main', items: [
      ['map', '#hvCampMap'], ['scene', '#hvCampaignScene'], ['nodes', '[data-cm-ch]'],
      ['go', '[data-cm-go]'], ['back', '[data-cm-back]'], ['story', '[data-cm-story]']
    ] },
    battle: { doc: 'frame', items: [
      ['canvas', '#gameCanvas'], ['status', '#battleStatus'], ['phase', '#phaseLabel'],
      ['actions', '#actionButtons button'], ['turnOrder', '#turnOrder'], ['objective', '#objectiveHud'],
      ['exit', '#exitBattleButton']
    ] },
    result: { doc: 'frame', items: [
      ['panel', '#resultPanel'], ['title', '#resultSheetTitle'], ['eyebrow', '#resultEyebrow'],
      ['cinematic', '#victoryCinematic'], ['sheet', '#resultSheet'], ['continue', '[data-result-action]']
    ] }
  };
  // Texts that change every frame are asserted for presence only.
  // Changing turn copy, action descriptions, and current HP are checked by the
  // live HUD contract below, not compared to one particular actor/frame.
  const NO_TEXT = new Set(['chat','status','phase','actions','turnOrder','objective']);
  // The result labels are stable; the MVP/party and their numbers are not.
  const STABLE_PREFIX = {
    panel:'✦ CHIẾN BÁO PHE TA VS PHE ĐỊCH',
    sheet:'✦ CHIẾN BÁO PHE TA VS PHE ĐỊCH',
    cinematic:'CHIẾN THẮNG KHẢI HOÀN'
  };
  const snapExpr = (items, frame) => {
    const fn = `(()=>{
      const items=${JSON.stringify(items)};
      const out={};
      for(const [key,sel] of items){
        let nodes=[]; try{nodes=[...document.querySelectorAll(sel)];}catch(e){}
        const vis=nodes.filter(el=>{const r=el.getBoundingClientRect();const cs=getComputedStyle(el);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0;});
        const entry={count:nodes.length,visible:vis.length,texts:[]};
        if(nodes.length&&nodes.length<=8&&!${JSON.stringify([...NO_TEXT])}.includes(key)){
          const prefix=${JSON.stringify(STABLE_PREFIX)}[key];
          entry.texts=nodes.map(el=>{
            const text=(el.innerText||el.textContent||'').replace(/\\s+/g,' ').trim();
            return prefix&&text.startsWith(prefix)?prefix:text.slice(0,80);
          });
        }
        const attrs=nodes.slice(0,8).map(el=>{const o={};for(const a of ['id','data-cm-ch','data-action','data-art-go','data-result-action','aria-label']){if(el.hasAttribute&&el.hasAttribute(a))o[a]=el.getAttribute(a).replace(/\\s+/g,' ').slice(0,60);}return o;});
        entry.attrs=attrs;
        if(nodes.length===1&&nodes[0]===document.getElementById('gameCanvas'))entry.canvas=[nodes[0].width,nodes[0].height];
        out[key]=entry;
      }
      return out;
    })()`;
    return frame
      ? `(()=>{const f=document.getElementById('hvBattleFrame');if(!f||!f.contentDocument)return null;return f.contentWindow.eval(${JSON.stringify(fn)});})()`
      : fn;
  };

  structures.login = await ev(snapExpr(structureSpec.login.items));

  // One real fresh guest on the unmodified save. The free starter pull is
  // tested here before the separate veteran visual fixture is installed.
  const freshStarter = `(()=>{
    const owned=Object.keys(P.heroes).filter(id=>P.heroes[id].owned);
    return owned.length===1&&owned[0]==='be_an'&&P.squad.length===1&&P.squad[0].id==='be_an'&&
      P.flags?.gachaStart20261218===true&&P.flags.starterTenPull==='ready';
  })()`;
  check('save.fresh-be-an-only', await ev(freshStarter));
  check('flow.guest-click', await ev(`(()=>{const b=document.getElementById('hvLoginContinue');if(!b)return false;b.click();return true;})()`));
  const booted = await waitFor(`window.HV_BOOT_DONE===true&&!document.getElementById('hvBoot')`, 120000, 250);
  check('flow.boot', booted);
  await sleep(600);
  check('save.guest-still-be-an-only', await ev(freshStarter));

  check('flow.starter-enter-summon', await ev(`(()=>{const b=[...document.querySelectorAll('#hubScreen [data-art-go="summon"]')].find(el=>el.getBoundingClientRect().width>0);if(!b||b.disabled)return false;b.click();return true;})()`));
  const starterReady = await waitFor(`(()=>{const b=document.querySelector('[data-summon-pull="starter"]');return !!b&&!b.disabled;})()`, 15000);
  check('flow.starter-ready', starterReady);
  const beforeStarter = await ev(`({gems:P.gems,count:P.summonCount,stage:P.campaignStages?.[0]??0,owned:Object.keys(P.heroes).filter(id=>P.heroes[id].owned)})`);
  // Seed only this real button's random draws. Keep later battle RNG independent.
  await ev(`(()=>{const b=document.querySelector('[data-summon-pull="starter"]');if(!b)return false;const orig=Math.random;let t=20261218>>>0;Math.random=()=>{t=(t+0x6D2B79F5)>>>0;let r=Math.imul(t^(t>>>15),1|t);r=(r+Math.imul(r^(r>>>7),61|r))^r;return((r^(r>>>14))>>>0)/4294967296;};try{b.click();}finally{Math.random=orig;}return true;})()`);
  const starterDone = await waitFor(`(()=>{try{return P&&P.flags&&P.flags.starterTenPull==='used';}catch(e){return false;}})()`, 20000);
  check('flow.starter-pull', starterDone);
  check('flow.starter-ten-result-cards', await waitFor(`document.querySelectorAll('[data-summon-grid] [data-summon-card]').length===10`, 5000));
  const afterStarter = await ev(`({
    gems:P.gems,count:P.summonCount,stage:P.campaignStages?.[0]??0,owned:Object.keys(P.heroes).filter(id=>P.heroes[id].owned),
    squad:P.squad.map(row=>row.id),claimable:!!document.querySelector('[data-summon-pull="starter"]:not(:disabled)')
  })`);
  const drawn = afterStarter?.owned.filter(id=>!beforeStarter?.owned.includes(id)) || [];
  check('flow.starter-free-x10', beforeStarter && afterStarter &&
    afterStarter.gems===beforeStarter.gems && afterStarter.count===beforeStarter.count+10 && beforeStarter.stage===0 && afterStarter.stage===0,
    JSON.stringify({before:beforeStarter,after:afterStarter}));
  check('flow.starter-grants-and-equips', drawn.length>=3 &&
    afterStarter.squad[0]==='be_an' && new Set(afterStarter.squad).size===afterStarter.squad.length &&
    afterStarter.squad.slice(1).filter(id=>drawn.includes(id)).length>=3, JSON.stringify(drawn));
  check('flow.starter-not-repeatable', afterStarter?.claimable===false);
  await ev(`(()=>{const r=document.getElementById('hvSumReveal');if(r)r.remove();return true;})()`);
  await sleep(400);

  // Separate visual/play-loop fixture: inject the same veteran formation used
  // by the 6v4 stress flow, only after proving the pristine starter path.
  const veteranIds = ['ong_hang_pho','dinh_loi','co_dao_ganh_hoi','thay_mo','lac_yen','cung_thu_tre'];
  const seededVeteran = await ev(`(()=>{
    for(const id of OFFICIAL_ROSTER_12_IDS) if(P.heroes[id]) P.heroes[id].owned=true;
    P.squad=${JSON.stringify(veteranIds)}.map((id,index)=>({id,row:index<3?'front':'back'}));
    delete P.flags.beAnOpening;
    persist();
    return P.squad.map(row=>row.id);
  })()`);
  check('fixture.veteran-formation', JSON.stringify(seededVeteran)===JSON.stringify(veteranIds), JSON.stringify(seededVeteran));

  // hub
  await ev(`(typeof navTo==='function'?(navTo('hub'),true):false)`);
  const hubOk = await waitFor(`(()=>{const e=document.querySelector('#hubScreen .art-dock');if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0;})()`, 15000);
  check('flow.hub', hubOk);
  await sleep(700);
  structures.hub = await ev(snapExpr(structureSpec.hub.items));
  shots.hub = await shot('02-hub');

  // campaign map (Chinh chien in the dock)
  await ev(`(()=>{const b=document.querySelector('.art-dock [data-art-go="campaign"]');if(!b)return false;b.click();return true;})()`);
  const mapOk = await waitFor(`(()=>{const m=document.getElementById('hvCampMap');if(!m||m.hidden)return false;const r=m.getBoundingClientRect();return r.width>0&&r.height>0;})()`, 10000);
  check('flow.map', mapOk);
  await sleep(700);
  structures.map = await ev(snapExpr(structureSpec.map.items));
  shots.map = await shot('03-map');

  // enter the chapter scene behind the map, then Khiêu chiến -> battle overlay
  await ev(`(()=>{const b=document.querySelector('[data-cm-go]');if(!b)return false;b.click();return true;})()`);
  const challengeReady = await waitFor(`(()=>{const b=document.querySelector('[data-hv-afk-challenge]');if(!b)return false;const r=b.getBoundingClientRect();return r.width>0&&!b.disabled;})()`, 10000);
  check('flow.challenge-ready', challengeReady);
  await sleep(500);

  await ev(`(()=>{window.__GR.tapAt=performance.now();const b=document.querySelector('[data-hv-afk-challenge]');if(!b)return false;b.click();return true;})()`);
  const overlayOpened = await waitFor(`(()=>{const o=document.getElementById('hvBattleOverlay');return !!o&&o.classList.contains('is-open');})()`, 5000, 50);
  const tapToOverlay = await ev(`(()=>window.__GR.tapAt?Math.round(performance.now()-window.__GR.tapAt):null)()`);
  check('flow.battle-overlay', overlayOpened);
  check('flow.tap-to-overlay<3000ms', tapToOverlay != null && tapToOverlay < 3000, `${tapToOverlay}ms`);
  const canvasReady = await waitFor(inFrame(`(()=>{const c=document.querySelector('#gameCanvas');return !!c&&c.width>32&&c.height>32;})()`), 5000, 60);
  const tapToCanvas = await ev(`(()=>window.__GR.tapAt?Math.round(performance.now()-window.__GR.tapAt):null)()`);
  check('flow.battle-canvas', canvasReady);
  check('flow.tap-to-canvas<3000ms', tapToCanvas != null && tapToCanvas < 3000, `${tapToCanvas}ms`);
  const readyMs = await waitFor(`(()=>window.__GR.readyMs!=null)()`, 15000, 80);
  check('flow.battle-ready-message', readyMs);
  const readyMsValue = await ev(`(()=>window.__GR&&window.__GR.readyMs!=null?window.__GR.readyMs:null)()`).catch(() => null);
  check('neg.battle.dom-legacy-absent', await ev(inFrame(`(()=>!document.getElementById('introPanel')&&!document.getElementById('reserveDeck')&&!document.getElementById('battleScreen'))()`)));
  await sleep(900);
  // A new player meets the Thiên Thư guide book, and the battle holds its next
  // turn while the book is open. The scripted clicks above go past the book, so
  // read it here like a player does: press its button until it closes.
  const bookAt = Date.now();
  let bookPresses = 0;
  for (let i = 0; i < 8; i++) {
    const open = await ev(`(()=>{const r=document.getElementById('hvBookTut');return !!r&&r.dataset.phase==='book';})()`);
    if (!open) break;
    await waitFor(`(()=>!!document.querySelector('#hvBookTut .hbt-bar.is-on'))()`, 4000, 100);
    await ev(`(()=>{const b=document.querySelector('#hvBookTut .hbt-cta');if(b)b.click();return !!b;})()`);
    bookPresses++;
    await sleep(1200);
  }
  const bookState = await ev(`(()=>{try{return JSON.stringify(window.HonVietBookTutorial&&window.HonVietBookTutorial.state());}catch(e){return 'n/a';}})()`);
  note(`battle.book pressed ${bookPresses}x in ${Date.now() - bookAt}ms, state ${bookState}`);
  // The opening drum phase can run longer on a slow runner; snapshot once the
  // first actor is up so the battle structure does not depend on runner speed.
  // CI runners have been seen to hold the drum phase past 15 s, so allow 45 s.
  const firstActorAt = Date.now();
  const firstActorUp = await waitFor(inFrame(`(()=>{const t=document.getElementById('turnOrder');const p=document.getElementById('phaseLabel');return !!t&&(t.textContent||'').trim()!=='—'&&!!p&&!/khai cuộc/i.test(p.textContent||'');})()`), 45000, 80);
  check('flow.battle-first-actor', firstActorUp, `${Date.now() - firstActorAt}ms`);
  const liveHud = await ev(inFrame(`(()=>{
    const api=window.__HON_VIET__,state=api?.getState?.(),units=api?.getUnits?.()||[];
    const text=s=>document.querySelector(s)?.textContent.trim()||'';
    const controls=[...document.querySelectorAll('#actionButtons button')];
    return {
      mode:state?.mode, players:units.filter(u=>u.team==='player').length,
      enemies:units.filter(u=>u.team==='enemy').length, round:state?.round,
      status:text('#battleStatus'),phase:text('#phaseLabel'),
      turns:text('#turnOrder'),objective:text('#objectiveHud'),
      actions:controls.map(b=>[b.dataset.action,b.textContent.trim()]),
    };
  })()`));
  check('flow.veteran-battle-6v4', liveHud?.mode==='battle'&&liveHud.players===6&&liveHud.enemies===4, JSON.stringify(liveHud));
  check('flow.live-battle-hud', liveHud?.round>=1&&!!liveHud.status&&!!liveHud.phase&&!!liveHud.turns&&
    /15\s+HIỆP/i.test(liveHud.objective)&&JSON.stringify(liveHud.actions.map(row=>row[0]))===JSON.stringify(['basic','skill','ultimate'])&&
    liveHud.actions.every((row,i)=>row[1].startsWith(String(i+1)))&&
    liveHud.actions[0][1].length>2&&liveHud.actions[2][1].length>2, JSON.stringify(liveHud));

  structures.battle = await ev(snapExpr(structureSpec.battle.items, true));
  shots.battle = await shot('04-battle');

  // Real play loop under a time cap: turn on auto + max speed and wait for the
  // battle to settle by itself. The QA hook below is only a fallback for the
  // (rare) runaway fight, and the timing check still fails in that case.
  await ev(inFrame(`(()=>{const a=document.getElementById('autoButton');if(a&&a.getAttribute('aria-pressed')!=='true')a.click();const s=document.getElementById('speedButton');if(s){for(let i=0;i<5;i++){const l=document.getElementById('speedLabel');if(l&&/\u00d73/.test(l.textContent||''))break;s.click();}}const l=document.getElementById('speedLabel');return {auto:a?a.getAttribute('aria-pressed'):null,speed:l?l.textContent:null};})()`));
  const battleStart = Date.now();
  const autoResolved = await waitFor(inFrame(`(()=>document.body.classList.contains('result-active'))()`), 90000, 250);
  const battleMs = Date.now() - battleStart;
  check('flow.battle-to-result<90000ms', autoResolved && battleMs < 90000, `${battleMs}ms${autoResolved ? '' : ' (auto battle did not settle)'}`);
  // Check the actual battle, before the QA hook arranges the result view.
  const settled = await ev(inFrame(`(()=>{
    const state=window.__HON_VIET__?.getState?.(),snap=state?.resultSnapshot;
    return snap&&{winner:snap.winner,round:snap.round,actions:snap.actionCount,
      players:snap.player.length,enemies:snap.enemy.length,
      damage:snap.player.map(row=>row.damage)};
  })()`));
  check('flow.real-veteran-settlement', ['player','enemy'].includes(settled?.winner)&&
    settled.round>=1&&settled.actions>0&&settled.players===6&&settled.enemies===4&&
    settled.damage.some(value=>Number.isFinite(value)&&value>0), JSON.stringify(settled));

  // Deterministic result screen: reuse the production-exposed QA hook instead of
  // waiting out a random 15-round auto battle.
  const VISIBLE_FN = `(el)=>{if(!el)return false;const r=el.getBoundingClientRect();const cs=getComputedStyle(el);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0;}`;
  const resultShown = await ev(inFrame(`(()=>{try{if(!window.__HON_VIET__||typeof __HON_VIET__.qaShowResult!=='function')return false;return !!__HON_VIET__.qaShowResult(true,'cinematic');}catch(e){return false;}})()`));
  check('flow.result-hook', resultShown);
  const resultOpen = await waitFor(inFrame(`(()=>{const vis=${VISIBLE_FN};const p=document.getElementById('resultPanel');return vis(p);})()`), 8000, 80);
  check('flow.result-panel-visible', resultOpen);
  const titleOk = await waitFor(inFrame(`(()=>{const vis=${VISIBLE_FN};const p=document.getElementById('resultPanel');if(!p)return false;return [...p.querySelectorAll('*')].some(el=>vis(el)&&/KHẢI HOÀN/i.test((el.textContent||'').trim())&&!el.children.length);})()`), 8000, 80);
  check('flow.result-title', titleOk);

  // Settlement sheet (the real "Xác nhận" step): reveal it, assert the title, then
  // let the production continue button publish the result back to the host.
  const sheetShown = await ev(inFrame(`(()=>{try{return !!__HON_VIET__.qaShowResult(true,'sheet');}catch(e){return false;}})()`));
  check('flow.result-sheet-hook', sheetShown);
  const sheetTitle = await waitFor(inFrame(`(()=>{const vis=${VISIBLE_FN};const t=document.getElementById('resultSheetTitle')||document.getElementById('resultTitle');return vis(t)&&/KHẢI HOÀN/i.test(t.textContent||'');})()`), 8000, 80);
  check('flow.result-sheet-title', sheetTitle);
  const shownCards = await ev(inFrame(`(()=>{
    const read = id => [...document.querySelectorAll('#'+id+' [data-report-unit]')]
      .map(card=>({name:card.querySelector('b')?.textContent.trim(),mvp:card.classList.contains('is-mvp')}));
    return {party:read('reportPlayerCards'),opp:read('reportEnemyCards')};
  })()`));
  check('flow.report-veteran-cards', shownCards?.party.length===6&&shownCards.opp.length===4&&
    shownCards.party[0]?.name==='Ông Phở'&&shownCards.party.filter(card=>card.mvp).length===1&&
    [...shownCards.party,...shownCards.opp].every(card=>!!card.name), JSON.stringify(shownCards));

  await sleep(700);
  structures.result = await ev(snapExpr(structureSpec.result.items, true));
  shots.result = await shot('05-result');

  const continued = await ev(inFrame(`(()=>{const vis=${VISIBLE_FN};for(const sel of ['#restartBattle','#rewardContinue','#resultPanel [data-result-action="confirm"]']){const b=document.querySelector(sel);if(b&&vis(b)){b.click();return sel||true;}}return false;})()`));
  check('flow.result-continue-clicked', continued);
  const overlayClosed = await waitFor(`(()=>{const o=document.getElementById('hvBattleOverlay');return !!o&&!o.classList.contains('is-open');})()`, 10000, 80);
  check('flow.back-overlay-closed', overlayClosed);
  const backToMap = await waitFor(`(()=>{const m=document.getElementById('hvCampMap');const s=document.getElementById('hvCampaignScene');const vis=e=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&!e.hidden;};return vis(m)||vis(s);})()`, 8000, 80);
  check('flow.back-to-map', backToMap);

  // ---- save migration (old key -> new key) ------------------------------------
  const saved = await ev(`(()=>{try{return localStorage.getItem('an_ba_dao_save_v1');}catch(e){return null;}})()`);
  check('save.new-key-created', typeof saved === 'string' && saved.length > 10);
  // Migration runs before the game boots and copies the legacy payload verbatim;
  // the game then re-serialises it on the first persist. So seed a sentinel value
  // inside a real save and check it survives the old-key -> new-key move.
  const SENTINEL = 987654321;
  let seeded = null;
  try {
    const parsed = JSON.parse(saved);
    const bag = parsed && typeof parsed === 'object' && parsed.P && typeof parsed.P === 'object' ? parsed.P : parsed;
    if (bag && typeof bag === 'object') { bag.gold = SENTINEL; seeded = JSON.stringify(parsed); }
  } catch {}
  check('save.seed-sentinel', Boolean(seeded));
  if (seeded) {
    await ev(`(()=>{try{localStorage.clear();localStorage.setItem('mong_gioi_save_v1',${JSON.stringify(seeded)});}catch(e){}return true;})()`);
    await send('Page.navigate', { url: `${base}/index.html` });
    await waitFor(`!!document.getElementById('hvLoginContinue')`, 60000);
    await sleep(700);
    const migrated = await ev(`(()=>{try{return localStorage.getItem('an_ba_dao_save_v1');}catch(e){return null;}})()`);
    let gold = null;
    try {
      const parsed = JSON.parse(migrated);
      const bag = parsed && typeof parsed === 'object' && parsed.P && typeof parsed.P === 'object' ? parsed.P : parsed;
      gold = bag && bag.gold;
    } catch {}
    check('save.migration', gold === SENTINEL, gold === SENTINEL ? '' : 'sentinel gold missing after migration');
  } else {
    check('save.migration', false, 'no save to migrate');
  }

  await send('Page.close').catch(() => {});

  // ---- structure goldens -----------------------------------------------------
  const structPath = join(GOLDEN_ROOT, 'structure.json');
  if (!ONLY_FLOW) {
    await mkdir(dirname(structPath), { recursive: true });
    if (UPDATE) {
      await writeFile(structPath, JSON.stringify(structures, null, 2) + '\n');
      console.log('updated ' + structPath);
    } else if (!existsSync(structPath)) {
      check('golden.structure', false, 'missing ' + structPath + ' (run with --update)');
    } else {
      const golden = JSON.parse(await readFile(structPath, 'utf8'));
      const diffs = [];
      for (const screen of Object.keys(golden)) {
        const a = golden[screen], cur = structures[screen];
        if (!cur) { diffs.push(screen + ':missing'); continue; }
        for (const key of Object.keys(a)) {
          const want = JSON.stringify(a[key]), got = JSON.stringify(cur[key] ?? null);
          if (want !== got) diffs.push(`${screen}.${key}: want ${want} got ${got}`);
        }
        // extra keys are drift too (a new landmark must be added to the golden)
        for (const key of Object.keys(cur)) if (!(key in a)) diffs.push(`${screen}.${key}:unexpected`);
      }
      const ok = check('golden.structure', diffs.length === 0, diffs.slice(0, 4).join(' | '));
      if (!ok) await writeFile(join(OUT, 'structure-diff.json'), JSON.stringify({ diffs, structures }, null, 2));
    }
    if (UPDATE) {
      const golden = JSON.parse(await readFile(structPath, 'utf8'));
      const diffs = [];
      for (const screen of Object.keys(golden)) {
        if (JSON.stringify(golden[screen]) !== JSON.stringify(structures[screen])) diffs.push(screen);
      }
      check('golden.structure-roundtrip', diffs.length === 0, diffs.join(','));
    }
  }

  // ---- screenshot goldens ----------------------------------------------------
  // Goldens live per-platform: tests/golden/guardrails/screens/<platform>/.
  // Pixels differ between Windows and the Linux CI runner, so a platform only
  // enforces its own directory. Linux goldens are produced by CI and uploaded
  // as an artifact (see docs/project-memory.md).
  const masksByScreen = {
    login: [],
    hub: [[10, 620, 370, 80]], // rotating world chat strip
    map: [],
    battle: [[0, 0, 390, 470]], // live battlefield (heroes, VFX, floats)
    result: [[95, 140, 200, 300]] // MVP portrait + radiance rays
  };
  const screenDir = join(GOLDEN_ROOT, 'screens', PLATFORM);
  const metaPath = join(screenDir, 'meta.json');
  if (!ONLY_FLOW) {
    if (UPDATE) {
      await mkdir(screenDir, { recursive: true });
      for (const [name, buf] of Object.entries({ login: shots.login, hub: shots.hub, map: shots.map, battle: shots.battle, result: shots.result })) {
        await writeFile(join(screenDir, name + '.png'), buf);
      }
      await writeFile(metaPath, JSON.stringify({ platform: PLATFORM, viewport: VIEWPORT, dpr: 1, tolerance: TOLERANCE, maxDiffRatio: MAX_DIFF_RATIO, masks: masksByScreen, generatedAt: new Date().toISOString() }, null, 2) + '\n');
      console.log('updated screenshots in ' + screenDir);
    } else {
      const hasMeta = existsSync(metaPath);
      const enforce = hasMeta && PLATFORM === 'linux' || (hasMeta && STRICT_SCREENS);
      if (!hasMeta) {
        const artifactDir = join(OUT, 'screens-' + PLATFORM);
        await mkdir(artifactDir, { recursive: true });
        for (const [name, buf] of Object.entries({ login: shots.login, hub: shots.hub, map: shots.map, battle: shots.battle, result: shots.result })) {
          await writeFile(join(artifactDir, name + '.png'), buf);
        }
        note(`SCREENSHOT_MODE=report-only reason=no-goldens-for-${PLATFORM} (artifact: ${artifactDir})`);
      } else {
        const meta = JSON.parse(await readFile(metaPath, 'utf8'));
        const diffs = [];
        for (const name of ['login', 'hub', 'map', 'battle', 'result']) {
          const gp = join(screenDir, name + '.png');
          if (!existsSync(gp)) { diffs.push(`${name}:missing`); continue; }
          const r = diffPng(await readFile(gp), shots[name], masksByScreen[name]);
          if (!r.ok) diffs.push(`${name}:${(r.ratio * 100).toFixed(3)}%>${(MAX_DIFF_RATIO * 100).toFixed(1)}% bbox=${JSON.stringify(r.bbox)}`);
          else if (r.ratio > 0) note(`${name} pixel drift ${(r.ratio * 100).toFixed(3)}%`);
        }
        if (!enforce) {
          note(`SCREENSHOT_MODE=report-only platform=${PLATFORM} (goldens are ${meta.platform})${diffs.length ? ' would-fail: ' + diffs.join('; ') : ''}`);
        } else {
          check('golden.screenshots', diffs.length === 0, diffs.join(' | '));
          // A golden only counts if it reproduces; keep the numbers visible.
          if (!diffs.length) note('screenshots within tolerance on ' + PLATFORM);
        }
      }
    }
  }

  // ---- summary ---------------------------------------------------------------
  const failed = checks.filter((c) => !c.ok);
  await writeFile(join(OUT, 'result.json'), JSON.stringify({
    platform: PLATFORM, ci: CI, pass: failed.length === 0, checks, notes,
    timings: { tapToOverlay, tapToCanvas, battleMs, battleReadyMs: readyMsValue }
  }, null, 2) + '\n');
  console.log(`SUMMARY ${checks.length - failed.length}/${checks.length} passed, ${failed.length} failed`);
  b.ws.close();
  b.proc.kill();
  server.close();
  await sleep(400);
  await rm(b.profile, { recursive: true, force: true }).catch(() => {});
  process.exit(failed.length ? 1 : 0);
}

main().catch(async (err) => {
  console.error('GUARDRAIL ERROR ' + (err && err.stack ? err.stack.split('\n').slice(0, 3).join(' | ') : err));
  try { server.close(); } catch {}
  process.exit(2);
});
