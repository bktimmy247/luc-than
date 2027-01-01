// Đồng Cổ (tạo hình chủ dự án duyệt 01/01/2027). Presentation lives in
// assets/characters/dong-co/hero.json; rules live in splus-mechanics AUTHORED_HIT.dong_co.
export const DONG_CO_KIT = Object.freeze({
  id: 'hero_splus_dong_co',
  key: 'dong_co',
  passive: Object.freeze({ name: "Mặt Trống Dội Âm" }),
  basic: Object.freeze({ name: "Đấm Dội Vòng Đồng", cost: 0, hits: 1, target: 'enemy', multiplier: 0.85 }),
  ultimate: Object.freeze({ name: "Ba Nhịp Giậm Trống", cost: 60, hits: 3, target: 'aoe', multiplier: 1.05 })
});

export const DONG_CO_HERO = Object.freeze({
  id: 'hero_splus_dong_co', key: 'dong_co', number: null, catalogKind: 'authored-extra',
  name: "Đồng Cổ", fullName: "Đồng Cổ", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "Mặt trống đồng",
  profileVersion: 'dong-co/2027-01-01', gender: "Nữ", age: "Thanh niên",
  introduction: "Nữ hộ vệ đeo cả mặt trống đồng sau lưng. Ai đánh nàng thì trống kêu, mà trống kêu thì người đánh chạy không kịp.",
  voice: Object.freeze({ lobby: "Gõ đi, gõ mạnh vào. Trống của ta càng đánh càng vang.", ultimate: "Ba nhịp! Đứng cho vững!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/dong-co/portrait-a76adcc9.webp' }),
  iconId: 'splus.dong_co.ultimate', passiveName: "Mặt Trống Dội Âm",
  passive: Object.freeze({ id: 'dong_co.passive', name: "Mặt Trống Dội Âm", target: 'Bản thân',
    description: "Nhận ít đi 15% sát thương. Mỗi lượt địch đánh trúng nàng, mặt trống giữ lại 1 [Nhịp Đồng] (tối đa 3).",
    effects: ["Mặt Trống Dội Âm"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'dong_co.basic', name: "Đấm Dội Vòng Đồng", description: "Đấm địch đối diện, gây 85% Công. Mỗi [Nhịp Đồng] đang giữ dội một vòng sóng đồng sang thêm một địch khác, gây 40% Công, rồi hết nhịp.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'dong_co.skill', name: "Đấm Dội Vòng Đồng", description: "Alias hiển thị của đòn thường, Đồng Cổ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'dong_co.ultimate', name: "Ba Nhịp Giậm Trống", description: "Trải mặt trống đồng khổng lồ dưới chân cả đội địch rồi giậm ba nhịp, nhịp sau nặng hơn nhịp trước, tổng 105% Công lên mỗi địch. Nhịp cuối khiêu khích cả đội địch 1 hiệp, che cả đội mình bằng khiên 8% máu tối đa của nàng trong 1 hiệp và lên đủ 3 [Nhịp Đồng].", target: 'Toàn bộ địch',
      effects: ["105% sát thương"], cost: 60, cooldown: 0 })
  })
});
