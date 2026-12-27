// Sa Lậu Lão Quỷ — Hỗ trợ (làm chậm) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/sa-lau-lao-quy/hero.json; rules live in splus-mechanics AUTHORED_HIT.sa_lau_lao_quy.
export const SA_LAU_LAO_QUY_KIT = Object.freeze({
  id: 'hero_splus_sa_lau_lao_quy',
  key: 'sa_lau_lao_quy',
  passive: Object.freeze({ name: "Thiên Phú Sa" }),
  basic: Object.freeze({ name: "Đòn Sa", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Sa", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const SA_LAU_LAO_QUY_HERO = Object.freeze({
  id: 'hero_splus_sa_lau_lao_quy', key: 'sa_lau_lao_quy', number: null, catalogKind: 'authored-extra',
  name: "Sa Lậu Lão Quỷ", fullName: "Sa Lậu Lão Quỷ — Hỗ trợ (làm chậm)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'support',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'sa-lau-lao-quy/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Sa Lậu Lão Quỷ, tướng hệ Thổ giữ vai trò hỗ trợ (làm chậm) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Sa Lậu Lão Quỷ đã sẵn sàng.", ultimate: "Sa Lậu Lão Quỷ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/sa-lau-lao-quy/portrait-72fb8a37.webp' }),
  iconId: 'splus.sa_lau_lao_quy.ultimate', passiveName: "Thiên Phú Sa",
  passive: Object.freeze({ id: 'sa_lau_lao_quy.passive', name: "Thiên Phú Sa", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'sa_lau_lao_quy.basic', name: "Tua Ngược Đánh Lại", description: "Quật dải cát hất địch lên, quay ngược thời gian kéo địch về chỗ cũ rồi quật lần nữa. Giảm tốc 15% cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'sa_lau_lao_quy.skill', name: "Đòn Sa", description: "Alias hiển thị của đòn thường, Sa Lậu Lão Quỷ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'sa_lau_lao_quy.ultimate', name: "Tuyệt Kỹ Sa", description: "Bộc phát tuyệt kỹ; giảm tốc 25% cho mục tiêu trong 2 lượt, chậm nộ 30% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"speedDown","value":0.25,"turns":2},{"do":"status","who":"target","status":"rageSlow","value":0.3,"turns":2}], cost: 60, cooldown: 0 })
  })
});
