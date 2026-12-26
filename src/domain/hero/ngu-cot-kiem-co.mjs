// Ngư Cốt Kiếm Cơ — Đấu sĩ (xử trảm) (scaffold 2026-11-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/ngu-cot-kiem-co/hero.json; rules live in splus-mechanics AUTHORED_HIT.ngu_cot_kiem_co.
export const NGU_COT_KIEM_CO_KIT = Object.freeze({
  id: 'hero_splus_ngu_cot_kiem_co',
  key: 'ngu_cot_kiem_co',
  passive: Object.freeze({ name: "Thiên Phú Ngư" }),
  basic: Object.freeze({ name: "Đòn Ngư", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Vạn Ngư Toái Cốt", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const NGU_COT_KIEM_CO_HERO = Object.freeze({
  id: 'hero_splus_ngu_cot_kiem_co', key: 'ngu_cot_kiem_co', number: null, catalogKind: 'authored-extra',
  name: "Ngư Cốt Kiếm Cơ", fullName: "Ngư Cốt Kiếm Cơ — Đấu sĩ (xử trảm)", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'ngu-cot-kiem-co/2026-11-21-scaffold', gender: "", age: "",
  introduction: "Ngư Cốt Kiếm Cơ, tướng hệ Thủy giữ vai trò đấu sĩ (xử trảm) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Ngư Cốt Kiếm Cơ đã sẵn sàng.", ultimate: "Ngư Cốt Kiếm Cơ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/ngu-cot-kiem-co/portrait-d6115dee.webp' }),
  iconId: 'splus.ngu_cot_kiem_co.ultimate', passiveName: "Thiên Phú Ngư",
  passive: Object.freeze({ id: 'ngu_cot_kiem_co.passive', name: "Thiên Phú Ngư", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'ngu_cot_kiem_co.basic', name: "Bốn Nhịp Đâm Liên Hồi", description: "Lướt tới sát, đâm ba nhát nhanh, rút người lại rồi đâm một nhát sâu; chảy máu 15% công mỗi lượt cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'ngu_cot_kiem_co.skill', name: "Đòn Ngư", description: "Alias hiển thị của đòn thường, Ngư Cốt Kiếm Cơ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'ngu_cot_kiem_co.ultimate', name: "Vạn Ngư Toái Cốt", description: "Kiếm cơ nhốt địch vào bong bóng nước, gọi bầy cá xương lao vào xâu xé rồi bổ kiếm cho bong bóng vỡ tung; kết liễu kẻ dưới 22% máu.", target: '1 địch',
      effects: [{"do":"execute","belowHp":0.22}], cost: 60, cooldown: 0 })
  })
});
