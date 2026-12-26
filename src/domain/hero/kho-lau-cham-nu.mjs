// Khô Lâu Chẩm Nữ — Pháp sư (gây ngủ) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/kho-lau-cham-nu/hero.json; rules live in splus-mechanics AUTHORED_HIT.kho_lau_cham_nu.
export const KHO_LAU_CHAM_NU_KIT = Object.freeze({
  id: 'hero_splus_kho_lau_cham_nu',
  key: 'kho_lau_cham_nu',
  passive: Object.freeze({ name: "Thiên Phú Khô" }),
  basic: Object.freeze({ name: "Đòn Khô", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Khô", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const KHO_LAU_CHAM_NU_HERO = Object.freeze({
  id: 'hero_splus_kho_lau_cham_nu', key: 'kho_lau_cham_nu', number: null, catalogKind: 'authored-extra',
  name: "Khô Lâu Chẩm Nữ", fullName: "Khô Lâu Chẩm Nữ — Pháp sư (gây ngủ)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'kho-lau-cham-nu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Khô Lâu Chẩm Nữ, tướng hệ Thổ giữ vai trò pháp sư (gây ngủ) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Khô Lâu Chẩm Nữ đã sẵn sàng.", ultimate: "Khô Lâu Chẩm Nữ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/kho-lau-cham-nu/portrait-0f9cbf32.webp' }),
  iconId: 'splus.kho_lau_cham_nu.ultimate', passiveName: "Thiên Phú Khô",
  passive: Object.freeze({ id: 'kho_lau_cham_nu.passive', name: "Thiên Phú Khô", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'kho_lau_cham_nu.basic', name: "Đánh Gối Tới Tấp", description: "Chạy tới vung gối đánh trái, đánh phải, đánh trái rồi một cú thật mạnh, bông bay tung; gây ngủ cho mục tiêu trong 1 lượt (25% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'kho_lau_cham_nu.skill', name: "Đòn Khô", description: "Alias hiển thị của đòn thường, Khô Lâu Chẩm Nữ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'kho_lau_cham_nu.ultimate', name: "Tuyệt Kỹ Khô", description: "Bộc phát tuyệt kỹ; gây ngủ cho mục tiêu trong 1 lượt (50% xác suất).", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"sleep","turns":1,"chance":0.5}], cost: 60, cooldown: 0 })
  })
});
