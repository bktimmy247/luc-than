// Vertical battle film of Ông Phở (owner 25/12/2026, redraw "Mẫu 4"): the real battle page on a stepped clock, so every
// frame is exactly 1/30 s and nothing is dropped on a slow runner. Stand, basic, ultimate, take a hit, fall, win screen.
// Usage: node scripts/qa-ong-pho-recording.mjs <label>
// Output: evidence/ong-pho/<label>/*.mp4, report.json and, with HV_EMIT_VIDEO=1, base64 HV_VIDEO lines in the job log.
import { mkdirSync, readFileSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { startBrowser } from './qa-battle-readiness-browser.mjs';
const sleep = ms => new Promise(r => setTimeout(r, ms)), label = process.argv[2] || 'run', out = resolve('evidence/ong-pho', label), STEP = 1000 / 30;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const CLOCK = `(()=>{const rp=performance.now.bind(performance),rst=window.setTimeout.bind(window),rct=window.clearTimeout.bind(window),rraf=window.requestAnimationFrame.bind(window),rd=Date.now;
let fr=false,now=0,id=1e8,ts=new Map(),rafs=new Map();const d0=rd()-rp();
performance.now=()=>fr?now:rp();Date.now=()=>d0+performance.now();
window.setTimeout=(f,ms,...a)=>{if(!fr)return rst(f,ms,...a);const i=++id;ts.set(i,{at:now+Math.max(0,+ms||0),f,a});return i;};
window.clearTimeout=i=>{ts.delete(i);rct(i);};
window.requestAnimationFrame=f=>{const i=++id;rafs.set(i,f);if(!fr)rraf(()=>{const g=rafs.get(i);if(g&&!fr){rafs.delete(i);g(performance.now());}});return i;};
window.cancelAnimationFrame=i=>rafs.delete(i);
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
window.__FC={freeze(){now=rp();fr=true;},async step(ms){now+=ms;for(let k=0;k<12;k++){const due=[...ts].filter(([i,t])=>t.at<=now).sort((a,b)=>a[1].at-b[1].at);for(const [i,t] of due){if(ts.delete(i))try{t.f(...t.a);}catch(e){console.error(e);}}await tick();if(!due.length&&k>2)break;}
 const q=[...rafs];rafs.clear();for(const [i,f] of q)try{f(now);}catch(e){console.error(e);}await tick();await tick();return now;}};})();`;
// The film is stepped by hand, so its sound cannot be recorded live: note which file starts when, how loud, and mix it afterwards.
const SOUND = `(()=>{const log=window.__SND=[],from=new WeakMap(),next=new WeakMap(),P=AudioBufferSourceNode.prototype;
const ab=Response.prototype.arrayBuffer;Response.prototype.arrayBuffer=function(){const u=this.url;return ab.call(this).then(b=>{from.set(b,u);return b;});};
const dec=BaseAudioContext.prototype.decodeAudioData;BaseAudioContext.prototype.decodeAudioData=function(b,ok,no){const u=from.get(b);return dec.call(this,b).then(a=>{from.set(a,u);ok&&ok(a);return a;},e=>{no&&no(e);throw e;});};
const con=AudioNode.prototype.connect;AudioNode.prototype.connect=function(n,...a){if(n instanceof AudioNode)next.set(this,n);return con.call(this,n,...a);};
Object.defineProperty(BaseAudioContext.prototype,'state',{get:()=>'running'});AudioContext.prototype.resume=()=>Promise.resolve();
const say=(url,gain,wait,at,len,loop)=>log.push({t:performance.now()+Math.max(0,wait)*1000,url:String(url||'').replace(location.origin+'/','').split('?')[0],gain:+gain.toFixed(3),at,len,loop});
const st=P.start;P.start=function(w=0,o=0,d){let g=1,n=this;for(let i=0;i<8&&(n=next.get(n));i++)if(n instanceof GainNode)g*=n.gain.value;const u=from.get(this.buffer);if(u)say(u,g,w-this.context.currentTime,o,d,this.loop);return d===undefined?st.call(this,w,o):st.call(this,w,o,d);};
const pl=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){say(this.currentSrc||this.src,this.muted?0:this.volume,0,this.currentTime,undefined,this.loop);return pl.call(this);};})();`;
const unit = (id, sourceId, team, slot, x = {}) => ({ id, sourceId, name: sourceId, team, slot, hp: 90000, atk: 2200, def: 80, speed: 10, accuracy: 10000, evasion: 0, crit: 0, energy: 100, level: 30, stars: 6, rarity: 5, ...x });
const report = { label, scope: 'Headless Chrome, production build, 390x844 at 2x, stepped clock; not a phone', clips: {}, errors: [] };
const W = 390, H = 844, browser = await startBrowser(), page = await browser.page(W, H, 2);
async function film(clip, seconds, start) { // CSS animations are stepped by hand too, or they would run ahead of the frames
  const dir = join(out, clip); mkdirSync(dir, { recursive: true });
  if (start) await page.evaluate(`(()=>{window.__done=0;Promise.resolve((()=>${start})()).then(()=>window.__done=1,e=>window.__done=String(e))})()`);
  const log = [], frames = Math.round(seconds * 30), t0 = await page.evaluate('(__SND.length=0,performance.now())');
  for (let i = 0; i < frames; i++) {
    log.push(await page.evaluate(`(async()=>{await __FC.step(${STEP});for(const a of document.getAnimations()){if(a.playState==='finished')continue;const end=a.effect?.getComputedTiming?.().endTime??Infinity,t=(+a.currentTime||0)+(a.__film?${STEP}:0);if(!a.__film){a.__film=1;a.pause();}if(t>=end)a.finish();else a.currentTime=t;}const u=window.__HON_VIET__?.getUnits().find(u=>u.id==='op');return u?[u.state,Math.round(u.x),Math.round(u.y),u.hp].join(' '):''})()`, true));
    const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    writeFileSync(join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(shot.data, 'base64'));
  }
  const mp4 = join(out, clip + '.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, '%04d.jpg'), '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', mp4]);
  report.clips[clip] = { frames, done: await page.evaluate('window.__done').catch(() => null), states: log.filter((s, i) => i === 0 || s.split(' ')[0] !== log[i - 1].split(' ')[0]) };
  report.clips[clip].sound = (await page.evaluate('__SND').catch(() => [])).map(x => ({ ...x, t: Math.round(x.t - t0) }));
  if (process.env.HV_EMIT_VIDEO === '1') { const b = readFileSync(mp4).toString('base64'); const n = Math.ceil(b.length / 60000); let text = ''; for (let i = 0; i < n; i++) text += `HV_VIDEO:${label}:${clip}:${i}/${n}:${b.slice(i * 60000, (i + 1) * 60000)}\n`; writeFileSync(join(out, clip + '.b64'), text); }
}
async function open(session, hp, alone = false) { // alone: the foe can only strike him
  const cfg = { embedded: true, autoStart: true, qaMode: true, referenceSimple: true, timingScale: 1, sessionId: session, battleId: session, objective: { type: 'challenge', maxRounds: 15 }, rewards: { items: [] },
    heroes: [unit('op', 'ong_hang_pho', 'player', 1, { speed: 400, hp }), ...(alone ? [] : [unit('a1', 'toan_ban_tien_sinh', 'player', 3, { speed: 300 }), unit('a2', 'khac_an_lao_tuong', 'player', 5, { speed: 200 })]), unit('foe', 'tieu_linh', 'enemy', 4), unit('f2', 'lang_van', 'enemy', 3), unit('f3', 'thiet_thi_ma_quan', 'enemy', 5)] };
  await page.send('Page.navigate', { url: browser.origin + '/__blank' }); await sleep(300);
  await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:' + session)},${JSON.stringify(JSON.stringify(cfg))})`);
  await page.send('Page.navigate', { url: browser.origin + '/battle.html?embedded=1&qaPhase01=1&session=' + session });
  await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length>=4', 60000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`); await page.wait('__HON_VIET__.getState().mode==="battle"', 30000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`); await page.wait('!document.documentElement.classList.contains("hv-entry-boot")', 60000).catch(() => {});
  await sleep(4500); // let the opening action finish
}
try {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK + SOUND });
  await open('op-a', 90000);
  // once off camera, so no frame waits for a picture
  for (const [id, action] of [['op', 'basic'], ['op', 'ultimate']]) { await Promise.race([page.evaluate(`__HON_VIET__.qaForceAuthoredAction('${id}','${action}').then(()=>1,e=>String(e))`, true).catch(() => {}), sleep(15000)]); await sleep(1500); }
  await page.evaluate('__FC.freeze()'); for (let i = 0; i < 6; i++) await page.evaluate(`__FC.step(${STEP})`, true);
  await film('1-dung', 3);
  await film('2-danh', 3.6, `__HON_VIET__.qaForceAuthoredAction('op','basic')`);
  await film('3-ulti', 6, `__HON_VIET__.qaForceAuthoredAction('op','ultimate')`);
  await open('op-h', 90000, true); await page.evaluate('__FC.freeze()'); for (let i = 0; i < 6; i++) await page.evaluate(`__FC.step(${STEP})`, true);
  await film('4-trung-don', 3.2, `__HON_VIET__.qaForceAuthoredAction('foe','basic')`);
  await open('op-b', 1, true); await page.evaluate('__FC.freeze()'); for (let i = 0; i < 6; i++) await page.evaluate(`__FC.step(${STEP})`, true);
  await film('5-nga', 4.4, `__HON_VIET__.qaForceAuthoredAction('foe','basic')`);
  await open('op-c', 90000);
  await page.evaluate('__FC.freeze()');
  await film('6-thang', 5, `{const h=__HON_VIET__.getUnits().find(u=>u.id==='op');window.__showIntegratedResultV6(true,{player:[{id:h.id,sourceId:h.sourceId,name:'Ông Phở',team:'player',hp:h.hp,maxHp:h.maxHp,damage:99999,kills:3}],enemy:[],rewards:[]});}`.replace(/^\{(.*)\}$/s, '(()=>{$1})()'));
} catch (error) { report.errors.push(String(error.stack || error)); }
report.exceptions = page.events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => e.params.exceptionDetails?.exception?.description || e.params.exceptionDetails?.text).slice(0, 6);
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2)); writeSync(1, 'HV_REPORT ' + JSON.stringify(report) + '\n');
await browser.close().catch(() => {}); process.exit(0);
