// Mị Ma - Roi Tình Đoạt Tâm (clip chủ dự án gửi 24/12/2026). Presentation lives in
// assets/characters/mi-ma/hero.json; rules live in splus-mechanics AUTHORED_HIT.mi_ma.
export const MI_MA_KIT = Object.freeze({
  id: 'hero_splus_mi_ma',
  key: 'mi_ma',
  passive: Object.freeze({ name: "Mị Cốt Thiên Thành" }),
  basic: Object.freeze({ name: "Roi Tình Hút Phách", cost: 0, hits: 2, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Nhất Vẫn Đoạt Tâm", cost: 60, hits: 2, target: 'aoe_enemy', multiplier: 2 })
});

export const MI_MA_HERO = Object.freeze({
  id: 'hero_splus_mi_ma', key: 'mi_ma', number: null, catalogKind: 'authored-extra',
  name: "Mị Ma", fullName: "Mị Ma - Roi Tình Đoạt Tâm", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'mystic',
  recommendedSlots: [0,1,2], weapon: "Roi",
  profileVersion: 'mi-ma/2026-12-25', gender: "Nữ", age: "Thanh niên",
  introduction: "Ma nữ cánh dơi sống bằng si mê của kẻ khác. Một nụ hôn gió của nàng đủ khiến chiến hữu quay roi đánh lẫn nhau.",
  voice: Object.freeze({ lobby: "Nhìn vào mắt ta này… từ giờ, tim chàng là của ta.", ultimate: "Nhất Vẫn Đoạt Tâm!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/mi-ma/portrait-4ea94adc.webp' }),
  iconId: 'splus.mi_ma.ultimate', passiveName: "Mị Cốt Thiên Thành",
  passive: Object.freeze({ id: 'mi_ma.passive', name: "Mị Cốt Thiên Thành", target: 'Bản thân',
    description: "Kẻ trúng [Mê Hoặc] không dùng được tuyệt kỹ và phải đánh thường vào đồng đội đứng gần nhất. Mỗi lần như vậy, Mị Ma hồi máu bằng 50% sát thương hắn gây ra (nhiều nhất bằng 100% Công của nàng) và nhận 15 nộ. Tỉnh lại, hắn miễn nhiễm [Mê Hoặc] trong 2 hiệp.",
    effects: ["Mị Cốt Thiên Thành"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'mi_ma.basic', name: "Roi Tình Hút Phách", description: "Lướt tới quất 2 roi vào địch hàng trước, nhát đầu 45% Công, nhát sau 65% Công, hút 30% sát thương thành máu cho bản thân. Nhát sau có 25% cơ hội đặt [Mê Hoặc] 1 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'mi_ma.skill', name: "Roi Tình Hút Phách", description: "Alias hiển thị của đòn thường, Mị Ma không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'mi_ma.ultimate', name: "Nhất Vẫn Đoạt Tâm", description: "Gửi một nụ hôn gió hóa thành trái tim khổng lồ trên đầu toàn địch, nụ hôn thứ hai làm tim vỡ, từng mảnh lao vào mọi địch rồi nở thành hoa nổ tung. Tổng 200% Công lên mỗi địch. Khi hoa nổ, 2 địch có Công cao nhất trúng [Mê Hoặc] 1 lượt.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
