import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const path = join(root, 'dist', 'index.html');
const marker = '/* TKT-0145 canonical Linh Dong roster bridge */';

const LINH_DONG_DATA = ` hero_splus_linh_dong:{he:'mong',faction:'mong_gioi',archetype:'mystic',rarity:'ssr',name:"Linh Đồng",shortName:"Linh Đồng",role:"Mộng thuật / Khống chế",col:"#7592d8",stats:{hp:980,mp:60,atk:132,def:58,spd:108},passive:{name:"Ấn Âm Ty",desc:"Đánh thường đặt Ấn Âm Ty; đủ 3 tầng tiêu ấn và rút 15 Nộ của mục tiêu."},skill:{name:"Oan Linh Tỏa",cost:0,vfx:"linh-dong-atk",desc:"Alias legacy của ATK: rung chuông gieo dấu lên một địch.",fx:{kind:"debuff",target:"enemy",power:1.05,then:{kind:"debuff",stat:"healDown",amt:.2,dur:2}}},ultimate:{name:"Bách Quỷ Dạ Hành",cost:60,vfx:"linh-dong-ult",desc:"VFX hợp nhất phủ toàn bộ địch và Câm lặng 1 lượt.",fx:{kind:"damage",target:"aoe_enemy",power:1.18,then:{kind:"silence",dur:1}}},artAssets:{master:'assets/characters/linh-dong/master.webp',avatar:'assets/characters/linh-dong/avatar.webp',card:'assets/characters/linh-dong/card.webp',idle:'assets/characters/linh-dong/idle-atlas.webp'},animationContract:{idle:'96 frame loop',run:'96 frame loop',hit:'96 frame reaction',fall:'96 frame reaction',atk:'44 frame cast + combined VFX',ultimate:'60 frame cast + combined VFX'}}`;

function replaceOnce(source, from, to, label) {
  if (!source.includes(from)) throw new Error(`Linh Đồng index patch missing ${label}`);
  return source.replace(from, to);
}

export function patchLinhDongIndex(input) {
  if (input.includes(marker)) return input;
  let html = input;
  html = replaceOnce(
    html,
    'const DATA={\nheroes:{\n ong_hang_pho:',
    `const DATA={\nheroes:{\n${LINH_DONG_DATA},\n ong_hang_pho:`,
    'DATA hero registry'
  );
  html = replaceOnce(
    html,
    'const OFFICIAL_ROSTER_12_IDS=Object.freeze(["ong_hang_pho","thay_mo","lac_yen","cung_thu_tre","co_dao_ganh_hoi","phong_tu","thuy_nuong_roi_nuoc","hong_lien_dao_nuong","thach_quyen","dinh_loi","luc_anh","to_diep"]);',
    'const OFFICIAL_ROSTER_12_IDS=Object.freeze(["ong_hang_pho","thay_mo","lac_yen","cung_thu_tre","co_dao_ganh_hoi","phong_tu","thuy_nuong_roi_nuoc","hong_lien_dao_nuong","thach_quyen","dinh_loi","luc_anh","to_diep","hero_splus_linh_dong"]);',
    'official roster'
  );
  html = replaceOnce(
    html,
    'function characterManifest(heroId){return CHARACTER_MANIFEST[heroId]||null;}',
    `function characterManifest(heroId){if(String(heroId)==='hero_splus_linh_dong')return {slug:'linh-dong',displayName:'Linh Đồng',identityVersion:'q82',assets:{master:'assets/characters/linh-dong/master.webp',avatar:'assets/characters/linh-dong/avatar.webp',dialogue:'assets/characters/linh-dong/master.webp',card:'assets/characters/linh-dong/card.webp',icon:'assets/characters/linh-dong/avatar.webp',idle:'assets/characters/linh-dong/idle-atlas.webp'},surfaces:['roster','formation','hero-detail','battle']};return CHARACTER_MANIFEST[heroId]||null;}`,
    'character manifest'
  );
  html = replaceOnce(
    html,
    'function characterAsset(heroId,kind){const m=characterManifest(heroId);return m&&m.assets?m.assets[kind]||null:null;}',
    `function characterAsset(heroId,kind){if(String(heroId)==='hero_splus_linh_dong'){const a={master:'assets/characters/linh-dong/master.webp',avatar:'assets/characters/linh-dong/avatar.webp',dialogue:'assets/characters/linh-dong/master.webp',card:'assets/characters/linh-dong/card.webp',icon:'assets/characters/linh-dong/avatar.webp',idle:'assets/characters/linh-dong/idle-atlas.webp'};return a[kind]||null;}const m=characterManifest(heroId);return m&&m.assets?m.assets[kind]||null:null;}`,
    'character assets'
  );
  html = replaceOnce(
    html,
    'function normalizeCombatant(combatant, team, slot) {\n    const sourceId = safeText(combatant.sourceHeroId || combatant.heroId || combatant.id, combatant.uid);',
    `function normalizeCombatant(combatant, team, slot) {\n    const rawSourceId = safeText(combatant.sourceHeroId || combatant.heroId || combatant.id, combatant.uid);\n    const sourceId = /^(?:linh_dong|linh-dong|hero_splus_linh_dong)$/i.test(rawSourceId) ? 'hero_splus_linh_dong' : rawSourceId;`,
    'combatant identity normalization'
  );
  html = replaceOnce(
    html,
    'function renderHeroDetail(id){ const _enteringHeroDetail=(ST.screen!==\'heroDetail\'||ST._heroDetailId!==id);',
    `function renderHeroDetail(id){ id=/^(?:linh_dong|linh-dong|hero_splus_linh_dong)$/i.test(String(id||''))?'hero_splus_linh_dong':id; const _enteringHeroDetail=(ST.screen!=='heroDetail'||ST._heroDetailId!==id);`,
    'hero detail identity normalization'
  );
  return `${html}\n<script id="linh-dong-index-qa">window.__HV_LINH_DONG_INDEX_QA={heroId:'hero_splus_linh_dong',aliases:['linh_dong','linh-dong','hero_splus_linh_dong'],actions:{atk:{character:'assets/characters/linh-dong/basic-atlas.webp',combinedVfx:'assets/characters/linh-dong/skill1_vfx-atlas.webp',sfx:'assets/audio/sfx/linh-dong/atk.wav'},ultimate:{character:'assets/characters/linh-dong/ultimate-atlas.webp',combinedVfx:'assets/characters/linh-dong/ultimate_vfx-atlas.webp',sfx:'assets/audio/sfx/linh-dong/ult.wav'}}};</script>\n${marker}\n`;
}

if (existsSync(path)) {
  writeFileSync(path, patchLinhDongIndex(readFileSync(path, 'utf8')));
  console.log('Linh Đồng index identity, roster and asset manifest installed');
}
