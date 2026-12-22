// Before/after pictures for "quái thường là tướng của game" (owner 22/12/2026), in the real built game at phone size.
// Usage, from a repo root that has dist/: node <path>/qa-npc-heroes-shots.mjs <label>
// Prints JPEGs (HV_NPC_SHOT:<file>:<b64>) and HV_NPC_REPORT: who stands on the foe side, whether a generic pose sheet was
// loaded (it only loads when something draws it), bytes and time from the start of the fight to the first actions.
import { startBrowser, waitBootReady, enterCampaignScene } from './qa-battle-readiness-browser.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const label = process.argv[2] || 'run', only = (process.env.SCENES || '').split(',').filter(Boolean);
const SQUAD = ['be_an', 'lang_chan', 'hoa_tinh_lan', 'lang_nguyet', 'nguyet_diep', 'khaos'];
const frame = 'document.getElementById("hvBattleFrame").contentWindow';
const browser = await startBrowser();
const report = { label, scenes: {} };

async function open() {
  const page = await browser.page(390, 844, 2);
  await page.send('Page.navigate', { url: browser.origin + '/' });
  await page.wait('!!document.getElementById("hvLoginContinue") && typeof navTo==="function"', 60000);
  await page.click('#hvLoginContinue');
  await page.wait('document.getElementById("hvLoginRoot").hidden', 30000);
  await waitBootReady(page, 120000);
  await page.evaluate(`(()=>{for(const id of ${JSON.stringify(SQUAD)})P.heroes[id]={...(P.heroes[id]||{}),owned:true,level:30,stars:4};
    P.squad=${JSON.stringify(SQUAD)}.map((id,slot)=>({id,slot,row:slot<3?'front':'back'}));P.stamina=120;P.staminaTickAt=Date.now();P.flags={...(P.flags||{}),beAnOpening:false};
    hvEnsurePlayerProgress();P.hvPlayerProgress.xp=hvLevelXp(60);})()`);
  return page;
}
async function shot(page, name) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 78 });
  console.log('HV_NPC_SHOT:' + label + '-' + name + '.jpg:' + data);
}
async function scene(name, run) {
  if (only.length && !only.includes(name)) return;
  const row = report.scenes[name] = {};
  let page;
  try {
    page = await open();
    Object.assign(row, await run(page));
    row.exceptions = page.events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => e.params.exceptionDetails?.exception?.description || e.params.exceptionDetails?.text).slice(0, 4);
    row.missing = page.events.filter(e => e.method === 'Network.responseReceived' && e.params.response.status >= 400 && e.params.response.url.includes('/assets/')).map(e => new URL(e.params.response.url).pathname).slice(0, 6);
  } catch (e) {
    row.error = String(e.stack || e).slice(0, 600);
    if (page) await shot(page, name + '-loi').catch(() => {});
  } finally { await page?.close().catch(() => {}); }
}
const stage = (chapter, at) => `(()=>{P.clearedChapters=Array.from({length:${chapter}},(_,i)=>i);P.unlockedChapters=Array.from({length:${chapter + 1}},(_,i)=>i);P.campaignStages={${chapter}:${at}};})()`;
async function battle(page, name, start) {
  const mark = page.events.length, began = Date.now();
  const refused = await page.evaluate(`(()=>{try{${start};return ''}catch(e){return String(e)}})()`);
  if (refused) throw new Error(refused);
  await page.wait(`!!${frame}.__HON_VIET__ && ${frame}.__HON_VIET__.getState().mode==="battle"`, 60000);
  await page.wait(`${frame}.__HON_VIET__.getState().actionCount>=1`, 60000);
  const firstActionMs = Date.now() - began;
  await sleep(1500);
  await shot(page, name);
  const seen = await page.evaluate(`({pose:${frame}.__HON_VIET__.getPoseAtlasStatus?.()||null,
    foes:${frame}.__HON_VIET__.getUnits().filter(u=>u.team==='enemy').map(u=>({name:u.name,sourceId:u.sourceId,hunt:u.huntForm||null})),
    allies:${frame}.__HON_VIET__.getUnits().filter(u=>u.team==='player').map(u=>({name:u.name,sourceId:u.sourceId}))})`);
  const bytes = page.events.slice(mark).filter(e => e.method === 'Network.loadingFinished').reduce((s, e) => s + e.params.encodedDataLength, 0);
  return { ...seen, firstActionMs, megabytes: +(bytes / 1048576).toFixed(1) };
}

