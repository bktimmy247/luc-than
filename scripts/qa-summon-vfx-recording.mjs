// Screen recording for the summon VFX remake (owner 21/12/2026: "phan trieu hoi vfx chua dep can lam lai").
// The real game page (headless Chrome, production build), phone portrait. Run once on main (truoc) and once on the
// branch (sau) with this same script. Only the isolated QA player's balance is prepared (gems, free pull day, pity);
// the production summon transaction runs unchanged. Math.random is seeded only while the pull button is pressed so
// both runs draw the same heroes.
// Usage: node scripts/qa-summon-vfx-recording.mjs <label>
// Output: evidence/summon-vfx/<label>/<clip>.mp4 and, with HV_EMIT_FRAMES=1, HV_REC lines in hv_rec.txt.
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, rmSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const label = process.argv[2] || 'run';
const out = resolve('evidence/summon-vfx', label);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const report = { label, revision: (() => { try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; } })(),
  scope: 'Headless Chrome on the production build, 390x844 CSS px; not a phone', clips: {}, errors: [] };

const browser = await startBrowser();
async function record(page, clip, run) {
  const dir = join(out, clip, 'frames'); mkdirSync(dir, { recursive: true });
  const frames = []; let on = true;
  const pump = setInterval(() => {
    const list = page.events;
    for (let i = 0; i < list.length; i++) {
      const e = list[i]; if (e.method !== 'Page.screencastFrame') continue; list.splice(i--, 1);
      if (on) { const file = join(dir, String(frames.length).padStart(5, '0') + '.jpg'); writeFileSync(file, Buffer.from(e.params.data, 'base64')); frames.push({ file, t: e.params.metadata.timestamp }); }
      page.send('Page.screencastFrameAck', { sessionId: e.params.sessionId }).catch(() => {});
    }
    if (list.length > 4000) list.splice(0, list.length - 500);
  }, 8);
  await page.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
  let info = {};
  try { info = await run() || {}; } finally { on = false; await page.send('Page.stopScreencast').catch(() => {}); await sleep(200); clearInterval(pump); }
  const row = { ...info, frames: frames.length, seconds: frames.length ? +(frames.at(-1).t - frames[0].t).toFixed(2) : 0 };
  if (frames.length > 1) {
    const lines = []; for (let i = 0; i < frames.length; i++) { lines.push(`file '${frames[i].file}'`); lines.push('duration ' + Math.max(.001, (frames[i + 1]?.t ?? frames[i].t + 1 / 30) - frames[i].t).toFixed(4)); }
    lines.push(`file '${frames.at(-1).file}'`); writeFileSync(join(out, clip, 'frames.txt'), lines.join('\n'));
    try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(out, clip, 'frames.txt'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '20', join(out, clip + '.mp4')]); } catch (e) { row.ffmpeg = String(e.message || e); }
    if (process.env.HV_EMIT_FRAMES === '1') for (let i = 0; i < frames.length; i++) appendFileSync(join(out, 'hv_rec.txt'), 'HV_REC:' + label + ':' + clip + ':' + i + ':' + (frames[i].t - frames[0].t).toFixed(4) + ':' + readFileSync(frames[i].file).toString('base64') + '\n');
  }
  report.clips[clip] = row;
  console.log('CLIP', clip, JSON.stringify(row));
}

const seeded = seed => `(()=>{let t=${seed}>>>0;return()=>{t=(t+0x6D2B79F5)>>>0;let r=Math.imul(t^(t>>>15),1|t);r=(r+Math.imul(r^(r>>>7),61|r))^r;return((r^(r>>>14))>>>0)/4294967296;};})()`;
// press the altar's own pull button (the visible one players tap), with Math.random seeded only during the press
const press = (sel, seed) => `(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b||b.disabled)return 'missing';const o=Math.random;Math.random=${seeded(seed)};try{b.click();}finally{Math.random=o;}return 'ok';})()`;
const tiers = `[...document.querySelectorAll('#hvSumReveal .hsv-slot')].map(s=>s.dataset.k).join('')`;

