// Bách Túc Miêu Nương - Roi Rết Phệ Huyết (mẫu chủ dự án chọn 27/12/2026). Presentation lives in
// assets/characters/bach-tuc/hero.json; rules live in splus-mechanics AUTHORED_HIT.bach_tuc.
export const BACH_TUC_KIT = Object.freeze({
  id: 'hero_splus_bach_tuc',
  key: 'bach_tuc',
  passive: Object.freeze({ name: "Phệ Huyết Cổ" }),
  basic: Object.freeze({ name: "Thiết Tiên Phệ Cốt", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Bách Túc Tỏa Hồn", cost: 60, hits: 2, target: 'aoe_enemy', multiplier: 1.5 })
});

export const BACH_TUC_HERO = Object.freeze({
  id: 'hero_splus_bach_tuc', key: 'bach_tuc', number: null, catalogKind: 'authored-extra',
  name: "Bách Túc Miêu Nương", fullName: "Bách Túc Miêu Nương - Roi Rết Phệ Huyết", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'striker',
  recommendedSlots: [3,4,5], weapon: "Roi kiếm con rết",
  profileVersion: 'bach-tuc/2026-12-27', gender: "Nữ", age: "Thanh niên",
  introduction: "Thánh nữ dùng cổ trong bản người Miêu, đội mũ sừng bạc, nuôi một con rết trăm chân làm roi. Ai trúng cổ của nàng thì thuốc hay cũng thành thuốc độc.",
  voice: Object.freeze({ lobby: "Con cổ của ta kén ăn lắm! Nhưng ngươi càng hồi máu, nó lại càng no bụng!", ultimate: "Trăm chân, siết!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bach-tuc/portrait-f868492f.webp' }),
  iconId: 'splus.bach_tuc.ultimate', passiveName: "Phệ Huyết Cổ",
  passive: Object.freeze({ id: 'bach_tuc.passive', name: "Phệ Huyết Cổ", target: 'Bản thân',
    description: "Địch đang mang Phệ Huyết Cổ mà được hồi máu thì không hồi được, còn mất máu bằng 50% lượng hồi. Mỗi lần mất không quá 6% máu tối đa và không tự làm địch gục.",
    effects: ["Phệ Huyết Cổ"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bach_tuc.basic', name: "Thiết Tiên Phệ Cốt", description: "Bước tới, vung roi kiếm con rết một vòng rồi quất thẳng, gây 110% Công lên địch đối diện và cấy 1 tầng Phệ Huyết Cổ. Mỗi tầng mất 25% Công mỗi hiệp, kéo dài 2 hiệp, tối đa 3 tầng.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bach_tuc.skill', name: "Thiết Tiên Phệ Cốt", description: "Alias hiển thị của đòn thường, Bách Túc Miêu Nương không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bach_tuc.ultimate', name: "Bách Túc Tỏa Hồn", description: "Roi hóa rết khổng lồ quấn siết cả đội địch, gây 40% Công và cấy 1 tầng Phệ Huyết Cổ, rồi giật mạnh gây 110% Công, mọi tầng cổ trên người địch nổ hết phần độc còn lại.", target: 'Toàn bộ địch',
      effects: ["150% sát thương"], cost: 60, cooldown: 0 })
  })
});
