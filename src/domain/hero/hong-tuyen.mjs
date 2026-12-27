// Hồng Tuyến Tú Nương (ý tưởng chủ dự án duyệt 27/12/2026). Presentation lives in
// assets/characters/hong-tuyen/hero.json; rules live in splus-mechanics AUTHORED_HIT.hong_tuyen.
export const HONG_TUYEN_KIT = Object.freeze({
  id: 'hero_splus_hong_tuyen',
  key: 'hong_tuyen',
  passive: Object.freeze({ name: "Đứt Chỉ Cháy Sang" }),
  basic: Object.freeze({ name: "Xuyên Kim Kết Chỉ", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Vạn Tuyến Đồng Tâm", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 2 })
});

export const HONG_TUYEN_HERO = Object.freeze({
  id: 'hero_splus_hong_tuyen', key: 'hong_tuyen', number: null, catalogKind: 'authored-extra',
  name: "Hồng Tuyến", fullName: "Hồng Tuyến Tú Nương", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'assassin',
  recommendedSlots: [3,4,5], weapon: "Kim khâu lớn và chỉ đỏ",
  profileVersion: 'hong-tuyen/2026-12-27', gender: "Nữ", age: "Thanh niên",
  introduction: "Cô thợ thêu nổi tiếng nhất chợ đêm. Đường chỉ của cô nối ai với ai thì hai người đó cùng chung số phận.",
  voice: Object.freeze({ lobby: "Nút này ta đã thắt, thì trời cũng không gỡ được. Hai ngươi... chung một số phận nhé!", ultimate: "Một nút, trọn đời!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/hong-tuyen/portrait-0fd16587.webp' }),
  iconId: 'splus.hong_tuyen.ultimate', passiveName: "Đứt Chỉ Cháy Sang",
  passive: Object.freeze({ id: 'hong_tuyen.passive', name: "Đứt Chỉ Cháy Sang", target: 'Bản thân',
    description: "Khi một đầu [Chỉ Đỏ] gục, lửa cháy dọc sợi chỉ sang người còn lại: gây 60% Công và thiêu đốt 15% Công mỗi lượt trong 2 lượt.",
    effects: ["Đứt Chỉ Cháy Sang"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'hong_tuyen.basic', name: "Xuyên Kim Kết Chỉ", description: "Đâm kim xuyên địch đối diện gây 110% Công, rồi khâu hắn với kẻ đứng gần nhất bằng [Chỉ Đỏ] trong 2 hiệp. Một người trúng đòn trực tiếp thì người kia chịu 25% sát thương đó. Mỗi lúc chỉ có một sợi trên sân.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'hong_tuyen.skill', name: "Xuyên Kim Kết Chỉ", description: "Alias hiển thị của đòn thường, Hồng Tuyến không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'hong_tuyen.ultimate', name: "Vạn Tuyến Đồng Tâm", description: "Lao kim khâu cả đội địch vào một sợi, giật cho chúng dúm lại rồi đốt nút thắt. Tổng 200% Công nhân số địch còn sống, thấp nhất 280%, chia ba nhịp 30%, 30%, 40%. Một nửa dồn vào địch ít % máu nhất, nửa còn lại chia đều cho những kẻ khác.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
