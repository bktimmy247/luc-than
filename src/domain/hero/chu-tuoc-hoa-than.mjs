// Chu Tước Hỏa Thần — Xạ thủ (Thần Ma) (scaffold 2026-11-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/chu-tuoc-hoa-than/hero.json; rules live in splus-mechanics AUTHORED_HIT.chu_tuoc_hoa_than.
export const CHU_TUOC_HOA_THAN_KIT = Object.freeze({
  id: 'hero_splus_chu_tuoc_hoa_than',
  key: 'chu_tuoc_hoa_than',
  passive: Object.freeze({ name: "Thiên Phú Chu" }),
  basic: Object.freeze({ name: "Đòn Chu", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Phần Thiên Liệt Diễm", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const CHU_TUOC_HOA_THAN_HERO = Object.freeze({
  id: 'hero_splus_chu_tuoc_hoa_than', key: 'chu_tuoc_hoa_than', number: null, catalogKind: 'authored-extra',
  name: "Chu Tước Hỏa Thần", fullName: "Chu Tước Hỏa Thần — Xạ thủ (Thần Ma)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'ranger',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'chu-tuoc-hoa-than/2026-11-21-scaffold', gender: "", age: "",
  introduction: "Chu Tước Hỏa Thần, tướng hệ Hỏa giữ vai trò xạ thủ (thần ma) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Chu Tước Hỏa Thần đã sẵn sàng.", ultimate: "Chu Tước Hỏa Thần tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/chu-tuoc-hoa-than/portrait-ce3db1b9.webp' }),
  iconId: 'splus.chu_tuoc_hoa_than.ultimate', passiveName: "Thiên Phú Chu",
  passive: Object.freeze({ id: 'chu_tuoc_hoa_than.passive', name: "Thiên Phú Chu", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'chu_tuoc_hoa_than.basic', name: "Cụp Cánh Bổ Nhào", description: "Vỗ cánh bay lên cao, cụp cánh lao chéo cả người qua một địch rồi lượn vòng về; tăng bạo kích 8% cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'chu_tuoc_hoa_than.skill', name: "Đòn Chu", description: "Alias hiển thị của đòn thường, Chu Tước Hỏa Thần không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'chu_tuoc_hoa_than.ultimate', name: "Phần Thiên Liệt Diễm", description: "Hỏa thần hóa phượng hoàng lượn qua rải lửa, lửa bắt vào từng địch rồi lan thành biển lửa; thiêu đốt 8% công mỗi lượt trong 2 lượt và giảm giáp 15% trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.15,"turns":2},{"do":"status","who":"target","status":"burn","pctAtk":0.08,"turns":2}], cost: 60, cooldown: 0 })
  })
});
