// Kính Hồ Yêu — Pháp sư (mê hoặc) (scaffold 2026-11-19, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/kinh-ho-yeu/hero.json; rules live in splus-mechanics AUTHORED_HIT.kinh_ho_yeu.
export const KINH_HO_YEU_KIT = Object.freeze({
  id: 'hero_splus_kinh_ho_yeu',
  key: 'kinh_ho_yeu',
  passive: Object.freeze({ name: "Thiên Phú Kính" }),
  basic: Object.freeze({ name: "Đòn Kính", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Kính", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const KINH_HO_YEU_HERO = Object.freeze({
  id: 'hero_splus_kinh_ho_yeu', key: 'kinh_ho_yeu', number: null, catalogKind: 'authored-extra',
  name: "Kính Hồ Yêu", fullName: "Kính Hồ Yêu — Pháp sư (mê hoặc)", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'kinh-ho-yeu/2026-11-19-scaffold', gender: "", age: "",
  introduction: "Kính Hồ Yêu, tướng hệ Thủy giữ vai trò pháp sư (mê hoặc) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Kính Hồ Yêu đã sẵn sàng.", ultimate: "Kính Hồ Yêu tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/kinh-ho-yeu/portrait-418b4d48.webp' }),
  iconId: 'splus.kinh_ho_yeu.ultimate', passiveName: "Thiên Phú Kính",
  passive: Object.freeze({ id: 'kinh_ho_yeu.passive', name: "Thiên Phú Kính", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'kinh_ho_yeu.basic', name: "Trượt Gương Quét Chân", description: "Ngả người trượt trên mặt gương luồn dưới chân làm một địch lộn nhào ngã; hỗn loạn cho mục tiêu trong 1 lượt (25% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'kinh_ho_yeu.skill', name: "Đòn Kính", description: "Alias hiển thị của đòn thường, Kính Hồ Yêu không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'kinh_ho_yeu.ultimate', name: "Tuyệt Kỹ Kính", description: "Bộc phát tuyệt kỹ; hỗn loạn cho mục tiêu trong 1 lượt (45% xác suất).", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"confusion","turns":1,"chance":0.45}], cost: 60, cooldown: 0 })
  })
});
