// Đo chờ tải như người chơi iPhone trên 4G: lần đầu mở game, mở chi tiết tướng, vào trận, mở lại lần hai.
// Máy chủ riêng bóp băng thông và độ trễ ở phía server (bóp bằng CDP không chạm tới service worker),
// trả header cache giống vercel.json. Không phải Safari thật.
//   node scripts/qa-asset-pack-measure.mjs <nhãn> [--afk]   (--afk: chỉ soi màn treo máy khi hình chưa có sẵn)
//       env: MBPS=9 RTT=170 OUT=evidence/asset-pack
import { createServer } from 'node:http';
import { once } from 'node:events';
import { gzipSync } from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { startBrowser } from './qa-battle-readiness-browser.mjs';

const label = process.argv[2] || 'head', MBPS = Number(process.env.MBPS || 9), RTT = Number(process.env.RTT || 170);
const out = resolve(process.env.OUT || 'evidence/asset-pack', label), root = resolve('dist');
mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.css': 'text/css', '.woff2': 'font/woff2' };

// ---- máy chủ bóp mạng: mọi kết nối chia nhau một đường truyền ----
const net = { rate: MBPS * 125000, next: 0, log: [] };
async function pace(bytes) {
  const now = performance.now();
  net.next = Math.max(net.next, now) + bytes / net.rate * 1000;
  const wait = net.next - now;
  if (wait > 4) await sleep(wait);
}
const packed = new Map();
const server = createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = resolve(root, '.' + (name.endsWith('/') ? name + 'index.html' : name));
    const t0 = Date.now();
    await sleep(RTT);
    if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
      net.log.push({ name, bytes: 0, status: 404, t0, t1: Date.now() });
      res.writeHead(404).end(); return;
    }
    const type = MIME[extname(file).toLowerCase()] || 'application/octet-stream';
    const etag = '"' + statSync(file).size + '-' + Math.round(statSync(file).mtimeMs) + '"';
    const head = { 'Content-Type': type, ETag: etag, 'Cache-Control': name.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head).end(); net.log.push({ name, bytes: 0, status: 304, t0, t1: Date.now() }); return; }
    let body = readFileSync(file);
    if (/html|javascript|json|css|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
      if (!packed.has(file)) packed.set(file, gzipSync(body, { level: 6 }));
      body = packed.get(file); head['Content-Encoding'] = 'gzip';
    }
    head['Content-Length'] = body.length;
    res.writeHead(200, head);
    const row = { name, bytes: 0, status: 200, t0, t1: 0 }; net.log.push(row);
    for (let i = 0; i < body.length; i += 16384) {
      const part = body.subarray(i, i + 16384);
      await pace(part.length);
      if (res.destroyed) break;
      if (!res.write(part)) await Promise.race([once(res, 'drain'), once(res, 'close')]);
      row.bytes += part.length;
    }
    row.t1 = Date.now(); res.end();
  } catch { try { res.destroy(); } catch {} }
});
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const mb = n => +(n / 1048576).toFixed(1);
const traffic = (from, to = Infinity) => {
  const rows = net.log.filter(r => r.t0 >= from && r.t0 < to && r.bytes);
  return { files: rows.length, MB: mb(rows.reduce((n, r) => n + r.bytes, 0)),
    top: rows.sort((a, b) => b.bytes - a.bytes).slice(0, 6).map(r => r.name.replace('/assets/', '') + ' ' + mb(r.bytes) + 'MB') };
};

