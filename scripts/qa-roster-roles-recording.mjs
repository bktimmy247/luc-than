// Screen recording for the roster split of 21/12/2026 (owner: "phân chia hệ cho đều ... tank thì phải trâu máu hoặc trâu
// giáp ... hồi máu sẽ có hiệu ứng xanh với dấu +, tank thì thường có hiệu ứng lớp giáp như của Đình Lôi hoặc cái khiên
// như Thổ A"). The real battle page (headless Chrome, production build; the opt-in qaPhase01 hook only picks who acts).
// Run once on main (truoc) and once on the branch (sau) with this script. Scenes, each a fresh battle:
//  <tank>-ulti   one tank ultimate (Thiết Thi Ma Quân, Dạ Diệp, Bé An, Ông Phở), then the field idles so the armour dome
//                shows on the shielded units; then an enemy swings, to show the dome while the shield is eaten
//  <healer>-ulti an enemy AOE ultimate hurts the team first, then the healer's ultimate (Nguyệt Diệp, Cổ Nương), so the
//                green "+N" numbers and the green healing glow show on every healed hero
// Usage: node scripts/qa-roster-roles-recording.mjs <label>
// Output: evidence/roster-roles/<label>/<clip>.mp4 and report.json.
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, writeSync, rmSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run';
const out=resolve('evidence/roster-roles',label);
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});
const report={label,revision:(()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{return 'unknown';}})(),
  scope:'Headless Chrome on the production build; battle page driven by its qaPhase01 hook; not a phone',clips:{},probes:{},errors:[],paints:{}};
const W=Number(process.env.HV_REC_W)||1280,Hh=Number(process.env.HV_REC_H)||720;
// Owner 21/12/2026: "hồi máu là thanh máu phải tăng trở lại thật". Heroes now carry game-sized HP (2400) so a hit takes a
// visible bite out of the bar and a heal visibly fills it back; the enemies still have a deep pool so nobody falls.
const unit=(id,sourceId,team,slot,extra={})=>({id,sourceId,name:sourceId,team,slot,hp:extra.hp||2400,atk:extra.atk||220,def:80,speed:extra.speed||120,
  accuracy:10000,evasion:0,crit:0,energy:extra.energy??100,level:30,stars:6,rarity:5});
const FOES=['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','khaos','thach_thai_mau'];
const TANKS=['thiet_thi_ma_quan','da_diep','be_an','ong_hang_pho'];
const SFX_LOG=`(()=>{const S=window.HonVietSfx;if(!S||S.__qaLog)return !!S;window.__sfxLog=[];
  S.play=(cue,o={})=>{window.__sfxLog.push({cue,date:Date.now(),now:performance.now(),gain:o.gain??null,accent:o.accent||null,at:o.cuePerformanceMs??null});return Promise.resolve(false);};
  S.prepare=()=>Promise.resolve(true);S.__qaLog=1;return true;})()`;

