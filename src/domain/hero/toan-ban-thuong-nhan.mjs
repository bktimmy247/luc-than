// Toán Bàn Thương Nhân — Xạ thủ (bạo kích) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/toan-ban-thuong-nhan/hero.json; rules live in splus-mechanics AUTHORED_HIT.toan_ban_thuong_nhan.
export const TOAN_BAN_THUONG_NHAN_KIT = Object.freeze({
  id: 'hero_splus_toan_ban_thuong_nhan',
  key: 'toan_ban_thuong_nhan',
  passive: Object.freeze({ name: "Thiên Phú Toán" }),
  basic: Object.freeze({ name: "Đòn Toán", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Vạn Kim Toán Mệnh", cost: 60, hits: 2, target: 'aoe_enemy', multiplier: 2 })
});

export const TOAN_BAN_THUONG_NHAN_HERO = Object.freeze({
  id: 'hero_splus_toan_ban_thuong_nhan', key: 'toan_ban_thuong_nhan', number: null, catalogKind: 'authored-extra',
  name: "Toán Bàn Thương Nhân", fullName: "Toán Bàn Thương Nhân — Xạ thủ (bạo kích)", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'ranger',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'toan-ban-thuong-nhan/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Toán Bàn Thương Nhân, tướng hệ Kim giữ vai trò xạ thủ (bạo kích) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Toán Bàn Thương Nhân đã sẵn sàng.", ultimate: "Toán Bàn Thương Nhân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/toan-ban-thuong-nhan/portrait-923456fd.webp' }),
  iconId: 'splus.toan_ban_thuong_nhan.ultimate', passiveName: "Thiên Phú Toán",
  passive: Object.freeze({ id: 'toan_ban_thuong_nhan.passive', name: "Thiên Phú Toán", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'toan_ban_thuong_nhan.basic', name: "Thiềm Thừ Đòi Nợ", description: "Tung tiền cổ gọi cóc vàng ba chân nhảy tới đớp một địch; tăng bạo kích 10% cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'toan_ban_thuong_nhan.skill', name: "Đòn Toán", description: "Alias hiển thị của đòn thường, Toán Bàn Thương Nhân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'toan_ban_thuong_nhan.ultimate', name: "Vạn Kim Toán Mệnh", description: "Thương nhân gọi thác tiền vàng đổ xuống chôn địch, địch hóa tượng vàng rồi nổ tung thành xu; tăng sát thương bạo kích 30% cho bản thân trong 2 lượt, kết liễu kẻ dưới 15% máu.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"self","status":"critDamage","value":0.3,"turns":2},{"do":"execute","belowHp":0.15}], cost: 60, cooldown: 0 })
  })
});
