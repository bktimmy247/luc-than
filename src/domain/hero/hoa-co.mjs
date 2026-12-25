// Hoả Cơ - Thiên Hỏa Cạn Bình (clip chủ dự án gửi 25/12/2026). Presentation lives in
// assets/characters/hoa-co/hero.json; rules live in splus-mechanics AUTHORED_HIT.hoa_co.
export const HOA_CO_KIT = Object.freeze({
  id: 'hero_splus_hoa_co',
  key: 'hoa_co',
  passive: Object.freeze({ name: "Áp Nhiệt Tích Bình" }),
  basic: Object.freeze({ name: "Song Nòng Phún Hỏa", cost: 0, hits: 2, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Thiên Hỏa Cạn Bình", cost: 60, hits: 4, target: 'aoe_enemy', multiplier: 2 })
});

export const HOA_CO_HERO = Object.freeze({
  id: 'hero_splus_hoa_co', key: 'hoa_co', number: null, catalogKind: 'authored-extra',
  name: "Hoả Cơ", fullName: "Hoả Cơ - Thiên Hỏa Cạn Bình", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'ranger',
  recommendedSlots: [3,4,5], weapon: "Song pháo phun lửa",
  profileVersion: 'hoa-co/2026-12-25', gender: "", age: "",
  introduction: "Pháo thủ mang hai bình lửa trên lưng. Càng bị dồn ép, áp suất trong bình càng cao, và khi van mở thì cả bầu trời cùng rơi xuống.",
  voice: Object.freeze({ lobby: "Hai bình đã đầy. Chỉ chờ mở van.", ultimate: "Thiên Hỏa Cạn Bình!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/hoa-co/portrait-672096c4.webp' }),
  iconId: 'splus.hoa_co.ultimate', passiveName: "Áp Nhiệt Tích Bình",
  passive: Object.freeze({ id: 'hoa_co.passive', name: "Áp Nhiệt Tích Bình", target: 'Bản thân',
    description: "Mỗi lần đánh thường hoặc trúng đòn của địch, hai bình sau lưng nén thêm 1 tầng [Áp Nhiệt], nhiều nhất 5 tầng. Mỗi tầng tăng 3% Công. Khi dùng tuyệt kỹ, bình xả cạn: mỗi tầng làm cú nổ cuối mạnh thêm 6%.",
    effects: ["Áp Nhiệt Tích Bình"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'hoa_co.basic', name: "Song Nòng Phún Hỏa", description: "Hai nòng súng phun 2 loạt lửa xuyên thẳng hàng địch đối diện, trúng cả kẻ đứng sau, mỗi loạt 50% Công. Loạt thứ hai làm địch bén lửa: thiêu đốt 15% Công mỗi lượt trong 2 lượt.", target: '1 hàng địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'hoa_co.skill', name: "Song Nòng Phún Hỏa", description: "Alias hiển thị của đòn thường, Hoả Cơ không có Skill tiêu hao riêng.", target: '1 hàng địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'hoa_co.ultimate', name: "Thiên Hỏa Cạn Bình", description: "Xả van hai bình, bắn đạn lửa lên trời rồi quét sóng lửa qua cả ba hàng địch. Đạn rơi lại thành mưa lửa, quả lớn nhất nổ giữa đội hình. Tổng 200% Công lên toàn bộ địch, chia 4 nhịp, nặng nhất ở cú nổ cuối. Địch còn sống bị thiêu đốt 20% Công mỗi lượt trong 2 lượt.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
