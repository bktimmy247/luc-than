import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {installFoldedFragment} from './folded-index-blocks.mjs';

// Narrow presentation binding to an actual host-accepted campaign lease.
// referenceSimple alone is also used by free skill previews and other embeds.
export function acceptedCampaignHud(config,lease,embedded,hostSession){
 return Boolean(embedded&&config?.referenceSimple===true&&config.sessionId&&config.battleId&&
   lease?.mode==='campaign'&&lease.sessionId===config.sessionId&&lease.battleId===config.battleId&&
   hostSession===config.sessionId);
}
export function patchDedicatedCampaignHud(html){
 if(html.includes('HV_DEDICATED_CAMPAIGN_HUD_V1'))return html;
 const anchor='  document.body.classList.toggle("reference-simple", REFERENCE_SIMPLE);';
 if(html.split(anchor).length!==2)throw Error('dedicated campaign HUD anchor missing/duplicate');
 return html.replace(anchor,anchor+`
  // HV_DEDICATED_CAMPAIGN_HUD_V1: presentation only, bound to the accepted paid lease.
  const acceptedCampaignHud = ${acceptedCampaignHud.toString()};
  try {
    const lease=JSON.parse(sessionStorage.getItem('hvBattleHostLease')||'null');
    const hostSession=parent===window?lease?.sessionId:parent.HonVietMetaBridge?.active?.()?.sessionId;
    if(acceptedCampaignHud(EMBED_CONFIG,lease,EMBEDDED,hostSession)){
      document.body.classList.add('hv-dedicated-campaign-hud');
      // Direct accepted handoff has no host Back chip. Move its ORIGINAL exit
      // button out of the hidden topbar before the engine binds its same handler.
      // No second listener; a compatible confirmation guard remains the owner.
      if(parent===window){
        const back=document.getElementById('exitBattleButton');
        if(back){
          back.classList.add('hv-direct-campaign-back');
          back.hidden=false;
          back.setAttribute('aria-label','Quay lại');
          back.textContent='‹';
          document.body.append(back);
        }
      }
    }
  }catch(_){}
`);
}
export function installDedicatedCampaignHud(root){
 const path=join(root,'dist','battle.html');
 writeFileSync(path,patchDedicatedCampaignHud(readFileSync(path,'utf8')));
 installFoldedFragment(root,{file:'battle.html',fragment:'dedicated-campaign-hud-head.html',id:'hv-dedicated-campaign-hud-css',at:'head'});
}
