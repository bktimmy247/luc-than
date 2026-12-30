// Lân Vũ (tạo hình chủ dự án duyệt 28/12/2026). Presentation lives in
// assets/characters/lan-vu/hero.json; rules live in splus-mechanics AUTHORED_HIT.lan_vu.
export const LAN_VU_KIT = Object.freeze({
  id: 'hero_splus_lan_vu',
  key: 'lan_vu',
  passive: Object.freeze({ name: "Lân Há Miệng" }),
  basic: Object.freeze({ name: "Lân Ngoạm", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Lân Xuất Sới", cost: 60, hits: 13, target: 'aoe_enemy', multiplier: 2 })
});

export const LAN_VU_HERO = Object.freeze({
  id: 'hero_splus_lan_vu', key: 'lan_vu', number: null, catalogKind: 'authored-extra',
  name: "Lân Vũ", fullName: "Lân Vũ", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "Đầu lân",
  profileVersion: 'lan-vu/2026-12-28', gender: "Nam", age: "Thanh niên",
  introduction: "Chàng trai múa lân đi khắp hội làng. Đánh càng đau, lân càng no, no rồi thì lân nhả.",
  voice: Object.freeze({ lobby: "Tùng tùng cheng! Cứ đánh mạnh vào, lân của ta đang đói đây!", ultimate: "Lân xuất sới!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/lan-vu/portrait-96259cb2.webp' }),
  iconId: 'splus.lan_vu.ultimate', passiveName: "Lân Há Miệng",
  passive: Object.freeze({ id: 'lan_vu.passive', name: "Lân Há Miệng", target: 'Bản thân',
    description: "Mỗi hiệp, đòn đánh đầu tiên trúng Lân Vũ bị đầu lân nuốt 50% sát thương, nhiều nhất bằng 100% Công, rồi cất vào [Nuốt Đòn]. Bụng lân chứa nhiều nhất 150% Công.",
    effects: ["Lân Há Miệng"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'lan_vu.basic', name: "Lân Ngoạm", description: "Đẩy đầu lân ngoạm địch đối diện, gây 110% Công. Đang có [Nuốt Đòn] thì nhả hết phần đã nuốt vào kẻ đó.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'lan_vu.skill', name: "Lân Ngoạm", description: "Alias hiển thị của đòn thường, Lân Vũ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'lan_vu.ultimate', name: "Lân Xuất Sới", description: "Nhảy trên lưng cả đội địch, cưỡi lân vàng cùng lân đỏ và lân trắng lượn khắp đội hình, đánh 12 cú, rồi bổ đầu lân lửa xuống, gây tổng 200% Công lên mỗi địch. Cú cuối nhả hết [Nuốt Đòn], chia đều cho các địch còn đứng.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
