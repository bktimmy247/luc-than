import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startBrowser, startBattleWhenReady } from './qa-battle-readiness-browser.mjs';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const HERO_SPECS = [
  {
    key: 'luc-anh',
    id: 'qa-luc-anh',
    sourceId: 'luc_anh',
    name: 'Lục Ảnh',
    force: 'qaForceLucAnhAction',
    assets: keys => `__HON_VIET__.getLucAnhAuthoredAssets(${JSON.stringify(keys)})`,
    actionAssets: {
      basic: ['idle','run','attack','basicProjectile','basicImpact'],
      skill: ['idle','skill1','skill1Vfx'],
      ultimate: ['idle','ultimate','ultimateVfx']
    },
    required: ['idle','run','attack','skill1','ultimate','basicProjectile','basicImpact','skill1Vfx','ultimateVfx']
  },
  {
    key: 'dinh-loi',
    id: 'qa-dinh-loi',
    sourceId: 'dinh_loi',
    name: 'Đình Lôi',
    force: 'qaForceDinhLoiAction',
    assets: keys => `__HON_VIET__.getDinhLoiAssets(${JSON.stringify(keys)})`,
    actionAssets: {
      basic: ['idle','run','attack','basicProjectile','basicImpact'],
      ultimate: ['idle','ultimate','ultimateVfx','ultimateImpact','skill1Shield']
    },
    required: ['idle','run','attack','ultimate','basicProjectile','basicImpact','skill1Shield','ultimateVfx','ultimateImpact']
  },
  {
    key: 'ong-pho',
    id: 'ong-pho-gif-test',
    sourceId: 'ong_hang_pho',
    name: 'Ông Phở',
    force: 'qaForceOngPhoAction',
    assets: keys => `__HON_VIET__.getOngPhoAuthoredAssets(${JSON.stringify(keys)})`,
    actionAssets: {
      basic: ['idle','attack'],
      skill: ['idle','skill1'],
      ultimate: ['idle','ultimate']
    },
    required: ['idle','attack','skill1','ultimate']
  }
];

const EXPECTED_STATE = { basic: 'attack', skill: 'skill1', ultimate: 'ultimate' };

function hero(id, sourceId, name, team, slot, extra={}) {
  return {
    id, sourceId, name, team, slot,
    hp: extra.hp || 500000,
    atk: extra.atk || 220,
    def: extra.def || 80,
    speed: extra.speed || 120,
    accuracy: 10000,
    evasion: 0,
    crit: 0,
    energy: 100,
    level: 30,
    stars: 6,
    rarity: 5
  };
}

function battleConfig() {
  return {
    referenceSimple: true,
    heroes: [
      hero('qa-luc-anh','luc_anh','Lục Ảnh','player',0,{speed:180}),
      hero('qa-dinh-loi','dinh_loi','Đình Lôi','player',1,{speed:170}),
      hero('ong-pho-gif-test','ong_hang_pho','Ông Phở','player',2,{speed:160}),
      hero('qa-player-3','dong_quan','Đồng Quân','player',3),
      hero('qa-player-4','lam_vu','Lâm Vũ','player',4),
      hero('qa-player-5','moc_an','Mộc An','player',5),
      hero('qa-enemy-0','qa_enemy_0','Địch 1','enemy',0,{hp:999999,def:200}),
      hero('qa-enemy-1','qa_enemy_1','Địch 2','enemy',1,{hp:999999,def:200}),
      hero('qa-enemy-2','qa_enemy_2','Địch 3','enemy',2,{hp:999999,def:200}),
      hero('qa-enemy-3','qa_enemy_3','Địch 4','enemy',3,{hp:999999,def:200}),
      hero('qa-enemy-4','qa_enemy_4','Địch 5','enemy',4,{hp:999999,def:200}),
      hero('qa-enemy-5','qa_enemy_5','Địch 6','enemy',5,{hp:999999,def:200})
    ]
  };
}

