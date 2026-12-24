// Đào Ngẫu Tướng Quân — Hộ vệ (khiêu khích) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/dao-ngau-tuong-quan/hero.json; rules live in splus-mechanics AUTHORED_HIT.dao_ngau_tuong_quan.
export const DAO_NGAU_TUONG_QUAN_KIT = Object.freeze({
  id: 'hero_splus_dao_ngau_tuong_quan',
  key: 'dao_ngau_tuong_quan',
  passive: Object.freeze({ name: "Thiên Phú Đào" }),
  basic: Object.freeze({ name: "Đòn Đào", cost: 0, hits: 1, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Vạn Quân Đào Dũng", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const DAO_NGAU_TUONG_QUAN_HERO = Object.freeze({
  id: 'hero_splus_dao_ngau_tuong_quan', key: 'dao_ngau_tuong_quan', number: null, catalogKind: 'authored-extra',
  name: "Đào Ngẫu Tướng Quân", fullName: "Đào Ngẫu Tướng Quân — Hộ vệ (khiêu khích)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'dao-ngau-tuong-quan/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Đào Ngẫu Tướng Quân, tướng hệ Thổ giữ vai trò hộ vệ (khiêu khích) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Đào Ngẫu Tướng Quân đã sẵn sàng.", ultimate: "Đào Ngẫu Tướng Quân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/dao-ngau-tuong-quan/portrait-722177b7.webp' }),
  iconId: 'splus.dao_ngau_tuong_quan.ultimate', passiveName: "Thiên Phú Đào",
  passive: Object.freeze({ id: 'dao_ngau_tuong_quan.passive', name: "Thiên Phú Đào", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'dao_ngau_tuong_quan.basic', name: "Nấp Khiên Đẩy Giáo", description: "Nấp sau khiên tiến từng bước, huých khiên hai cái rồi đâm giáo xuyên tới; tạo khiên 6% máu tối đa cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'dao_ngau_tuong_quan.skill', name: "Đòn Đào", description: "Alias hiển thị của đòn thường, Đào Ngẫu Tướng Quân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'dao_ngau_tuong_quan.ultimate', name: "Vạn Quân Đào Dũng", description: "Tướng quân hô quân, lính đất nung trồi lên xung phong ba hàng rồi tượng tướng khổng lồ đâm thương xuyên cả đội hình; tạo khiên 6% máu tối đa cho đồng đội trong 2 lượt, giảm công 15% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"shield","who":"allies","pctMaxHp":0.06,"turns":2},{"do":"status","who":"target","status":"attackDown","value":0.15,"turns":2}], cost: 60, cooldown: 0 })
  })
});
