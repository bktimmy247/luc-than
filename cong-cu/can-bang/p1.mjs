// Balance proposal, draft 1 (text patches on the built game; numbers only + the duplicate-kit bug fix)
export const L={ // levers
  oldTankUlt:1, beAnUlt:.25, beAnMark:.08, beAnCounter:1.2, beAnRescue:.2,
  haiDrain:10, haiGive:8, haiUlt:1, thoBasic:.03, thoUlt:[.017,.01,.01,.017,.026], daDiepDown:.05, thietThiMit:.05, thietThiShield:.35,
  nguyetRage:50, lucAnhUlt:.8, ongPhoBasic:1.2, linhUlt:2, kyUlt:2, tieuWave:1.6, tichStrike:2, hongCluster:1.6, bachCost:80, loiZone:.4, loiGiang:1.3,
  thanhHeal:.6, thanhBasicHeal:.4,
};
const MYSTIC={hp:1100,atk:155,def:60},STRIKER={hp:1100,atk:170,def:60};
export const stats={ky_van:MYSTIC,tieu_phong:MYSTIC,linh_dong:MYSTIC,luc_anh:MYSTIC,thay_mo:MYSTIC,hong_thuong:STRIKER,
  tich_dao:{hp:1180,atk:160,def:62},bach_dien:{hp:1050,atk:165,def:55}};
