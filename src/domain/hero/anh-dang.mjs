// Ảnh Đăng (tạo hình chủ dự án duyệt 01/01/2027). Presentation lives in
// assets/characters/anh-dang/hero.json; rules live in splus-mechanics AUTHORED_HIT.anh_dang.
export const ANH_DANG_KIT = Object.freeze({
  id: 'hero_splus_anh_dang',
  key: 'anh_dang',
  passive: Object.freeze({ name: "Bóng Phản Chủ" }),
  basic: Object.freeze({ name: "Chém Từ Trong Bóng", cost: 0, hits: 1, target: 'enemy', multiplier: 1.15 }),
  ultimate: Object.freeze({ name: "Đèn Kéo Quân", cost: 60, hits: 4, target: 'aoe', multiplier: 1.5 })
});

export const ANH_DANG_HERO = Object.freeze({
  id: 'hero_splus_anh_dang', key: 'anh_dang', number: null, catalogKind: 'authored-extra',
  name: "Ảnh Đăng", fullName: "Ảnh Đăng", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'assassin',
  recommendedSlots: [3,4,5], weapon: "Dao mỏng giấu cổ tay",
  profileVersion: 'anh-dang/2027-01-01', gender: "Nam", age: "Thanh niên",
  introduction: "Sát thủ mặc cả chiếc đèn kéo quân. Đèn vừa quay, bóng dưới chân ngươi đã nghe lời chàng.",
  voice: Object.freeze({ lobby: "Nhìn bóng của ngươi kìa. Hình như nó thích ta hơn.", ultimate: "Quay đi, kéo quân về đây!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/anh-dang/portrait-ba006497.webp' }),
  iconId: 'splus.anh_dang.ultimate', passiveName: "Bóng Phản Chủ",
  passive: Object.freeze({ id: 'anh_dang.passive', name: "Bóng Phản Chủ", target: 'Bản thân',
    description: "Kẻ bị chàng chém trúng thì [Mất Bóng] 2 hiệp: chàng đánh nó xuyên 25% giáp, và mỗi khi tới lượt nó, chính bóng của nó chém nó, gây 35% Công của chàng.",
    effects: ["Bóng Phản Chủ"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'anh_dang.basic', name: "Chém Từ Trong Bóng", description: "Chìm vào bóng mình, trồi lên từ bóng của địch hàng sau có % máu thấp nhất rồi cứa một nhát lửa, gây 115% Công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'anh_dang.skill', name: "Chém Từ Trong Bóng", description: "Alias hiển thị của đòn thường, Ảnh Đăng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'anh_dang.ultimate', name: "Đèn Kéo Quân", description: "Xoay tà đèn kéo bóng của cả đội địch thành đoàn kỵ binh chạy vòng quanh chúng, rồi cả vòng cùng quay vào chém chủ và nổ tung, tổng 150% Công lên mỗi địch.", target: 'Toàn bộ địch',
      effects: ["150% sát thương"], cost: 60, cooldown: 0 })
  })
});
