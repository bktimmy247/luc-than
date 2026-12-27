// Two real fights against the same boss in one disposable local guest slot.
// The only combat fixture is strengthening the already-owned hero. No result,
// reward, gear roll, lease, or callback is fabricated. The first rarity floor
// uses the existing pity counter as a test input; the second roll is normal.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { startBrowser, waitBootReady } from './qa-battle-readiness-browser.mjs';

const out=resolve('evidence/hunt-reward');
mkdirSync(out,{recursive:true});
const browser=await startBrowser();
const run={revision:process.env.GITHUB_SHA||'local',scope:'Real local guest gameplay with injected player stat fixture; same boss twice, first iframe and second accepted same-tab handoff, Chromium mobile viewport; not physical iPhone.',matches:[],errors:[],screenshots:[]};
const hall='#hvHuntRoot', hallVisible="!!document.querySelector('#hvHuntRoot.is-open:not([hidden])')";
const battleWindow="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
const expect=(ok,msg)=>{if(!ok)throw new Error(msg)};
const snap=`(()=>{const p=P;return {stamina:p.stamina,gold:p.gold,gems:p.gems,so:p.so,shards:{...p.shards},attempts:p.hunt.attempts,pending:p.hunt.pendingAttempt||null,day:p.hunt.day,contract:p.hunt.contract,contractDone:p.hunt.contractDone,best:{...p.hunt.best},marks:{...p.hunt.marks},gearDay:{...p.gearDay},pity:p.gearPity?.hunt,itemSeq:p.itemSeq,inventory:p.inventory.map(i=>({uid:i.uid,from:i.from,rar:i.rar})),mail:p.mail.map(m=>({id:m.id,title:m.title,reward:m.reward})),receipt:Object.values(p.receipts||{}).filter(r=>r.source==='hunt.settle'),reports:(p.battleReports||[]).length,mode:ST.mode,lease:sessionStorage.getItem('hvBattleHostLease'),event:sessionStorage.getItem('hvBattleHostEvent'),hall:${hallVisible}};})()`;
writeFileSync(resolve('dist/qa-hunt-reset.html'),'<!doctype html><meta charset="utf-8"><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
async function boot(page){
  await page.wait('!!document.getElementById("hvLoginContinue")',60000);
  if(!await page.evaluate('document.getElementById("hvLoginRoot")?.hidden===true')){
    await page.click('#hvLoginContinue');
    await page.wait('document.getElementById("hvLoginRoot").hidden',45000);
  }
  await waitBootReady(page);
}
const page=await browser.page(390,844,2);
async function shot(name){await page.screenshot(join(out,name+'.png'));run.screenshots.push(name+'.png')}
async function tapResult(action){
  const r=await page.evaluate(`(()=>{const w=${battleWindow},b=w.document.querySelector('#integratedResultV6 [data-result-action="${action}"]');if(!b)return null;const r=b.getBoundingClientRect(),f=w===window?{x:0,y:0}:document.getElementById('hvBattleFrame').getBoundingClientRect();return {x:r.x+f.x+r.width/2,y:r.y+f.y+r.height/2,w:r.width,h:r.height};})()`);
  expect(r?.w>=44&&r?.h>=44,'result action missing/too small');
  await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:r.x,y:r.y,button:'left',clickCount:1});
  await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:r.x,y:r.y,button:'left',clickCount:1});
}
try{
  await page.send('Page.navigate',{url:browser.origin+'/qa-hunt-reset.html'});
  await page.wait('document.documentElement.dataset.reset==="1"');
  await page.send('Page.navigate',{url:browser.origin+'/'});
  await boot(page);
  run.fixture=await page.evaluate(`(()=>{P.stamina=120;P.hoat=5000;P.staminaTickAt=Date.now();P.gear={...(P.gear||{})};for(const [slot,kind] of [['I','armor'],['II','charm'],['VII','boots'],['XII','weapon']]){const uid=(Number(P.itemSeq)||0)+1;const old=buildDropItem({uid,slot:kind,rar:'b',source:'stage'});if(!old)throw Error('invalid old gear fixture');P.itemSeq=uid;P.inventory.push(old);P.gear[slot]=uid;}P.clearedChapters=[0,1,2];P.unlockedChapters=[0,1,2,3];P.gearPity={...(P.gearPity||{}),hunt:10};const own=P.squad.filter(x=>P.heroes[x.id]?.owned);if(!own.length)throw Error('no owned player');for(const item of own)Object.assign(DATA.heroes[item.id].stats,{hp:50000,atk:50000,def:5000,spd:400});if(!persist())throw Error('save fixture failed');navTo('hunt');return {team:own.map(x=>x.id)};})()`);
  await page.wait(hallVisible);
  // Real hall buttons; choose A -> B -> A before entry (finisher chosen).
  for(const id of ['finisher','clean_field','finisher']){
    await page.click(hall+' .hvh-khe [data-hunt-contract="'+id+'"]');
    await page.wait('P.hunt.contract==='+JSON.stringify(id));
  }
  run.baseline=await page.evaluate(snap);
  expect(run.baseline.stamina===120&&run.baseline.attempts===2&&run.baseline.receipt.length===0,'bad baseline');
  await shot('hunt-hall');
  for(const direct of [false,true]){
    const i=run.matches.length,m={direct};run.matches.push(m);
    m.before=await page.evaluate(snap);
    await page.click(hall+' [data-hunt-go]');
    await page.wait('!!P.hunt.pendingAttempt && !!document.getElementById("hvBattleFrame")?.dataset?.config',45000);
    m.entry=await page.evaluate(snap);
    m.lease=JSON.parse(m.entry.lease);
    expect(m.entry.stamina===m.before.stamina-6&&m.entry.attempts===m.before.attempts-1&&m.entry.pending?.id===m.lease.huntAttemptId&&m.lease.mode==='hunt','entry not committed exactly once');
    if(direct){
      await page.evaluate("(()=>{const f=document.getElementById('hvBattleFrame');window.name='hvBattleConfig:'+encodeURIComponent(f.dataset.config);location.assign(f.src);return true;})()");
      await page.wait("location.pathname.endsWith('/battle.html')",60000);
    }
    await page.wait(`!!${battleWindow}?.__HON_VIET__ && ['battle','result'].includes(${battleWindow}.__HON_VIET__.getState().mode)`,120000);
    await page.evaluate(`(()=>{const w=${battleWindow},s=w.__HON_VIET__.getState();if(s.mode!=='battle')return;if(!s.auto)w.document.getElementById('autoButton')?.click();for(let j=0;j<2;j++)w.document.getElementById('speedButton')?.click();})()`);
    await page.wait(`${battleWindow}?.__HON_VIET__?.getState().mode==='result'&&!!${battleWindow}.document.querySelector('#integratedResultV6.show')`,180000);
    m.result=await page.evaluate(`(()=>{const s=${battleWindow}.__HON_VIET__.getState();return {winner:s.result,actions:s.actionCount,rewards:s.resultSnapshot?.rewards||[]};})()`);
    expect(m.result.winner==='player'&&m.result.actions>0,'fixture did not win a real battle');
    await shot('hunt-'+i+'-result');
    await tapResult(direct?'back':'confirm');
    if(direct){
      await page.wait("!location.pathname.endsWith('/battle.html')",60000);
      await page.wait('document.getElementById("hvLoginRoot")?.hidden===true && '+hallVisible,60000);
      await waitBootReady(page);
    }
    await page.wait(hallVisible+" && ST.mode===null && !P.hunt.pendingAttempt && Object.values(P.receipts||{}).filter(r=>r.source==='hunt.settle').length==="+(i+1),60000);
    m.after=await page.evaluate(snap);
    const own=m.after.receipt.find(r=>r.result.attemptId===m.entry.pending.id);
    const gear=m.after.inventory.find(item=>item.uid===own?.result.gearUid);
    const boss=m.entry.pending.bossId;
    const hero=({'ca_voi_nuot_trang':'bach_ho_sat_than','nhen_det_ac_mong':'dang_phat_yeu_co','dong_ho_cat_vo':'thiet_thi_ma_quan'})[boss];
    const genericGold=m.result.rewards.filter(r=>r.id==='gold').reduce((sum,r)=>sum+Number(r.value),0);
    expect(own?.result.killed&&own.result.dmg===m.entry.pending.hpMax&&own.result.bossId===boss,'wallet receipt does not reflect real boss victory');
    expect(m.after.gold===m.before.gold+Math.floor(own.result.dmg/40)+genericGold,'gold mismatch');
    expect(m.after.gems===m.before.gems+(i===0?60:40),'gems must include same hunt kill bonus twice, contract once');
    expect(m.after.so===m.before.so+1&&m.after.shards[hero]===(m.before.shards[hero]||0)+Math.floor(own.result.dmg/6000),'shards or shells not paid');
    expect(m.after.stamina===m.entry.stamina&&m.after.reports===m.before.reports+1&&m.after.mail.length===m.before.mail.length+1,'duplicate/missing stamina, report or kill mail');
    expect(m.after.inventory.length===m.before.inventory.length+1&&m.after.itemSeq===m.before.itemSeq+1&&gear?.from==='boss'&&(i!==0||gear.rar==='ssr'),'gear/pity not committed once');
    expect(m.after.gearDay[boss+':'+m.entry.pending.day]===i+1,'daily loot counter wrong');
    if(direct)expect(!m.after.lease&&!m.after.event,'direct return did not release accepted lease/event');
    await page.wait('!!document.querySelector(".hvh-loot[open]")',10000);
    expect(await page.evaluate('document.querySelector(".hvh-loot[open]").dataset.lootUid')===String(gear.uid),'popup displayed wrong receipt item');
    await page.wait('[...document.querySelectorAll(".hvh-loot img")].every(img=>img.complete&&img.naturalWidth>0)',10000);
    expect(await page.evaluate('[...document.querySelectorAll(".hvh-loot-card .hvh-loot-item")].every(img=>img.getBoundingClientRect().bottom<=img.closest(".hvh-loot-card").querySelector("strong").getBoundingClientRect().top+1)'), 'item art overlapped name');
    await shot('hunt-'+i+'-loot');
    if(i===0){
      const uiState='JSON.stringify({gear:P.gear,inventory:P.inventory,gold:P.gold,gems:P.gems,hoat:P.hoat,revision:P.revision})';
      const before=await page.evaluate(uiState);
      await page.evaluate("document.querySelector('[data-loot-compare]').scrollIntoView({block:'center'})");
      await page.click('[data-loot-compare]');
      await page.wait('!!document.querySelector("[data-loot-equip]")');
      expect(await page.evaluate(uiState)===before,'preview mutated player or receipt');
      await shot('hunt-0-compare-empty');
      // Compare against a normal existing same-kind piece using the real select.
      m.replaced=await page.evaluate('(()=>{const el=document.querySelector("[data-loot-slot]");const opt=[...el.options].find(o=>P.gear[o.value]!=null);if(!opt)throw Error("no existing matching gear");const uid=P.gear[opt.value];el.value=opt.value;el.dispatchEvent(new Event("change",{bubbles:true}));return {slot:opt.value,uid};})()');
      expect(await page.evaluate(uiState)===before,'select mutated player or receipt');
      m.preview=await page.evaluate('(()=>{const p=document.querySelector(".hvh-loot-power");return {before:Number(p.dataset.lootBefore),after:Number(p.dataset.lootAfter),slot:document.querySelector("[data-loot-slot]").value,actual:hvShownPower(teamPower())}})()');
      expect(m.preview.before===m.preview.actual,'preview before incorrect');
      await page.wait('[...document.querySelectorAll(".hvh-loot img")].every(img=>img.complete&&img.naturalWidth>0)',10000);
      await shot('hunt-0-compare');
      await page.send('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:2,mobile:true});
      const mobileLayout=await page.evaluate('(()=>{const root=document.querySelector(".hvh-loot");const rt=root.getBoundingClientRect();const ctr=[...root.querySelectorAll("button,select")].map(b=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height,in:r.left>=rt.left-2&&r.right<=rt.right+2&&r.top>=rt.top-2&&r.bottom<=rt.bottom+2}});return {width:rt.width,height:rt.height,controls:ctr,overlap:[...root.querySelectorAll(".hvh-loot-card .hvh-loot-item")].some(img=>img.getBoundingClientRect().bottom>img.closest(".hvh-loot-card").querySelector("strong").getBoundingClientRect().top+1)}})()');
      expect(mobileLayout.controls.every(r=>r.w>=44&&r.h>=44&&r.in)&&!mobileLayout.overlap,'small compare button/overlap');
      m.mobileLayout=mobileLayout;
      await shot('hunt-0-compare-small');
      await page.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
      const actual=await page.evaluate('({gold:P.gold,gems:P.gems,hoat:P.hoat,inventory:P.inventory.length})');
      await page.evaluate("document.querySelector('[data-loot-equip]').scrollIntoView({block:'center'})");
      await page.click('[data-loot-equip]');
      await page.wait('!!document.querySelector("[data-loot-enhance]")');
      m.equipped=await page.evaluate('({gold:P.gold,gems:P.gems,hoat:P.hoat,inventory:P.inventory.length,gear:P.gear,power:hvShownPower(teamPower())})');
      expect(m.equipped.gear[m.preview.slot]===gear.uid&&m.equipped.power===m.preview.after,'equipped item or predicted power mismatch');
      expect(await page.evaluate('P.inventory.some(it=>it.uid==='+m.replaced.uid+')'),'old worn item lost');
      for(const k of ['gold','gems','hoat','inventory'])expect(m.equipped[k]===actual[k],'equip changed '+k);
      expect(await page.evaluate('document.querySelectorAll(".hvh-loot-card").length')===1,'equipped state duplicated item');
      await shot('hunt-0-equipped');
      await page.evaluate("document.querySelector('[data-loot-enhance]').scrollIntoView({block:'center'})");
      await page.click('[data-loot-enhance]');
      await page.wait('!document.querySelector(".hvh-loot[open]") && !!document.querySelector(".hv-gear-screen.is-active [data-gear-enhance]")',10000);
      const costs=await page.evaluate('(()=>{const item=P.inventory.find(it=>it.uid==='+gear.uid+');return {lvl:item.lvl,cost:enhCost(item),gold:P.gold,hoat:P.hoat}})()');
      await page.evaluate("document.querySelector('.hv-gear-screen.is-active [data-gear-enhance]').scrollIntoView({block:'center'})");
      await page.click('.hv-gear-screen.is-active [data-gear-enhance]');
      m.enhanced=await page.evaluate('(()=>{const item=P.inventory.find(it=>it.uid==='+gear.uid+');return {lvl:item.lvl,gold:P.gold,hoat:P.hoat,power:hvShownPower(teamPower())}})()');
      expect(m.enhanced.lvl===costs.lvl+1&&m.enhanced.gold===costs.gold-costs.cost.gold&&m.enhanced.hoat===costs.hoat-costs.cost.hoat&&m.enhanced.power>=m.equipped.power,'enhance exact fee/uid mismatch');
      await shot('hunt-0-enhanced');
      await page.evaluate("navTo('hunt')");
      await page.wait(hallVisible);
    }else{
      await page.send('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:2,mobile:true});
      await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await shot('hunt-1-small-reduced');
      await page.evaluate("document.querySelector('[data-loot-later]').scrollIntoView({block:'center'})");
      await page.click('[data-loot-later]');
      await page.wait('!document.querySelector(".hvh-loot[open]")');
      expect(await page.evaluate('P.inventory.some(it=>it.uid==='+gear.uid+')'),'dismiss removed item');
    }
    await shot('hunt-'+i+'-returned');
  }
  expect(run.matches[0].entry.pending.bossId===run.matches[1].entry.pending.bossId&&run.matches[0].entry.pending.id!==run.matches[1].entry.pending.id,'must be same boss, distinct attempts');
  expect(run.matches[0].after.receipt[0].result.dmg===run.matches[1].after.receipt[1].result.dmg,'must be identical damage in both wins');
  await page.send('Page.reload',{ignoreCache:false});
  await boot(page);
  run.reloaded=await page.evaluate(snap);
  const last=run.matches[1].after;
  for(const k of ['stamina','gold','gems','so','itemSeq','attempts','reports'])expect(run.reloaded[k]===last[k],'reload changed '+k);
  expect(run.reloaded.receipt.length===2&&JSON.stringify(run.reloaded.inventory)===JSON.stringify(last.inventory),'reload changed earned loot');
  run.exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text);
  run.assetErrors=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&new URL(e.params.response.url).pathname.startsWith('/assets/')).map(e=>({url:e.params.response.url,status:e.params.response.status}));
  expect(!run.exceptions.length&&!run.assetErrors.length,'runtime or asset errors');
  run.ok=true;
}catch(error){run.errors.push(String(error.stack||error));run.ok=false;try{await shot('failure');run.failure=await page.evaluate("({url:location.href,login:document.getElementById('hvLoginRoot')?.hidden,mode:typeof ST==='object'?ST.mode:null,lease:sessionStorage.getItem('hvBattleHostLease'),event:sessionStorage.getItem('hvBattleHostEvent')})");}catch{}}
finally{await page.close();await browser.close();writeFileSync(join(out,'report.json'),JSON.stringify(run,null,2));console.log('HUNT_REWARD_REPORT '+JSON.stringify(run));}
if(!run.ok)process.exitCode=1;
