// Thiết Phiến Kê Nữ — Xạ thủ (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/thiet-phien-ke-nu/hero.json; rules live in splus-mechanics AUTHORED_HIT.thiet_phien_ke_nu.
export const THIET_PHIEN_KE_NU_KIT = Object.freeze({
  id: 'hero_splus_thiet_phien_ke_nu',
  key: 'thiet_phien_ke_nu',
  passive: Object.freeze({ name: "Thiên Phú Thiết" }),
  basic: Object.freeze({ name: "Đòn Thiết", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Thiết", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const THIET_PHIEN_KE_NU_HERO = Object.freeze({
  id: 'hero_splus_thiet_phien_ke_nu', key: 'thiet_phien_ke_nu', number: null, catalogKind: 'authored-extra',
  name: "Thiết Phiến Kê Nữ", fullName: "Thiết Phiến Kê Nữ — Xạ thủ", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'ranger',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'thiet-phien-ke-nu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Thiết Phiến Kê Nữ, tướng hệ Kim giữ vai trò xạ thủ trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Thiết Phiến Kê Nữ đã sẵn sàng.", ultimate: "Thiết Phiến Kê Nữ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thiet-phien-ke-nu/portrait-2cb5d5f7.webp' }),
  iconId: 'splus.thiet_phien_ke_nu.ultimate', passiveName: "Thiên Phú Thiết",
  passive: Object.freeze({ id: 'thiet_phien_ke_nu.passive', name: "Thiên Phú Thiết", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thiet_phien_ke_nu.basic', name: "Đòn Thiết", description: "Thiếu nữ xòe quạt sắt rồi phẩy mạnh một đường ngang về bên phải; tăng bạo kích 8% cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thiet_phien_ke_nu.skill', name: "Đòn Thiết", description: "Alias hiển thị của đòn thường, Thiết Phiến Kê Nữ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thiet_phien_ke_nu.ultimate', name: "Tuyệt Kỹ Thiết", description: "Thiếu nữ múa quạt xoay tròn tại chỗ như điệu múa gà trống; giảm giáp 15% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.15,"turns":2}], cost: 60, cooldown: 0 })
  })
});
