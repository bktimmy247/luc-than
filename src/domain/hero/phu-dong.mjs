// Phù Đổng (tạo hình chủ dự án duyệt 29/12/2026). Presentation lives in
// assets/characters/phu-dong/hero.json; rules live in splus-mechanics AUTHORED_HIT.phu_dong.
export const PHU_DONG_KIT = Object.freeze({
  id: 'hero_splus_phu_dong',
  key: 'phu_dong',
  passive: Object.freeze({ name: "Vươn Vai" }),
  basic: Object.freeze({ name: "Roi Quật Ngang", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Nhổ Tre Đánh Giặc", cost: 60, hits: 4, target: 'aoe_enemy', multiplier: 2 })
});

export const PHU_DONG_HERO = Object.freeze({
  id: 'hero_splus_phu_dong', key: 'phu_dong', number: null, catalogKind: 'authored-extra',
  name: "Phù Đổng", fullName: "Phù Đổng", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "Roi sắt",
  profileVersion: 'phu-dong/2026-12-30', gender: "Nam", age: "Thiếu niên",
  introduction: "Cậu bé làng Gióng, roi sắt nặng hơn cả người. Giặc càng đông, cậu càng lớn.",
  voice: Object.freeze({ lobby: "Roi sắt đâu, đưa đây! Ăn thêm ba nong cơm nữa thôi, là ta cao hơn mái đình!", ultimate: "Nhổ tre đánh giặc!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/phu-dong/portrait-26459422.webp' }),
  iconId: 'splus.phu_dong.ultimate', passiveName: "Vươn Vai",
  passive: Object.freeze({ id: 'phu_dong.passive', name: "Vươn Vai", target: 'Bản thân',
    description: "Vào trận còn nhỏ. Đầu mỗi hiệp, và mỗi lượt được đồng đội hồi máu, cậu lớn thêm một bậc [Vươn Vai]: tăng 5% Công và 5% Giáp, tối đa 5 bậc. Không giải được.",
    effects: ["Vươn Vai"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'phu_dong.basic', name: "Roi Quật Ngang", description: "Quật roi một vòng ngang vào địch đối diện, gây 110% Công. Đủ 5 bậc [Vươn Vai] thì quét trúng cả hàng ngang.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'phu_dong.skill', name: "Roi Quật Ngang", description: "Alias hiển thị của đòn thường, Phù Đổng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'phu_dong.ultimate', name: "Nhổ Tre Đánh Giặc", description: "Vung roi hai vòng gọi lá tre vàng cuộn thành bụi tre khổng lồ, nhổ lên bổ xuống cả đội địch. Bụi tre nằm lại rồi từng đốt nổ vàng dưới chân chúng. Gây tổng 200% Công lên mỗi địch.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
