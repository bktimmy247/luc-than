import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {acceptedCampaignHud,patchDedicatedCampaignHud} from '../scripts/dedicated-campaign-hud-v1.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const cfg={referenceSimple:true,sessionId:'a',battleId:'lt_seal_0_0'};
const lease={mode:'campaign',sessionId:'a',battleId:'lt_seal_0_0'};
test('only a matching accepted campaign session activates dedicated HUD',()=>{
 assert.equal(acceptedCampaignHud(cfg,lease,true,'a'),true);
 for(const [c,l,e,h] of [[cfg,null,true,'a'],[cfg,{...lease,mode:'train'},true,'a'],[cfg,{...lease,battleId:'other'},true,'a'],[cfg,{...lease,sessionId:'b'},true,'a'],[cfg,lease,true,'b'],[cfg,lease,false,'a'],[{...cfg,referenceSimple:false},lease,true,'a'],[{referenceSimple:true,qaMode:true},null,true,null]]) assert.equal(acceptedCampaignHud(c,l,e,h),false);
});
test('patch preserves one original exit owner, nav and result/skip handlers, and is idempotent',()=>{
 const b=read('battle.html'),out=patchDedicatedCampaignHud(b),css=read('src/ui/folded/dedicated-campaign-hud-head.html'),build=read('scripts/build-static.mjs');
 assert.equal(patchDedicatedCampaignHud(out),out);
 assert.equal((out.match(/dom\.exitBattleButton\?\.addEventListener\("click"/g)||[]).length,1);
 assert.equal((out.match(/id="exitBattleButton"/g)||[]).length,1);
 assert.equal((out.match(/<button type="button" data-ref-nav=/g)||[]).length,5);
 for(const marker of ['function __hvRequestBattleSkip()','function endBattle(','function publishBattleResult(']){
  const a=b.indexOf(marker),z=b.indexOf('\n  function ',a+marker.length);assert.ok(a>=0&&z>a);assert.ok(out.includes(b.slice(a,z)));
 }
 assert.match(out,/document\.body\.append\(back\)/);
 assert.match(out,/back\.hidden=false/);
 assert.match(out,/back\.setAttribute\('aria-label','Quay lại'\)/);
 assert.match(css,/body\.hv-dedicated-campaign-hud:not\(\.result-active\) #referenceBattleDock > \.reference-battle-nav\{\s*display:none!important/);
 assert.match(css,/body\.hv-dedicated-campaign-hud\.result-active #exitBattleButton\.hv-direct-campaign-back\{\s*display:none!important/);
 assert.match(css,/assets\/ui\/kit\/ghd\/back.webp/);
 assert.doesNotMatch(css,/<script|\.battle-ribbon|\.game-viewport|\.integrated-result/);
 assert.equal(build.split('installDedicatedCampaignHud(root)').length,2);
});
test('actual binding moves the existing native Back only in same-tab accepted campaign',()=>{
 const raw=patchDedicatedCampaignHud(read('battle.html')),a=raw.indexOf('  // HV_DEDICATED_CAMPAIGN_HUD_V1'),z=raw.indexOf('\n  const EMBED_TIMING_SCALE',a);
 const code=raw.slice(a,z);
 function run({direct=true,cfgInput=cfg,leaseInput=lease,host='a'}={}){
  const classes=[],moved=[],back={hidden:true,attrs:{},classList:{add:x=>classes.push(x)},setAttribute(k,v){this.attrs[k]=v}},win={};
  const c=vm.createContext({EMBEDDED:true,EMBED_CONFIG:cfgInput,sessionStorage:{getItem:()=>JSON.stringify(leaseInput)},window:win,parent:direct?win:{HonVietMetaBridge:{active:()=>({sessionId:host})}},document:{body:{classList:{add:x=>classes.push(x)},append:e=>moved.push(e)},getElementById:id=>id==='exitBattleButton'?back:null}});
  vm.runInContext(code,c);return{classes,moved,back};
 }
 const direct=run();assert.deepEqual(direct.classes,['hv-dedicated-campaign-hud','hv-direct-campaign-back']);assert.equal(direct.moved[0],direct.back);assert.equal(direct.back.hidden,false);assert.equal(direct.back.attrs['aria-label'],'Quay lại');
 const iframe=run({direct:false});assert.deepEqual(iframe.classes,['hv-dedicated-campaign-hud']);assert.equal(iframe.moved.length,0);assert.equal(iframe.back.hidden,true);
 const free=run({cfgInput:{referenceSimple:true,qaMode:true},leaseInput:null});assert.deepEqual(free.classes,[]);assert.equal(free.back.hidden,true);
 const stale=run({direct:false,host:'b'});assert.deepEqual(stale.classes,[]);
});
