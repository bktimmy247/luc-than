import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {installFoldedFragment} from './folded-index-blocks.mjs';

function once(source,from,to,label){
 if(source.split(from).length!==2)throw new Error('CAMPAIGN_EXIT_CONFIRM missing/duplicate '+label);
 return source.replace(from,to);
}
export function patchCampaignExitHost(html){
 if(html.includes('HV_CAMPAIGN_EXIT_COST_V1'))return html;
 html=once(html,"      referenceSimple: ST.mode === 'campaign',",`      referenceSimple: ST.mode === 'campaign',
      // HV_CAMPAIGN_EXIT_COST_V1: this config is made after the accepted startChapter charge.
      campaignEntryCost: ST.mode === 'campaign' ? DATA.daily.costCampaign : null,`,'paid campaign config');
 html=once(html,'    if (event.key === "Escape" && activeBattle) abortIntegratedBattle();',`    if (event.key === "Escape" && activeBattle) {
      if (window.HonVietCampaignExitHost?.request('hub',document.activeElement,true)) { event.preventDefault(); return; }
      abortIntegratedBattle();
    }`,'host Escape owner');
 return html;
}
export function patchCampaignExitBattle(html){
 if(html.includes('HV_PAID_CAMPAIGN_EXIT_V1'))return html;
 const nav=`  document.querySelectorAll("[data-ref-nav]").forEach((button) => button.addEventListener("click", () => {
    if (!EMBEDDED) return;
    postToHonVietHost("battle-nav", { sessionId: EMBED_CONFIG.sessionId || "", target: button.dataset.refNav || "hub" });
  }));`;
 const replacement=`  // HV_PAID_CAMPAIGN_EXIT_V1: one presentation guard, existing navigation/abort owners.
  function requestPaidCampaignExit(target,commit,trigger){
    if(!EMBEDDED || EMBED_CONFIG.referenceSimple!==true || !['intro','battle'].includes(state.mode))return false;
    const sessionId=String(EMBED_CONFIG.sessionId||''),cost=Number(EMBED_CONFIG.campaignEntryCost);
    // Generic referenceSimple is also used by free skill-test/recording embeds.
    // Only an explicit positive accepted campaign cost activates this guard.
    if(!Number.isInteger(cost)||cost<=0)return false;
    const read=()=>{
      let lease=null,hostSession=null;
      try{lease=JSON.parse(sessionStorage.getItem('hvBattleHostLease')||'null');}catch(_){}
      try{hostSession=parent!==window?parent.HonVietMetaBridge?.active?.()?.sessionId:lease?.sessionId;}catch(_){}
      return {sessionId,mode:state.mode,valid:Boolean(sessionId && hostSession===sessionId &&
        lease?.sessionId===sessionId && lease?.mode==='campaign' && Number.isInteger(cost) && cost>0)};
    };
    if(!read().valid || !window.HonVietCampaignExitPrompt?.request){
      setStatus('Chưa xác nhận được lượt Chinh chiến. Hãy đợi kết quả.');
      return true;
    }
    window.HonVietCampaignExitPrompt.request({sessionId,cost,target,read,commit,trigger});
    return true;
  }
  window.HonVietCampaignExitRequest=(target='hub',escape=false,trigger=null)=>{
    if(escape&&window.HonVietCampaignExitPrompt?.cancelIfOpen())return true;
    const safe=['hub','heroes','team','daily','campaign'].includes(target)?target:'hub';
    return requestPaidCampaignExit(safe,()=>postToHonVietHost("battle-nav",{sessionId:EMBED_CONFIG.sessionId||"",target:safe}),trigger);
  };
  document.querySelectorAll("[data-ref-nav]").forEach((button) => button.addEventListener("click", () => {
    if (!EMBEDDED) return;
    const target=button.dataset.refNav||"hub";
    const leave=()=>postToHonVietHost("battle-nav",{sessionId:EMBED_CONFIG.sessionId||"",target});
    if(requestPaidCampaignExit(target,leave,button))return;
    leave();
  }));`;
 html=once(html,nav,replacement,'bottom nav owner');
 const exit=`  dom.exitBattleButton?.addEventListener("click", () => {
    splusReset();
    if (!EMBEDDED) return;
    window.HonVietSfx?.stopCombat?.();
    __hvCombatVoiceBus()?.stopCombat?.();
    postToHonVietHost("battle-abort", { sessionId: EMBED_CONFIG.sessionId || "" });
  });`;
 html=once(html,exit,`  dom.exitBattleButton?.addEventListener("click", () => {
    const leave=()=>{
      splusReset();
      if(!EMBEDDED)return;
      window.HonVietSfx?.stopCombat?.();
      __hvCombatVoiceBus()?.stopCombat?.();
      return postToHonVietHost("battle-abort",{sessionId:EMBED_CONFIG.sessionId||""});
    };
    if(requestPaidCampaignExit(parent===window?'campaign':'hub',leave,document.activeElement))return;
    leave();
  });`,'engine exit owner');
 html=once(html,'      dom.exitBattleButton?.click();','      if(!window.HonVietCampaignExitPrompt?.cancelIfOpen())dom.exitBattleButton?.click();','engine Escape owner');
 return html;
}
export function installCampaignExitConfirm(root){
 for(const [file,patch] of [['index.html',patchCampaignExitHost],['battle.html',patchCampaignExitBattle]]){
   const path=join(root,'dist',file);writeFileSync(path,patch(readFileSync(path,'utf8')));
 }
 installFoldedFragment(root,{fragment:'campaign-exit-confirm-host-body.html',id:'hv-campaign-exit-host',at:'body'});
 installFoldedFragment(root,{file:'battle.html',fragment:'campaign-exit-confirm-head.html',id:'hv-campaign-exit-css',at:'head'});
 installFoldedFragment(root,{file:'battle.html',fragment:'campaign-exit-confirm-body.html',id:'hv-campaign-exit-js',at:'body'});
}
