// Ảnh tĩnh theo mốc của từng chiêu: đồng hồ trong trang bị làm chậm và đứng hẳn lúc chụp. Không quay video.
import {mkdirSync,writeFileSync} from 'node:fs';
const R=process.env.REPO||'@REPO@';process.chdir(R);const {startBrowser}=await import(R+'/scripts/qa-battle-readiness-browser.mjs');
const [out='@GOC@/shot',view='web:1366:657:1',mode='us',plan='ultimate:200,420,520,700,830,1100,1320,1600,1800,2000,2180,2300,2500,2800,3000,3100,3300,3550']=process.argv.slice(2);mkdirSync(out,{recursive:true});
const [vn,w,h,d]=view.split(':'),kind=plan.split(':')[0],AT=plan.split(':')[1].split(',').map(Number);
const side=mode==='us'?'player':'enemy',id=side+(process.env.SLOT||1);
const unit=(sourceId,team,slot,x={})=>({id:team+slot,sourceId,name:sourceId,team,slot,hp:90000,atk:900,def:80,speed:100-slot,accuracy:10000,evasion:0,crit:0,energy:0,level:30,stars:6,rarity:5,...x});
const other=side==='player'?'enemy':'player';
const T={player:['tho_a','bach_ho_sat_than','nyx','tieu_linh','khiet_dan','da_diep'],enemy:['long_ky_lenh_chu','hau_tho_dia_mau','thiet_thi_ma_quan','lang_nguyet','khaos','kho_lau_cham_nu']};
if(process.env.FOES)T[other]=process.env.FOES.split(',');const HPS=process.env.HPS?.split(',').map(Number);
T[side][Number(process.env.SLOT||1)]='huyen_cam';const WATCH=process.env.WATCH;
const tgt=Number(process.env.TARGET||4);
const heroes=['player','enemy'].flatMap(t=>T[t].map((x,i)=>unit(x,t,i,x==='huyen_cam'?{speed:WATCH?400:process.env.FIRST?400:50,energy:kind==='ultimate'||WATCH||process.env.STR?100:0}:{hp:t===other&&HPS?HPS[i]:t===other&&i===tgt?70000:90000,...(t===other&&HPS?{maxHp:90000}:{}),...(WATCH&&t===other?{speed:i===Number(WATCH)?5:60,atk:i===Number(WATCH)?1500:900-i}:{})})));
const b=await startBrowser(),p=await b.page(+w,+h,+(d||1));
const clock=`(()=>{const rn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window),st=window.setTimeout.bind(window),si=window.setInterval.bind(window);let v=rn(),last=rn();const C=window.__clk={rate:1,frozen:false,next:null};
 const now=()=>{const r=rn();if(!C.frozen)v+=(r-last)*C.rate;last=r;return v;};performance.now=now;
 window.requestAnimationFrame=cb=>raf(()=>cb(now()));let q=[],n=1e6;window.setTimeout=(f,ms,...a)=>{const i=++n;q.push({i,due:now()+Math.max(0,ms||0),f,a});return i;};const ct=window.clearTimeout.bind(window);window.clearTimeout=i=>{q=q.filter(e=>e.i!==i);if(i<1e6)ct(i);};
 si(()=>{const t=now();let L=null;L=window.__HV_STRINGS||null;const m=${JSON.stringify(process.env.STR||'')}?(L&&L.at&&L.left===${Number(process.env.LEFT||3)}?{kind:${JSON.stringify(kind)},start:L.at}:null):window.__HV_GHOST_DEBUG&&__HV_GHOST_DEBUG.motions().get(${JSON.stringify(WATCH?other+WATCH:id)});if(m&&m.kind===${JSON.stringify(kind)}){C.rate=.12;C.age=(t-m.start);if(C.next!=null&&!C.frozen&&C.age>=C.next){C.frozen=true;C.at=C.age;}}else{let mine=false;try{mine=${JSON.stringify(process.env.STR||'')}?!!L&&L.left>0:__HON_VIET__.getState().currentId===${JSON.stringify(WATCH?other+WATCH:id)};}catch(_){}C.rate=mine?(${JSON.stringify(process.env.STR||'')}?2:.12):4;}
  if(C.frozen)return;const due=q.filter(e=>e.due<=t);if(due.length){q=q.filter(e=>e.due>t);for(const e of due.sort((a,b)=>a.due-b.due))e.f(...e.a);}},4);})();`;
const errs=[];
try{
 if(process.env.IPHONE)await p.send('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',platform:'iPhone'});await p.send('Page.addScriptToEvaluateOnNewDocument',{source:clock});
 const session='ha'+Date.now(),cfg={embedded:true,autoStart:true,qaMode:true,referenceSimple:true,timingScale:1,sessionId:session,battleId:session,objective:{type:'challenge',maxRounds:15},rewards:{items:[]},heroes};
 await p.send('Page.navigate',{url:b.origin+'/__blank'});await new Promise(r=>setTimeout(r,300));
 await p.evaluate(`sessionStorage.setItem(${JSON.stringify('hvBattleConfig:'+session)},${JSON.stringify(JSON.stringify(cfg))})`);
 await p.send('Page.navigate',{url:b.origin+'/battle.html?embedded=1&qaPhase01=1&session='+session});
 await p.wait('!!window.__HON_VIET__&&window.__HON_VIET__.getUnits().length===12',60000);
 await p.evaluate(`__clk.next=${AT[0]}`);await p.evaluate(`(()=>{const a=__HON_VIET__;if(a.getState().mode!=='battle')a.start();})()`);
 for(let i=0;i<AT.length;i++){await p.wait('__clk.frozen',i?45000:60000);await new Promise(r=>setTimeout(r,120));const s=await p.send('Page.captureScreenshot',{format:'jpeg',quality:94});const at=await p.evaluate('Math.round(__clk.at)');writeFileSync(`${out}/${vn}-${mode}-${kind}-${String(AT[i]).padStart(4,'0')}.jpg`,Buffer.from(s.data,'base64'));process.stdout.write(at+' ');await p.evaluate(`__clk.next=${AT[i+1]??null};__clk.frozen=false`);}
 console.log('ok');
}catch(e){console.log('LỖI',String(e.message||e).slice(0,300),await p.evaluate('JSON.stringify({m:__HON_VIET__?.getState?.().mode,u:__HON_VIET__?.getUnits?.().map(u=>[u.id,u.sourceId,u.hp,u.energy]),c:[__clk.age,__clk.frozen,__clk.next]})').catch(()=>''));}
const bad=p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,200));if(bad.length)console.log('lỗi trang',bad.slice(0,4));
await b.close();
