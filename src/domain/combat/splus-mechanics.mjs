import { SPLUS_HEROES, SPLUS_EXTRA_HEROES, SPLUS_REVIEW_DEFAULTS } from '../hero/splus-catalog.mjs';
import { AUTHORED_EFFECTS } from './authored-effects-registry.mjs';
import { createAuthoredEffects } from './authored-effects.mjs';

export function createSplusCombat(options={}) {
  return createSplusMechanics({...options,catalog:options.catalog||[...SPLUS_HEROES,...SPLUS_EXTRA_HEROES],defaults:SPLUS_REVIEW_DEFAULTS,
    authoredEffects:options.authoredEffects||AUTHORED_EFFECTS,createAuthoredEffects});
}

/** S+ effect owner. No DOM, storage, timers, audio or action scheduler.
 * Browser and tests execute this same factory. Randomness is injected by the
 * existing session RNG; the host owns animation and when a round/action runs.
 */
export function createSplusMechanics(options={}) {
  const catalog=new Map((options.catalog||[]).map(h=>[h.id,h]));
  const defaults={skillCooldown:2,skillCost:25,ultimateCost:60,basicRage:15,duration:2,markDuration:3,skillMultiplier:1.4,singleUltimateMultiplier:2.4,aoeUltimateMultiplier:1.2,...options.defaults};
  const copy=v=>JSON.parse(JSON.stringify(v));
  const units=options.mutate===true?options.units:copy(options.units||[]);
  const events=[],zones=[],pieces=[],shells=[];let round=1,started=false,eventDepth=0,actionSerial=0,currentAction=null,preparedTurn=null;
  const rng=options.rng||(()=>{throw new Error('SPLUS_SEEDED_RNG_REQUIRED');});
  const n=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
  // Combat stat scale: live battles run HP/ATK/DEF ×10 (owner 2026-12-15) so damage reads in thousands.
  // Armor and flat floors divide/multiply by it so a scaled fight plays out like the unscaled one.
  const scaleOf=u=>Math.max(1,n(u?.statScale,1));
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const key=u=>String(u?.sourceId||u?.id||'').replace(/^hero_splus_/,'');
  const unit=id=>typeof id==='object'?id:units.find(u=>u.id===id)||null;
  const def=u=>catalog.get(u?.sourceId||u?.id);
  const rules=(u,slot='passive')=>(slot==='passive'?def(u)?.passive:def(u)?.actions?.[slot])?.rules||{};
  const melee=u=>['guardian','striker','duelist'].includes(def(u)?.role);
  const alive=u=>Boolean(u&&u.hp>0&&!u.dead);
  const bySlot=(a,b)=>a.slot-b.slot||String(a.id).localeCompare(String(b.id),'en');
  const ratio=u=>u.hp/Math.max(1,u.maxHp);
  const friends=u=>units.filter(v=>alive(v)&&v.team===u.team).sort(bySlot);
  const foes=u=>units.filter(v=>alive(v)&&v.team!==u.team).sort(bySlot);
  const front=list=>list.filter(u=>u.slot<3);
  const back=list=>list.filter(u=>u.slot>=3);
  const weakest=list=>list.slice().sort((a,b)=>ratio(a)-ratio(b)||bySlot(a,b));
  const strongest=list=>list.slice().sort((a,b)=>stat(b,'atk')-stat(a,'atk')||bySlot(a,b));
  const tankiest=list=>list.slice().sort((a,b)=>b.maxHp-a.maxHp||bySlot(a,b));
  const near=(a,b)=>Math.abs(a.slot%3-b.slot%3)+Math.abs(Math.floor(a.slot/3)-Math.floor(b.slot/3));
  const adjacent=(target,list)=>list.filter(v=>v!==target&&near(target,v)===1).sort(bySlot);
  const opposite=(actor,list)=>{const first=front(list),column=(first.length?first:list).slice().sort(bySlot);return column.find(v=>v.slot%3===actor.slot%3)||column[0];};
  const weakestBack=list=>weakest(back(list).length?back(list):list)[0];
  // Ảnh Bộ hunts the deepest back-line foe: the column farthest from the
  // attacker's column, ties broken toward the lower slot.
  const farthestFrom=actor=>list=>list.slice().sort((a,b)=>
    Math.abs(b.slot%3-actor.slot%3)-Math.abs(a.slot%3-actor.slot%3)||bySlot(a,b));
  const random=list=>{const result=list.slice();for(let i=result.length-1;i>0;i--){const j=Math.min(i,Math.floor(clamp(rng('splus.targets'),0,0.999999999)*(i+1)));[result[i],result[j]]=[result[j],result[i]];}return result;};
  const hardCC=new Set(['stun','sleep','paralysis','timeFreeze','stasis','fear']);
  const control=new Set([...hardCC,'root','disarm','silence','hardSilence','confusion','entangle','meHoac']);
  const harmful=new Set([...control,'healDown','antiHeal','armorDown','magicArmorDown','attackDown','speedDown','dinhDat','sutHo','matBong','moveSlow','blind','rageSlow','rageBan','shieldBan','buffBan','stealthBan','noExtraTurn','coldSteel','bloodDebt','resinBleed','resinPoison','viperPoison','parasite','ink','burn','poison','bleed','brimstone','thornsDot','wound','damageDown','critDown','resistDown','sealPaw','inkMark','soulRend','cooldownDelay','actionSlow','huyetAn','lechThe','vetTuyet','thachDau','pheHuyetCo']);
  const dots=new Set(['burn','poison','bleed','brimstone','thornsDot','parasite','resinBleed','viperPoison','wound','huyetAn','pheHuyetCo']);
  const isBurn=s=>s.type==='burn'||s.type==='brimstone';
  const active=s=>s.splus===true&&(s.expiresRound==null||s.expiresRound>round)&&(s.charges==null||s.charges>0);
  const statuses=u=>(u?.statuses||[]).filter(active);
  const has=(u,type)=>statuses(u).some(s=>s.type===type);
  const status=(u,type)=>statuses(u).find(s=>s.type===type);
  const power=(u,type)=>Math.max(0,...statuses(u).filter(s=>s.type===type).map(s=>n(s.power)*n(s.stacks,1)));
  const legacyEffects=u=>(u?.statuses||[]).filter(s=>!s.splus);
  const legacyControl=u=>legacyEffects(u).some(s=>['stun','fear','freeze','sleep','paralysis','timeFreeze','stasis'].includes(s.type));
  const legacyStat=(u,name,base)=>base*Math.max(.2,1+legacyEffects(u).reduce((sum,s)=>sum+(s.type===name+'Up'?n(s.power):s.type===name+'Down'?-n(s.power):0),0));
  const passive=u=>alive(u)&&!has(u,'timeFreeze');
  const holders=(u,name,enemy=false)=>(enemy?foes(u):friends(u)).filter(v=>key(v)===name&&passive(v));
  const emit=(type,source,target,extra={})=>{
    const entry={sequence:events.length+1,type,round,actionId:currentAction?.id||null,sourceId:source?.id||null,targetId:target?.id||null,...extra};
    events.push(entry);options.onEvent?.(entry);return entry;
  };
  for(const u of units){
    u.statuses=Array.isArray(u.statuses)?u.statuses:[];u.maxHp=Math.max(1,n(u.maxHp,u.hp||1));
    u.hp=clamp(n(u.hp,u.maxHp),0,u.maxHp);u.energy=clamp(n(u.energy),0,100);u.shield=Math.max(0,n(u.shield));
    u.splus={memory:{},cooldowns:{},lastActRound:0,...u.splus};
  }
  function addStatus(sourceId,targetId,effect={}) {
    const source=unit(sourceId),target=unit(targetId);if(!alive(target))return null;
    const type=String(effect.type||'');if(!type)throw new Error('STATUS_TYPE_REQUIRED');
    if(!harmful.has(type)&&effect.polarity!=='debuff'&&has(target,'buffBan')){emit('buffBlocked',source,target,{effect:type});return null;}
    if(type==='stealth'&&has(target,'stealthBan')){emit('immune',source,target,{effect:type});return null;}
    // Tịnh Mặc Tâm Nhãn: blindfolded, he cannot be blinded or lose accuracy.
    if((type==='blind'||type==='accuracyDown')&&key(target)==='tinh_mac'&&passive(target)){emit('immune',source,target,{effect:type});return null;}
    if(type==='meHoac'&&has(target,'tinhMong')){emit('immune',source,target,{effect:type});return null;}
    if(fx.immune(target,type)){emit('immune',source,target,{effect:type});return null;}
    if(['bleed','resinBleed','thornsDot','wound','huyetAn'].includes(type)&&has(target,'bubble')){emit('immune',source,target,{effect:type});return null;}
    if(control.has(type)){
      if(has(target,'controlImmune')||(hardCC.has(type)&&has(target,'hardControlImmune'))){emit('immune',source,target,{effect:type});return null;}
      const ward=status(target,'ccReflect');
      if(ward&&!effect.reflected&&source&&source.team!==target.team){
        ward.charges--;
        if(rng('splus.control-reflect')<n(ward.chance,.35)){emit('controlReflect',target,source,{effect:type,iconId:ward.iconId});
          return addStatus(target,source,{...effect,reflected:true,sourceHeroId:ward.sourceHeroId,iconId:ward.iconId});}
      }
      const resistance=clamp(n(target.effectResist)+modifiers(target).resist);
      if(resistance>0&&rng('splus.resistance')<resistance){emit('resist',source,target,{effect:type});return null;}
    }
    const same=statuses(target).find(s=>s.type===type&&s.sourceId===(source?.id||null));
    const turns=effect.turns===null?null:Math.max(1,n(effect.turns,defaults.duration));
    const expiresRound=turns==null?null:round+turns+(target.splus.lastActRound===round?1:0);
    const entry={...effect,type,splus:true,polarity:effect.polarity||(harmful.has(type)?'debuff':'buff'),sourceId:source?.id||null,sourceHeroId:effect.sourceHeroId||source?.sourceId||null,iconId:effect.iconId||def(source)?.iconId||null,stacks:Math.min(n(effect.maxStacks,1),n(effect.stacks,1)+(effect.stack?same?.stacks||0:0)),maxStacks:n(effect.maxStacks,1),turns,expiresRound,appliedRound:round,ticksLeft:turns};
    if(same)Object.assign(same,entry);else target.statuses.push(entry);
    if(type==='taunted'||type==='thachDau')remove(target,s=>s!==(same||entry)&&(s.type==='taunted'||s.type==='thachDau'),'challenged-anew'); // the later call wins
    if(type==='stealthBan')remove(target,s=>s.type==='stealth','revealed');
    emit('status',source,target,{effect:type,stacks:entry.stacks,iconId:entry.iconId});return same||entry;
  }
  function remove(targetId,predicate,reason='dispel') {
    const target=unit(targetId);if(!target)return [];
    const removed=target.statuses.filter(s=>s.splus&&predicate(s));
    target.statuses=target.statuses.filter(s=>!removed.includes(s));
    for(const s of removed){if(s.shieldRemaining>0)target.shield=Math.max(0,target.shield-s.shieldRemaining);if(s.bonusHp>0){target.maxHp=Math.max(1,target.maxHp-s.bonusHp);target.hp=Math.min(target.hp,target.maxHp);}// A status may carry a burst that goes off when it runs out — the ice melting deals its stored damage.
      if(reason==='expired'&&n(s.burstOnExpire)>0){const src=unit(s.sourceId)||target;emit('burstOnExpire',src,target,{effect:s.type,amount:n(s.burstOnExpire),iconId:s.iconId||null});damage(src,target,{raw:n(s.burstOnExpire),type:s.burstType||'elemental',action:'passive',secondary:true,noTriggers:true});}
      emit('statusRemove',unit(s.sourceId),target,{effect:s.type,reason,iconId:s.iconId});
      if(s.type==='chiDo'){const mate=unit(s.partnerId);if(mate)remove(mate,x=>x.type==='chiDo'&&x.sourceId===s.sourceId&&x.partnerId===target.id,reason);} // Hồng Tuyến: giải một đầu là cả sợi tuột
      if(s.type==='vetTuyet'&&reason==='expired')tuyetBurst(unit(s.sourceId),target,n(s.stacks,1)); // Tuyết Vô Ngân: the cuts open when their time is up
      // [Mê Hoặc] ran its course: a few rounds of [Tỉnh Mộng] so nobody is charmed turn after turn. A cleanse gives none.
      if(s.type==='meHoac'&&(reason==='charm-done'||reason==='expired')&&alive(target))addStatus(s.sourceId,target,{type:'tinhMong',turns:MI_MA.wakeTurns,polarity:'buff',iconId:'tinhMong'});}
    return removed;
  }
  function cleanse(targetId,count=Infinity,filter=s=>s.polarity==='debuff') {
    let used=0;return remove(targetId,s=>filter(s)&&used++<count,'cleanse');
  }
  // Recovery restores a removed native effect, not a fresh duration or DOT budget.
  function restoreStatus(targetId,snapshot,{force=false}={}) {
    const target=unit(targetId);
    if(!alive(target)||!snapshot?.splus||!snapshot.type)return null;
    if(snapshot.expiresRound!=null&&snapshot.expiresRound<=round)return null;
    if(snapshot.charges!=null&&snapshot.charges<=0)return null;
    const existing=statuses(target).find(s=>s.type===snapshot.type&&s.sourceId===snapshot.sourceId);
    if(existing)return existing;
    const effect={...snapshot};
    if(force){effect.turns=1;effect.power=Math.max(1,Math.round((n(snapshot.power)||1)*.5));}
    const restored=addStatus(unit(snapshot.sourceId),target,effect);
    if(!restored)return null;
    restored.expiresRound=force?Math.min(snapshot.expiresRound??Infinity,round+1):snapshot.expiresRound;
    restored.appliedRound=snapshot.appliedRound;
    restored.ticksLeft=force?Math.min(n(snapshot.ticksLeft,1),1):snapshot.ticksLeft;
    return restored;
  }
  function extendStatus(targetId,entry,maxTurns=3){
    const target=unit(targetId);
    if(!alive(target)||!target.statuses.includes(entry)||!active(entry))return false;
    if(entry.polarity==='buff'&&has(target,'buffBan')){emit('buffBlocked',unit(entry.sourceId),target,{effect:entry.type});return false;}
    if(entry.expiresRound==null)return true;
    const remaining=entry.expiresRound-round,added=Math.max(0,Math.min(1,n(maxTurns,3)-remaining));
    if(added>0){entry.expiresRound+=added;entry.turns=n(entry.turns)+added;if(entry.ticksLeft!=null)entry.ticksLeft=n(entry.ticksLeft)+added;emit('statusExtend',unit(entry.sourceId),target,{effect:entry.type,added,expiresRound:entry.expiresRound});}
    return true;
  }
  function storedDotDamage(targetId,entry){
    const target=unit(targetId);
    return alive(target)&&target.statuses.includes(entry)&&active(entry)&&dots.has(entry.type)?dotAmount(target,entry,Math.max(0,n(entry.ticksLeft))):0;
  }
  const buff=(a,t,type,powerValue=0,turns=defaults.duration,extra={})=>addStatus(a,t,{type,power:powerValue,turns,...extra});
  const mark=(a,t,type,powerValue,extra={})=>buff(a,t,type,powerValue,defaults.markDuration,extra);
  // Brief-declared mechanics (authored-effects.mjs): no-op for heroes without an AUTHORED_EFFECTS entry.
  // createSplusMechanics is serialized into battle.html, so the interpreter and registry come in through options.
  const fx=options.createAuthoredEffects?options.createAuthoredEffects(options.authoredEffects||{},{buff,heal,shield,energy,cleanse,damage,stat,ratio,friends,foes,alive,weakest,emit,rng,key,passive,round:()=>round,has:(u,t)=>has(u,t)})
    :{onAction(){},modifiers(){},immune(){return false;},onKill(){},onHit(){},onReceive(){},onRoundStart(){}};
  // Shared cast API for heroes described by assets/characters/<slug>/hero.json
  // (scripts/authored-hero-install.mjs + src/runtime/authored-hero.js). A new authored
  // hero adds one AUTHORED_KITS entry and one AUTHORED_HIT rule; the runtime resolves each
  // hit on its animation marker through resolveAuthoredImpact, exactly once per target/hit.
  const AUTHORED_KITS={hoa_co:{basic:{hits:2,area:true},ultimate:{hits:4,area:true}},tu_diep_tien:{basic:{hits:3,area:true},ultimate:{hits:1,area:true}},khaos:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}},van_phong:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},nguyet_diep:{basic:{hits:1,area:true},ultimate:{hits:3,area:true}},tinh_mac:{basic:{hits:3,area:false},ultimate:{hits:1,area:true}},lang_van:{basic:{hits:3,area:false},ultimate:{hits:1,area:true}},lang_tieu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},lang_nguyet:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},tieu_linh:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},lang_chan:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},kinh_ho_yeu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},bach_nhan_dong_nhan:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},bich_diep_thuyen_phu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},can_hon_phan_quan:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},cot_luan_thiet_nu:{basic:{hits:1,area:false},ultimate:{hits:5,area:true}},khac_an_lao_tuong:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},mo_bia_kiem_khach:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},mong_diep_lang:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},qua_nhan_khong_mat:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},tam_lo_hong_nu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},tam_ti_lao_mau:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},thach_thai_mau:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},thiet_phien_ke_nu:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}},toa_lien_tu_nu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},toan_ban_thuong_nhan:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},trieu_cot_ba_bong:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},van_tuong_son_nhan:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},xich_nhat_dao_dong:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},ho_lo_thon_thien_dong:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},truc_nhan_vo_cot:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},sa_lau_lao_quy:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},huong_hoa_vo_dau_tang:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},chuc_long_hoa_dong:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},thach_dien_phat_tu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},dang_lung_ngu_nu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},hai_nhan_dong_tu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},chi_dien_hon_su:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},dao_ngau_tuong_quan:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},dinh_ba_hai_tac_cam:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},kho_lau_cham_nu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},chu_tuoc_hoa_than:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},thiet_hac_dao_nhan:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},hoa_nghiet_nu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},trung_co_dong_tu:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},ngu_cot_kiem_co:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},nam_doc_tieu_vu:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},dang_phat_yeu_co:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},kim_o_chien_than:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},thiet_thi_ma_quan:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},thanh_de_xuan_than:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},nghiep_hoa_tu_la:{basic:{hits:1,area:false},ultimate:{hits:6,area:false}},bach_ho_sat_than:{basic:{hits:1,area:false},ultimate:{hits:1,area:false}},hau_tho_dia_mau:{basic:{hits:1,area:false},ultimate:{hits:1,area:true}},hoa_tinh_lan:{basic:{hits:6,area:false},ultimate:{hits:2,area:true}},tho_a:{basic:{hits:3,area:false},ultimate:{hits:5,area:true}},khiet_dan:{basic:{hits:1,area:true},ultimate:{hits:6,area:true}},da_diep:{basic:{hits:2,area:false},ultimate:{hits:6,area:true}},nyx:{basic:{hits:1,area:false},ultimate:{hits:3,area:false}},long_ky_lenh_chu:{basic:{hits:1,area:false},ultimate:{hits:14,area:true}},huyet_anh:{basic:{hits:2,area:false},ultimate:{hits:5,area:false}},mi_ma:{basic:{hits:2,area:false},ultimate:{hits:2,area:true}},ky_nuong:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}},huyen_cam:{basic:{hits:2,area:true},ultimate:{hits:3,area:true}},tuyet_vo_ngan:{basic:{hits:1,area:false},ultimate:{hits:4,area:false}},cu_luc:{basic:{hits:1,area:true},ultimate:{hits:4,area:true}},thanh_nguu:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},tan_nguyet:{basic:{hits:1,area:false},ultimate:{hits:5,area:false}},de_vuong:{basic:{hits:2,area:false},ultimate:{hits:7,area:false}},lang_thach:{basic:{hits:5,area:true},ultimate:{hits:3,area:true}},bach_tuc:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},hoi_khac:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},hong_tuyen:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},ne_phao:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},thuy_luan:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},phong_dien:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}},song_dong:{basic:{hits:1,area:true},ultimate:{hits:3,area:true}},bien_sac:{basic:{hits:2,area:false},ultimate:{hits:6,area:false}},phu_tram:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},lan_vu:{basic:{hits:1,area:false},ultimate:{hits:13,area:true}},kim_tien:{basic:{hits:1,area:false},ultimate:{hits:3,area:false}},phu_dong:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}},tao_quan:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},vong_trieu:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},lim_nuong:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},luu_ly:{basic:{hits:1,area:false},ultimate:{hits:2,area:true}},lao_cu:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},quy_giap:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},diem_nuong:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},bu_nhin:{basic:{hits:1,area:false},ultimate:{hits:5,area:true}},ong_dia:{basic:{hits:1,area:true},ultimate:{hits:2,area:true}},xuyen_son:{basic:{hits:1,area:false},ultimate:{hits:7,area:true}},dong_co:{basic:{hits:1,area:false},ultimate:{hits:3,area:true}},bach_tu:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}},anh_dang:{basic:{hits:1,area:false},ultimate:{hits:4,area:true}}};
  // Da Diep (Ma Nhan): detonation = 12% max HP capped at 1.5x own Cong; then 40% Me Hoac (confusion, 1 turn).
  function daDiepDetonate(actor,target){
    const cap=Math.round(stat(actor,'atk')*1.5);
    const raw=Math.min(Math.round(0.12*target.maxHp),cap);
    remove(target,s=>s.sourceId===actor.id&&(s.type==='maNhan'||s.daDiep===true),'detonate');
    emit('maNhanDetonate',actor,target,{amount:raw});
    damage(actor,target,{raw,type:'true',action:'passive',secondary:true,noTriggers:true});
    if(alive(target)&&rng('splus.da-diep-charm')<0.4){emit('daDiepCharm',actor,target,{effect:'confusion'});addStatus(actor,target,{type:'confusion',turns:1,polarity:'debuff'});}
  }
  // Owner 17/12/2026: "nếu tướng mà ulti đơn thì damage sẽ phải tương đương với ulti toàn đội của tướng khác".
  // Ulti toàn đội gây 200% Công lên MỖI địch còn sống, nên ulti đánh 1 địch gây 200% × số địch còn sống lúc ra đòn
  // (6 địch = 1200%), không bao giờ thấp hơn mức riêng cũ của tướng (280%, Nyx 310%).
  // Owner 17/12/2026 chọn "Trần 600%", rồi 20/12/2026 bỏ trần: tổng ulti đơn phải bằng tổng ulti toàn đội.
  // Owner 20/12/2026: a single-target ult deals in total what a 200% team ult deals across every living enemy (no cap).
  const SOLO_ULT_PER_FOE=2;
  function soloUltPower(actor,base){return Math.max(base,SOLO_ULT_PER_FOE*foes(actor).length);}
  const INK_SET=new Set(['inkMark','speedDown','armorDown']);
  function khaosInk(actor,target){
    mark(actor,target,'inkMark',0,{turns:3,stack:true,maxStacks:3,polarity:'debuff',iconId:'inkMark'});
    buff(actor,target,'speedDown',.15,3,{stack:true,maxStacks:3,inkBound:true});
    buff(actor,target,'armorDown',.10,3,{stack:true,maxStacks:3,inkBound:true});
    const stacks=n(statuses(target).find(s=>s.type==='inkMark'&&s.sourceId===actor.id)?.stacks);
    if(stacks>=3){
      remove(target,s=>INK_SET.has(s.type)&&s.sourceId===actor.id&&(s.type==='inkMark'||s.inkBound),'ink-bind');
      buff(actor,target,'stun',0,null,{remainingTurns:1});emit('inkBind',actor,target);
    }
  }
  // Bach Y Van Phong (owner kit 2026-10-20): Lac Diep Phong Tram / Cuu Tieu Van Loan / Tieu Dao Bat Nhiem.
  function vanPhongSeal(actor,target){
    mark(actor,target,'windSeal',0,{turns:2,polarity:'debuff',iconId:'windSeal'});
    buff(actor,target,'speedDown',.15,2,{windBound:true});
    buff(actor,target,'attackDown',.10,2,{windBound:true});
  }
  function vanPhongCounter(hero,attacker){
    if(!alive(hero)||hero.splus.memory.vpCountering)return;
    const pool=foes(hero);if(!pool.length)return;
    const victim=random(pool)[0];hero.splus.memory.vpCountering=true;
    try{emit('vanPhongCounter',hero,victim,{trigger:attacker?.id||null});damage(hero,victim,{multiplier:.6,action:'passive',type:'elemental',secondary:true,forceHit:true,noTriggers:true});energy(hero,hero,15,'vanPhongDodge');}
    finally{hero.splus.memory.vpCountering=false;}
  }
  // Nguyet Diep (owner kit 2026-10-20): Thua Phong Xuat Hon / Nhan Kiem Hop Nhat / Am Duong Linh Kinh.
  function nguyetDiepMirror(hero){
    const allies=friends(hero).filter(t=>statuses(t).some(s=>s.polarity==='debuff'));
    const ranked=allies.sort((a,b)=>Number(statuses(b).some(s=>control.has(s.type)))-Number(statuses(a).some(s=>control.has(s.type)))||ratio(a)-ratio(b)).slice(0,2);
    for(const t of ranked){
      const removed=cleanse(t,2);
      if(!removed.length)continue;
      buff(hero,t,'evasionUp',.15,1,{iconId:'linhKinh'});heal(hero,t,stat(hero,'atk')*.3);
      emit('linhKinh',hero,t,{removed:removed.map(x=>x.type)});
    }
  }
  // Tinh Mac (owner kit 2026-10-21): Tram Nghiep Doan Hon / Pha An Hoang Tuyen Dao Vuc / Tam Nhan Tinh Hon.
  // U Hon: +1 stack (max 5) the first time an enemy drops to 70% HP, and again when it dies.
  function tinhMacSoul(target,before){
    if(!target||!target.maxHp)return;
    const mem=target.splus.memory,crossed=!mem.uHonCrossed&&before/target.maxHp>.7&&target.hp/target.maxHp<=.7,died=!mem.uHonDied&&!alive(target);
    if(!crossed&&!died)return;
    const reapers=holders(target,'tinh_mac',true);if(!reapers.length)return;
    if(crossed)mem.uHonCrossed=true;if(died)mem.uHonDied=true;
    const gain=Number(crossed)+Number(died);
    for(const h of reapers){
      const before=Math.min(5,n(h.splus.memory.uHon)),after=Math.min(5,before+gain);if(after===before)continue;
      h.splus.memory.uHon=after;emit('uHon',h,target,{stacks:after});
    }
  }
  function damageDealtBy(u){let sum=0;for(const ev of events)if(ev.type==='damage'&&ev.sourceId===u.id)sum+=n(ev.amount);return sum;}
  // Bạch Hổ Sát Thần — "Bản năng săn mồi" + "Hổ Ấn" (owner 24/11/2026 09:06 chọn cả hai).
  // Săn mồi: Basic và Tuyệt kỹ luôn nhắm địch còn % máu thấp nhất (authoredTargets), mặc kệ chiến thuật đội.
  //          Mục tiêu dưới preyHp máu nhận thêm preyBonus sát thương. Hạ gục -> vồ con mồi kế 1 đòn thường (1 lần/hành động).
  // Hổ Ấn:   Basic (và cú vồ) để 1 vết vuốt, tối đa maxMarks. Tuyệt kỹ tiêu hết vết: nổ thêm burstPerMark x số vết.
  // Con số là đề xuất chưa cân bằng — chỉnh ở đây.
  // Owner 22/12/2026 ("Làm cả phương án" cân bằng toàn bộ tướng): Linh Đồng's ultimate hits each enemy for 200%, the same as every other team ultimate (was 120%).
  const LINH_DONG_ULT=2;
  const BACH_HO={preyHp:.30,preyBonus:.25,pounce:1.1,maxMarks:3,markTurns:3,burstPerMark:.40};
  function bachHoMarks(target){
    const m=target?.splus?.memory;if(!m)return 0;
    if(n(m.hoAnRound)&&round-n(m.hoAnRound)>=BACH_HO.markTurns){m.hoAn=0;return 0;}
    return Math.min(BACH_HO.maxMarks,Math.max(0,n(m.hoAn)));
  }
  function bachHoAddMark(source,target){
    if(!alive(target))return 0;
    const stacks=Math.min(BACH_HO.maxMarks,bachHoMarks(target)+1);
    target.splus.memory.hoAn=stacks;target.splus.memory.hoAnRound=round;target.splus.memory.hoAnSourceId=source.id;
    emit('hoAn',source,target,{stacks});
    return stacks;
  }
  function bachHoStrike(actor,target,power,action,extra={}){
    const prey=ratio(target)<BACH_HO.preyHp;
    if(prey)emit('preyHunt',actor,target,{action});
    return damage(actor,target,{multiplier:power*(prey?1+BACH_HO.preyBonus:1),action,type:'elemental',...extra});
  }
  function bachHoPounce(actor,cast,victim){
    if(cast.pounced||alive(victim)||!alive(actor))return;
    cast.pounced=true;
    const next=weakest(foes(actor).filter(u=>!has(u,'stealth')))[0];if(!next)return;
    emit('pounce',actor,next,{fromId:victim.id});
    bachHoStrike(actor,next,BACH_HO.pounce,'basic',{secondary:true});
    if(alive(next))bachHoAddMark(actor,next);
  }
  // Tử Điệp Tiên (chủ dự án duyệt bộ chiêu 22/12/2026: "thuần buff máu luôn", đánh thường và tuyệt kỹ đều hồi máu). Số của
  // tướng nằm cả ở đây:
  //   basic      % Công hồi cho 3 đồng đội ít % máu nhất, theo thứ tự bướm chuyền; perch: bướm đậu lại, trúng đòn thì hồi thêm.
  //   ult        % Công hồi cho cả đội khi kén nở; revive: người gục đầu tiên trong reviveTurns hiệp sống lại với % máu tối đa.
  //   overheal   nội tại: máu hồi dư thành máu tối đa cộng thêm, trần theo % máu tối đa gốc.
  //   solo       không còn đồng đội nào thì đánh thường quay sang đánh địch, để trận không kẹt.
  const TU_DIEP={basic:[.45,.30,.20],perch:.15,perchTurns:2,ult:.80,revive:.25,reviveTurns:2,overheal:.15,overhealTurns:2,solo:1};
  function tuDiepOverheal(actor,target,spill){
    const held=statuses(target).find(s=>s.type==='phanDiep'),bonus=n(held?.bonusHp);
    const add=Math.min(Math.round((target.maxHp-bonus)*TU_DIEP.overheal)-bonus,Math.round(spill));
    if(add<=0&&!held)return 0;
    const entry=buff(held?unit(held.sourceId):actor,target,'phanDiep',0,TU_DIEP.overhealTurns,{bonusHp:bonus+Math.max(0,add),iconId:'phanDiep'});
    if(!entry||add<=0)return 0;
    target.maxHp+=add;target.hp+=add;return add;
  }
  function tuDiepPerch(target){
    const s=status(target,'diepLac');if(!s)return;
    const actor=unit(s.sourceId);remove(target,x=>x===s,'bloom');
    emit('diepTan',actor,target);heal(actor,target,stat(actor,'atk')*TU_DIEP.perch);
  }
  // Điệp Kén: người gục đầu tiên của đội hóa kén rồi sống lại; các kén còn lại tan. Trong kén không nhận thêm đòn của chính
  // hành động vừa hạ gục mình.
  function tuDiepRevive(target){
    const ken=status(target,'diepKen');if(!ken)return false;
    const actor=unit(ken.sourceId),before=target.hp;
    for(const u of units)if(u.team===target.team)remove(u,s=>s.type==='diepKen','cocoon-used');
    target.hp=Math.max(1,Math.round(target.maxHp*TU_DIEP.revive));target.splus.memory.kenAction=currentAction?.id||null;
    emit('kenHoiSinh',actor,target);emit('heal',actor,target,{amount:target.hp-Math.max(0,before),requested:target.hp,blocked:0,iconId:def(actor)?.iconId||null});
    return true;
  }
  // Huyết Ảnh (thiết kế chủ dự án 22/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic     mỗi nhát của Song Ảnh Đoạt Mệnh (2 nhát), nhát thứ hai đặt Huyết Ấn.
  //   ultShares tỉ lệ 4 nhát song kiếm và nhát kết liễu trong tổng tuyệt kỹ (thiết kế 65/65/65/65/220). Tổng theo luật
  //             tuyệt kỹ đánh đơn: 200% Công × số địch còn sống (soloUltPower), sàn ultFloor như các tướng đánh đơn khác.
  //   preyHp/preyBonus  địch dưới ngưỡng máu này nhận thêm sát thương từ tuyệt kỹ.
  //   bleed     Huyết Ấn rút % máu tối đa mỗi hiệp, không quá bleedCapAtk × Công (để trùm nhiều máu không mất máu quá nhanh).
  //   killRage  nội tại: hạ địch đang mang Huyết Ấn (kể cả chết vì rút máu) thì hồi nộ.
  const HUYET_ANH={basic:.70,ultShares:[65,65,65,65,220],ultFloor:2.8,preyHp:.30,preyBonus:.25,bleed:.05,bleedCapAtk:1,bleedTurns:2,killRage:20};
  function huyetAnhMark(actor,target){
    if(!alive(target))return;
    addStatus(actor,target,{type:'huyetAn',turns:HUYET_ANH.bleedTurns,polarity:'debuff',iconId:'huyetAn',
      rawPerTick:Math.round(Math.min(target.maxHp*HUYET_ANH.bleed,stat(actor,'atk')*HUYET_ANH.bleedCapAtk))});
  }
  // Hoả Cơ (tướng của chủ dự án 25/12/2026; bộ chiêu em tự đề xuất theo clip). Mọi con số của tướng nằm ở đây:
  //   basic      mỗi loạt lửa của Song Nòng Phún Hỏa (2 loạt), xuyên cả hàng ngang; loạt hai làm địch bén lửa.
  //   burn/ultBurn  thiêu đốt mỗi lượt theo % Công, burnTurns lượt.
  //   ultShares  4 nhịp tuyệt kỹ (sóng lửa, hai đợt mưa đạn lửa, quả lớn nổ), tổng 200% Công lên mỗi địch như các tướng đánh lan.
  //   heatMax/heatAtk/heatBlast  nội tại Áp Nhiệt: số tầng tối đa, % Công mỗi tầng, và phần cộng cho cú nổ cuối mỗi tầng xả ra.
  const HOA_CO={basic:.50,burn:.15,ultBurn:.20,burnTurns:2,ultShares:[.45,.35,.35,.85],heatMax:5,heatAtk:.03,heatBlast:.06};
  const hoaCoHeat=u=>n(statuses(u).find(s=>s.type==='nhietAp')?.stacks);
  const hoaCoStoke=u=>{if(alive(u)&&passive(u))buff(u,u,'nhietAp',0,null,{stack:true,maxStacks:HOA_CO.heatMax,iconId:'nhietAp'});};
  // Mị Ma (Mộc SSR, pháp sư mê hoặc, chủ dự án gửi clip 24/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic        % Công mỗi nhát roi (2 nhát); drain: phần sát thương roi hút thành máu của nàng.
  //   basicCharm   xác suất nhát roi thứ hai đặt [Mê Hoặc].
  //   ult          % Công lên MỖI địch: tim vỡ lao vào, rồi hoa tim nở nổ lần cuối. Cộng lại đúng 200% như mọi tuyệt kỹ toàn đội.
  //   ultCharm     số địch nhiều Công nhất bị [Mê Hoặc] ở lần nổ cuối.
  //   lonely       kẻ bị mê hoặc mà không còn đồng đội thì đòn đánh vào phe nàng chỉ còn ngần này sát thương.
  //   feast        nội tại: % sát thương kẻ bị mê hoặc gây cho đồng đội hắn chuyển thành máu nàng (trần feastCapAtk × Công) và nộ, một lần mỗi hành động.
  //   wakeTurns    [Tỉnh Mộng]: số hiệp miễn [Mê Hoặc] sau khi tỉnh.
  // [Mê Hoặc] (status meHoac): lượt kế tiếp không dùng được tuyệt kỹ, phải đánh thường vào đồng đội đứng gần nhất.
  // Đi qua canUse() và targets() nên người chơi, tự động và mọi kiểu đòn đều theo một luật.
  const MI_MA={basic:[.45,.65],drain:.30,basicCharm:.25,ult:[1.40,.60],ultCharm:2,charmTurns:1,wakeTurns:2,lonely:.5,feast:.5,feastCapAtk:1,feastRage:15};
  function miMaCharm(actor,target){
    if(!alive(target))return;
    addStatus(actor,target,{type:'meHoac',turns:MI_MA.charmTurns,polarity:'debuff',iconId:'meHoac'});
  }
  /** Who a charmed unit is made to strike: its nearest living teammate (null when it stands alone). */
  function charmVictim(actor){return friends(actor).filter(u=>u!==actor).sort((a,b)=>near(actor,a)-near(actor,b)||bySlot(a,b))[0]||null;}
  function miMaFeast(source,dealt){
    const charm=status(source,'meHoac'),hero=unit(charm?.sourceId);
    if(!charm||!(dealt>0)||!alive(hero)||key(hero)!=='mi_ma'||!passive(hero)||hero.team===source.team)return;
    const room=stat(hero,'atk')*MI_MA.feastCapAtk-n(charm.fed),gain=Math.min(room,dealt*MI_MA.feast);
    if(gain>0){charm.fed=n(charm.fed)+gain;heal(hero,hero,gain);}
    if(!charm.raged){charm.raged=true;energy(hero,hero,MI_MA.feastRage,'mi-cot');emit('miCot',hero,source,{});}
  }
  // Thiên Cục Kỳ Nương (Thủy SSR, pháp sư, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic       % Công của quân cờ búng ra.
  //   pieceMax / pieceTurns / pieceBonus   nội tại: số [Quân Cờ] tối đa trên bàn, số hiệp còn lại, % sát thương kẻ đứng trên ô đó chịu thêm.
  //   wave        tuyệt kỹ, % Công lên MỖI địch: hai quân rơi xuống đổi chỗ, rồi sông tràn. Cộng lại 100%.
  //   mate        chiếu tướng, % Công × số địch lúc ra chiêu, dồn vào địch còn % máu thấp nhất: ép góc, rồi chốt hạ. Cộng lại 100%.
  //   offBalance / offBalanceTurns   [Lệch Thế]: % sát thương chịu thêm và số hiệp.
  // Tổng = 200% × số địch, bằng một tuyệt kỹ toàn đội (luật cân bằng của chủ dự án).
  const KY_NUONG={basic:1,pieceMax:3,pieceTurns:3,pieceBonus:.10,wave:[.25,.75],mate:[.70,.30],offBalance:.15,offBalanceTurns:2};
  const pieceOn=u=>pieces.some(p=>p.team===u.team&&p.slot===u.slot&&p.expiresRound>round);
  /** [Quân Cờ] belongs to the square: whoever stands there wears the mark, whoever leaves drops it. */
  function syncPieces(){
    for(const target of units){
      const p=alive(target)&&pieces.find(p=>p.team===target.team&&p.slot===target.slot&&p.expiresRound>round);
      remove(target,s=>s.type==='quanCo'&&(!p||s.sourceId!==p.sourceId||s.expiresRound!==p.expiresRound),'left-zone');
      if(p&&!has(target,'quanCo')){const s=addStatus(p.sourceId,target,{type:'quanCo',power:KY_NUONG.pieceBonus,turns:KY_NUONG.pieceTurns,polarity:'debuff',iconId:'quanCo'});if(s)s.expiresRound=p.expiresRound;}
    }
  }
  function placePiece(actor,target){
    const old=pieces.findIndex(p=>p.team===target.team&&p.slot===target.slot);if(old>=0)pieces.splice(old,1);
    pieces.push({team:target.team,slot:target.slot,sourceId:actor.id,expiresRound:round+KY_NUONG.pieceTurns});
    const mine=pieces.filter(p=>p.sourceId===actor.id);if(mine.length>KY_NUONG.pieceMax)pieces.splice(pieces.indexOf(mine[0]),1);
    syncPieces();
  }
  /** Who the ultimate moves: the back-row foe with the most ATK and the front-row foe with the most max HP. `swap` is false when either is held in place. */
  function kyNuongPlan(targetIds){
    const list=targetIds.map(unit).filter(alive),rear=strongest(back(list))[0],lead=tankiest(front(list))[0],swap=!!(rear&&lead&&canMove(rear)&&canMove(lead));
    return {rear:rear?.id||null,lead:lead?.id||null,swap,foes:list.length,from:rear?rear.slot:null,to:lead?lead.slot:null,prey:null};
  }
  function kyNuongPrey(cast){const g=cast.kyNuong;if(!alive(unit(g.prey)))g.prey=weakest(cast.targets.map(unit).filter(alive))[0]?.id||null;return g.prey;}
  function kyNuongClose(actor,cast){
    const g=cast.kyNuong,top=strongest(cast.targets.map(unit).filter(alive))[0];
    for(const t of g.swap?[unit(g.rear),unit(g.lead)]:[top])if(alive(t))buff(actor,t,'lechThe',KY_NUONG.offBalance,KY_NUONG.offBalanceTurns,{polarity:'debuff',iconId:'lechThe'});
  }
  // Huyền Cầm Vô Mục (Kim SSR, hỗ trợ, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic / echo   % Công của làn âm lên địch đối diện, và của tiếng vọng bật sang địch đứng gần nhất.
  //   notes          nội tại: số [Âm] để dây đàn tự ngân; mỗi lượt của một người trong đội (kể cả nhạc sư) là một [Âm].
  //   ring / ringRage  dây tự ngân: % Công lên mỗi địch, và nộ cho người góp [Âm] cuối.
  //   ult            ba nhịp trầm, bổng, dứt của tuyệt kỹ, % Công lên MỖI địch. Cộng lại 100%.
  //   strings / string  [Dây Căng] để lại sau tuyệt kỹ: số lần dây chém và % Công mỗi lần lên mỗi địch.
  // ult + strings × string = 200% lên mỗi địch, bằng một tuyệt kỹ toàn đội (luật cân bằng của chủ dự án).
  const HUYEN_CAM={basic:.80,echo:.30,notes:7,ring:.25,ringRage:15,ult:[.25,.25,.50],strings:5,string:.20};
  const huyenCamOf=u=>u.splus.memory.huyenCam??={am:0,day:0};
  /** Every living foe takes `multiplier` × ATK from the strings: no counter, no life steal, never missed. */
  function huyenCamCut(hero,multiplier,type){for(const t of foes(hero)){if(!alive(t))continue;emit(type,hero,t,{});damage(hero,t,{multiplier,action:'ultimate',type:'elemental',secondary:true,noTriggers:true});}}
  /** Someone in the team has just finished an action: the tight strings answer a teammate, then the count goes up by one. */
  function huyenCamHear(actor){
    if(!alive(actor))return;
    for(const hero of holders(actor,'huyen_cam')){
      if(!foes(hero).length)return;const m=huyenCamOf(hero);
      if(hero!==actor&&m.day>0){m.day--;emit('huyenCamRung',actor,hero,{left:m.day});huyenCamCut(hero,HUYEN_CAM.string,'huyenCamDay');}
      if(++m.am<HUYEN_CAM.notes)continue;
      m.am=0;emit('huyenCamNgan',actor,hero,{});huyenCamCut(hero,HUYEN_CAM.ring,'huyenCamVong');energy(hero,actor,HUYEN_CAM.ringRage,'huyen-cam');
    }
  }
  // Tuyết Vô Ngân (Thủy SSR, sát thủ, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic      % Công gây ngay khi lướt qua.
  //   mark / markMax / markTurns   nội tại [Vết Tuyết]: % Công mỗi vết gây ra lúc mở, số vết tối đa (đủ thì mở ngay), số hiệp giữ (có vết mới thì tính lại).
  //   chain      từ 2 vết mở cùng lúc trở lên, mỗi vết mạnh thêm ngần này.
  //   ultShares / ultFloor   ba vệt lao xuyên rồi cú tuyết mở, chia theo tỉ lệ; tổng 200% Công × số địch còn sống, sàn ultFloor (soloUltPower).
  // Vết mở khi địch dùng xong tuyệt kỹ, khi đủ vết, khi hết hiệp, hoặc cùng cú cuối tuyệt kỹ của hắn. Hắn gục thì vết vẫn còn.
  const TUYET={basic:.40,mark:.90,markMax:3,markTurns:2,chain:.15,ultShares:[15,15,15,55],ultFloor:2.8};
  const tuyetMarks=(target,source)=>statuses(target).filter(s=>s.type==='vetTuyet'&&(!source||s.sourceId===source.id));
  const tuyetCount=(actor,target)=>n(tuyetMarks(target,actor)[0]?.stacks);
  function tuyetBurst(source,target,count){
    if(!source||!(count>0)||!alive(target))return;
    emit('tuyetKhai',source,target,{stacks:count});
    for(let i=0;i<count&&alive(target);i++)damage(source,target,{multiplier:TUYET.mark*(count>1?1+TUYET.chain:1),action:'passive',type:'elemental',secondary:true,noTriggers:true,forceHit:true});
  }
  /** Every [Vết Tuyết] on `target` (or only those of `source`) opens at once. */
  function tuyetOpen(target,source){for(const s of alive(target)?tuyetMarks(target,source):[]){const from=unit(s.sourceId),count=n(s.stacks,1);remove(target,x=>x===s,'detonate');tuyetBurst(from,target,count);}}
  function tuyetMark(actor,target){
    if(!alive(target)||!passive(actor))return;
    buff(actor,target,'vetTuyet',0,TUYET.markTurns,{stack:true,maxStacks:TUYET.markMax,polarity:'debuff',iconId:'vetTuyet'});
    if(tuyetCount(actor,target)>=TUYET.markMax)tuyetOpen(target,actor);
  }
  // Cự Lực Đô Vật (Thổ SSR, đột kích, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic / solo      % Công lên mỗi kẻ khi quăng người vào người; chỉ còn một địch thì quật tại chỗ.
  //   heft / heftCap    kẻ bị đập nhận thêm chừng này máu tối đa của kẻ bị quăng, trần tính theo % Công.
  //   offBalance(Turns) kẻ bị ông dùng làm vũ khí mang [Lệch Thế] (trạng thái dùng chung với Kỳ Nương).
  //   resist            kháng khống chế; ông cũng không bị dời khỏi ô (canMove).
  //   ult               ba vòng quét rồi cú rơi chồng, tổng 200% Công mỗi địch; armor(Turns) giảm Giáp sau cú cuối.
  const CU_LUC={basic:.65,solo:1.30,heft:.03,heftCap:.60,offBalance:.15,offBalanceTurns:1,resist:.30,ult:[.30,.30,.30,1.10],armor:.20,armorTurns:2};
  const cuLucTrip=(actor,target)=>{if(alive(target)&&passive(actor))buff(actor,target,'lechThe',CU_LUC.offBalance,CU_LUC.offBalanceTurns,{polarity:'debuff',iconId:'lechThe'});};
  // Thanh Ngưu Mục Đồng (Thổ SSR, hồi máu, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic      % Công lên địch đối diện; gieo [Mạ] cho đồng đội ít % máu nhất chưa có.
  //   grow       [Mạ] lớn qua các hiệp: đầu mỗi hiệp hồi ngần này % Công (tính theo Công lúc gieo), hết danh sách thì lúa tàn.
  //   low / reap nội tại Gặt Non: người mang lúa tụt dưới low máu thì gặt sớm, hồi ngay phần reap của những gì còn lại.
  //   ult / sow  tuyệt kỹ: % Công hồi cho cả đội; lúa của ai còn thì chín ngay (hồi nốt phần còn lại), rồi gieo lại cho sow người ít % máu nhất.
  // Mỗi người mang nhiều nhất 1 [Mạ]. `stacks` là lứa lúa: 1 mầm, 2 xanh, 3 vàng.
  const THANH_NGUU={basic:.60,grow:[.15,.30,.60],low:.30,reap:.50,ult:.60,sow:2};
  const maOf=u=>statuses(u).find(s=>s.type==='ma');
  const maLeft=s=>n(s.seed)*THANH_NGUU.grow.slice(n(s.stacks,1)-1).reduce((a,b)=>a+b,0);
  function maSow(actor,target){
    if(!alive(target)||maOf(target))return;
    const s=addStatus(actor,target,{type:'ma',turns:null,polarity:'buff',stacks:1,maxStacks:THANH_NGUU.grow.length,seed:stat(actor,'atk'),iconId:'ma'});
    if(s)emit('maGieo',actor,target,{});
  }
  /** The rice is cut: `share` of everything it still held goes to whoever carries it. */
  function maCut(target,share,type){
    const s=alive(target)&&maOf(target);if(!s)return;
    const source=unit(s.sourceId),amount=maLeft(s)*share;remove(target,x=>x===s,'reaped');
    emit(type,source,target,{});heal(source,target,amount);
  }
  function maGrow(target){
    const s=maOf(target);if(!s)return;
    const source=unit(s.sourceId),stage=n(s.stacks,1);
    if(stage>=THANH_NGUU.grow.length)remove(target,x=>x===s,'ticks-complete');else s.stacks=stage+1;
    emit(stage>=THANH_NGUU.grow.length?'maGat':'maLon',source,target,{stage});heal(source,target,n(s.seed)*THANH_NGUU.grow[stage-1]);
  }
  /** Gặt Non: the carrier has just dropped below the line. */
  function maEarly(target){const s=maOf(target),source=unit(s?.sourceId);if(s&&passive(source)&&target.hp<target.maxHp*THANH_NGUU.low)maCut(target,THANH_NGUU.reap,'gatNon');}
  // Tàn Nguyệt (Kim SSR, sát thủ theo trăng, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   phases                 Tuần Trăng: mỗi hiệp một pha, ba hiệp một vòng, tính theo số hiệp nên không ai xóa được; trạng thái trên người chỉ để hai bên nhìn thấy.
  //   dodge                  Trăng Khuyết: né thêm chừng này. Bán Nguyệt: đánh thường nhắm hàng sau. Trăng Tròn: đánh thường chắc chắn chí mạng.
  //   basic                  % Công của đòn thường.
  //   ultShares / ultFloor   bốn nhát rồi cú bổ, chia theo tỉ lệ; tổng 200% Công × số địch còn sống, sàn ultFloor (soloUltPower).
  //   fullArmor(Turns)       tuyệt kỹ ra đúng Trăng Tròn: mục tiêu giảm Giáp sau cú bổ.
  const TAN_NGUYET={phases:['trangKhuyet','banNguyet','trangTron'],dodge:.25,basic:1.25,ultShares:[12,12,12,12,52],ultFloor:2.8,fullArmor:.25,fullArmorTurns:2};
  const moonPhase=()=>Math.max(0,round-1)%TAN_NGUYET.phases.length;
  function moonShow(actor){
    const type=TAN_NGUYET.phases[moonPhase()];remove(actor,s=>TAN_NGUYET.phases.includes(s.type),'moon-turn');
    if(alive(actor))addStatus(actor,actor,{type,turns:null,polarity:'mark',iconId:type});
  }
  // Dế Vương Thiết Cước (Mộc SSR, đột kích, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic      % Công mỗi cú đá của Tung Càng Thách Đấu (2 cú), cú sau đặt [Thách Đấu].
  //   duelTurns  số hiệp của [Thách Đấu]; guard: sát thương của kẻ ngoài sới lên chàng giảm ngần này.
  //   ultShares  tỉ lệ 6 cú liên hoàn và cú quyết định trong tổng tuyệt kỹ. Tổng theo luật tuyệt kỹ đánh đơn: 200% Công ×
  //              số địch còn sống (soloUltPower), sàn ultFloor như các tướng đánh đơn khác.
  //   winRage / winAtk / winMax  nội tại Gáy Thắng: nộ và % Công khi kẻ đang bị [Thách Đấu] gục, và số lần cộng Công tối đa.
  // [Thách Đấu] (status thachDau trên địch, sourceId là Dế Vương): hai bên chỉ đánh được nhau. Tuyệt kỹ đánh lan của kẻ bị
  // khóa cũng chỉ trúng chàng. Đi qua targets() và damage() nên người chơi, tự động và mọi kiểu đòn đều theo một luật.
  const DE_VUONG={basic:.55,duelTurns:1,guard:.25,ultShares:[8,8,8,8,8,8,52],ultFloor:2.8,winRage:25,winAtk:.10,winMax:3};
  /** The foe this hero has locked in his ring, or the hero who locked this foe. Null outside a duel. */
  const duelFoe=u=>key(u)==='de_vuong'?foes(u).find(t=>statuses(t).some(s=>s.type==='thachDau'&&s.sourceId===u.id))||null:null;
  const duelHero=u=>{const h=unit(status(u,'thachDau')?.sourceId);return alive(h)&&h.team!==u.team?h:null;};
  function duelStart(actor,target){
    if(!alive(target)||!alive(actor)||target.team===actor.team)return;
    const held=statuses(target).find(s=>s.type==='thachDau'&&s.sourceId===actor.id);
    if(buff(actor,target,'thachDau',0,DE_VUONG.duelTurns,{polarity:'debuff',iconId:'thachDau'})&&!held)emit('thachDau',actor,target,{});
  }
  function duelEnd(target){
    for(const s of (target.statuses||[]).filter(s=>s.type==='thachDau'&&active(s))){
      const hero=unit(s.sourceId);if(!alive(hero)||!passive(hero))continue;
      energy(hero,hero,DE_VUONG.winRage,'gay-thang');buff(hero,hero,'gayThang',DE_VUONG.winAtk,null,{stack:true,maxStacks:DE_VUONG.winMax,iconId:'gayThang'});emit('gayThang',hero,target,{});
    }
    if(key(target)==='de_vuong')for(const u of units)remove(u,s=>s.type==='thachDau'&&s.sourceId===target.id,'duel-over');
  }
  // Lãng Thạch (Thủy SSR, xạ thủ, ý tưởng chủ dự án duyệt 27/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   skip          % Công của từng nhịp nảy: cú vung đĩa đá, rồi viên đá con nảy sang kẻ đứng gần nhất. Hai nhịp cuối chỉ có khi đủ đà.
  //   base / every  số nhịp của một đòn thường; cứ `every` đòn thường thì đòn kế tiếp nảy đủ mọi nhịp (nội tại Ba Nhịp Lên Tay).
  //   ult           hai lượt lướt qua đội địch rồi mọi vòng sóng khép lại, % Công lên MỖI địch. Cộng lại 200%.
  //   slow(Turns)   kẻ trúng từ 2 nhịp trong cùng một lượt bị giảm Tốc.
  const LANG_THACH={skip:[.30,.40,.55,.55,.55],base:3,every:3,ult:[.55,.55,.90],slow:.15,slowTurns:1};
  const langThachBeat=u=>n(u.splus.memory.langThach);
  const langThachSkips=u=>passive(u)&&langThachBeat(u)>=LANG_THACH.every?LANG_THACH.skip.length:LANG_THACH.base;
  /** Đường đá: kẻ đối diện trước, rồi luôn nảy sang kẻ chưa trúng đứng gần nhất. Hết người thì quay lại từ đầu. */
  function langThachPath(actor,list,first){
    const rest=list.filter(t=>t!==first),path=[first];
    while(rest.length&&path.length<LANG_THACH.skip.length){const from=path[path.length-1];rest.sort((a,b)=>near(from,a)-near(from,b)||bySlot(a,b));path.push(rest.shift());}
    return path;
  }
  // Bách Túc Miêu Nương (Mộc SSR, chuyên độc, chủ dự án chọn mẫu 2 ngày 27/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   poison / turns / stacks  Phệ Huyết Cổ: mỗi tầng mất chừng này % Công mỗi hiệp, kéo dài turns hiệp, tối đa stacks tầng.
  //   bite / biteCap           nội tại: kẻ đang dính cổ mà được hồi máu thì không hồi, mất lại bite phần lượng hồi, mỗi lần không quá biteCap máu tối đa và không tự giết.
  //   basic                    % Công của đòn thường, kèm 1 tầng cổ.
  //   ultWrap / ultYank        roi quấn cả đội địch (kèm 1 tầng cổ) rồi giật: mọi tầng cổ nổ hết phần độc còn lại.
  const BACH_TUC={poison:.25,turns:2,stacks:3,bite:.5,biteCap:.06,basic:1.1,ultWrap:.4,ultYank:1.1};
  const gu=(actor,target)=>buff(actor,target,'pheHuyetCo',0,BACH_TUC.turns,{rawPerTick:stat(actor,'atk')*BACH_TUC.poison,stack:true,maxStacks:BACH_TUC.stacks});
  const guOn=target=>statuses(target).find(s=>s.type==='pheHuyetCo');
  function guBite(target,amount){
    const co=guOn(target),loss=Math.min(Math.round(amount*BACH_TUC.bite),Math.round(target.maxHp*BACH_TUC.biteCap),target.hp-1);
    emit('healTurned',unit(co.sourceId)||null,target,{amount:Math.max(0,loss),requested:amount});
    if(loss>0)damage(unit(co.sourceId)||target,target,{raw:loss,type:'true',secondary:true,noTriggers:true,bypassShield:true});
    return 0;
  }
  // Hồi Khắc Tiên Sinh (Kim SSR, hồi máu, bộ chiêu chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   share        phần máu đã mất được trả lại, so với lúc đầu hiệp trước (hiệp 1 thì so với đầu trận).
  //   basic / ult  mức [thấp nhất, cao nhất] theo % Công cho mỗi người: thấp nhất để lượt của ông không bao giờ trống, cao nhất để không xóa sạch một tuyệt kỹ.
  //   haste(Turns) nội tại Nhớ Từng Khắc: ai đầu hiệp này không ít máu hơn đầu hiệp trước thì thêm Tốc.
  // khacBook ghi máu cả sân ở đầu hai hiệp gần nhất: [hiệp trước, hiệp này]. Không phải trạng thái nên không ai xóa được.
  const HOI_KHAC={share:.60,basic:[.40,1.30],ult:[.50,1.50],haste:.10,hasteTurns:1};
  let khacBook=[null,null];
  const khacWrite=()=>{khacBook=[khacBook[1],new Map(units.map(u=>[u.id,alive(u)?u.hp:0]))];};
  /** HP this unit has lost since the start of the previous round (0 when it stands as high as it did). */
  const khacLost=u=>Math.max(0,n((khacBook[0]||khacBook[1])?.get(u.id),u.hp)-u.hp);
  function khacHeal(actor,target,[low,high]){const atk=stat(actor,'atk');return heal(actor,target,Math.min(atk*high,Math.max(atk*low,khacLost(target)*HOI_KHAC.share)));}
  // Thủy Luân Sơn Nữ (Thủy SSR, hồi máu, ý tưởng chủ dự án duyệt 27/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   scoop / above   múc chừng này máu tối đa của đồng đội khỏe nhất; chỉ múc của người còn trên mức `above` và khỏe hơn người nhận.
  //   pour / cap      đổ gấp `pour` lần lượng đã múc, nhiều nhất cap% Công. Không múc được ai, hoặc múc ít quá, thì guồng tự bù tới own% Công.
  //   level / ult     tuyệt kỹ đưa % máu cả đội về mức trung bình, không ai mất quá level máu tối đa; nhịp sau cả đội hồi ult% Công.
  //   gap / trickle   nội tại Nước Chảy Chỗ Trũng: đầu hiệp, khỏe nhất và yếu nhất chênh quá gap thì người yếu nhất hồi trickle% Công.
  // Máu bị múc hay bị san là trừ thẳng, KHÔNG phải sát thương: không kích nội tại, không vỡ khiên, không làm ai gục.
  const THUY_LUAN={scoop:.08,above:.50,pour:2,cap:1.70,own:1.00,level:.20,ult:1.00,gap:.30,trickle:.50};
  function thuyLuanTake(actor,target,amount){const lost=Math.min(Math.round(amount),target.hp-1);if(!(lost>0))return 0;target.hp-=lost;emit('mucNuoc',actor,target,{amount:lost});return lost;}
  function thuyLuanPour(actor,target){
    const atk=stat(actor,'atk'),giver=weakest(friends(actor).filter(u=>u!==target)).reverse().find(u=>ratio(u)>THUY_LUAN.above&&ratio(u)>ratio(target));
    const took=giver?thuyLuanTake(actor,giver,Math.min(giver.maxHp*THUY_LUAN.scoop,Math.min(atk*THUY_LUAN.cap,target.maxHp-target.hp)/THUY_LUAN.pour)):0;
    heal(actor,target,Math.max(atk*THUY_LUAN.own,took*THUY_LUAN.pour));
  }
  function thuyLuanLevel(actor,target,cast){
    const mean=cast.thuyLuan??=(l=>l.reduce((a,u)=>a+ratio(u),0)/l.length)(friends(actor)),goal=target.maxHp*mean;
    if(target.hp>goal)thuyLuanTake(actor,target,Math.min(target.hp-goal,target.maxHp*THUY_LUAN.level));
    else if(Math.round(goal-target.hp)>0)heal(actor,target,goal-target.hp);
  }
  function thuyLuanTrickle(actor){
    const team=weakest(friends(actor)),low=team[0];if(team.length<2||ratio(team[team.length-1])-ratio(low)-THUY_LUAN.gap<1e-9)return;
    emit('nuocTrung',actor,low);heal(actor,low,stat(actor,'atk')*THUY_LUAN.trickle);
  }
  // Phong Diên Lãng Tử (Mộc SSR, xạ thủ, ý tưởng chủ dự án duyệt 27/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic      % Công của lưỡi gió chém chéo xuống địch đối diện.
  //   wind       nội tại Diều No Gió: cuối hiệp con diều tự phóng gió vào địch yếu máu nhất, % Công theo tầng cao 1, 2, 3.
  //   ultShares  bóng diều quét ba lượt rồi dây đứt quất ngang; tổng ultPower Công lên mỗi địch.
  // Diều là trạng thái [Diều] trên chính chàng, số tầng là độ cao: sau mỗi đòn thường lên 1, bị địch đánh mất máu thì tụt 1 (mỗi hiệp nhiều nhất 1 lần),
  // xong tuyệt kỹ thì đứt dây, thả con mới ở tầng 1. Gió của diều không kích nội tại của ai và không trượt.
  const PHONG_DIEN={basic:1.00,wind:[.35,.60,.90],ultPower:2,ultShares:[.15,.15,.15,.55]};
  const dieuTang=u=>n(statuses(u).find(s=>s.type==='dieuGio')?.stacks);
  function dieuLen(actor){if(alive(actor)&&passive(actor))buff(actor,actor,'dieuGio',0,null,{stack:true,maxStacks:PHONG_DIEN.wind.length,iconId:'dieuGio'});}
  function dieuTut(actor,to){const s=statuses(actor).find(s=>s.type==='dieuGio');if(!s||s.stacks<=to)return;s.stacks=to;emit('dieuTut',actor,actor,{stacks:to});}
  function dieuPhong(actor){
    const at=dieuTang(actor),target=weakest(foes(actor).filter(u=>!has(u,'stealth')))[0]||weakest(foes(actor))[0];if(!at||!target)return;
    emit('dieuPhong',actor,target,{stacks:at});damage(actor,target,{multiplier:PHONG_DIEN.wind[at-1],action:'passive',type:'physical',noTriggers:true,forceHit:true});
  }
  // Kim Tiễn (Kim SSR, sát thủ thợ kéo, hình chủ dự án duyệt 28/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic            % Công của nhát kéo vào địch có % máu thấp nhất.
  //   cut / cuts       nội tại Cắt Chỉ Mệnh: mỗi nhát trúng cắt mất chừng này máu tối đa GỐC của kẻ đó tới hết trận, nhiều nhất `cuts` nhát mỗi người.
  //   cutCap           mỗi lần cắt không quá chừng này × Công, để trùm máu dày không bị cắt quá tay.
  //   ultShares / ultFloor   tuyệt kỹ: hai nhát sập rồi sợi chỉ đứt, chia theo tỉ lệ; tổng 200% Công × số địch còn sống, sàn ultFloor (soloUltPower).
  // Máu tối đa đã cắt không hồi lại, giải hiệu ứng cũng không trả: [Đứt Chỉ] chỉ là con số cho người chơi thấy.
  const KIM_TIEN={basic:1.20,cut:.04,cuts:5,cutCap:1.00,ultShares:[.25,.25,.50],ultFloor:2.8};
  function kimTienCut(actor,target){
    if(!passive(actor)||!alive(target))return 0;
    const m=target.splus.memory,c=m.kimTienCut??={base:target.maxHp,count:0,lost:0};if(c.count>=KIM_TIEN.cuts)return 0;
    const take=Math.min(target.maxHp-1,Math.round(Math.min(c.base*KIM_TIEN.cut,stat(actor,'atk')*KIM_TIEN.cutCap)));if(!(take>0))return 0;
    c.count++;c.lost+=take;target.maxHp-=take;target.hp=Math.min(target.hp,target.maxHp);
    addStatus(actor,target,{type:'dutChi',turns:null,stacks:c.count,maxStacks:KIM_TIEN.cuts,polarity:'mark',iconId:'dutChi'});
    emit('kimCat',actor,target,{amount:take,stacks:c.count});return take;
  }
  // Vọng Triều (Thủy SSR, xạ thủ câu cá, hình chủ dự án duyệt 28/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic             % Công của cú giật câu vào địch hàng sau còn ít % máu nhất.
  //   bite / rage       nội tại Mồi Thả Sẵn: địch đầu tiên đánh trúng người đang đeo mồi bị giật câu, chịu chừng này % Công và mất chừng này nộ.
  //   ultPower / ultShares   tuyệt kỹ: sóng nhấc cả đội địch lên rồi thả rơi; tổng ultPower Công lên MỖI địch.
  // Mỗi Vọng Triều chỉ có một [Mồi Câu] trên sân: thả mồi mới thì thu mồi cũ, giật xong thì mồi mất. Cú giật là sát thương phụ nên không kích phản đòn hay mồi khác.
  const VONG_TRIEU={basic:1.00,bite:.60,rage:10,ultPower:2,ultShares:[.35,.65]};
  function vongBait(actor){
    if(!passive(actor))return;const mates=friends(actor).filter(u=>u!==actor),to=weakest(mates.length?mates:[actor])[0];
    for(const u of units)if(u!==to)remove(u,s=>s.type==='moiCau'&&s.sourceId===actor.id,'bait-moved');
    buff(actor,to,'moiCau',0,null,{iconId:'moiCau'});
  }
  function vongBite(source,target,o){
    if(!alive(source)||source.team===target.team||o.dot||o.secondary||o.reflection||o.noTriggers)return;
    for(const s of statuses(target).filter(s=>s.type==='moiCau')){
      const angler=unit(s.sourceId);remove(target,x=>x===s,'bitten');if(!passive(angler)||!alive(source))continue;
      emit('giatCau',angler,source,{victimId:target.id});
      damage(angler,source,{multiplier:VONG_TRIEU.bite,action:'passive',type:'physical',secondary:true,noTriggers:true,forceHit:true});
      if(alive(source))energy(angler,source,-VONG_TRIEU.rage,'giat-cau');
    }
  }
  // Lim Nương (Mộc SSR, hộ vệ giữ cổng làng, hình chủ dự án duyệt 28/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic              % Công của cú thúc cánh cổng vào địch đối diện.
  //   guard              hiệp ĐÓNG cổng (hiệp lẻ): đòn đơn nhắm đồng đội hàng sau dội sang nàng, nàng chịu ít đi chừng này.
  //   thorn              hiệp MỞ cổng (hiệp chẵn): ai đánh trúng nàng thì ăn lại chừng này % Công, mỗi hành động một lần.
  //   ultPower / ultShares   tuyệt kỹ: cổng làng trồi lên rồi sập xuống cả đội địch, tổng ultPower Công mỗi địch; cổng đóng ngay và đóng suốt hiệp sau.
  // Tuyệt kỹ đánh lan đi qua cổng như thường. Khiêu khích và [Thách Đấu] vẫn thắng cánh cổng.
  const LIM_NUONG={basic:.80,guard:.30,thorn:.50,ultPower:1,ultShares:[.35,.65]};
  const limShut=u=>key(u)==='lim_nuong'&&passive(u)&&(round%2===1||n(u.splus.memory.limShutUntil)>=round);
  function limGate(u){
    const shut=limShut(u),on=shut?'congDong':'congMo';remove(u,s=>s.type===(shut?'congMo':'congDong'),'gate');
    if(!has(u,on))shut?addStatus(u,u,{type:'congDong',turns:null,polarity:'mark',iconId:'congDong'}):addStatus(u,u,{type:'congMo',turns:null,polarity:'mark',iconId:'congMo'});
  }
  /** The gatekeeper who takes this single-target action in place of the back-row teammate it was aimed at, or null. */
  function limKeeper(actor,action,list){
    const kit=AUTHORED_KITS[key(actor)]?.[action],t=list?.[0];
    if(kit?.area||list?.length!==1||!t||t.team===actor.team||t.slot<3||unit(status(actor,'taunted')?.sourceId)===t||duelHero(actor)===t||(!kit&&action==='ultimate'&&key(actor)==='tieu_phong'))return null;
    return friends(t).find(u=>u!==t&&limShut(u)&&!has(u,'stealth'))||null;
  }
  // Lưu Ly (Hỏa SSR, hồi máu thợ thổi thủy tinh, hình chủ dự án duyệt 28/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   hit / heal    đòn thường: % Công quật vào địch đối diện, và % Công hồi cho đồng đội ít % máu nhất.
  //   jar           nội tại Bình Hút Tà: sau đòn thường hút một hiệu ứng xấu của đồng đội; bình chứa được chừng này.
  //   ult           tuyệt kỹ: hút sạch hiệu ứng xấu của cả đội, rồi cả đội hồi chừng này % Công.
  // Bình đầy thì đòn thường kế tiếp đập bình, trả lại đúng các hiệu ứng đó cho kẻ trúng đòn. Hiệu ứng gắn riêng với một tướng khác
  // (không có trong LUU_LY_JAR) vẫn bị hút khỏi đồng đội nhưng cháy thành [Thiêu Đốt] trong bình.
  const LUU_LY={hit:.60,heal:.60,jar:2,ult:1.00,burn:.40,burnTurns:2,keep:1};
  const LUU_LY_JAR=new Set(['stun','sleep','paralysis','fear','root','disarm','silence','confusion','entangle','healDown','antiHeal','armorDown','magicArmorDown','attackDown','speedDown','blind','rageSlow','rageBan','shieldBan','buffBan','burn','poison','bleed','damageDown','critDown','resistDown','cooldownDelay','actionSlow']);
  const luuJar=u=>u.splus.memory.luuLyJar??=[];
  function luuShow(actor){const k=luuJar(actor).length;remove(actor,s=>s.type==='binhDay'&&s.stacks!==k,'jar');if(k&&!has(actor,'binhDay'))addStatus(actor,actor,{type:'binhDay',turns:null,stacks:k,maxStacks:LUU_LY.jar,polarity:'mark',iconId:'binhDay'});}
  /** Draws up to `count` debuffs out of a teammate; what fits stays in the jar, the rest is simply gone. */
  function luuDraw(actor,target,count=1){
    if(!passive(actor))return 0;let k=0;
    for(const s of statuses(target).filter(s=>s.polarity==='debuff'&&!s.zone).slice(0,count)){
      if(!cleanse(target,1,x=>x===s).length)continue;k++;
      if(luuJar(actor).length<LUU_LY.jar)luuJar(actor).push(LUU_LY_JAR.has(s.type)?{...s,left:s.expiresRound==null?LUU_LY.burnTurns:s.expiresRound-round}:{type:'burn',rawPerTick:Math.round(stat(actor,'atk')*LUU_LY.burn),left:LUU_LY.burnTurns,polarity:'debuff',iconId:'burn'});
      emit('hutTa',actor,target,{effect:s.type,held:luuJar(actor).length});
    }
    luuShow(actor);return k;
  }
  function luuSmash(actor,target){
    const jar=luuJar(actor);if(!passive(actor)||jar.length<LUU_LY.jar||!alive(target))return;
    const load=jar.splice(0);emit('vaBinh',actor,target,{effects:load.map(s=>s.type)});
    for(const {left,remainingTurns,expiresRound,sourceId,sourceHeroId,splus,appliedRound,ticksLeft,turns,...s} of load)addStatus(actor,target,{...s,turns:Math.max(LUU_LY.keep,left)});
    luuShow(actor);
  }
  // Xuyên Sơn (Thổ SSR, sát thủ độn thổ, hình chủ dự án duyệt 31/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic           % Công của nhát vuốt từ dưới đất trồi lên sau lưng địch hàng sau còn ít % máu nhất.
  //   slow / turns    nội tại Dưới Chân Là Hang: kẻ trúng vuốt bị [Sụt Hố], chậm đi chừng này trong chừng này hiệp; nàng đánh kẻ đang Sụt Hố thì chắc chắn chí mạng.
  //   claw / crash    tuyệt kỹ, % Công lên MỖI địch: các nhát trồi lên chém từng hố (claws nhát, chia đều cho mỗi địch), rồi cú giáng phá hố trúng cả đội.
  //   path            thứ tự ô địch nàng trồi lên: đi chéo qua hai hàng.
  const XUYEN_SON={basic:1.20,slow:.15,turns:2,claw:.90,crash:.70,claws:6,path:[0,4,2,3,1,5]};
  const xuyenSonPit=(actor,target)=>passive(actor)&&has(target,'sutHo');
  function xuyenSonDig(actor,target){if(passive(actor)&&alive(target)&&target.team!==actor.team)buff(actor,target,'sutHo',XUYEN_SON.slow,XUYEN_SON.turns,{polarity:'debuff',iconId:'sutHo'});}
  function xuyenSonPath(cast){return cast.xuyenSonPath??=cast.targets.map(unit).sort((a,b)=>XUYEN_SON.path.indexOf(a.slot)-XUYEN_SON.path.indexOf(b.slot)).map(t=>t.id);}
  // Đồng Cổ (Kim SSR, hộ vệ trống đồng, hình chủ dự án duyệt 01/01/2027). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   guard / beatMax   nội tại Mặt Trống Dội Âm: nàng nhận ít đi chừng này; mỗi lượt địch đánh trúng nàng, mặt trống giữ lại 1 [Nhịp Đồng], tối đa beatMax.
  //   basic / echo      % Công của cú đấm vào địch đối diện; mỗi [Nhịp Đồng] dội một vòng sóng sang thêm một địch khác, rồi hết nhịp.
  //   ultPower / ultShares   tuyệt kỹ, % Công lên MỖI địch, chia theo ba nhịp giậm; nhịp cuối khiêu khích cả đội địch, che cả đội mình bằng khiên theo máu tối đa của nàng, và lên đủ nhịp.
  const DONG_CO={guard:.15,beatMax:3,basic:.85,echo:.40,ultPower:1.05,ultShares:[.24,.28,.48],taunt:1,shield:.08,shieldTurns:1};
  const dongCoBeats=u=>key(u)==='dong_co'&&passive(u)?n(u.splus.memory.nhipDong):0;
  function dongCoBeat(u,k){const m=u.splus.memory,had=n(m.nhipDong);m.nhipDong=Math.min(DONG_CO.beatMax,had+k);if(m.nhipDong>had)emit('nhipDong',u,u,{stacks:m.nhipDong});}
  function dongCoStruck(target,source){
    if(key(target)!=='dong_co'||!alive(target)||!passive(target)||source.team===target.team)return;
    const m=target.splus.memory,turn=currentAction?.id||'r'+round+':'+source.id;if(m.dongCoLuot===turn)return;m.dongCoLuot=turn;dongCoBeat(target,1);
  }
  // Bạch Từ (Thổ SSR, đấu sĩ sứ men lam, hình chủ dự án duyệt 01/01/2027). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   step / seam / seamMax   nội tại Vết Nứt Vá Vàng: cứ mất chừng này máu tối đa thì thêm một [Vá Vàng], mỗi vết cộng Công chừng này, giữ tới hết trận.
  //   basic / shard           % Công của nhát chém cánh tay sứ, và phần cộng thêm cho mỗi [Vá Vàng] (mảnh sứ găm vào).
  //   ultPower / ultShares    tuyệt kỹ, % Công lên MỖI địch: ba vòng lốc mảnh sứ rồi cú đấm lúc đã ráp lại.
  //   mend                    lúc ráp lại: gỡ hết hiệu ứng xấu, hồi chừng này máu tối đa và thêm một [Vá Vàng].
  const BACH_TU={step:.18,seam:.08,seamMax:4,basic:1.05,shard:.10,ultPower:1.45,ultShares:[.18,.18,.18,.46],mend:.18};
  const bachTuSeams=u=>key(u)==='bach_tu'&&passive(u)?n(u.splus.memory.vaVang):0;
  function bachTuSeam(u,k=1){const m=u.splus.memory,had=n(m.vaVang);m.vaVang=Math.min(BACH_TU.seamMax,had+k);if(m.vaVang>had)emit('vaVang',u,u,{stacks:m.vaVang});}
  function bachTuCrack(u,dealt){
    if(key(u)!=='bach_tu'||!alive(u)||!passive(u)||!(dealt>0))return;
    const m=u.splus.memory,each=u.maxHp*BACH_TU.step;m.bachTuMat=n(m.bachTuMat)+dealt;while(m.bachTuMat>=each){m.bachTuMat-=each;bachTuSeam(u);}
  }
  // Ảnh Đăng (Hỏa SSR, sát thủ đèn kéo quân, hình chủ dự án duyệt 01/01/2027). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   pierce / turns / betray   nội tại Bóng Phản Chủ: kẻ bị chàng chém trúng thì [Mất Bóng] chừng này hiệp: chàng đánh nó xuyên chừng này giáp, và mỗi khi tới lượt nó, chính bóng của nó chém nó bằng % Công của chàng.
  //   basic                     % Công của nhát cứa từ trong bóng địch hàng sau còn ít % máu nhất.
  //   ultPower / ultShares      tuyệt kỹ, % Công lên MỖI địch: ba vòng kỵ binh bóng, rồi cả vòng quay vào chém chủ.
  const ANH_DANG={pierce:.25,turns:2,betray:.35,basic:1.15,ultPower:1.50,ultShares:[.14,.14,.14,.58]};
  const anhDangPierce=(actor,target)=>passive(actor)&&has(target,'matBong')?ANH_DANG.pierce:0;
  function anhDangTake(actor,target){if(passive(actor)&&alive(target)&&target.team!==actor.team)buff(actor,target,'matBong',0,ANH_DANG.turns,{polarity:'debuff',iconId:'matBong'});}
  /** The stolen shadow strikes its owner as the owner's turn begins. */
  function anhDangBetray(u){
    for(const s of statuses(u).filter(s=>s.type==='matBong')){
      const thief=unit(s.sourceId);if(!alive(u)||!alive(thief)||!passive(thief)||thief.team===u.team)continue;
      emit('bongChem',thief,u);damage(thief,u,{multiplier:ANH_DANG.betray,action:'basic',type:'physical',secondary:true,noTriggers:true,forceHit:true});
    }
  }
  // Lân Vũ (Thổ SSR, đấu sĩ múa lân, hình chủ dự án duyệt 28/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic            % Công của cú ngoạm đầu lân vào địch đối diện.
  //   gulp / gulpCap   nội tại Nuốt Đòn: mỗi hiệp, cú đánh đầu tiên trúng chàng bị đầu lân nuốt chừng này, nhiều nhất gulpCap × Công.
  //   belly            phần đã nuốt cất trong bụng lân, dồn được tới chừng này × Công, nhả hết ra trong đòn đánh kế (trạng thái [Nuốt Đòn]).
  //   hop / land       tuyệt kỹ, % Công lên MỖI địch: các cú nhảy trên lưng địch và cú ngoạm của ba con lân (hops cú, chia đều cho mỗi địch), rồi cú đáp cuối trúng cả đội.
  //   path / order     thứ tự đi qua đội hình (theo ô đứng), và cú thứ mấy trúng người thứ mấy trên đường đó.
  // hop + land = 200% lên mỗi địch, bằng một tuyệt kỹ toàn đội (luật cân bằng của chủ dự án).
  const LAN_VU={basic:1.10,gulp:.50,gulpCap:1.00,belly:1.50,hop:1.20,land:.80,hops:12,order:[0,1,2,3,4,5,2,4,5,1,0,3],path:[0,3,1,4,2,5]};
  function lanVuGulp(u,source,amount,o){
    const m=u.splus.memory;if(key(u)!=='lan_vu'||!passive(u)||source.team===u.team||o.dot||o.secondary||o.reflection||m.lanVuGulp===round)return amount;
    m.lanVuGulp=round;const atk=stat(u,'atk'),eaten=Math.round(Math.min(amount*LAN_VU.gulp,atk*LAN_VU.gulpCap)),held=n(status(u,'nuotDon')?.stored);if(!(eaten>0))return amount;
    buff(u,u,'nuotDon',0,null,{stored:Math.min(Math.round(atk*LAN_VU.belly),held+eaten),iconId:'nuotDon'});emit('lanNuot',u,u,{amount:eaten});return amount-eaten;
  }
  /** Opens the lion's belly: what it holds comes out once, and the belly is empty again. */
  function lanVuSpit(u){const s=status(u,'nuotDon'),held=n(s?.stored);if(s)remove(u,x=>x===s,'lan-nha');return held;}
  /** The backs he jumps across, zigzag front to back: hop i lands on foe i, and starts over when there are fewer foes than hops. */
  function lanVuPath(cast){return cast.lanVuPath??=cast.targets.map(unit).sort((a,b)=>LAN_VU.path.indexOf(a.slot)-LAN_VU.path.indexOf(b.slot)).map(t=>t.id);}
  // Dạ Hỏa Phu Trạm (Hỏa SSR, hỗ trợ, ý tưởng chủ dự án duyệt 27/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic           % Công của cú vụt đuốc vào địch đối diện.
  //   torch / turns   [Đuốc] cho đồng đội Công cao nhất (trừ chàng): thêm % Công này trong số hiệp này. Cả đội chỉ có một ngọn.
  //   haste           nội tại Lửa Không Được Tắt: có người cầm [Đuốc] thì chàng nhanh thêm chừng này. Người cầm gục thì đuốc tự sang tay người khác.
  //   ultShares       ba nhịp lửa xuyên ba hàng, tổng ult Công lên MỖI địch; xong chiêu người cầm [Đuốc] đánh thường thêm một lượt.
  // Lượt tặng: mỗi hiệp nhiều nhất một lần, chỉ là đánh thường, và KHÔNG tính là lượt thật của người đó (trạng thái theo lượt không trừ).
  const PHU_TRAM={basic:.70,torch:.15,turns:2,haste:.10,ult:1.00,ultShares:[.25,.30,.45]};
  let giftNext=null,giftNow=null; // id người sắp được, và đang dùng, lượt tặng
  const duocHolder=team=>units.find(u=>alive(u)&&u.team===team&&has(u,'duoc'))||null;
  function phuTramPass(actor,from=null){
    // so Công chưa kể phần ngọn đuốc đang cho, để nó không dính mãi một người
    const bare=u=>stat(u,'atk')-(has(u,'duoc')?n(u.atk)*PHU_TRAM.torch:0),to=friends(actor).filter(u=>u!==actor).sort((a,b)=>bare(b)-bare(a)||bySlot(a,b))[0];if(!to)return null;
    for(const u of units)if(u!==to&&u.team===actor.team)remove(u,s=>s.type==='duoc','torch-passed');
    if(!buff(actor,to,'duoc',PHU_TRAM.torch,PHU_TRAM.turns,{iconId:'duoc'}))return null;
    if(passive(actor))buff(actor,actor,'speedUp',PHU_TRAM.haste,PHU_TRAM.turns);
    emit('duocTrao',actor,to,{fromId:(from||actor).id});return to;
  }
  /** The bearer has just fallen: the flame leaps to the next strongest teammate. */
  function phuTramCatch(fallen){const s=statuses(fallen).find(s=>s.type==='duoc'),actor=s&&unit(s.sourceId);if(alive(actor)&&key(actor)==='phu_tram'&&actor.team===fallen.team&&passive(actor)){remove(fallen,x=>x===s,'torch-passed');phuTramPass(actor,fallen);}}
  function phuTramGift(actor){
    const to=duocHolder(actor.team)||phuTramPass(actor),m=actor.splus.memory;if(!to||m.giftRound===round||!foes(actor).length||!canUse(to,'basic'))return;
    m.giftRound=round;giftNext=to.id;emit('extraTurn',to,to,{gift:true});
  }
  // Hồng Tuyến (Hỏa SSR, sát thủ, ý tưởng chủ dự án duyệt 27/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic / turns     % Công của mũi đâm; số hiệp hai đầu [Chỉ Đỏ] còn nối nhau. Mỗi Hồng Tuyến chỉ có một sợi trên sân.
  //   share             một đầu trúng đòn TRỰC TIẾP thì đầu kia chịu chừng này sát thương đó. Thiêu đốt, phản đòn, sát thương phụ không truyền, nên hai đầu không dội qua dội lại.
  //   snap*             nội tại Đứt Chỉ Cháy Sang: một đầu gục thì đầu kia chịu % Công này rồi bị thiêu đốt.
  //   ultShares / main  ba nhịp 30/30/40; nửa tổng vào kẻ % máu thấp nhất, nửa còn lại chia đều cho những kẻ bị khâu cùng.
  //   ultFloor          tổng 200% Công × số địch còn sống, sàn ultFloor (soloUltPower).
  // Nê Pháo: the shell of her basic is in the air until the next round opens and falls on the SQUARE she aimed at, whoever stands there.
  const NE_PHAO={shell:2.00,splash:.55,slow:.15,stickTurns:1,rage:20,ultPower:2,ultShares:[.2,.5,.3]};
  function nePhaoStick(actor,target){if(passive(actor)&&alive(target))buff(actor,target,'dinhDat',NE_PHAO.slow,NE_PHAO.stickTurns,{polarity:'debuff',iconId:'dinhDat'});}
  function nePhaoLand(){
    for(const shell of shells.splice(0)){
      const actor=unit(shell.sourceId),list=units.filter(u=>alive(u)&&u.team===shell.team),at=list.find(u=>u.slot===shell.slot);if(!actor)continue;
      const beside=list.filter(u=>u!==at&&Math.abs(u.slot%3-shell.slot%3)+Math.abs(Math.floor(u.slot/3)-Math.floor(shell.slot/3))===1).sort(bySlot);
      emit('shellLand',actor,at||null,{team:shell.team,slot:shell.slot,empty:!at,besideIds:beside.map(u=>u.id)});
      if(!at&&alive(actor)&&passive(actor))energy(actor,actor,NE_PHAO.rage,'shell-empty');
      for(const t of at?[at,...beside]:beside)if(damage(actor,t,{multiplier:t===at?NE_PHAO.shell:NE_PHAO.splash,action:'passive',type:'physical',noTriggers:true,forceHit:true})>0)nePhaoStick(actor,t);
    }
  }
  const HONG_TUYEN={basic:1.10,turns:2,share:.25,snapHit:.60,snapBurn:.15,snapTurns:2,ultShares:[.30,.30,.40],main:.5,ultFloor:2.8};
  const chiDoOf=t=>status(t,'chiDo');
  function hongTuyenCut(actorId,reason){for(const u of units)if(statuses(u).some(s=>s.type==='chiDo'&&s.sourceId===actorId))remove(u,s=>s.type==='chiDo'&&s.sourceId===actorId,reason);}
  /** Khâu kẻ vừa trúng kim với kẻ đứng gần nhất; sợi cũ của chính cô tháo ra trước. */
  function hongTuyenSew(actor,target){
    const mate=foes(actor).filter(t=>t!==target&&alive(t)).sort((a,b)=>near(target,a)-near(target,b)||bySlot(a,b))[0];
    hongTuyenCut(actor.id,'resewn');if(!mate)return;
    // Một đầu miễn nhiễm hay chặn được thì không có sợi nào cả.
    const a=addStatus(actor,target,{type:'chiDo',turns:HONG_TUYEN.turns,polarity:'debuff',iconId:'chiDo',partnerId:mate.id}),b=a&&addStatus(actor,mate,{type:'chiDo',turns:HONG_TUYEN.turns,polarity:'debuff',iconId:'chiDo',partnerId:target.id});
    if(!a||!b)hongTuyenCut(actor.id,'unsewn');else{const last=Math.max(a.expiresRound,b.expiresRound);a.expiresRound=b.expiresRound=last;}
  }
  function hongTuyenShare(source,target,dealt){
    for(const s of statuses(target).filter(x=>x.type==='chiDo')){
      const mate=unit(s.partnerId),actor=unit(s.sourceId);if(!actor||!alive(mate)||source.team===target.team)continue;
      damage(actor,mate,{raw:Math.round(dealt*HONG_TUYEN.share),type:'true',action:'passive',secondary:true,noTriggers:true,fixedDamage:true});
    }
  }
  /** Đứt Chỉ Cháy Sang: gọi khi một đầu chỉ vừa gục. */
  function hongTuyenSnap(target){
    for(const s of statuses(target).filter(x=>x.type==='chiDo')){
      const mate=unit(s.partnerId),actor=unit(s.sourceId);hongTuyenCut(s.sourceId,'snapped');
      if(!actor||!passive(actor)||!alive(mate))continue;
      emit('chiDoSnap',actor,mate,{fromId:target.id});
      damage(actor,mate,{multiplier:HONG_TUYEN.snapHit,action:'passive',type:'elemental',secondary:true,noTriggers:true,forceHit:true});
      if(alive(mate))buff(actor,mate,'burn',0,HONG_TUYEN.snapTurns,{rawPerTick:Math.round(stat(actor,'atk')*HONG_TUYEN.snapBurn),iconId:'burn'});
    }
  }
  // Âm Dương Song Đồng (Hỏa SSR, hỗ trợ, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   dark / burn(Turns)  lượt đèn than: % Công lên địch đối diện, thiêu đốt % Công mỗi hiệp trong ngần này hiệp.
  //   gold                lượt đèn vàng: % Công hồi cho đồng đội ít % máu nhất, rồi người ít thứ nhì.
  //   oil                 tới lượt đèn vàng mà cả đội đang đầy máu: đổ dầu sang đèn than, quật luôn trong lượt đó, mạnh thêm chừng này.
  //   ult / ultHeal       hai nhịp đánh lên MỖI địch (nhịp giữa là hồi máu cả đội, % Công). Hỗ trợ: tổng 100%, bằng nửa tướng đánh.
  //   last                nội tại, một lần mỗi trận: đèn vàng tắt, còn chừng này máu, thêm chừng này Công, từ đó chỉ đánh.
  //   lastUlt             tuyệt kỹ khi chỉ còn đèn than, ba nhịp, không hồi máu.
  // Đèn vàng đã tắt và nhịp đèn nằm trong memory, không phải trạng thái, nên không ai xóa được.
  const SONG_DONG={dark:1.00,burn:.15,burnTurns:2,gold:[.45,.30],oil:.30,ult:[.40,0,.60],ultHeal:.60,last:{hp:.30,atk:.30},lastUlt:[.50,.50,1.00]};
  const songDongLast=u=>Boolean(u?.splus?.memory?.songDongLast);
  const songDongGold=u=>key(u)==='song_dong'&&!songDongLast(u)&&!has(u,'meHoac')&&n(u.splus.memory.songDongTurn)%2===1;
  const songDongHeals=u=>songDongGold(u)&&friends(u).some(a=>a.hp<a.maxHp);
  /** Which half of the hero acts now: 'gold' (the healing lantern), 'last' (the gold lantern is out), null (as usual). */
  function actionForm(actorId,action){
    const u=unit(actorId);if(!u||key(u)!=='song_dong')return null;
    if(songDongLast(u))return 'last';
    return action==='basic'&&songDongHeals(u)?'gold':null;
  }
  // Biến Sắc Quái Khách (Mộc SSR, sát thủ, ý tưởng chủ dự án duyệt 26/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic        % Công của hai nhát song đao; nhát sau giật 1 hiệu ứng có lợi của mục tiêu về mình.
  //   ultShares    năm nhát từ năm phía rồi cú quất đuôi, chia trong tổng tuyệt kỹ đánh đơn (soloUltPower, sàn ultFloor).
  //                Nhát thứ năm lấy sạch hiệu ứng có lợi, nên cú quất đuôi đánh bằng chính đồ vừa lấy.
  //   wear/wearMax nội tại Áo Mượn Đủ Màu: % Công cộng cho mỗi hiệu ứng có lợi đang mang, và số hiệu ứng tính tối đa.
  //   keep         đồ lấy được giữ thời gian còn lại, ít nhất chừng này hiệp để kịp dùng trong lượt kế.
  //   hideTurns/hideEvery  không có gì để lấy thì ẩn thân tới lượt sau; ngần này hiệp mới ẩn lại được.
  // Chỉ lấy hiệu ứng CÓ THỜI HẠN. Khiên, máu cộng thêm, nội tại và dấu riêng của tướng khác thì không lấy được.
  const BIEN_SAC={basic:[.35,.75],ultShares:[8,8,8,8,8,60],ultFloor:2.8,wear:.08,wearMax:4,keep:2,hideTurns:2,hideEvery:2};
  const BIEN_SAC_FIXED=new Set(['stealth','tinhMong','counterCap2']);
  const bienSacLoot=u=>statuses(u).filter(s=>s.polarity==='buff'&&(s.expiresRound!=null||s.remainingTurns!=null)&&!(s.shieldRemaining>0)&&!(s.bonusHp>0)&&!BIEN_SAC_FIXED.has(s.type));
  const bienSacWear=u=>Math.min(BIEN_SAC.wearMax,statuses(u).filter(s=>s.polarity==='buff').length);
  /** Moves up to `count` timed buffs from the target onto him, the longest-lasting first. Returns how many he took. */
  function bienSacSteal(actor,target,count=Infinity){
    if(!alive(actor)||target.team===actor.team)return 0;
    const left=s=>s.expiresRound==null?n(s.remainingTurns,1):s.expiresRound-round;
    const loot=bienSacLoot(target).sort((a,b)=>left(b)-left(a)).slice(0,count);
    for(const s of loot){
      remove(target,x=>x===s,'stolen');
      const {remainingTurns,expiresRound,sourceId,...worn}=s,turns=Math.max(BIEN_SAC.keep,left(s));
      const entry=addStatus(actor,actor,{...worn,turns});
      if(entry)entry.expiresRound=round+turns;
      emit('doatSac',actor,target,{effect:s.type,iconId:s.iconId||null});
    }
    return loot.length;
  }
  const bienSacRichest=list=>weakest(list).sort((a,b)=>bienSacLoot(b).length-bienSacLoot(a).length)[0];
  // Ông Địa (Thổ SSR, hồi máu, hình chủ dự án duyệt 29/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   bags   nội tại Hên Xui: ba bao lộc xáo ngẫu nhiên, phát hết cả ba mới xáo lại; bao kế tiếp hiện thành biểu tượng trên đầu, cả hai bên đều thấy.
  //          Quạt Mo Phát Lộc phát đúng bao đó: `heal` % Công cho `count` đồng đội ít % máu nhất, `rage` nộ.
  //   ult / last   Mưa Lộc Đầu Xuân, % Công: cả đội hồi máu khi bóng Ông Địa tan thành mưa hoa mai, bao lộc cuối rơi trúng người ít % máu nhất.
  const ONG_DIA={bags:{baoDo:{heal:1.3,count:1},baoVang:{heal:.70,count:1,rage:15},baoHong:{heal:.45,count:3}},ult:.90,last:.60};
  /** The bag he will hand out next; three shuffled bags, all three handed out before the next shuffle. */
  function ongDiaBag(actor){const m=actor.splus.memory;if(!m.ongDia?.length)m.ongDia=random(Object.keys(ONG_DIA.bags));return m.ongDia[0];}
  /** Both sides see it over his head. A silenced passive hides the bag, it does not reshuffle. */
  function ongDiaShow(actor){
    const next=passive(actor)&&alive(actor)?ongDiaBag(actor):null;
    remove(actor,s=>ONG_DIA.bags[s.type]&&s.type!==next,'loc');if(next&&!has(actor,next))addStatus(actor,actor,{type:next,turns:null,polarity:'mark',iconId:next});
  }
  // Bù Nhìn (Mộc SSR, hộ vệ trâu máu, hình chủ dự án duyệt 29/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   under / take      nội tại Đứng Thay: mỗi hiệp một lần, đồng đội còn dưới `under` máu sắp trúng đòn đơn thì Bù Nhìn nhảy sang đứng thay, chỉ chịu `take` của đòn đó.
  //   basic / weak / weakTurns   Vung Sào Đuổi Quạ: % Công, giảm Công của kẻ trúng.
  //   ultPower / ultShares       Đồng Không Một Bóng, % Công trên MỖI địch: đàn quạ rơm rỉa ba vòng, bù nhìn khổng lồ ôm sập, rồi cháy thành tàn rơm.
  //   taunt / straw     cú ôm sập khiêu khích cả đội địch; tàn rơm rơi xuống cho mỗi đồng đội một [Hình Rơm], còn trong chừng này lượt, đỡ hẳn đòn đơn kế tiếp.
  // Đòn đơn nghĩa là đòn chỉ nhắm một người. Khiêu khích và [Thách Đấu] thắng Đứng Thay, giống cánh cổng của Lim Nương; có cổng đóng thì cổng đỡ trước.
  const BU_NHIN={under:.50,take:.70,basic:.80,weak:.10,weakTurns:1,ultPower:1,ultShares:[.10,.10,.10,.45,.25],slam:3,taunt:1,straw:2};
  /** Is this action aimed at exactly one foe (not merely left with one)? */
  function soloBlow(actor,action,list){
    const kit=AUTHORED_KITS[key(actor)]?.[action];
    return Boolean(list?.length===1&&list[0].team!==actor.team&&!kit?.area&&(kit||!(action==='ultimate'&&key(actor)==='tieu_phong')));
  }
  /** The scarecrow who leaps in front of the hurt teammate this action was aimed at, or null. */
  function buNhinKeeper(actor,action,list){
    if(!actor||!soloBlow(actor,action,list))return null;const t=list[0];
    if(ratio(t)>=BU_NHIN.under||unit(status(actor,'taunted')?.sourceId)===t||duelHero(actor)===t)return null;
    return friends(t).find(u=>u!==t&&key(u)==='bu_nhin'&&alive(u)&&passive(u)&&!has(u,'stealth')&&u.splus.memory.buNhinRound!==round)||null;
  }
  /** [Hình Rơm]: the straw double takes the whole single-target blow, every beat of it, then falls apart. */
  function buNhinStraw(target,source,o){
    const m=target.splus.memory,id=currentAction?.id;if(!id||!currentAction.solo||o.dot||o.secondary||o.reflection||source.team===target.team)return false;
    if(m.hinhRomAction!==id){const s=status(target,'hinhRom');if(!s)return false;m.hinhRomAction=id;remove(target,x=>x===s,'spent');}
    emit('blockedHit',unit(source.id),target,{charges:0,iconId:'hinhRom'});return true;
  }
  // Diêm Nương (Thủy SSR, xạ thủ, hình chủ dự án duyệt 29/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   salt / saltMax    nội tại Xát Muối: mỗi hiệu ứng xấu đang hiện trên người địch làm đòn của nàng đau thêm `salt`, tính nhiều nhất `saltMax` cái.
  //   basic / extend    Hất Cào Muối: % Công lên kẻ nhiều hiệu ứng xấu nhất, kéo dài các hiệu ứng rút máu và giảm chỉ số của hắn thêm `extend` hiệp.
  //                     Khiêu khích, choáng, ngủ và mọi kiểu khóa lượt không bao giờ được kéo dài.
  //   ultPower / ultShares   Nắng Rút Biển Cạn, % Công trên MỖI địch, ba nhịp: triều tràn, khối muối vỡ, muối rơi xèo.
  const DIEM_NUONG={basic:1.00,salt:.08,saltMax:5,extend:1,ultPower:2,ultShares:[.22,.48,.30]};
  const DIEM_NUONG_KEEPS=new Set([...dots,'armorDown','magicArmorDown','attackDown','speedDown','damageDown','critDown','resistDown','healDown']);
  /** How many harmful effects a foe shows right now (exactly the ones above their head). */
  const diemNuongWounds=t=>hud(t).filter(x=>x.polarity==='debuff').length;
  const diemNuongSalt=(actor,t)=>passive(actor)?1+DIEM_NUONG.salt*Math.min(DIEM_NUONG.saltMax,diemNuongWounds(t)):1;
  // Quy Giáp (Thủy SSR, hộ vệ trâu máu, hình chủ dự án duyệt 29/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   now / parts       nội tại Đòn Thấm Chậm: đòn của địch chỉ đau ngay `now`, phần còn lại chia đều trừ vào cuối `parts` hiệp kế tiếp (kể cả hiệp này).
  //   keep              phần thấm chậm bị mai giữ lại luôn, không bao giờ trừ vào máu.
  //                     Hồi máu cho người đang có đòn chờ thì xóa phần chờ trước, còn dư mới lên máu.
  //   basic / slow / slowTurns   Mai Xoay: % Công và phần Tốc bị giảm.
  //   ultPower / ultShares   Hồ Gươm Dậy Sóng, % Công trên MỖI địch (hộ vệ: nửa sát thương), ba nhịp: rùa dậy, gươm nước giáng, xoáy nước vỡ.
  //   share / shareTurns / taunt   xong chiêu: đồng đội được [Mai Che] (phần này của mỗi đòn thấm chậm giống ông), cả đội địch bị khiêu khích.
  const QUY_GIAP={now:.40,parts:3,keep:.25,basic:.80,slow:.15,slowTurns:1,ultPower:1,ultShares:[.20,.45,.35],share:1/3,shareTurns:1,taunt:1};
  const donCho=u=>(u?.splus?.memory?.donCham?.cho||[]).reduce((v,x)=>v+x,0);
  /** The part of a foe's blow that lands now; the rest waits in the shell and comes out at the end of the next rounds. */
  function quyGiapSoak(u,source,amount,o){
    if(!(amount>0)||source.team===u.team||o.dot)return amount;
    const late=key(u)==='quy_giap'&&passive(u)?1-QUY_GIAP.now:power(u,'maiChe');if(!(late>0))return amount;
    const held=Math.round(amount*Math.min(.9,late)),wait=Math.round(held*(1-QUY_GIAP.keep)),m=u.splus.memory.donCham??={cho:[],from:null};if(!(wait>0))return amount-held;
    const each=Math.floor(wait/QUY_GIAP.parts);
    for(let i=0;i<QUY_GIAP.parts;i++)m.cho[i]=n(m.cho[i])+(i?each:wait-each*(QUY_GIAP.parts-1));
    m.from=source.id;const turn=currentAction?.id||'r'+round;if(m.luot!==turn){m.luot=turn;emit('thamCham',u,u,{amount:wait});}
    return amount-held;
  }
  /** Healing pays off what is still waiting first (the nearest round first) and hands back what is left for the HP bar. */
  function quyGiapWipe(u,amount){
    const m=u.splus.memory.donCham;let left=amount;if(!m)return amount;
    for(let i=0;i<m.cho.length&&left>0;i++){const x=Math.min(m.cho[i],left);m.cho[i]-=x;left-=x;}
    if(left<amount)emit('xoaDonCham',u,u,{amount:amount-left});if(!donCho(u))delete u.splus.memory.donCham;return left;
  }
  /** End of a round: the share that was due comes out, past every shield. */
  function quyGiapDue(u){
    const m=u.splus.memory.donCham;if(!m)return;const due=n(m.cho.shift());if(!donCho(u))delete u.splus.memory.donCham;
    if(due>0)damage(unit(m.from)||u,u,{raw:due,type:'true',dot:true,secondary:true,noTriggers:true,bypassShield:true,fixedDamage:true});
  }
  // Lão Cừ (Hỏa SSR, hộ vệ trâu giáp, hình chủ dự án duyệt 29/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   guard             phần sát thương luôn được giảm khi ông còn đứng.
  //   steel / steelMax / steelTurns  nội tại Đe Càng Nện Càng Sắc: mỗi lượt địch đánh trúng ông, đồng đội Công cao nhất được 1 [Nước Thép]
  //                     (+steel Công một tầng, tối đa steelMax, còn steelTurns hiệp kể từ tầng mới nhất). Một lượt địch chỉ rèn một tầng dù đánh nhiều nhịp.
  //   basic             % Công của Búa Chào Khách, kèm khiêu khích kẻ trúng đòn `taunt` lượt.
  //   ultPower / ultShares   Vạn Búa Tôi Thép, % Công trên MỖI địch (hộ vệ: nửa sát thương), chia ba nhịp: thép lỏng quất, sóng thép đập, tôi nước nổ.
  const LAO_CU={guard:.15,steel:.04,steelMax:5,steelTurns:2,basic:.80,taunt:1,ultPower:1,ultShares:[.22,.50,.28]};
  /** The teammate whose weapon he is tempering: the highest Attack beside him, himself only when nobody else stands. */
  const laoCuHolder=smith=>friends(smith).filter(u=>u!==smith&&alive(u)).sort((a,b)=>n(b.atk)-n(a.atk)||bySlot(a,b))[0]||smith;
  function laoCuTemper(smith,stacks=1){
    const holder=laoCuHolder(smith);let got=null;
    for(let i=0;i<stacks;i++)got=buff(smith,holder,'nuocThep',LAO_CU.steel,LAO_CU.steelTurns,{stack:true,maxStacks:LAO_CU.steelMax,iconId:'nuocThep'});
    if(got)emit('nuocThep',smith,holder,{stacks:n(got.stacks,1)});
  }
  /** A foe struck the anvil: one tempering for each of that foe's actions, shield or no shield. */
  function laoCuStruck(target,source){
    if(key(target)!=='lao_cu'||!alive(target)||!passive(target)||source.team===target.team)return;
    const m=target.splus.memory,turn=currentAction?.id||'r'+round+':'+source.id;if(m.laoCuLuot===turn)return;m.laoCuLuot=turn;laoCuTemper(target);
  }
  // Táo Quân (Hỏa SSR, pháp sư, hình chủ dự án duyệt 29/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic / sinPower  % Công của nét bút gạch sổ, và phần tăng thêm cho mỗi [Tội] trên người kẻ trúng.
  //   sinMax / ultSin   nội tại Sổ Bếp Ghi Tội: mỗi lượt địch đánh trúng đội ông thì ghi 1 [Tội], lượt dùng tuyệt kỹ thì ghi `ultSin`; tối đa `sinMax`.
  //   ultPower / evenShares   tuyệt kỹ, % Công tính trên MỖI địch còn sống. evenShares là hai nhịp chia đều (dòng chữ quấn, cá chép lao);
  //                    phần còn lại là nhịp cuối, chia theo số [Tội]: kẻ nhiều tội chịu nhiều hơn, tổng cả đội địch không đổi.
  // [Tội] nằm trong sổ của ông (memory.taoQuan), không phải trạng thái: không giải được, ông ngã thì sổ mất.
  const TAO_QUAN={basic:1.00,sinPower:.08,sinMax:5,ultSin:2,ultPower:2,evenShares:[.16,.34]};
  const taoQuanSin=(keeper,foe)=>key(keeper)==='tao_quan'&&passive(keeper)?n(keeper.splus.memory.taoQuan?.[foe.id]):0;
  /** Whoever keeps a ledger on the other side writes `k` sins against this foe, once for each of the foe's actions. */
  function taoQuanWrite(foe,k){
    if(!foe)return;
    for(const keeper of units){
      if(key(keeper)!=='tao_quan'||keeper.team===foe.team||!alive(keeper)||!passive(keeper))continue;
      const m=keeper.splus.memory,book=m.taoQuan??={},seen=m.taoQuanLuot??={},turn=currentAction?.actorId===foe.id?currentAction.id:'r'+round,had=n(book[foe.id]);
      if(seen[foe.id]===turn)continue;seen[foe.id]=turn;
      if(had>=TAO_QUAN.sinMax)continue;
      book[foe.id]=Math.min(TAO_QUAN.sinMax,had+k);emit('ghiToi',keeper,foe,{stacks:book[foe.id]});
    }
  }
  // Phù Đổng (Kim SSR, đấu sĩ, hình chủ dự án duyệt 29/12/2026). Mọi con số của tướng nằm ở đây, đang là đề xuất để chỉnh:
  //   basic            % Công của cú roi quật vào địch đối diện; đủ `steps` bậc thì quét cả hàng ngang.
  //   steps / step     nội tại Vươn Vai: vào trận còn nhỏ, mỗi bậc cộng chừng này Công và Giáp, tối đa ngần này bậc. Trong trận người to lên thật
  //                    (battle.grow trong hero.json đọc memory.phuDong).
  //   ultPower / ultShares   tuyệt kỹ, % Công lên MỖI địch: hai vòng roi, bụi tre bổ xuống, rồi các đốt tre nổ dưới chân.
  // Lớn thêm một bậc ở đầu mỗi hiệp (từ hiệp 2), và mỗi lượt được đồng đội hồi máu (một lượt nhiều nhất một bậc).
  // Bậc nằm trong memory, không phải trạng thái, nên không ai xóa hay cướp được.
  const PHU_DONG={basic:1.10,steps:5,step:.05,ultPower:2,ultShares:[.18,.18,.42,.22]};
  const phuDongSteps=u=>key(u)==='phu_dong'&&passive(u)?n(u.splus.memory.phuDong):0;
  function phuDongGrow(actor){
    if(!alive(actor)||!passive(actor)||n(actor.splus.memory.phuDong)>=PHU_DONG.steps)return;
    actor.splus.memory.phuDong=n(actor.splus.memory.phuDong)+1;emit('vuonVai',actor,actor,{stacks:actor.splus.memory.phuDong});
  }
  /** A teammate's healing reaches him: he grows, once for each turn that heals him. */
  function phuDongFed(source,target,actual){
    const m=target.splus?.memory;if(key(target)!=='phu_dong'||!(actual>0)||!source||source===target||source.team!==target.team||!currentAction?.id||m.phuDongFed===currentAction.id)return;
    m.phuDongFed=currentAction.id;phuDongGrow(target);
  }
  const AUTHORED_HIT={
    // Hoả Cơ: Song Nòng Phún Hỏa + Thiên Hỏa Cạn Bình (số ở HOA_CO phía trên). Test: tests/hoa-co.test.mjs.
    hoa_co(actor,target,cast,index){
      const last=index===cast.hits-1;
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:HOA_CO.basic,action:'basic',type:'elemental'});
        if(last&&alive(target))buff(actor,target,'burn',0,HOA_CO.burnTurns,{rawPerTick:Math.round(stat(actor,'atk')*HOA_CO.burn),iconId:'burn'});
        return;
      }
      // Áp Nhiệt chốt một lần lúc mở tuyệt kỹ để mọi địch nhận cú nổ như nhau; bình cạn khi quả lớn nổ.
      if(cast.hoaCoHeat==null)cast.hoaCoHeat=hoaCoHeat(actor);
      damage(actor,target,{multiplier:HOA_CO.ultShares[index]*(last?1+HOA_CO.heatBlast*cast.hoaCoHeat:1),action:'ultimate',type:'elemental'});
      if(last&&alive(target))buff(actor,target,'burn',0,HOA_CO.burnTurns,{rawPerTick:Math.round(stat(actor,'atk')*HOA_CO.ultBurn),iconId:'burn'});
    },
    // Tử Điệp Tiên: Điệp Vũ Truyền Sinh + Vạn Điệp Hóa Kén (số ở TU_DIEP phía trên). Test: tests/tu-diep-tien.test.mjs.
    tu_diep_tien(actor,target,cast,index){
      if(cast.kind==='basic'){
        if(cast.targets.indexOf(target.id)!==index)return;
        if(target.team!==actor.team||has(actor,'meHoac')){damage(actor,target,{multiplier:TU_DIEP.solo,action:'basic',type:'elemental'});return;}
        heal(actor,target,stat(actor,'atk')*TU_DIEP.basic[index]);
        buff(actor,target,'diepLac',0,TU_DIEP.perchTurns,{charges:1,iconId:'diepLac'});
        return;
      }
      heal(actor,target,stat(actor,'atk')*TU_DIEP.ult);
      buff(actor,target,'diepKen',0,TU_DIEP.reviveTurns,{iconId:'diepKen'});
    },
    // Lăng Vân (scaffold): default rule 115% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/lang-van.test.mjs.
    // Lang Van (owner kit 2026-10-23, second revision): Thuy Chu stacks, Dong Bang, Thu The counter, and the
    // ultimate that freezes whoever is soaked and shatters whoever is already frozen.
    lang_van(actor,target,cast,index){
      const MAX=3,STACK_TURNS=2,burst=()=>Math.round(stat(actor,'atk')*.8);
      // one Thuy Chu stack (-10% speed, max 3). The third stack freezes the victim for a turn and stores the
      // melt damage, which the engine pays out when that status expires.
      const chu=t=>{
        buff(actor,t,'speedDown',.1,STACK_TURNS,{stack:true,maxStacks:MAX,iconId:'thuyChu'});
        const stacks=n(status(t,'speedDown')?.stacks);
        if(stacks>=MAX&&alive(t)){
          remove(t,x=>x.type==='speedDown'&&x.sourceId===actor.id,'dong-bang');
          buff(actor,t,'stun',0,1,{iconId:'frozen',burstOnExpire:burst(),burstType:'elemental'});
          emit('dongBang',actor,t,{burst:burst()});
        }
        return stacks;
      };
      // Thu The: at the end of her own action she braces until her next turn (+10% damage reduction; the counter
      // itself lives in the declared passive, which fires on 'receive').
      const brace=()=>{buff(actor,actor,'mitigation',.10,1,{iconId:'thuThe'});emit('thuThe',actor,actor,{});};
      if(cast.kind==='basic'){
        // three beats: two slashes on the main target, then the sweep
        const last=index===cast.hits-1, frozen=has(target,'stun');
        const dealt=damage(actor,target,{multiplier:last?.3:.35,action:'basic',type:'elemental',
          ...(last&&frozen?{critBonus:.5}:{})});
        // The three beats are ONE attack, so they soak the target once (owner: "3 nhịp nhưng chỉ tính 1 tầng").
        if(dealt>0&&!cast.langVanSoaked){cast.langVanSoaked=true;chu(target);}
        if(last){
          const splash=adjacent(target,foes(actor)).slice(0,2);
          for(const t of splash)damage(actor,t,{multiplier:.4,action:'basic',type:'elemental',secondary:true,noTriggers:true});
          if(splash.length)emit('thuyLuu',actor,target,{targets:splash.map(t=>t.id)});
          // Thua Thang: a frozen target is an opening — extra crit (above) and 30% lifesteal
          if(frozen&&dealt>0)heal(actor,actor,dealt*.3);
          energy(actor,actor,5,'lang-van-basic');
          brace();
        }
        return;
      }
      // Ultimate: the vortex hits the target in front of her...
      damage(actor,target,{multiplier:2/cast.hits,action:'ultimate',type:'elemental'});
      // The storm itself runs ONCE per cast (an AoE cast calls this rule once per target), the main hit is per target.
      if(index===cast.hits-1&&!cast.langVanStorm){
        cast.langVanStorm=true;
        const all=foes(actor).filter(alive);
        const pre=new Map(all.map(t=>[t.id,n(status(t,'speedDown')?.stacks)]));
        const wasFrozen=new Set(all.filter(t=>has(t,'stun')).map(t=>t.id));
        for(const t of all){
          if(!alive(t))continue;
          const had=pre.get(t.id)||0;
          chu(t);                       // the storm soaks everyone it hits
          if(had>=2&&!has(t,'stun'))chu(t);   // two stacks before + this one = frozen by the third
          if(wasFrozen.has(t.id)){
            damage(actor,t,{raw:Math.round(stat(actor,'atk')*1.2),type:'true',action:'ultimate',secondary:true,noTriggers:true});
            buff(actor,t,'cooldownDelay',1,1);
            // The shatter breaks the ice: the freeze ends here (no melt payout, the 150% replaces it), otherwise the
            // victim is still stunned and displace() would refuse to move it.
            remove(t,x=>x.type==='stun','vo-bang');
            // Knockback: an empty slot behind means the victim is thrown back; if an ally stands there (or it is
            // already the back row) the body slams into it and the victim is stunned for a turn instead of swapping.
            const desired=(t.slot%3)+3;
            const wall=t.slot>=3?friends(t).find(v=>v.slot===t.slot&&v.id!==t.id):friends(t).find(v=>v.slot===desired&&v.id!==t.id);
            if(t.slot>=3||wall){
              buff(actor,t,'stun',0,1,{iconId:'stun'});
              emit('wallSlam',actor,t,{blockedBy:wall?.id||null,row:t.slot>=3?'back':'front'});
            } else displace(actor,t,'push');
            emit('voBang',actor,t,{});
          }
        }
        // Han Bang Ho Giap: 2 turns of +30% defence and up to two counters per turn
        buff(actor,actor,'armorUp',.3,2,{iconId:'hanBangGiap'});
        buff(actor,actor,'counterCap2',0,2,{polarity:'buff',iconId:'hanBangGiap'});
        emit('loanVanPha',actor,actor,{enemies:all.length});
        brace();
      }
    },
    // Lăng Tiêu (scaffold): default rule 100% / 220% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/lang-tieu.test.mjs.
    // Lăng Tiêu (Tử Lôi) — kit chuẩn hoá 2026-10-23: Lôi Ấn 4 tầng -> Lôi Giáng (110% + 80% lan + Tê Liệt + 10 Nộ),
    // bạo kích trên đòn thường gắn thêm 1 tầng (engine không có thanh hành động nên phần "đẩy 15% lượt" trả bằng 15 Nộ),
    // tuyệt kỹ 200% toàn địch + 2 tầng + Vực Sấm Sét (30% Công mỗi đầu hiệp của địch, 2 hiệp).
    lang_tieu(actor,target,cast,index){
      const MAX=4;
      const crit=()=>{for(let i=events.length-1;i>=0;i--){const e=events[i];if(e.type==='damage'&&e.sourceId===actor.id&&!e.secondary)return !!e.critical;}return false;};
      const loiGiang=t=>{
        remove(t,x=>x.type==='speedDown'&&x.sourceId===actor.id,'loi-giang');
        damage(actor,t,{raw:Math.round(stat(actor,'atk')*1.1),type:'elemental',action:'passive',forceHit:true,noTriggers:true});
        for(const v of adjacent(t,foes(actor)).slice(0,2))damage(actor,v,{multiplier:.8,action:'passive',type:'elemental',secondary:true,noTriggers:true});
        if(alive(t))buff(actor,t,'stun',0,1,{iconId:'stun'});
        if(alive(actor))energy(actor,actor,10,'lang-tieu-loi-giang');
        emit('loiGiang',actor,t,{});
      };
      const mark=t=>{
        buff(actor,t,'speedDown',.05,2,{stack:true,maxStacks:MAX,iconId:'loiAn'});
        if(n(status(t,'speedDown')?.stacks)>=MAX&&alive(t))loiGiang(t);
      };
      if(cast.kind==='basic'){
        const dealt=damage(actor,target,{multiplier:1,action:'basic',type:'elemental'});
        if(dealt>0&&alive(target)){
          mark(target);
          if(crit()&&alive(target)){mark(target);if(alive(actor))energy(actor,actor,15,'lang-tieu-crit');}
        }
        return;
      }
      damage(actor,target,{multiplier:2/cast.hits,action:'ultimate',type:'elemental'});
      if(!cast.langTieuStorm){
        cast.langTieuStorm=true;
        const all=foes(actor).filter(alive);
        for(const t of all){
          if(!alive(t))continue;
          mark(t); if(alive(t))mark(t);                                  // +2 tầng ngay
          if(alive(t))buff(actor,t,'burn',0,2,{pctAtk:.3,iconId:'loiTruong'});  // Vực Sấm Sét 2 hiệp
        }
        emit('loiTruong',actor,actor,{enemies:all.length});
      }
    },
    // Lăng Nguyệt (scaffold): default rule 110% / 210% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/lang-nguyet.test.mjs.
    // Lăng Nguyệt (Phong Linh Cung Thủ) — kit chuẩn hoá 2026-10-23: Phong Khắc 3 tầng (-12% giáp/tầng),
    // đòn thường 110% xuyên 20% giáp, bạo kích đẩy lùi lượt, tuyệt kỹ 210% toàn địch + 1 tầng + -25% tốc 2 hiệp.
    // Tật Phong Xạ (bắn truy kích 80% + 10 Nộ) bắn ngay khi mục tiêu đủ 3 tầng — engine chưa có hook "đồng đội đánh",
    // nên cò bắn tại chính thời điểm đủ tầng.
    lang_nguyet(actor,target,cast,index){
      const MAX=3;
      const crit=()=>{for(let i=events.length-1;i>=0;i--){const e=events[i];if(e.type==='damage'&&e.sourceId===actor.id&&!e.secondary)return !!e.critical;}return false;};
      const mark=t=>{
        buff(actor,t,'armorDown',.12,2,{stack:true,maxStacks:MAX,iconId:'phongKhac'});
        const st=n(status(t,'armorDown')?.stacks);
        if(st>=MAX&&alive(t)&&alive(actor)&&actor.splus.memory.tatRound!==round){actor.splus.memory.tatRound=round; // once per round, as her kit text says
          damage(actor,t,{multiplier:.8,action:'passive',type:'elemental',forceHit:true,secondary:true,noTriggers:true});
          energy(actor,actor,10,'lang-nguyet-passive');
          emit('tatPhongXa',actor,t,{stacks:st});
        }
        return st;
      };
      if(cast.kind==='basic'){
        // Xuyên Tâm: bỏ qua 20% giáp của mục tiêu
        buff(actor,target,'armorDown',.2,1,{iconId:'xuyenTam'});
        const dealt=damage(actor,target,{multiplier:1.1,action:'basic',type:'elemental'});
        if(dealt>0&&alive(target)){
          mark(target);
          if(crit()&&alive(target))buff(actor,target,'cooldownDelay',1,1);   // bạo kích: đẩy lùi thanh hành động
        }
        return;
      }
      damage(actor,target,{multiplier:2.1/cast.hits,action:'ultimate',type:'elemental'});
      if(!cast.langNguyetStorm){
        cast.langNguyetStorm=true;
        const all=foes(actor).filter(alive);
        for(const t of all){
          if(!alive(t))continue;
          buff(actor,t,'speedDown',.25,2,{iconId:'phongKhac'});
          mark(t);
        }
        if(alive(actor))energy(actor,actor,20,'lang-nguyet-thuan-phong');   // Thuận Phong: engine không có thanh hành động
        emit('thuanPhong',actor,actor,{enemies:all.length});
      }
    },
    // Tiểu Linh (scaffold): default rule 90% / 210% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/tieu-linh.test.mjs.
    // Tiểu Linh (Tiểu Quái Y) — kit chuẩn hoá 2026-10-23: hồi máu đầu hiệp cho đồng đội yếu nhất, Độc Mộc Chú 3 tầng
    // (35% Công mỗi tầng mỗi đầu hiệp địch), đòn thường 90% + 1 tầng, tuyệt kỹ hồi 6% HP tối đa toàn đội + buff
    // Hưng Phấn 2 hiệp + kích nổ độc + Hỗn Loạn. Nửa lượng sát thương độc chuyển thành máu cho cả đội: engine chưa có
    // hook "đầu hiệp của địch" trong rule nên phần hút máu được trả ngay khi gây độc (50% của 35% Công).
    tieu_linh(actor,target,cast,index){
      const MAX=3;
      const lowestAlly=()=>friends(actor).filter(alive).sort((a,b)=>(a.hp/a.maxHp)-(b.hp/b.maxHp))[0]||actor;
      const poison=t=>{
        buff(actor,t,'poison',0,2,{pctAtk:.35,stack:true,maxStacks:MAX,iconId:'docMoc'});
        // 50% sát thương độc chuyển thành máu chia cho cả đội
        const back=Math.round(stat(actor,'atk')*.35*.5);
        for(const a of friends(actor).filter(alive))heal(actor,a,Math.round(back/Math.max(1,friends(actor).filter(alive).length)));
      };
      if(cast.kind==='basic'){
        const dealt=damage(actor,target,{multiplier:.9,action:'basic',type:'elemental'});
        if(dealt>0&&alive(target)){
          poison(target);
          if(rng('tieu-linh-slow')<.4)buff(actor,target,'speedDown',.15,1,{iconId:'docMoc'});
        }
        return;
      }
      // Tuyệt kỹ: hồi máu + giải bùa cho đồng đội, buff Hưng Phấn, kích nổ độc của địch
      if(!cast.tieuLinhBloom){
        cast.tieuLinhBloom=true;
        const healAmount=Math.round(actor.maxHp*.06);
        for(const a of friends(actor).filter(alive)){
          heal(actor,a,healAmount);
          if(a.hp<a.maxHp*.5)cleanse(actor,a);
          buff(actor,a,'attackUp',.1,2,{iconId:'hungPhan'});
          buff(actor,a,'critUp',.1,2,{iconId:'hungPhan'});
        }
        emit('hoiXuan',actor,actor,{team:friends(actor).filter(alive).length});
        for(const t of foes(actor).filter(alive)){
          const st=status(t,'poison');
          if(st){
            const stacks=n(st.stacks)||1;
            damage(actor,t,{raw:Math.round(stat(actor,'atk')*.35*stacks),type:'elemental',action:'ultimate',secondary:true,noTriggers:true});
          }
          buff(actor,t,'confusion',0,1,{iconId:'honLoan',chance:.15});
          buff(actor,t,'resistDown',.3,1,{iconId:'honLoan'});
          buff(actor,t,'damageDown',.1,1,{iconId:'honLoan'});
        }
        emit('honLoan',actor,actor,{});
      }
    },
    // Lăng Chân (scaffold): default rule 120% / 220% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/lang-chan.test.mjs.
    // Lăng Chân (Vô Cực Kiếm Tử) — cận chiến burst: đòn thường lao tới chém (lunge 260ms, vòng xoáy Âm Dương nổ tại
    // mục tiêu), tuyệt kỹ cắm kiếm xuống đất khai mở bát quái phủ cả sân. Trạng thái (giảm tốc, phong tỏa) do effects
    // trong brief chạy sau hit; ở đây chỉ thêm sự kiện để cue nội tại có tiếng.
    lang_chan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.2:2.2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
      if(cast.kind==='ultimate'&&!cast.langChanBatQuai){
        cast.langChanBatQuai=true;
        emit('batQuai',actor,actor,{enemies:foes(actor).filter(alive).length});
      }
    },
    // Kính Hồ Yêu (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/kinh-ho-yeu.test.mjs.
    kinh_ho_yeu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Bách Nhãn Đồng Nhân (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/bach-nhan-dong-nhan.test.mjs.
    bach_nhan_dong_nhan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Bích Diệp Thuyền Phu (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/bich-diep-thuyen-phu.test.mjs.
    bich_diep_thuyen_phu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Cân Hồn Phán Quan (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/can-hon-phan-quan.test.mjs.
    can_hon_phan_quan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Cốt Luân Thiết Nữ: đòn thường 110% một địch. Ulti (owner 16/12/2026, ném nhiều đợt như Thổ A) đánh toàn bộ địch
    // 5 lần theo 4 đợt bánh xe của hero.json volley (hit 0 = quạt, 1-2 = đôi + bóng, 3 = bánh xe nảy, 4 = nổ xoáy),
    // sát thương nguyên tố 30/25/25/40/80% = 200% mỗi địch. Cấm khiên + giảm giáp do effects áp ở hit cuối cho từng địch.
    cot_luan_thiet_nu(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:1.1,action:'basic',type:'elemental'});return;}
      const mul=[0.3,0.25,0.25,0.4,0.8][index]||0;
      if(mul>0)damage(actor,target,{multiplier:mul,action:'ultimate',type:'elemental'});
    },
    // Khắc Ấn Lão Tượng (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/khac-an-lao-tuong.test.mjs.
    khac_an_lao_tuong(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Mộ Bia Kiếm Khách (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/mo-bia-kiem-khach.test.mjs.
    mo_bia_kiem_khach(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Mộng Diệp Lang (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/mong-diep-lang.test.mjs.
    mong_diep_lang(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Quả Nhân Không Mặt (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/qua-nhan-khong-mat.test.mjs.
    qua_nhan_khong_mat(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Tâm Lô Hồng Nữ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/tam-lo-hong-nu.test.mjs.
    tam_lo_hong_nu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Tàm Ti Lão Mẫu (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/tam-ti-lao-mau.test.mjs.
    tam_ti_lao_mau(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Thạch Thai Mẫu (scaffold): default rule 90% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/thach-thai-mau.test.mjs.
    thach_thai_mau(actor,target,cast,index){
      const power=cast.kind==='basic'?0.9:1; // tank ultimate deals half (22/12/2026)
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Thiết Phiến Kê Nữ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/thiet-phien-ke-nu.test.mjs.
    thiet_phien_ke_nu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Tỏa Liên Tù Nữ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/toa-lien-tu-nu.test.mjs.
    toa_lien_tu_nu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Toán Bàn Thương Nhân (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/toan-ban-thuong-nhan.test.mjs.
    toan_ban_thuong_nhan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Triều Cốt Bà Bóng (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/trieu-cot-ba-bong.test.mjs.
    trieu_cot_ba_bong(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Vạn Tượng Sơn Nhân (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/van-tuong-son-nhan.test.mjs.
    van_tuong_son_nhan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Xích Nhật Đao Đồng (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/xich-nhat-dao-dong.test.mjs.
    xich_nhat_dao_dong(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Hồ Lô Thôn Thiên Đồng (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/ho-lo-thon-thien-dong.test.mjs.
    ho_lo_thon_thien_dong(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Trúc Nhân Vô Cốt (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/truc-nhan-vo-cot.test.mjs.
    truc_nhan_vo_cot(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Sa Lậu Lão Quỷ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/sa-lau-lao-quy.test.mjs.
    sa_lau_lao_quy(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Hương Hỏa Vô Đầu Tăng (scaffold): default rule 90% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/huong-hoa-vo-dau-tang.test.mjs.
    huong_hoa_vo_dau_tang(actor,target,cast,index){
      const power=cast.kind==='basic'?0.9:1; // tank ultimate deals half (22/12/2026)
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Chúc Long Hỏa Đồng (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/chuc-long-hoa-dong.test.mjs.
    chuc_long_hoa_dong(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Thạch Diện Phật Tử (scaffold): default rule 90% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/thach-dien-phat-tu.test.mjs.
    thach_dien_phat_tu(actor,target,cast,index){
      const power=cast.kind==='basic'?0.9:1; // tank ultimate deals half (22/12/2026)
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Đăng Lung Ngư Nữ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/dang-lung-ngu-nu.test.mjs.
    dang_lung_ngu_nu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Hải Nhãn Đồng Tử (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/hai-nhan-dong-tu.test.mjs.
    hai_nhan_dong_tu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:1; // support ultimate deals half (22/12/2026)
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Chỉ Diện Hồn Sư (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/chi-dien-hon-su.test.mjs.
    chi_dien_hon_su(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Đào Ngẫu Tướng Quân (scaffold): default rule 90% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/dao-ngau-tuong-quan.test.mjs.
    dao_ngau_tuong_quan(actor,target,cast,index){
      const power=cast.kind==='basic'?0.9:1; // tank ultimate deals half (22/12/2026)
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Đinh Ba Hải Tặc Câm (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/dinh-ba-hai-tac-cam.test.mjs.
    dinh_ba_hai_tac_cam(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Khô Lâu Chẩm Nữ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/kho-lau-cham-nu.test.mjs.
    kho_lau_cham_nu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Chu Tước Hỏa Thần (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/chu-tuoc-hoa-than.test.mjs.
    chu_tuoc_hoa_than(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Thiết Hạc Đạo Nhân (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/thiet-hac-dao-nhan.test.mjs.
    thiet_hac_dao_nhan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Hoa Nghiệt Nữ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/hoa-nghiet-nu.test.mjs.
    hoa_nghiet_nu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Trùng Cổ Đồng Tử (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/trung-co-dong-tu.test.mjs.
    trung_co_dong_tu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Ngư Cốt Kiếm Cơ (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/ngu-cot-kiem-co.test.mjs.
    ngu_cot_kiem_co(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Nấm Độc Tiểu Vu (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/nam-doc-tieu-vu.test.mjs.
    nam_doc_tieu_vu(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Đằng Phát Yêu Cơ (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/dang-phat-yeu-co.test.mjs.
    dang_phat_yeu_co(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Kim Ô Chiến Thần (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/kim-o-chien-than.test.mjs.
    kim_o_chien_than(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Thiết Thi Ma Quân (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/thiet-thi-ma-quan.test.mjs.
    // Owner 21/12/2026 ("tank thì phải trâu máu hoặc trâu giáp"): the Kim SSR tank. Basic 90%; the ultimate raises the
    // corpse army over EVERY enemy for 100% (half of a 200% team ult), taunts each one it hits for a turn, and once per
    // cast armours him up (+30% armour, shield 15% max HP, 2 turns). Armour-down 20% stays in the declared effects.
    thiet_thi_ma_quan(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:.9/cast.hits,action:'basic',type:'elemental'});return;}
      damage(actor,target,{multiplier:1/cast.hits,action:'ultimate',type:'elemental'});
      if(index===cast.hits-1&&alive(target)&&alive(actor))buff(actor,target,'taunted',0,1,{polarity:'debuff'});
      if(!cast.thietThiGuard&&alive(actor)){cast.thietThiGuard=true;buff(actor,actor,'armorUp',.3,2);shield(actor,actor,actor.maxHp*.15,{turns:2});emit('thiGiap',actor,actor,{});}
    },
    // Thanh Đế Xuân Thần (scaffold): default rule 110% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/thanh-de-xuan-than.test.mjs.
    thanh_de_xuan_than(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Nghiệp Hỏa Tu La (scaffold): default rule 110% / 280% elemental damage split over the hits.
    // Owner 18/12/2026 ("e làm tiếp 545 548 đi"): the ulti lands in 6 beats, one per rolling wheel (hero.json hits),
    // each power/cast.hits, so the total stays 280% on the one target.
    // Write this hero's special mechanics HERE and extend tests/nghiep-hoa-tu-la.test.mjs.
    nghiep_hoa_tu_la(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:soloUltPower(actor,2.8);
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Bạch Hổ Sát Thần: Săn mồi + Hổ Ấn (rules ở BACH_HO phía trên). Test: tests/bach-ho-sat-than.test.mjs.
    bach_ho_sat_than(actor,target,cast,index){
      if(cast.kind==='basic'){
        bachHoStrike(actor,target,1.1/cast.hits,'basic');
        if(alive(target))bachHoAddMark(actor,target);
      }else{
        const marks=bachHoMarks(target);
        bachHoStrike(actor,target,soloUltPower(actor,2.8)/cast.hits,'ultimate');
        if(marks>0){
          target.splus.memory.hoAn=0;
          emit('hoAnBurst',actor,target,{consumed:marks});
          if(alive(target))damage(actor,target,{multiplier:BACH_HO.burstPerMark*marks,action:'ultimate',type:'elemental',secondary:true});
        }
      }
      bachHoPounce(actor,cast,target);
    },
    // Huyết Ảnh: Song Ảnh Đoạt Mệnh + Huyết Nguyệt Vô Ảnh (số liệu ở HUYET_ANH phía trên). Test: tests/huyet-anh.test.mjs.
    huyet_anh(actor,target,cast,index){
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:HUYET_ANH.basic,action:'basic',type:'elemental'});
        if(index===cast.hits-1)huyetAnhMark(actor,target);
        return;
      }
      // Tổng chốt lúc mở tuyệt kỹ: đếm địch một lần để 5 nhát luôn cộng đúng bằng tổng.
      if(cast.huyetAnhPower==null)cast.huyetAnhPower=soloUltPower(actor,HUYET_ANH.ultFloor);
      const total=HUYET_ANH.ultShares.reduce((a,b)=>a+b,0),prey=ratio(target)<HUYET_ANH.preyHp;
      damage(actor,target,{multiplier:cast.huyetAnhPower*HUYET_ANH.ultShares[index]/total*(prey?1+HUYET_ANH.preyBonus:1),action:'ultimate',type:'elemental'});
    },
    // Mị Ma: Roi Tình Hút Phách + Nhất Vẫn Đoạt Tâm (số liệu ở MI_MA phía trên). Test: tests/mi-ma.test.mjs.
    mi_ma(actor,target,cast,index){
      if(cast.kind==='basic'){
        const dealt=damage(actor,target,{multiplier:MI_MA.basic[index],action:'basic',type:'elemental'});
        if(dealt>0)heal(actor,actor,dealt*MI_MA.drain);
        if(index===cast.hits-1&&target.team!==actor.team&&dealt>0&&alive(target)&&rng('splus.mi-ma-charm')<MI_MA.basicCharm)miMaCharm(actor,target);
        return;
      }
      // Chọn người bị mê hoặc một lần, ngay trước lần nổ cuối: địch còn sống nhiều Công nhất, bỏ qua kẻ đang [Tỉnh Mộng].
      if(index===cast.hits-1&&!cast.miMaPrey)cast.miMaPrey=strongest(cast.targets.map(unit).filter(t=>alive(t)&&!has(t,'tinhMong'))).slice(0,MI_MA.ultCharm).map(t=>t.id);
      damage(actor,target,{multiplier:MI_MA.ult[index],action:'ultimate',type:'elemental'});
      if(index===cast.hits-1&&cast.miMaPrey.includes(target.id))miMaCharm(actor,target);
    },
    // Thiên Cục Kỳ Nương: Lạc Tử Định Vị + Thiên Cục Chiếu Tướng (số liệu ở KY_NUONG phía trên). Test: tests/ky-nuong.test.mjs.
    ky_nuong(actor,target,cast,index){
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:KY_NUONG.basic,action:'basic',type:'elemental'});
        if(passive(actor)&&target.team!==actor.team)placePiece(actor,target);
        return;
      }
      const g=cast.kyNuong;
      if(index===0&&g.swap&&!g.swapped){
        g.swapped=true;const rear=unit(g.rear),lead=unit(g.lead);
        if(canMove(rear)&&canMove(lead)&&rear.slot===g.from&&lead.slot===g.to){rear.slot=g.to;lead.slot=g.from;syncZones();emit('displacement',actor,rear,{from:g.from,to:g.to,swappedId:lead.id});}else g.swap=false;
      }
      if(index<2){damage(actor,target,{multiplier:KY_NUONG.wave[index],action:'ultimate',type:'elemental'});if(index===1){g.prey=null;kyNuongPrey(cast);}return;}
      if(target.id===kyNuongPrey(cast))damage(actor,target,{multiplier:KY_NUONG.mate[index-2]*g.foes,action:'ultimate',type:'elemental'});
    },
    // Huyền Cầm Vô Mục: Nhất Huyền Điểm Phách + Thất Âm Tỏa Trận (số liệu ở HUYEN_CAM phía trên). Test: tests/huyen-cam.test.mjs.
    huyen_cam(actor,target,cast,index){
      if(cast.kind==='ultimate'){damage(actor,target,{multiplier:HUYEN_CAM.ult[index],action:'ultimate',type:'elemental'});return;}
      if(cast.targets[index]===target.id)damage(actor,target,{multiplier:index?HUYEN_CAM.echo:HUYEN_CAM.basic,action:'basic',type:'elemental'});
    },
    // Tuyết Vô Ngân: Nhất Bộ Vô Ngân + Nhất Thiểm Khai Tuyết (số liệu ở TUYET phía trên). Test: tests/tuyet-vo-ngan.test.mjs.
    tuyet_vo_ngan(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:TUYET.basic,action:'basic',type:'elemental'});tuyetMark(actor,target);return;}
      // Số địch chốt ở nhát đầu.
      if(cast.tuyetPower==null)cast.tuyetPower=soloUltPower(actor,TUYET.ultFloor);
      damage(actor,target,{multiplier:cast.tuyetPower*TUYET.ultShares[index]/TUYET.ultShares.reduce((a,b)=>a+b,0),action:'ultimate',type:'elemental'});
      if(index===cast.hits-1)tuyetOpen(target,actor);
    },
    // Cự Lực Đô Vật: Quăng Người Như Quăng Bị + Cả Sới Cùng Bay (số liệu ở CU_LUC phía trên). Test: tests/cu-luc.test.mjs.
    // cast.targets[0] luôn là kẻ bị ông túm làm vũ khí.
    cu_luc(actor,target,cast,index){
      const weapon=cast.targets[0]===target.id;
      if(cast.kind==='ultimate'){
        damage(actor,target,{multiplier:CU_LUC.ult[index],action:'ultimate',type:'physical'});
        if(index===cast.hits-1&&alive(target)){buff(actor,target,'armorDown',CU_LUC.armor,CU_LUC.armorTurns);if(weapon)cuLucTrip(actor,target);}
        return;
      }
      if(cast.targets.length<2){damage(actor,target,{multiplier:CU_LUC.solo,action:'basic',type:'physical'});cuLucTrip(actor,target);return;}
      if(weapon){damage(actor,target,{multiplier:CU_LUC.basic,action:'basic',type:'physical'});cuLucTrip(actor,target);return;}
      const heft=Math.min(CU_LUC.heftCap,n(unit(cast.targets[0])?.maxHp)*CU_LUC.heft/Math.max(1,stat(actor,'atk')));
      damage(actor,target,{multiplier:CU_LUC.basic+heft,action:'basic',type:'physical'});
    },
    // Thanh Ngưu Mục Đồng: Sáo Gọi Mạ Non + Mùa Vàng Trĩu Hạt (số liệu ở THANH_NGUU phía trên). Test: tests/thanh-nguu.test.mjs.
    thanh_nguu(actor,target,cast,index){
      if(cast.kind==='basic'){
        const charmed=has(actor,'meHoac');damage(actor,target,{multiplier:THANH_NGUU.basic,action:'basic',type:'elemental'});
        if(!charmed)maSow(actor,weakest(friends(actor).filter(t=>!maOf(t)))[0]);
        return;
      }
      if(index===0)heal(actor,target,stat(actor,'atk')*THANH_NGUU.ult);
      else if(index===1)maCut(target,1,'maChin');
      // Hai người được gieo lại chốt một lần, sau khi cả đội đã hồi.
      else if((cast.maSow??=weakest(friends(actor)).slice(0,THANH_NGUU.sow).map(t=>t.id)).includes(target.id))maSow(actor,target);
    },
    // Tàn Nguyệt: Nguyệt Nha Trảm + Tàn Nguyệt Đoạn Thiên (số liệu ở TAN_NGUYET phía trên). Test: tests/tan-nguyet.test.mjs.
    tan_nguyet(actor,target,cast,index){
      const full=passive(actor)&&moonPhase()===2;
      if(cast.kind==='basic'){damage(actor,target,{multiplier:TAN_NGUYET.basic,action:'basic',type:'physical',forceCrit:full});return;}
      // Tổng chốt lúc mở tuyệt kỹ: đếm địch một lần để năm nhát luôn cộng đúng bằng tổng.
      if(cast.tanNguyetPower==null)cast.tanNguyetPower=soloUltPower(actor,TAN_NGUYET.ultFloor);
      damage(actor,target,{multiplier:cast.tanNguyetPower*TAN_NGUYET.ultShares[index]/100,action:'ultimate',type:'physical'});
      if(full&&index===cast.hits-1&&alive(target))buff(actor,target,'armorDown',TAN_NGUYET.fullArmor,TAN_NGUYET.fullArmorTurns);
    },
    // Dế Vương Thiết Cước: Tung Càng Thách Đấu + Nhất Sới Định Vương (số liệu ở DE_VUONG phía trên). Test: tests/de-vuong.test.mjs.
    de_vuong(actor,target,cast,index){
      const last=index===cast.hits-1;
      if(cast.kind==='basic')damage(actor,target,{multiplier:DE_VUONG.basic,action:'basic',type:'physical'});
      else{
        // Tổng tuyệt kỹ chốt một lần ở cú đầu.
        if(cast.duelPower==null)cast.duelPower=soloUltPower(actor,DE_VUONG.ultFloor);
        damage(actor,target,{multiplier:cast.duelPower*DE_VUONG.ultShares[index]/DE_VUONG.ultShares.reduce((a,b)=>a+b,0),action:'ultimate',type:'physical'});
      }
      if(last&&!has(actor,'meHoac'))duelStart(actor,target);
    },
    // Lãng Thạch: Thia Lia Ba Nhịp + Nhất Thạch Thiên Ba (số liệu ở LANG_THACH phía trên). Test: tests/lang-thach.test.mjs.
    lang_thach(actor,target,cast,index){
      const basic=cast.kind==='basic',hits=cast.langThach??={};
      if(basic&&(index>=(cast.skips??=langThachSkips(actor))||cast.targets[index%cast.targets.length]!==target.id))return;
      const dealt=damage(actor,target,{multiplier:basic?LANG_THACH.skip[index]:LANG_THACH.ult[index],action:cast.kind,type:'elemental'});
      if(dealt>0&&(hits[target.id]=n(hits[target.id])+1)===2&&passive(actor)&&alive(target))buff(actor,target,'speedDown',LANG_THACH.slow,LANG_THACH.slowTurns);
    },
    // Nê Pháo: Pháo Tung Trời + Đại Địa Nhất Pháo (số liệu ở NE_PHAO phía trên). Test: tests/ne-phao.test.mjs.
    ne_phao(actor,target,cast,index){
      if(cast.kind==='basic'){shells.push({id:`${actor.id}:${round}:${actionSerial}`,sourceId:actor.id,team:target.team,slot:target.slot});emit('shellFire',actor,target,{team:target.team,slot:target.slot});return;}
      if(damage(actor,target,{multiplier:NE_PHAO.ultPower*NE_PHAO.ultShares[index],action:'ultimate',type:'physical'})>0&&index===NE_PHAO.ultShares.length-1)nePhaoStick(actor,target);
    },
    // Bách Túc Miêu Nương: Thiết Tiên Phệ Huyết + Bách Túc Tỏa Hồn (số liệu ở BACH_TUC phía trên). Test: tests/bach-tuc.test.mjs.
    bach_tuc(actor,target,cast,index){
      if(cast.kind==='basic'){const dealt=damage(actor,target,{multiplier:BACH_TUC.basic,action:'basic',type:'physical'});if(dealt>0&&alive(target))gu(actor,target);return;}
      const wrap=index===0,dealt=damage(actor,target,{multiplier:wrap?BACH_TUC.ultWrap:BACH_TUC.ultYank,action:'ultimate',type:'physical'});
      if(!alive(target))return;
      if(wrap){if(dealt>0)gu(actor,target);return;}
      if(guOn(target))detonate(target,s=>s.type==='pheHuyetCo');
    },
    // Hồi Khắc Tiên Sinh: Vặn Ngược Kim Giờ + Vạn Khắc Quy Nguyên (số liệu ở HOI_KHAC phía trên). Test: tests/hoi-khac.test.mjs.
    hoi_khac(actor,target,cast,index){
      if(cast.kind==='basic'){
        // Bị [Mê Hoặc] thì ông gõ nhầm người bên cạnh, không hồi.
        if(has(actor,'meHoac')||target.team!==actor.team){damage(actor,target,{multiplier:1,action:'basic',type:'elemental'});return;}
        khacHeal(actor,target,HOI_KHAC.basic);return;
      }
      if(index===0){khacHeal(actor,target,HOI_KHAC.ult);return;}
      // Đúng giờ: hiệu ứng xấu mới dính gần nhất bị quay ngược mất.
      const late=statuses(target).filter(s=>s.polarity==='debuff').reduce((a,s)=>!a||n(s.appliedRound)>=n(a.appliedRound)?s:a,null);
      if(late)cleanse(target,1,s=>s===late);
    },
    // Thủy Luân: Múc Đầy Đổ Vơi + Bình Thủy Tương Phùng (số liệu ở THUY_LUAN phía trên). Test: tests/thuy-luan.test.mjs.
    thuy_luan(actor,target,cast,index){
      if(cast.kind==='basic'){
        // Bị [Mê Hoặc] thì cô tạt nước nhầm người bên cạnh, không hồi.
        if(has(actor,'meHoac')||target.team!==actor.team){damage(actor,target,{multiplier:1,action:'basic',type:'elemental'});return;}
        thuyLuanPour(actor,target);return;
      }
      if(index===0)thuyLuanLevel(actor,target,cast);else heal(actor,target,stat(actor,'atk')*THUY_LUAN.ult);
    },
    // Phong Diên: Giật Dây Cắt Gió + Già Thiên Diều Ảnh (số liệu ở PHONG_DIEN phía trên). Test: tests/phong-dien.test.mjs.
    phong_dien(actor,target,cast,index){
      const basic=cast.kind==='basic';
      damage(actor,target,{multiplier:basic?PHONG_DIEN.basic:PHONG_DIEN.ultPower*PHONG_DIEN.ultShares[index],action:cast.kind,type:'physical'});
    },
    // Kim Tiễn: Một Nhát Gọn + Đoạn Mệnh Tuyến (số liệu ở KIM_TIEN phía trên). Test: tests/kim-tien.test.mjs.
    kim_tien(actor,target,cast,index){
      if(cast.kind==='basic'){if(damage(actor,target,{multiplier:KIM_TIEN.basic,action:'basic',type:'physical'})>0)kimTienCut(actor,target);return;}
      if(cast.kimTienPower==null)cast.kimTienPower=soloUltPower(actor,KIM_TIEN.ultFloor); // chốt một lần, để địch ngã giữa chừng không làm hụt tổng
      if(damage(actor,target,{multiplier:cast.kimTienPower*KIM_TIEN.ultShares[index],action:'ultimate',type:'physical'})>0)kimTienCut(actor,target);
    },
    // Vọng Triều: Giật Cần + Nhất Câu Vạn Lãng (số liệu ở VONG_TRIEU phía trên). Test: tests/vong-trieu.test.mjs.
    vong_trieu(actor,target,cast,index){
      const basic=cast.kind==='basic';
      damage(actor,target,{multiplier:basic?VONG_TRIEU.basic:VONG_TRIEU.ultPower*VONG_TRIEU.ultShares[index],action:cast.kind,type:'physical'});
      if(basic&&alive(actor))vongBait(actor);
    },
    // Lim Nương: Thúc Cổng + Lũy Tre Khép Cổng (số liệu ở LIM_NUONG phía trên). Test: tests/lim-nuong.test.mjs.
    lim_nuong(actor,target,cast,index){
      const basic=cast.kind==='basic';
      if(!basic&&!cast.limShut){cast.limShut=true;actor.splus.memory.limShutUntil=round+1;limGate(actor);}
      damage(actor,target,{multiplier:basic?LIM_NUONG.basic:LIM_NUONG.ultPower*LIM_NUONG.ultShares[index],action:cast.kind,type:'physical'});
    },
    // Lưu Ly: Quật Ống Thổi + Lò Hồng Tái Sinh (số liệu ở LUU_LY phía trên). Test: tests/luu-ly.test.mjs.
    luu_ly(actor,target,cast,index){
      if(cast.kind==='ultimate'){if(index===0)luuDraw(actor,target,Infinity);else heal(actor,target,stat(actor,'atk')*LUU_LY.ult);return;}
      damage(actor,target,{multiplier:LUU_LY.hit,action:'basic',type:'elemental'});
      if(has(actor,'meHoac')||target.team===actor.team)return; // bị mê thì chỉ quật nhầm người, không hồi, không đập bình
      luuSmash(actor,target);
      const team=friends(actor),low=weakest(team)[0];if(low)heal(actor,low,stat(actor,'atk')*LUU_LY.heal);
      const ill=u=>statuses(u).filter(s=>s.polarity==='debuff'&&!s.zone).length,sick=ill(low)?low:team.slice().sort((a,b)=>ill(b)-ill(a)||bySlot(a,b))[0];
      if(sick&&ill(sick))luuDraw(actor,sick);
    },
    // Lân Vũ: Lân Há Miệng + Lân Xuất Sới (số liệu ở LAN_VU phía trên). Test: tests/lan-vu.test.mjs.
    lan_vu(actor,target,cast,index){
      if(cast.kind==='basic'){
        const held=damage(actor,target,{multiplier:LAN_VU.basic,action:'basic',type:'physical'})>0?lanVuSpit(actor):0;
        if(held>0){emit('lanNha',actor,target,{amount:held});if(alive(target))damage(actor,target,{raw:held,type:'physical',action:'basic',secondary:true});}
        return;
      }
      if(index<LAN_VU.hops){
        const path=lanVuPath(cast),i=path.indexOf(target.id),whose=k=>LAN_VU.order[k]%path.length;if(whose(index)!==i)return;
        damage(actor,target,{multiplier:LAN_VU.hop/LAN_VU.order.filter((_,k)=>whose(k)===i).length,action:'ultimate',type:'physical'});return;
      }
      // Cú đáp: cả đội trúng, phần đã nuốt chia đều cho những người còn đứng lúc chàng đáp xuống.
      if(cast.lanVuHeld==null){const n0=cast.targets.map(unit).filter(alive).length;cast.lanVuHeld=lanVuSpit(actor)/Math.max(1,n0);if(cast.lanVuHeld>0)emit('lanNha',actor,target,{amount:Math.round(cast.lanVuHeld),all:true});}
      damage(actor,target,{multiplier:LAN_VU.land,action:'ultimate',type:'physical'});
      if(cast.lanVuHeld>0&&alive(target))damage(actor,target,{raw:cast.lanVuHeld,type:'physical',action:'ultimate',secondary:true});
    },
    // Xuyên Sơn: Trồi Sau Lưng + Rỗng Ruột Núi (số liệu ở XUYEN_SON phía trên). Test: tests/xuyen-son.test.mjs.
    xuyen_son(actor,target,cast,index){
      if(cast.kind==='basic'){if(damage(actor,target,{multiplier:XUYEN_SON.basic,action:'basic',type:'physical',forceCrit:xuyenSonPit(actor,target)})>0)xuyenSonDig(actor,target);return;}
      if(index<XUYEN_SON.claws){
        const path=xuyenSonPath(cast),i=path.indexOf(target.id),whose=k=>k%path.length;if(whose(index)!==i)return;
        const share=Array.from({length:XUYEN_SON.claws},(_,k)=>k).filter(k=>whose(k)===i).length;
        if(damage(actor,target,{multiplier:XUYEN_SON.claw/share,action:'ultimate',type:'physical',forceCrit:xuyenSonPit(actor,target)})>0)xuyenSonDig(actor,target);
        return;
      }
      damage(actor,target,{multiplier:XUYEN_SON.crash,action:'ultimate',type:'physical',forceCrit:xuyenSonPit(actor,target)});
    },
    // Đồng Cổ: Đấm Dội Vòng Đồng + Ba Nhịp Giậm Trống (số liệu ở DONG_CO phía trên). Test: tests/dong-co.test.mjs.
    dong_co(actor,target,cast,index){
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:DONG_CO.basic,action:'basic',type:'physical'});
        const beats=dongCoBeats(actor);if(!beats)return;
        actor.splus.memory.nhipDong=0;
        const near=foes(actor).filter(u=>u!==target&&alive(u)).sort((a,b)=>Math.abs(a.slot%3-target.slot%3)-Math.abs(b.slot%3-target.slot%3)||bySlot(a,b)).slice(0,beats);
        for(const foe of near){emit('doiAm',actor,foe);damage(actor,foe,{multiplier:DONG_CO.echo,action:'basic',type:'physical',secondary:true,noTriggers:true});}
        return;
      }
      damage(actor,target,{multiplier:DONG_CO.ultPower*DONG_CO.ultShares[index],action:'ultimate',type:'elemental'});
      if(index<DONG_CO.ultShares.length-1||!alive(actor))return;
      if(alive(target))buff(actor,target,'taunted',0,DONG_CO.taunt,{polarity:'debuff'});
      if(!cast.dongCo){cast.dongCo=true;for(const ally of friends(actor).filter(alive))shield(actor,ally,actor.maxHp*DONG_CO.shield,{turns:DONG_CO.shieldTurns});if(passive(actor))dongCoBeat(actor,DONG_CO.beatMax);}
    },
    // Bạch Từ: Cánh Tay Sứ + Nghìn Mảnh Một Thân (số liệu ở BACH_TU phía trên). Test: tests/bach-tu.test.mjs.
    bach_tu(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:BACH_TU.basic+BACH_TU.shard*bachTuSeams(actor),action:'basic',type:'physical'});return;}
      if(index===BACH_TU.ultShares.length-1&&!cast.bachTu&&alive(actor)){cast.bachTu=true;cleanse(actor);heal(actor,actor,actor.maxHp*BACH_TU.mend);if(passive(actor))bachTuSeam(actor);}
      damage(actor,target,{multiplier:BACH_TU.ultPower*BACH_TU.ultShares[index],action:'ultimate',type:'physical'});
    },
    // Ảnh Đăng: Chém Từ Trong Bóng + Đèn Kéo Quân (số liệu ở ANH_DANG phía trên). Test: tests/anh-dang.test.mjs.
    anh_dang(actor,target,cast,index){
      const o={type:'physical',armorPierce:anhDangPierce(actor,target)};
      if(cast.kind==='basic'){if(damage(actor,target,{...o,multiplier:ANH_DANG.basic,action:'basic'})>0)anhDangTake(actor,target);return;}
      const dealt=damage(actor,target,{...o,multiplier:ANH_DANG.ultPower*ANH_DANG.ultShares[index],action:'ultimate'});
      if(dealt>0&&(index===0||index===ANH_DANG.ultShares.length-1))anhDangTake(actor,target);
    },
    // Phu Trạm: Tiếp Đuốc + Thiên Lý Truyền Hỏa (số liệu ở PHU_TRAM phía trên). Test: tests/phu-tram.test.mjs.
    phu_tram(actor,target,cast,index){
      const basic=cast.kind==='basic';
      damage(actor,target,{multiplier:basic?PHU_TRAM.basic:PHU_TRAM.ult*PHU_TRAM.ultShares[index],action:cast.kind,type:'elemental'});
      if(basic&&alive(actor))phuTramPass(actor);
    },
    // Hồng Tuyến: Xuyên Kim Kết Chỉ + Vạn Tuyến Đồng Tâm (số liệu ở HONG_TUYEN phía trên). Test: tests/hong-tuyen.test.mjs.
    hong_tuyen(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:HONG_TUYEN.basic,action:'basic',type:'elemental'});if(alive(target))hongTuyenSew(actor,target);return;}
      // Chốt tổng, mục tiêu chính và số người bị khâu lúc mở tuyệt kỹ, để ba nhịp luôn cộng đúng bằng tổng.
      const k=cast.hongTuyen??={power:soloUltPower(actor,HONG_TUYEN.ultFloor),main:cast.targets[0],rest:cast.targets.length-1};
      const part=!k.rest?1:target.id===k.main?HONG_TUYEN.main:(1-HONG_TUYEN.main)/k.rest;
      damage(actor,target,{multiplier:k.power*part*HONG_TUYEN.ultShares[index],action:'ultimate',type:'elemental',noThread:true});
    },
    // Âm Dương Song Đồng: Thay Phiên Cầm Đèn + Song Đăng Luân Chuyển (số liệu ở SONG_DONG phía trên). Test: tests/song-dong.test.mjs.
    song_dong(actor,target,cast,index){
      const atk=stat(actor,'atk');
      if(cast.kind==='basic'){
        if(target.team===actor.team&&!has(actor,'meHoac')){
          heal(actor,target,atk*SONG_DONG.gold[Math.min(SONG_DONG.gold.length-1,cast.targets.indexOf(target.id))]);return;
        }
        const dealt=damage(actor,target,{multiplier:SONG_DONG.dark*(songDongGold(actor)?1+SONG_DONG.oil:1),action:'basic',type:'elemental'});
        if(dealt>0&&alive(target))buff(actor,target,'burn',0,SONG_DONG.burnTurns,{rawPerTick:Math.round(atk*SONG_DONG.burn),iconId:'burn'});
        return;
      }
      const last=cast.form==='last';
      if(!last&&index===1){if(cast.warmed)return;cast.warmed=true;for(const ally of friends(actor))heal(actor,ally,atk*SONG_DONG.ultHeal);return;}
      damage(actor,target,{multiplier:(last?SONG_DONG.lastUlt:SONG_DONG.ult)[index],action:'ultimate',type:'elemental'});
    },
    // Biến Sắc Quái Khách: Lưỡi Cuốn Đoạt Y + Thiên Sắc Quy Không (số liệu ở BIEN_SAC phía trên). Test: tests/bien-sac.test.mjs.
    bien_sac(actor,target,cast,index){
      if(index===0)remove(actor,s=>s.type==='stealth'&&s.sourceId===actor.id,'revealed');
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:BIEN_SAC.basic[index],action:'basic',type:'physical'});
        if(index<BIEN_SAC.basic.length-1||bienSacSteal(actor,target,1)||!alive(actor))return;
        const mem=actor.splus.memory;
        if(mem.hideRound!=null&&round-mem.hideRound<BIEN_SAC.hideEvery)return;
        if(buff(actor,actor,'stealth',0,BIEN_SAC.hideTurns,{iconId:'stealth'}))mem.hideRound=round;
        return;
      }
      if(cast.bienSacPower==null)cast.bienSacPower=soloUltPower(actor,BIEN_SAC.ultFloor);
      damage(actor,target,{multiplier:cast.bienSacPower*BIEN_SAC.ultShares[index]/100,action:'ultimate',type:'physical'});
      if(index===BIEN_SAC.ultShares.length-2)bienSacSteal(actor,target);
    },
    // Ông Địa: Quạt Mo Phát Lộc + Mưa Lộc Đầu Xuân (số liệu ở ONG_DIA phía trên). Test: tests/ong-dia.test.mjs.
    ong_dia(actor,target,cast,index){
      const atk=stat(actor,'atk');
      if(cast.kind==='basic'){
        // Bị [Mê Hoặc] thì ông quạt nhầm người bên cạnh, bao lộc còn nguyên.
        if(has(actor,'meHoac')||target.team!==actor.team){damage(actor,target,{multiplier:1,action:'basic',type:'elemental'});return;}
        const bag=cast.ongDia||(cast.ongDia=ongDiaBag(actor)),B=ONG_DIA.bags[bag];
        emit(bag,actor,target);heal(actor,target,atk*B.heal);if(B.rage)energy(actor,target,B.rage,'loc');
        if(target.id===cast.targets[cast.targets.length-1]){actor.splus.memory.ongDia.shift();ongDiaShow(actor);}
        return;
      }
      if(index===0){heal(actor,target,atk*ONG_DIA.ult);return;}
      if(cast.ongDia)return;cast.ongDia=true;const low=weakest(friends(actor).filter(alive))[0];
      if(low){emit('locCuoi',actor,low);heal(actor,low,atk*ONG_DIA.last);}
    },
    // Bù Nhìn: Vung Sào Đuổi Quạ + Đồng Không Một Bóng (số liệu ở BU_NHIN phía trên). Test: tests/bu-nhin.test.mjs.
    bu_nhin(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:BU_NHIN.basic,action:'basic',type:'physical'});if(alive(target)&&alive(actor))buff(actor,target,'attackDown',BU_NHIN.weak,BU_NHIN.weakTurns,{polarity:'debuff'});return;}
      damage(actor,target,{multiplier:BU_NHIN.ultPower*BU_NHIN.ultShares[index],action:'ultimate',type:'elemental'});
      if(!alive(actor))return;
      if(index===BU_NHIN.slam&&alive(target))buff(actor,target,'taunted',0,BU_NHIN.taunt,{polarity:'debuff'});
      if(index===BU_NHIN.ultShares.length-1&&!cast.buNhin){cast.buNhin=true;for(const ally of friends(actor).filter(u=>u!==actor&&alive(u)))if(buff(actor,ally,'hinhRom',0,BU_NHIN.straw,{iconId:'hinhRom'}))emit('hinhRom',actor,ally);}
    },
    // Diêm Nương: Hất Cào Muối + Nắng Rút Biển Cạn (số liệu ở DIEM_NUONG phía trên). Test: tests/diem-nuong.test.mjs.
    diem_nuong(actor,target,cast,index){
      const salt=diemNuongSalt(actor,target);
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:DIEM_NUONG.basic*salt,action:'basic',type:'physical'});if(!alive(target))return;
        for(const s of statuses(target))if(s.polarity==='debuff'&&!s.zone&&DIEM_NUONG_KEEPS.has(s.type))for(let i=0;i<DIEM_NUONG.extend;i++)extendStatus(target,s);
        return;
      }
      damage(actor,target,{multiplier:DIEM_NUONG.ultPower*DIEM_NUONG.ultShares[index]*salt,action:'ultimate',type:'elemental'});
    },
    // Quy Giáp: Mai Xoay + Hồ Gươm Dậy Sóng (số liệu ở QUY_GIAP phía trên). Test: tests/quy-giap.test.mjs.
    quy_giap(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:QUY_GIAP.basic,action:'basic',type:'physical'});if(alive(target)&&alive(actor))buff(actor,target,'speedDown',QUY_GIAP.slow,QUY_GIAP.slowTurns,{polarity:'debuff'});return;}
      damage(actor,target,{multiplier:QUY_GIAP.ultPower*QUY_GIAP.ultShares[index],action:'ultimate',type:'elemental'});
      if(index<QUY_GIAP.ultShares.length-1||!alive(actor))return;
      if(alive(target))buff(actor,target,'taunted',0,QUY_GIAP.taunt,{polarity:'debuff'});
      if(!cast.quyGiap){cast.quyGiap=true;if(passive(actor))for(const ally of friends(actor).filter(u=>u!==actor&&alive(u)))if(buff(actor,ally,'maiChe',QUY_GIAP.share,QUY_GIAP.shareTurns,{iconId:'maiChe'}))emit('maiChe',actor,ally);}
    },
    // Lão Cừ: Búa Chào Khách + Vạn Búa Tôi Thép (số liệu ở LAO_CU phía trên). Test: tests/lao-cu.test.mjs.
    lao_cu(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:LAO_CU.basic,action:'basic',type:'physical'});if(alive(target)&&alive(actor))buff(actor,target,'taunted',0,LAO_CU.taunt,{polarity:'debuff'});return;}
      damage(actor,target,{multiplier:LAO_CU.ultPower*LAO_CU.ultShares[index],action:'ultimate',type:'elemental'});
      if(index<LAO_CU.ultShares.length-1||!alive(actor))return;
      if(alive(target))buff(actor,target,'taunted',0,LAO_CU.taunt,{polarity:'debuff'});
      if(!cast.laoCu){cast.laoCu=true;if(passive(actor))laoCuTemper(actor,LAO_CU.steelMax);}
    },
    // Táo Quân: Bút Than Gạch Sổ + Dâng Sớ Chầu Trời (số liệu ở TAO_QUAN phía trên). Test: tests/tao-quan.test.mjs.
    tao_quan(actor,target,cast,index){
      if(cast.kind==='basic'){damage(actor,target,{multiplier:TAO_QUAN.basic*(1+TAO_QUAN.sinPower*taoQuanSin(actor,target)),action:'basic',type:'elemental'});return;}
      if(!cast.taoQuan){   // chốt sổ khi nhịp đầu chạm: phần của từng kẻ theo số tội, cộng lại đúng bằng số địch
        const L=cast.targets.map(unit).filter(alive),sum=L.reduce((v,t)=>v+taoQuanSin(actor,t)+1,0);
        cast.taoQuan=Object.fromEntries(L.map(t=>[t.id,(taoQuanSin(actor,t)+1)*L.length/sum]));
      }
      const last=1-TAO_QUAN.evenShares.reduce((v,x)=>v+x,0),share=index<TAO_QUAN.evenShares.length?TAO_QUAN.evenShares[index]:last*n(cast.taoQuan[target.id]??1);
      damage(actor,target,{multiplier:TAO_QUAN.ultPower*share,action:'ultimate',type:'elemental'});
      if(index>=TAO_QUAN.evenShares.length&&actor.splus.memory.taoQuan)delete actor.splus.memory.taoQuan[target.id];
    },
    // Phù Đổng: Roi Quật Ngang + Nhổ Tre Đánh Giặc (số liệu ở PHU_DONG phía trên). Test: tests/phu-dong.test.mjs.
    phu_dong(actor,target,cast,index){
      if(cast.kind!=='basic'){damage(actor,target,{multiplier:PHU_DONG.ultPower*PHU_DONG.ultShares[index],action:'ultimate',type:'physical'});return;}
      // đủ bậc: cú quật đi tiếp, trúng cả kẻ đứng cùng hàng ngang với mục tiêu
      const row=phuDongSteps(actor)<PHU_DONG.steps?[]:foes(actor).filter(t=>t!==target&&t.slot%3===target.slot%3).sort(bySlot);
      damage(actor,target,{multiplier:PHU_DONG.basic,action:'basic',type:'physical'});
      for(const other of row){if(!alive(actor))return;if(!alive(other))continue;emit('roiQuet',actor,other);damage(actor,other,{multiplier:PHU_DONG.basic,action:'basic',type:'physical'});}
    },
    // Hậu Thổ Địa Mẫu (scaffold): default rule 90% / 200% elemental damage split over the hits.
    // Write this hero's special mechanics HERE and extend tests/hau-tho-dia-mau.test.mjs.
    hau_tho_dia_mau(actor,target,cast,index){
      const power=cast.kind==='basic'?0.9:1; // tank ultimate deals half (22/12/2026)
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Hoả Tinh Lân (scaffold): default rule 115% / 215% elemental damage split over the hits.
    // Owner 2026-12-01: basic = 6 punches (atk.mp4 f37/48/60/63/67/76), ultimate = 2 impacts on EVERY enemy
    // (ultimate.mp4 f103 slam, f111 eruption); total 115% / 215% unchanged, split evenly per hit.
    hoa_tinh_lan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.15:2.15;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Khiết Đan: basic 110% pierces the whole horizontal row (authoredTargets returns the lane, area:true resolves
    // every foe in it), ultimate 200% hits every enemy. Damage total unchanged: 110% per foe struck by the slash.
    // Owner 18/12/2026 ("Khiết Đan sao băng còn rơi thì còn nảy damage"): the 200% ulti lands in 6 hits spread over
    // the comet rain (hero.json hits), each power/cast.hits, so the total stays 200%; statuses and energy on the last.
    khiet_dan(actor,target,cast,index){
      const power=cast.kind==='basic'?1.1:2;
      damage(actor,target,{multiplier:power/cast.hits,action:cast.kind,type:'elemental'});
    },
    // Thổ A (2026-11-30 owner spec): đánh thường = ba mũi trường thương ném liên tiếp, mỗi mũi
    // gây sát thương chuẩn (bỏ qua giáp) bằng 2,5% máu tối đa mục tiêu, tổng 7,5% (cân bằng 22/12/2026, trước là 4%).
    // Tuyệt kỹ (owner 15/12/2026, "dùng chiêu đánh thường ATK để làm thành ulti ... ném nhiều người nhiều lượt"):
    // năm mũi lao vào TOÀN BỘ địch theo bốn đợt (hit 0 = đợt 1, hit 1-2 = mũi thẳng + bóng lao đợt 2, hit 3 = mưa lao,
    // hit 4 = ngọn thương khổng lồ), sát thương chuẩn 1,5/0,9/0,9/1,5/2,4% máu tối đa mục tiêu = 7,2%.
    // Khiên 5% máu tối đa Thổ A, 2 lượt, cho 3 đồng minh hàng trước, dựng một lần ở mũi lao đầu tiên chạm địch.
    tho_a(actor,target,cast,index){
      if(cast.kind==='basic'){
        damage(actor,target,{raw:target.maxHp*0.025,type:'true',action:'basic',forceHit:true});
        return;
      }
      if(!alive(target))return;
      const share=0.05;
      if(!cast.thoShieldDone){cast.thoShieldDone=true;for(const u of front(friends(actor)).slice(0,3))if(alive(u))shield(actor,u,actor.maxHp*share,{turns:2});}
      const pct=[0.015,0.009,0.009,0.015,0.024][index]||0;
      if(pct>0)damage(actor,target,{raw:target.maxHp*pct,type:'true',action:'ultimate',forceHit:true});
    },
    // Da Diep (Luoi Hai Ma Nhan): Diep Nhan Tram Hon (basic) / Van Nhan Huyet Diep (ulti). Ma Nhan 3 tang,
    // -3% Cong/-3% Thu per tang, basic heals 25% of damage on a marked target, ulti detonates 3-tang targets,
    // kill of a marked target grants 12% max HP shield + 6% Cong (stack 5).
    da_diep(actor,target,cast,index){
      const isBasic=cast.kind==='basic';
      const MAX=3;
      const mem=actor.splus.memory;
      // Snapshot the target's mark once per cast, before hit 0 seeds it (basic heal rule is per cast).
      if(index===0)mem.daDiepHad=n(status(target,'maNhan')?.stacks)>0;
      const hadMark=Boolean(mem.daDiepHad);
      const wasAlive=alive(target);
      // Owner 15/12/2026 "vòng xoay ulti đang chỉ gây damage lẻ ... nảy damage đúng chất lượng": the ultimate lands one
      // hit per lap of the blade vortex, each heavier than the last, and the burst takes the biggest share. Same 165%
      // total (the weights sum to 1); Ma Nhan is seeded, and a 3-stack target detonates, on the final burst.
      const ultLap=[0.10,0.12,0.14,0.16,0.18,0.30];
      // Owner 21/12/2026: Dạ Diệp is the Mộc SSR tank, the ultimate deals half (82.5%) of the old 165%.
      const share=isBasic?0.8/cast.hits:0.825*(cast.hits===ultLap.length?ultLap[index]:1/cast.hits);
      const dealt=damage(actor,target,{multiplier:share,action:cast.kind,type:'elemental'});
      if(isBasic&&hadMark&&dealt>0&&alive(actor))heal(actor,actor,Math.round(dealt*0.25));
      if(index===(isBasic?0:cast.hits-1)&&alive(target)){
        buff(actor,target,'maNhan',0,null,{stack:true,maxStacks:MAX,polarity:'debuff',iconId:'maNhan'});
        buff(actor,target,'attackDown',0.03,null,{stack:true,maxStacks:MAX,daDiep:true,polarity:'debuff'});
        buff(actor,target,'armorDown',0.03,null,{stack:true,maxStacks:MAX,daDiep:true,polarity:'debuff'});
        if(!isBasic&&n(status(target,'maNhan')?.stacks)>=MAX)daDiepDetonate(actor,target);
        if(!isBasic&&alive(target)&&alive(actor))buff(actor,target,'taunted',0,1,{polarity:'debuff'});
      }
      if(!isBasic&&!cast.daDiepGuard&&alive(actor)){cast.daDiepGuard=true;shield(actor,actor,Math.round(actor.maxHp*0.06),{turns:2});}
      if(wasAlive&&!alive(target)&&hadMark&&alive(actor)){
        shield(actor,actor,Math.round(actor.maxHp*0.12),{turns:2});
        buff(actor,actor,'attackUp',0.06,null,{stack:true,maxStacks:5,iconId:'daDiep'});
      }
    },
    // NYX (scaffold) -> owner 19/12/2026 "NYX là tướng đánh đơn 100% atk chí mạng, hạ gục tướng đầu tiên sẽ liên kích
    // tướng tiếp theo bằng 200% chí mạng", "giữ 3 nhát chém đó", "có 50% xác xuất đánh thêm lần nữa" -> "Đánh thường",
    // "atk hay ulti kết liễu địch sẽ liên kích sang tướng khác"): every Nyx strike is a guaranteed crit.
    // Basic: 100% ATK, then 50% to strike the same foe again (100%). Ultimate: the three painted slashes (X, slash,
    // thrust-burst) share the single-target ultimate power 25/30/45. Any strike that kills queues a 200% ATK crit
    // chain on her next target (her own targeting rule), and a chain that kills chains again (NYX_FOLLOW_UP below).
    nyx(actor,target,cast,index){
      const share=cast.kind==='basic'?1:soloUltPower(actor,3.1)*([.25,.30,.45][index]??1/cast.hits)/Math.max(1,n(actor.critDamage,1.5));
      damage(actor,target,{multiplier:cast.kind==='basic'?share*NYX_BASIC_POWER:share,action:cast.kind,type:'elemental',forceCrit:true});
      nyxAfterStrike(actor,target,cast,cast.kind==='basic');
    },
    // Long Kỳ Lệnh Chủ — 14 giáo cờ. Basic 100% ATK + [Tiêu Điểm] (armorDown 12%, 2 lượt; từ brief effects).
    // Ulti: tổng 200% ATK × số địch còn sống lúc ra đòn (bằng ulti toàn đội), chia đều 14 cây. Kế hoạch phân giáo lập lúc mở ulti (cast.longKyPlan):
    // địch có [Tiêu Điểm] nhận trước, sau đó chia vòng đều cho địch còn sống. Địch chết giữa chừng: các cây chưa
    // bắn chuyển sang địch còn sống máu thấp nhất. Cây cuối (index 13) nếu mục tiêu còn [Tiêu Điểm] → Phá Giáp
    // (armorDown 25%, 2 lượt).
    long_ky_lenh_chu(actor,target,cast,index){
      if(cast.kind==='basic'){
        damage(actor,target,{multiplier:1,action:'basic',type:'elemental'});
        return;
      }
      const living=()=>foes(actor).filter(alive);
      const lowest=()=>{const list=living();return list.length?list.reduce((a,b)=>ratio(b)<ratio(a)?b:a):null;};
      if(!cast.longKyPlan){
        const list=living(),marked=list.filter(t=>has(t,'armorDown')),rest=list.filter(t=>!has(t,'armorDown'));
        const order=[...marked,...rest];
        // Owner 20/12/2026: tổng ulti chia giáo phải bằng ulti toàn đội = 200% Công × số địch còn sống lúc ra đòn.
        cast.longKyPower=soloUltPower(actor,2);
        cast.longKyPlan=Array.from({length:cast.hits},(_,i)=>order.length?order[i%order.length].id:null);cast.targetPlan=cast.longKyPlan;
        // Cây cuối phải rơi vào mục tiêu [Tiêu Điểm]: đổi chỗ với cây gần nhất đang nhắm mục tiêu đó (giữ đều số giáo).
        const lastIdx=cast.hits-1,markedIds=new Set(marked.map(t=>t.id));
        if(order.length&&!markedIds.has(cast.longKyPlan[lastIdx])){for(let j=lastIdx-1;j>=0;j--)if(markedIds.has(cast.longKyPlan[j])){const tmp=cast.longKyPlan[j];cast.longKyPlan[j]=cast.longKyPlan[lastIdx];cast.longKyPlan[lastIdx]=tmp;break;}}
      }
      const plan=cast.longKyPlan;
      for(let j=index;j<cast.hits;j++){
        const u=plan[j]&&unit(plan[j]);
        if(!u||!alive(u)){const w=lowest();plan[j]=w?w.id:null;}
      }
      if(plan[index]!==target.id)return;
      const dealt=damage(actor,target,{multiplier:(cast.longKyPower||2)/cast.hits,action:'ultimate',type:'elemental'});
      if(index===cast.hits-1&&dealt>=0&&alive(target)&&has(target,'armorDown'))buff(actor,target,'armorDown',.25,2);
    },
    tinh_mac(actor,target,cast,index){
      if(cast.kind==='basic'){
        const dealt=damage(actor,target,{multiplier:[.4,.35,.35][index]??.35,action:'basic',type:'elemental'});
        if(index===cast.hits-1&&dealt>0&&alive(target)){buff(actor,target,'healDown',.2,2);buff(actor,target,'soulRend',.15,2,{polarity:'debuff',iconId:'soulRend'});}
        return;
      }
      if(cast.tinhMacStacks==null){
        cast.tinhMacStacks=Math.min(5,n(actor.splus.memory.uHon));actor.splus.memory.uHon=0;
        if(cast.tinhMacStacks>0)emit('uHonConsume',actor,actor,{stacks:cast.tinhMacStacks});
      }
      const stacks=cast.tinhMacStacks;
      damage(actor,target,{multiplier:2,action:'ultimate',type:'elemental',armorPierce:stacks*.08});
      if(stacks>0&&alive(target))damage(actor,target,{multiplier:.15*stacks,action:'ultimate',type:'true',bypassShield:true,forceHit:true,secondary:true,noTriggers:true});
      if(alive(target)&&target.hp/target.maxHp<(stacks>=5?.3:.2)){
        emit('tramQuyet',actor,target,{stacks});
        damage(actor,target,{raw:target.maxHp*10,action:'ultimate',type:'true',bypassShield:true,bypassGuard:true,forceHit:true,secondary:true,noTriggers:true});
        if(!alive(target)&&!cast.tinhMacRage){cast.tinhMacRage=true;energy(actor,actor,50,'tramQuyet');}
      }
    },
    nguyet_diep(actor,target,cast,index){
      if(cast.kind==='basic'){
        const dealt=damage(actor,target,{multiplier:1,action:'basic',type:'elemental'});
        if(dealt>0&&alive(target)){buff(actor,target,'speedDown',.15,2);buff(actor,target,'armorDown',.10,2);}
        return;
      }
      const broken=statuses(target).some(s=>s.type==='armorDown');
      // Three sword waves per row, each half the previous; the three add up to 92.5% (owner 21/12/2026: Nguyệt Diệp is
      // the Thủy SSR support, so her ultimate deals half of the old 185% and heals the whole team instead).
      const dealt=damage(actor,target,{multiplier:[.5286,.2643,.1321][index]??.1321,action:'ultimate',type:'elemental',armorPierce:broken?.3:0});
      if(index===0&&dealt>0&&alive(target)&&rng('splus.nguyet-diep-seal')<.4)buff(actor,target,'silence',0,1);
      if(!cast.nguyetDiepRage){
        cast.nguyetDiepRage=true;
        for(const t of friends(actor))heal(actor,t,stat(actor,'atk')*.4);
        // near-equal damage (within 1%, e.g. only rounding apart) counts as a tie, so the stronger ally gets the rage at any stat scale
        const dealtBy=new Map(friends(actor).map(t=>[t,damageDealtBy(t)])),close=(a,b)=>Math.abs(a-b)<=Math.max(a,b)*.01;
        const ally=friends(actor).filter(t=>t!==actor).sort((a,b)=>(close(dealtBy.get(a),dealtBy.get(b))?0:dealtBy.get(b)-dealtBy.get(a))||stat(b,'atk')-stat(a,'atk'))[0];
        if(ally){energy(actor,ally,15,'nguyetDiepMirror');emit('linhKinhRage',actor,ally,{amount:15});}
      }
    },
    van_phong(actor,target,cast,index){
      if(cast.kind==='basic'){
        const dealt=damage(actor,target,{multiplier:1,action:'basic',type:'elemental'});
        if(dealt>0&&alive(target)&&rng('splus.van-phong-seal')<.3)vanPhongSeal(actor,target);
        return;
      }
      const sealed=statuses(target).some(s=>s.type==='windSeal'&&s.sourceId===actor.id);
      if(!cast.vanPhongDomain){
        cast.vanPhongDomain=true;
        for(const ally of friends(actor)){buff(actor,ally,'speedUp',.2,2);buff(actor,ally,'evasionUp',.08,2,{iconId:'vanPhongDomain'});}
        emit('vanPhongDomain',actor,actor,{turns:2});
      }
      const dealt=damage(actor,target,{multiplier:1.85,action:'ultimate',type:'elemental'});
      if(!(dealt>0)||!alive(target))return;
      if(rng('splus.van-phong-blind')<.5)buff(actor,target,'blind',.35,2);
      if(sealed)buff(actor,target,'silence',0,1);
    },
    khaos(actor,target,cast,index){
      // Owner 18/12/2026 ("thêm chữ gì đó to to xong rơi liên tục vài lần xuống team địch", "nhớ là damage nảy tương
      // ứng", later "vết mực ... vẩy lên đội hình địch"): four ink volleys (hero.json hits), the old two beats split. Hits
      // [0,half) share the opening 150%, hits [half,n) share the closing 150% + 25% per ink stack; ink once at the end
      // of the opening beat, detonation and armour break once on the last hit. Total per foe unchanged.
      const ult=cast.kind==='ultimate',count=ult?Math.max(1,cast.hits):1,half=Math.max(1,Math.floor(count/2));
      const closing=ult&&index>=half,final=ult&&index===count-1;
      const stacks=closing?n(statuses(target).find(s=>s.type==='inkMark'&&s.sourceId===actor.id)?.stacks):0;
      const share=ult?(closing?count-half:half):1;
      const dealt=damage(actor,target,{multiplier:(cast.kind==='basic'?1.4:1.5+stacks*.25)/share,action:cast.kind,type:'elemental'});
      if(!(dealt>0)||!alive(target))return;
      if(final){
        if(stacks>0){remove(target,s=>INK_SET.has(s.type)&&s.sourceId===actor.id&&(s.type==='inkMark'||s.inkBound),'detonate');emit('inkDetonate',actor,target,{stacks});}
        buff(actor,target,'magicArmorDown',.3,2);return;
      }
      if(closing||(ult&&index!==half-1))return;
      if(passive(actor))khaosInk(actor,target);
    }
  };
  function modifiers(targetId) {
    const u=unit(targetId);const m={attack:0,defense:0,magicDefense:0,speed:0,crit:0,critDamage:0,resist:0,lifesteal:0,mitigation:0};
    if(!u)return m;
    m.attack=power(u,'attackUp')+power(u,'nuocThep')+power(u,'duoc')-power(u,'attackDown')+(songDongLast(u)?SONG_DONG.last.atk:0);m.defense=power(u,'armorUp')-power(u,'armorDown');
    // Legacy effects keep their actor-turn lifetime but share stat semantics.
    const legacy=(u.statuses||[]).filter(s=>!s.splus);
    const legacyPower=type=>legacy.filter(s=>s.type===type).reduce((sum,s)=>sum+n(s.power),0);
    m.attack+=legacyPower('atkUp')-legacyPower('atkDown');
    const legacyArmor=legacyPower('defUp')-legacyPower('defDown')-(legacy.some(s=>s.type==='armorBreak') ? 0.32 : 0);
    m.defense+=legacyArmor;

    m.speed=power(u,'speedUp')-power(u,'dinhDat')-power(u,'sutHo')-power(u,'speedDown')-power(u,'actionSlow');m.crit=power(u,'critUp')-power(u,'critDown');m.resist=power(u,'resistUp')-power(u,'resistDown');
    m.lifesteal=power(u,'lifesteal');m.mitigation=power(u,'mitigation');
    m.speed+=legacyPower('speedUp')-legacyPower('speedDown');
    m.magicDefense=power(u,'magicArmorUp')-power(u,'magicArmorDown');m.magicDefense+=legacyArmor;m.speed-=power(u,'coldSteel');m.crit-=statuses(u).filter(s=>s.type==='coldSteel').reduce((v,s)=>v+s.stacks*.04,0);
    m.critDamage+=power(u,'critDamage');
    if(has(u,'joyMask'))m.crit+=n(status(u,'joyMask').power,.25);
    if(has(u,'rageMask')){const rage=status(u,'rageMask');m.critDamage+=n(rage.power,.3);m.lifesteal+=n(rage.lifesteal,.15);}
    if(has(u,'resinPoison'))m.defense-=0.3;
    if(has(u,'ink'))m.resist-=0.2;
    if(passive(u)){
      if(key(u)==='van_phong')m.resist+=0.15;
      if(key(u)==='nguyet_diep')m.resist+=0.3;
      if(key(u)==='cu_luc')m.resist+=CU_LUC.resist;
      fx.modifiers(u,m);
      if(key(u)==='hoa_co')m.attack+=hoaCoHeat(u)*HOA_CO.heatAtk;
      if(key(u)==='de_vuong')m.attack+=power(u,'gayThang');
      if(key(u)==='phu_dong'){m.attack+=phuDongSteps(u)*PHU_DONG.step;m.defense+=phuDongSteps(u)*PHU_DONG.step;}
      if(key(u)==='lao_cu')m.mitigation+=LAO_CU.guard;
      if(key(u)==='dong_co')m.mitigation+=DONG_CO.guard;
      if(key(u)==='bach_tu')m.attack+=bachTuSeams(u)*BACH_TU.seam;
      if(key(u)==='bien_sac')m.attack+=bienSacWear(u)*BIEN_SAC.wear;
      if(key(u)==='tinh_mac')m.lifesteal+=Math.min(5,n(u.splus.memory.uHon))*.05;
    }
    return m;
  }
  function stat(targetId,name) {const u=unit(targetId),m=modifiers(u);if(name==='accuracy')return Math.max(0,legacyStat(u,name,n(u?.accuracy,100))-power(u,'blind')*100);if(name==='evasion')return Math.max(0,legacyStat(u,name,n(u?.evasion))+power(u,'evasionUp')*100+(key(u)==='van_phong'&&passive(u)?20:0)+(key(u)==='tan_nguyet'&&passive(u)&&moonPhase()===0?TAN_NGUYET.dodge*100:0)); return Math.max(0,n(u?.[name])*(1+(name==='atk'?m.attack:name==='def'?m.defense:name==='speed'?m.speed:0)));}
  function energy(sourceId,targetId,amount,reason='gain') {
    const source=unit(sourceId),target=unit(targetId);if(!alive(target))return 0;
    if(amount>0&&(has(target,'rageBan')||has(target,'timeFreeze'))){emit('energyBlocked',source,target,{reason});return 0;}
    const before=target.energy,delta=amount>0?amount*Math.max(0,1-power(target,'rageSlow')+power(target,'rageRate')):amount;
    target.energy=clamp(before+delta,0,100);emit('energy',source,target,{amount:target.energy-before,reason});return target.energy-before;
  }
  function siphon(source,target,amount) {const removed=-energy(source,target,-Math.min(target?.energy||0,amount),'siphon');energy(source,source,removed,'siphon');return removed;}
  function shield(sourceId,targetId,amount,extra={}) {
    const source=unit(sourceId),target=unit(targetId);if(!alive(target))return 0;
    if(has(target,'shieldBan')){emit('shieldBlocked',source,target);return 0;}
    const value=Math.max(0,Math.round(amount));
    // Reserve protection raises the unlayered shield floor, retaining its
    // original non-stacking, non-expiring semantics under engine bans.
    if(extra.floor){
      if(has(target,'buffBan')){emit('buffBlocked',source,target,{effect:'shieldLayer'});return 0;}
      const added=Math.max(0,value-target.shield);target.shield+=added;
      if(added>0)emit('shield',source,target,{amount:added,iconId:def(source)?.iconId||null});
      return added;
    }
    const type=extra.explodes?'waterShield':extra.bubble?'bubble':'shieldLayer';
    const previous=statuses(target).find(s=>s.type===type&&s.sourceId===source?.id);
    const layer=buff(source,target,type,extra.explosionPower||0.5,extra.turns??defaults.duration,{shieldRemaining:value+n(previous?.shieldRemaining)});
    if(!layer)return 0;target.shield+=value;
    emit('shield',source,target,{amount:value,iconId:def(source)?.iconId||null});return value;
  }
  function waterExplosion(layer,attacker,target){const caster=unit(layer.sourceId)||target;const list=alive(attacker)?[attacker,...adjacent(attacker,foes(caster))]:foes(caster);for(const t of list.slice(0,2))damage(caster,t,{multiplier:layer.power,secondary:true,noTriggers:true});}
  function absorbShield(source,target,amount){const value=Math.min(target.shield,amount),layers=statuses(target).filter(s=>s.shieldRemaining!=null);let left=Math.max(0,value-Math.max(0,target.shield-layers.reduce((v,s)=>v+s.shieldRemaining,0)));target.shield-=value;
    for(const layer of layers){const used=Math.min(left,layer.shieldRemaining);layer.shieldRemaining-=used;left-=used;if(layer.shieldRemaining<=0){remove(target,s=>s===layer,'shield-broken');if(layer.type==='waterShield')waterExplosion(layer,source,target);}}
    emit('shieldAbsorb',source,target,{amount:value});return value;
  }
  function heal(sourceId,targetId,amount,extra={}) {
    const source=unit(sourceId),target=unit(targetId);if(!alive(target)||!(amount>0))return 0;
    if(guOn(target))return guBite(target,amount);
    const anti=Math.max(power(target,'antiHeal'),power(target,'healDown'),has(target,'wound')?0.8:0,zones.some(z=>z.team===target.team&&z.slot===target.slot&&z.expiresRound>round)?0.25:0);
    const permitted=Math.max(0,Math.round(amount*(1-clamp(anti))));
    const converted=source!==target&&has(target,'wound')?Math.round(permitted*0.5):0;
    const useful=quyGiapWipe(target,permitted-converted);
    let actual=Math.min(target.maxHp-target.hp,useful);target.hp+=actual;
    if(source&&key(source)==='tu_diep_tien'&&passive(source)&&useful>actual)actual+=tuDiepOverheal(source,target,useful-actual);
    emit('heal',source,target,{amount:actual,requested:amount,blocked:Math.round(amount-permitted),iconId:def(source)?.iconId||null,...(extra.legacyImpact?{legacyImpact:true}:{})});
    phuDongFed(source,target,actual);
    if(converted>0)damage(unit(status(target,'wound')?.sourceId)||source,target,{raw:converted,type:'true',secondary:true,noTriggers:true,bypassShield:true});
    return actual;
  }
  function preventDeath(target,source) {
    if(key(target)==='be_an'&&!target.splus.memory.sealRescueUsed){
      target.splus.memory.sealRescueUsed=true;target.hp=1;
      cleanse(target);target.statuses=target.statuses.filter(s=>s.splus||!(harmful.has(s.type)||['freeze','fear','atkDown','defDown'].includes(s.type)));
      heal(target,target,Math.max(0,Math.round(target.maxHp*.2)-1));
      buff(target,target,'controlImmune',0,null);target.splus.memory.sealImmunity=true;target.splus.memory.sealRescueAction=currentAction?.id||null;
      emit('sealRescue',target,target);return true;
    }
    // Âm Dương Song Đồng: đèn vàng đỡ thay một lần rồi tắt hẳn.
    if(key(target)==='song_dong'&&!has(target,'timeFreeze')&&!songDongLast(target)){
      target.splus.memory.songDongLast=true;
      target.hp=Math.max(1,Math.round(target.maxHp*SONG_DONG.last.hp));
      emit('denTat',target,target,{amount:target.hp});return true;
    }
    if(has(target,'immortal')){target.hp=1;emit('deathPrevented',unit(status(target,'immortal').sourceId),target);return true;}
    const silver=status(target,'deathWard');
    if(silver){silver.charges=0;target.hp=1;heal(unit(silver.sourceId),target,target.maxHp*0.2);emit('deathPrevented',unit(silver.sourceId),target,{iconId:silver.iconId});return true;}
    return tuDiepRevive(target);
  }
  function consumeHitAttempt(sourceId) {
    const blind=status(unit(sourceId),'blind');
    if(blind?.charges!=null)blind.charges=Math.max(0,blind.charges-1);
  }
  function damage(sourceId,targetId,options={}) {
    const source=unit(sourceId),target=unit(targetId);if(!source||!alive(target)||eventDepth>20)return 0;
    // [Thách Đấu]: a locked foe's own blows land on the challenger alone (the four legacy heroes strike a whole team without asking targets()).
    if(source.team!==target.team&&!options.dot&&!options.secondary&&!options.reflection&&!has(source,'meHoac')){const h=duelHero(source);if(h&&h!==target){emit('immune',source,target,{effect:'damage'});return 0;}}
    if(has(target,'damageImmune')){emit('immune',source,target,{effect:'damage'});return 0;}
    if(target.splus.memory.kenAction&&target.splus.memory.kenAction===currentAction?.id){emit('immune',source,target,{effect:'damage'});return 0;}
    const previousAction=currentAction;eventDepth++;
    try {
      const action=options.action||currentAction?.action||'basic',sm=modifiers(source),tm=modifiers(target);
      const targetRatio=ratio(target);const specifiedRaw=options.raw!=null;let critical=Boolean(options.critical||options.forceCrit);
      let type=options.type||(['ranger','marksman','striker','duelist','guardian'].includes(def(source)?.role)?'physical':'elemental');
      let amount=Math.max(0,n(options.raw));
      if(!specifiedRaw){
        const accuracy=clamp(stat(source,'accuracy')/100-stat(target,'evasion')/100*(key(source)==='tinh_mac'&&passive(source)?.5:1),0,1);
        consumeHitAttempt(source);
        if(!options.forceHit&&!(key(source)==='huyen_cam'&&passive(source))&&rng('splus.hit')>=accuracy){emit('miss',source,target,{action});if(key(target)==='bach_dien')swapBachDienMask(target);if(key(target)==='van_phong'&&passive(target)&&!options.secondary&&!options.reflection)vanPhongCounter(target,source);return 0;}
        let critChance=legacyStat(source,'crit',n(source.crit))/100+sm.crit-legacyStat(target,'critRes',n(target.critRes))/100;
        let critBonus=sm.critDamage+power(target,'bloodDebt');
        critChance+=n(options.critBonus)+(has(target,'resinPoison')?0.2:0);
        critical=critical||rng('splus.crit')<clamp(options.critChanceOverride??critChance);
        if(has(target,'bubble'))critical=false;
        const armor=type==='true'?0:Math.max(0,n(target.def)*(1+(type==='elemental'?tm.magicDefense:tm.defense)))*(1-clamp(Math.max(n(options.armorPierce)+(key(source)==='tinh_mac'&&passive(source)?Math.min(5,n(source.splus.memory.uHon))*.08:0),0)));
        amount=Math.max(12*scaleOf(source),stat(source,'atk')*n(options.multiplier,1)*(100/(100+armor*0.82/scaleOf(target)))*(0.94+clamp(rng('splus.variance'))*0.12)*1.22);
        if(critical)amount*=Math.max(1,options.critMultiplierOverride??(n(source.critDamage,1.5)+critBonus));
      }
      if(options.contactFraction!=null)amount*=clamp(options.contactFraction);
      if(has(target,'bubble'))critical=false;
      if(critical&&!options.dot&&!options.secondary&&!options.reflection&&tryWorldSubstitute(target,source))return 0;
      // A successful mirror proc replaces the incoming hit entirely. Reflections
      // carry provenance and never re-enter on-hit/reflect dispatch.
      const incomingMelee=options.melee??melee(source);
      // Fixed HP-loss requests still use shields and the normal hit pipeline, but
      // must not be scaled by attacker/defender damage modifiers.
      if(!options.fixedDamage){
      amount*=1-clamp(power(source,'damageDown'));
      if(!options.dot&&!options.secondary&&!options.reflection&&source.team!==target.team&&has(source,'meHoac'))amount*=MI_MA.lonely;
      // Hồn Xiêu Phách Lạc: the rent soul takes +15% from the applier's side.
      amount*=1+statuses(target).filter(s=>s.type==='soulRend'&&unit(s.sourceId)?.team===source.team).reduce((v,s)=>v+n(s.power),0);
      // Kỳ Nương: standing on a [Quân Cờ] square +10%, thrown off balance by the swap +15%.
      if(source.team!==target.team)amount*=1+power(target,'quanCo')+power(target,'lechThe');
      // Dế Vương: whoever is outside the ring hurts him less while he duels.
      if(source.team!==target.team){const foe=duelFoe(target);if(foe&&foe!==source)amount*=1-DE_VUONG.guard;}
      amount*=1-clamp(tm.mitigation);
      if(currentAction?.buNhinKeeper===target.id&&!options.dot&&!options.secondary&&!options.reflection)amount*=BU_NHIN.take; // Bù Nhìn: đứng thay đồng đội
      if(currentAction?.limKeeper===target.id&&!options.dot&&!options.secondary&&!options.reflection)amount*=1-LIM_NUONG.guard; // Lim Nương: the shut gate takes a blow meant for the back row
      if(type==='elemental')amount*=1-clamp(power(target,'magicResist'));
      if(critical){
        const windGuard=!options.dot&&holders(target,'van_phong').find(h=>h!==target&&Math.floor(h.slot/3)===Math.floor(target.slot/3)&&!h.splus.memory.vanPhongGuardUsed);
        if(windGuard){amount*=0.7;windGuard.splus.memory.vanPhongGuardUsed=true;emit('vanPhongGuard',windGuard,target,{reduced:.3});}
      }
      }
      if(amount<=0)return 0;
      if(buNhinStraw(target,source,options))return 0; // Bù Nhìn: a straw double stood there instead
      const cocoon=status(target,'cocoon');
      if(cocoon&&options.dot!==true){cocoon.charges--;emit('blockedHit',unit(cocoon.sourceId),target,{charges:cocoon.charges,iconId:cocoon.iconId});return 0;}
      if(!options.bypassGuard&&!options.secondary){
        if(key(target)==='khaos'&&passive(target)&&target.splus.memory.cloneHp>0){const absorbed=Math.min(target.splus.memory.cloneHp,amount*0.5);target.splus.memory.cloneHp-=absorbed;amount-=absorbed;emit('cloneAbsorb',target,target,{amount:absorbed,remaining:target.splus.memory.cloneHp});
          if(target.splus.memory.cloneHp<=0){target.splus.memory.cloneReady=round+3;emit('cloneDestroyed',target,source);for(const t of [source,...adjacent(source,foes(target))].filter(alive).slice(0,2))damage(target,t,{multiplier:.5,type:'elemental',secondary:true,noTriggers:true});}
        }
      }
      amount=Math.round(amount);
      if(options.reflection&&key(target)==='co_nuong'&&passive(target)){
        const beforeReflect=amount;amount=Math.round(amount*(1-n(rules(target,'passive').reflectMitigation,.5)));
        emit('reflectionMitigated',target,target,{amount:beforeReflect-amount,remaining:amount});
      }
      if(has(target,'damageToRage')){const converted=Math.round(amount*.5);amount-=converted;energy(target,target,converted/target.maxHp*100,'pearl-conversion');emit('damageConverted',target,target,{amount:converted});}
      amount=lanVuGulp(target,source,amount,options); // Lân Vũ: the lion swallows the first blow of the round
      const thoShieldActive=statuses(target).some(s=>s.type==='shieldLayer'&&s.shieldRemaining>0&&key(unit(s.sourceId))==='tho_a');
      let absorbed=0;
      if(!options.bypassShield&&target.shield>0){absorbed=absorbShield(source,target,amount);amount-=absorbed;}
      amount=quyGiapSoak(target,source,amount,options); // Quy Giáp: the shell lets the blow in slowly
      const before=target.hp;const dealt=Math.min(before,Math.max(0,amount));target.hp-=dealt;
      emit('damage',source,target,{amount:dealt,critical,damageType:type,action,dot:options.dot||false,reflection:options.reflection||false,secondary:options.secondary||false,...(options.legacyImpact?{legacyImpact:true}:{})});
      if(dealt>0&&!options.dot&&has(target,'sleep'))remove(target,s=>s.type==='sleep','awaken');
      if(target.hp<=0&&!preventDeath(target,source)){
        target.hp=0;target.dead=true;target.splus.memory.deathSequence=events.length;source.kills=n(source.kills)+1;
        emit('death',source,target,options.legacyImpact?{legacyImpact:true}:{});energy(source,source,12,'kill');fx.onKill(source,target);
        duelEnd(target); // Dế Vương: the duel is won, or he has fallen
        hongTuyenSnap(target);
        phuTramCatch(target); // Phu Trạm: the bearer fell, the torch does not
        if(key(source)==='huyet_anh'&&source.team!==target.team&&passive(source)&&has(target,'huyetAn'))energy(source,source,HUYET_ANH.killRage,'huyet-an');
      }
      if((dealt>0||absorbed>0)&&source.team!==target.team&&!options.dot&&!options.secondary&&!options.reflection){taoQuanWrite(source,1);laoCuStruck(target,source);dongCoStruck(target,source);}
      if(dealt>0&&!options.dot&&!options.secondary&&!options.reflection&&!options.noThread)hongTuyenShare(source,target,dealt);
      if(dealt>0)tinhMacSoul(target,before);
      if(dealt>0)bachTuCrack(target,dealt); // Bạch Từ: lost health turns into golden seams
      if(dealt>0&&alive(target))maEarly(target); // Thanh Ngưu: the rice is cut early, whatever dealt the blow
      if(dealt>0&&source!==target&&source.team===target.team&&!options.dot&&!options.reflection&&has(source,'meHoac'))miMaFeast(source,dealt);
      // Hoa Ấn: every landed Tịch Dao basic carve stamps one mark (max 3) on
      // the victim; the ultimate consumes them for bonus damage per strike.
      if(key(source)==='tich_dao'&&passive(source)&&action==='basic'&&dealt>0&&alive(target)){
        const cap=n(rules(source,'passive').maxMarks,3);
        target.splus.memory.hoaAn=Math.min(cap,n(target.splus.memory.hoaAn)+1);
        target.splus.memory.hoaAnSourceId=source.id;
        emit('hoaAn',source,target,{marks:target.splus.memory.hoaAn});
      }
      vongBite(source,target,options); // Vọng Triều: whoever strikes the baited teammate is hooked
      if(!options.noTriggers&&!options.secondary&&!options.dot){
        if(dealt>0&&sm.lifesteal>0)heal(source,source,dealt*sm.lifesteal);
        if(dealt>0&&alive(target))tuDiepPerch(target);
        onHit(source,target,{dealt,rawDamage:amount,action,critical,targetRatio});
        onReceive(target,source,dealt,incomingMelee,options.actionId);
        if(alive(source)&&(dealt>0||(thoShieldActive&&absorbed>0))){
          let reflect=power(target,'reflectAll');
          if(type==='physical')reflect=Math.max(reflect,power(target,'reflectPhysical'));
          if(action!=='basic')reflect=Math.max(reflect,power(target,'reflectSkills'));
          // Keep strongest-reflect semantics; include absorption even when this hit breaks the layer.
          const reflectAmount=Math.max(dealt*reflect,thoShieldActive?(dealt+absorbed)*0.08:0);
          if(reflectAmount>0)damage(target,source,{raw:Math.round(reflectAmount),type:action!=='basic'&&has(target,'reflectSkills')?'true':'elemental',reflection:true,secondary:true,noTriggers:true});
        }
      }
      return dealt;
    } finally {eventDepth--;currentAction=previousAction;}
  }

  function onHit(source,target,hit) {
    if(!passive(source))return;
    fx.onHit(source,target,hit);
    // Long Kỳ Lệnh Chủ — Kỳ Lệnh Tụ Thế: a teammate's hit on a [Tiêu Điểm] foe (armorDown) gives the hero
    // +5% speed per stack, up to 4 stacks (+20%).
    if(hit.dealt>0&&alive(target)&&target.team!==source.team&&has(target,'armorDown')){
      for(const ally of friends(source))if(ally!==source&&key(ally)==='long_ky_lenh_chu'&&passive(ally))buff(ally,ally,'speedUp',.05,2,{stack:true,maxStacks:4});
    }
    if(key(source)==='co_nuong'&&hit.dealt>0&&['basic','skill'].includes(hit.action)&&alive(target)){
      const cast=source.splus.memory.harpCast;
      if(cast?.marked.includes(target.id))return;
      if(cast)cast.marked.push(target.id);
      const r=rules(source,'passive'),perStack=Math.min(target.maxHp*n(r.drain,.02),stat(source,'atk')*n(r.perStackCapAtk,.5));
      mark(source,target,'parasite',0,{rawPerTick:perStack,drainRatio:n(r.selfHeal,.5),turns:n(r.turns,3),stack:true,maxStacks:n(r.maxStacks,3)});
    }
    if(!alive(target))return;
    switch(key(source)){
      case 'linh_dong':if(hit.action==='basic'){mark(source,target,'healDown',.2);const s=mark(source,target,'spiritMark',0,{stack:true,maxStacks:3,polarity:'debuff'});if(s?.stacks===3){remove(target,x=>x===s,'detonate');energy(source,target,-15,'spirit-mark');}}break;
    }
  }
  function onReceive(target,source,dealt,incomingMelee,externalActionId) {
    if(!passive(target))return;
    fx.onReceive(target,source,dealt);
    switch(key(target)){
      // Hoả Cơ Áp Nhiệt Tích Bình: mỗi hành động của địch đánh trúng nén thêm một tầng.
      // Phong Diên: chàng trúng đòn mất máu thì diều chao xuống một tầng, mỗi hiệp nhiều nhất một lần.
      case 'phong_dien':{
        const m=target.splus.memory;if(dealt<=0||!alive(target)||source?.team===target.team||m.dieuTut===round)return;
        if(dieuTang(target)>1){m.dieuTut=round;dieuTut(target,dieuTang(target)-1);}
        break;
      }
      // Lim Nương: cổng đang mở thì ai đánh trúng nàng ăn lại một cánh cổng, mỗi hành động một lần.
      case 'lim_nuong':{
        if(dealt<=0||!alive(target)||!alive(source)||source.team===target.team||limShut(target))return;
        const m=target.splus.memory,token=currentAction?.id||externalActionId||'direct:'+events.length;
        if(m.limThorn===token)return;m.limThorn=token;emit('congPhan',target,source);
        damage(target,source,{multiplier:LIM_NUONG.thorn,action:'passive',type:'physical',reflection:true,secondary:true,noTriggers:true,forceHit:true});
        break;
      }
      case 'hoa_co':{
        if(dealt<=0||!alive(target)||source?.team===target.team)return;
        const m=target.splus.memory,token=currentAction?.id||externalActionId||'direct:'+events.length;
        if(m.nhietApReceived===token)return;m.nhietApReceived=token;hoaCoStoke(target);
        break;
      }
      // Dạ Diệp Ánh Nhìn Ác Mộng (owner 21/12/2026, tank): whoever hits her takes one Ma Nhãn stack (once per action).
      case 'da_diep':{
        if(dealt<=0||!alive(source)||source.team===target.team)return;
        const m=target.splus.memory,token=currentAction?.id||externalActionId||'direct:'+events.length;
        if(m.maNhanReceived===token)return;m.maNhanReceived=token;
        buff(target,source,'maNhan',0,null,{stack:true,maxStacks:3,polarity:'debuff',iconId:'maNhan'});
        buff(target,source,'attackDown',0.03,null,{stack:true,maxStacks:3,daDiep:true,polarity:'debuff'});
        buff(target,source,'armorDown',0.03,null,{stack:true,maxStacks:3,daDiep:true,polarity:'debuff'});
        break;
      }
      case 'be_an':{
        if(dealt<=0||source.team===target.team)return;
        const m=target.splus.memory,token=currentAction?.id||externalActionId||'direct:'+events.length;
        if(m.sealReceivedAction===token)return;m.sealReceivedAction=token;
        m.sealSulks=Math.min(3,n(m.sealSulks)+1);
        if(m.sealSulks===3){m.sealSulks=0;
          emit('sealCounter',target,source);
          if(alive(source)){const dealt=damage(target,source,{multiplier:1,type:'elemental',secondary:true,noTriggers:true});if(dealt>0&&alive(source))sealMark(target,source);}
          if(m.sulkShieldRound!==round){m.sulkShieldRound=round;shield(target,target,target.maxHp*.04,{turns:2});}
        }break;
      }
    }
  }
  function actionCost(u,action) {
    if(action==='basic')return 0;
    if(action==='skill')return n(def(u)?.actions?.skill?.cost,defaults.skillCost);
    return n(def(u)?.actions?.ultimate?.cost,defaults.ultimateCost);
  }
  function swapBachDienMask(actor) {
    if(key(actor)!=='bach_dien'||!passive(actor))return;
    const mem=actor.splus.memory;if(n(mem.masks,0)<=0)return;
    const next=mem.maskFace==='joy'?'rage':'joy';mem.maskFace=next;
    remove(actor,s=>s.type==='joyMask'||s.type==='rageMask','mask-swap');
    const r=rules(actor,'passive');
    if(next==='joy')buff(actor,actor,'joyMask',n(r.joyCrit,.25),n(r.maskTurns,2));
    else buff(actor,actor,'rageMask',n(r.rageCritDamage,.3),n(r.maskTurns,2),{lifesteal:n(r.rageLifesteal,.15)});
    emit('maskSwap',actor,actor,{face:next,masks:mem.masks});
  }
  function tryWorldSubstitute(target,source) {
    if(key(target)!=='bach_dien'||!passive(target))return false;
    const mem=target.splus.memory;if(n(mem.masks,0)<=0&&!mem.maskFace)return false;
    mem.masks=0;mem.maskFace=null;
    remove(target,s=>s.type==='joyMask'||s.type==='rageMask','world-substitute');
    buff(target,target,'stealth',0,n(rules(target,'passive').vanishTurns,1));
    emit('worldSubstitute',target,source,{attackerId:source?.id||null});
    emit('immune',source,target,{effect:'critical'});
    return true;
  }
  function canMove(targetId) {const u=unit(targetId);return alive(u)&&!(key(u)==='cu_luc'&&passive(u))&&!legacyControl(u)&&!statuses(u).some(s=>hardCC.has(s.type)||s.type==='root'||s.type==='entangle'||s.type==='dinhDat');}
  function canUse(targetId,action) {
    const u=unit(targetId);if(!alive(u)||!['basic','skill','ultimate'].includes(action))return false;
    if(legacyControl(u)||statuses(u).some(s=>hardCC.has(s.type)))return false;
    if(action!=='basic'&&has(u,'meHoac'))return false;
    if(action!=='basic'&&giftNow===u.id)return false; // Phu Trạm: a gifted turn is a basic attack and nothing else
    if(action==='basic'&&(has(u,'disarm')||has(u,'entangle')))return false;
    if(action!=='basic'&&['guardian','striker','duelist','ranger','marksman'].includes(def(u)?.role)&&statuses(u).some(s=>s.type==='disarm'&&s.weaponSkills))return false;
    if(melee(u)&&statuses(u).some(s=>s.type==='root'&&s.blocksMelee))return false;
    if(action!=='basic'&&(has(u,'silence')||has(u,'hardSilence')||legacyEffects(u).some(s=>s.type==='silence'||s.type==='hardSilence')))return false;
    if((['ky_van','tieu_phong','tich_dao','hong_thuong','be_an','dinh_loi'].includes(key(u))||AUTHORED_KITS[key(u)])&&action==='skill')return false;
    const cost=actionCost(u,action);
    return u.energy>=cost&&n(u.splus.cooldowns[action])<=round;
  }
  function displace(source,target,mode='push') {
    if(!alive(target))return;
    if(!canMove(target)){emit('moveBlocked',source,target);return;}
    const old=target.slot;
    if(mode==='half'){emit('displacement',source,target,{from:old,to:old,distance:0.5,presentationOnly:true});return;}
    const desired=mode==='random'?random([0,1,2,3,4,5].filter(s=>s!==old))[0]:mode==='pull'?source.slot%3:old%3+3;
    if(desired===old){emit('displacement',source,target,{from:old,to:old,presentationOnly:true});return;}
    const other=friends(target).find(u=>u.slot===desired);
    if(other&&!canMove(other)){emit('moveBlocked',source,target);return;}
    target.slot=desired;if(other)other.slot=old;
    syncZones();
    emit('displacement',source,target,{from:old,to:desired,swappedId:other?.id||null});
  }

  // Skill handlers are deliberately separated from common damage/status rules.
  // Added below; tests use the very same dispatch as the browser adapter.
  function resolveSkill(actor,action,target) { return skillHandlers(actor,action,target); }
  function afterAction(actor,action) {
    actor.splus.lastActRound=round;
    remove(actor,s=>s.type==='meHoac','charm-done');
    for(const s of statuses(actor).filter(s=>s.type==='viperPoison'&&s.stacks===5)){
      const next=adjacent(actor,friends(actor))[0],source=unit(s.sourceId);if(next&&source)mark(source,next,'viperPoison',.05,{percentMaxHp:.05,stack:true,maxStacks:5});
    }
    if(passive(actor)&&key(actor)==='bach_dien'&&action!=='basic')swapBachDienMask(actor);
    huyenCamHear(actor);
    if(action==='ultimate'&&!options.staged)tuyetOpen(actor); // Tuyết Vô Ngân: a foe that has just spent its ultimate feels the cuts (a staged battle calls afterUltimate once it is back in its place)
  }
  function act(actorId,action,targetId,settings={}) {
    start();const actor=unit(actorId);if(!canUse(actor,action)&&!settings.alreadyPaid)return {ok:false,reason:'ACTION_UNAVAILABLE',events:[]};
    if(!alive(actor))return {ok:false,reason:'ACTOR_DEAD',events:[]};
    if(preparedTurn!==actor.id)beginTurn(actor);preparedTurn=null;
    if(!alive(actor))return {ok:false,reason:'ACTOR_DEAD',events:[]};
    const startIndex=events.length,legal=targets(actor,action);
    // Resolve again at impact: a stale/manual basic target cannot skip a living front row.
    let target=legal.find(u=>u.id===unit(targetId)?.id)||legal[0];
    if(!target)return {ok:false,reason:'TARGET_UNAVAILABLE',events:[]};
    const confusion=status(actor,'confusion');
    if(confusion&&!has(actor,'meHoac')&&rng('splus.confusion')<n(confusion.chance,.5)){target=random(friends(actor).filter(u=>u!==actor))[0]||target;action='basic';}
    const previous=currentAction;currentAction={id:`splus:r${round}:a${++actionSerial}`,actorId:actor.id,action};
    if(action==='ultimate')taoQuanWrite(actor,TAO_QUAN.ultSin);
    if(key(target)==='lim_nuong'&&limKeeper(actor,action,rawTargets(actor,action))===target)currentAction.limKeeper=target.id;
    currentAction.solo=soloBlow(actor,action,legal)&&legal[0]===target;
    if(key(target)==='bu_nhin'&&!currentAction.limKeeper){const aimed=rawTargets(actor,action);if(aimed[0]!==target&&buNhinKeeper(actor,action,aimed)===target){currentAction.buNhinKeeper=target.id;target.splus.memory.buNhinRound=round;emit('dungThay',target,aimed[0],{attackerId:actor.id});}}
    try{
      if(!settings.alreadyPaid)energy(actor,actor,-(action==='basic'?0:actionCost(actor,action)),'cost');
      emit('action',actor,target,{action});
      const killsBefore=n(actor.kills);
      // Hồng Thương's authored three-thrust basic: one action, three distinct
      // hit resolutions at the animation markers, rage granted once per action.
      if(AUTHORED_KITS[key(actor)]?.[action]){
        const kit=AUTHORED_KITS[key(actor)][action];
        const cast={id:currentAction.id,action:currentAction,kind:action,hits:kit.hits,targets:(kit.area?legal:[target]).map(t=>t.id),resolved:[]};
        actor.splus.memory.authoredCast=cast;
        const form=actionForm(actor.id,action);if(form)cast.form=form; // Âm Dương Song Đồng
        if(key(actor)==='ky_nuong'&&action==='ultimate')cast.kyNuong=kyNuongPlan(cast.targets);
        if(key(actor)==='lang_thach'&&action==='basic'){cast.skips=langThachSkips(actor);cast.targets=cast.targets.slice(0,cast.skips);}
        if(settings.deferAuthored)return {ok:true,castId:cast.id,targetIds:cast.targets.slice(),...(cast.kyNuong?{board:{...cast.kyNuong}}:{}),...(cast.skips?{skips:cast.skips}:{}),...(key(actor)==='lan_vu'&&action==='ultimate'?{path:LAN_VU.order.map(k=>lanVuPath(cast)[k%lanVuPath(cast).length])}:{}),...(key(actor)==='xuyen_son'&&action==='ultimate'?{path:Array.from({length:XUYEN_SON.claws},(_,k)=>xuyenSonPath(cast)[k%xuyenSonPath(cast).length])}:{}),events:events.slice(startIndex)};
        for(let hit=0;hit<cast.hits;hit++)for(const id of cast.targets)resolveAuthoredImpact(actor.id,cast.id,id,hit);
        while(resolveAuthoredFollowUp(actor.id,cast.id).ok);
        finishAuthoredCast(actor.id,cast.id);return {ok:true,events:events.slice(startIndex)};
      }
      if(key(actor)==='be_an'){
        const cast={id:currentAction.id,action:currentAction,kind:action,targets:(action==='basic'?[target]:legal).map(t=>t.id),resolved:[]};
        actor.splus.memory.sealCast=cast;
        if(settings.deferBeAn)return {ok:true,castId:cast.id,targetIds:cast.targets.slice(),events:events.slice(startIndex)};
        for(let hit=0;hit<(action==='ultimate'?BE_AN_ULT_CONTACTS:2);hit++)for(const id of cast.targets)resolveBeAnImpact(actor.id,cast.id,id,hit);
        finishBeAnCast(actor.id,cast.id);return {ok:true,events:events.slice(startIndex)};
      }
      if(key(actor)==='co_nuong'){
        const cast={id:currentAction.id,action:currentAction,kind:action,targets:(action==='basic'?[target]:legal).map(t=>t.id),resolved:[],marked:[],dealt:0};
        actor.splus.memory.harpCast=cast;
        if(settings.deferCoNuong)return {ok:true,castId:cast.id,targetIds:cast.targets.slice(),events:events.slice(startIndex)};
        const count=action==='ultimate'?CO_NUONG_ULT_CONTACTS:12;
        for(let hit=0;hit<count;hit++)for(const id of cast.targets)resolveCoNuongImpact(actor.id,cast.id,id,hit);
        finishCoNuongCast(actor.id,cast.id);
        return {ok:true,events:events.slice(startIndex)};
      }
      if(action==='basic'&&key(actor)==='hong_thuong'){
        const cast={id:currentAction.id,kind:'basic',action:currentAction,targets:[target.id],resolved:[]};
        actor.splus.memory.spearCast=cast;
        if(settings.deferHongThuong)return {ok:true,castId:cast.id,events:events.slice(startIndex)};
        for(let hit=0;hit<3;hit++)resolveHongThuongHit(actor.id,cast.id,target.id,hit);
        energy(actor,actor,defaults.basicRage,'basic');
        delete actor.splus.memory.spearCast;
      }
      else if(action==='basic'){damage(actor,target,{multiplier:1,action});energy(actor,actor,defaults.basicRage,'basic');}
      else if(key(actor)==='tieu_phong'&&action==='ultimate'){
        const cast={id:currentAction.id,action:currentAction,targets:legal.filter(t=>t.slot%3===target.slot%3).map(t=>t.id),resolved:[]};
        actor.splus.memory.fanCast=cast;
        if(settings.deferTieuPhong)return {ok:true,castId:cast.id,events:events.slice(startIndex)};
        for(let wave=0;wave<3;wave++)for(const id of cast.targets)resolveTieuPhongImpact(actor,cast.id,wave,id);
        delete actor.splus.memory.fanCast;
      }else if(key(actor)==='tich_dao'&&action==='ultimate'){
        const cast={id:currentAction.id,action:currentAction,targets:legal.map(t=>t.id),resolved:[],killed:false,stealthGranted:false};
        actor.splus.memory.shadowCast=cast;
        if(settings.deferTichDao)return {ok:true,castId:cast.id,events:events.slice(startIndex)};
        for(let strike=0;strike<3;strike++)resolveTichDaoImpact(actor,cast.id,strike);
        resolveTichDaoExecute(actor,cast.id);
        delete actor.splus.memory.shadowCast;
      }else if(key(actor)==='hong_thuong'&&action==='ultimate'){
        const cast={id:currentAction.id,kind:'ultimate',action:currentAction,targets:legal.map(t=>t.id),resolved:[],struckIds:[],finaleDone:false,finished:false};
        actor.splus.memory.spearCast=cast;
        if(settings.deferHongThuong)return {ok:true,castId:cast.id,events:events.slice(startIndex)};
        while(nextHongThuongCluster(actor.id,cast.id)){
          const victim=nextHongThuongCluster(actor.id,cast.id);
          for(let hit=0;hit<3;hit++)resolveHongThuongHit(actor.id,cast.id,victim.id,hit);
        }
        resolveHongThuongFinale(actor.id,cast.id);
        delete actor.splus.memory.spearCast;
      }else if(action==='ultimate'&&settings.deferContacts&&(key(actor)==='ky_van'||key(actor)==='linh_dong')){
        // Owner 19/12/2026 ("Làm cả hai đợt"): Kỷ Vân's lightning and Linh Đồng's ghost sweep touch each enemy
        // more than once, so the runtime resolves one share of the ultimate per visible contact (resolveContactImpact).
        const cast={id:currentAction.id,action:currentAction,targets:legal.map(t=>t.id),resolved:[]};
        actor.splus.memory.contactCast=cast;
        return {ok:true,castId:cast.id,targetIds:cast.targets.slice(),events:events.slice(startIndex)};
      }else resolveSkill(actor,action,target);
      if(action!=='basic')actor.splus.cooldowns[action]=round+(action==='skill'?defaults.skillCooldown:0)+(has(actor,'cooldownDelay')?1:0);
      afterAction(actor,action);return {ok:true,events:events.slice(startIndex),extraTurn:events.slice(startIndex).some(e=>e.type==='extraTurn')};
    }finally{currentAction=previous;}
  }
  // NYX follow-ups (owner 19/12/2026): {type:'extra'} strikes the same foe again, {type:'chain'} blinks to the next
  // foe. Queued on the authored cast; the battle runtime animates each one (nextAuthoredFollowUp / resolveAuthoredFollowUp),
  // the headless engine resolves them right after the hits. A strike that kills always chains; only the basic's own hit rolls the extra.
  // Owner 21/12/2026 "Cách 3": every strike still crits; basic and extra slash hit at 60%, truy kích at 100%.
  const NYX_EXTRA_CHANCE=.5,NYX_CHAIN_POWER=1,NYX_BASIC_POWER=.6,FOLLOW_UP_MAX=8;
  function nyxAfterStrike(actor,target,cast,mayExtra){
    if(!alive(actor)||has(actor,'meHoac'))return; // charmed: one blow on a teammate, never a chase through the team
    const queue=cast.followUps??=[];
    if(!alive(target)){if(!queue.some(f=>f.type==='chain'&&!f.done))queue.push({type:'chain'});return;}
    if(mayExtra&&!cast.nyxExtraRolled){cast.nyxExtraRolled=true;if(rng('splus.nyx-extra')<NYX_EXTRA_CHANCE)queue.push({type:'extra',targetId:target.id});}
  }
  function nextAuthoredFollowUp(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.authoredCast;
    if(!cast||cast.id!==castId||!alive(actor))return null;
    const queue=cast.followUps||[];
    while(queue.length){
      const f=queue[0];
      if((cast.followUpCount||0)>=FOLLOW_UP_MAX){queue.length=0;return null;}
      if(f.type==='chain'&&!f.targetId){const next=targets(actor.id,cast.kind).find(u=>alive(u));if(next)f.targetId=next.id;}
      if(f.targetId&&alive(unit(f.targetId)))return {type:f.type,targetId:f.targetId,index:cast.followUpCount||0};
      queue.shift();
    }
    return null;
  }
  function resolveAuthoredFollowUp(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.authoredCast,f=nextAuthoredFollowUp(actorId,castId);
    if(!f)return {ok:false,events:[]};
    cast.followUps.shift();cast.followUpCount=(cast.followUpCount||0)+1;
    const target=unit(f.targetId),previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      emit(f.type==='chain'?'nyxChain':'nyxExtra',actor,target,{index:f.index});
      damage(actor,target,{multiplier:f.type==='chain'?NYX_CHAIN_POWER:NYX_BASIC_POWER,action:cast.kind,type:'elemental',forceCrit:true});
      nyxAfterStrike(actor,target,cast,false);
      return {ok:true,type:f.type,targetId:f.targetId,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  // One visible contact of a split ultimate: `count` contacts per target share the old single hit
  // (contactFraction), the stun or silence still rolls once, on the last contact.
  function resolveContactImpact(actorId,castId,targetId,index,count){
    const actor=unit(actorId),cast=actor?.splus?.memory?.contactCast,target=unit(targetId),token=targetId+':'+index;
    if(!cast||cast.id!==castId||!Number.isInteger(count)||count<1||count>6||!Number.isInteger(index)||index<0||index>=count||!cast.targets.includes(targetId)||cast.resolved.includes(token))return {ok:false,events:[]};
    cast.resolved.push(token);if(!alive(actor)||!alive(target))return {ok:true,events:[]};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      const k=key(actor),r=rules(actor,'ultimate'),last=index===count-1;
      if(k==='ky_van'){
        damage(actor,target,{multiplier:n(r.multiplier,1.2),contactFraction:1/count,action:'ultimate',type:'elemental'});
        if(last&&alive(target)&&rng('splus.ky-van-stun')<clamp(n(r.stunChance,.3))){
          const stun=buff(actor,target,'stun',0,null,{remainingTurns:1});
          if(stun&&(target.statuses||[]).includes(stun))buff(actor,target,'antiHeal',1,null,{remainingTurns:1});
        }
      }else if(k==='linh_dong'){
        damage(actor,target,{multiplier:LINH_DONG_ULT,contactFraction:1/count,action:'ultimate'});
        if(last&&alive(target))buff(actor,target,'silence',0,1);
      }
      return {ok:true,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  function finishContactCast(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.contactCast;if(!cast||cast.id!==castId)return false;
    const previous=currentAction;currentAction=cast.action;
    try{delete actor.splus.memory.contactCast;actor.splus.cooldowns.ultimate=round+(has(actor,'cooldownDelay')?1:0);afterAction(actor,'ultimate');return true;}
    finally{currentAction=previous;}
  }
  function resolveAuthoredImpact(actorId,castId,targetId,index){
    const actor=unit(actorId),target=unit(targetId),cast=actor?.splus?.memory?.authoredCast,token=targetId+':'+index;
    if(!cast||cast.id!==castId||!Number.isInteger(index)||index<0||index>=cast.hits||!cast.targets.includes(targetId)||cast.resolved.includes(token))return {ok:false,events:[]};
    cast.resolved.push(token);if(!alive(actor)||!alive(target))return {ok:true,events:[]};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{AUTHORED_HIT[key(actor)](actor,target,cast,index);fx.onAction(actor,target,cast,index);return {ok:true,events:events.slice(startIndex)};}
    finally{currentAction=previous;}
  }
  function finishAuthoredCast(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.authoredCast;if(!cast||cast.id!==castId)return false;
    const previous=currentAction;currentAction=cast.action;
    try{delete actor.splus.memory.authoredCast;if(alive(actor)){if(cast.hoaCoHeat>0)remove(actor,s=>s.type==='nhietAp','vented');if(cast.kind==='basic'&&key(actor)==='hoa_co')hoaCoStoke(actor);if(key(actor)==='phong_dien'){if(cast.kind==='basic')dieuLen(actor);else dieuTut(actor,1);}if(cast.kyNuong)kyNuongClose(actor,cast);if(cast.kind==='basic'&&key(actor)==='song_dong')actor.splus.memory.songDongTurn=n(actor.splus.memory.songDongTurn)+1;if(cast.kind==='ultimate'&&key(actor)==='phu_tram')phuTramGift(actor);if(cast.skips)actor.splus.memory.langThach=cast.skips>LANG_THACH.base?0:Math.min(LANG_THACH.every,langThachBeat(actor)+1);if(cast.kind==='ultimate'&&key(actor)==='huyen_cam')huyenCamOf(actor).day=HUYEN_CAM.strings;if(cast.kind==='basic')energy(actor,actor,defaults.basicRage,'basic');afterAction(actor,cast.kind);}return true;}
    finally{currentAction=previous;}
  }
  function sealMark(actor,target){return mark(actor,target,'sealPaw',0,{turns:2,stack:true,maxStacks:3,polarity:'debuff',iconId:'sealPaw'});}
  // Bé An ultimate contacts (owner 19/12/2026 "Cách 1": the giant seal's slam and its three bounces each pop a
  // number). 0 small seal, 1 belly slide, 2 giant slam, 3-5 the giant's bounces. The old final hit
  // ((1 + 40%/footprint) ATK, 40% armor pierce) is shared 46/27/17/10 over slam + bounces, so the total is unchanged
  // and each bounce lands smaller; the footprints detonate on bounce 1 (the water spouts), the freeze lands on bounce 2 (the ice).
  const BE_AN_ULT_CONTACTS=6,BE_AN_FINAL_SHARES=[.46,.27,.17,.10];
  function resolveBeAnImpact(actorId,castId,targetId,index){
    const actor=unit(actorId),target=unit(targetId),cast=actor?.splus?.memory?.sealCast,token=targetId+':'+index;
    if(!cast||cast.id!==castId||!Number.isInteger(index)||index<0||index>=(cast.kind==='ultimate'?BE_AN_ULT_CONTACTS:2)||!cast.targets.includes(targetId)||cast.resolved.includes(token))return {ok:false,events:[]};
    cast.resolved.push(token);if(!alive(actor)||!alive(target))return {ok:true,events:[]};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      const part=cast.kind==='ultimate'&&index>=2?index-2:-1;
      const prior=statuses(target).find(s=>s.type==='sealPaw'&&s.sourceId===actor.id);
      const finalMarks=cast.finalMarks??={};
      if(part===0||(part>0&&finalMarks[targetId]==null))finalMarks[targetId]=Math.min(3,(prior?.stacks||0)+1);
      const marks=part>=0?finalMarks[targetId]:0;
      // Owner 21/12/2026: Bé An is the Thủy SSR tank, her ultimate deals half. Owner 22/12/2026 ("Làm cả phương án" cân bằng toàn bộ tướng): 25% per drop, 8% per footprint.
      const amount=damage(actor,target,{multiplier:cast.kind==='basic'?.7:part<0?.25:(.25+marks*.08)*BE_AN_FINAL_SHARES[part],armorPierce:part>=0?.4:0,action:cast.kind,type:'elemental'});
      if(amount>0&&alive(target)){
        if(part===1)remove(target,s=>s.type==='sealPaw'&&s.sourceId===actor.id,'detonate');
        else if(part===2){if(marks===3&&rng('splus.be-an-freeze')<.15)mark(actor,target,'timeFreeze',0,{turns:1});}
        else if(part<0&&(cast.kind==='ultimate'||index===1))sealMark(actor,target);
      }
      return {ok:true,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  function finishBeAnCast(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.sealCast;if(!cast||cast.id!==castId)return false;
    const previous=currentAction;currentAction=cast.action;
    try{delete actor.splus.memory.sealCast;
      if(alive(actor)){if(cast.kind==='basic')energy(actor,actor,defaults.basicRage,'basic');
        if(cast.kind==='ultimate'){
          // The giant seal draws every enemy onto her for a turn and shields her and the front row (8% of her max HP, 2 turns).
          for(const t of foes(actor))buff(actor,t,'taunted',0,1,{polarity:'debuff'});
          for(const u of [actor,...front(friends(actor)).filter(v=>v!==actor)].slice(0,3))shield(actor,u,actor.maxHp*.08,{turns:2});
          emit('sealGuard',actor,actor,{});
        }
        afterAction(actor,cast.kind);
        if(actor.splus.memory.sealImmunity&&actor.splus.memory.sealRescueAction!==cast.id){remove(actor,s=>s.type==='controlImmune'&&s.sourceId===actor.id,'seal-next-turn-complete');delete actor.splus.memory.sealImmunity;}}
      return true;
    }finally{currentAction=previous;}
  }
  // Owner 19/12/2026 ("Làm cả hai đợt"): each of Cổ Nương's three ultimate waves rings twice (the echo), so the
  // ultimate lands six contacts per target sharing the same total (contactFraction 1/6, poison 1/6 per contact).
  const CO_NUONG_ULT_CONTACTS=6;
  function resolveCoNuongImpact(actorId,castId,targetId,hitIndex){
    const actor=unit(actorId),cast=actor?.splus?.memory?.harpCast,target=unit(targetId);
    const count=cast?.kind==='ultimate'?CO_NUONG_ULT_CONTACTS:12,token=targetId+':'+hitIndex;
    if(!cast||cast.id!==castId||!Number.isInteger(hitIndex)||hitIndex<0||hitIndex>=count||!cast.targets.includes(targetId)||cast.resolved.includes(token))return {ok:false,events:[]};
    cast.resolved.push(token);
    if(!alive(actor)||!alive(target))return {ok:true,events:[]};
    const startIndex=events.length,previous=currentAction;currentAction=cast.action;
    try{
      const multiplier=cast.kind==='basic'?1:n(rules(actor,cast.kind).multiplier,cast.kind==='skill'?.8:1.2);
      cast.dealt+=damage(actor,target,{multiplier,contactFraction:1/count,action:cast.kind,type:'elemental'});
      // Each audible ultimate wave settles its share of stored poison together
      // with direct damage. The presentation aggregates both into one HP tick.
      if(cast.kind==='ultimate'){
        cast.poison ||= {};
        if(!Object.hasOwn(cast.poison,target.id)){
          cast.poison[target.id]=statuses(target).filter(s=>s.type==='parasite'&&s.sourceId===actor.id).map(s=>({...s}));
          remove(target,s=>s.type==='parasite'&&s.sourceId===actor.id,'detonate');
        }
        for(const s of cast.poison[target.id])if(alive(target))cast.dealt+=tickDot(target,s,Math.max(0,n(s.ticksLeft))/count,1,false);
      }
      return {ok:true,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  function finishCoNuongCast(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.harpCast;
    if(!cast||cast.id!==castId)return false;
    const previous=currentAction;currentAction=cast.action;
    try{
      if(alive(actor)){
        if(cast.kind==='ultimate'){
          // Owner 21/12/2026 ("SSR hệ đó phải đủ cả 3 kiểu"): Cổ Nương is the Hỏa SSR healer. The harp heals the whole
          // team, herself included, for 100% of her ATK plus 30% of what the ultimate drained, shared out.
          const recipients=friends(actor).filter(t=>alive(t)),r=rules(actor,'ultimate');
          for(const t of recipients)heal(actor,t,stat(actor,'atk')*n(r.teamHeal,1)+cast.dealt*n(r.teamDrain,.3)/Math.max(1,recipients.length));
        }else energy(actor,actor,defaults.basicRage,'basic');
        if(cast.kind!=='basic')actor.splus.cooldowns[cast.kind]=round+(cast.kind==='skill'?defaults.skillCooldown:0)+(has(actor,'cooldownDelay')?1:0);
        afterAction(actor,cast.kind);
      }
      delete actor.splus.memory.harpCast;return true;
    }finally{currentAction=previous;}
  }
  function resolveTieuPhongImpact(actorId,castId,wave,targetId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.fanCast,target=unit(targetId),token=wave+':'+targetId;
    if(!cast||cast.id!==castId||!Number.isInteger(wave)||wave<0||wave>2||!cast.targets.includes(targetId)||cast.resolved.includes(token))return {ok:false};
    cast.resolved.push(token);if(!alive(actor)||!alive(target))return {ok:true,events:[]};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      const r=rules(actor,'ultimate');
      const critical=wave===2&&rng('splus.tieu-phong-crit')<n(r.criticalChance,.3);
      damage(actor,target,{action:'ultimate',multiplier:n(r.waveMultiplier,1),forceCrit:critical,critChanceOverride:0,critMultiplierOverride:n(r.criticalMultiplier,2)});
      if(alive(target)&&wave===0&&rng('splus.tieu-phong-stun')<n(r.stunChance,.5))buff(actor,target,'stun',0,null,{remainingTurns:1});
      if(alive(target)&&wave===1&&rng('splus.tieu-phong-antiheal')<n(r.antiHealChance,.4))buff(actor,target,'antiHeal',1,null,{remainingTurns:2});
      emit('tornadoImpact',actor,target,{wave:wave+1,critical});
      return {ok:true,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  function finishTieuPhongCast(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.fanCast;
    if(!cast||cast.id!==castId||cast.resolved.length!==cast.targets.length*3)return false;
    const previous=currentAction;currentAction=cast.action;
    try{delete actor.splus.memory.fanCast;actor.splus.cooldowns.ultimate=round;afterAction(actor,'ultimate');return true;}finally{currentAction=previous;}
  }
  // Shared strike selection: three distinct back-line foes, farthest column
  // first; once the back row is exhausted the strikes chase other living foes.
  // The runtime mirrors this via tichDaoStrikeTarget to park the body in front
  // of the exact victim before the authored phase lands its damage.
  function tichDaoPick(actor,living,struckIds){
    const order=farthestFrom(actor);
    const struck=new Set(struckIds||[]);
    const freshBack=order(back(living).filter(u=>!struck.has(u.id)));
    const pool=freshBack.length?freshBack:order(living.filter(u=>!struck.has(u.id)));
    return pool[0]||null;
  }
  function tichDaoOpeningTarget(actorId,action){
    const actor=unit(actorId);if(!alive(actor))return null;
    return tichDaoPick(actor,targets(actorId,action),[]);
  }
  function tichDaoStrikeTarget(actorId,castId,strike){
    const actor=unit(actorId),cast=actor?.splus?.memory?.shadowCast;
    if(!cast||cast.id!==castId||!Number.isInteger(strike)||strike<0||strike>2)return null;
    const living=cast.targets.map(unit).filter(u=>alive(u)&&u.hp>0);
    if(cast.resolved.includes(String(strike)))return null;
    // Keep prior victims, including dead ones, in the history. Rebuilding the
    // sequence from only living foes shifts the visual target after a kill.
    const struck=[...(cast.struck||[])];
    for(let i=0;i<=strike;i++){
      if(cast.resolved.includes(String(i)))continue;
      const t=tichDaoPick(actor,living,struck);
      if(!t)return null;
      if(i===strike)return t;
      struck.push(t.id);
    }
    return null;
  }
  // Tam Ảnh Đoạt Mệnh resolves each authored ultimate strike at its own
  // visual phase: three distinct back-line foes, farthest column first.
  // Each strike consumes the victim's Hoa Ấn marks at +35% damage per mark.
  function resolveTichDaoImpact(actorId,castId,strike){
    const actor=unit(actorId),cast=actor?.splus?.memory?.shadowCast,token=String(strike);
    if(!cast||cast.id!==castId||!Number.isInteger(strike)||strike<0||strike>2||cast.resolved.includes(token))return {ok:false};
    cast.resolved.push(token);
    const living=cast.targets.map(unit).filter(u=>alive(u)&&u.hp>0);
    if(!alive(actor)||!living.length)return {ok:true,events:[]};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      const r=rules(actor,'ultimate'),multipliers=r.strikeMultipliers||[1,1,1];
      // The three strikes own three distinct back-line targets when the back
      // row has them; with a shorter back row the later strikes chase other
      // living foes instead of hitting empty tiles.
      const target=tichDaoPick(actor,living,cast.struck);
      if(target)cast.struck=[...(cast.struck||[]),target.id];
      if(!target)return {ok:true,events:[]};
      const marksUsed=Math.min(n(target.splus.memory.hoaAn),n(r.maxMarks,3));
      target.splus.memory.hoaAn=0;
      const bonus=1+n(r.markMultiplier,.35)*marksUsed;
      const dealt=damage(actor,target,{action:'ultimate',multiplier:n(multipliers[strike],1)*bonus});
      if(target&&!alive(target))cast.killed=true;
      emit('shadowStrike',actor,target,{strike:strike+1,dealt,marks:marksUsed});
      return {ok:true,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  // Mưa Kiếm Kết Liễu: after the three strikes both enemy rows are eligible —
  // foes at or below 1/3 max HP (checked after strike damage) are executed,
  // farthest first, at most `executeMax` per cast.
  // Owner rule (30/11/2026): only the FIRST execution in the whole battle (per
  // Hồ Nương actor) kills outright. Every execution after that — including the
  // 2nd candidate of the SAME cast and every later ultimate — spares the
  // target at floor(maxHp/6) HP instead, clamped to 1 (never raised or killed).
  // The flag lives in actor.splus.memory, which is created fresh per battle
  // (createSplusMechanics builds new unit state every call), so it resets for
  // a new battle automatically and is tracked per actor.
  function nextTichDaoExecution(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.shadowCast;
    if(!alive(actor)||!cast||cast.id!==castId||cast.executed||cast.resolved.length!==3)return null;
    const r=rules(actor,'ultimate');
    if((cast.executionCount||0)>=n(r.executeMax,2))return null;
    return farthestFrom(actor)(foes(actor).filter(u=>alive(u)&&!(cast.executionTargets||[]).includes(u.id)&&u.hp/u.maxHp<=n(r.executeHp,1/3)))[0]||null;
  }
  function resolveTichDaoExecution(actorId,castId,expectedTargetId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.shadowCast;
    const target=nextTichDaoExecution(actorId,castId);
    if(!target||(expectedTargetId&&target.id!==expectedTargetId))return {ok:false,executed:[],killed:false};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      cast.executionCount=(cast.executionCount||0)+1;
      (cast.executionTargets ||= []).push(target.id);
      emit('muaKien',actor,target,{seq:cast.executionCount});
      const firstEverExecution=!actor.splus.memory.hoNuongExecuted;
      if(firstEverExecution){
        damage(actor,target,{raw:target.hp,type:'true',action:'ultimate',bypassShield:true,bypassGuard:true,secondary:true});
        if(!alive(target))actor.splus.memory.hoNuongExecuted=true;
      }else{
        // Fixed true damage aims for the cap without healing or crit/scaling.
        // Shields or other hit prevention can absorb it, leaving HP above cap;
        // ordinary damage events, on-hit hooks and Thổ A reflection still run.
        const cap=Math.max(1,Math.floor(target.maxHp/6));
        if(target.hp>cap){
          damage(actor,target,{raw:target.hp-cap,type:'true',action:'ultimate',fixedDamage:true,bypassGuard:true});
          emit('muaKienSpare',actor,target,{hp:target.hp});
        }
      }
      const killed=!alive(target);
      return {ok:true,executed:[target.id],killed,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  // Retain the synchronous entry point for callers without authored playback.
  function resolveTichDaoExecute(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.shadowCast;
    if(!cast||cast.id!==castId||cast.executed)return {ok:false,executed:[]};
    const startIndex=events.length,executed=[];
    while(nextTichDaoExecution(actorId,castId)){
      const result=resolveTichDaoExecution(actorId,castId);executed.push(...result.executed);
      if(!result.ok)break;
    }
    cast.executed=true;
    return {ok:true,executed,events:events.slice(startIndex)};
  }
  function finishTichDaoCast(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.shadowCast;
    if(!cast||cast.id!==castId||cast.resolved.length!==3)return false;
    const previous=currentAction;currentAction=cast.action;
    try{delete actor.splus.memory.shadowCast;actor.splus.cooldowns.ultimate=round;afterAction(actor,'ultimate');return true;}finally{currentAction=previous;}
  }
  // ---- Hồng Thương (temp) — Sơ Hở / Phá Trận / Kinh Hồng Phá Trận ----
  // Sơ Hở lives in per-target memory like Hoa Ấn, but expires after soHoTurns
  // owner-rounds (REVIEW DEFAULT 3) and is shared between copies of the heroine
  // (REVIEW DEFAULT — undecided by owner, recorded in the integration doc).
  function hongThuongStacks(target){
    const turns=n(def(target)?.passive?.rules?.soHoTurns,3);
    const applied=n(target?.splus?.memory?.soHoRound,0);
    if(applied&&round-applied>=turns){target.splus.memory.soHo=0;return 0;}
    return Math.min(3,Math.max(0,n(target?.splus?.memory?.soHo)));
  }
  function hongThuongAddStack(source,target){
    if(!alive(target))return 0;
    const cap=n(def(source)?.passive?.rules?.maxStacks,3);
    const stacks=Math.min(cap,hongThuongStacks(target)+1);
    target.splus.memory.soHo=stacks;target.splus.memory.soHoRound=round;target.splus.memory.soHoSourceId=source.id;
    emit('soHo',source,target,{stacks});
    return stacks;
  }
  // Consumption happens BEFORE the hit resolves: the thrust that completes the
  // third stack never consumes it — only the NEXT valid thrust does.
  function hongThuongConsume(source,target){
    const r=def(source)?.passive?.rules||{};
    if(hongThuongStacks(target)<n(r.maxStacks,3))return null;
    target.splus.memory.soHo=0;
    emit('loDiemYeu',source,target,{consumed:3});
    return {armorPierce:n(r.armorPierce,.35),shieldBonus:n(r.shieldBonus,.5)};
  }
  function spearCastOf(actorId,castId){
    const actor=unit(actorId),cast=actor?.splus?.memory?.spearCast;
    return cast&&cast.id===castId?cast:null;
  }
  // One resolve per (cast, target, hitIndex). A dead target skips its remaining
  // hits without redirecting (REVIEW DEFAULT: drop hit, keep the cluster plan).
  function resolveHongThuongHit(actorId,castId,targetId,hitIndex){
    const actor=unit(actorId),cast=spearCastOf(actorId,castId),target=unit(targetId),token=targetId+':'+hitIndex;
    // Owner 2026-10-26: ulti Hồng Thương chọc 4 lần xuống toàn đội địch (trước đây tối đa 3).
    if(!cast||!Number.isInteger(hitIndex)||hitIndex<0||hitIndex>8||cast.resolved.includes(token))return {ok:false};
    cast.resolved.push(token);
    if(cast.kind==='ultimate'&&!cast.struckIds.includes(targetId))cast.struckIds.push(targetId);
    if(!alive(actor))return {ok:true,events:[]};
    if(!alive(target))return {ok:true,events:[]};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      const kind=cast.kind,slot=kind==='basic'?'basic':'ultimate';
      const r=rules(actor,slot),table=(kind==='basic'?r.hitMultipliers:r.clusterMultipliers)||[],mult=table[hitIndex]??table[table.length-1];
      const consume=hongThuongConsume(actor,target);
      const absorbed=()=>events.slice(startIndex).filter(e=>e.type==='shieldAbsorb'&&e.targetId===target.id).reduce((sum,e)=>sum+n(e.amount),0);
      const dealt=damage(actor,target,{action:slot,multiplier:n(mult,1),armorPierce:consume?consume.armorPierce:0});
      if(consume&&alive(target)){
        const shieldHit=absorbed();
        // Extra thrust damage melts the shield that just absorbed the hit.
        if(shieldHit>0)damage(actor,target,{raw:Math.round(shieldHit*consume.shieldBonus),action:slot,noTriggers:true});
      }
      const landed=events.slice(startIndex).some(e=>e.type==='damage'&&e.targetId===target.id);
      if(landed&&alive(target))hongThuongAddStack(actor,target);
      emit('spearThrust',actor,target,{hit:hitIndex+1,kind,dealt,consumed:!!consume});
      return {ok:true,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  // Cluster order: both rows, slot ascending (front line first — REVIEW DEFAULT).
  // Re-derived from living foes each cluster so late deaths never aim at corpses.
  function nextHongThuongCluster(actorId,castId){
    const actor=unit(actorId),cast=spearCastOf(actorId,castId);
    if(!alive(actor)||!cast||cast.kind!=='ultimate'||cast.finished)return null;
    const struck=new Set(cast.struckIds);
    return foes(actor).filter(u=>!struck.has(u.id)).sort(bySlot)[0]||null;
  }
  // Hồi Mã Thương: pick highest shield/maxHp ratio among living foes at this
  // moment; without shields fall back to highest defense; stable bySlot ties.
  function nextHongThuongFinale(actorId,castId){
    const actor=unit(actorId),cast=spearCastOf(actorId,castId);
    if(!alive(actor)||!cast||cast.kind!=='ultimate'||cast.finaleDone)return null;
    const living=foes(actor);
    if(!living.length)return null;
    const shielded=living.filter(u=>u.shield>0).sort((a,b)=>b.shield/b.maxHp-a.shield/a.maxHp||bySlot(a,b));
    if(shielded.length)return shielded[0];
    return living.slice().sort((a,b)=>stat(b,'def')-stat(a,'def')||bySlot(a,b))[0];
  }
  function resolveHongThuongFinale(actorId,castId){
    const actor=unit(actorId),cast=spearCastOf(actorId,castId);
    if(!cast||cast.kind!=='ultimate'||cast.finaleDone)return {ok:false,executed:false};
    // Pick the victim before latching finaleDone: the selector itself checks it.
    const target=nextHongThuongFinale(actorId,castId);
    cast.finaleDone=true;
    if(!alive(actor)||!target)return {ok:true,executed:false,events:[]};
    const previous=currentAction,startIndex=events.length;currentAction=cast.action;
    try{
      const consume=hongThuongConsume(actor,target);
      const dealt=damage(actor,target,{action:'ultimate',multiplier:n(rules(actor,'ultimate').finaleMultiplier,1.2),armorPierce:consume?consume.armorPierce:0});
      const shieldBefore=target.shield;
      if(consume&&alive(target)&&shieldBefore>0){
        const absorbed=events.slice(startIndex).filter(e=>e.type==='shieldAbsorb'&&e.targetId===target.id).reduce((sum,e)=>sum+n(e.amount),0);
        if(absorbed>0)damage(actor,target,{raw:Math.round(absorbed*consume.shieldBonus),action:'ultimate',noTriggers:true});
      }
      const landed=events.slice(startIndex).some(e=>e.type==='damage'&&e.targetId===target.id);
      if(landed&&alive(target))hongThuongAddStack(actor,target);
      emit('hoiMaThuong',actor,target,{dealt,consumed:!!consume});
      return {ok:true,executed:true,targetId:target.id,events:events.slice(startIndex)};
    }finally{currentAction=previous;}
  }
  function finishHongThuongCast(actorId,castId){
    const actor=unit(actorId),cast=spearCastOf(actorId,castId);
    if(!cast||cast.finished)return false;
    const previous=currentAction;currentAction=cast.action;
    try{
      cast.finished=true;delete actor.splus.memory.spearCast;
      if(cast.kind==='ultimate')actor.splus.cooldowns.ultimate=round;
      else energy(actor,actor,defaults.basicRage,'basic');
      afterAction(actor,cast.kind);
      return true;
    }finally{currentAction=previous;}
  }
  function start() {
    if(started)return;started=true;
    for(const actor of units.filter(passive)){
      if(key(actor)==='bach_dien'){actor.splus.memory.masks=n(rules(actor).masks,3);actor.splus.memory.maskFace=null;}
      if(key(actor)==='tan_nguyet')moonShow(actor);
      if(key(actor)==='lim_nuong')limGate(actor); // hiệp 1 cổng đóng
      if(key(actor)==='phong_dien')dieuLen(actor); // vào trận diều đã ở tầng 1
      if(key(actor)==='ong_dia')ongDiaShow(actor); // bao lộc đầu tiên
    }
    khacWrite(); // Hồi Khắc: máu lúc vào trận
    emit('battleStart',null,null);
  }
  let lastFinished=0;
  function dotAmount(target,s,ticks=1){return Math.max(0,n(s.rawPerTick,target.maxHp*n(s.percentMaxHp,s.power))*n(s.stacks,1)*ticks);}
  function tickDot(target,s,ticks=1,bonus=1,selfDrain=true){const source=unit(s.sourceId)||target;const dealt=damage(source,target,{raw:dotAmount(target,s,ticks)*bonus,type:'true',dot:true,burning:isBurn(s),secondary:true,noTriggers:true});if(selfDrain&&s.type==='parasite'&&alive(source))heal(source,weakest(friends(source))[0]||source,dealt*n(s.drainRatio,.5));return dealt;}
  function detonate(target,filter,bonus=1,selfDrain=true){let dealt=0;for(const s of statuses(target).filter(filter)){const ticks=Math.max(0,n(s.ticksLeft));if(s.zone)for(let i=zones.length-1;i>=0;i--)if(zones[i].sourceId===s.sourceId&&zones[i].team===target.team&&zones[i].slot===target.slot)zones.splice(i,1);remove(target,x=>x===s,'detonate');dealt+=tickDot(target,s,ticks,bonus,selfDrain);}return dealt;}
  function syncZones(){
    if(pieces.length||units.some(u=>has(u,'quanCo')))syncPieces();
    for(const target of units){remove(target,s=>s.type==='brimstone'&&s.zone&&!zones.some(z=>z.sourceId===s.sourceId&&z.team===target.team&&z.slot===target.slot&&z.expiresRound>round),'left-zone');
      if(!alive(target))continue;for(const z of zones.filter(z=>z.team===target.team&&z.slot===target.slot&&z.expiresRound>round))if(!statuses(target).some(s=>s.type==='brimstone'&&s.sourceId===z.sourceId)){
        const s=buff(unit(z.sourceId),target,'brimstone',.04,z.expiresRound-round,{zone:true,percentMaxHp:.04});if(s)s.expiresRound=z.expiresRound;
      }
    }
  }
  function beginTurn(actorId){start();const actor=unit(actorId);if(!alive(actor))return;preparedTurn=actor.id;
    giftNow=giftNext===actor.id?actor.id:null;giftNext=null;if(giftNow){syncZones();emit('turnStart',actor,actor,{gift:true});emit('duocLuot',unit(status(actor,'duoc')?.sourceId)||actor,actor);return;} // Phu Trạm: not a real turn, nothing ticks
    // The four legacy heroes act without act(), and a stunned unit skips its turn: either way the turn is used, so the charm ends here.
    for(const u of units)if(alive(u)&&statuses(u).some(s=>s.type==='meHoac'&&s.turnSeen)){u.splus.lastActRound=round;remove(u,s=>s.type==='meHoac','charm-done');}
    for(const s of statuses(actor))if(s.type==='meHoac')s.turnSeen=true;
    if(actor.splus.memory.huyenCam)actor.splus.memory.huyenCam.day=0; // Huyền Cầm: the strings stay tight until his own next turn
    syncZones();emit('turnStart',actor,actor);
    for(const s of statuses(actor).filter(s=>s.type==='brimstone'&&s.zone))tickDot(actor,s);
    anhDangBetray(actor); // Ảnh Đăng: the stolen shadow strikes its owner
  }
  function consumeTurnStatuses(targetId){
    const target=unit(targetId);if(!target||giftNow===target.id)return;
    remove(target,s=>s.remainingTurns!=null&&--s.remainingTurns<=0,'turn-complete');
  }
  function finishRound() {
    start();if(lastFinished===round)return;lastFinished=round;
    for(const target of units.filter(alive))for(const s of statuses(target).slice()){
      if(!alive(target))break;
      const source=unit(s.sourceId)||target;
      if(dots.has(s.type)&&!s.zone&&s.ticksLeft>0){tickDot(target,s);s.ticksLeft--;}
      if(s.type==='regen'&&!s.beginRound&&s.ticksLeft>0){heal(source,target,target.maxHp*s.power);s.ticksLeft--;}
      if((dots.has(s.type)||s.type==='regen')&&!s.zone&&s.ticksLeft<=0)remove(target,x=>x===s,'ticks-complete');
    }
    for(const u of units.filter(alive))quyGiapDue(u); // Quy Giáp: đòn thấm chậm tới hạn
    for(const actor of units.filter(passive))if(key(actor)==='phong_dien')dieuPhong(actor); // Phong Diên: cuối hiệp con diều tự đánh
    emit('roundEnd',null,null);
  }
  function beginRound(next) {
    start();if(!Number.isInteger(next)||next<round||next>15)throw new Error('ROUND_OUT_OF_RANGE');
    if(next===round)return;giftNext=giftNow=null;
    while(round<next){finishRound();round++;
      // Begin-round HoT receives both authored ticks before its expiry boundary.
      for(const t of units.filter(alive))for(const s of t.statuses.filter(s=>s.splus&&s.type==='regen'&&s.beginRound&&s.ticksLeft>0&&s.expiresRound>=round)){heal(unit(s.sourceId),t,t.maxHp*s.power);s.ticksLeft--;}
      for(const u of units)remove(u,s=>s.expiresRound!=null&&s.expiresRound<=round,'expired');
      nePhaoLand(); // Nê Pháo: shells fired last round come down before anyone moves
      for(const u of units.filter(alive))maGrow(u); // Thanh Ngưu: the rice grows and feeds its carrier
      for(let i=zones.length-1;i>=0;i--)if(zones[i].expiresRound<=round)zones.splice(i,1);for(let i=pieces.length-1;i>=0;i--)if(pieces[i].expiresRound<=round)pieces.splice(i,1);syncZones();
      for(const actor of units.filter(passive)){
        fx.onRoundStart(actor);
        if(key(actor)==='nguyet_diep')nguyetDiepMirror(actor);
        if(key(actor)==='tan_nguyet')moonShow(actor);
        if(key(actor)==='phu_dong')phuDongGrow(actor);
        if(key(actor)==='lim_nuong')limGate(actor);
        // Phong Diên: diều bị gỡ mất thì đầu hiệp chàng thả lại từ tầng 1.
        if(key(actor)==='phong_dien'&&!dieuTang(actor))dieuLen(actor);
        // Thủy Luân: đội chênh máu quá thì nước tự chảy về người yếu nhất.
        if(key(actor)==='thuy_luan')thuyLuanTrickle(actor);
        if(key(actor)==='ong_dia')ongDiaShow(actor); // biểu tượng bao lộc bị gỡ thì hiện lại
        // Hồi Khắc: ai giữ nguyên được máu so với đầu hiệp trước thì nhanh hơn trong hiệp này.
        if(key(actor)==='hoi_khac')for(const ally of friends(actor)){const was=n(khacBook[1]?.get(ally.id));if(was>0&&ally.hp>=was)buff(actor,ally,'speedUp',HOI_KHAC.haste,HOI_KHAC.hasteTurns);}
      }
      khacWrite();
      emit('roundStart',null,null);
    }
  }
  const frontOrAll=list=>{const row=front(list);return row.length?row:list;};
  const backOrAll=list=>{const row=back(list);return row.length?row:list;};
  function authoredTargets(actor,action,enemies,allies) {
    const k=key(actor),r=rules(actor,action),enemyFront=frontOrAll(enemies),enemyBack=backOrAll(enemies);
    const oppositeTarget=opposite(actor,enemies),strongestEnemy=strongest(enemies)[0];
    const one=value=>value?[value]:[];
    // Ảnh Bộ is an assassin Basic: it dives past the front line and carves
    // the deepest back-line foe (farthest column), not the weakest one.
    if(action==='basic'){
      // Kim Tiễn: địch có % máu thấp nhất, đứng hàng nào cũng vậy.
      if(k==='bach_ho_sat_than'||k==='kim_tien')return one(weakest(enemies)[0]);
      if(k==='tich_dao')return one(farthestFrom(actor)(backOrAll(enemies))[0]);
      // NYX (Sat thu): lunge to the lowest-HP foe, favouring the back line (same rule as weakest()).
      if(k==='nyx')return one(weakestBack(enemies));
      // Huyết Ảnh: địch hàng sau còn % máu thấp nhất.
      if(k==='huyet_anh'||k==='vong_trieu'||k==='xuyen_son'||k==='anh_dang')return one(weakestBack(enemies)); // Vọng Triều: lưỡi câu với qua hàng trước
      // Biến Sắc: kẻ đang mang nhiều hiệu ứng có lợi nhất, không ai có thì kẻ % máu thấp nhất.
      if(k==='bien_sac')return one(bienSacRichest(enemies));
      // Dế Vương: kẻ đang trong sới với chàng, không có thì địch hàng trước có Công cao nhất.
      if(k==='de_vuong')return one(duelFoe(actor)||strongest(enemyFront)[0]);
      // Tuyết Vô Ngân: kẻ đang mang nhiều [Vết Tuyết] nhất, rồi tới kẻ có Công cao nhất.
      if(k==='tuyet_vo_ngan')return one(strongest(enemies).sort((a,b)=>tuyetCount(actor,b)-tuyetCount(actor,a))[0]);
      // Táo Quân: kẻ mang nhiều [Tội] nhất; bằng nhau hoặc sổ còn trắng thì kẻ đối diện trong số đó.
      if(k==='diem_nuong'){const top=Math.max(0,...enemies.map(diemNuongWounds)),worst=enemies.filter(t=>diemNuongWounds(t)===top);return one(top?opposite(actor,worst):oppositeTarget);} // Diêm Nương: hất muối vào kẻ nhiều vết nhất
      if(k==='tao_quan'){const top=Math.max(0,...enemies.map(t=>taoQuanSin(actor,t))),worst=enemies.filter(t=>taoQuanSin(actor,t)===top);return one(top?opposite(actor,worst):oppositeTarget);}
      if(k==='co_nuong')return one(tankiest(enemyFront)[0]);
      if(k==='ne_phao')return one(enemies.slice().sort((a,b)=>n(b.hp)-n(a.hp)||bySlot(a,b))[0]); // the fattest foe is the likeliest to still stand there
      if(k==='lang_thach')return oppositeTarget?langThachPath(actor,enemies,oppositeTarget):[];
      // Tàn Nguyệt: địch đối diện; đêm Bán Nguyệt thì kẻ % máu thấp nhất hàng sau.
      if(k==='tan_nguyet')return one(passive(actor)&&moonPhase()===1?weakestBack(enemies):oppositeTarget);
      // Cự Lực: túm địch hàng trước đối diện, ném vào địch hàng sau đứng gần kẻ đó nhất (không còn hàng sau thì kẻ gần nhất).
      if(k==='cu_luc'){const grab=opposite(actor,enemyFront),rest=enemies.filter(t=>t!==grab),behind=back(rest);return [grab,(behind.length?behind:rest).sort((a,b)=>near(grab,a)-near(grab,b)||bySlot(a,b))[0]].filter(Boolean);}
      // Kỳ Nương: địch hàng trước chưa đứng trên [Quân Cờ], ưu tiên ô đối diện.
      if(k==='ky_nuong'){const open=enemyFront.filter(t=>!pieceOn(t));return one(opposite(actor,open.length?open:enemyFront));}
      // Two astral souls pierce the whole lane: the front foe, then the one behind it.
      if(k==='nguyet_diep'){const lane=oppositeTarget?.slot%3;return enemies.filter(t=>t.slot%3===lane).sort(bySlot);}
      // Khiết Đan (owner 2026-12-01): "đánh thường xuyên hàng ngang". Formation slot%3 is the row across the
      // battlefield (POSITIONS keeps slots 0-2 and 3-5 on the same three y levels), i.e. one horizontal line from
      // Khiết Đan through the front foe into the one standing behind it - the same lane rule Nguyệt Điệp/Tiêu Phong use.
      // Hoả Cơ: hai luồng lửa xuyên thẳng hàng ngang đối diện, trúng cả kẻ đứng sau.
      if(k==='hoa_co'){const lane=oppositeTarget?.slot%3;return enemies.filter(t=>t.slot%3===lane).sort(bySlot);}
      // Huyền Cầm: địch đối diện, rồi tiếng vọng bật sang địch đứng gần kẻ đó nhất.
      if(k==='huyen_cam'){const echo=oppositeTarget&&enemies.filter(t=>t!==oppositeTarget).sort((a,b)=>near(oppositeTarget,a)-near(oppositeTarget,b)||bySlot(a,b))[0];return [oppositeTarget,echo].filter(Boolean);}
      if(k==='khiet_dan'){const lane=oppositeTarget?.slot%3;return enemies.filter(t=>t.slot%3===lane).sort(bySlot);}
      return null;
    }
    // Heroes in AUTHORED_KITS have no rage skill (canUse blocks the slot). Return null, never a list with
    // holes: Khaos' old front/back swap returned [x,undefined] and froze the battle on his turn.
    if(action==='basic'&&k==='song_dong')return one(oppositeTarget);
    if(action==='skill'&&AUTHORED_KITS[k])return null;
    if(action==='skill')switch(k){
      case 'linh_dong':return one(oppositeTarget);
      case 'bach_dien':return one(weakest(enemies)[0]);
      case 'co_nuong':return enemyFront;
      default:return null;
    }
    // AUTHORED_KITS ultimates target the enemy team; AUTHORED_KITS[k].ultimate.area picks all vs one.
    if(k==='bach_ho_sat_than'||k==='kim_tien')return one(weakest(enemies)[0]);
    // Thổ A (15/12/2026): tuyệt kỹ ném lao vào toàn bộ địch (AUTHORED_KITS: area), khiên hàng trước phe mình
    // vẫn dựng trong AUTHORED_HIT.tho_a bằng front(friends(actor)).
    // NYX (Tu Anh Xuyen Tam): blink to the lowest-HP foe (weakest() = HP ratio, then slot).
    if(k==='nyx')return one(weakest(enemies)[0]);
    // Dế Vương: kẻ đang trong sới với chàng, không có thì địch có Công cao nhất cả đội.
    if(k==='de_vuong')return one(duelFoe(actor)||strongestEnemy);
    // Huyết Ảnh: địch mang Huyết Ấn trước (nhiều địch mang ấn thì chọn % máu thấp nhất), không có ai thì % máu thấp nhất.
    // Tuyết Vô Ngân: kẻ mang nhiều [Vết Tuyết] nhất, không ai mang thì % máu thấp nhất.
    if(k==='tuyet_vo_ngan')return one(weakest(enemies).sort((a,b)=>tuyetCount(actor,b)-tuyetCount(actor,a))[0]);
    // Cự Lực: kẻ nhiều máu nhất đứng đầu danh sách, đó là kẻ bị túm chân quay chong chóng và rơi xuống sau cùng.
    if(k==='cu_luc')return enemies.slice().sort((a,b)=>b.hp-a.hp||bySlot(a,b));
    if(k==='tan_nguyet')return one(weakest(enemies)[0]);
    if(k==='bien_sac')return one(bienSacRichest(enemies));
    // Hồng Tuyến: kẻ % máu thấp nhất đứng đầu danh sách là mục tiêu chính, những kẻ bị khâu cùng theo sau.
    if(k==='hong_tuyen'){const main=weakest(enemies)[0];return main?[main,...enemies.filter(t=>t!==main)]:[];}
    if(k==='huyet_anh'){const marked=enemies.filter(t=>has(t,'huyetAn'));return one(weakest(marked.length?marked:enemies)[0]);}
    if(AUTHORED_KITS[k])return enemies;
    switch(k){
      case 'bach_dien':return one(strongestEnemy);
      case 'tieu_phong':{const lane=oppositeTarget?.slot%3;return enemies.filter(t=>t.slot%3===lane);}
      case 'tich_dao':case 'hong_thuong':return enemies;
      case 'be_an':case 'ky_van':case 'linh_dong':case 'co_nuong':return enemies;
      default:return null;
    }
  }
  function targets(actorId,action='basic'){const list=rawTargets(actorId,action),keeper=list.length===1&&(limKeeper(unit(actorId),action,list)||buNhinKeeper(unit(actorId),action,list));return keeper?[keeper]:list;}
  /** Bù Nhìn: {keeper, ally} while the next single-target action would find him standing in for a hurt teammate, else null. The page moves him there. */
  function standIn(actorId,action='basic'){const actor=unit(actorId),list=rawTargets(actorId,action);if(list.length!==1||limKeeper(actor,action,list))return null;const k=buNhinKeeper(actor,action,list);return k?{keeper:k.id,ally:list[0].id}:null;}
  /** Who the action is aimed at before Lim Nương's shut gate steps in between. */
  function rawTargets(actorId,action='basic') {
    const actor=unit(actorId);if(!actor)return [];
    let enemies=foes(actor);const visible=enemies.filter(u=>!has(u,'stealth'));if(visible.length)enemies=visible;
    const allies=friends(actor);
    // [Mê Hoặc] thắng cả khiêu khích: đánh thường vào đồng đội gần nhất. Không còn đồng đội thì đánh địch như thường (nửa sát thương).
    if(has(actor,'meHoac')){const mate=charmVictim(actor);if(mate)return [mate];if(action!=='basic')return [];}
    // Tử Điệp Tiên hồi máu chứ không đánh, nên khiêu khích không kéo bướm sang địch (trừ khi chỉ còn một mình).
    // Thanh Ngưu: tuyệt kỹ hồi máu cho cả đội, khiêu khích không đổi được đích.
    if((key(actor)==='thanh_nguu'||key(actor)==='luu_ly')&&action==='ultimate')return allies;
    // Ông Địa chỉ phát lộc cho đội mình; bao kế tiếp quyết định phát cho mấy người.
    if(key(actor)==='ong_dia')return action==='ultimate'?allies:action==='basic'?weakest(allies).slice(0,ONG_DIA.bags[ongDiaBag(actor)].count):[];
    // Hồi Khắc và Thủy Luân chỉ hồi máu, không đánh địch: khiêu khích không kéo được đồng hồ của ông, guồng nước của cô.
    if(key(actor)==='hoi_khac'||key(actor)==='thuy_luan'){
      if(action==='ultimate')return allies;
      return action==='basic'?weakest(allies).slice(0,1):[];
    }
    // Âm Dương Song Đồng: lượt đèn vàng soi về đội mình, khiêu khích không kéo được ngọn đèn.
    if(action==='basic'&&songDongHeals(actor))return weakest(allies).slice(0,SONG_DONG.gold.length);
    if(key(actor)==='tu_diep_tien'){
      if(action==='ultimate')return allies;
      if(action==='skill')return [];
      if(allies.length>1)return weakest(allies).slice(0,TU_DIEP.basic.length);
    }
    // A taunt pulls single-target actions onto the taunter. A team ultimate keeps every target (22/12/2026: it used to
    // collapse onto the taunting tank, which cut a 1200% team ultimate to 200% and made every taunting tank win too much).
    // [Thách Đấu] khóa chặt hơn khiêu khích: cả tuyệt kỹ đánh lan cũng chỉ trúng kẻ thách. Người hồi máu vẫn hồi máu cho đội mình.
    const challenger=duelHero(actor);if(challenger)return [challenger];
    const taunt=status(actor,'taunted');const taunter=unit(taunt?.sourceId),scoped=authoredTargets(actor,action,enemies,allies);
    if(alive(taunter)&&taunter.team!==actor.team)return action==='ultimate'&&scoped&&scoped.filter(alive).length>1?scoped.filter(alive):[taunter];
    if(scoped)return scoped.filter(alive);
    return [opposite(actor,enemies)].filter(Boolean);
  }
  function chooseAction(actorId) {return ['ultimate','skill','basic'].find(a=>canUse(actorId,a))||null;}
  function hud(targetId) {
    const target=unit(targetId);if(!alive(target))return [];
    const entries=statuses(target).map(s=>({id:`${s.type}:${s.sourceId}`,type:s.type,iconId:s.iconId,sourceId:s.sourceId,sourceHeroId:s.sourceHeroId,polarity:s.polarity,stacks:s.stacks,maxStacks:s.maxStacks,charges:s.charges??null,remainingRounds:s.expiresRound==null?null:Math.max(0,s.expiresRound-round),name:s.type==='sealPaw'?'Dấu Chân Hải Cẩu':({nhietAp:'Áp Nhiệt',huyetAn:'Huyết Ấn',diepLac:'Bướm Đậu Vai',diepKen:'Điệp Kén',phanDiep:'Phấn Điệp',meHoac:'Mê Hoặc',tinhMong:'Tỉnh Mộng',quanCo:'Quân Cờ',lechThe:'Lệch Thế',vetTuyet:'Vết Tuyết',thachDau:'Thách Đấu',gayThang:'Gáy Thắng',ma:'Mạ',trangKhuyet:'Trăng Khuyết',banNguyet:'Bán Nguyệt',trangTron:'Trăng Tròn',chiDo:'Chỉ Đỏ',dinhDat:'Dính Đất',sutHo:'Sụt Hố',matBong:'Mất Bóng',coDang:'Cô Đăng'})[s.type]||def(unit(s.sourceId))?.passiveName||s.type}));
    if(key(target)==='be_an'&&target.splus.memory.sealSulks)entries.unshift({id:'sealSulks',type:'sealSulks',iconId:'sealPaw',name:'Dỗi',stacks:target.splus.memory.sealSulks,maxStacks:3,polarity:'buff'});
    for(const x of shells)if(x.team===target.team&&x.slot===target.slot)entries.unshift({id:`phaoRoi:${x.sourceId}`,type:'phaoRoi',iconId:'phaoRoi',name:'Pháo Sắp Rơi',sourceId:x.sourceId,sourceHeroId:unit(x.sourceId)?.sourceId,polarity:'debuff',stacks:1,maxStacks:null,charges:null,remainingRounds:1});
    if(key(target)==='bien_sac'&&passive(target)&&bienSacWear(target))entries.unshift({id:'aoMuon',type:'aoMuon',iconId:'aoMuon',name:'Áo Mượn',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:bienSacWear(target),maxStacks:BIEN_SAC.wearMax,charges:null,remainingRounds:null});
    for(const keeper of foes(target))if(taoQuanSin(keeper,target)){entries.unshift({id:'toi:'+keeper.id,type:'toi',iconId:'toi',name:'Tội',sourceId:keeper.id,sourceHeroId:keeper.sourceId,polarity:'debuff',stacks:taoQuanSin(keeper,target),maxStacks:TAO_QUAN.sinMax,charges:null,remainingRounds:null});break;}
    if(phuDongSteps(target))entries.unshift({id:'vuonVai',type:'vuonVai',iconId:'vuonVai',name:'Vươn Vai',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:phuDongSteps(target),maxStacks:PHU_DONG.steps,charges:null,remainingRounds:null});
    if(key(target)==='lang_thach'&&passive(target)&&langThachBeat(target))entries.unshift({id:'baNhip',type:'baNhip',iconId:'baNhip',name:'Lên Tay',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:langThachBeat(target),maxStacks:LANG_THACH.every,charges:null,remainingRounds:null});
    if(dongCoBeats(target))entries.unshift({id:'nhipDong',type:'nhipDong',iconId:'nhipDong',name:'Nhịp Đồng',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:dongCoBeats(target),maxStacks:DONG_CO.beatMax,charges:null,remainingRounds:null});
    if(bachTuSeams(target))entries.unshift({id:'vaVang',type:'vaVang',iconId:'vaVang',name:'Vá Vàng',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:bachTuSeams(target),maxStacks:BACH_TU.seamMax,charges:null,remainingRounds:null});
    if(donCho(target))entries.unshift({id:'donCham',type:'donCham',iconId:'donCham',name:'Đòn Thấm',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'debuff',stacks:target.splus.memory.donCham.cho.filter(x=>x>0).length,maxStacks:QUY_GIAP.parts,charges:null,remainingRounds:null});
    if(songDongLast(target))entries.unshift({id:'coDang',type:'coDang',iconId:'coDang',name:'Cô Đăng',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:1,maxStacks:1,charges:null,remainingRounds:null});
    const cam=target.splus.memory.huyenCam;
    if(cam?.am>0)entries.unshift({id:'amPhach',type:'amPhach',iconId:'amPhach',name:'Âm',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:cam.am,maxStacks:HUYEN_CAM.notes,charges:null,remainingRounds:null});
    if(cam?.day>0)entries.unshift({id:'dayCang',type:'dayCang',iconId:'dayCang',name:'Dây Căng',sourceId:target.id,sourceHeroId:target.sourceId,polarity:'buff',stacks:cam.day,maxStacks:HUYEN_CAM.strings,charges:null,remainingRounds:null});
    const hoaAn=Math.min(3,n(target.splus.memory.hoaAn));
    if(hoaAn>0)entries.unshift({id:'hoaAn:'+target.id,type:'hoaAn',iconId:'hoaAn',name:'Hoa Ấn',sourceId:target.splus.memory.hoaAnSourceId||null,sourceHeroId:'hero_splus_tich_dao',polarity:'debuff',stacks:hoaAn,maxStacks:3,charges:null,remainingRounds:null});
    const hoAn=bachHoMarks(target);
    if(hoAn>0)entries.unshift({id:'hoAn:'+target.id,type:'hoAn',iconId:'hoAn',name:'Hổ Ấn',sourceId:target.splus.memory.hoAnSourceId||null,sourceHeroId:'hero_splus_bach_ho_sat_than',polarity:'debuff',stacks:hoAn,maxStacks:BACH_HO.maxMarks,charges:null,remainingRounds:Math.max(0,BACH_HO.markTurns-(round-n(target.splus.memory.hoAnRound)))});
    const soHo=hongThuongStacks(target);
    if(soHo>0){
      const turnsLeft=Math.max(1,n(def(target)?.passive?.rules?.soHoTurns,3));
      entries.unshift({id:'soHo:'+target.id,type:soHo>=3?'loDiemYeu':'soHo',iconId:'soHo',name:soHo>=3?'Lộ Điểm Yếu':'Sơ Hở',sourceId:target.splus.memory.soHoSourceId||null,sourceHeroId:'hero_splus_hong_thuong',polarity:'debuff',stacks:soHo,maxStacks:3,charges:null,remainingRounds:turnsLeft});
    }
    function aura(source,type,stacks=1,extra={}) {if(source&&stacks>0)entries.push({id:`aura:${type}:${source.id}`,type,iconId:def(source)?.iconId||null,sourceId:source.id,sourceHeroId:source.sourceId,polarity:'buff',stacks,maxStacks:null,charges:null,remainingRounds:null,name:def(source)?.passiveName||type,...extra});}
    if(passive(target)){
    }
    return entries;
  }

  function skillHandlers(actor,action,target) {
    const all=foes(actor),ours=friends(actor),ff=front(all).length?front(all):all;
    const taunter=unit(status(actor,'taunted')?.sourceId),forced=alive(taunter)&&taunter.team!==actor.team?taunter:null;
    const strongestEnemy=forced||strongest(all)[0],opp=forced||opposite(actor,all);
    const skill=action==='skill',base=skill?defaults.skillMultiplier:defaults.aoeUltimateMultiplier;
    const D=(targets,multiplier=base,extra={})=>(Array.isArray(targets)?targets:[targets]).filter(Boolean).reduce((sum,t)=>sum+damage(actor,t,{multiplier,action,...extra}),0);
    const B=(targets,type,powerValue=0,turns=defaults.duration,extra={})=>{for(const t of (Array.isArray(targets)?targets:[targets]).filter(Boolean))buff(actor,t,type,powerValue,turns,extra);};
    const k=key(actor);
    if(skill){
      switch(k){
        case 'linh_dong':D(opp);B(opp,'confusion',0,1,{chance:rules(actor,action).confusionChance});return;
        case 'co_nuong':{const r=rules(actor,action);D(ff,n(r.multiplier,.8),{type:'elemental'});energy(actor,actor,defaults.basicRage,'basic');return;}
        case 'bach_dien':{const t=target||weakest(all)[0],r=rules(actor,action);const execute=t&&ratio(t)<n(r.executeRatio,.4);D(t,n(r.multiplier,2.4),{type:'elemental',forceCrit:execute,critical:execute});if(execute)B(t,'magicArmorDown',n(r.magicArmorDown,.5),n(r.turns,2));return;}
        default:D(target);return; // Legacy test opponent; no invented S+ kit.
      }
    }
    switch(k){
      case 'linh_dong':D(all,LINH_DONG_ULT);B(all,'silence',0,1);return;
      case 'co_nuong':{
        const r=rules(actor,action);let dealt=D(all,n(r.multiplier,1.2),{type:'elemental'});
        for(const t of all)dealt+=detonate(t,s=>s.type==='parasite'&&s.sourceId===actor.id,1,false);
        const recipients=ours.filter(t=>alive(t)),pool=dealt*n(r.teamDrain,.3);
        for(const t of recipients)heal(actor,t,stat(actor,'atk')*n(r.teamHeal,1)+pool/Math.max(1,recipients.length));
        return;
      }
      case 'ky_van':{
        const r=rules(actor,action);
        for(const t of all){
          D(t,n(r.multiplier,1.2),{type:'elemental'});
          // One proc per target per cast: the 3 visual bolts do not roll again.
          if(!alive(t)||rng('splus.ky-van-stun')>=clamp(n(r.stunChance,.3)))continue;
          const stun=buff(actor,t,'stun',0,null,{remainingTurns:1});
          // Preserve native resistance, immunity and reflection ownership.
          if(stun&&(t.statuses||[]).includes(stun))buff(actor,t,'antiHeal',1,null,{remainingTurns:1});
        }
        return;
      }
      case 'bach_dien':{const t=target||strongestEnemy,r=rules(actor,action);const mates=t?friends(t).filter(u=>u!==t&&alive(u)):[];D(t,soloUltPower(actor,n(r.multiplier,4.2)),{type:'elemental'});if(t&&alive(t)){const stolen=n(t.atk)*n(r.stealAtk,.25);B(t,'attackDown',n(r.stealAtk,.25),n(r.turns,2));B(actor,'attackUp',stolen/Math.max(1,n(actor.atk)),n(r.turns,2));B(t,'fear',0,n(r.lockTurns,1));B(t,'antiHeal',1,n(r.lockTurns,1));B(t,'buffBan',0,n(r.lockTurns,1));}else if(t){for(const u of mates.filter(alive)){if(rng('splus.bach-dien-panic')<n(r.panicSkipChance,.7))B(u,'fear',0,1);else B(u,'confusion',0,1,{chance:1});}emit('massPanic',actor,t,{count:mates.length});}return;}
      default:D(target,defaults.singleUltimateMultiplier);return;
    }
  }
  return {schema:'an-ba-dao-splus-combat/v2',profileVersion:'splus-profile/2026-09-08-v2',units,events,unit,shells:()=>shells.map(x=>({...x})),start,beginTurn,beginRound,finishRound,consumeTurnStatuses,giftedTurn:u=>giftNow!=null&&giftNow===unit(u)?.id,act,resolveAuthoredImpact,finishAuthoredCast,afterUltimate:id=>tuyetOpen(unit(id)),heardAction:id=>huyenCamHear(unit(id)),nextAuthoredFollowUp,resolveAuthoredFollowUp,resolveContactImpact,finishContactCast,resolveBeAnImpact,finishBeAnCast,resolveCoNuongImpact,finishCoNuongCast,resolveTieuPhongImpact,finishTieuPhongCast,resolveTichDaoImpact,resolveTichDaoExecute,nextTichDaoExecution,resolveTichDaoExecution,tichDaoOpeningTarget,tichDaoStrikeTarget,finishTichDaoCast,resolveHongThuongHit,nextHongThuongCluster,nextHongThuongFinale,resolveHongThuongFinale,finishHongThuongCast,hongThuongStacks,damage,consumeHitAttempt,heal,shield,gainRage:energy,addStatus,restoreStatus,extendStatus,storedDotDamage,cleanse,hasStatus:(targetId,type)=>has(unit(targetId),type),modifiers,stat,canUse,canMove,targets,standIn,actionForm,chooseAction,hud,get round(){return round;}};
}





