// Supplementary real-browser probe: camera rest and original decoded SFX onset/peak, not a synthetic audio mix.
import {startBrowser,startBattleWhenReady} from '../../../scripts/qa-battle-readiness-browser.mjs';
import {writeFileSync} from 'node:fs';
const out=process.argv[2];process.env.CHROME_PATH||='C:/Program Files/Google/Chrome/Application/chrome.exe';
const b=await startBrowser(),p=await b.page(844,390,1),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const report={};
try{
 const cfg={heroes:[{id:'p-0',sourceId:'hero_splus_nghiep_hoa_tu_la',team:'player',slot:0},{id:'e-0',sourceId:'khaos',team:'enemy',slot:0}],timingScale:1};
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.name=${JSON.stringify('hvBattleConfig:'+encodeURIComponent(JSON.stringify(cfg)))};window.__observedAudio=[];const original=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){const now=performance.now(),buf=this.buffer,data=buf?.getChannelData(0);let peak=0,idx=0;if(data)for(let i=0;i<data.length;i++)if(Math.abs(data[i])>peak){peak=Math.abs(data[i]);idx=i}window.__observedAudio.push({at:now,epoch:Date.now(),scheduled:a[0]||0,contextTime:this.context.currentTime,contextState:this.context.state,rate:this.playbackRate.value,duration:buf?.duration,peakSampleMs:buf?idx/buf.sampleRate*1000:null});return original.apply(this,a)};`});
 await p.send('Page.navigate',{url:b.origin+'/battle.html?qaPhase01=1'});await p.wait('!!window.__HON_VIET__');await startBattleWhenReady(p);await sleep(4200);
 await p.click('#soundButton');await p.evaluate(`(()=>{if(!__HON_VIET__.getState().sound)document.querySelector('#soundButton').click();window.__observedAudio=[];})()`);
 report.start=await p.evaluate('__HON_VIET__.getEffects()');
 await p.evaluate(`void(__HON_VIET__.qaForceAuthoredAction('p-0','ultimate'));1`,false);
 await p.wait('window.__HV_BATTLE_PHASE1_TRACE?.events?.().some(e=>e.type===\"action:complete\"&&e.actionId.includes(\"nghiep-hoa-tu-la\"))',30000);await sleep(1800);
 report.end=await p.evaluate('__HON_VIET__.getEffects()');report.state=await p.evaluate('__HON_VIET__.getState()');
 report.audio=await p.evaluate('window.__observedAudio');report.trace=await p.evaluate('window.__HV_BATTLE_PHASE1_TRACE?.events?.()||[]');
 report.css=await p.evaluate(`({transform:getComputedStyle(document.querySelector('canvas')).transform,animations:document.querySelector('canvas').getAnimations().length})`);
 report.errors=p.events.filter(x=>x.method==='Runtime.exceptionThrown').map(x=>x.params.exceptionDetails);
 console.log(JSON.stringify(report));
}finally{writeFileSync(out,JSON.stringify(report,null,2));await p.close();await b.close();}
