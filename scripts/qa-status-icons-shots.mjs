// Screenshots of the status-icon lane in the real battle page (production build in ./dist, headless Chrome, not a phone).
// Two scenes per viewport: "dung" = the built-in ?qa=status-icons freeze with the effects below on all 12 fighters,
// "that" = an automatic battle where every effect comes from the heroes' own skills.
// Usage: CHROME_PATH=... node scripts/qa-status-icons-shots.mjs <label>   Output: evidence/status-icons/<label>/*.png
// HV_ICON_VIEWS=name:w:h:dpr,...   HV_ICON_SCENES=dung,that   HV_ICON_AT=seconds,...
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const label=process.argv[2]||'run',out=resolve('evidence/status-icons',label);mkdirSync(out,{recursive:true});
const VIEWS=(process.env.HV_ICON_VIEWS||'web:1366:657:1,iphone-ngang:844:390:3,iphone-doc:390:844:3').split(',').map(s=>{const [n,w,h,d]=s.split(':');return {n,w:+w,h:+h,d:+d};});
const SCENES=(process.env.HV_ICON_SCENES||'dung,that').split(','),AT=(process.env.HV_ICON_AT||'12,18,24,30').split(',').map(Number);
const s=(type,stacks,maxStacks)=>({type,splus:true,polarity:'debuff',sourceId:'qa',expiresRound:null,stacks:stacks||1,maxStacks:maxStacks||1});
const FOES=[[s('armorDown',2,3),s('burn'),s('attackDown')],[s('stun'),s('healDown'),s('speedDown',3,4),s('bleed')],[s('silence'),s('antiHeal'),s('poison',2,3)],
  [s('confusion'),s('shieldBan'),s('cooldownDelay')],[s('sleep'),s('maNhan',2,3),s('soulRend')],[s('timeFreeze'),s('sealPaw',3,3),s('blind'),s('rageSlow'),s('disarm'),s('burn')]];
const OURS=[[s('shieldLayer'),s('attackUp'),s('critUp')],[s('critDamage'),s('lifesteal')],[s('speedUp'),s('evasionUp'),s('counterCap2')],
  [s('mitigation'),s('controlImmune')],[s('stealth'),s('armorUp'),{type:'regen',turns:2,power:30}],[s('joyMask'),{type:'guard',turns:2},s('waterShield')]];
const unit=(sourceId,team,slot)=>({id:team+slot,sourceId,name:sourceId,team,slot,hp:60000,atk:900,def:80,speed:120-slot,accuracy:10000,evasion:0,crit:20,energy:100,level:30,stars:6,rarity:5});
const HEROES={player:['lang_nguyet','khaos','tieu_linh','trieu_cot_ba_bong','luc_anh','khiet_dan'],enemy:['long_ky_lenh_chu','chu_tuoc_hoa_than','bach_nhan_dong_nhan','cot_luan_thiet_nu','kho_lau_cham_nu','lang_tieu']};
const browser=await startBrowser(),report={};
await Promise.all(VIEWS.flatMap(v=>SCENES.map(async scene=>{
  const name=v.n+'-'+scene,page=await browser.page(v.w,v.h,v.d);
  try{
    const session='icons-'+name+'-'+label,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
      heroes:['player','enemy'].flatMap(team=>HEROES[team].map((id,i)=>unit(id,team,i)))};
    await page.send('Page.navigate',{url:browser.origin+'/__icons_blank'});await sleep(300);
    await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
    if(scene==='dung'){
      // the freeze keeps its own code path; only its two fixture tables are swapped in the served page
      await page.send('Fetch.enable',{patterns:[{urlPattern:'*/battle.html*'}]});
      const html=readFileSync('dist/battle.html','utf8').replace(/const enemyFixtures = \[[\s\S]*?\n    \];/,()=>'const enemyFixtures = '+JSON.stringify(FOES)+';').replace(/const allyFixtures = \[[\s\S]*?\n    \];/,()=>'const allyFixtures = '+JSON.stringify(OURS)+';');
      const nav=page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qa=status-icons&session='+session});
      let paused;while(!paused){paused=page.events.find(e=>e.method==='Fetch.requestPaused');await sleep(30);}
      await page.send('Fetch.fulfillRequest',{requestId:paused.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],body:Buffer.from(html).toString('base64')});
      await nav;await page.send('Fetch.disable');
    }else await page.send('Page.navigate',{url:browser.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
    await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
    await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
    await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
    const t0=Date.now();
    for(const at of scene==='dung'?[Number(process.env.HV_ICON_FREEZE)||12]:AT){
      await sleep(Math.max(0,at*1000-(Date.now()-t0)));
      const shot=await page.send('Page.captureScreenshot',{format:'png'});
      writeFileSync(join(out,`${name}-${at}s.png`),Buffer.from(shot.data,'base64'));
    }
    report[name]={icons:await page.evaluate('__HON_VIET__.getStatusIconLoadState()'),round:await page.evaluate('__HON_VIET__.getState().round')};
  }catch(error){report[name]={error:String(error&&error.message||error)};}
})));
await browser.close();
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,1));console.log(JSON.stringify(report));
