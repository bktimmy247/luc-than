// Chúc Long Hỏa Đồng — Pháp sư (thiêu đốt) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/chuc-long-hoa-dong/hero.json; rules live in splus-mechanics AUTHORED_HIT.chuc_long_hoa_dong.
export const CHUC_LONG_HOA_DONG_KIT = Object.freeze({
  id: 'hero_splus_chuc_long_hoa_dong',
  key: 'chuc_long_hoa_dong',
  passive: Object.freeze({ name: "Thiên Phú Chúc" }),
  basic: Object.freeze({ name: "Đòn Chúc", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Chúc", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const CHUC_LONG_HOA_DONG_HERO = Object.freeze({
  id: 'hero_splus_chuc_long_hoa_dong', key: 'chuc_long_hoa_dong', number: null, catalogKind: 'authored-extra',
  name: "Chúc Long Hỏa Đồng", fullName: "Chúc Long Hỏa Đồng — Pháp sư (thiêu đốt)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'chuc-long-hoa-dong/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Chúc Long Hỏa Đồng, tướng hệ Hỏa giữ vai trò pháp sư (thiêu đốt) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Chúc Long Hỏa Đồng đã sẵn sàng.", ultimate: "Chúc Long Hỏa Đồng tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/chuc-long-hoa-dong/portrait-6d4de95b.webp' }),
  iconId: 'splus.chuc_long_hoa_dong.ultimate', passiveName: "Thiên Phú Chúc",
  passive: Object.freeze({ id: 'chuc_long_hoa_dong.passive', name: "Thiên Phú Chúc", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'chuc_long_hoa_dong.basic', name: "Hít Căng Phun Lửa", description: "Đứng xa hít căng bụng rồi phun một luồng lửa dài đẩy lùi một địch; thiêu đốt 20% công mỗi lượt cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'chuc_long_hoa_dong.skill', name: "Đòn Chúc", description: "Alias hiển thị của đòn thường, Chúc Long Hỏa Đồng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'chuc_long_hoa_dong.ultimate', name: "Tuyệt Kỹ Chúc", description: "Cậu bé nhảy lên múa võ, hai tay kết ấn rồi chỉ thẳng về bên phải; thiêu đốt 30% công mỗi lượt cho mục tiêu trong 3 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"burn","pctAtk":0.3,"turns":3}], cost: 60, cooldown: 0 })
  })
});
