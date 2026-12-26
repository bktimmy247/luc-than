// Thiên Cục Kỳ Nương - Chiếu Tướng Bên Sông (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/ky-nuong/hero.json; rules live in splus-mechanics AUTHORED_HIT.ky_nuong.
export const KY_NUONG_KIT = Object.freeze({
  id: 'hero_splus_ky_nuong',
  key: 'ky_nuong',
  passive: Object.freeze({ name: "Quân Đã Đặt" }),
  basic: Object.freeze({ name: "Lạc Tử Định Vị", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Thiên Cục Chiếu Tướng", cost: 60, hits: 4, target: 'aoe_enemy', multiplier: 2 })
});

export const KY_NUONG_HERO = Object.freeze({
  id: 'hero_splus_ky_nuong', key: 'ky_nuong', number: null, catalogKind: 'authored-extra',
  name: "Thiên Cục Kỳ Nương", fullName: "Thiên Cục Kỳ Nương - Chiếu Tướng Bên Sông", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "Quân cờ",
  profileVersion: 'ky-nuong/2026-12-26', gender: "Nữ", age: "Thanh niên",
  introduction: "Kỳ thủ ngồi trên quân cờ rồng, ít nói, hay cười, luôn tính trước ba nước. Bàn cờ của nàng là cả chiến trường, quân cờ là chính kẻ địch.",
  voice: Object.freeze({ lobby: "Mời ngồi. Ván này, ta đi trước ba nước rồi.", ultimate: "Chiếu tướng." }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/ky-nuong/portrait-9e9e975d.webp' }),
  iconId: 'splus.ky_nuong.ultimate', passiveName: "Quân Đã Đặt",
  passive: Object.freeze({ id: 'ky_nuong.passive', name: "Quân Đã Đặt", target: 'Bản thân',
    description: "Mỗi đòn đánh thường để lại 1 [Quân Cờ] trên ô của mục tiêu, tối đa 3 ô, tồn tại 3 hiệp. Kẻ địch nào đứng trên ô đó chịu thêm 10% sát thương. Quân cờ gắn với ô, không đi theo người.",
    effects: ["Quân Đã Đặt"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'ky_nuong.basic', name: "Lạc Tử Định Vị", description: "Búng một quân cờ nước vào 1 địch hàng trước, gây 100% Công. Ưu tiên kẻ chưa đứng trên [Quân Cờ].", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'ky_nuong.skill', name: "Lạc Tử Định Vị", description: "Alias hiển thị của đòn thường, Thiên Cục Kỳ Nương không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'ky_nuong.ultimate', name: "Thiên Cục Chiếu Tướng", description: "Trải bàn cờ nước dưới chân toàn địch. Kẻ có Công cao nhất hàng sau và kẻ có Máu tối đa cao nhất hàng trước bị đổi chỗ cho nhau, sau chiêu cả hai trúng [Lệch Thế]: chịu thêm 15% sát thương trong 2 hiệp. Sông tràn qua bàn cờ, gây tổng 100% Công lên mỗi địch. Rồi chiếu tướng kẻ còn ít % máu nhất, gây 100% Công nhân với số địch còn sống. Địch đang bị choáng, ngủ hoặc trói chân thì không đổi chỗ được, khi đó [Lệch Thế] đặt lên kẻ có Công cao nhất.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
