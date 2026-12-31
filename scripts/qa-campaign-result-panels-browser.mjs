// Actual local guest Chinh Chiến outcomes: no production account or mocked result.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {startBrowser,waitBootReady,enterCampaignScene} from './qa-battle-readiness-browser.mjs';
const out=resolve('evidence/campaign-result-panels');mkdirSync(out,{recursive:true});
writeFileSync(resolve('dist/qa-result-panels-reset.html'),'<!doctype html><script>localStorage.clear();sessionStorage.clear();document.documentElement.dataset.reset="1";</script>');
const browser=await startBrowser(),runs=[];
const bw="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
const snap='(()=>({gold:P.gold,gems:P.gems,stamina:P.stamina,xp:P.hvPlayerProgress?.xp||0,mastery:P.mastery?.be_an?.xp||0,stages:{...P.campaignStages},revision:P.revision,screen:ST.screen}))()';
const expect=(ok,msg)=>{if(!ok)throw Error(msg)};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function boot(page,reset=true){
 if(reset){await page.send('Page.navigate',{url:browser.origin+'/qa-result-panels-reset.html'});await page.wait('document.documentElement.dataset.reset==="1"');await page.send('Page.navigate',{url:browser.origin+'/'});}
 await page.wait('!!document.getElementById("hvLoginContinue")',60000);
 if(!await page.evaluate('document.getElementById("hvLoginRoot").hidden')){await page.click('#hvLoginContinue');await page.wait('document.getElementById("hvLoginRoot").hidden',45000);}
 await waitBootReady(page,120000);
}
async function shot(page,name){
 await page.screenshot(join(out,name+'.png'));
 const {data}=await page.send('Page.captureScreenshot',{format:'jpeg',quality:84});
 console.log('HV_RESULT_PANEL_SHOT:'+name+'.jpg:'+data);
}
const query=s=>JSON.stringify(s);
async function tapResult(page,selector){
 const expr=`(()=>{const w=${bw},d=w?.document,e=d?.querySelector(${query(selector)});if(!e)return null;let visible=!e.disabled;for(let n=e;n&&visible;n=n.parentElement){const c=w.getComputedStyle(n);visible=c.display!=='none'&&c.visibility==='visible'&&Number(c.opacity)>.95;}const r=e.getBoundingClientRect(),f=w===window?null:document.getElementById('hvBattleFrame'),fr=f?.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return{x:x+(fr?.x||0),y:y+(fr?.y||0),w:r.width,h:r.height,visible,hit:e.contains(d.elementFromPoint(x,y)),within:r.left>=0&&r.top>=0&&r.right<=w.innerWidth+1&&r.bottom<=w.innerHeight+1};})()`;
 await page.wait(`(()=>{const p=${expr};return p?.visible&&p.hit&&p.within&&p.w>=44&&p.h>=44})()`,30000);
 const p=await page.evaluate(expr);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
 await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
 return p;
}
async function inspect(page,win){
 const q=query(win?'.irv-rewards':'.irv-tips');
 return page.evaluate(`(()=>{const w=${bw},d=w.document,r=d.querySelector('#integratedResultV6'),p=r.querySelector(${q}),g=p.querySelector('.irv-grid'),ar=r.querySelector('.irv-actions'),sr=r.querySelector('.irv-result p'),box=e=>{const x=e.getBoundingClientRect();return {l:x.left,t:x.top,r:x.right,b:x.bottom,w:x.width,h:x.height}},pb=box(p),innerTop=pb.t+p.clientTop,innerBottom=innerTop+p.clientHeight,items=[...g.children].map(e=>{const x=box(e),im=e.querySelector('img'),ir=box(im),ranges=[];for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim()){const range=d.createRange();range.selectNodeContents(n);ranges.push(...[...range.getClientRects()].map(y=>({l:y.left,t:y.top,r:y.right,b:y.bottom})));}return {id:e.dataset.rewardId||e.dataset.nav,text:e.textContent.trim(),value:Number(e.querySelector('strong')?.textContent.replace(/[^0-9]/g,'')||0),icon:im.getAttribute('src'),loaded:im.complete&&im.naturalWidth>0,rect:x,iconRect:ir,fit:x.t>=innerTop-1&&x.b<=innerBottom+1&&x.l>=pb.l-1&&x.r<=pb.r+1,textFits:ranges.every(y=>y.l>=x.l-1&&y.r<=x.r+1&&y.t>=x.t-1&&y.b<=x.b+1),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}}),note=p.querySelector('.irv-reward-note'),style=w.getComputedStyle(p),rootStyle=w.getComputedStyle(r);return {title:d.querySelector('.rv7-title img')?.getAttribute('src'),panel:pb,scroll:{h:p.clientHeight,sh:p.scrollHeight,w:p.clientWidth,sw:p.scrollWidth},actions:box(ar),stats:box(sr),actionGap:box(ar).t-pb.b,statGap:pb.t-box(sr).b,items,rows:[...new Set(items.map(x=>Math.round(x.rect.t)))].length,cols:[...new Set(items.map(x=>Math.round(x.rect.l)))].length,heading:p.querySelector('h2')?.textContent||w.getComputedStyle(p,'::before').content,note:note?.textContent||'',noteFit:!note||box(note).b<=innerBottom+1,wood:style.backgroundImage,frame:style.borderImageSource,opacity:Number(style.opacity),rootOpacity:Number(rootStyle.opacity),within:pb.l>=0&&pb.r<=w.innerWidth+1&&pb.t>=0&&pb.b<=w.innerHeight+1};})()`);
}
async function settled(page){
 await page.wait(`(()=>{const w=${bw},r=w?.document.querySelector('#integratedResultV6.show'),p=r?.querySelector('.irv-rewards,.irv-tips'),a=r?.querySelector('.irv-actions');if(!p||!a)return false;return [r,p,a,...p.querySelectorAll('.irv-loot,.irv-tip')].every(e=>Number(w.getComputedStyle(e).opacity)>.98)&&[...p.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0)})()`,30000);
 await pause(600);
}
const expectedTips={
 campaign:['Thưởng treo máy','assets/result-v7/icons/tip-treo-may-d387c489.webp'],
 heroes:['Tăng cấp tướng','assets/result-v7/icons/tip-tang-cap-c94eade3.webp'],
 summon:['Chiêu mộ danh tướng','assets/result-v7/icons/tip-chieu-mo-ac405e7e.webp'],
 forge:['Mang trang bị','assets/result-v7/icons/tip-trang-bi-3a695359.webp']
};
function sum(items,id){return items.filter(x=>x.id===id).reduce((n,x)=>n+x.value,0)}
async function runCase(name,w,h,win,action,direct=false,reduced=false){
 const row={name,w,h,win,action,direct,reduced};runs.push(row);
 const page=await browser.page(w,h,1);
 try{
  if(direct)await page.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
  if(reduced)await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await boot(page);
  const chapter=win?0:1;
  row.fixture=await page.evaluate(`(()=>{P.stamina=120;P.staminaTickAt=Date.now();P.flags={...(P.flags||{}),beAnOpening:false};if(${chapter}===1){P.clearedChapters=[0];P.unlockedChapters=[0,1];P.campaignStages={0:chapterBattleSequence(0).length-1,1:0};hvEnsurePlayerProgress();P.hvPlayerProgress.xp=hvLevelXp(60);}const own=P.squad.filter(x=>P.heroes[x.id]?.owned);if(!own.length)throw Error('guest squad missing');for(const item of own)Object.assign(DATA.heroes[item.id].stats,${win?'{hp:50000,atk:50000,def:5000,spd:400}':'{hp:50,atk:1,def:1,spd:20}'});const id=chapterBattleSequence(${chapter})[0],enc=DATA.encounters[id];if(!Array.isArray(enc))throw Error('expected authored campaign encounter '+id);DATA.encounters[id]=enc.map(e=>({...e,stats:{...e.stats,...${win?'{hp:50,atk:1,def:1,spd:20}':'{hp:50000,atk:50000,def:5000,spd:400}'}}}));if(!persist())throw Error('fixture persist failed');return{id,chapter:${chapter},team:own.map(x=>x.id),foes:enc.length};})()`);
  row.before=await page.evaluate(snap);
  await enterCampaignScene(page);
  await page.click('#hvCampaignScene [data-hv-afk-challenge]');
  await page.wait(`!!${bw}?.__HON_VIET__&&['battle','result'].includes(${bw}.__HON_VIET__.getState().mode)`,120000);
  await page.evaluate(`(()=>{const w=${bw},s=w.__HON_VIET__.getState();if(s.mode==='battle'){if(!s.auto)w.document.getElementById('autoButton')?.click();for(let i=0;i<2;i++)w.document.getElementById('speedButton')?.click();}})()`);
  await page.wait(`${bw}?.__HON_VIET__?.getState().mode==='result'&&!!${bw}.document.querySelector('#integratedResultV6.show')`,120000);
  row.actual=await page.evaluate(`(()=>{const w=${bw},s=w.__HON_VIET__.getState();return{winner:s.result,round:s.round,actions:s.actionCount,battleId:s.battleId,transport:w===window?'direct':'iframe',rewards:s.resultSnapshot?.rewards||[],progress:s.resultSnapshot?.progression||null}})()`);
  expect(row.actual.winner===(win?'player':'enemy')&&row.actual.actions>0,'actual native outcome invalid '+JSON.stringify(row.actual));
  await settled(page);row.panel=await inspect(page,win);await shot(page,name);
  const p=row.panel;
  expect(p.wood.includes('wood.webp')&&p.frame.includes('panel-wood.webp')&&p.opacity>.98&&p.rootOpacity>.98&&p.statGap>=5&&p.actionGap>=5&&p.scroll.sw<=p.scroll.w+1&&p.items.every(x=>x.loaded&&x.textFits&&x.scrollWidth<=x.clientWidth+1),'result frame/labels/overlap failure '+JSON.stringify(p));
  if(win){
   expect(p.items.length>=2&&p.items.every(x=>x.value>0)&&p.note.includes('Ải 1')&&p.heading.includes('Chiến lợi phẩm'),'missing real reward or note');
   // A normal first campaign receipt fits on common 390/320 tall and desktop;
   // unusually short displays may scroll the entire reward list, never clip its text.
   if(h>=740)expect(p.items.every(x=>x.fit)&&p.noteFit&&p.scroll.sh<=p.scroll.h+1,'usual campaign reward has avoidable internal scroll '+JSON.stringify(p));
  }else{
   expect(p.items.length===4&&p.rows===2&&p.cols===2&&p.items.every(x=>x.fit&&x.rect.h>=44&&x.icon===expectedTips[x.id]?.[1]&&x.text===expectedTips[x.id]?.[0])&&p.scroll.sh<=p.scroll.h+1,'defeat 2x2 not fully visible '+JSON.stringify(p));
  }
  const selector=action==='confirm'?'#integratedResultV6 [data-result-action="confirm"]':'#integratedResultV6 [data-nav="'+action+'"]';
  row.hit=await tapResult(page,selector);
  await page.wait('!location.pathname.endsWith("/battle.html")&&typeof P!=="undefined"&&document.getElementById("hvLoginRoot")?.hidden===true',60000);
  await waitBootReady(page,120000);
  await page.wait(`!window.HonVietMetaBridge?.isActive?.()&&ST.screen===${JSON.stringify(action==='confirm'?'campaign':action)}`,60000);
  row.after=await page.evaluate(snap);
  expect(row.after.stamina===row.before.stamina-6,'campaign charge not exactly once '+JSON.stringify(row.after));
  if(win){
   expect(row.after.gold-row.before.gold===sum(p.items,'gold')&&row.after.gems-row.before.gems===sum(p.items,'gems')&&row.after.xp-row.before.xp===sum(p.items,'playerXp')&&row.after.mastery-row.before.mastery===sum(p.items,'mastery')&&row.after.stages[0]===1,'campaign receipt preview/settlement mismatch '+JSON.stringify({before:row.before,after:row.after,items:p.items}));
  }else expect(row.after.gold===row.before.gold&&row.after.gems===row.before.gems&&row.after.xp===row.before.xp&&JSON.stringify(row.after.stages)===JSON.stringify(row.before.stages),'defeat changed reward or chapter');
  await page.send('Page.reload',{ignoreCache:true});await boot(page,false);
  row.reloaded=await page.evaluate(snap);
  expect(row.reloaded.gold===row.after.gold&&row.reloaded.gems===row.after.gems&&row.reloaded.xp===row.after.xp&&row.reloaded.mastery===row.after.mastery&&JSON.stringify(row.reloaded.stages)===JSON.stringify(row.after.stages),'reload reawarded or lost persisted result');
 }catch(e){row.error=String(e.stack||e);try{await shot(page,name+'-ERROR')}catch{}}
 finally{await page.close().catch(()=>{})}
}
try{
 for(const [w,h,direct,reduced,route] of [[390,844,false,false,'campaign'],[320,740,false,false,'heroes'],[320,568,true,true,'summon'],[1280,800,false,false,'forge']]){
  const name=w+'x'+h;
  await runCase(name+'-victory',w,h,true,'confirm',direct,reduced);
  await runCase(name+'-defeat',w,h,false,route,direct,reduced);
 }
 await runCase('390x844-defeat-confirm',390,844,false,'confirm');
}finally{
 writeFileSync(join(out,'report.json'),JSON.stringify({revision:process.env.GITHUB_SHA||'local',runs,physicalIphone:'NOT_RUN'},null,2));
 await browser.close();
}
console.log('HV_RESULT_PANEL_REPORT:'+JSON.stringify(runs));if(runs.some(r=>r.error)||runs.length!==9)process.exitCode=1;
