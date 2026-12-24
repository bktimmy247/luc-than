// Thiết Thi Ma Quân — Hộ vệ (Thần Ma) (scaffold 2026-11-22, scripts/hero/scaffold.mjs). Presentation lives in
// Owner 21/12/2026 ("tank thì phải trâu máu hoặc trâu giáp"): the Kim SSR tank, armour-heavy (trâu giáp).
// assets/characters/thiet-thi-ma-quan/hero.json; rules live in splus-mechanics AUTHORED_HIT.thiet_thi_ma_quan.
export const THIET_THI_MA_QUAN_KIT = Object.freeze({
  id: 'hero_splus_thiet_thi_ma_quan',
  key: 'thiet_thi_ma_quan',
  passive: Object.freeze({ name: "Thiên Phú Thiết" }),
  basic: Object.freeze({ name: "Đòn Thiết", cost: 0, hits: 1, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Thiết", cost: 60, hits: 1, target: 'enemy_all', multiplier: 1, taunt: 1, armorUp: 0.3, shieldPctMaxHp: 0.15, turns: 2 })
});

export const THIET_THI_MA_QUAN_HERO = Object.freeze({
  id: 'hero_splus_thiet_thi_ma_quan', key: 'thiet_thi_ma_quan', number: null, catalogKind: 'authored-extra',
  name: "Thiết Thi Ma Quân", fullName: "Thiết Thi Ma Quân — Hộ vệ (Thần Ma)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'thiet-thi-ma-quan/2026-11-22-scaffold', gender: "", age: "",
  introduction: "Thiết Thi Ma Quân, tướng hệ Kim giữ vai trò hộ vệ (thần ma) trong đội hình An Bá Đạo: thân thây ma bọc thép đứng chắn trước đồng đội.",
  voice: Object.freeze({ lobby: "Thiết Thi Ma Quân đã sẵn sàng.", ultimate: "Thiết Thi Ma Quân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thiet-thi-ma-quan/portrait-cf57069a.webp' }),
  iconId: 'splus.thiet_thi_ma_quan.ultimate', passiveName: "Thiên Phú Thiết",
  passive: Object.freeze({ id: 'thiet_thi_ma_quan.passive', name: "Thiên Phú Thiết", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân. Giáp thây ma giảm 15% mọi sát thương nhận vào.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5},{"when":"always","do":"stat","stat":"mitigation","value":0.15}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thiet_thi_ma_quan.basic', name: "Quỷ Thủ Bóp Nát", description: "Gọi bàn tay ma trồi lên từ khe đất, chụp lấy một địch rồi bóp nát: 90% Công; chảy máu 15% công mỗi lượt cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thiet_thi_ma_quan.skill', name: "Đòn Thiết", description: "Alias hiển thị của đòn thường, Thiết Thi Ma Quân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thiet_thi_ma_quan.ultimate', name: "Tuyệt Kỹ Thiết", description: "Ma quân cắm kiếm, gầm lên, đội quân thây ma sau lưng đứng dậy: 100% Công lên toàn bộ địch, giảm giáp 20% và khiêu khích mọi địch trúng đòn 1 lượt. Bản thân +30% Giáp và khiên 15% máu tối đa trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
