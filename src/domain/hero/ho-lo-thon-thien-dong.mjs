// Hồ Lô Thôn Thiên Đồng — Pháp sư (hút sát thương) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/ho-lo-thon-thien-dong/hero.json; rules live in splus-mechanics AUTHORED_HIT.ho_lo_thon_thien_dong.
export const HO_LO_THON_THIEN_DONG_KIT = Object.freeze({
  id: 'hero_splus_ho_lo_thon_thien_dong',
  key: 'ho_lo_thon_thien_dong',
  passive: Object.freeze({ name: "Thiên Phú Hồ" }),
  basic: Object.freeze({ name: "Đòn Hồ", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Hồ Lô Thôn Thiên", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const HO_LO_THON_THIEN_DONG_HERO = Object.freeze({
  id: 'hero_splus_ho_lo_thon_thien_dong', key: 'ho_lo_thon_thien_dong', number: null, catalogKind: 'authored-extra',
  name: "Hồ Lô Thôn Thiên Đồng", fullName: "Hồ Lô Thôn Thiên Đồng — Pháp sư (hút sát thương)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'ho-lo-thon-thien-dong/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Hồ Lô Thôn Thiên Đồng, tướng hệ Thổ giữ vai trò pháp sư (hút sát thương) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Hồ Lô Thôn Thiên Đồng đã sẵn sàng.", ultimate: "Hồ Lô Thôn Thiên Đồng tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/ho-lo-thon-thien-dong/portrait-f2fe12f0.webp' }),
  iconId: 'splus.ho_lo_thon_thien_dong.ultimate', passiveName: "Thiên Phú Hồ",
  passive: Object.freeze({ id: 'ho_lo_thon_thien_dong.passive', name: "Thiên Phú Hồ", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'ho_lo_thon_thien_dong.basic', name: "Vung Hồ Lô Đánh Bay", description: "Chạy tới lấy đà vung hồ lô như gậy bóng chày, đánh một địch bay vút lên trời rồi rơi xuống.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'ho_lo_thon_thien_dong.skill', name: "Đòn Hồ", description: "Alias hiển thị của đòn thường, Hồ Lô Thôn Thiên Đồng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'ho_lo_thon_thien_dong.ultimate', name: "Hồ Lô Thôn Thiên", description: "Cậu bé gọi hồ lô khổng lồ hút cả đội địch vào bụng, đậy nắp lắc mạnh rồi dốc ngược trút tất cả xuống đất; cộng 15 nộ của bản thân.", target: 'Toàn bộ địch',
      effects: [{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
