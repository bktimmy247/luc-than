// Mộng Diệp Lang — Pháp sư (gây ngủ) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/mong-diep-lang/hero.json; rules live in splus-mechanics AUTHORED_HIT.mong_diep_lang.
export const MONG_DIEP_LANG_KIT = Object.freeze({
  id: 'hero_splus_mong_diep_lang',
  key: 'mong_diep_lang',
  passive: Object.freeze({ name: "Thiên Phú Mộng" }),
  basic: Object.freeze({ name: "Đòn Mộng", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Mộng", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const MONG_DIEP_LANG_HERO = Object.freeze({
  id: 'hero_splus_mong_diep_lang', key: 'mong_diep_lang', number: null, catalogKind: 'authored-extra',
  name: "Mộng Diệp Lang", fullName: "Mộng Diệp Lang — Pháp sư (gây ngủ)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'mong-diep-lang/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Mộng Diệp Lang, tướng hệ Thổ giữ vai trò pháp sư (gây ngủ) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Mộng Diệp Lang đã sẵn sàng.", ultimate: "Mộng Diệp Lang tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/mong-diep-lang/portrait-94476228.webp' }),
  iconId: 'splus.mong_diep_lang.ultimate', passiveName: "Thiên Phú Mộng",
  passive: Object.freeze({ id: 'mong_diep_lang.passive', name: "Thiên Phú Mộng", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'mong_diep_lang.basic', name: "Vồ Mồi Đè Cào", description: "Rình thấp rồi vồ ngã một địch, đè lên cào hai vuốt nhỏ một vuốt lớn rồi lộn người nhảy về; gây ngủ cho mục tiêu trong 1 lượt (25% xác suất).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'mong_diep_lang.skill', name: "Đòn Mộng", description: "Alias hiển thị của đòn thường, Mộng Diệp Lang không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'mong_diep_lang.ultimate', name: "Tuyệt Kỹ Mộng", description: "Lang quân nhắm mắt xoay người như đang mơ, quạt mở rộng che mặt rồi hạ xuống; gây ngủ cho mục tiêu trong 1 lượt (50% xác suất).", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"sleep","turns":1,"chance":0.5}], cost: 60, cooldown: 0 })
  })
});
