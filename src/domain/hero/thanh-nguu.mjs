// Thanh Ngưu Mục Đồng - Tiếng Sáo Mùa Vàng (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/thanh-nguu/hero.json; rules live in splus-mechanics AUTHORED_HIT.thanh_nguu.
export const THANH_NGUU_KIT = Object.freeze({
  id: 'hero_splus_thanh_nguu',
  key: 'thanh_nguu',
  passive: Object.freeze({ name: "Gặt Non" }),
  basic: Object.freeze({ name: "Sáo Gọi Mạ Non", cost: 0, hits: 1, target: 'enemy', multiplier: 0.6 }),
  ultimate: Object.freeze({ name: "Mùa Vàng Trĩu Hạt", cost: 60, hits: 3, target: 'aoe_ally', multiplier: 0.6 })
});

export const THANH_NGUU_HERO = Object.freeze({
  id: 'hero_splus_thanh_nguu', key: 'thanh_nguu', number: null, catalogKind: 'authored-extra',
  name: "Thanh Ngưu Mục Đồng", fullName: "Thanh Ngưu Mục Đồng - Tiếng Sáo Mùa Vàng", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "Sáo trúc",
  profileVersion: 'thanh-nguu/2026-12-26', gender: "Nam", age: "Thiếu niên",
  introduction: "Chàng trai chăn trâu thổi sáo trên lưng con trâu sắt. Sáo cất lên ở đâu, lúa mọc ở đó.",
  voice: Object.freeze({ lobby: "Trâu ơi, ta bảo trâu này! Nghe ta thổi sáo… là lúa chín vàng đồng!", ultimate: "Mùa vàng tới rồi!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thanh-nguu/portrait-f19d4c29.webp' }),
  iconId: 'splus.thanh_nguu.ultimate', passiveName: "Gặt Non",
  passive: Object.freeze({ id: 'thanh_nguu.passive', name: "Gặt Non", target: 'Bản thân',
    description: "[Mạ] lớn qua 3 hiệp, đầu mỗi hiệp hồi máu bằng 15%, 30% rồi 60% Công cho người mang. Người mang tụt dưới 30% máu thì lúa được gặt sớm: hồi ngay 50% phần còn lại. Mỗi người mang nhiều nhất 1 khóm.",
    effects: ["Gặt Non"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thanh_nguu.basic', name: "Sáo Gọi Mạ Non", description: "Vung sáo một vòng, làn âm đẩy lùi địch đối diện, gây 60% Công. Đồng thời gieo 1 khóm [Mạ] cho đồng đội ít % máu nhất chưa có.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thanh_nguu.skill', name: "Sáo Gọi Mạ Non", description: "Alias hiển thị của đòn thường, Thanh Ngưu Mục Đồng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thanh_nguu.ultimate', name: "Mùa Vàng Trĩu Hạt", description: "Tiếng sáo vang tới đâu lúa mọc tới đó: cả đội hồi máu bằng 60% Công. Khóm [Mạ] đang có chín ngay, hồi trọn phần còn lại cho người mang. Sau đó gieo lại [Mạ] cho 2 đồng đội ít % máu nhất.", target: 'Toàn đội',
      effects: ["60% sát thương"], cost: 60, cooldown: 0 })
  })
});
