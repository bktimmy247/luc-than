// Bách Nhãn Đồng Nhân — Xạ thủ (bạo kích) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/bach-nhan-dong-nhan/hero.json; rules live in splus-mechanics AUTHORED_HIT.bach_nhan_dong_nhan.
export const BACH_NHAN_DONG_NHAN_KIT = Object.freeze({
  id: 'hero_splus_bach_nhan_dong_nhan',
  key: 'bach_nhan_dong_nhan',
  passive: Object.freeze({ name: "Thiên Phú Bách" }),
  basic: Object.freeze({ name: "Đòn Bách", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Bách", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const BACH_NHAN_DONG_NHAN_HERO = Object.freeze({
  id: 'hero_splus_bach_nhan_dong_nhan', key: 'bach_nhan_dong_nhan', number: null, catalogKind: 'authored-extra',
  name: "Bách Nhãn Đồng Nhân", fullName: "Bách Nhãn Đồng Nhân — Xạ thủ (bạo kích)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'ranger',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'bach-nhan-dong-nhan/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Bách Nhãn Đồng Nhân, tướng hệ Kim giữ vai trò xạ thủ (bạo kích) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Bách Nhãn Đồng Nhân đã sẵn sàng.", ultimate: "Bách Nhãn Đồng Nhân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bach-nhan-dong-nhan/portrait-4433178c.webp' }),
  iconId: 'splus.bach_nhan_dong_nhan.ultimate', passiveName: "Thiên Phú Bách",
  passive: Object.freeze({ id: 'bach_nhan_dong_nhan.passive', name: "Thiên Phú Bách", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bach_nhan_dong_nhan.basic', name: "Đòn Bách", description: "Đồng nhân dang rộng hai tay, các con mắt trên người cùng mở trừng nhìn về bên phải; tăng bạo kích 10% cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bach_nhan_dong_nhan.skill', name: "Đòn Bách", description: "Alias hiển thị của đòn thường, Bách Nhãn Đồng Nhân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bach_nhan_dong_nhan.ultimate', name: "Tuyệt Kỹ Bách", description: "Đồng nhân ngửa mặt lên, cả trăm con mắt mở toang phát sáng rồi cúi gập người nhắm thẳng về bên phải; tăng sát thương bạo kích 30% cho bản thân trong 2 lượt, kết liễu kẻ dưới 15% máu.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"self","status":"critDamage","value":0.3,"turns":2},{"do":"execute","belowHp":0.15}], cost: 60, cooldown: 0 })
  })
});
