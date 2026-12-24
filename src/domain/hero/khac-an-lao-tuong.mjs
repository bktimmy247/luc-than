// Khắc Ấn Lão Tượng — Hỗ trợ (choáng) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/khac-an-lao-tuong/hero.json; rules live in splus-mechanics AUTHORED_HIT.khac_an_lao_tuong.
export const KHAC_AN_LAO_TUONG_KIT = Object.freeze({
  id: 'hero_splus_khac_an_lao_tuong',
  key: 'khac_an_lao_tuong',
  passive: Object.freeze({ name: "Thiên Phú Khắc" }),
  basic: Object.freeze({ name: "Đòn Khắc", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Khắc", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const KHAC_AN_LAO_TUONG_HERO = Object.freeze({
  id: 'hero_splus_khac_an_lao_tuong', key: 'khac_an_lao_tuong', number: null, catalogKind: 'authored-extra',
  name: "Khắc Ấn Lão Tượng", fullName: "Khắc Ấn Lão Tượng — Hỗ trợ (choáng)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'support',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'khac-an-lao-tuong/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Khắc Ấn Lão Tượng, tướng hệ Thổ giữ vai trò hỗ trợ (choáng) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Khắc Ấn Lão Tượng đã sẵn sàng.", ultimate: "Khắc Ấn Lão Tượng tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/khac-an-lao-tuong/portrait-35e193be.webp' }),
  iconId: 'splus.khac_an_lao_tuong.ultimate', passiveName: "Thiên Phú Khắc",
  passive: Object.freeze({ id: 'khac_an_lao_tuong.passive', name: "Thiên Phú Khắc", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'khac_an_lao_tuong.basic', name: "Đóng Dấu Liên Hoàn", description: "Chạy áp sát, vung ấn nện trái, nện phải rồi bật lên dập một cú; choáng cho mục tiêu trong 1 lượt (20% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'khac_an_lao_tuong.skill', name: "Đòn Khắc", description: "Alias hiển thị của đòn thường, Khắc Ấn Lão Tượng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'khac_an_lao_tuong.ultimate', name: "Tuyệt Kỹ Khắc", description: "Lão tượng hai tay nâng con dấu ngọc lên quá đầu rồi giáng mạnh xuống; choáng cho mục tiêu trong 1 lượt (50% xác suất).", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"stun","turns":1,"chance":0.5}], cost: 60, cooldown: 0 })
  })
});
