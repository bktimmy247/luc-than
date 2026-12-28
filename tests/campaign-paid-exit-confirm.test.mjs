import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {patchCampaignExitHost,patchCampaignExitBattle} from '../scripts/campaign-exit-confirm-v1.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('paid campaign exit patches only existing owner entry points; skip/result/settlement remain byte-identical',()=>{
 const host=read('index.html'),battle=read('battle.html'),h=patchCampaignExitHost(host),b=patchCampaignExitBattle(battle);
 assert.match(h,/campaignEntryCost: ST.mode === 'campaign' \? DATA.daily.costCampaign : null/);
 assert.match(h,/HonVietCampaignExitHost\?\.request\('hub',document.activeElement,true\)/);
 assert.match(b,/EMBED_CONFIG.referenceSimple!==true/);assert.match(b,/lease\?\.mode==='campaign'/);
 assert.match(b,/requestPaidCampaignExit\(target,leave,button\)/);
 assert.match(b,/cancelIfOpen\(\)\)dom.exitBattleButton\?\.click\(\)/);
 for(const marker of ['function startChapter(','function abortIntegratedBattle(']){
   const a=host.indexOf(marker),z=marker==='function abortIntegratedBattle('?host.indexOf('\n  window.addEventListener("message"',a):host.indexOf('\n  function ',a+marker.length);assert.ok(a>=0);assert.ok(h.includes(host.slice(a,z)));
 }
 for(const marker of ['function __hvRequestBattleSkip()','function endBattle(','function publishBattleResult(']){
   const a=battle.indexOf(marker),z=battle.indexOf('\n  function ',a+marker.length);assert.ok(a>=0);assert.ok(b.includes(battle.slice(a,z)));
 }
 assert.equal(patchCampaignExitHost(h),h);assert.equal(patchCampaignExitBattle(b),b);
 for(const p of ['src/ui/hub-back-runtime.js','src/ui/folded/hub-back-v1-body.html']){assert.match(read(p),/HonVietCampaignExitHost\?\.request\('hub',chip,false\)/);assert.match(read(p),/!overlayOpen\(\) && document\.body\.classList\.contains\('hv-campaign-exit-open'\)/);}
});
function harness(){
 const events={},nodes={},button=name=>({disabled:false,focusCount:0,focus(){this.focusCount++},addEventListener(type,fn){events[name+':'+type]=fn}});
 const stay=button('stay'),leave=button('leave'),cost={textContent:''},error={textContent:''};
 const d={open:false,attrs:{},classList:{add(){},remove(){}},setAttribute(k,v){this.attrs[k]=v;if(k==='open')this.open=true},removeAttribute(k){delete this.attrs[k];if(k==='open')this.open=false},querySelector(q){return q.includes('stay')?stay:q.includes('leave')?leave:q.includes('cost')?cost:error},querySelectorAll(){return[stay,leave]},showModal(){this.open=true},close(){this.open=false},addEventListener(k,fn){events[k]=fn}};
 const win={addEventListener(){}};let timer=null,commits=0,mode='battle',valid=true,session='a',fail=false,focus=0;
 const trigger={isConnected:true,getClientRects:()=>[1],focus:()=>focus++};
 const c=vm.createContext({window:win,parent:win,document:{createElement:()=>d,body:{append(){}}},setInterval:fn=>(timer=fn,1),clearInterval:()=>{timer=null}});
 const code=read('src/ui/folded/campaign-exit-confirm-body.html').replace(/^<script[^>]*>/,'').replace(/<\/script>$/,'');vm.runInContext(code,c);
 const api=win.HonVietCampaignExitPrompt;
 const ctx=(id='a',target='hub')=>({sessionId:id,cost:6,target,trigger,read:()=>({sessionId:session,mode,valid}),commit:()=>{if(fail)throw Error('save');commits++;return true}});
 return {api,d,stay,leave,cost,error,ctx,click:name=>events[name+':click'](),tick:()=>timer?.(),dispatchClose:()=>events.close(),get commits(){return commits},get focus(){return focus},set mode(v){mode=v},set session(v){session=v},set valid(v){valid=v},set fail(v){fail=v}};
}
test('Stay restores focus and never sends an exit; a second request cannot replace the first',()=>{
 const h=harness();assert.equal(h.api.request(h.ctx('a','heroes')),true);assert.equal(h.d.open,true);assert.equal(h.cost.textContent,'6');assert.equal(h.stay.focusCount,1);
 let wrong=0;h.api.request({...h.ctx('a','forge'),commit:()=>{wrong++;return true}});
 h.click('stay');assert.equal(h.commits,0);assert.equal(wrong,0);assert.equal(h.d.open,false);assert.equal(h.focus,1);
 h.api.request(h.ctx('a','heroes'));h.api.request({...h.ctx('a','forge'),commit:()=>{wrong++;return true}});
 h.click('leave');assert.equal(h.commits,1);assert.equal(wrong,0);assert.equal(h.d.open,false);
 h.api.request(h.ctx());h.click('leave');assert.equal(h.commits,1);
});
test('result or session change invalidates the prompt before confirm; failed handoff remains retryable',()=>{
 const h=harness();h.api.request(h.ctx());h.mode='result';h.click('leave');assert.equal(h.commits,0);assert.equal(h.d.open,false);
 h.mode='battle';h.api.request(h.ctx());h.session='b';h.tick();assert.equal(h.d.open,false);assert.equal(h.commits,0);
 h.api.request(h.ctx('b'));h.fail=true;h.click('leave');assert.equal(h.d.open,true);assert.match(h.error.textContent,/Chưa rời trận/);assert.equal(h.stay.disabled,false);
 h.fail=false;h.click('leave');assert.equal(h.commits,1);assert.equal(h.d.open,false);
});

