// Thanh Đế Xuân Thần — Hồi máu (Thần Ma) (scaffold 2026-11-22, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/thanh-de-xuan-than/hero.json; rules live in splus-mechanics AUTHORED_HIT.thanh_de_xuan_than.
export const THANH_DE_XUAN_THAN_KIT = Object.freeze({
  id: 'hero_splus_thanh_de_xuan_than',
  key: 'thanh_de_xuan_than',
  passive: Object.freeze({ name: "Thiên Phú Thanh" }),
  basic: Object.freeze({ name: "Đòn Thanh", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Thanh", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const THANH_DE_XUAN_THAN_HERO = Object.freeze({
  id: 'hero_splus_thanh_de_xuan_than', key: 'thanh_de_xuan_than', number: null, catalogKind: 'authored-extra',
  name: "Thanh Đế Xuân Thần", fullName: "Thanh Đế Xuân Thần — Hồi máu (Thần Ma)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'thanh-de-xuan-than/2026-11-22-scaffold', gender: "", age: "",
  introduction: "Thanh Đế Xuân Thần, tướng hệ Mộc giữ vai trò hồi máu (thần ma) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Thanh Đế Xuân Thần đã sẵn sàng.", ultimate: "Thanh Đế Xuân Thần tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thanh-de-xuan-than/portrait-b7592b7c.webp' }),
  iconId: 'splus.thanh_de_xuan_than.ultimate', passiveName: "Thiên Phú Thanh",
  passive: Object.freeze({ id: 'thanh_de_xuan_than.passive', name: "Thiên Phú Thanh", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thanh_de_xuan_than.basic', name: "Gõ Trượng Vũ Khúc Hoa", description: "Đứng xa gõ trượng hai nhịp, vòng hoa nhấc một địch xoay múa rồi vung trượng quật xuống; hồi máu đồng đội ít máu nhất bằng 40% công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thanh_de_xuan_than.skill', name: "Đòn Thanh", description: "Alias hiển thị của đòn thường, Thanh Đế Xuân Thần không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thanh_de_xuan_than.ultimate', name: "Tuyệt Kỹ Thanh", description: "Xuân thần dang hai tay, muôn hoa nở rộ quanh người, ngẩng mặt đón nắng; hồi máu đồng đội bằng 60% công.", target: 'Toàn bộ địch',
      effects: [{"do":"heal","who":"allies","pctAtk":0.6}], cost: 60, cooldown: 0 })
  })
});
