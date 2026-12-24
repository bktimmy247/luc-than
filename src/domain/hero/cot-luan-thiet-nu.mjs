// Cốt Luân Thiết Nữ — Đấu sĩ (chém vỡ khiên) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/cot-luan-thiet-nu/hero.json; rules live in splus-mechanics AUTHORED_HIT.cot_luan_thiet_nu.
export const COT_LUAN_THIET_NU_KIT = Object.freeze({
  id: 'hero_splus_cot_luan_thiet_nu',
  key: 'cot_luan_thiet_nu',
  passive: Object.freeze({ name: "Thiên Phú Cốt" }),
  basic: Object.freeze({ name: "Đòn Cốt", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Thiên Luân Nghiền Cốt", cost: 60, hits: 5, target: 'enemy_all', multipliers: Object.freeze([0.3, 0.25, 0.25, 0.4, 0.8]) })
});

export const COT_LUAN_THIET_NU_HERO = Object.freeze({
  id: 'hero_splus_cot_luan_thiet_nu', key: 'cot_luan_thiet_nu', number: null, catalogKind: 'authored-extra',
  name: "Cốt Luân Thiết Nữ", fullName: "Cốt Luân Thiết Nữ — Đấu sĩ (chém vỡ khiên)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'cot-luan-thiet-nu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Cốt Luân Thiết Nữ, tướng hệ Kim giữ vai trò đấu sĩ (chém vỡ khiên) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Cốt Luân Thiết Nữ đã sẵn sàng.", ultimate: "Cốt Luân Thiết Nữ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/cot-luan-thiet-nu/portrait-bc2445b2.webp' }),
  iconId: 'splus.cot_luan_thiet_nu.ultimate', passiveName: "Thiên Phú Cốt",
  passive: Object.freeze({ id: 'cot_luan_thiet_nu.passive', name: "Thiên Phú Cốt", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'cot_luan_thiet_nu.basic', name: "Nhào Lộn Nghiền Bánh", description: "Lấy đà nhào lộn lên cao, cả người xoay tròn nghiền bánh xe lên đầu một địch rồi bật ra; cấm khiên cho mục tiêu trong 1 lượt (50% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'cot_luan_thiet_nu.skill', name: "Đòn Cốt", description: "Alias hiển thị của đòn thường, Cốt Luân Thiết Nữ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'cot_luan_thiet_nu.ultimate', name: "Thiên Luân Nghiền Cốt", description: "Thiết nữ đứng trên bánh răng xương khổng lồ lăn nghiền qua từng hàng địch (30% + 25% + 25%), rồi hai bánh trên dưới ép nát cả đội hình (40%) và nổ tung (80%). Tổng 200% sát thương nguyên tố mỗi địch; cấm khiên trong 2 lượt và giảm giáp 20% trong 2 lượt cho mọi địch trúng đòn.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"shieldBan","turns":2},{"do":"status","who":"target","status":"armorDown","value":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
