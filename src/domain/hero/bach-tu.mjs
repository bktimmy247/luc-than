// Bạch Từ (tạo hình chủ dự án duyệt 01/01/2027). Presentation lives in
// assets/characters/bach-tu/hero.json; rules live in splus-mechanics AUTHORED_HIT.bach_tu.
export const BACH_TU_KIT = Object.freeze({
  id: 'hero_splus_bach_tu',
  key: 'bach_tu',
  passive: Object.freeze({ name: "Vết Nứt Vá Vàng" }),
  basic: Object.freeze({ name: "Cánh Tay Sứ", cost: 0, hits: 1, target: 'enemy', multiplier: 1.05 }),
  ultimate: Object.freeze({ name: "Nghìn Mảnh Một Thân", cost: 60, hits: 4, target: 'aoe', multiplier: 1.45 })
});

export const BACH_TU_HERO = Object.freeze({
  id: 'hero_splus_bach_tu', key: 'bach_tu', number: null, catalogKind: 'authored-extra',
  name: "Bạch Từ", fullName: "Bạch Từ", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "Cánh tay sứ",
  profileVersion: 'bach-tu/2027-01-01', gender: "Nữ", age: "Thanh niên",
  introduction: "Nữ đấu sĩ bằng sứ men lam sống dậy. Cứ vỡ là vá bằng vàng, mà vết vá nào cũng cứng hơn chỗ cũ.",
  voice: Object.freeze({ lobby: "Đánh vỡ ta đi. Lần nào ráp lại ta cũng đắt giá hơn.", ultimate: "Vỡ cho các ngươi xem!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bach-tu/portrait-5aa8c95e.webp' }),
  iconId: 'splus.bach_tu.ultimate', passiveName: "Vết Nứt Vá Vàng",
  passive: Object.freeze({ id: 'bach_tu.passive', name: "Vết Nứt Vá Vàng", target: 'Bản thân',
    description: "Cứ mất 18% máu tối đa, thân sứ thêm một [Vá Vàng] (tối đa 4, giữ tới hết trận), mỗi vết tăng 8% Công.",
    effects: ["Vết Nứt Vá Vàng"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bach_tu.basic', name: "Cánh Tay Sứ", description: "Chém địch đối diện bằng cánh tay sứ, gây 105% Công, cộng 10% Công cho mỗi [Vá Vàng] vì mảnh sứ vỡ găm theo.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bach_tu.skill', name: "Cánh Tay Sứ", description: "Alias hiển thị của đòn thường, Bạch Từ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bach_tu.ultimate', name: "Nghìn Mảnh Một Thân", description: "Tự đập vỡ mình, nghìn mảnh sứ xoáy ba vòng xuyên cả đội địch rồi ráp lại thành người và tung cú đấm nổ tung mảnh sứ, tổng 145% Công lên mỗi địch. Lúc ráp lại: gỡ hết hiệu ứng xấu, hồi 18% máu tối đa và thêm 1 [Vá Vàng].", target: 'Toàn bộ địch',
      effects: ["145% sát thương"], cost: 60, cooldown: 0 })
  })
});
