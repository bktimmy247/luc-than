// Thiết Hạc Đạo Nhân — Đột kích (xuyên giáp) (scaffold 2026-11-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/thiet-hac-dao-nhan/hero.json; rules live in splus-mechanics AUTHORED_HIT.thiet_hac_dao_nhan.
export const THIET_HAC_DAO_NHAN_KIT = Object.freeze({
  id: 'hero_splus_thiet_hac_dao_nhan',
  key: 'thiet_hac_dao_nhan',
  passive: Object.freeze({ name: "Thiên Phú Thiết" }),
  basic: Object.freeze({ name: "Đòn Thiết", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Thiên Hạc Xuyên Vân", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const THIET_HAC_DAO_NHAN_HERO = Object.freeze({
  id: 'hero_splus_thiet_hac_dao_nhan', key: 'thiet_hac_dao_nhan', number: null, catalogKind: 'authored-extra',
  name: "Thiết Hạc Đạo Nhân", fullName: "Thiết Hạc Đạo Nhân — Đột kích (xuyên giáp)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'thiet-hac-dao-nhan/2026-11-21-scaffold', gender: "", age: "",
  introduction: "Thiết Hạc Đạo Nhân, tướng hệ Kim giữ vai trò đột kích (xuyên giáp) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Thiết Hạc Đạo Nhân đã sẵn sàng.", ultimate: "Thiết Hạc Đạo Nhân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thiet-hac-dao-nhan/portrait-799f61c0.webp' }),
  iconId: 'splus.thiet_hac_dao_nhan.ultimate', passiveName: "Thiên Phú Thiết",
  passive: Object.freeze({ id: 'thiet_hac_dao_nhan.passive', name: "Thiên Phú Thiết", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thiet_hac_dao_nhan.basic', name: "Đòn Thiết", description: "Đạo nhân ngồi trên hạc sắt, hạc sắt vỗ đôi cánh thép rồi lao mỏ nhọn mổ thẳng về bên phải; giảm giáp 15% cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thiet_hac_dao_nhan.skill', name: "Đòn Thiết", description: "Alias hiển thị của đòn thường, Thiết Hạc Đạo Nhân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thiet_hac_dao_nhan.ultimate', name: "Thiên Hạc Xuyên Vân", description: "Hạc sắt bay vút lên mây, trút mưa lông thép vây địch rồi hóa hạc khổng lồ bổ nhào xuyên qua; giảm giáp 25% cho mục tiêu trong 2 lượt, kết liễu kẻ dưới 15% máu.", target: '1 địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.25,"turns":2},{"do":"execute","belowHp":0.15}], cost: 60, cooldown: 0 })
  })
});
