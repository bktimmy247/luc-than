// Hoả Tinh Lân - Đấu sĩ (An Bá Đạo) (scaffold 2026-11-27, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/hoa-tinh-lan/hero.json; rules live in splus-mechanics AUTHORED_HIT.hoa_tinh_lan.
export const HOA_TINH_LAN_KIT = Object.freeze({
  id: 'hero_splus_hoa_tinh_lan',
  key: 'hoa_tinh_lan',
  passive: Object.freeze({ name: "Huyết Mạch Viêm Hầu" }),
  basic: Object.freeze({ name: "Viêm Quyền Trách", cost: 0, hits: 6, target: 'enemy', multiplier: 1.15 }),
  ultimate: Object.freeze({ name: "Liệt Diễm Trấn Địa", cost: 60, hits: 2, target: 'aoe_enemy', multiplier: 2.15 })
});

export const HOA_TINH_LAN_HERO = Object.freeze({
  id: 'hero_splus_hoa_tinh_lan', key: 'hoa_tinh_lan', number: null, catalogKind: 'authored-extra',
  name: "Hoả Tinh Lân", fullName: "Hoả Tinh Lân - Đấu sĩ (An Bá Đạo)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "Song quyền lửa",
  profileVersion: 'hoa-tinh-lan/2026-11-27-scaffold', gender: "Nam", age: "",
  introduction: "Hoả Tinh Lân, tướng hệ Hoả mang thân hình khỉ lửa, song quyền bốc lửa cháy rực, đóng vai đấu sĩ cận chiến trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Hoả Tinh Lân đã sẵn sàng.", ultimate: "Hoả Tinh Lân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/hoa-tinh-lan/portrait-ffe2a10c.webp' }),
  iconId: 'splus.hoa_tinh_lan.ultimate', passiveName: "Huyết Mạch Viêm Hầu",
  passive: Object.freeze({ id: 'hoa_tinh_lan.passive', name: "Huyết Mạch Viêm Hầu", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ cho bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'hoa_tinh_lan.basic', name: "Viêm Quyền Trách", description: "Hoả Tinh Lân vung song quyền bốc lửa, tung một cú đấm thẳng bùng cháy vào mục tiêu.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'hoa_tinh_lan.skill', name: "Viêm Quyền Trách", description: "Alias hiển thị của đòn thường, Hoả Tinh Lân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'hoa_tinh_lan.ultimate', name: "Liệt Diễm Trấn Địa", description: "Hoả Tinh Lân quét một vệt lửa lớn ngang trận, giáng nắm đấm dung nham khổng lồ vào giữa đội hình địch rồi gọi hỏa thân trồi lên từ biển lửa, thiêu cháy toàn bộ kẻ địch; cộng 15 nộ cho bản thân.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"burn","pctAtk":0.25,"turns":2,"chance":0.4},{"do":"energy","who":"self","value":15}], cost: 60, cooldown: 0 })
  })
});
