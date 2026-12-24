// Hậu Thổ Địa Mẫu — Hộ vệ (Thần Ma) (scaffold 2026-11-25, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/hau-tho-dia-mau/hero.json; rules live in splus-mechanics AUTHORED_HIT.hau_tho_dia_mau.
export const HAU_THO_DIA_MAU_KIT = Object.freeze({
  id: 'hero_splus_hau_tho_dia_mau',
  key: 'hau_tho_dia_mau',
  passive: Object.freeze({ name: "Thiên Phú Hậu" }),
  basic: Object.freeze({ name: "Đòn Hậu", cost: 0, hits: 1, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Hậu", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const HAU_THO_DIA_MAU_HERO = Object.freeze({
  id: 'hero_splus_hau_tho_dia_mau', key: 'hau_tho_dia_mau', number: null, catalogKind: 'authored-extra',
  name: "Hậu Thổ Địa Mẫu", fullName: "Hậu Thổ Địa Mẫu — Hộ vệ (Thần Ma)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'hau-tho-dia-mau/2026-11-25-scaffold', gender: "", age: "",
  introduction: "Hậu Thổ Địa Mẫu, tướng hệ Thổ giữ vai trò hộ vệ (thần ma) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Hậu Thổ Địa Mẫu đã sẵn sàng.", ultimate: "Hậu Thổ Địa Mẫu tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/hau-tho-dia-mau/portrait-993bec3c.webp' }),
  iconId: 'splus.hau_tho_dia_mau.ultimate', passiveName: "Thiên Phú Hậu",
  passive: Object.freeze({ id: 'hau_tho_dia_mau.passive', name: "Thiên Phú Hậu", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'hau_tho_dia_mau.basic', name: "Lật Đất Hất Người", description: "Quỳ xuống ấn hai tay vào đất, phiến đất dưới chân một địch lật lên hất địch bay lộn.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'hau_tho_dia_mau.skill', name: "Đòn Hậu", description: "Alias hiển thị của đòn thường, Hậu Thổ Địa Mẫu không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'hau_tho_dia_mau.ultimate', name: "Tuyệt Kỹ Hậu", description: "Địa mẫu ngồi xuống, hai tay ôm lấy mặt đất, đất rung chuyển dữ dội; tạo khiên 5% máu tối đa cho đồng đội trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"shield","who":"allies","pctMaxHp":0.05,"turns":2}], cost: 60, cooldown: 0 })
  })
});