try {
  const page = await browser.page(390, 844, 2);
  page.send('Runtime.enable').catch(() => {});
  await page.send('Page.navigate', { url: browser.origin + '/' });
  await page.wait('!!document.getElementById("hvLoginContinue")', 90000);
  await page.click('#hvLoginContinue');
  await page.wait('document.getElementById("hvLoginRoot").hidden', 30000);
  await waitBootReady(page).catch(e => report.errors.push('boot: ' + e.message));
  const open = async () => {
    await page.evaluate(`document.getElementById('hvSumReveal')?.remove();P.clearedChapters=[0];P.gems=20000;navTo('hub');navTo('summon');true`);
    await page.wait('!!document.querySelector("#hvSummonRoot.is-open .hva-panel")', 20000);
    // altar art and the VFX atlas loaded, like a player who has been on the screen for a moment
    await page.wait(`(()=>{const p=document.querySelector('#hvSummonRoot .hva-panel');if(!p)return false;const u=getComputedStyle(p).backgroundImage.match(/url\\("?([^")]+)/);if(!u)return false;const i=new Image();i.src=u[1];return i.complete;})()`, 20000).catch(() => {});
    await page.evaluate('window.HV_SUMMON_FX?window.HV_SUMMON_FX.load():true');
    await sleep(1200);
  };
  const pityAt = 'Number((typeof GACHA==="object"&&GACHA.pityAt)||GACHA_PITY_AT)';

  // 1. idle: the altar while the player decides
  await open();
  await record(page, 'cho', async () => { await sleep(5000); return {}; });

  // 2. x1 free pull (ordinary result)
  await open();
  await page.evaluate('P.freePullDay=-1;P.pity=0;renderSummon();true');
  await sleep(600);
  await record(page, 'quay-x1', async () => {
    await sleep(400);
    const r = await page.evaluate(press('#hvSummonRoot .hva-x1', 20261221));
    await page.wait('!!document.querySelector("#hvSumReveal .hsv-btn.on")', 15000).catch(() => {});
    await sleep(700);
    const k = await page.evaluate(tiers);
    await page.click('#hvSumReveal .hsv-btn').catch(() => {});
    await sleep(1800);
    return { press: r, tiers: k };
  });

  // 3. x10 (an SR in the ten)
  await open();
  await page.evaluate('P.pity=0;renderSummon();true');
  await sleep(600);
  await record(page, 'quay-x10', async () => {
    await sleep(400);
    const r = await page.evaluate(press('#hvSummonRoot .hva-x10', 7));
    await page.wait('!!document.querySelector("#hvSumReveal .hsv-btn.on")', 20000).catch(() => {});
    await sleep(700);
    const k = await page.evaluate(tiers);
    await page.click('#hvSumReveal .hsv-btn').catch(() => {});
    await sleep(2600);
    return { press: r, tiers: k };
  });

  // 3b. SR effect on the altar alone (no pull spent): the x10 above may not hold an SR
  await open();
  await record(page, 'hieu-ung-sr', async () => {
    await sleep(300);
    await page.evaluate('window.HV_SUMMON_ALTAR.charge("p").then(()=>true)');
    await sleep(600);
    return {};
  });

  // 4. SSR: the pity counter is one pull from the guarantee, so the next pull is an SSR
  await open();
  await page.evaluate(`P.pity=${pityAt}-1;renderSummon();true`);
  await sleep(600);
  await record(page, 'quay-ssr', async () => {
    await sleep(400);
    const r = await page.evaluate(press('#hvSummonRoot .hva-x1', 99));
    await page.wait('!!document.querySelector("#hvSumReveal .hsv-btn.on")', 15000).catch(() => {});
    await sleep(600);
    const k = await page.evaluate(tiers);
    await page.click('#hvSumReveal .hsv-btn').catch(() => {});
    await sleep(4200);
    // diagnostics: the layer behind the SSR hero exists, has size, sits under the hero and holds pixels
    const sfx = await page.evaluate(`(()=>{const c=document.querySelector('#hvSumReveal .hsv-sfx');if(!c)return {missing:true,fx:!!window.HV_SUMMON_FX,show:!!document.querySelector('#hvSumReveal .hsv-show')};
      const cs=getComputedStyle(c);let lit=0;try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<d.length;i+=4*97)if(d[i]>8)lit++;}catch(e){lit='err '+e.message;}
      return {w:c.width,h:c.height,cw:c.clientWidth,ch:c.clientHeight,z:cs.zIndex,pos:cs.position,disp:cs.display,lit};})()`);
    return { press: r, tiers: k, sfx };
  });
  report.exceptions = page.events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => e.params.exceptionDetails?.exception?.description || e.params.exceptionDetails?.text);
  await page.close();
} catch (e) {
  report.errors.push(String(e.stack || e));
} finally {
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log('SUMMON_VFX_REPORT:' + JSON.stringify(report));
  await browser.close();
}
