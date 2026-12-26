// Thử giọng màn tướng: mở từng tướng, xem file nào phát, rời màn thì có dừng không.
const R=process.env.REPO||'/home/claude/luc-than';process.chdir(R);const {startBrowser}=await import(R+'/scripts/qa-battle-readiness-browser.mjs');
const b=await startBrowser(),p=await b.page(390,844,1),sl=ms=>new Promise(r=>setTimeout(r,ms));
await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__pl=[];const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(/voice-/.test(this.src)){__pl.push(this);}return o.call(this);};`});
const q=async e=>(await p.send('Runtime.evaluate',{expression:e,userGesture:true,returnByValue:true})).result?.value;
try{await p.send('Page.navigate',{url:b.origin+'/index.html?qa=unlock-all'});await sl(9000);
 const st=`JSON.stringify(__pl.map(a=>[a.src.split('/').pop(),a.paused,+a.currentTime.toFixed(2),+(a.duration||0).toFixed(2)]))`;
 for(const id of ['cu_luc','mi_ma']){
  await q(`P.heroes.${id}={...(P.heroes.${id}||{}),owned:true,level:20,stars:3};__pl.length=0;renderHeroDetail('${id}');showScreen('heroDetail');1`);await sl(1500);console.log(id,'mở',await q(`ST.screen+' '+ST._heroDetailId`),await q(st));
  await q(`showScreen('heroes');1`);await sl(700);const a=await q(st);await sl(500);console.log(id,'rời',a,await q(st));}
 await q(`__pl.length=0;renderHeroDetail('mi_ma');showScreen('heroDetail');1`);await sl(900);await q(`renderHeroDetail('cu_luc');1`);await sl(900);console.log('đổi tướng',await q(st));
}catch(e){console.log('LỖI',String(e).slice(0,400));}
console.log(p.events.filter(e=>e.method==='Runtime.exceptionThrown').map(e=>e.params.exceptionDetails?.exception?.description?.slice(0,160)).slice(0,3));await b.close();process.exit(0);