const unitExpr = id => `__HON_VIET__.getUnits().find(u=>u.id===${JSON.stringify(id)})`;

// The battle keeps its own turn queue running: enemy turns start themselves and
// each resolved action hands the slot to the next unit. Forcing a QA action while
// another one is in flight used to make performAction bail out (state.locked) so
// the trace we measured belonged to the natural turn that stole the slot. Force
// only from a player-decision point and read the effect inside the same CDP call,
// so the snapshot is atomic with the action's own action:complete.
const captureExpr = (spec, action) => `(async()=>{
  const snap=()=>__HON_VIET__.getUnits().map(u=>({id:String(u.id),team:u.team,hp:Number(u.hp||0),shield:Number(u.shield||0),maxHp:Number(u.maxHp||0),x:u.x,y:u.y,baseX:u.baseX,baseY:u.baseY,state:u.state,statuses:(u.statuses||[]).map(s=>({type:s.type,turns:s.turns,sourceHeroId:s.sourceHeroId||null}))}));
  const before=snap();
  const begin=__HV_BATTLE_PHASE1_TRACE.events().length;
  const forced=await __HON_VIET__.${spec.force}(${JSON.stringify(action)});
  if(!forced)return {forced:false,resolved:false};
  const suffix=${JSON.stringify(':'+spec.id+':'+action)};
  const end=Date.now()+25000;let complete=null;
  while(Date.now()<end){
    complete=__HV_BATTLE_PHASE1_TRACE.events().slice(begin).find(e=>e.type==='action:complete'&&String(e.actionId||'').endsWith(suffix));
    if(complete)break;
    await new Promise(r=>setTimeout(r,25));
  }
  if(!complete)return {forced:true,resolved:false};
  const idleEnd=Date.now()+12000;
  while(Date.now()<idleEnd){const u=__HON_VIET__.getUnits().find(u=>u.id===${JSON.stringify(spec.id)});if(u&&u.state==='idle'&&Math.hypot(u.x-u.baseX,u.y-u.baseY)<=2)break;await new Promise(r=>setTimeout(r,25));}
  const actor=__HON_VIET__.getUnits().find(u=>u.id===${JSON.stringify(spec.id)});
  if(!actor||actor.state!=='idle'||Math.hypot(actor.x-actor.baseX,actor.y-actor.baseY)>2)return {forced:true,resolved:false};
  return {forced:true,resolved:true,actionId:complete.actionId,before,after:snap(),trace:__HV_BATTLE_PHASE1_TRACE.events().filter(e=>e.actionId===complete.actionId).map(e=>({type:e.type,marker:e.marker||null,actionId:e.actionId}))};
})()`;

async function forceAuthoredAction(page, spec, action) {
  await page.wait('(()=>{const s=__HON_VIET__.getState();return s.mode==="battle"&&s.locked===false})()', 12000);
  const captured = await page.evaluate(captureExpr(spec, action));
  if (!captured?.forced) throw new Error(spec.name + ' ' + action + ' QA trigger rejected');
  if (!captured.resolved) throw new Error(spec.name + ' ' + action + ' never resolved as the forced action');
  return captured;
}

