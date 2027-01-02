// Chạy bộ vẽ màn treo máy (Chinh chiến) lấy từ dist/index.html trong máy ảo Node: đồng hồ giả, mạng giả
// (một đường truyền, có độ trễ, tệp đã tải thì lấy lại từ cache), rồi ghi mỗi khung hình từng tướng đang vẽ gì.
import vm from 'node:vm';
import { readInlineJson } from '../../scripts/build/asset-pack.mjs';
import { createCampaignResourcePackCache, campaignResourceKey } from '../../src/assets/campaign-resource-pack-cache.mjs';

const FRAME_MS = 1000 / 60;

export async function simulateAfk({ html, squad, sizeOf, bytesPerMs, rtt, seconds = 60, fail = () => false, stocked = () => false }) {
  const start = html.indexOf('const sceneState ='), end = html.indexOf('function resizeScene(', start);
  if (start < 0 || end < start) throw new Error('AFK renderer boundary');
  const constant = name => html.match(new RegExp('const ' + name + '\\s*=\\s*[\\s\\S]*?;\\n'))?.[0] || `const ${name}={};`;

  let now = 0, lineFree = 0, painted = [];
  const timers = [], frames = [], stored = new Set();
  const after = (time, run) => { const timer = { time, run }; timers.push(timer); return timer; };
  const cancel = job => { if (job) job.run = () => {}; };
  class FakeImage {
    complete = false; naturalWidth = 0; naturalHeight = 0;
    get src() { return this.file || ''; }
    set src(file) {
      this.file = file;
      let done = now + 15;
      if (!stored.has(file) && !stocked(file)) done = lineFree = Math.max(now + rtt, lineFree) + sizeOf(file) / bytesPerMs;
      after(done, () => {
        if (this.file !== file) return;
        if (fail(file)) { this.onerror?.(new Error('404')); return; }
        stored.add(file); this.complete = true; this.naturalWidth = this.naturalHeight = 1000; this.onload?.();
      });
    }
    removeAttribute() { this.file = ''; this.complete = false; this.naturalWidth = this.naturalHeight = 0; }
  }
  const context2d = new Proxy({}, { set: (target, key, value) => (target[key] = value, true),
    get: (target, key) => key === 'drawImage' ? image => painted.push(image.src) : key in target ? target[key] : () => {} });
  const scope = { console, URLSearchParams, Intl, Image: FakeImage, performance: { now: () => now }, Date: { now: () => now },
    setTimeout: (run, ms) => after(now + (ms || 0), run), clearTimeout: cancel,
    requestAnimationFrame: run => { const job = { run }; frames.push(job); return job; }, cancelAnimationFrame: cancel,
    document: { hidden: false, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    location: { search: '' }, matchMedia: () => ({ matches: false }), attackRangeFor: () => 'melee',
    HV_DETAIL_POSTER: JSON.parse(html.match(/window\.HV_DETAIL_POSTER=(\{.*?\});/)[1]), AUTHORED_DETAIL_IDLE: readInlineJson(html, 'AUTHORED_DETAIL_IDLE'),
    portraitSrc: id => 'portrait/' + id, __HV_CAMPAIGN_LOW_MEMORY: true, context2d, squad };
  scope.window = scope;
  vm.createContext(scope);
  vm.runInContext(`const campaignResourceKey=${campaignResourceKey};const createCampaignResourcePackCache=${createCampaignResourcePackCache};
    ${constant('LUC_ANH_IDLE_1080')}${constant('AFK_THAY_MO_IDLE_DURATIONS')}
    ${html.slice(start, end)}
    function scheduleSceneFrame() { return requestAnimationFrame(sceneTick); }
    savedSceneSquad = () => squad; syncCampaignMap = () => {};
    Object.assign(sceneState, { width: 390, height: 700, active: true, world: campaignWorldForChapter(0),
      canvas: { width: 780, height: 1400, getContext: () => context2d }, scope: { isActive: () => true, add: () => () => {} } });
    var api = { tick: time => sceneTick(time), farmTime: () => sceneState.farmTime, cache: () => sceneResourceCache.inspect(),
      art: Object.fromEntries(squad.map(pick => {
        const key = campaignActorArtId(pick.id), files = (base, pack) => [base?.src, pack?.poster?.src, ...(pack?.pages || []).map(page => page.src)].filter(Boolean);
        return [key, { portrait: ['portrait/' + pick.id], poster: [HV_DETAIL_POSTER[key]].filter(Boolean), attack: files(farmAttackSpecs[key], farmAttackPacks[key]),
          run: files(specForAfk(pick), farmRunPacks[key]), idle: files(spriteSpecs[key], preparationIdlePacks[key]) }];
      })) };`, scope);

  const { api } = scope, kinds = ['portrait', 'attack', 'run', 'idle', 'poster'];
  const history = Object.fromEntries(Object.keys(api.art).map(id => [id, []]));
  let peak = 0;
  for (; now < seconds * 1000; now += FRAME_MS) {
    for (const timer of timers.filter(timer => timer.time <= now)) { timers.splice(timers.indexOf(timer), 1); timer.run(); }
    await new Promise(resolve => setImmediate(resolve));
    painted = [];
    const queued = frames.splice(0);
    for (const job of queued) job.run(now);
    if (!queued.length) api.tick(now);
    if (!painted.length) continue;
    const { bytes, reservedBytes } = api.cache();
    peak = Math.max(peak, bytes + reservedBytes);
    for (const [id, files] of Object.entries(api.art)) {
      const shown = kinds.find(kind => files[kind].some(file => painted.includes(file))) || 'none';
      if (history[id].at(-1)?.[1] !== shown) history[id].push([now, shown]);
    }
  }
  const heroes = Object.fromEntries(Object.entries(history).map(([id, steps]) => {
    const first = steps.findIndex(([, kind]) => kind !== 'none');
    return [id, { first: steps[first]?.[0],
      gone: steps.slice(first + 1).filter(([, kind]) => kind === 'none').length,
      bust: steps.filter(([, kind]) => kind === 'portrait').length,
      // Đổi dáng rồi đổi lại trong chưa tới 1/4 giây là nháy, không phải động tác.
      flip: steps.filter(([time, kind], i) => i > 1 && steps[i - 2][1] === kind && time - steps[i - 1][0] < 250).length }];
  }));
  return { heroes, farmTime: api.farmTime(), peak };
}