export const once=(s,a,b)=>{const c=s.split(a).length-1;if(c!==1)throw new Error('patch anchor x'+c+': '+a.slice(0,80));return s.replace(a,()=>b);};
export const inHero=(s,id,a,b)=>{const k=`    ${id}(actor,target,cast,index){`;const i=s.lastIndexOf(k);if(i<0)throw new Error('hero '+id);const j=s.indexOf(a,i);if(j<0||j-i>4500)throw new Error('hero lever '+id+' '+a);return s.slice(0,j)+b+s.slice(j+a.length);};
export const inFx=(s,id,a,b)=>{const i=s.indexOf(`"${id}":{"passive":{"effects"`,s.indexOf('authoredEffects:options.authoredEffects||'));if(i<0)throw new Error('fx '+id);const j=s.indexOf(a,i);if(j<0||j-i>900)throw new Error('fx lever '+id+' '+a);return s.slice(0,j)+b+s.slice(j+a.length);};
const inKit=(s,id,a,b)=>{const i=s.indexOf(`"id":"${id}.ultimate","cost"`);if(i<0)throw new Error('kit '+id);const j=s.indexOf(a,i);if(j<0||j-i>200)throw new Error('kit lever');return s.slice(0,j)+b+s.slice(j+a.length);};
// bug: a later scaffold with the same name overrides the real kit of Tiểu Linh and Lăng Nguyệt
export function fixDuplicates(s){for(const id of ['tieu_linh','lang_nguyet']){const k=`    ${id}(actor,target,cast,index){\n      const power=`;let i;while((i=s.indexOf(k))>=0)s=s.slice(0,i)+s.slice(i).replace(`    ${id}(`,`    ${id}__unused(`);}return s;}
export function apply(s,L){
  s=fixDuplicates(s);
  // Lăng Nguyệt's kit text says the follow-up shot fires at most once per round
  s=s.split("        if(st>=MAX&&alive(t)&&alive(actor)){\n          damage(actor,t,{multiplier:.8").join("        if(st>=MAX&&alive(t)&&alive(actor)&&actor.splus.memory.tatRound!==round){actor.splus.memory.tatRound=round;\n          damage(actor,t,{multiplier:.8");
  for(const id of ['dao_ngau_tuong_quan','thach_dien_phat_tu','huong_hoa_vo_dau_tang','hau_tho_dia_mau','thach_thai_mau'])s=inHero(s,id,"0.9:2;",`0.9:${L.oldTankUlt};`);
  s=once(s,"part<0?.5:(.5+marks*.2)*BE_AN_FINAL_SHARES[part]",`part<0?${L.beAnUlt}:(${L.beAnUlt}+marks*${L.beAnMark})*BE_AN_FINAL_SHARES[part]`);
  s=once(s,"{multiplier:1.8,type:'elemental',secondary:true,noTriggers:true});if(dealt>0&&alive(source))sealMark",`{multiplier:${L.beAnCounter},type:'elemental',secondary:true,noTriggers:true});if(dealt>0&&alive(source))sealMark`);
  s=once(s,"target.maxHp*.35)-1",`target.maxHp*${L.beAnRescue})-1`);
  s=inHero(s,'hai_nhan_dong_tu',"1.1:2;",`1.1:${L.haiUlt};`);
  s=inFx(s,'hai_nhan_dong_tu','"value":-20',`"value":${-L.haiDrain}`);s=inFx(s,'hai_nhan_dong_tu','"value":15',`"value":${L.haiGive}`);
  s=once(s,"raw:target.maxHp*0.04",`raw:target.maxHp*${L.thoBasic}`);s=once(s,"const pct=[0.025,0.015,0.015,0.025,0.04]",`const pct=${JSON.stringify(L.thoUlt)}`);
  s=inHero(s,'da_diep',"'attackDown',0.08,null",`'attackDown',${L.daDiepDown},null`);s=inHero(s,'da_diep',"'armorDown',0.08,null",`'armorDown',${L.daDiepDown},null`);
  s=inFx(s,'thiet_thi_ma_quan','"stat":"mitigation","value":0.15',`"stat":"mitigation","value":${L.thietThiMit}`);
  s=once(s,"actor.maxHp*.15,{turns:2});emit('thiGiap'",`actor.maxHp*${L.thietThiShield},{turns:2});emit('thiGiap'`);
  s=once(s,"energy(actor,ally,100,'nguyetDiepMirror')",`energy(actor,ally,${L.nguyetRage},'nguyetDiepMirror')`);
  s=once(s,"multiplier*.44*markBonus",`multiplier*${L.lucAnhUlt}*markBonus`);
  s=once(s,'"multiplier":1.9',`"multiplier":${L.ongPhoBasic}`);
  s=once(s,"multiplier:defaults.aoeUltimateMultiplier,contactFraction",`multiplier:${L.linhUlt},contactFraction`);s=once(s,"case 'linh_dong':D(all);",`case 'linh_dong':D(all,${L.linhUlt});`);
  s=once(s,'"multiplier":1.2,"stunChance":0.3',`"multiplier":${L.kyUlt},"stunChance":0.3`);
  s=once(s,'"waveMultiplier":1,',`"waveMultiplier":${L.tieuWave},`);
  s=once(s,'"strikeMultipliers":[1,1,1]',`"strikeMultipliers":[${L.tichStrike},${L.tichStrike},${L.tichStrike}]`);
  s=once(s,'"clusterMultipliers":[0.09,0.1,0.11,0.1,0.11,0.12,0.13,0.15,0.29]',`"clusterMultipliers":${JSON.stringify([0.09,0.1,0.11,0.1,0.11,0.12,0.13,0.15,0.29].map(x=>x*L.hongCluster))}`);
  s=inKit(s,'bach_dien','"cost":100',`"cost":${L.bachCost}`);
  s=inHero(s,'lang_tieu',"pctAtk:.6,",`pctAtk:${L.loiZone},`);s=inHero(s,'lang_tieu',"stat(actor,'atk')*1.6",`stat(actor,'atk')*${L.loiGiang}`);
  s=inFx(s,'thanh_de_xuan_than','{"do":"energy","who":"self","value":15}',`{"do":"heal","who":"allies","pctAtk":${L.thanhHeal}}`);
  s=inFx(s,'thanh_de_xuan_than','"ultimate":{',`"basic":{"effects":[{"do":"heal","who":"lowestAlly","pctAtk":${L.thanhBasicHeal}}]},"ultimate":{`);
  return s;
}
export const battle=s=>apply(s,L);
export const host=s=>once(s,'"multiplier":1.9',`"multiplier":${L.ongPhoBasic}`);
