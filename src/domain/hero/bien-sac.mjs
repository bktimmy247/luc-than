// Biến Sắc Quái Khách - Áo Mượn Trăm Màu (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/bien-sac/hero.json; rules live in splus-mechanics AUTHORED_HIT.bien_sac.
export const BIEN_SAC_KIT = Object.freeze({
  id: 'hero_splus_bien_sac',
  key: 'bien_sac',
  passive: Object.freeze({ name: "Áo Mượn Đủ Màu" }),
  basic: Object.freeze({ name: "Lưỡi Cuốn Đoạt Y", cost: 0, hits: 2, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Thiên Sắc Quy Không", cost: 60, hits: 6, target: 'enemy', multiplier: 2 })
});

export const BIEN_SAC_HERO = Object.freeze({
  id: 'hero_splus_bien_sac', key: 'bien_sac', number: null, catalogKind: 'authored-extra',
  name: "Biến Sắc Quái Khách", fullName: "Biến Sắc Quái Khách - Áo Mượn Trăm Màu", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'assassin',
  recommendedSlots: [3,4,5], weapon: "Song đao",
  profileVersion: 'bien-sac/2026-12-27', gender: "Nam", age: "Thanh niên",
  introduction: "Kẻ lạ mặt da đổi màu như tắc kè, chẳng ai biết màu thật của hắn. Thứ gì đẹp đẽ trên người kẻ khác, hắn mượn, và chưa từng trả.",
  voice: Object.freeze({ lobby: "Áo đẹp đấy! Cho ta mượn nhé… mượn rồi, ta không trả đâu!", ultimate: "Màu của ngươi, ta lấy!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bien-sac/portrait-d59f8af8.webp' }),
  iconId: 'splus.bien_sac.ultimate', passiveName: "Áo Mượn Đủ Màu",
  passive: Object.freeze({ id: 'bien_sac.passive', name: "Áo Mượn Đủ Màu", target: 'Bản thân',
    description: "Mỗi hiệu ứng có lợi trên người tăng 8% Công, tối đa 4 cái. Hiệu ứng cướp được giữ ít nhất 2 hiệp. Khiên và máu cộng thêm không cướp được.",
    effects: ["Áo Mượn Đủ Màu"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bien_sac.basic', name: "Lưỡi Cuốn Đoạt Y", description: "Áp sát kẻ địch mang nhiều hiệu ứng có lợi nhất, chém hai nhát tổng 110% Công. Nhát sau lột một hiệu ứng có lợi, ưu tiên cái còn lâu nhất, khoác lên mình. Nếu địch không có gì để lột, hắn tan vào nền, không ai nhắm được tới lượt sau của hắn (2 hiệp một lần).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bien_sac.skill', name: "Lưỡi Cuốn Đoạt Y", description: "Alias hiển thị của đòn thường, Biến Sắc Quái Khách không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bien_sac.ultimate', name: "Thiên Sắc Quy Không", description: "Tan vào nền rồi rạch năm nhát từ năm phía vào một kẻ địch, lột sạch mọi hiệu ứng có lợi còn hạn khoác lên mình. Màu rút được nuôi đầy một con tắc kè khổng lồ, rồi cú quất đuôi của nó làm mọi màu nổ tung. Tổng sát thương bằng 200% Công nhân số địch còn sống, ít nhất 280%.", target: '1 địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
