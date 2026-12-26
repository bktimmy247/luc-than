// Balance proposal, draft 6 = bug fixes (p0) + numbers
import {apply,once,inHero,inFx,L as L1} from './p1.mjs';import {tauntFix} from './p0.mjs';
export const P={...L1,
  oldTankUlt:1,beAnUlt:.25,beAnMark:.08,beAnCounter:1,beAnRescue:.2, haiDrain:10,haiGive:8,haiUlt:1,
  thoBasic:.04,thoUlt:[.025,.015,.015,.025,.04],daDiepDown:.05,thietThiMit:.15,thietThiShield:.35,
  nguyetRage:20,lucAnhUlt:.8,ongPhoBasic:1.1,linhUlt:2,kyUlt:2,tieuWave:2,tichStrike:2.4,hongCluster:1.7,bachCost:80,loiZone:.3,loiGiang:1.1,thanhHeal:.6,thanhBasicHeal:.4,
  beAnShield:.08,beAnPassiveShield:.06,beAnFreeze:.15,beAnRescueRage:0,dinhShield:.10,dinhGuard:1,ongShield:.08,ongGuard:1,thoReflect:.12,
  lvBurst:.8,lvBrace:.1,lvEnergy:5,tieuHeal:.08,tieuAtk:.1,tieuConf:.15,nguyetHeal:.5,mirrorHeal:.35,hauShield:.07,daShield:.12,huongShield:.08,huongDown:.1,thaiShield:.10,dienShield:.12,tieuDown:.1,thoShield:.06,loiRage:10,phongEva:.08,tuongExtra:.2,tieuUlt:2,ngauShield:.08};
const SR_ST={hp:1300,def:75},SR_MY={hp:1200,def:65};
export const stats={
  ky_van:{hp:1250,atk:160,def:65},tieu_phong:{hp:1200,atk:155,def:62},linh_dong:{hp:1250,atk:158,def:65},luc_anh:{hp:1300,atk:160,def:68},thay_mo:{hp:1350,atk:168,def:70},
  hong_thuong:{hp:1250,atk:170,def:70},tich_dao:{hp:1250,atk:170,def:72},bach_dien:{hp:1150,atk:165,def:60},long_ky_lenh_chu:{hp:1350,atk:172,def:75},
  chu_tuoc_hoa_than:{hp:1300,def:70},co_nuong:{hp:1100,def:65},tam_ti_lao_mau:{hp:1400,atk:140,def:85},ho_lo_thon_thien_dong:{hp:1200,def:65},hoa_tinh_lan:{atk:150,def:85},be_an:{def:80},
  mo_bia_kiem_khach:{hp:1350,def:78},thiet_hac_dao_nhan:{hp:1350,def:78},truc_nhan_vo_cot:SR_ST,can_hon_phan_quan:SR_ST,xich_nhat_dao_dong:SR_ST,
  toan_ban_thuong_nhan:{hp:1300,def:72},bach_nhan_dong_nhan:{hp:1300,def:72},thiet_phien_ke_nu:{hp:1300,def:72},
  nam_doc_tieu_vu:{hp:1250,def:68},kinh_ho_yeu:{hp:1300,def:70},dang_phat_yeu_co:{hp:1300,def:70},chi_dien_hon_su:{hp:1250,def:68},mong_diep_lang:SR_MY,trieu_cot_ba_bong:{hp:1250,def:68},kho_lau_cham_nu:SR_MY,trung_co_dong_tu:SR_MY,tieu_linh:{hp:1080},da_diep:{hp:1400},nguyet_diep:{atk:138},van_phong:{atk:136},lang_chan:{hp:1250},dinh_ba_hai_tac_cam:{hp:1450,def:90}};
