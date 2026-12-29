// Read-only campaign reproduction in an isolated guest/browser; no gameplay or production changes.
import {startBrowser,waitBootReady} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ua='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const frame='document.getElementById("hvBattleFrame")';
const w=frame+'.contentWindow';
const out='evidence/can-hon-campaign-npc';
mkdirSync(out,{recursive:true});
const report={revision:process.env.GITHUB_SHA,scope:'Actual guest Chinh Chien launch, exact NPC roster. iPhone UA exercises native low-memory budget in Chromium, not physical Safari.',cases:[]};
const br=await startBrowser();
const squad=['be_an','lang_nguyet','nguyet_diep','xich_nhat_dao_dong','thiet_thi_ma_quan','khaos'];
const stage=(c,s)=>'(()=>{P.clearedChapters=Array.from({length:'+c+'},(_,i)=>i);P.unlockedChapters=Array.from({length:'+ (c+1)+'},(_,i)=>i);P.campaignStages={'+c+':'+s+'};})()';
async function open(ios){
 const page=await br.page(390,844,ios?3:2);
 if(ios){await page.send('Network.setUserAgentOverride',{userAgent:ua,platform:'iPhone'});await page.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});}
 await page.send('Page.navigate',{url:br.origin+'/'});
 await page.wait('!!document.getElementById("hvLoginContinue")&&typeof navTo==="function"',60000);
 await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',30000);
 await waitBootReady(page,180000);
 await page.evaluate('(()=>{for(const id of '+JSON.stringify(squad)+')P.heroes[id]={...(P.heroes[id]||{}),owned:true,level:30,stars:4}; P.squad='+JSON.stringify(squad)+'.map((id,slot)=>({id,slot,row:slot<3?"front":"back"}));P.stamina=120;P.staminaTickAt=Date.now();P.flags={...(P.flags||{}),beAnOpening:false};hvEnsurePlayerProgress();P.hvPlayerProgress.xp=hvLevelXp(60);})()');
 return page;
}
const candidates='(()=>{const out=[];for(const c of DATA.chapters){let seq=chapterBattleSequence(c.idx)||[];for(const [s,key] of seq.entries()){const enc=DATA.encounters[key]||[];const foes=enc.map(e=>gameRosterEnemy(e)).map(e=>({id:e.sourceHeroId||e.heroId||e.id,name:e.name}));if(foes.some(e=>/can[_-]hon[_-]phan[_-]quan/i.test(e.id)||/Cân Hồn Phán Quan/.test(e.name)))out.push({c:c.idx,s,key,foes});}}return out;})()';
async function probe(page,row){
 await page.wait('!!'+w+'.__HON_VIET__&&'+w+'.__HON_VIET__.getState().mode==="battle"',90000);
 await page.wait('!'+w+'.document.documentElement.classList.contains("hv-entry-boot")',90000);
 row.roster=await page.evaluate(w+'.__HON_VIET__.getUnits().map(u=>({id:u.id,sourceId:u.sourceId,name:u.name,team:u.team,hp:u.hp}))');
 const npc=row.roster.find(u=>u.team==='enemy'&&(/can[_-]hon[_-]phan[_-]quan/i.test(u.sourceId)||/Cân Hồn Phán Quan/.test(u.name)));
 assert.ok(npc,'actual NPC not present in launched battle');
 row.npc=npc;
 row.cacheStart=await page.evaluate('(()=>{const c='+w+'.__HV_NATIVE_ATLAS_CACHE.inspect();return {bytes:c.bytes,max:c.maxBytes,configured:c.configuredMaxBytes,loading:c.loading,ua:'+w+'.navigator.userAgent};})()');
 // Preserve actual host-built encounter configuration but use the existing in-game QA force hook to make NPC cast reliably.
 const before=await page.evaluate('(()=>{const f='+frame+';return {url:f.src,auto:f.contentWindow.__HON_VIET__.getState().auto,mode:f.contentWindow.__HON_VIET__.getState().mode};})()');
 row.route=before;
 await page.evaluate('(()=>{const f='+frame+';const u=new URL(f.src);u.searchParams.set("qaPhase01","1");f.src=u.href;})()');
 await page.wait('!!'+w+'.__HON_VIET__&&'+w+'.location.search.includes("qaPhase01")&&'+w+'.__HON_VIET__.getState().mode==="battle"',90000);
 await page.wait('!'+w+'.document.documentElement.classList.contains("hv-entry-boot")',90000);
 await page.evaluate('(()=>{const a='+w+'.__HON_VIET__;if(a.getState().auto)a.toggleAuto();})()');
 const actual=await page.evaluate(w+'.__HON_VIET__.getUnits().map(u=>({id:u.id,sourceId:u.sourceId,team:u.team}))');
 assert.ok(actual.some(u=>u.id===npc.id&&u.sourceId===npc.sourceId&&u.team==='enemy'),'QA reload changed campaign NPC');
 row.casts=[];
 for(let round=0;round<2;round++){
  const alive=await page.evaluate(w+'.__HON_VIET__.getUnits().some(u=>u.id==='+JSON.stringify(npc.id)+'&&u.hp>0)');
  if(!alive)break;
  await page.evaluate('(()=>{const f='+w+';f.__npdone=0;f.__npresult=null;f.__HON_VIET__.qaForceAuthoredAction('+JSON.stringify(npc.id)+',"ultimate").then(v=>{f.__npresult=v;f.__npdone=1},e=>{f.__npresult=String(e);f.__npdone=-1})})()');
  const cast={round,samples:[],peak:0,active:false,legacy:false,rear:0,front:0,balance:0,timeout:null};
  row.casts.push(cast);
  let saw=false;
  for(let i=0;i<260;i++){
   const q=await page.evaluate('(()=>{const f='+w+',a=f.__HV_AUTHORED_QA().actions.find(x=>x.actor==='+JSON.stringify(npc.id)+'&&x.kind==="ultimate"),c=f.__HV_NATIVE_ATLAS_CACHE.inspect();return {done:f.__npdone,result:f.__npresult,age:a?.age??-1,judgement:a?.judgement??null,preflight:a?.preflight??null,pinned:c.pinnedKeys?.length||0,bytes:c.bytes,max:c.maxBytes,loading:c.loading,present:c.entries.filter(e=>/can-hon-phan-quan/.test(e.key)).map(e=>({key:e.key.split("/").pop(),loading:e.loading})),timeout:f.__HV_AUTHORED_LAST_TIMEOUT??null};})()');
   cast.peak=Math.max(cast.peak,q.bytes);
   if(q.age>=0){saw=true; if(q.judgement){cast.active||=q.judgement.active;cast.legacy||=q.judgement.legacy;cast.rear=Math.max(cast.rear,q.judgement.rear);cast.front=Math.max(cast.front,q.judgement.front);cast.balance=Math.max(cast.balance,q.judgement.balance);}
     if(cast.samples.length<20&&(cast.samples.length===0||q.age-cast.samples.at(-1).age>180))cast.samples.push(q);}
   if(q.timeout)cast.timeout=q.timeout;
   if(q.done){cast.result=q.result;break;}
   await sleep(55);
  }
  cast.saw=saw; cast.preflight=cast.samples.find(x=>x.preflight)?.preflight||null; cast.pinnedPeak=Math.max(0,...cast.samples.map(x=>x.pinned));
  console.log('CAN_HON_CAMPAIGN_CAST '+JSON.stringify({ios:row.ios,npc:npc.sourceId,stage:row.stage,budget:row.cacheStart.max,cast}));
  await page.screenshot(out+'/campaign-'+(row.mode==='arena'?'arena':row.ios?'ios':'chrome')+'-'+round+'.png').catch(()=>{});
  if(cast.result!==true)break;
 }
 row.errors=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.text||'exception').slice(0,10);
 row.missing=page.events.filter(e=>e.method==='Network.responseReceived'&&e.params.response.status>=400&&e.params.response.url.includes('/assets/')).map(e=>e.params.response.url);
 row.ok=row.casts.length===2&&row.casts.every(c=>c.saw&&c.result===true&&c.active&&!c.legacy&&c.rear>5&&c.front>5&&c.balance>3&&c.preflight?.ready===true&&c.pinnedPeak>0)&&row.errors.length===0&&row.missing.length===0;
}
try{
 for(const ios of [false,true]){
  let page,row={ios};report.cases.push(row);
  try{
   page=await open(ios);
   const found=await page.evaluate(candidates);row.candidates=found;
   assert.ok(found.length,'No campaign encounter maps to Phan Quan');
   const requested=process.env.TEST_STAGE?.split('-').map(Number);
   const selected=requested?.length===2?found.find(x=>x.c===requested[0]-1&&x.s===requested[1]-1):found.find(x=>x.foes.length>=4)||found[0];
   assert.ok(selected,'Requested stage has no Phan Quan');row.stage=selected;
   console.log('CAN_HON_STAGE '+JSON.stringify({ios,stage:selected,all:found.map(x=>[x.c+1,x.s+1])}));
   await page.evaluate(stage(selected.c,selected.s));await page.evaluate('startChapter('+selected.c+')');
   await probe(page,row);
  }catch(error){row.error=String(error.stack||error).slice(0,3000);console.log('CAN_HON_DIAGNOSTIC_ERROR '+row.error);}
  finally{await page?.close().catch(()=>{});}
 }
 // In another real host route, a named roster Khaos used to be classified
 // as a story boss by name alone. The same canonical hero must win there.
 const row={ios:true,mode:'arena',stage:{mode:'arena'}};report.cases.push(row);
 let page;
 try{
  page=await open(true);
  await page.evaluate(`P.arena={...(P.arena||{}),rank:620,rivals:[{rank:483,name:'QA NPC',team:['khaos','can_hon_phan_quan','nguyet_diep','lang_nguyet','xich_nhat_dao_dong','khiet_dan']}]};startArena(0)`);
  await page.wait('!!'+w+'.__HON_VIET__&&'+w+'.__HON_VIET__.getState().mode==="battle"',90000);
  row.khaos=await page.evaluate(w+'.__HON_VIET__.getUnits().find(u=>u.team==="enemy"&&u.sourceId==="hero_splus_khaos")');
  assert.ok(row.khaos,'same roster source not found in actual Arena');
  row.khaosConfig=await page.evaluate(`(()=>{const f=${frame},w=f.contentWindow;const raw=f.dataset.config||sessionStorage.getItem('hvBattleConfig:'+new URL(f.src).searchParams.get('session'));const cfg=JSON.parse(raw);const unit=cfg.heroes.find(u=>u.team==='enemy'&&/^(?:hero_splus_)?khaos$/.test(u.sourceId));return {unit,inferred:w.honVietInferHuntForm?.({...unit,sourceId:'hero_splus_khaos'})};})()`);
  assert.ok(row.khaosConfig.unit,'host did not forward canonical Khaos');
  assert.ok(!row.khaosConfig.unit.huntForm&&!row.khaosConfig.inferred,'roster Khaos should never use story boss art');
  await probe(page,row);
 }catch(error){row.error=String(error.stack||error).slice(0,3000);console.log('CAN_HON_DIAGNOSTIC_ERROR '+row.error);}
 finally{await page?.close().catch(()=>{});}
}finally{writeFileSync(out+'/report.json',JSON.stringify(report,null,2));await br.close();}
console.log('CAN_HON_CAMPAIGN_REPORT '+JSON.stringify(report));
if(!report.cases.every(x=>x.ok))process.exitCode=1;

