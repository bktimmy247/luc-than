// Nê Pháo Đại Nương (ý tưởng chủ dự án duyệt 27/12/2026). Presentation lives in
// assets/characters/ne-phao/hero.json; rules live in splus-mechanics AUTHORED_HIT.ne_phao.
export const NE_PHAO_KIT = Object.freeze({
  id: 'hero_splus_ne_phao',
  key: 'ne_phao',
  passive: Object.freeze({ name: "Đất Dẻo Bám Chân" }),
  basic: Object.freeze({ name: "Pháo Tung Trời", cost: 0, hits: 1, target: 'enemy', multiplier: 2 }),
  ultimate: Object.freeze({ name: "Đại Địa Nhất Pháo", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 2 })
});

export const NE_PHAO_HERO = Object.freeze({
  id: 'hero_splus_ne_phao', key: 'ne_phao', number: null, catalogKind: 'authored-extra',
  name: "Nê Pháo", fullName: "Nê Pháo Đại Nương", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'marksman',
  recommendedSlots: [3,4,5], weapon: "Khẩu pháo đất nung mặt sư",
  profileVersion: 'ne-phao/2026-12-27', gender: "Nữ", age: "Thanh niên",
  introduction: "Thợ gốm có tiếng pháo đất to nhất vùng. Pháo của cô rơi chậm, nhưng ai còn đứng đó khi pháo rơi thì nhớ cả đời.",
  voice: Object.freeze({ lobby: "Cứ đứng yên đó đi. Pháo của ta rơi chậm lắm, nhưng rơi trúng rồi... thì nhớ cả đời!", ultimate: "Đất trời, úp xuống!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/ne-phao/portrait-3e62f1f2.webp' }),
  iconId: 'splus.ne_phao.ultimate', passiveName: "Đất Dẻo Bám Chân",
  passive: Object.freeze({ id: 'ne_phao.passive', name: "Đất Dẻo Bám Chân", target: 'Bản thân',
    description: "Ai trúng pháo bị [Dính Đất]: giảm 15% Tốc và không bị dời khỏi ô trong 1 hiệp. Pháo rơi vào ô trống thì Nê Pháo nhận lại 20 nộ.",
    effects: ["Đất Dẻo Bám Chân"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'ne_phao.basic', name: "Pháo Tung Trời", description: "Tung quả pháo lên trời, nhắm ô của địch nhiều máu nhất. Đầu hiệp sau pháo rơi: gây 200% Công lên kẻ đứng ở ô đó và 55% Công lên các ô kề bên. Nê Pháo có gục thì pháo đang bay vẫn rơi.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'ne_phao.skill', name: "Pháo Tung Trời", description: "Alias hiển thị của đòn thường, Nê Pháo không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'ne_phao.ultimate', name: "Đại Địa Nhất Pháo", description: "Nặn đất thành quả pháo khổng lồ úp trọn đội địch, dồn hơi cho nổ tung rồi quất dải đất qua hết đội hình. Tổng 200% Công lên mỗi địch, chia ba nhịp 40%, 100%, 60%. Trúng ngay trong lượt.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
