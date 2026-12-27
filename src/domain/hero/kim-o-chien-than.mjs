// Kim Ô Chiến Thần — Đột kích (Thần Ma) (scaffold 2026-11-22, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/kim-o-chien-than/hero.json; rules live in splus-mechanics AUTHORED_HIT.kim_o_chien_than.
export const KIM_O_CHIEN_THAN_KIT = Object.freeze({
  id: 'hero_splus_kim_o_chien_than',
  key: 'kim_o_chien_than',
  passive: Object.freeze({ name: "Thiên Phú Kim" }),
  basic: Object.freeze({ name: "Đòn Kim", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Kim", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const KIM_O_CHIEN_THAN_HERO = Object.freeze({
  id: 'hero_splus_kim_o_chien_than', key: 'kim_o_chien_than', number: null, catalogKind: 'authored-extra',
  name: "Kim Ô Chiến Thần", fullName: "Kim Ô Chiến Thần — Đột kích (Thần Ma)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'kim-o-chien-than/2026-11-22-scaffold', gender: "", age: "",
  introduction: "Kim Ô Chiến Thần, tướng hệ Hỏa giữ vai trò đột kích (thần ma) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Kim Ô Chiến Thần đã sẵn sàng.", ultimate: "Kim Ô Chiến Thần tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/kim-o-chien-than/portrait-a37b0bb9.webp' }),
  iconId: 'splus.kim_o_chien_than.ultimate', passiveName: "Thiên Phú Kim",
  passive: Object.freeze({ id: 'kim_o_chien_than.passive', name: "Thiên Phú Kim", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'kim_o_chien_than.basic', name: "Dấu Chân Mặt Trời", description: "Chạy một vòng quanh địch để lại dấu chân cháy sáng, dậm một cái cho cả vòng bùng lửa.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'kim_o_chien_than.skill', name: "Đòn Kim", description: "Alias hiển thị của đòn thường, Kim Ô Chiến Thần không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'kim_o_chien_than.ultimate', name: "Tuyệt Kỹ Kim", description: "Chiến thần bay vút lên trời, cánh lửa sau lưng xòe rộng che kín bầu trời; cộng 15 nộ của bản thân.", target: '1 địch',
      effects: [{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