test('host Back sync does not rewrite an absent body class and retrigger its own observer',()=>{
 const source=read('src/ui/hub-back-runtime.js'),start=source.indexOf('  function sync() {'),end=source.indexOf('  function hideBattleOverlay()',start);
 let opened=false,present=false,removes=0;
 const c=vm.createContext({overlayOpen:()=>opened,needed:()=>opened,chip:{classList:{toggle(){}}},document:{body:{classList:{contains:()=>present,remove:()=>{removes++;present=false}}}}});
 vm.runInContext(source.slice(start,end),c);
 vm.runInContext('sync();sync()',c);assert.equal(removes,0);
 present=true;vm.runInContext('sync();sync()',c);assert.equal(removes,1);
 opened=true;present=true;vm.runInContext('sync()',c);assert.equal(removes,1);
});


test('queued native close from a previous Stay never cancels a newly reopened prompt',()=>{
 const h=harness();h.api.request(h.ctx('a','hub'));h.click('stay');
 h.api.request(h.ctx('a','team'));h.dispatchClose();assert.equal(h.d.open,true);
 h.click('leave');assert.equal(h.commits,1);assert.equal(h.d.open,false);
});


test('free referenceSimple skill-test exits stay legacy; explicit paid campaign validates lease and prompts',()=>{
 const source=patchCampaignExitBattle(read('battle.html')),start=source.indexOf('  function requestPaidCampaignExit('),end=source.indexOf('\n  window.HonVietCampaignExitRequest',start);
 const config={referenceSimple:true,qaMode:true,sessionId:'a'},win={};let lease=null,requests=0,status=0;
 const c=vm.createContext({EMBEDDED:true,EMBED_CONFIG:config,state:{mode:'battle'},window:win,parent:win,sessionStorage:{getItem:()=>lease?JSON.stringify(lease):null},setStatus:()=>status++});
 win.HonVietCampaignExitPrompt={request:()=>{requests++;return true}};
 vm.runInContext(source.slice(start,end),c);
 assert.equal(vm.runInContext("requestPaidCampaignExit('hub',()=>{},null)",c),false);
 assert.equal(status,0);assert.equal(requests,0);
 config.campaignEntryCost=6;assert.equal(vm.runInContext("requestPaidCampaignExit('hub',()=>{},null)",c),true);assert.equal(status,1);assert.equal(requests,0);
 lease={sessionId:'a',mode:'campaign'};assert.equal(vm.runInContext("requestPaidCampaignExit('hub',()=>{},null)",c),true);assert.equal(requests,1);
});
