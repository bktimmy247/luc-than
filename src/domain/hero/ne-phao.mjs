// Nê Pháo Đại Nương - Lò Gốm Nổ Trời (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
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
  name: "Nê Pháo Đại Nương", fullName: "Nê Pháo Đại Nương - Lò Gốm Nổ Trời", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'marksman',
  recommendedSlots: [3,4,5], weapon: "Chum nghê",
  profileVersion: 'ne-phao/2026-12-27', gender: "Nữ", age: "Thanh niên",
  introduction: "Bà chủ lò gốm vác cả chiếc chum nghê làm nòng pháo. Đất nàng nhào, lửa nàng nung, còn rơi trúng đầu ai thì phải đợi một lát mới biết.",
  voice: Object.freeze({ lobby: "Pháo ta bắn rồi mới rơi! Cứ đứng yên đó… mà đợi!", ultimate: "Úp cả lò cho ta!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/ne-phao/portrait-784031b3.webp' }),
  iconId: 'splus.ne_phao.ultimate', passiveName: "Đất Dẻo Bám Chân",
  passive: Object.freeze({ id: 'ne_phao.passive', name: "Đất Dẻo Bám Chân", target: 'Bản thân',
    description: "Kẻ trúng pháo bị [Dính Đất] 1 hiệp: giảm 15% Tốc và không thể bị dời khỏi ô. Pháo rơi vào ô trống thì Nê Pháo nhận lại 20 nộ.",
    effects: ["Đất Dẻo Bám Chân"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'ne_phao.basic', name: "Pháo Tung Trời", description: "Nã một quả pháo đất nung lên trời, nhắm vào ô của địch còn nhiều máu nhất. Đầu hiệp sau pháo mới rơi, không né được: kẻ đứng trên ô đó chịu 200% Công, kẻ ở ô kề bên chịu 55% Công. Pháo đã bay thì nàng gục vẫn rơi.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'ne_phao.skill', name: "Pháo Tung Trời", description: "Alias hiển thị của đòn thường, Nê Pháo Đại Nương không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'ne_phao.ultimate', name: "Đại Địa Nhất Pháo", description: "Chiếc chum nghê khổng lồ úp xuống cả đội địch, hơi nén xé toạc đáy chum, rồi thân chum bung thành dải đất quất ngang và vỡ vụn. Mỗi địch chịu tổng 200% Công qua ba nhịp và dính [Dính Đất].", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
