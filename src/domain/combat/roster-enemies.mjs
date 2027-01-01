// Owner 22/12/2026: không còn nhân vật prototype trong game, quái thường là chính các tướng.
// 8 tướng đã nghỉ (RETIRED_HERO_IDS) chỉ có hình mẫu chung, nên khi ra trận phe địch thì một tướng thật
// cùng hệ, bậc S hoặc SR, vai gần giống đứng thay. Chỉ số của ải giữ nguyên nên độ khó không đổi theo người.
export const NPC_STAND_INS = Object.freeze({
  lac_yen: 'bach_nhan_dong_nhan',
  cung_thu_tre: 'nam_doc_tieu_vu',
  co_dao_ganh_hoi: 'chuc_long_hoa_dong',
  phong_tu: 'truc_nhan_vo_cot',
  thuy_nuong_roi_nuoc: 'dang_lung_ngu_nu',
  hong_lien_dao_nuong: 'xich_nhat_dao_dong',
  thach_quyen: 'thach_dien_phat_tu',
  to_diep: 'hoa_nghiet_nu'
});
// Bộ chiêu của tướng thật mạnh hơn bộ mẫu cũ của tướng nghỉ, nên cùng chỉ số thì ải khó hẳn lên. Hệ số này nhân vào
// máu và công của người đứng thay để ải khó như trước (đo bằng giả lập trận thật).
export const NPC_STAND_IN_FIT = Object.freeze({ lac_yen: 0.55, cung_thu_tre: 0.62, co_dao_ganh_hoi: 0.86, phong_tu: 0.62, thuy_nuong_roi_nuoc: 0.82, hong_lien_dao_nuong: 0.68, thach_quyen: 0.5, to_diep: 0.58 });
// Màn 1-11 dễ hẳn đi với bộ ba thay ở trên nên nâng thêm; nhân với hệ số riêng của từng người, khóa là mã trận.
export const NPC_STAGE_FIT = Object.freeze({ lt_seal_0_10: 1.15 });
export function npcStandIn(id, roster) {
  const standIn = Object.hasOwn(NPC_STAND_INS, id) ? NPC_STAND_INS[id] : null;
  return standIn && roster?.[standIn] ? standIn : null;
}
// Tướng thêm sau khi các ải đã cân (22/12/2026) không vào vòng bốc tên theo mã trận: thêm một tên là đổi quái của mọi ải.
// Ải nào gọi đích danh thì tướng vẫn ra trận bình thường.
export const NPC_POOL_LATER = Object.freeze(['tu_diep_tien', 'huyet_anh', 'hoa_co', 'mi_ma', 'ky_nuong', 'huyen_cam', 'tuyet_vo_ngan', 'cu_luc', 'thanh_nguu', 'tan_nguyet', 'de_vuong', 'lang_thach', 'bach_tuc', 'hoi_khac', 'ne_phao', 'hong_tuyen', 'thuy_luan', 'phong_dien', 'song_dong', 'bien_sac', 'phu_tram', 'lan_vu', 'kim_tien', 'phu_dong', 'tao_quan', 'vong_trieu', 'lim_nuong', 'luu_ly', 'lao_cu', 'quy_giap', 'diem_nuong', 'bu_nhin', 'ong_dia', 'xuyen_son', 'dong_co', 'bach_tu', 'anh_dang']);
// Encounter stats own difficulty; roster definitions own identity and skills.
export function rosterEnemy(def, roster, seed = '') {
  const ids = Object.keys(roster || {}).filter(id => !NPC_POOL_LATER.includes(id));
  if (!def || !ids.length) return def;
  const source = def.sourceHeroId || def.heroId || def.id;
  const old = roster[source], standIn = npcStandIn(source, roster);
  if (old && !standIn) return def;
  let hash = 0;
  for (const char of String(seed || def.id || def.name || 'enemy')) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  const picked = ids[hash % ids.length];
  const from = standIn ? source : picked, heroId = npcStandIn(from, roster) || picked, hero = roster[heroId];
  const fit = heroId === from ? 1 : (NPC_STAND_IN_FIT[from] || 1) * (NPC_STAGE_FIT[String(def.id || '').replace(/_\d+$/, '')] || 1);
  const stats = { ...def.stats };
  if (fit !== 1) for (const key of ['hp', 'atk']) if (Number.isFinite(stats[key])) stats[key] = Math.max(1, Math.round(stats[key] * fit));
  // Tên và chiêu riêng của ải (Chúa Tầng, Đầu Lĩnh) vẫn giữ khi đổi người.
  const name = standIn && def.name && old?.name ? String(def.name).replace(old.name, hero.name) : 'Tàn Ảnh · ' + hero.name;
  const ownSkill = standIn && def.skill?.name && def.skill.name !== old?.skill?.name;
  return { ...def, sourceHeroId: heroId, heroId, name,
    col: hero.col, he: hero.he, archetype: hero.archetype, role: hero.role,
    skill: ownSkill ? def.skill : hero.skill, ultimate: hero.ultimate, stats,
    huntForm: null, huntScale: 1, rosterEnemy: true };
}
// Đối thủ máy ở Đấu Trường bốc từ tướng đang có. Mốc này là chỉ số trung bình của nhóm bốc cũ (tính cả nhân vật
// đã bỏ), nên đổi người hay chỉnh số tướng về sau không làm đối thủ mạnh lên hay yếu đi.
export const NPC_RIVAL_BASE = Object.freeze({ hp: 1054, atk: 117, def: 63, spd: 100 });
export function npcRivalFit(heroes, ids) {
  const list = (ids || []).map(id => heroes?.[id]?.stats).filter(Boolean), fit = {};
  for (const key of Object.keys(NPC_RIVAL_BASE)) {
    const sum = list.reduce((total, stats) => total + (Number(stats[key]) || 0), 0);
    fit[key] = sum > 0 ? NPC_RIVAL_BASE[key] * list.length / sum : 1;
  }
  return fit;
}
// NPC hộ tống mượn hình một tướng chưa có mặt ở cả hai bên, để không trùng người với đội hay với quái.
export const NPC_ESCORTS = Object.freeze(['luc_anh', 'toan_ban_thuong_nhan', 'mo_bia_kiem_khach', 'truc_nhan_vo_cot', 'xich_nhat_dao_dong', 'thiet_hac_dao_nhan']);
export function npcEscortId(takenIds) {
  const taken = new Set(takenIds || []);
  return NPC_ESCORTS.find(id => !taken.has(id)) || NPC_ESCORTS[0];
}