async function runViewport(browser, out, name, width, height, dpr) {
  const page = await browser.page(width,height,dpr);
  const run = { name,width,height,dpr,heroes:{},screenshots:[],errors:[] };
  try {
    const config = battleConfig();
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.name='hvBattleConfig:'+encodeURIComponent(${JSON.stringify(JSON.stringify(config))});`
    });
    await page.send('Page.navigate',{url:browser.origin+'/battle.html?qaPhase01=1'});
    await page.wait('!!window.__HON_VIET__ && !!window.__HV_BATTLE_PHASE1_TRACE');
    await page.wait('__HON_VIET__.getUnits().length===12');
    await startBattleWhenReady(page);
    run.initial = await page.evaluate('({state:__HON_VIET__.getState(),units:__HON_VIET__.getUnits()})');
    await page.screenshot(resolve(out,name+'-initial.png'));
    run.screenshots.push(name+'-initial.png');

    for (const spec of HERO_SPECS) {
      const item = { actions:{}, screenshots:[], requiredAssets:spec.required, assets:{} };
      run.heroes[spec.key] = item;
      await page.wait(`!!${unitExpr(spec.id)} && ${unitExpr(spec.id)}.hp>0`);

      for (const action of Object.keys(spec.actionAssets)) {
        const row = { action };
        item.actions[action] = row;

        row.requiredAssets = spec.actionAssets[action];
        row.assets = {};
        for (const assetKey of row.requiredAssets) {
          const assetExpr = spec.assets([assetKey]);
          await page.wait(`(()=>{const a=${assetExpr};return a[${JSON.stringify(assetKey)}]===true;})()`,15000);
          const sampled = await page.evaluate(assetExpr);
          row.assets[assetKey] = sampled[assetKey]===true;
          item.assets[assetKey] = row.assets[assetKey];
        }
        row.assetReady = row.requiredAssets.every(key=>row.assets[key]===true);

        const captured = await forceAuthoredAction(page, spec, action);
        row.actionId = captured.actionId;
        row.trace = captured.trace;
        row.beforeUnits = captured.before;
        row.afterUnits = captured.after;
        const unitIn = (units,id) => units.find(u=>u.id===id);
        row.before = unitIn(captured.before, spec.id);
        row.after = unitIn(captured.after, spec.id);
        row.active = { trace: row.trace };
        const total = (units, team, field) => units.filter(u=>u.team===team).reduce((sum,u)=>sum+Number(u[field]||0),0);
        row.enemyHpBefore = total(captured.before,'enemy','hp');
        row.enemyHpAfter = total(captured.after,'enemy','hp');
        row.playerShieldBefore = total(captured.before,'player','shield');
        row.playerShieldAfter = total(captured.after,'player','shield');
        const shot=name+'-'+spec.key+'-'+action+'.png';
        await page.screenshot(resolve(out,shot));
        run.screenshots.push(shot);item.screenshots.push(shot);

        // Damage can be fully absorbed by a shield and Đình Lôi's skill shield is
        // max()-based (it never stacks), so hp/shield net totals cannot prove the
        // action resolved. Assert the mechanics the action actually promises:
        //  - damage actions: enemy effective HP (hp+shield) must drop;
        //  - Đình Lôi skill: every recipient must end on the exact max() shield and
        //    carry the skill's own guard status.
        if (spec.key==='dinh-loi' && (action==='basic' || action==='ultimate')) {
          const livingPlayers = captured.before.filter(u=>u.team==='player'&&u.hp>0)
            .sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp));
          const protectedAlly = livingPlayers[0] || row.before;
          const recipientIds = action==='ultimate' ? livingPlayers.map(u=>u.id) : [...new Set([spec.id, protectedAlly.id])];
          row.recipients = recipientIds.map(id=>{
            const b = unitIn(captured.before,id), a = unitIn(captured.after,id);
            const expectedShield = Math.max(Number(b?.shield||0), Math.round(Number(b?.maxHp||0)*(action==='ultimate'?0.28:0.20)));
            const guard = (a?.statuses||[]).some(s=>s.type==='guard'&&s.sourceHeroId==='dinh_loi');
            return { id, shieldBefore:b?.shield??null, shieldAfter:a?.shield??null, expectedShield, guard };
          });
          row.effectResolved = row.recipients.every(r=>r.guard && r.shieldAfter===r.expectedShield);
        } else {
          row.enemyEffectiveHpBefore = total(captured.before,'enemy','hp') + total(captured.before,'enemy','shield');
          row.enemyEffectiveHpAfter = total(captured.after,'enemy','hp') + total(captured.after,'enemy','shield');
          row.effectResolved = row.enemyEffectiveHpAfter < row.enemyEffectiveHpBefore;
        }
        const backAtSlot = row.after && Math.hypot(row.after.x-row.after.baseX,row.after.y-row.after.baseY)<=2;
        row.ok =
          row.actionId.length>0 &&
          row.trace.some(e=>e.type==='action:start') &&
          row.trace.some(e=>e.type==='marker:impact') &&
          row.trace.some(e=>e.type==='action:complete') &&
          row.assetReady &&
          row.effectResolved &&
          backAtSlot &&
          row.after.hp>0;
        if (!row.ok) throw new Error(spec.name+' '+action+' action/impact/return acceptance failed');
        await sleep(120);
      }

      item.ok = Object.values(item.actions).every(row=>row.ok) && spec.required.every(key=>item.assets[key]===true);
      if (!item.ok) throw new Error(spec.name+' authored asset acceptance failed across action-scoped leases: '+JSON.stringify(item.assets));
    }

    run.exceptions = page.events.filter(event => event.method==='Runtime.exceptionThrown');
    run.httpErrors = page.events.filter(event => event.method==='Network.responseReceived' && event.params.response.status>=400)
      .map(event=>({url:event.params.response.url,status:event.params.response.status}));
    run.assetHttpErrors = run.httpErrors.filter(item=>/characters|battle-runtime/.test(item.url));
    // A media request the page itself cancels (voice line superseded since the
    // #516/#518 voice packs) is not a load failure; real failures still count.
    run.networkFailures = page.events.filter(event=>event.method==='Network.loadingFailed'&&!(event.params.canceled===true&&event.params.type==='Media')).map(event=>event.params);
    run.ok =
      Object.values(run.heroes).every(item=>item.ok) &&
      run.exceptions.length===0 &&
      run.assetHttpErrors.length===0 &&
      run.networkFailures.length===0;
    await page.screenshot(resolve(out,name+'-final.png'));
    run.screenshots.push(name+'-final.png');
    if (!run.ok) run.errors.push('Authored hero browser acceptance failed; inspect report/screenshots.');
  } catch (error) {
    run.ok=false;
    run.errors.push(String(error.stack||error));
    run.exceptions = page.events.filter(event=>event.method==='Runtime.exceptionThrown');
    try {
      await page.screenshot(resolve(out,name+'-failure.png'));
      run.screenshots.push(name+'-failure.png');
    } catch {}
  } finally {
    await page.close();
  }
  return run;
}

export async function run() {
  const out=resolve('evidence/authored-legacy');
  mkdirSync(out,{recursive:true});
  const browser=await startBrowser();
  const report={
    scope:'Real generated battle; deterministic QA hooks invoke the production performAction path for authored Lục Ảnh, Đình Lôi and Ông Phở Basic/Skill/Ultimate. Chromium only; not physical iPhone.',
    revision:process.env.GITHUB_SHA||'local',
    runs:[],
    ok:false
  };
  try {
    for (const viewport of [['desktop',1280,800,1],['mobile',390,844,2]]) {
      const runResult=await runViewport(browser,out,...viewport);
      report.runs.push(runResult);
      writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));
    }
    report.ok=report.runs.every(run=>run.ok);
    writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify({
      ok:report.ok,
      runs:report.runs.map(run=>({
        name:run.name,ok:run.ok,
        heroes:Object.fromEntries(Object.entries(run.heroes).map(([key,item])=>[key,{ok:item.ok,assets:item.assets,actions:Object.fromEntries(Object.entries(item.actions).map(([action,row])=>[action,{ok:row.ok,assetReady:row.assetReady,assets:row.assets,actionId:row.actionId,effectResolved:row.effectResolved,enemyHpDelta:Number(row.enemyHpAfter)-Number(row.enemyHpBefore),playerShieldDelta:Number(row.playerShieldAfter)-Number(row.playerShieldBefore)}]))}])),
        errors:run.errors,
        exceptions:run.exceptions?.length,
        assetHttpErrors:run.assetHttpErrors?.length
      }))
    },null,2));
    if(!report.ok) process.exitCode=1;
  } finally {
    await browser.close();
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run();
