// Huyết Ảnh - Song Kiếm Đoạt Mệnh (thiết kế chủ dự án 22/12/2026). Presentation lives in
// assets/characters/huyet-anh/hero.json; rules live in splus-mechanics AUTHORED_HIT.huyet_anh.
export const HUYET_ANH_KIT = Object.freeze({
  id: 'hero_splus_huyet_anh',
  key: 'huyet_anh',
  passive: Object.freeze({ name: "Huyết Ấn Truy Hồn" }),
  basic: Object.freeze({ name: "Song Ảnh Đoạt Mệnh", cost: 0, hits: 2, target: 'enemy', multiplier: 1.4 }),
  ultimate: Object.freeze({ name: "Huyết Nguyệt Vô Ảnh", cost: 60, hits: 5, target: 'enemy', multiplier: 2.8 })
});

export const HUYET_ANH_HERO = Object.freeze({
  id: 'hero_splus_huyet_anh', key: 'huyet_anh', number: null, catalogKind: 'authored-extra',
  name: "Huyết Ảnh", fullName: "Huyết Ảnh - Song Kiếm Đoạt Mệnh", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'assassin',
  recommendedSlots: [0,1,2], weapon: "Song kiếm",
  profileVersion: 'huyet-anh/2026-12-22', gender: "Nam", age: "Thanh niên",
  introduction: "Sát thủ song kiếm đi trong khói máu. Kẻ nào mang Huyết Ấn, hắn sẽ đứng sau lưng trước khi kịp quay đầu.",
  voice: Object.freeze({ lobby: "Kiếm đã tra vào vỏ, ngươi mới biết mình trúng đòn.", ultimate: "Huyết Nguyệt Vô Ảnh!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/huyet-anh/portrait-74aaf951.webp' }),
  iconId: 'splus.huyet_anh.ultimate', passiveName: "Huyết Ấn Truy Hồn",
  passive: Object.freeze({ id: 'huyet_anh.passive', name: "Huyết Ấn Truy Hồn", target: 'Bản thân',
    description: "Hạ gục địch đang mang [Huyết Ấn], kể cả khi địch gục vì rút máu: hồi 20 nộ.",
    effects: ["Huyết Ấn Truy Hồn"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'huyet_anh.basic', name: "Song Ảnh Đoạt Mệnh", description: "Rút song kiếm lướt tới địch hàng sau còn % máu thấp nhất, chém chéo 2 nhát rồi tra kiếm ngay, mỗi nhát 70% Công. Nhát thứ hai đặt [Huyết Ấn] 2 hiệp: mỗi hiệp rút 5% máu tối đa (nhiều nhất bằng 100% Công).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'huyet_anh.skill', name: "Song Ảnh Đoạt Mệnh", description: "Alias hiển thị của đòn thường, Huyết Ảnh không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'huyet_anh.ultimate', name: "Huyết Nguyệt Vô Ảnh", description: "Tan vào khói đen đỏ, gọi bốn bóng máu vây quanh mục tiêu, ưu tiên kẻ mang [Huyết Ấn]. Mỗi bóng lao qua chém 1 nhát, rồi chính hắn lao tới chém một chữ X lớn: mọi vết chém cùng lúc vỡ tung. Tổng 200% Công nhân số địch còn sống (thấp nhất 280%), gần nửa dồn vào nhát kết liễu. Mục tiêu dưới 30% máu chịu thêm 25% sát thương.", target: '1 địch',
      effects: ["280% sát thương"], cost: 60, cooldown: 0 })
  })
});
