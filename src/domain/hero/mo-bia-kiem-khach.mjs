// Mộ Bia Kiếm Khách — Đột kích (xuyên giáp) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/mo-bia-kiem-khach/hero.json; rules live in splus-mechanics AUTHORED_HIT.mo_bia_kiem_khach.
export const MO_BIA_KIEM_KHACH_KIT = Object.freeze({
  id: 'hero_splus_mo_bia_kiem_khach',
  key: 'mo_bia_kiem_khach',
  passive: Object.freeze({ name: "Thiên Phú Mộ" }),
  basic: Object.freeze({ name: "Đòn Mộ", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Thiên Bia Trấn Mộ", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const MO_BIA_KIEM_KHACH_HERO = Object.freeze({
  id: 'hero_splus_mo_bia_kiem_khach', key: 'mo_bia_kiem_khach', number: null, catalogKind: 'authored-extra',
  name: "Mộ Bia Kiếm Khách", fullName: "Mộ Bia Kiếm Khách — Đột kích (xuyên giáp)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'mo-bia-kiem-khach/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Mộ Bia Kiếm Khách, tướng hệ Kim giữ vai trò đột kích (xuyên giáp) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Mộ Bia Kiếm Khách đã sẵn sàng.", ultimate: "Mộ Bia Kiếm Khách tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/mo-bia-kiem-khach/portrait-5ec3eed8.webp' }),
  iconId: 'splus.mo_bia_kiem_khach.ultimate', passiveName: "Thiên Phú Mộ",
  passive: Object.freeze({ id: 'mo_bia_kiem_khach.passive', name: "Thiên Phú Mộ", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'mo_bia_kiem_khach.basic', name: "Vác Bia Húc Thẳng", description: "Vác bia mộ chạy lấy đà, húc cả tảng đá vào ngực một địch rồi ủi lùi một đoạn; giảm giáp 15% cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'mo_bia_kiem_khach.skill', name: "Đòn Mộ", description: "Alias hiển thị của đòn thường, Mộ Bia Kiếm Khách không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'mo_bia_kiem_khach.ultimate', name: "Thiên Bia Trấn Mộ", description: "Kiếm khách ném bia lên trời, kiếm mộ khóa chân địch, bia khổng lồ giáng xuống rồi đóng kiếm phá bia; giảm giáp 25% cho mục tiêu trong 2 lượt, kết liễu kẻ dưới 15% máu.", target: '1 địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.25,"turns":2},{"do":"execute","belowHp":0.15}], cost: 60, cooldown: 0 })
  })
});