const browser=await startBrowser();
async function openBattle(scene,actor,foes=FOES){
  const page=await browser.page(W,Hh,1);
  const session='rr-'+scene+'-'+label;
  const cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,
    objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
    // a full six on our side, so the front row (0-2) and the back row (3-5) overlap and the shield draw order shows
    heroes:[unit('qa-actor',actor,'player',1,{speed:400}),unit('qa-ally-0','luc_anh','player',0),unit('qa-ally-2','hong_thuong','player',2),
      unit('qa-ally-3','linh_dong','player',3),unit('qa-ally-4','bach_dien','player',4),unit('qa-ally-5','ky_van','player',5),
      // the shield scene starts the enemies at 0 energy, so only their basics hit the shield and no enemy AOE ultimate
      // lands in the middle of the count
      ...foes.map((f,i)=>unit('qa-foe-'+i,f,'enemy',i,{speed:10,hp:900000,atk:220,energy:scene==='thiet-thi-khien'||(scene==='khien-hai-ben'&&!TANKS.includes(f))?0:100}))]};
  await page.send('Page.navigate',{url:browser.origin+'/__rr_blank'});await sleep(400);
  await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
  await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
  await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle'){const b=document.getElementById('startBattle');if(b&&b.offsetParent)b.click();else a.start();}})()`);
  await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);
  await page.wait('Object.values(window.__HV_BATTLE_ASSET_QA?.paints?.()||{}).filter(n=>n>0).length>=6',20000).catch(()=>{});
  await page.evaluate(SFX_LOG);
  await sleep(3000);
  return page;
}
const team=page=>page.evaluate(`__HON_VIET__.getUnits().filter(u=>u.team==='player').map(u=>({id:u.id,hp:Math.round(u.hp),maxHp:Math.round(u.maxHp)}))`);
// what the HP bars actually show (displayHp), sampled while the heal lands
async function track(page,ms){const rows=[];const t0=Date.now();while(Date.now()-t0<ms){rows.push(await page.evaluate(`({t:Math.round(performance.now()),bars:__HON_VIET__.getUnits().filter(u=>u.team==='player').map(u=>[u.id,Math.round(u.displayHp??u.hp),Math.round(u.hp)])})`).catch(()=>null));await sleep(150);}return rows.filter(Boolean);}
const shields=page=>page.evaluate(`JSON.stringify({shields:window.__HV_TANK_SHIELDS||[],order:window.__HV_ROSTER_ORDER||[]})`).then(JSON.parse).catch(()=>({}));
const act=(page,id,a)=>page.evaluate(`__HON_VIET__.qaForceAuthoredAction(${JSON.stringify(id)},${JSON.stringify(a)}).then(()=>true,e=>String(e))`,true).catch(e=>String(e));
const paints=page=>page.evaluate(`({heal:window.__HV_HEAL_GLOW_PAINTS||0,armor:window.__HV_TANK_ARMOR_PAINTS||0})`).catch(()=>({}));
async function record(page,clip,run){
  const dir=join(out,clip,'frames');mkdirSync(dir,{recursive:true});
  const frames=[];let on=true;
  const pump=setInterval(()=>{
    const list=page.events;for(let i=0;i<list.length;i++){const e=list[i];if(e.method!=='Page.screencastFrame')continue;list.splice(i--,1);
      if(on){const file=join(dir,String(frames.length).padStart(5,'0')+'.jpg');writeFileSync(file,Buffer.from(e.params.data,'base64'));frames.push({file,t:e.params.metadata.timestamp});}
      page.send('Page.screencastFrameAck',{sessionId:e.params.sessionId}).catch(()=>{});}
    if(list.length>4000)list.splice(0,list.length-500);
  },8);
  await page.evaluate('window.__sfxLog&&(window.__sfxLog.length=0)').catch(()=>{});
  await page.send('Page.startScreencast',{format:'jpeg',quality:80,maxWidth:W,maxHeight:Hh,everyNthFrame:1});
  let info={};
  try{info=await run()||{};}finally{on=false;await page.send('Page.stopScreencast').catch(()=>{});await sleep(200);clearInterval(pump);}
  const sfx=await page.evaluate('JSON.stringify(window.__sfxLog||[])').then(JSON.parse).catch(()=>[]);
  const row={...info,frames:frames.length,t0:frames[0]?.t??null,seconds:frames.length?+(frames.at(-1).t-frames[0].t).toFixed(2):0,sfx};
  if(frames.length>1){
    const lines=[];for(let i=0;i<frames.length;i++){lines.push(`file '${frames[i].file}'`);lines.push('duration '+Math.max(.001,(frames[i+1]?.t??frames[i].t+1/30)-frames[i].t).toFixed(4));}
    lines.push(`file '${frames.at(-1).file}'`);writeFileSync(join(out,clip,'frames.txt'),lines.join('\n'));
    try{execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(out,clip,'frames.txt'),'-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-pix_fmt','yuv420p','-c:v','libx264','-crf','20',join(out,clip+'.mp4')]);}catch(e){row.ffmpeg=String(e.message||e);}
    if(process.env.HV_EMIT_FRAMES==='1')for(let i=0;i<frames.length;i++)appendFileSync(join(out,'hv_rec.txt'),'HV_REC:'+label+':'+clip+':'+i+':'+(frames[i].t-frames[0].t).toFixed(4)+':'+readFileSync(frames[i].file).toString('base64')+'\n');
  }
  report.clips[clip]=row;
  console.log('CLIP',clip,JSON.stringify({...row,sfx:row.sfx.length}));
}
async function scene(name,actor,run,foes){
  let page;
  try{page=await openBattle(name,actor,foes);await record(page,name,()=>run(page));report.paints[name]=await paints(page);}
  catch(error){report.errors.push(name+': '+String(error.stack||error));}
  finally{if(page){report.clips[name]??={};report.clips[name].exceptions=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description||e.params.exceptionDetails?.text).slice(0,5);await page.close().catch(()=>{});}}
}
async function tank(page){
  const before=await team(page);await sleep(400);
  const ok=await act(page,'qa-actor','ultimate');await sleep(3600);
  const shieldsShown=await shields(page);
  // an enemy swings while the shields stand
  const hit=await act(page,'qa-foe-0','basic');await sleep(2600);
  return {ok,hit,before,after:await team(page),shieldsShown};
}
async function healer(page){
  await sleep(300);
  const hurt=await act(page,'qa-foe-1','ultimate');await sleep(2800);
  const before=await team(page);
  const pending=act(page,'qa-actor','ultimate');const bars=await track(page,6000);const ok=await pending;
  return {hurt,ok,before,after:await team(page),bars};
}
// Owner 22/12/2026: "e làm cho khiên bền hơn". Thiết Thi Ma Quân's ultimate taunts every enemy onto him, then the six
// enemies swing one by one (and keep going) so the clip shows how many hits his shield takes before it breaks.
const me=page=>page.evaluate(`(()=>{const u=__HON_VIET__.getUnits().find(x=>x.id==='qa-actor');return {hp:Math.round(u.hp),maxHp:Math.round(u.maxHp),shield:Math.round(u.shield||0)};})()`).catch(()=>null);
async function shieldHold(page){
  await sleep(400);
  const ok=await act(page,'qa-actor','ultimate');await sleep(3600);
  const hits=[{after:'ultimate',...await me(page)}];
  for(let i=0;i<12;i++){
    const foe='qa-foe-'+(i%6);const r=await act(page,foe,'basic');await sleep(1500);
    const row={after:foe+' basic',ok:r,...await me(page)};hits.push(row);
    if(i>=6&&row.shield<=0)break;
  }
  await sleep(1200);
  const broke=hits.findIndex((h,i)=>i>0&&h.shield<=0);
  return {ok,hits,brokeOnHit:broke>0?broke:null};
}
const only=(process.env.HV_RR_SCENES||'').split(',').filter(Boolean);
const want=name=>!only.length||only.includes(name);
if(want('thiet-thi-khien'))await scene('thiet-thi-khien','thiet_thi_ma_quan',shieldHold);
// Owner 22/12/2026: "nếu là khiên thì mặt trước phải quay về phía địch chứ ko phải quay ra màn hình". Tank shields on both
// sides of the field: our Dạ Diệp, then the enemy's Thiết Thi Ma Quân and Ông Phở raise theirs, and the field idles so each
// shield's face can be seen turned towards the other team.
if(want('khien-hai-ben'))await scene('khien-hai-ben','da_diep',async page=>{
  await sleep(400);
  const ours=await act(page,'qa-actor','ultimate');await sleep(3200);
  const theirs=await act(page,'qa-foe-5','ultimate');await sleep(3200);
  const pho=await act(page,'qa-foe-4','ultimate');await sleep(3600);
  return {ours,theirs,pho,shieldsShown:await shields(page)};
},['lang_van','khiet_dan','hoa_tinh_lan','tieu_linh','ong_hang_pho','thiet_thi_ma_quan']);
for(const [name,actor] of [['thiet-thi-ulti','thiet_thi_ma_quan'],['da-diep-ulti','da_diep'],['be-an-ulti','be_an'],['ong-pho-ulti','ong_hang_pho']])
  if(want(name))await scene(name,actor,tank);
for(const [name,actor] of [['nguyet-diep-ulti','nguyet_diep'],['co-nuong-ulti','co_nuong']])
  if(want(name))await scene(name,actor,healer);
// reference for the owner's "học khiên Đình Lôi": Đình Lôi's basic raises his drum shield on himself and the weakest ally
if(want('dinh-loi-tham-khao'))await scene('dinh-loi-tham-khao','dinh_loi',async page=>{const ok=await act(page,'qa-actor','basic');await sleep(3000);return {ok,shieldsShown:await shields(page)};});

writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
writeSync(1,'HV_REPORT '+JSON.stringify({...report,clips:Object.fromEntries(Object.entries(report.clips).map(([k,v])=>[k,{...v,sfx:(v.sfx||[]).length}]))})+'\n');
await browser.close().catch(()=>{});
process.exit(0);
