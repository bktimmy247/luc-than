// Quay cảnh hồi máu của Thủy Luân trong trận thật (bản dựng thật, đồng hồ giả nên không rớt khung), khung dọc như điện thoại, có tiếng.
// node scripts/qa-hoi-mau-recording.mjs   -> evidence/hoi-mau/hoi-mau.mp4 + meta.json; HV_EMIT=1 in tệp mp4 ra nhật ký (dòng HV_MP4).
// Cần dist đã dựng, CHROME_PATH và ffmpeg. Máu đầu cảnh đặt bằng một cửa QA chỉ chèn vào dist của lượt quay này, không có trong game.
import { startBrowser } from './qa-battle-readiness-browser.mjs';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),OUT=resolve('evidence/hoi-mau'),EVERY=2,STEP=1000/60,W=390,H=844;
const HP={basic:{me:1,pal0:.22,pal1:.8,pal2:.7,pal3:.75,pal4:.85},ultimate:{me:.62,pal0:.3,pal1:.75,pal2:.45,pal3:.7,pal4:.4}};
{const f=resolve('dist/battle.html'),h=readFileSync(f,'utf8');writeFileSync(f,h.replace('qaForceAuthoredAction: async(id,action=','qaSetHp:(m)=>{const e=splusCombat();for(const [id,p] of Object.entries(m))for(const u of new Set([getUnit(id),e?.unit?.(id)]))if(u){u.hp=Math.round(u.maxHp*p);if("displayHp" in u)u.displayHp=u.hp;}return units.map(u=>[u.id,u.hp]);},\n    qaForceAuthoredAction: async(id,action='));}
const FC=`(()=>{const rp=performance.now.bind(performance),rst=window.setTimeout.bind(window),rct=window.clearTimeout.bind(window),rraf=window.requestAnimationFrame.bind(window),rd=Date.now;
let fr=false,now=0,id=1e8,ts=new Map(),rafs=new Map();const d0=rd()-rp();performance.now=()=>fr?now:rp();Date.now=()=>d0+performance.now();
window.setTimeout=(f,ms,...a)=>{if(!fr)return rst(f,ms,...a);const i=++id;ts.set(i,{at:now+Math.max(0,+ms||0),f,a});return i;};window.clearTimeout=i=>{ts.delete(i);rct(i);};
window.requestAnimationFrame=f=>{const i=++id;rafs.set(i,f);if(!fr)rraf(()=>{const g=rafs.get(i);if(g&&!fr){rafs.delete(i);g(performance.now());}});return i;};window.cancelAnimationFrame=i=>rafs.delete(i);
const an=[],ea=Element.prototype.animate;Element.prototype.animate=function(...a){const x=ea.apply(this,a);if(fr){x.pause();an.push([x,now]);}return x;};
const tick=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0);});
window.__FC={freeze(){now=rp();fr=true;},async step(ms){now+=ms;for(let k=0;k<12;k++){const due=[...ts].filter(([i,t])=>t.at<=now).sort((a,b)=>a[1].at-b[1].at);for(const [i,t] of due)if(ts.delete(i))try{t.f(...t.a);}catch(e){console.error(e);}await tick();if(!due.length&&k>2)break;}
 const q=[...rafs];rafs.clear();for(const [i,f] of q)try{f(now);}catch(e){console.error(e);}await tick();await tick();for(const [x,t] of an)try{x.currentTime=now-t;}catch(e){}return now;}};})();`;
