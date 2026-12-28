// chup-moc.mjs: ẢNH TĨNH của một ulti trong trận thật ở đúng từng mốc ms (đồng hồ trong trang đứng hẳn lúc chụp). Không quay video.
//   node chup-moc.mjs <repo> <thư mục ra> <mã tướng> <màn> <ta|dich> <ms,ms,...>
//   màn: doc = điện thoại dọc 390x804, giả iPhone · ngang = 1366x657
// Cần dist đã dựng và CHROME_PATH. Đừng chạy cùng lúc với test: máy nghẽn thì ảnh thiếu hình. Mỗi lần gọi nên dưới 8 mốc.
import {mkdirSync,writeFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const [repo,out0,HERO,man='doc',phe='ta',moc='']=process.argv.slice(2);if(!moc){console.log('node chup-moc.mjs <repo> <thư mục ra> <mã tướng> <doc|ngang> <ta|dich> <ms,ms,...>');process.exit(1);}
const R=resolve(repo),out=resolve(out0);mkdirSync(out,{recursive:true});process.chdir(R);const {startBrowser}=await import(pathToFileURL(R+'/scripts/qa-battle-readiness-browser.mjs').href);
const [w,h,d]=man==='doc'?[390,804,2]:[1366,657,1],AT=moc.split(',').map(Number),kind='ultimate',side=phe==='ta'?'player':'enemy',other=side==='player'?'enemy':'player',id=side+'1';
const T={player:['tho_a','bach_ho_sat_than','nyx','tieu_linh','khiet_dan','da_diep'],enemy:['long_ky_lenh_chu','hau_tho_dia_mau','thiet_thi_ma_quan','lang_nguyet','khaos','kho_lau_cham_nu']};
for(const t in T)T[t]=T[t].map(x=>x===HERO?'nyx':x);T[side][1]=HERO;
const heroes=['player','enemy'].flatMap(t=>T[t].map((x,i)=>({id:t+i,sourceId:x,name:x,team:t,slot:i,hp:90000,atk:900,def:80,accuracy:10000,evasion:0,crit:0,level:30,stars:6,rarity:5,speed:t===side&&i===1?400:100-i,energy:t===side&&i===1?100:0})));
const b=await startBrowser(),p=await b.page(w,h,d);
const clock=`(()=>{const rn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),st=window.setTimeout.bind(window),si=window.setInterval.bind(window);let v=rn(),last=rn();const C=window.__clk={rate:1,frozen:false,next:null};
 const now=()=>{const r=rn();if(!C.frozen)v+=(r-last)*C.rate;last=r;return v;};performance.now=now;
 window.requestAnimationFrame=cb=>raf(()=>cb(now()));let q=[],n=1e6;window.setTimeout=(f,ms,...a)=>{const i=++n;q.push({i,due:now()+Math.max(0,ms||0),f,a});return i;};const ct=window.clearTimeout.bind(window);window.clearTimeout=i=>{q=q.filter(e=>e.i!==i);if(i<1e6)ct(i);};
 si(()=>{const t=now();const m=window.__HV_GHOST_DEBUG&&__HV_GHOST_DEBUG.motions().get(${JSON.stringify(id)});if(m&&m.kind===${JSON.stringify(kind)}){C.rate=.12;C.age=(t-m.start);if(C.next!=null&&!C.frozen&&C.age>=C.next){C.frozen=true;C.at=C.age;}}else{let mine=false;try{mine=__HON_VIET__.getState().currentId===${JSON.stringify(id)};}catch(_){}C.rate=mine?.12:4;}
  if(C.frozen)return;const due=q.filter(e=>e.due<=t);if(due.length){q=q.filter(e=>e.due>t);for(const e of due.sort((a,b)=>a.due-b.due))e.f(...e.a);}},4);})();`;
const errs=[];
if(man==='doc')await p.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});
try{
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:clock});
 const session='moc-'+HERO,cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await p.send('Page.navigate',{url:b.origin+'/__blank'});await new Promise(r=>setTimeout(r,300));
 await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await p.send('Page.navigate',{url:b.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
 await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
 await p.evaluate(`__clk.next=${AT[0]}`);await p.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
 for(let i=0;i<AT.length;i++){await p.wait('__clk.frozen',i?45000:60000);await new Promise(r=>setTimeout(r,120));const s=await p.send('Page.captureScreenshot',{format:'jpeg',quality:88});const at=await p.evaluate('Math.round(__clk.at)');writeFileSync(`${out}/${String(AT[i]).padStart(4,'0')}.jpg`,Buffer.from(s.data,'base64'));process.stdout.write(at+' ');await p.evaluate(`__clk.next=${AT[i+1]??null};__clk.frozen=false`);}
 console.log('ok');
}catch(e){console.log('LỖI',String(e.message||e).slice(0,300),await p.evaluate('JSON.stringify({m:__HON_VIET__?.getState?.().mode,u:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp,u.energy]),c:[__clk.age,__clk.frozen,__clk.next]})').catch(()=>''));}
const bad=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,200));if(bad.length)console.log('lỗi trang',bad.slice(0,4));
await b.close();
