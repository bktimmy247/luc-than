// Thạch Diện Phật Tử — Hộ vệ (khiên) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/thach-dien-phat-tu/hero.json; rules live in splus-mechanics AUTHORED_HIT.thach_dien_phat_tu.
export const THACH_DIEN_PHAT_TU_KIT = Object.freeze({
  id: 'hero_splus_thach_dien_phat_tu',
  key: 'thach_dien_phat_tu',
  passive: Object.freeze({ name: "Thiên Phú Thạch" }),
  basic: Object.freeze({ name: "Đòn Thạch", cost: 0, hits: 1, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Thạch", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const THACH_DIEN_PHAT_TU_HERO = Object.freeze({
  id: 'hero_splus_thach_dien_phat_tu', key: 'thach_dien_phat_tu', number: null, catalogKind: 'authored-extra',
  name: "Thạch Diện Phật Tử", fullName: "Thạch Diện Phật Tử — Hộ vệ (khiên)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'thach-dien-phat-tu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Thạch Diện Phật Tử, tướng hệ Thổ giữ vai trò hộ vệ (khiên) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Thạch Diện Phật Tử đã sẵn sàng.", ultimate: "Thạch Diện Phật Tử tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thach-dien-phat-tu/portrait-a47db803.webp' }),
  iconId: 'splus.thach_dien_phat_tu.ultimate', passiveName: "Thiên Phú Thạch",
  passive: Object.freeze({ id: 'thach_dien_phat_tu.passive', name: "Thiên Phú Thạch", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thach_dien_phat_tu.basic', name: "Chúc Đầu Khoan Đá", description: "Nhảy lên cao, chúc đầu đá xuống xoay như mũi khoan vào một địch; tạo khiên 8% máu tối đa cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thach_dien_phat_tu.skill', name: "Đòn Thạch", description: "Alias hiển thị của đòn thường, Thạch Diện Phật Tử không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thach_dien_phat_tu.ultimate', name: "Tuyệt Kỹ Thạch", description: "Bộc phát tuyệt kỹ; tạo khiên 8% máu tối đa cho đồng đội trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"shield","who":"allies","pctMaxHp":0.08,"turns":2}], cost: 60, cooldown: 0 })
  })
});
