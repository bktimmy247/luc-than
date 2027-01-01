// Chụp khung tĩnh của đòn đánh thường trong trận thật, theo đồng hồ giả (không rớt khung), để so trước và sau. Không dựng video.
// node scripts/qa-atk-ba-tuong.mjs <nhãn> hero[:SIDE[:SPEED[:ultimate]]],...   -> evidence/atk3/<nhãn>/<tên>/{fNNNN.jpg,meta.json}
// Cần dist đã dựng và CHROME_PATH. meta.json ghi mốc chạm, thời điểm từng tiếng được gọi, và số đo lực.
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),[,,label='run',list='ky_nuong,huyen_cam,tuyet_vo_ngan']=process.argv,OUT=resolve('evidence/quay',label),EVERY=+process.env.EVERY||2,STEP=1000/60,W=+process.env.W||390,H=+process.env.H||844;
const FC=`(()=>{const rp=performance.now.bind(performance),rst=window.setTimeout.bind(window),rct=window.clearTimeout.bind(window),rraf=window.requestAnimationFrame.bind(window),rd=Date.now;
let fr=false,now=0,id=1e8,ts=new Map(),rafs=new Map();const d0=rd()-rp();performance.now=()=>fr?now:rp();Date.now=()=>d0+performance.now();
window.setTimeout=(f,ms,...a)=>{if(!fr)return rst(f,ms,...a);const i=++id;ts.set(i,{at:now+Math.max(0,+ms||0),f,a});return i;};window.clearTimeout=i=>{ts.delete(i);rct(i);};
window.requestAnimationFrame=f=>{const i=++id;rafs.set(i,f);if(!fr)rraf(()=>{const g=rafs.get(i);if(g&&!fr){rafs.delete(i);g(performance.now());}});return i;};window.cancelAnimationFrame=i=>rafs.delete(i);
const an=[],ea=Element.prototype.animate;Element.prototype.animate=function(...a){const x=ea.apply(this,a);if(fr){x.pause();an.push([x,now]);}return x;};
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
window.__FC={freeze(){now=rp();fr=true;},async step(ms){now+=ms;for(let k=0;k<12;k++){const due=[...ts].filter(([i,t])=>t.at<=now).sort((a,b)=>a[1].at-b[1].at);for(const [i,t] of due)if(ts.delete(i))try{t.f(...t.a);}catch(e){console.error(e);}await tick();if(!due.length&&k>2)break;}
 const q=[...rafs];rafs.clear();for(const [i,f] of q)try{f(now);}catch(e){console.error(e);}await tick();await tick();for(const [x,t] of an)try{x.currentTime=now-t;}catch(e){}return now;}};})();`;
