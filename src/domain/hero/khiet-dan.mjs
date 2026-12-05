// Khiết Đan — Đấu sĩ (song phủ) (scaffold 2026-11-29, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/khiet-dan/hero.json; rules live in splus-mechanics AUTHORED_HIT.khiet_dan.
export const KHIET_DAN_KIT = Object.freeze({
  id: 'hero_splus_khiet_dan',
  key: 'khiet_dan',
  passive: Object.freeze({ name: "Song Phủ Băng Hồn" }),
  basic: Object.freeze({ name: "Băng Phủ Trảm", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Khiết Đan Băng Toàn", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const KHIET_DAN_HERO = Object.freeze({
  id: 'hero_splus_khiet_dan', key: 'khiet_dan', number: null, catalogKind: 'authored-extra',
  name: "Khiết Đan", fullName: "Khiết Đan — Đấu sĩ (song phủ)", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "Song phủ băng",
  profileVersion: 'khiet-dan/2026-11-29-scaffold', gender: "Nam", age: "",
  introduction: "Băng Phủ Cuồng Đồ Khiết Đan, dũng sĩ thảo nguyên hệ Thủy, thân hình thấp đậm, đầu đội mũ lông có sừng, hai tay hai phủ lưỡi xanh buộc lông; hắn lao vào đội hình địch như vũ bão, giữ vai đấu sĩ (song phủ) trong đội An Bá Đạo.",
  voice: Object.freeze({ lobby: "Khiết Đan đã sẵn sàng.", ultimate: "Khiết Đan tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/khiet-dan/portrait-1bb83387.webp' }),
  iconId: 'splus.khiet_dan.ultimate', passiveName: "Song Phủ Băng Hồn",
  passive: Object.freeze({ id: 'khiet_dan.passive', name: "Song Phủ Băng Hồn", target: 'Bản thân',
    description: "Mỗi đích trúng đòn đánh thường cộng 1 tầng Băng Hồn (tối đa 5 tầng), mỗi tầng cộng 4% công cho bản thân.",
    effects: [{"when":"hit","action":"basic","do":"stack","name":"bangHon","max":5},{"when":"always","do":"stat","stat":"attack","value":0.04,"perStack":"bangHon"}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'khiet_dan.basic', name: "Băng Phủ Trảm", description: "Khiết Đan xoay người, vung phủ băng tay phải chém ngang một đường; vệt băng xanh lạnh buốt xuyên qua mọi địch cùng hàng ngang (mục tiêu trước rồi tới địch đứng sau cùng hàng), gây 110% sát thương phép và giảm tốc 15% cho từng địch trúng đòn trong 2 lượt.", target: 'Cả hàng ngang', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'khiet_dan.skill', name: "Băng Phủ Trảm", description: "Alias hiển thị của đòn thường, Khiết Đan không có Skill tiêu hao riêng.", target: 'Cả hàng ngang', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'khiet_dan.ultimate', name: "Khiết Đan Băng Toàn", description: "Khiết Đan triệu hồi mưa thiên thạch giáng xuống toàn bộ địch, giảm tốc 20% và giảm giáp 15% cho mục tiêu trong 2 lượt; cộng 15 nộ cho bản thân.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"speedDown","value":0.2,"turns":2},{"do":"status","who":"target","status":"armorDown","value":0.15,"turns":2},{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
