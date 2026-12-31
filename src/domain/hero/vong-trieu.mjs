// Vọng Triều (tạo hình chủ dự án duyệt 28/12/2026). Presentation lives in
// assets/characters/vong-trieu/hero.json; rules live in splus-mechanics AUTHORED_HIT.vong_trieu.
export const VONG_TRIEU_KIT = Object.freeze({
  id: 'hero_splus_vong_trieu',
  key: 'vong_trieu',
  passive: Object.freeze({ name: "Mồi Thả Sẵn" }),
  basic: Object.freeze({ name: "Giật Cần", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Nhất Câu Vạn Lãng", cost: 60, hits: 2, target: 'aoe', multiplier: 2 })
});

export const VONG_TRIEU_HERO = Object.freeze({
  id: 'hero_splus_vong_trieu', key: 'vong_trieu', number: null, catalogKind: 'authored-extra',
  name: "Vọng Triều", fullName: "Vọng Triều", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'ranger',
  recommendedSlots: [3,4,5], weapon: "Cần tre móc ba lưỡi",
  profileVersion: 'vong-trieu/2026-12-30', gender: "Nam", age: "Lão niên",
  introduction: "Lão ngư cả đời ngồi chờ con nước. Lão chưa từng giật cần sớm, và cũng chưa từng để con nào sổng.",
  voice: Object.freeze({ lobby: "Suỵt! Câu cá với đánh giặc cũng như nhau thôi. Cứ để nó cắn câu trước đã!", ultimate: "Cắn câu rồi! Lên!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/vong-trieu/portrait-6f62f1dc.webp' }),
  iconId: 'splus.vong_trieu.ultimate', passiveName: "Mồi Thả Sẵn",
  passive: Object.freeze({ id: 'vong_trieu.passive', name: "Mồi Thả Sẵn", target: 'Bản thân',
    description: "Kẻ địch đầu tiên đánh trúng đồng đội đang đeo [Mồi Câu] bị giật câu ngay, chịu 60% Công và mất 10 nộ. Mỗi miếng mồi giật một lần, trên sân chỉ có một miếng mồi của lão.",
    effects: ["Mồi Thả Sẵn"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'vong_trieu.basic', name: "Giật Cần", description: "Lưỡi câu móc địch hàng sau có % máu thấp nhất, gây 100% Công, rồi thả [Mồi Câu] lên đồng đội ít % máu nhất.", target: "1 địch", cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'vong_trieu.skill', name: "Giật Cần", description: "Alias hiển thị của đòn thường, Vọng Triều không có Skill tiêu hao riêng.", target: "1 địch", cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'vong_trieu.ultimate', name: "Nhất Câu Vạn Lãng", description: "Móc lưỡi câu vào mặt trăng, giật rơi xuống đầu toàn đội địch, trăng vỡ thành sóng lớn hất tung cả đội, tổng 200% Công lên mỗi địch.", target: "Toàn bộ địch",
      effects: ["Mồi Thả Sẵn"], cost: 60, cooldown: 0 })
  })
});