const SQUAD = ['diem_nuong', 'quy_giap', 'ong_dia', 'bu_nhin', 'lao_cu', 'mi_ma'];
const LOOK = ['hoa_co', 'tuyet_vo_ngan', 'nyx', 'kim_tien'];
const probe = `(()=>{
  const P0=CanvasRenderingContext2D.prototype,draw=P0.drawImage;
  window.__fps=0;const beat=()=>{window.__fps++;requestAnimationFrame(beat)};requestAnimationFrame(beat);
  window.__drawn={};window.__detail={};window.__hvPosterAt={};
  P0.drawImage=function(im,...a){const r=draw.call(this,im,...a);
    if(im&&im.src&&im.complete!==false){const k=String(im.src).replace(/^.*\\/assets\\//,'');window.__drawn[k]??=Date.now();
      const id=this.canvas.id;if(/DetailIdle$/.test(id)&&this.canvas.isConnected){const h=window.ST&&0||document.querySelector('#hdBody .hstage')?.dataset.heroId;if(h){if(/detail-poster/.test(k))window.__hvPosterAt[h]??=Date.now();else window.__detail[h]??=Date.now();}}}
    const farm=window.__afk;if(farm&&this.canvas===farm.canvas&&im?.src)farm.now.push(String(im.src).replace(/^.*\\/assets\\//,''));
    return r;};
  const wipe=P0.clearRect;P0.clearRect=function(...a){const farm=window.__afk;if(farm&&this.canvas===farm.canvas){farm.frames.push([Math.round(performance.now()-farm.t0),farm.now]);farm.now=[];}return wipe.apply(this,a);};
})()`;
const frame = 'document.getElementById("hvBattleFrame").contentWindow';
const report = { label, revision: process.env.GITHUB_SHA || 'local', net: { MBPS, RTT }, note: 'Chromium giả lập iPhone 390x844@3, không phải Safari thật' };
const browser = await startBrowser();
let page;
const shot = name => page.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }).then(r => { writeFileSync(join(out, name + '.jpg'), Buffer.from(r.data, 'base64')); console.log('PACK_IMAGE:' + name + ':' + r.data); }).catch(() => {});

