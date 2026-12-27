// Tàn Nguyệt - Lưỡi Trăng Đoạt Mệnh (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/tan-nguyet/hero.json; rules live in splus-mechanics AUTHORED_HIT.tan_nguyet.
export const TAN_NGUYET_KIT = Object.freeze({
  id: 'hero_splus_tan_nguyet',
  key: 'tan_nguyet',
  passive: Object.freeze({ name: "Tuần Trăng" }),
  basic: Object.freeze({ name: "Nguyệt Nha Trảm", cost: 0, hits: 1, target: 'enemy', multiplier: 1.25 }),
  ultimate: Object.freeze({ name: "Tàn Nguyệt Đoạn Thiên", cost: 60, hits: 5, target: 'enemy', multiplier: 2.8 })
});

export const TAN_NGUYET_HERO = Object.freeze({
  id: 'hero_splus_tan_nguyet', key: 'tan_nguyet', number: null, catalogKind: 'authored-extra',
  name: "Tàn Nguyệt", fullName: "Tàn Nguyệt - Lưỡi Trăng Đoạt Mệnh", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'assassin',
  recommendedSlots: [3,4,5], weapon: "Lưỡi trăng khuyết",
  profileVersion: 'tan-nguyet/2026-12-26', gender: "Nữ", age: "Thanh niên",
  introduction: "Nữ sát thủ chỉ nhận việc theo tuần trăng. Ai cũng nhìn thấy trăng trên đầu, nhưng chỉ nàng biết đêm nào nên ra tay.",
  voice: Object.freeze({ lobby: "Đêm nay trăng khuyết, ngươi còn kịp chạy. Đợi trăng tròn thì đã muộn rồi!", ultimate: "Trăng tròn rồi." }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/tan-nguyet/portrait-453c4f74.webp' }),
  iconId: 'splus.tan_nguyet.ultimate', passiveName: "Tuần Trăng",
  passive: Object.freeze({ id: 'tan_nguyet.passive', name: "Tuần Trăng", target: 'Bản thân',
    description: "Trăng đổi mỗi hiệp, ba hiệp một vòng, hai bên cùng nhìn thấy. Trăng Khuyết: tăng 25% Né tránh. Bán Nguyệt: đánh thường nhắm hàng sau. Trăng Tròn: đánh thường luôn chí mạng.",
    effects: ["Tuần Trăng"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'tan_nguyet.basic', name: "Nguyệt Nha Trảm", description: "Lướt tới, vung lưỡi trăng một vòng, gây 125% Công lên địch đối diện. Đêm Bán Nguyệt thì nhắm địch hàng sau ít % máu nhất, đêm Trăng Tròn thì chắc chắn chí mạng.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'tan_nguyet.skill', name: "Nguyệt Nha Trảm", description: "Alias hiển thị của đòn thường, Tàn Nguyệt không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'tan_nguyet.ultimate', name: "Tàn Nguyệt Đoạn Thiên", description: "Bật lên trước vầng trăng, chém bốn nhát xuống địch ít % máu nhất rồi bổ lưỡi trăng, trăng trên trời nứt đôi. Tổng 200% Công nhân số địch còn sống, thấp nhất 280% Công. Ra chiêu đúng đêm Trăng Tròn thì mục tiêu còn giảm 25% Giáp trong 2 hiệp.", target: '1 địch',
      effects: ["280% sát thương"], cost: 60, cooldown: 0 })
  })
});
