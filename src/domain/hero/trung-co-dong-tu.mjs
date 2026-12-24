// Trùng Cổ Đồng Tử — Pháp sư (nguyền) (scaffold 2026-11-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/trung-co-dong-tu/hero.json; rules live in splus-mechanics AUTHORED_HIT.trung_co_dong_tu.
export const TRUNG_CO_DONG_TU_KIT = Object.freeze({
  id: 'hero_splus_trung_co_dong_tu',
  key: 'trung_co_dong_tu',
  passive: Object.freeze({ name: "Thiên Phú Trùng" }),
  basic: Object.freeze({ name: "Đòn Trùng", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Vạn Cổ Kết Kén", cost: 60, hits: 2, target: 'aoe_enemy', multiplier: 2 })
});

export const TRUNG_CO_DONG_TU_HERO = Object.freeze({
  id: 'hero_splus_trung_co_dong_tu', key: 'trung_co_dong_tu', number: null, catalogKind: 'authored-extra',
  name: "Trùng Cổ Đồng Tử", fullName: "Trùng Cổ Đồng Tử — Pháp sư (nguyền)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'trung-co-dong-tu/2026-11-21-scaffold', gender: "", age: "",
  introduction: "Trùng Cổ Đồng Tử, tướng hệ Mộc giữ vai trò pháp sư (nguyền) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Trùng Cổ Đồng Tử đã sẵn sàng.", ultimate: "Trùng Cổ Đồng Tử tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/trung-co-dong-tu/portrait-ff2cd138.webp' }),
  iconId: 'splus.trung_co_dong_tu.ultimate', passiveName: "Thiên Phú Trùng",
  passive: Object.freeze({ id: 'trung_co_dong_tu.passive', name: "Thiên Phú Trùng", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'trung_co_dong_tu.basic', name: "Bầy Cổ Tụ Vương", description: "Thả bầy cổ trùng tụ thành bọ sừng, húc tung một địch; giảm công 10% cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'trung_co_dong_tu.skill', name: "Đòn Trùng", description: "Alias hiển thị của đòn thường, Trùng Cổ Đồng Tử không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'trung_co_dong_tu.ultimate', name: "Vạn Cổ Kết Kén", description: "Cậu bé mở lồng gọi sông bọ cánh cứng tràn qua, quấn địch trong kén tơ phát sáng rồi kén nổ tung ra đàn bọ; câm lặng cho mục tiêu trong 1 lượt (40% xác suất), giảm hồi máu 30% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"silence","turns":1,"chance":0.4},{"do":"status","who":"target","status":"healDown","value":0.3,"turns":2}], cost: 60, cooldown: 0 })
  })
});
