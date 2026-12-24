// Đằng Phát Yêu Cơ — Pháp sư (độc) (scaffold 2026-11-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/dang-phat-yeu-co/hero.json; rules live in splus-mechanics AUTHORED_HIT.dang_phat_yeu_co.
export const DANG_PHAT_YEU_CO_KIT = Object.freeze({
  id: 'hero_splus_dang_phat_yeu_co',
  key: 'dang_phat_yeu_co',
  passive: Object.freeze({ name: "Thiên Phú Đằng" }),
  basic: Object.freeze({ name: "Đòn Đằng", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Đằng", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const DANG_PHAT_YEU_CO_HERO = Object.freeze({
  id: 'hero_splus_dang_phat_yeu_co', key: 'dang_phat_yeu_co', number: null, catalogKind: 'authored-extra',
  name: "Đằng Phát Yêu Cơ", fullName: "Đằng Phát Yêu Cơ — Pháp sư (độc)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'dang-phat-yeu-co/2026-11-21-scaffold', gender: "", age: "",
  introduction: "Đằng Phát Yêu Cơ, tướng hệ Mộc giữ vai trò pháp sư (độc) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Đằng Phát Yêu Cơ đã sẵn sàng.", ultimate: "Đằng Phát Yêu Cơ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/dang-phat-yeu-co/portrait-fc82817c.webp' }),
  iconId: 'splus.dang_phat_yeu_co.ultimate', passiveName: "Thiên Phú Đằng",
  passive: Object.freeze({ id: 'dang_phat_yeu_co.passive', name: "Thiên Phú Đằng", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'dang_phat_yeu_co.basic', name: "Níu Tóc Bay Đạp", description: "Quăng bím tóc níu lấy một địch, kéo mình bay vút tới đạp hai chân rồi lộn người đáp đất.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'dang_phat_yeu_co.skill', name: "Đòn Đằng", description: "Alias hiển thị của đòn thường, Đằng Phát Yêu Cơ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'dang_phat_yeu_co.ultimate', name: "Tuyệt Kỹ Đằng", description: "Yêu cơ để mái tóc dài tung bay như rắn, ngửa mặt cười, hai tay vẫy mời; cộng 15 nộ của bản thân.", target: 'Toàn bộ địch',
      effects: [{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
