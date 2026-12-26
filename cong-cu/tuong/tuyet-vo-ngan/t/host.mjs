import {writeFileSync} from 'node:fs';const R='@REPO@';process.chdir(R);const {startBrowser}=await import(R+'/scripts/qa-battle-readiness-browser.mjs');
const b=await startBrowser(),p=await b.page(390,844,2),sl=ms=>new Promise(r=>setTimeout(r,ms));
const shot=async n=>{const s=await p.send('Page.captureScreenshot',{format:'jpeg',quality:90});writeFileSync('@GOC@/shot/h/'+n+'.jpg',Buffer.from(s.data,'base64'));};
const ev=x=>p.evaluate(x);
const log=async t=>console.log(t,await ev(`JSON.stringify((window.__au||[]).map(a=>({f:(a.currentSrc||a.src).split('/').pop(),paused:a.paused,t:+a.currentTime.toFixed(2),d:+(a.duration||0).toFixed(2),err:a.error&&a.error.code})).filter(a=>/voice/.test(a.f)))`),await ev('JSON.stringify(window.__pe||[])'));
try{await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__au=[];window.__pe=[];const _pl=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!__au.includes(this))__au.push(this);const r=_pl.call(this);r&&r.catch(e=>__pe.push(e.name+':'+(this.src||'').split('/').pop()));return r}`});
 await p.send('Page.navigate',{url:b.origin+'/index.html?qa=unlock-all'});await sl(9000);
 for(const [x,y] of [[195,600]]){for(const t of ['mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type:t,x,y,button:'left',clickCount:1});}
 await sl(1500);
 console.log(await ev(`(()=>{try{let e=document.elementFromPoint(195,600);while(e&&e.parentElement&&e.parentElement!==document.body)e=e.parentElement;if(e&&!/screen/i.test(e.className+e.id))e.style.setProperty('display','none','important');P.heroes.tuyet_vo_ngan={...(P.heroes.tuyet_vo_ngan||{}),owned:true,level:20,stars:3};showScreen('heroes');typeof renderHeroes==='function'&&renderHeroes();return 'ok'}catch(e){return String(e.stack||e).slice(0,300)}})()`));await sl(3500);
 await ev(`document.querySelector('[data-id="tuyet_vo_ngan"],[data-hero-id="tuyet_vo_ngan"]')?.scrollIntoView({block:'center'})`);await sl(2000);await shot('ds');await log('ở danh sách');
 console.log('mở',await ev(`(()=>{renderHeroDetail('tuyet_vo_ngan');showScreen('heroDetail');return 1})()`));await sl(1800);await log('sau 1,8s');await shot('tuong');await sl(1200);await log('sau 3s');
 await ev(`showScreen('heroes')`);await sl(700);await log('đã rời màn');await sl(1000);await log('rời 1,7s');
 await ev(`(()=>{renderHeroDetail('tuyet_vo_ngan');showScreen('heroDetail')})()`);await sl(6500);await log('mở lại, hết câu');
 await ev(`[...document.querySelectorAll('#hdBody button,#hdBody [role=tab]')].find(e=>/kỹ năng/i.test(e.textContent))?.click()`);await sl(2500);await shot('chieu');
}catch(e){console.log(String(e).slice(0,300));}await b.close();
