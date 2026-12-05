// Thạch Thai Mẫu — Hộ vệ (khiên) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/thach-thai-mau/hero.json; rules live in splus-mechanics AUTHORED_HIT.thach_thai_mau.
export const THACH_THAI_MAU_KIT = Object.freeze({
  id: 'hero_splus_thach_thai_mau',
  key: 'thach_thai_mau',
  passive: Object.freeze({ name: "Thiên Phú Thạch" }),
  basic: Object.freeze({ name: "Đòn Thạch", cost: 0, hits: 1, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Thạch", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const THACH_THAI_MAU_HERO = Object.freeze({
  id: 'hero_splus_thach_thai_mau', key: 'thach_thai_mau', number: null, catalogKind: 'authored-extra',
  name: "Thạch Thai Mẫu", fullName: "Thạch Thai Mẫu — Hộ vệ (khiên)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'thach-thai-mau/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Thạch Thai Mẫu, tướng hệ Thổ giữ vai trò hộ vệ (khiên) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Thạch Thai Mẫu đã sẵn sàng.", ultimate: "Thạch Thai Mẫu tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thach-thai-mau/portrait-4bd8f3ac.webp' }),
  iconId: 'splus.thach_thai_mau.ultimate', passiveName: "Thiên Phú Thạch",
  passive: Object.freeze({ id: 'thach_thai_mau.passive', name: "Thiên Phú Thạch", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thach_thai_mau.basic', name: "Đòn Thạch", description: "Thai mẫu ôm chặt thai đá, xoay người dùng vai húc mạnh về bên phải; tạo khiên 8% máu tối đa cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thach_thai_mau.skill', name: "Đòn Thạch", description: "Alias hiển thị của đòn thường, Thạch Thai Mẫu không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thach_thai_mau.ultimate', name: "Tuyệt Kỹ Thạch", description: "Thai mẫu nâng thai đá lên cao, thai đá phát sáng, rồi đặt mạnh xuống đất; tạo khiên 15% máu tối đa cho đồng đội trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"shield","who":"allies","pctMaxHp":0.15,"turns":2}], cost: 60, cooldown: 0 })
  })
});