const unit=(id,s,team,slot,speed)=>({id,sourceId:s,name:s,team,slot,hp:90000,atk:2200,def:80,speed,accuracy:10000,evasion:0,crit:0,energy:20,level:30,stars:6,rarity:5});
const FOES=['long_ky_lenh_chu','hau_tho_dia_mau','thiet_thi_ma_quan','lang_nguyet','khaos','kho_lau_cham_nu'],PALS=['tho_a','bach_ho_sat_than','tieu_linh','khiet_dan','da_diep'];
const br=await startBrowser();
async function one(spec){
 const [hero,side='player',spd='1',act='basic']=spec.split(':'),name=[hero,side,'x'+spd,act].join('-'),page=await br.page(W,H,2),dir=join(OUT,name);
 try{
  rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true});
  const s='hoimau-'+name,foe=side==='player'?'enemy':'player',cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:s,battleId:s,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},
   heroes:[unit('me',hero,side,1,400),...PALS.map((p,i)=>unit('pal'+i,p,side,[0,2,3,4,5][i],90-i)),...FOES.map((p,i)=>unit('foe'+i,p,foe,i,10-i*.1))]};
  if(act==='ultimate')cfg.heroes[0].energy=100;
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:FC});await page.send('Page.navigate',{url:br.origin+'/__blank'});await sleep(300);
  await page.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+s)},${JSON.stringify(JSON.stringify(cfg))})`);
  await page.send('Page.navigate',{url:br.origin+'/battle.html?embedded=1&qaPhase01=1&session='+s});
  await page.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length>=5',60000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);await page.wait('__HON_VIET__.getState().mode==="battle"',30000);
  await page.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().auto)a.toggleAuto?.();})()`);await page.wait('!document.documentElement.classList.contains("hv-entry-boot")',60000).catch(()=>{});await sleep(2500);
  const idle=()=>page.wait(`(()=>{const s=__HON_VIET__.getState(),u=__HON_VIET__.getUnits();return !!s.currentId&&!s.locked&&u.find(q=>q.id===s.currentId)?.team===${JSON.stringify(side)}&&u.every(q=>Math.abs(q.x-(q.homeAnchor?.x??q.x))<2)})()`,25000);
  if(act==='basic'){await Promise.race([page.evaluate(`__HON_VIET__.qaForceAuthoredAction('me','basic').then(()=>true,e=>String(e))`,true).catch(()=>{}),sleep(20000)]);await idle().catch(()=>console.log(name,'chưa về nghỉ'));await sleep(2200);}
  for(let q=0;q<4&&String(await page.evaluate('__HON_VIET__.getState().speed'))!==spd;q++)await page.evaluate(`document.getElementById('speedButton')?.click()`);
  await page.evaluate(`(()=>{window.__cues=[];const S=window.HonVietSfx;if(S&&S.play){const p=S.play.bind(S);const w=(c,o)=>{__cues.push([performance.now(),c]);return p(c,o)};try{S.play=w}catch(e){}if(S.play!==w)window.HonVietSfx=new Proxy(S,{get:(t,k)=>k==='play'?w:typeof t[k]==='function'?t[k].bind(t):t[k]});}window.__HV_BASIC_FEEL_LOG=[];__FC.freeze();})()`);
  console.log(name,'máu',JSON.stringify(await page.evaluate(`__HON_VIET__.qaSetHp(${JSON.stringify(HP[act])})`)));
  for(let i=0;i<24;i++)await page.evaluate(`__FC.step(${STEP})`,true);
  const t0=await page.evaluate(`(()=>{const t=performance.now();window.__done=0;const st=__HON_VIET__.getState();if(!st.sound)__cues.push([t,'SOUND OFF']);__HON_VIET__.qaForceAuthoredAction('me',${JSON.stringify(act)}).then(()=>window.__done=performance.now(),e=>{window.__done=-1;__cues.push([performance.now(),'ERR '+e])});return t;})()`);
  const hps=[];let end=0,n=0;const meta=[];
  for(;n<(act==='basic'?230:420);n++){
   const q=JSON.parse(await page.evaluate(`(async()=>{await __FC.step(${STEP});return JSON.stringify([window.__done,__HON_VIET__.getUnits().filter(u=>!u.id.startsWith('foe')).map(u=>u.hp),performance.now(),(__HV_AUTHORED_QA().actions[0]||{}).age||0,(u=>[Math.round(u.x),Math.round(u.y)])(__HON_VIET__.getUnits().find(u=>u.id==='me'))])})()`,true));
   const k=q[1].join();if(hps.at(-1)?.[1]!==k)hps.push([Math.round(q[2]-t0),k]);meta.push([Math.round(q[2]-t0),q[3],...q[4]]);
   if(n%EVERY===0){const img=await page.send('Page.captureScreenshot',{format:'jpeg',quality:92,clip:{x:0,y:0,width:W,height:H,scale:1}});writeFileSync(join(dir,'f'+String(n).padStart(4,'0')+'.jpg'),Buffer.from(img.data,'base64'));}
   if(q[0]){end=end||n;if(n>end+45)break;}
  }
  const x=JSON.parse(await page.evaluate('JSON.stringify([window.__cues,window.__HV_HEAL_ART_PAINTS])'));
  const ex=page.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,300)).slice(0,3);
  writeFileSync(join(dir,'meta.json'),JSON.stringify({name,step:STEP,frames:n,hps,cues:x[0].map(([t,c])=>[Math.round(t-t0),c]),feel:x[1],meta,ex}));
  console.log(name,'khung',n,'máu',JSON.stringify(hps),'tiếng',JSON.stringify(x[0].map(([t,c])=>[Math.round(t-t0),c])),JSON.stringify(x[1]),ex);
 }catch(e){console.log(name,'LỖI',String(e.message||e).slice(0,400));}
 await page.close().catch(()=>{});
}
await one('thuy_luan');await one('thuy_luan:player:1:ultimate');await br.close();
// ghép hai cảnh, đặt tiếng đúng thời điểm game gọi
const head=readFileSync('src/ui/folded/mobile-render-sfx-head.html','utf8'),at=head.indexOf('const authoredFiles = ')+22,files=(()=>{let d=0,k=at;for(;k<head.length;k++){if(head[k]==='{')d++;else if(head[k]==='}'&&--d===0)break;}return JSON.parse(head.slice(at,k+1));})();
const inputs=[],filters=[],list=[];let off=0,n=0;
for(const name of ['thuy_luan-player-x1-basic','thuy_luan-player-x1-ultimate']){
 const m=JSON.parse(readFileSync(join(OUT,name,'meta.json'))),shots=Math.floor((m.frames)/EVERY);
 for(let i=0;i<shots;i++)list.push(`file '${join(OUT,name,'f'+String(i*EVERY).padStart(4,'0')+'.jpg')}'\nduration ${1/30}`);
 for(const [t,c] of m.cues){const p=files[c];if(!p||t<0){console.log('không có tiếng',c);continue;}inputs.push('-i','assets/audio/sfx/'+p);const ms=Math.max(0,Math.round(off+t));filters.push(`[${n+1}:a]aresample=44100,volume=${c.startsWith('thuy-luan')?.9:.4},adelay=${ms}|${ms}[a${n}]`);n++;}
 off+=shots*1000/30;
}
writeFileSync(join(OUT,'list.txt'),list.join('\n'));
const mix=n?['-filter_complex',filters.join(';')+';'+Array.from({length:n},(_,i)=>`[a${i}]`).join('')+`amix=inputs=${n}:normalize=0,alimiter=limit=0.9,apad[a]`,'-map','0:v','-map','[a]','-c:a','aac','-b:a','160k']:[];
execFileSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',join(OUT,'list.txt'),...inputs,...mix,'-r','30','-c:v','libx264','-preset','slow','-crf','19','-pix_fmt','yuv420p','-t',String(off/1000),'-movflags','+faststart',join(OUT,'hoi-mau.mp4')],{stdio:'inherit'});
if(process.env.HV_EMIT==='1'){const b=readFileSync(join(OUT,'hoi-mau.mp4')).toString('base64'),L=[];for(let i=0;i*30000<b.length;i++)L.push('HV_MP4:'+i+':'+b.slice(i*30000,(i+1)*30000));writeFileSync(join(OUT,'mp4.txt'),L.join('\n')+'\n');}
process.exit(0);
