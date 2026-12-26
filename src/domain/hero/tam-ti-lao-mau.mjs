// Tàm Ti Lão Mẫu — Hỗ trợ (trói) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/tam-ti-lao-mau/hero.json; rules live in splus-mechanics AUTHORED_HIT.tam_ti_lao_mau.
export const TAM_TI_LAO_MAU_KIT = Object.freeze({
  id: 'hero_splus_tam_ti_lao_mau',
  key: 'tam_ti_lao_mau',
  passive: Object.freeze({ name: "Thiên Phú Tàm" }),
  basic: Object.freeze({ name: "Đòn Tàm", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Tàm", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const TAM_TI_LAO_MAU_HERO = Object.freeze({
  id: 'hero_splus_tam_ti_lao_mau', key: 'tam_ti_lao_mau', number: null, catalogKind: 'authored-extra',
  name: "Tàm Ti Lão Mẫu", fullName: "Tàm Ti Lão Mẫu — Hỗ trợ (trói)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'support',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'tam-ti-lao-mau/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Tàm Ti Lão Mẫu, tướng hệ Mộc giữ vai trò hỗ trợ (trói) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Tàm Ti Lão Mẫu đã sẵn sàng.", ultimate: "Tàm Ti Lão Mẫu tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/tam-ti-lao-mau/portrait-a3f68768.webp' }),
  iconId: 'splus.tam_ti_lao_mau.ultimate', passiveName: "Thiên Phú Tàm",
  passive: Object.freeze({ id: 'tam_ti_lao_mau.passive', name: "Thiên Phú Tàm", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'tam_ti_lao_mau.basic', name: "Kéo Tơ Quay Vụ", description: "Phóng tơ quấn quanh một địch rồi giật mạnh cho địch quay tít như con vụ; trói chân cho mục tiêu trong 1 lượt (30% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'tam_ti_lao_mau.skill', name: "Đòn Tàm", description: "Alias hiển thị của đòn thường, Tàm Ti Lão Mẫu không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'tam_ti_lao_mau.ultimate', name: "Tuyệt Kỹ Tàm", description: "Bà lão bay lơ lửng, sáu tay nâng kén tằm phát sáng lên cao rồi cùng đẩy mạnh về bên phải; trói chân cho mục tiêu trong 2 lượt (50% xác suất).", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"root","turns":2,"chance":0.5}], cost: 60, cooldown: 0 })
  })
});
