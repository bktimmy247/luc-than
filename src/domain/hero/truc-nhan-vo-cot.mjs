// Trúc Nhân Vô Cốt — Đột kích (né tránh) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/truc-nhan-vo-cot/hero.json; rules live in splus-mechanics AUTHORED_HIT.truc_nhan_vo_cot.
export const TRUC_NHAN_VO_COT_KIT = Object.freeze({
  id: 'hero_splus_truc_nhan_vo_cot',
  key: 'truc_nhan_vo_cot',
  passive: Object.freeze({ name: "Thiên Phú Trúc" }),
  basic: Object.freeze({ name: "Đòn Trúc", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Trúc Ngục Xuyên Tâm", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const TRUC_NHAN_VO_COT_HERO = Object.freeze({
  id: 'hero_splus_truc_nhan_vo_cot', key: 'truc_nhan_vo_cot', number: null, catalogKind: 'authored-extra',
  name: "Trúc Nhân Vô Cốt", fullName: "Trúc Nhân Vô Cốt — Đột kích (né tránh)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'truc-nhan-vo-cot/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Trúc Nhân Vô Cốt, tướng hệ Mộc giữ vai trò đột kích (né tránh) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Trúc Nhân Vô Cốt đã sẵn sàng.", ultimate: "Trúc Nhân Vô Cốt tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/truc-nhan-vo-cot/portrait-a25254d8.webp' }),
  iconId: 'splus.truc_nhan_vo_cot.ultimate', passiveName: "Thiên Phú Trúc",
  passive: Object.freeze({ id: 'truc_nhan_vo_cot.passive', name: "Thiên Phú Trúc", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'truc_nhan_vo_cot.basic', name: "Uốn Cung Bắn Mình", description: "Uốn cong thân tre như cây cung rồi bắn mình thành cú đá xuyên qua một địch, lộn nhào từ sau lưng địch về.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'truc_nhan_vo_cot.skill', name: "Đòn Trúc", description: "Alias hiển thị của đòn thường, Trúc Nhân Vô Cốt không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'truc_nhan_vo_cot.ultimate', name: "Trúc Ngục Xuyên Tâm", description: "Người tre dựng lồng tre nhốt địch, đá từng ngọn giáo tre xuyên lồng rồi phi cước phá tan lồng; cộng 15 nộ của bản thân.", target: '1 địch',
      effects: [{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
