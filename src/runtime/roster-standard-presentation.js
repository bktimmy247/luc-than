// Presentation-only pace. Combat ownership, RNG and status duration are unchanged.
function hvPaceSourceMs(actor,action){
 const ult=action==='ultimate',id=String(actor?.sourceId||actor?.id||'').replace(/^hero_splus_/,'').replaceAll('-','_');
 if(id==='linh_dong')return LINH_DONG_TIMELINE[ult?'ultimate':'atk'].recoveryEndMs;
 if(id==='bach_dien')return BACH_DIEN_TIMELINE[ult?'ultimate':'atk'].recoveryEndMs;
 if(id==='ky_van')return KY_VAN_META.clips[ult?'ultimate':'basic'].durationMs;
 if(id==='tieu_phong')return TIEU_PHONG_META.clips[ult?'ultimate':'basic'].durationMs;
 if(id==='thay_mo')return ult?THAY_MO_ULTIMATE_TOTAL_MS:THAY_MO_SKILL1_FULL_TOTAL_MS;
 if(id==='dinh_loi')return DINH_LOI_ACTION_MS;
 if(id==='luc_anh'){const c=LUC_ANH_META[ult?'ultimate':action==='skill'?'skill1':'attack'];return ult?Math.max(c.frames*c.ms,LUC_ANH_SPATIAL.timing.ultimate.vfxDelay+LUC_ANH_SPATIAL.timing.ultimate.vfxDuration):c.frames*c.ms;}
 if(id==='ong_hang_pho'||id==='ong_pho')return ult?ONG_PHO_ULTIMATE_MS:action==='skill'||isVersionedBasic(actor)?ONG_PHO_SKILL1_MS:ONG_PHO_ATTACK_MS+ONG_PHO_ENTRY_BLEND_MS+ONG_PHO_ENTRY_HOLD_MS;
 return TIMING.windup+weaponFlightDuration(actor)+TIMING.impactHold+(ult?220:0);
}
function hvPaceFactor(actor=getUnit(state.currentId),action=state.selectedAction){
 if(!actor?._hvPace)return 1;
 return actor._hvPace.factor;
}
function hvPaceRate(actor=getUnit(state.currentId),action=state.selectedAction){
 if(!actor?._hvPace)return 1;
 const speed=actor?._hvPace?.speed??((typeof QA_SLOW_MOTION!=='undefined'&&QA_SLOW_MOTION)?0.05:Math.max(1,Number(state.speed)||1));
 return speed*hvPaceFactor(actor,action);
}
function hvPaceMotionFactor(){const actor=getUnit(state.currentId);return actor&&['attack','skill1','ultimate'].includes(actor.state)?hvPaceFactor(actor):1;}
async function performAction(actor,action,target){
 if(!actor||state.locked||state.mode!=='battle'||actor.id!==state.currentId)return;
 const targetMs=action==='ultimate'?2700:900;
 const pace={action,targetMs,sourceMs:hvPaceSourceMs(actor,action),speed:(typeof QA_SLOW_MOTION!=='undefined'&&QA_SLOW_MOTION)?0.05:Math.max(1,Number(state.speed)||1)};
 pace.factor=pace.sourceMs/targetMs;actor._hvPace=pace;
 try{return await performActionUnpaced(actor,action,target);}finally{if(actor._hvPace===pace)delete actor._hvPace;}
}
window.__HV_ROSTER_PACE={targetMs:action=>action==='ultimate'?2700:900,sourceMs:hvPaceSourceMs,rate:hvPaceRate};

function hvWaitCastEnd(actor,battleId){const p=actor?._hvPace;if(!p||p.castStarted===undefined)return Promise.resolve(state.battleId===battleId);return __hvSkipWait(Math.max(0,p.castStarted+p.targetMs/p.speed-performance.now()),battleId);}
