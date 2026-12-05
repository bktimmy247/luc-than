// Thiết Thi Ma Quân — Đấu sĩ (Thần Ma) (scaffold 2026-11-22, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/thiet-thi-ma-quan/hero.json; rules live in splus-mechanics AUTHORED_HIT.thiet_thi_ma_quan.
export const THIET_THI_MA_QUAN_KIT = Object.freeze({
  id: 'hero_splus_thiet_thi_ma_quan',
  key: 'thiet_thi_ma_quan',
  passive: Object.freeze({ name: "Thiên Phú Thiết" }),
  basic: Object.freeze({ name: "Đòn Thiết", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Thiết", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const THIET_THI_MA_QUAN_HERO = Object.freeze({
  id: 'hero_splus_thiet_thi_ma_quan', key: 'thiet_thi_ma_quan', number: null, catalogKind: 'authored-extra',
  name: "Thiết Thi Ma Quân", fullName: "Thiết Thi Ma Quân — Đấu sĩ (Thần Ma)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'thiet-thi-ma-quan/2026-11-22-scaffold', gender: "", age: "",
  introduction: "Thiết Thi Ma Quân, tướng hệ Kim giữ vai trò đấu sĩ (thần ma) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Thiết Thi Ma Quân đã sẵn sàng.", ultimate: "Thiết Thi Ma Quân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thiet-thi-ma-quan/portrait-cf57069a.webp' }),
  iconId: 'splus.thiet_thi_ma_quan.ultimate', passiveName: "Thiên Phú Thiết",
  passive: Object.freeze({ id: 'thiet_thi_ma_quan.passive', name: "Thiên Phú Thiết", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thiet_thi_ma_quan.basic', name: "Đòn Thiết", description: "Ma quân giơ đại kiếm sắt đen lên cao rồi bổ mạnh xuống về bên phải; chảy máu 15% công mỗi lượt cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thiet_thi_ma_quan.skill', name: "Đòn Thiết", description: "Alias hiển thị của đòn thường, Thiết Thi Ma Quân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thiet_thi_ma_quan.ultimate', name: "Tuyệt Kỹ Thiết", description: "Ma quân cắm kiếm, gầm lên, đội quân thây ma sau lưng đứng dậy; giảm giáp 20% cho mục tiêu trong 2 lượt.", target: '1 địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
