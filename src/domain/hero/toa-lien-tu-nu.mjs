// Tỏa Liên Tù Nữ — Hỗ trợ (khống chế) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/toa-lien-tu-nu/hero.json; rules live in splus-mechanics AUTHORED_HIT.toa_lien_tu_nu.
export const TOA_LIEN_TU_NU_KIT = Object.freeze({
  id: 'hero_splus_toa_lien_tu_nu',
  key: 'toa_lien_tu_nu',
  passive: Object.freeze({ name: "Thiên Phú Tỏa" }),
  basic: Object.freeze({ name: "Đòn Tỏa", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Vạn Tỏa Lưu Tinh", cost: 60, hits: 2, target: 'aoe_enemy', multiplier: 2 })
});

export const TOA_LIEN_TU_NU_HERO = Object.freeze({
  id: 'hero_splus_toa_lien_tu_nu', key: 'toa_lien_tu_nu', number: null, catalogKind: 'authored-extra',
  name: "Tỏa Liên Tù Nữ", fullName: "Tỏa Liên Tù Nữ — Hỗ trợ (khống chế)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'support',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'toa-lien-tu-nu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Tỏa Liên Tù Nữ, tướng hệ Kim giữ vai trò hỗ trợ (khống chế) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Tỏa Liên Tù Nữ đã sẵn sàng.", ultimate: "Tỏa Liên Tù Nữ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/toa-lien-tu-nu/portrait-55bcad72.webp' }),
  iconId: 'splus.toa_lien_tu_nu.ultimate', passiveName: "Thiên Phú Tỏa",
  passive: Object.freeze({ id: 'toa_lien_tu_nu.passive', name: "Thiên Phú Tỏa", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'toa_lien_tu_nu.basic', name: "Xích Xà Táp", description: "Quăng sợi xích hoá rắn bạc phóng tới ngoạm một địch; tước vũ khí cho mục tiêu trong 1 lượt (25% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'toa_lien_tu_nu.skill', name: "Đòn Tỏa", description: "Alias hiển thị của đòn thường, Tỏa Liên Tù Nữ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'toa_lien_tu_nu.ultimate', name: "Vạn Tỏa Lưu Tinh", description: "Tù nữ giật đứt xiềng xích kết thành quả chùy khổng lồ, còng chân địch rồi quét qua ba hàng, chùy bay lên trời và vỡ tung; choáng cho mục tiêu trong 1 lượt (40% xác suất), giảm tốc 20% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"stun","turns":1,"chance":0.4},{"do":"status","who":"target","status":"speedDown","value":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
