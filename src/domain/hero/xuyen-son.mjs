// Xuyên Sơn (tạo hình chủ dự án duyệt 31/12/2026). Presentation lives in
// assets/characters/xuyen-son/hero.json; rules live in splus-mechanics AUTHORED_HIT.xuyen_son.
export const XUYEN_SON_KIT = Object.freeze({
  id: 'hero_splus_xuyen_son',
  key: 'xuyen_son',
  passive: Object.freeze({ name: "Dưới Chân Là Hang" }),
  basic: Object.freeze({ name: "Trồi Sau Lưng", cost: 0, hits: 1, target: 'enemy', multiplier: 1.2 }),
  ultimate: Object.freeze({ name: "Rỗng Ruột Núi", cost: 60, hits: 7, target: 'aoe', multiplier: 1.6 })
});

export const XUYEN_SON_HERO = Object.freeze({
  id: 'hero_splus_xuyen_son', key: 'xuyen_son', number: null, catalogKind: 'authored-extra',
  name: "Xuyên Sơn", fullName: "Xuyên Sơn", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'assassin',
  recommendedSlots: [3,4,5], weapon: "Vuốt đào đất",
  profileVersion: 'xuyen-son/2027-01-01', gender: "Nữ", age: "Thanh niên",
  introduction: "Nữ thợ mỏ khoác giáp tê tê, đi dưới đất nhanh hơn người ta đi trên đường. Ai đứng yên quá lâu, nền dưới chân sẽ rỗng lúc nào không hay.",
  voice: Object.freeze({ lobby: "Đất dưới chân ngươi ấy à? Ta đào rỗng từ hôm qua rồi.", ultimate: "Xuống đây với ta!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/xuyen-son/portrait-7a1b5f07.webp' }),
  iconId: 'splus.xuyen_son.ultimate', passiveName: "Dưới Chân Là Hang",
  passive: Object.freeze({ id: 'xuyen_son.passive', name: "Dưới Chân Là Hang", target: 'Bản thân',
    description: "Kẻ trúng vuốt của Xuyên Sơn bị [Sụt Hố] 2 hiệp: giảm 15% tốc độ. Mọi nhát vuốt của nàng vào kẻ đang Sụt Hố chắc chắn chí mạng.",
    effects: ["Dưới Chân Là Hang"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'xuyen_son.basic', name: "Trồi Sau Lưng", description: "Chui xuống đất, trồi lên ngay sau lưng địch hàng sau có % máu thấp nhất rồi chém một nhát, gây 120% Công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'xuyen_son.skill', name: "Trồi Sau Lưng", description: "Alias hiển thị của đòn thường, Xuyên Sơn không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'xuyen_son.ultimate', name: "Rỗng Ruột Núi", description: "Đào rỗng nền dưới chân cả đội địch cho chúng sụp kẹt ngang ngực, trồi lên từng hố chém từng kẻ 90% Công, rồi giáng vuốt phá tung cả hố, mỗi địch chịu thêm 70% Công.", target: 'Toàn bộ địch',
      effects: ["160% sát thương"], cost: 60, cooldown: 0 })
  })
});
