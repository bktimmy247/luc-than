process.chdir(process.argv[2]);const {startBrowser}=await import('/home/claude/luc-than/scripts/qa-battle-readiness-browser.mjs');
const b=await startBrowser(),p=await b.page(390,844,1);await p.send('Page.navigate',{url:b.origin+'/index.html?qa=unlock-all'});await new Promise(r=>setTimeout(r,9000));
console.log(await p.evaluate(`JSON.stringify({k:Object.keys(P).slice(0,40),f:P.formation||P.team||P.squad||P.lineup})`));
await b.close();