for (const chapter of [0, 2, 4]) await scene('ban-do-' + (chapter + 1), async page => {
  await page.evaluate(stage(chapter, 3));
  await enterCampaignScene(page);
  await sleep(9000);
  await shot(page, 'ban-do-' + (chapter + 1));
  return {};
});
const prep = (name, chapter, at) => scene(name, async page => {
  await page.evaluate(stage(chapter, at));
  await enterCampaignScene(page);
  await page.click('#hvCampaignScene [data-scene-action=prepare]');
  await sleep(6000);
  await shot(page, name);
  return { foes: await page.evaluate('preparationEnemies().map(e=>({name:e.name,sourceId:e.sourceHeroId||e.id}))').catch(() => null) };
});
await prep('bay-tran-1-14', 0, 13);
await prep('bay-tran-boss-1-6', 0, 5);
await prep('bay-tran-boss-3-6', 2, 5);
await scene('ai-1-14', page => page.evaluate(stage(0, 13)).then(() => battle(page, 'ai-1-14', 'startChapter(0)')));
await scene('ai-6-1', page => page.evaluate(stage(5, 0)).then(() => battle(page, 'ai-6-1', 'startChapter(5)')));
await scene('thap-1', page => battle(page, 'thap-1', 'P.tower={...(P.tower||{}),floor:1};startTower()'));
await scene('hanh-tau-1', page => battle(page, 'hanh-tau-1', 'P.rogue={active:true,floor:1,maxFloor:5,blessings:[],wins:0,best:0,earnedGold:0,pending:false,route:"mist",sigils:0,rerolls:0,offer:[]};startRogueBattle()'));
await scene('khieu-chien-ho-tong', page => battle(page, 'khieu-chien-ho-tong', 'startChallenge("escort_dreamer");document.querySelector("[data-challenge-fight=escort_dreamer]").click()'));
await scene('khieu-chien-dem', page => battle(page, 'khieu-chien-dem', 'startChallenge("night_waves");document.querySelector("[data-challenge-fight=night_waves]").click()'));
await scene('boss-bang-2', page => battle(page, 'boss-bang-2', 'P.guild={...(P.guild||{}),id:GUILDS[0].id};ensureGuildDepth();P.guild.boss={day:today(),attempts:0,phase:2,cleared:[1],bestDamage:0};startGuildBoss()'));
await scene('dau-truong', async page => {
  // The same saved rivals on both sides: a list drawn before this change still names removed characters.
  await page.evaluate(`P.arena={...(P.arena||{}),rank:620,rivals:[{rank:483,name:'Hội Cú Đêm',team:['ca_tre_biet_buon','lac_yen','meo_9_deadline','thach_quyen','hon_cay_bang','to_diep']},
    {rank:558,name:'Băng Ngáp Dài',team:['phong_tu','robot_trong_rau','ong_dia_lac_duong','nyx','khaos','be_an']},{rank:619,name:'Nhóm Đếm Cừu',team:['cung_thu_tre','ky_lan_ca_phe','chi_ve_chai_thien_ha','nyx','khaos','be_an']}]};ST.arenaTab='pvp';navTo('arena')`);
  await sleep(2500);
  await shot(page, 'dau-truong');
  const teams = await page.evaluate('P.arena.rivals.map(r=>r.team)');
  return { teams, active: await page.evaluate('P.arena.rivals.every(r=>r.team.every(id=>activeRosterIds().includes(id)))') };
});
await browser.close?.();
console.log('HV_NPC_REPORT:' + JSON.stringify(report));
const bad = label === 'sau' ? Object.entries(report.scenes).filter(([, r]) => r.error || r.exceptions?.length || (r.pose && Object.values(r.pose).some(Boolean))) : [];
if (bad.length) { console.log('HV_NPC_BAD:' + bad.map(([n]) => n).join(',')); process.exit(1); }
process.exit(0);