const dump = (name, from) => { const text = JSON.stringify(net.log.filter(r => r.t0 >= from).map(r => [r.name, r.bytes, r.t0 - from, r.t1 - r.t0])); writeFileSync(join(out, name + '.files.json'), text); console.log('PACK_FILES:' + name + ':' + text); };
async function visit(run, name) {
  const t0 = Date.now(); run.t0 = t0;
  await page.send('Page.navigate', { url: origin + '/' });
  await page.wait('!!document.getElementById("hvLoginContinue")&&document.getElementById("hvLoginContinue").getBoundingClientRect().width>0', 120000);
  run.loginMs = Date.now() - t0;
  await page.click('#hvLoginContinue');
  const tap = Date.now();
  await sleep(2500); await shot(name + '-man-tai');
  await page.wait('window.HV_BOOT_DONE===true&&!document.getElementById("hvBoot")', 400000);
  run.bootMs = Date.now() - tap;
  run.bootTraffic = traffic(t0);
  dump(name + '-man-tai', t0);
  await sleep(600); await shot(name + '-sanh');
}
async function heroes(run, name) {
  const t = Date.now();
  await page.evaluate("navTo('heroes')");
  await page.wait(`(()=>{const im=[...document.querySelectorAll('.v4-art img')].filter(i=>{const r=i.getBoundingClientRect();return r.width>20&&r.bottom>0&&r.top<innerHeight});return im.length>3&&im.every(i=>i.complete&&i.naturalWidth>1)})()`, 60000).catch(() => { run.rosterTimeout = true; });
  run.rosterMs = Date.now() - t;
  await shot(name + '-man-tuong');
  run.detail = {};
  for (const id of LOOK) {
    const at = Date.now();
    await page.evaluate(`renderHeroDetail('${id}');showScreen('heroDetail')`);
    await sleep(250); if (id === LOOK[0]) await shot(name + '-chi-tiet-250ms');
    await page.wait(`!!window.__detail['${id}']||!!window.__hvPosterAt['${id}']`, 60000).catch(() => {});
    const first = await page.evaluate(`({anim:window.__detail['${id}']||0,poster:window.__hvPosterAt['${id}']||0})`);
    if (!first.anim) { await page.wait(`!!window.__detail['${id}']`, 60000).catch(() => {}); first.anim = await page.evaluate(`window.__detail['${id}']||0`); }
    run.detail[id] = { hienHinhMs: Math.min(...[first.anim, first.poster].filter(Boolean)) - at, dienHoatMs: first.anim ? first.anim - at : null };
    if (id === LOOK[0]) await shot(name + '-chi-tiet');
  }
}
// Đội toàn tướng chưa tải, kho và cache trống, mạng 4G: từ lúc hiện hình lần đầu, không tướng nào được mất hình hay thành chân dung.
async function afk(run) {
  const team = ['khiet_dan', 'nyx', 'tuyet_vo_ngan', 'hoa_co', 'huyet_anh', 'kim_tien'];
  net.rate = 1e9; await visit(run, 'treo-may');
  await page.evaluate(`window.HV_PACK.stop();P.squad=${JSON.stringify(team)}.map((id,slot)=>({id,slot,row:slot<3?'front':'back'}));persist()`);
  await sleep(1500);
  // Giữ gói của lần tải đầu (giao diện, ảnh khung đầu), chỉ bỏ mọi hình riêng của sáu tướng này.
  await page.send('Network.clearBrowserCache');
  await page.evaluate(`(async()=>{const c=await caches.open('hv-assets-v1');for(const k of await c.keys())if(/characters\\/(?:${team.map(t => t.replace(/_/g, '-')).join('|')})\\//.test(k.url))await c.delete(k);})()`);
  net.rate = MBPS * 125000; net.next = 0;
  await page.evaluate("document.getElementById('hubScreen')&&navTo('hub')"); await sleep(400);
  await page.click('#hubScreen [data-art-go="campaign"]');
  await page.wait('(()=>{const m=document.getElementById("hvCampMap");return !!m&&!m.hidden})()', 30000);
  const t = Date.now();
  await page.evaluate("window.__afk={canvas:document.querySelector('#hvCampaignScene canvas'),t0:performance.now(),now:[],frames:[]}");
  await page.click('#hvCampMap [data-cm-go]');
  await page.wait('!document.getElementById("hvCampaignScene").hidden', 30000);
  await page.evaluate("window.__afk.canvas=document.querySelector('#hvCampaignScene canvas')");
  for (const wait of [1500, 3500, 8000, 14000, 20000]) { await sleep(wait); await shot('treo-may-' + Math.round((Date.now() - t) / 1000) + 's'); }
  const frames = await page.evaluate('window.__afk.frames'); run.squad = await page.evaluate('savedSceneSquad?.().map(p=>p.id)').catch(() => null);
  run.frames = frames.length; run.traffic = traffic(t); run.heroes = {};
  for (const id of team) {
    const dir = new RegExp('^characters/(?:[a-z0-9-]+/)?' + id.replace(/_/g, '[-_]') + '[/-]'), face = /portrait|roster|card|master/;
    const seen = frames.map(([at, files]) => [at, files.filter(f => dir.test(f))]), from = seen.findIndex(([, files]) => files.length);
    const after = from < 0 ? [] : seen.slice(from);
    run.heroes[id] = { firstMs: seen[from]?.[0] ?? null, frames: after.length, gone: after.filter(([, files]) => !files.length).length,
      portrait: after.filter(([, files]) => files.length && files.every(f => face.test(f))).length, sheets: [...new Set(after.flatMap(([, files]) => files))].map(f => f.split('/').slice(1).join('/')) };
  }
}
async function battle(run, name) {
  await page.evaluate("navTo('hub')"); await sleep(400);
  await page.click('#hubScreen [data-art-go="campaign"]');
  await page.wait('(()=>{const m=document.getElementById("hvCampMap");return !!m&&!m.hidden})()', 30000);
  await page.click('#hvCampMap [data-cm-go]');
  await page.wait('!document.getElementById("hvCampaignScene").hidden&&!!document.querySelector("[data-hv-afk-challenge]")', 30000);
  await sleep(1500);
  const tap = Date.now();
  await page.click('#hvCampaignScene [data-hv-afk-challenge]');
  await page.wait(frame + '?.__HON_VIET__?.getState?.().mode==="battle"', 120000);
  run.battleStartMs = Date.now() - tap;
  const samples = [];
  const shots = [800, 2500, 6000, 12000];
  while (Date.now() - tap < run.battleStartMs + 32000) {
    const s = await page.evaluate(`(()=>{const w=${frame};if(!w||!w.__HON_VIET__)return null;const s=w.__HON_VIET__.getState();return {at:Date.now(),open:document.getElementById('hvBattleLoading').hidden,a:s.actionCount,r:s.round,mode:s.mode,units:w.__HON_VIET__.getUnits().map(u=>({id:u.sourceId||u.id,team:u.team})),drawn:w.__drawn,frames:w.__fps}})()`).catch(() => null);
    if (s) { samples.push(s); if (s.open && !run.veilMs) run.veilMs = s.at - tap; }
    if (shots.length && Date.now() - tap > run.battleStartMs + shots[0]) await shot(name + '-tran-' + shots.shift());
    if (s && s.mode !== 'battle') break;
    await sleep(250);
  }
  const last = samples.at(-1), slug = id => String(id).replace(/^hero_splus_/, '').replace(/_/g, '-');
  run.units = last.units.map(u => {
    const own = Object.entries(last.drawn).filter(([k]) => k.startsWith('characters/' + slug(u.id) + '/') || k.includes('/' + u.id + '/') || (u.id === 'ong_hang_pho' && /embedded-1[1-5]/.test(k)));
    return { id: u.id, team: u.team, bodyMs: own.length ? Math.min(...own.map(([, t]) => t)) - tap - run.battleStartMs : null };
  });
  const body = run.units.map(u => u.bodyMs).filter(v => v !== null);
  run.allBodiesMs = body.length ? Math.max(...body) : null; run.unitsNeverDrawn = run.units.filter(u => u.bodyMs === null).map(u => u.id);
  run.actionsBeforeAllBodies = samples.filter(s => s.at <= tap + run.battleStartMs + (run.allBodiesMs || 0)).at(-1)?.a;
  run.fps = +((last.frames - samples[0].frames) / ((last.at - samples[0].at) / 1000)).toFixed(1);
  run.actionsAt30s = last.a; run.battleTraffic = traffic(tap); dump(name + '-tran', tap); dump(name + '-tat-ca', run.t0);
  await page.evaluate("document.getElementById('hvBattleFrame').src='about:blank'");
}
try {
  // Máy CI vẽ canvas bằng CPU: dpr 3 chỉ còn vài khung/giây và che mất thời gian tải. dpr 1 giữ nhịp khung gần máy thật.
  page = await browser.page(390, 844, Number(process.env.DPR || 1));
  await page.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: probe });
  // Chuẩn bị hồ sơ: người chơi đã có đủ tướng, đội 6 tướng mới. Rồi xoá sạch cache để thành "lần đầu".
  net.rate = 1e9;
  await page.send('Page.navigate', { url: origin + '/' });
  await page.wait('!!document.getElementById("hvLoginContinue")&&typeof P==="object"&&!!P?.heroes', 60000);
  await page.evaluate(`(()=>{for(const id of activeRosterIds())P.heroes[id].owned=true;P.squad=${JSON.stringify(SQUAD)}.map((id,slot)=>({id,slot,row:slot<3?'front':'back'}));persist();})()`);
  await page.send('Page.navigate', { url: 'about:blank' });
  await page.send('Network.clearBrowserCache');
  await page.send('Storage.clearDataForOrigin', { origin, storageTypes: 'cache_storage,service_workers,indexeddb' });
  await sleep(500); net.log.length = 0; net.rate = MBPS * 125000; net.next = 0;

  if (process.argv.includes('--afk')) await afk(report.treoMay = {});
  else {
  const first = report.lanDau = {};
  await visit(first, 'lan-dau'); await heroes(first, 'lan-dau'); await battle(first, 'lan-dau');
  first.tongMB = traffic(first.t0).MB;
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
  const again = report.lanHai = {};
  await visit(again, 'lan-hai'); await heroes(again, 'lan-hai'); await battle(again, 'lan-hai');
  again.tongMB = traffic(again.t0).MB;
  }
  report.errors = page.events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text).slice(0, 10);
  report.http404 = [...new Set(net.log.filter(r => r.status === 404).map(r => r.name))];
  report.pack = await page.evaluate('window.HV_PACK?.inspect?.()||null');
  report.ok = !report.errors.length && (!report.treoMay || Object.values(report.treoMay.heroes).every(h => h.frames > 20 && !h.gone && !h.portrait));
} catch (error) {
  report.ok = false; report.error = String(error.stack || error); await shot('loi');
} finally {
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
  console.log('ASSET_PACK_REPORT:' + JSON.stringify(report));
  await browser.close(); server.closeAllConnections?.(); server.close();
}
if (!report.ok) process.exitCode = 1;
