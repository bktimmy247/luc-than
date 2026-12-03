// Băng Lang - Chiến Lang Sương Giá (scaffold 2026-12-03, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/bang-lang/hero.json; rules live in splus-mechanics AUTHORED_HIT.bang_lang.
export const BANG_LANG_KIT = Object.freeze({
  id: 'hero_splus_bang_lang',
  key: 'bang_lang',
  passive: Object.freeze({ name: "Huyết Thống Sói Tuyết" }),
  basic: Object.freeze({ name: "Phủ Sương Trọng Kích", cost: 0, hits: 1, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Băng Lang Hống Thiên", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 1.35 })
});

export const BANG_LANG_HERO = Object.freeze({
  id: 'hero_splus_bang_lang', key: 'bang_lang', number: null, catalogKind: 'authored-extra',
  name: "Băng Lang", fullName: "Băng Lang - Chiến Lang Sương Giá", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "Chiến rìu lưỡi băng và khiên cổ ngữ",
  profileVersion: 'bang-lang/2026-12-03-scaffold', gender: "Nam", age: "Trung niên",
  introduction: "Chiến binh tóc đỏ khoác da sói tuyết, rìu băng khắc cổ ngữ và tấm khiên pha lê. Hắn đứng chắn trước đội hình, gầm lên gọi bầy sói sương giá.",
  voice: Object.freeze({ lobby: "Bầy sói tuyết đã đánh hơi thấy ngươi.", ultimate: "Băng Lang hống thiên!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bang-lang/portrait-606122ee.webp' }),
  iconId: 'splus.bang_lang.ultimate', passiveName: "Huyết Thống Sói Tuyết",
  passive: Object.freeze({ id: 'bang_lang.passive', name: "Huyết Thống Sói Tuyết", target: 'Bản thân',
    description: "Khi đang có Khiên mà bị đánh, phản lại 8% HP tối đa và gây Tê Cóng 1 lượt lên kẻ tấn công. Mỗi 10% HP đã mất tăng 4% Giảm Sát Thương. Lần đầu HP xuống dưới 40%: giải toàn bộ hiệu ứng bất lợi và nhận Khiên Băng 20% HP tối đa (1 lần/trận).",
    effects: [], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bang_lang.basic', name: "Phủ Sương Trọng Kích", description: "Bổ rìu băng vào 1 mục tiêu hàng trước: 90% Công + 6% HP tối đa bản thân. 50% gây Tê Cóng (-20% Tốc Độ, 2 lượt). Nếu mục tiêu đã Tê Cóng, Băng Lang nhận Khiên Băng 8% HP tối đa.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bang_lang.skill', name: "Phủ Sương Trọng Kích", description: "Alias hiển thị của đòn thường, Băng Lang không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bang_lang.ultimate', name: "Băng Lang Hống Thiên", description: "Giáng rìu xuống hàng trước địch: 135% Công + 10% HP tối đa bản thân. Khiêu Khích 1 lượt kẻ địch có Công cao nhất. 45% Đóng Băng 1 lượt mục tiêu đang Tê Cóng. Khiên Cổ Ngữ: 25% HP tối đa cho bản thân và 12% cho toàn bộ đồng minh trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [], cost: 60, cooldown: 0 })
  })
});
