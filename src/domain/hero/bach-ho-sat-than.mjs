// Bạch Hổ Sát Thần — Đột kích (Thần Ma) (scaffold 2026-11-24, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/bach-ho-sat-than/hero.json; rules live in splus-mechanics AUTHORED_HIT.bach_ho_sat_than.
export const BACH_HO_SAT_THAN_KIT = Object.freeze({
  id: 'hero_splus_bach_ho_sat_than',
  key: 'bach_ho_sat_than',
  passive: Object.freeze({ name: "Thiên Phú Bạch" }),
  basic: Object.freeze({ name: "Đòn Bạch", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Bạch", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const BACH_HO_SAT_THAN_HERO = Object.freeze({
  id: 'hero_splus_bach_ho_sat_than', key: 'bach_ho_sat_than', number: null, catalogKind: 'authored-extra',
  name: "Bạch Hổ Sát Thần", fullName: "Bạch Hổ Sát Thần — Đột kích (Thần Ma)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'bach-ho-sat-than/2026-11-24-scaffold', gender: "", age: "",
  introduction: "Bạch Hổ Sát Thần, tướng hệ Kim giữ vai trò đột kích (thần ma) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Bạch Hổ Sát Thần đã sẵn sàng.", ultimate: "Bạch Hổ Sát Thần tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bach-ho-sat-than/portrait-249e4786.webp' }),
  iconId: 'splus.bach_ho_sat_than.ultimate', passiveName: "Thiên Phú Bạch",
  passive: Object.freeze({ id: 'bach_ho_sat_than.passive', name: "Thiên Phú Bạch", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bach_ho_sat_than.basic', name: "Hổ Nha Khép Hàm", description: "Rình mồi, nhập hồn hổ lao tới cào hai vuốt rồi khép hàm nanh khổng lồ lên một địch.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bach_ho_sat_than.skill', name: "Đòn Bạch", description: "Alias hiển thị của đòn thường, Bạch Hổ Sát Thần không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bach_ho_sat_than.ultimate', name: "Tuyệt Kỹ Bạch", description: "Sát thần hóa hổ trắng khổng lồ, gầm thét làm rung chuyển; cộng 15 nộ của bản thân.", target: '1 địch',
      effects: [{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