const V=process.env.SIM_VAR?JSON.parse(process.env.SIM_VAR):{};Object.assign(P,V.P||{});for(const k in V.stats||{})stats[k]={...stats[k],...V.stats[k]};
export function battle(s){
  s=tauntFix(apply(s,P));
  s=once(s,"shield(target,target,target.maxHp*.15,{turns:2});\n        }break;",`if(m.sulkShieldRound!==round){m.sulkShieldRound=round;shield(target,target,target.maxHp*${P.beAnPassiveShield},{turns:2});}\n        }break;`);
  s=once(s,"shield(actor,u,actor.maxHp*.15,{turns:2});\n          emit('sealGuard'",`shield(actor,u,actor.maxHp*${P.beAnShield},{turns:2});\n          emit('sealGuard'`);
  s=once(s,"energy(target,target,100,'seal-rescue')",`energy(target,target,${P.beAnRescueRage},'seal-rescue')`);
  s=once(s,"if(marks===3)mark(actor,target,'timeFreeze'",`if(marks===3&&rng('splus.be-an-freeze')<${P.beAnFreeze})mark(actor,target,'timeFreeze'`);
  s=once(s,"friend.maxHp*.28",`friend.maxHp*${P.dinhShield}`);
  s=s.replaceAll('addStatus(friend,{type:"guard",turns:2,sourceId:actor.id,sourceHeroId:DINH_LOI_ID})',`addStatus(friend,{type:"guard",turns:${P.dinhGuard},sourceId:actor.id,sourceHeroId:DINH_LOI_ID})`);
  s=once(s,"actor.maxHp*.18)),{combat",`actor.maxHp*${P.ongShield})),{combat`);
  s=once(s,'addStatus(friend,{type:"guard",turns:2,sourceId:actor.id,sourceHeroId:"ong_hang_pho"})',`addStatus(friend,{type:"guard",turns:${P.ongGuard},sourceId:actor.id,sourceHeroId:"ong_hang_pho"})`);
  s=once(s,"thoShieldActive?(dealt+absorbed)*0.3:0",`thoShieldActive?(dealt+absorbed)*${P.thoReflect}:0`);
  s=inHero(s,'da_diep',"actor.maxHp*0.18",`actor.maxHp*${P.daShield}`);
  s=inHero(s,'lang_van',"stat(actor,'atk')*1.2",`stat(actor,'atk')*${P.lvBurst}`);s=inHero(s,'lang_van',"'mitigation',.20",`'mitigation',${P.lvBrace}`);s=inHero(s,'lang_van',"energy(actor,actor,20,'lang-van-basic')",`energy(actor,actor,${P.lvEnergy},'lang-van-basic')`);
  const k="    tieu_linh(actor,target,cast,index){\n      const MAX=3;",i=s.indexOf(k);
  s=s.slice(0,i)+s.slice(i).replace("actor.maxHp*.22",`actor.maxHp*${P.tieuHeal}`).replace("'attackUp',.2,2",`'attackUp',${P.tieuAtk},2`).replace("buff(actor,t,'confusion',0,1,{iconId:'honLoan'})",`buff(actor,t,'confusion',0,1,{iconId:'honLoan',chance:${P.tieuConf}})`);
  s=inHero(s,'nguyet_diep',"stat(actor,'atk')*.8",`stat(actor,'atk')*${P.nguyetHeal}`);
  s=once(s,"heal(hero,t,stat(hero,'atk')*.6)",`heal(hero,t,stat(hero,'atk')*${P.mirrorHeal})`);
  s=inFx(s,'hau_tho_dia_mau','{"do":"energy","who":"self","value":15}',`{"do":"shield","who":"allies","pctMaxHp":${P.hauShield},"turns":2}`);
  s=inFx(s,'huong_hoa_vo_dau_tang','"pctMaxHp":0.1,',`"pctMaxHp":${P.huongShield},`);s=inFx(s,'huong_hoa_vo_dau_tang','"value":0.15',`"value":${P.huongDown}`);
  s=inFx(s,'thach_thai_mau','"pctMaxHp":0.15',`"pctMaxHp":${P.thaiShield}`);s=inFx(s,'thach_dien_phat_tu','"pctMaxHp":0.15',`"pctMaxHp":${P.dienShield}`);
  { const q=s.indexOf(k);s=s.slice(0,q)+s.slice(q).replace("buff(actor,t,'damageDown',.2,1","buff(actor,t,'damageDown',"+P.tieuDown+",1"); }
  s=inHero(s,'tho_a',"const share=0.12",`const share=${P.thoShield}`);
  s=inHero(s,'lang_tieu',"energy(actor,actor,20,'lang-tieu-loi-giang')",`energy(actor,actor,${P.loiRage},'lang-tieu-loi-giang')`);
  s=inHero(s,'lang_tieu',"multiplier:2.2/cast.hits",`multiplier:${P.tieuUlt}/cast.hits`);
  s=inHero(s,'van_phong',"'evasionUp',.15,2",`'evasionUp',${P.phongEva},2`);
  s=inFx(s,'van_tuong_son_nhan','"pctAtk":0.4',`"pctAtk":${P.tuongExtra}`);
  s=inFx(s,'dao_ngau_tuong_quan','"pctMaxHp":0.1,',`"pctMaxHp":${P.ngauShield},`);
  return s;
}
export const host=s=>once(s,'"multiplier":1.9',`"multiplier":${P.ongPhoBasic}`);
