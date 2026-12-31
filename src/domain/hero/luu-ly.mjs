// Lưu Ly (tạo hình chủ dự án duyệt 28/12/2026). Presentation lives in
// assets/characters/luu-ly/hero.json; rules live in splus-mechanics AUTHORED_HIT.luu_ly.
export const LUU_LY_KIT = Object.freeze({
  id: 'hero_splus_luu_ly',
  key: 'luu_ly',
  passive: Object.freeze({ name: "Bình Hút Tà" }),
  basic: Object.freeze({ name: "Quật Ống Thổi", cost: 0, hits: 1, target: 'enemy', multiplier: 0.6 }),
  ultimate: Object.freeze({ name: "Lò Hồng Tái Sinh", cost: 60, hits: 2, target: 'aoe_ally', multiplier: 1 })
});

export const LUU_LY_HERO = Object.freeze({
  id: 'hero_splus_luu_ly', key: 'luu_ly', number: null, catalogKind: 'authored-extra',
  name: "Lưu Ly", fullName: "Lưu Ly", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "Ống thổi thủy tinh",
  profileVersion: 'luu-ly/2026-12-30', gender: "Nữ", age: "Thanh niên",
  introduction: "Cô thợ thổi thủy tinh cõng cả cái lò trên lưng. Thứ gì hỏng vào tay cô cũng thành đồ mới.",
  voice: Object.freeze({ lobby: "Vỡ rồi à? Đưa đây! Vào lò của ta, thứ gì ra cũng đẹp hơn trước!", ultimate: "Lửa lên! Nung lại hết!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/luu-ly/portrait-5d6047cc.webp' }),
  iconId: 'splus.luu_ly.ultimate', passiveName: "Bình Hút Tà",
  passive: Object.freeze({ id: 'luu_ly.passive', name: "Bình Hút Tà", target: 'Bản thân',
    description: "Sau mỗi đòn thường hút một hiệu ứng xấu của đồng đội vào bình. Bình đủ 2 hiệu ứng thì đòn thường kế đập bình, trả nguyên cả hai cho kẻ trúng đòn. Dấu ấn riêng của tướng khác thì hóa thành [Thiêu Đốt].",
    effects: ["Bình Hút Tà"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'luu_ly.basic', name: "Quật Ống Thổi", description: "Quật ống thổi vào địch đối diện, gây 60% Công, đồng thời hồi 60% Công cho đồng đội ít % máu nhất.", target: "1 địch", cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'luu_ly.skill', name: "Quật Ống Thổi", description: "Alias hiển thị của đòn thường, Lưu Ly không có Skill tiêu hao riêng.", target: "1 địch", cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'luu_ly.ultimate', name: "Lò Hồng Tái Sinh", description: "Thổi quả cầu thủy tinh nổ thành mưa kính lỏng, cả đội hóa tượng kính rồi vỏ kính vỡ ra, sạch hiệu ứng xấu và hồi 100% Công cho cả đội. Không gây sát thương.", target: "Toàn đội",
      effects: ["Bình Hút Tà"], cost: 60, cooldown: 0 })
  })
});
