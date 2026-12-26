// Ghi vị trí và cỡ khung tướng theo từng nhịp vẽ trên màn tướng: mở, bấm x1/x5, mũi tên, mạng chậm.
const R=process.env.REPO||'/home/claude/luc-than';process.chdir(R);const {startBrowser}=await import(R+'/scripts/qa-battle-readiness-browser.mjs');
import {writeFileSync} from 'node:fs';
const OUT=process.env.OUT||'/root/cl/shot/r',ids=(process.argv[2]||'hoa_co,mi_ma').split(','),slow=+(process.argv[3]||0);
const b=await startBrowser(),p=await b.page(393,740,3),sl=ms=>new Promise(r=>setTimeout(r,ms));
const q=async e=>{const r=await p.send('Runtime.evaluate',{expression:e,userGesture:true,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)console.log('!',r.exceptionDetails.exception?.description?.slice(0,200));return r.result?.value;};
const shot=async n=>{await q(`document.querySelectorAll("#hvLoginRoot,.hv-login-root").forEach(e=>e.remove())`);const r=await p.send('Page.captureScreenshot',{format:'jpeg',quality:82});writeFileSync(OUT+'/'+n+'.jpg',Buffer.from(r.data,'base64'));};
await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__log=[];window.__watch=()=>{let last='';(function f(){const c=document.querySelector('#hdBody > .hstage > canvas');let s='none';if(c){const r=c.getBoundingClientRect(),o=getComputedStyle(c).opacity;s=[r.left,r.top,r.width,r.height].map(v=>v.toFixed(1)).join(' ')+' o'+o+' fit='+(document.getElementById('hvHeroDetailRoot').dataset.vcIdleFit||'')+' h='+document.getElementById('hvHeroDetailRoot').style.getPropertyValue('--vc-idle-h');}if(s!==last){__log.push(Math.round(performance.now()-__t0)+'ms '+s);last=s;}requestAnimationFrame(f);})();};`});
const flush=async t=>{console.log('--',t);console.log((await q(`(()=>{const l=__log.splice(0);return l.join('\\n')})()`))||'(không đổi)');};
try{await p.send('Page.navigate',{url:b.origin+'/index.html?qa=unlock-all'});await sl(9000);
 if(slow){await p.send('Network.enable');await p.send('Network.emulateNetworkConditions',{offline:false,latency:200,downloadThroughput:slow*1024,uploadThroughput:slow*1024});}
 await q(`window.__t0=performance.now();__watch();1`);
 for(const id of ids){
  await q(`P.heroes.${id}={...(P.heroes.${id}||{}),owned:true,level:30,stars:5};__t0=performance.now();renderHeroDetail('${id}');showScreen('heroDetail');1`);await sl(slow?15000:3500);await flush(id+' mở');await shot(id+'-mo');
  const btn=await q(`[...document.querySelectorAll('#hvHeroDetailRoot button')].filter(e=>/^[×x][15]$/.test(e.textContent.trim())).map(e=>e.textContent.trim()+':'+e.getAttribute('aria-pressed')).join()`);console.log('nút',btn);
  for(const t of ['5','1']){await q(`__t0=performance.now();[...document.querySelectorAll('#hvHeroDetailRoot button')].find(e=>/^[×x]${t}$/.test(e.textContent.trim()))?.click();1`);await sl(2500);await flush(id+' bấm x'+t);await shot(id+'-x'+t);}
  await q(`__t0=performance.now();renderHeroDetail('${id}');1`);await sl(2500);await flush(id+' vẽ lại màn');
 }
}catch(e){console.log('LỖI',String(e).slice(0,400));}
await b.close();process.exit(0);
