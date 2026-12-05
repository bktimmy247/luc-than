// Triều Cốt Bà Bóng — Pháp sư (đổi vị trí) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/trieu-cot-ba-bong/hero.json; rules live in splus-mechanics AUTHORED_HIT.trieu_cot_ba_bong.
export const TRIEU_COT_BA_BONG_KIT = Object.freeze({
  id: 'hero_splus_trieu_cot_ba_bong',
  key: 'trieu_cot_ba_bong',
  passive: Object.freeze({ name: "Thiên Phú Triều" }),
  basic: Object.freeze({ name: "Đòn Triều", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Triều", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const TRIEU_COT_BA_BONG_HERO = Object.freeze({
  id: 'hero_splus_trieu_cot_ba_bong', key: 'trieu_cot_ba_bong', number: null, catalogKind: 'authored-extra',
  name: "Triều Cốt Bà Bóng", fullName: "Triều Cốt Bà Bóng — Pháp sư (đổi vị trí)", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'trieu-cot-ba-bong/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Triều Cốt Bà Bóng, tướng hệ Thủy giữ vai trò pháp sư (đổi vị trí) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Triều Cốt Bà Bóng đã sẵn sàng.", ultimate: "Triều Cốt Bà Bóng tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/trieu-cot-ba-bong/portrait-ac7939da.webp' }),
  iconId: 'splus.trieu_cot_ba_bong.ultimate', passiveName: "Thiên Phú Triều",
  passive: Object.freeze({ id: 'trieu_cot_ba_bong.passive', name: "Thiên Phú Triều", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'trieu_cot_ba_bong.basic', name: "Đòn Triều", description: "Bà bóng lắc gậy xương cá, quét gậy ngang về bên phải; hỗn loạn cho mục tiêu trong 1 lượt (25% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'trieu_cot_ba_bong.skill', name: "Đòn Triều", description: "Alias hiển thị của đòn thường, Triều Cốt Bà Bóng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'trieu_cot_ba_bong.ultimate', name: "Tuyệt Kỹ Triều", description: "Bà bóng giơ cao gậy, miệng niệm chú, thân người lắc lư như lên đồng; hỗn loạn cho mục tiêu trong 1 lượt (45% xác suất), giảm tốc 20% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"confusion","turns":1,"chance":0.45},{"do":"status","who":"target","status":"speedDown","value":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
