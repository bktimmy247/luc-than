import { SPLUS_EXTRA_BY_ID, SPLUS_EXTRA_HEROES, resolveSplusExtraId } from './splus-extras.mjs';
import { SPLUS_PROFILE_BY_KEY, SPLUS_PROFILE_VERSION } from './splus-profile-data.mjs';
export const SPLUS_SCHEMA = 'an-ba-dao-splus42/v2';
export const SPLUS_ELEMENTS = Object.freeze({metal:'Kim',soul:'Hỏa',water:'Thủy',fire:'Hỏa',wood:'Mộc',dream:'Thổ'});
// Numeric omissions are review defaults, not owner-approved balance. Explicit
// percentages in the authored descriptions are implemented by splus-mechanics.
export const SPLUS_REVIEW_DEFAULTS = Object.freeze({skillCooldown:2,skillCost:25,ultimateCost:60,basicRage:15,duration:2,markDuration:3,skillMultiplier:1.4,singleUltimateMultiplier:2.4,aoeUltimateMultiplier:1.2});
const rows = [
  [
    2,
    "linh_dong",
    "Linh Đồng",
    "soul",
    "mystic",
    [
      4
    ],
    "Oan Linh Tỏa",
    "Lạc Âm Song Chuông"
  ],
  [
    32,
    "co_nuong",
    "Cổ Nương",
    "soul",
    "mystic",
    [
      4,
      6
    ],
    "Trùng Hồn Ký Sinh",
    "Cửu Xà Cốt Cầm"
  ],
  [
    6,
    "khaos",
    "Khaos",
    "dream",
    "mystic",
    [
      3,
      4,
      5
    ],
    "Mặc Nhãn Phù Lục",
    "Đại Bút Thủy Mặc"
  ]
];

export const SPLUS_HEROES = Object.freeze(rows.map(([number,key,name,element,role,slots,passiveName,weapon])=>{
  const p=SPLUS_PROFILE_BY_KEY[key];
  const skill=(slot,id,cost,cooldown)=>Object.freeze({...p.skills[slot],id,cost,cooldown});
  const art=key==='linh_dong'
    ? Object.freeze({status:'authored-rgba-v1',facing:'three-quarter-right',feet:'flat-clean-floor',portrait:'assets/characters/linh-dong/avatar.webp',atlas:'assets/characters/linh-dong/idle-atlas.webp'})
    : key==='co_nuong'
      ? Object.freeze({status:'authored-rgba-v1',facing:'three-quarter-right',feet:'flat-clean-floor',portrait:'assets/characters/co-nuong/avatar.webp',atlas:'assets/characters/co-nuong/idle.webp'})
      : Object.freeze({status:'awaiting-authored-assets',facing:'three-quarter-right',feet:'flat-clean-floor',portrait:null,atlas:null});
  return Object.freeze({id:`hero_splus_${key}`,key,number,name,rarity:'S+',element,elementName:SPLUS_ELEMENTS[element],role,
    recommendedSlots:Object.freeze(slots.map(slot=>slot-1)),weapon,profileVersion:SPLUS_PROFILE_VERSION,
    gender:p.gender,age:p.age,introduction:p.introduction,voice:Object.freeze(p.voice),
    art,
    iconId:`splus.${key}.passive`,passiveName,
    actions:Object.freeze({basic:Object.freeze({id:`${key}.basic`,name:key==='co_nuong'?'Cầm Âm Gieo Cổ':'Đánh thường',description:key==='co_nuong'?'Gây 100% Công sát thương Âm Hồn lên kẻ có Máu Tối Đa cao nhất ở hàng trước hợp lệ; nếu mục tiêu mất Máu, gieo 1 tầng Trùng Hồn.':'Đòn đánh thường kích hoạt nội tại khi trúng.',cost:0}),
      skill:skill('skill',`${key}.skill1`,key==='co_nuong'?0:25,2),ultimate:skill('ultimate',`${key}.ultimate`,60,0)}),
    passive:skill('passive',`${key}.passive`,0,0),reviewDefaults:SPLUS_REVIEW_DEFAULTS});
}));
export const SPLUS_HERO_BY_ID = Object.freeze(Object.fromEntries(SPLUS_HEROES.map(hero=>[hero.id,hero])));
export { SPLUS_EXTRA_HEROES, SPLUS_EXTRA_BY_ID };
export function getSplusHero(id) {
  const raw=String(id||'');
  if(Object.hasOwn(SPLUS_HERO_BY_ID,raw))return SPLUS_HERO_BY_ID[raw];
  const extraId=resolveSplusExtraId(raw);
  if(Object.hasOwn(SPLUS_EXTRA_BY_ID,extraId))return SPLUS_EXTRA_BY_ID[extraId];
  return null;
}

export function validateSplusCatalog(heroes=SPLUS_HEROES) {
  const errors=[];const ids=new Set();const numbers=new Set();
  for(const h of heroes){
    if(ids.has(h.id))errors.push(`DUPLICATE_ID:${h.id}`);ids.add(h.id);
    if(numbers.has(h.number))errors.push(`DUPLICATE_NUMBER:${h.number}`);numbers.add(h.number);
    if(!SPLUS_ELEMENTS[h.element])errors.push(`UNKNOWN_ELEMENT:${h.id}`);
    if(!h.recommendedSlots.length||h.recommendedSlots.some(s=>!Number.isInteger(s)||s<0||s>5))errors.push(`INVALID_SLOT:${h.id}`);
    if(!h.passive?.description||['basic','skill','ultimate'].some(a=>!h.actions[a]?.description))errors.push(`INCOMPLETE_KIT:${h.id}`);
  }
  // Owner 21/12/2026: the 39 S+ heroes with no art and no use were removed; Linh Đồng, Cổ Nương and Khaos remain.
  if(heroes.length!==3)errors.push('EXPECTED_3_HEROES');
  return {ok:!errors.length,errors,count:heroes.length};
}

