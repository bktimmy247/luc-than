// Ông Địa (tạo hình chủ dự án duyệt 29/12/2026). Presentation lives in
// assets/characters/ong-dia/hero.json; rules live in splus-mechanics AUTHORED_HIT.ong_dia.
export const ONG_DIA_KIT = Object.freeze({
  id: 'hero_splus_ong_dia',
  key: 'ong_dia',
  passive: Object.freeze({ name: "Hên Xui" }),
  basic: Object.freeze({ name: "Quạt Mo Phát Lộc", cost: 0, hits: 1, target: 'ally', multiplier: 1.3 }),
  ultimate: Object.freeze({ name: "Mưa Lộc Đầu Xuân", cost: 60, hits: 2, target: 'aoe_ally', multiplier: 0.9 })
});

export const ONG_DIA_HERO = Object.freeze({
  id: 'hero_splus_ong_dia', key: 'ong_dia', number: null, catalogKind: 'authored-extra',
  name: "Ông Địa", fullName: "Ông Địa", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "Quạt mo",
  profileVersion: 'ong-dia/2026-12-31', gender: "Nam", age: "Không rõ",
  introduction: "Người múa Ông Địa trong đoàn lân, mặt nạ cười đội lệch trên đầu, tay cầm quạt mo to bằng người. Đoàn lân tan từ lâu, anh vẫn đi phát lộc.",
  voice: Object.freeze({ lobby: "Ha ha ha! Đầu xuân gặp Ông Địa là hên rồi đó! Lại đây, ai cũng có lộc!", ultimate: "Lộc tới rồi!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/ong-dia/portrait-20528f0f.webp' }),
  iconId: 'splus.ong_dia.ultimate', passiveName: "Hên Xui",
  passive: Object.freeze({ id: 'ong_dia.passive', name: "Hên Xui", target: 'Bản thân',
    description: "Ba bao lộc Đỏ, Vàng, Hồng xáo ngẫu nhiên, phát hết cả ba mới xáo lại. Bao kế tiếp hiện trên đầu Ông Địa, cả hai bên đều thấy.",
    effects: ["Hên Xui"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'ong_dia.basic', name: "Quạt Mo Phát Lộc", description: "Quạt một bao lộc cho đồng đội ít % máu nhất, không đánh địch. Bao Đỏ hồi 130% Công. Bao Vàng hồi 70% Công và cho 15 Nộ. Bao Hồng hồi 45% Công cho 3 người ít % máu nhất.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'ong_dia.skill', name: "Quạt Mo Phát Lộc", description: "Alias hiển thị của đòn thường, Ông Địa không có Skill tiêu hao riêng.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'ong_dia.ultimate', name: "Mưa Lộc Đầu Xuân", description: "Gió quạt bện hoa mai thành bóng Ông Địa bụng bự ôm bụng cười, rồi tan thành mưa hoa mai hồi 90% Công cho cả đội. Bao lì xì rơi sau cùng hồi thêm 60% Công cho người ít % máu nhất. Không gây sát thương.", target: 'Toàn đội',
      effects: ["90% sát thương"], cost: 60, cooldown: 0 })
  })
});