const unit=(id,s,team,slot,speed)=>({id,sourceId:s,name:s,team,slot,hp:90000,maxHp:90000,atk:2200,def:80,speed,accuracy:10000,evasion:0,crit:0,energy:20,level:30,stars:6,rarity:5});
const FOES=(process.env.FOES||'long_ky_lenh_chu,hau_tho_dia_mau,thiet_thi_ma_quan,lang_nguyet,khaos,kho_lau_cham_nu').split(','),PALS=(process.env.PALS||'tho_a,bach_ho_sat_than,tieu_linh,khiet_dan,da_diep').split(',');
const br=await startBrowser();
async function one(spec){
 const [hero,side='player',spd='1',act='basic']=spec.split(':'),name=[hero,side,'x'+spd,act].join('-'),page=await br.page(W,H,+process.env.D||2),dir=join(OUT,name);
 try{
  rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
  const s='atk3-'+name,foe=side==='player'?'enemy':'player',cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:s,battleId:s,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
   heroes:[{...unit('me',hero,side,1,400),...(process.env.HURT?{atk:12000}:{})},...PALS.map((p,i)=>unit('pal'+i,p,side,[0,2,3,4,5][i],90-i)),...FOES.map((p,i)=>({...unit('foe'+i,p,foe,FOES.length===1?1:i,10-i*.1),...(process.env.HURT?{atk:+process.env.HURT,energy:100}:{})}))]};
  if(act==='ultimate')cfg.heroes[0].energy=100;
  if(process.env.TEAM){const f=process.env.TEAM.split(',');for(let i=0;i<6;i++){cfg.heroes[i].hp=30000;}}
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});await page.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(300);
  await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+s)},${JSON.stringify(JSON.stringify(cfg))})`);
  await page.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+s});
  await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length>=5',25000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',60000).catch(()=>{});await sleep(2500);
  const idle=()=>page.wait(`(()=>{const s=__HON_VIET__.getState(),u=__HON_VIET__.getUnits();return !!s.currentId&&!s.locked&&u.find(q=>q.id===s.currentId)?.team===${JSON.stringify(side)}&&u.every(q=>Math.abs(q.x-(q.homeAnchor?.x??q.x))<2)})()`,25000);
  if(process.env.HURT){await Promise.race([page.evaluate(`__HON_VIET__.qaForceAuthoredAction('foe'+${process.env.HF||4},'ultimate').then(()=>true,e=>String(e))`,true).catch(()=>{}),sleep(25000)]);await idle().catch(()=>console.log(name,'chưa về nghỉ 0'));console.log(await page.evaluate('JSON.stringify(__HON_VIET__.getUnits().map(u=>[u.id,u.hp]))'));}
  if(process.env.TEAM){await page.evaluate(`(()=>{const f=[${process.env.TEAM}];['me','pal0','pal1','pal2','pal3','pal4'].forEach((id,i)=>{const u=__gu(id);u.hp=Math.round(u.maxHp*f[i]);u.displayHp=u.hp;});})()`);console.log(await page.evaluate('JSON.stringify(__HON_VIET__.getUnits().map(u=>[u.id,u.hp,u.maxHp]))'));}
  if(act==='basic'){await Promise.race([page.evaluate(`__HON_VIET__.qaForceAuthoredAction('me','basic').then(()=>true,e=>String(e));__HON_VIET__.getState().queue.length=0`,true).catch(()=>{}),sleep(20000)]);await idle().catch(()=>console.log(name,'chưa về nghỉ'));await sleep(2200);}
  for(let q=0;q<4&&String(await page.evaluate('__HON_VIET__.getState().speed'))!==spd;q++)await page.evaluate(`document.getElementById('speedButton')?.click()`);
  await page.evaluate(`(()=>{window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const p=S.play.bind(S);const w=(c,o)=>{__cues.push([performance.now(),c]);return p(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==='play'?w:typeof t[k]==='function'?t[k].bind(t):t[k]});}window.__HV_BASIC_FEEL_LOG=[];__FC.freeze();})()`);
  for(let i=0;i<4;i++)await page.evaluate(`__FC.step(${STEP})`,true);
  await page.evaluate(`(()=>{for(const e of document.querySelectorAll('[data-damage]'))e.hidden=true;})()`);
  const t0=await page.evaluate(`(()=>{const t=performance.now();window.__done=0;const st=__HON_VIET__.getState();if(!st.sound)__cues.push([t,'SOUND OFF']);__HON_VIET__.qaForceAuthoredAction('me',${JSON.stringify(act)}).then(()=>window.__done=performance.now(),e=>{window.__done=-1;__cues.push([performance.now(),'ERR '+e])});if(${JSON.stringify(act)}==='basic'&&!${!!process.env.AUTO})__HON_VIET__.getState().queue.length=0;if(${!!process.env.AUTO}&&!__HON_VIET__.getState().auto)(__HON_VIET__.toggleAuto?.(),__HON_VIET__.getState().auto||document.getElementById('autoButton')?.click());return t;})()`);
  const hps=[];let end=0,n=0;const meta=[];
  for(;n<(+process.env.LEN||(act==='basic'?230:420));n++){
   const q=JSON.parse(await page.evaluate(`(async()=>{await __FC.step(${STEP});return JSON.stringify([window.__done,__HON_VIET__.getUnits().filter(u=>u.id.startsWith('foe')).map(u=>u.hp),performance.now(),(__HV_AUTHORED_QA().actions[0]||{}).age||0,window.__HV_AUTHORED_UNPAINTED||0,window.__HV_AUTHORED_SPARED||0,(u=>[Math.round(u.x),Math.round(u.y)])(__HON_VIET__.getUnits().find(u=>u.id==='me'))])})()`,true));
   const k=q[1].join();if(hps.at(-1)?.[1]!==k)hps.push([Math.round(q[2]-t0),k]);meta.push([Math.round(q[2]-t0),q[3],...q[6],q[4],q[5]]);
   if(n%(act==="basic"?EVERY:EVERY)===0){const img=await page.send('Page.captureScreenshot',{format:'jpeg',quality:90,clip:{x:0,y:0,width:W,height:H,scale:1}});writeFileSync(join(dir,'f'+String(n).padStart(4,'0')+'.jpg'),Buffer.from(img.data,'base64'));}
   if(q[0]){end=end||n;if(n>end+(+process.env.LEN||(act==='basic'?110:40)))break;}
  }
  const x=JSON.parse(await page.evaluate('JSON.stringify([window.__cues,window.__HV_BASIC_FEEL_LOG])'));
  const ex=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300)).slice(0,3);
  writeFileSync(join(dir,'meta.json'),JSON.stringify({name,step:STEP,frames:n,hps,cues:x[0].map(([t,c])=>[Math.round(t-t0),c]),feel:x[1],meta,ex}));
  console.log(name,'khung',n,'máu',JSON.stringify(hps),'tiếng',JSON.stringify(x[0].map(([t,c])=>[Math.round(t-t0),c])),JSON.stringify(x[1]),ex);
 }catch(e){console.log(name,'LỖI',await page.evaluate('location.href+" "+typeof window.__HON_VIET__+" "+(window.__HON_VIET__?.getUnits?.().length)+document.body?.innerText.slice(0,200)').catch(String),page.events.filter(e=>/exceptionThrown/.test(e.method)).map(e=>JSON.stringify(e.params).slice(0,500)).slice(0,3),String(e.message||e).slice(0,400));}
 await page.close().catch(()=>{});
}
const Q=list.split(',');await Promise.all([0,1,2].map(async()=>{while(Q.length)await one(Q.shift());}));
await br.close();process.exit(0);
