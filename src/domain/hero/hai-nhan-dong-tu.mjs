// Hải Nhãn Đồng Tử — Hỗ trợ (hút nộ) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/hai-nhan-dong-tu/hero.json; rules live in splus-mechanics AUTHORED_HIT.hai_nhan_dong_tu.
export const HAI_NHAN_DONG_TU_KIT = Object.freeze({
  id: 'hero_splus_hai_nhan_dong_tu',
  key: 'hai_nhan_dong_tu',
  passive: Object.freeze({ name: "Thiên Phú Hải" }),
  basic: Object.freeze({ name: "Đòn Hải", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Hải", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const HAI_NHAN_DONG_TU_HERO = Object.freeze({
  id: 'hero_splus_hai_nhan_dong_tu', key: 'hai_nhan_dong_tu', number: null, catalogKind: 'authored-extra',
  name: "Hải Nhãn Đồng Tử", fullName: "Hải Nhãn Đồng Tử — Hỗ trợ (hút nộ)", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'support',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'hai-nhan-dong-tu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Hải Nhãn Đồng Tử, tướng hệ Thủy giữ vai trò hỗ trợ (hút nộ) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Hải Nhãn Đồng Tử đã sẵn sàng.", ultimate: "Hải Nhãn Đồng Tử tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/hai-nhan-dong-tu/portrait-87a63879.webp' }),
  iconId: 'splus.hai_nhan_dong_tu.ultimate', passiveName: "Thiên Phú Hải",
  passive: Object.freeze({ id: 'hai_nhan_dong_tu.passive', name: "Thiên Phú Hải", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'hai_nhan_dong_tu.basic', name: "Xoáy Nước Nhấn Chìm", description: "Đứng xa nhìn chằm chằm, xoáy nước mở dưới chân cuốn một địch chìm dần rồi phun vọt lên; rút 10 nộ của mục tiêu.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'hai_nhan_dong_tu.skill', name: "Đòn Hải", description: "Alias hiển thị của đòn thường, Hải Nhãn Đồng Tử không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'hai_nhan_dong_tu.ultimate', name: "Tuyệt Kỹ Hải", description: "Cậu bé chắp hai tay, con mắt biển phát sáng rực rồi dang tay rộng; rút 10 nộ của toàn bộ địch, cộng 8 nộ của đồng đội.", target: 'Toàn bộ địch',
      effects: [{"do":"energy","who":"enemies","value":-10},{"do":"energy","who":"allies","value":8}], cost: 60, cooldown: 0 })
  })
});
