// Vạn Tượng Sơn Nhân — Pháp sư (triệu hồi) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/van-tuong-son-nhan/hero.json; rules live in splus-mechanics AUTHORED_HIT.van_tuong_son_nhan.
export const VAN_TUONG_SON_NHAN_KIT = Object.freeze({
  id: 'hero_splus_van_tuong_son_nhan',
  key: 'van_tuong_son_nhan',
  passive: Object.freeze({ name: "Thiên Phú Vạn" }),
  basic: Object.freeze({ name: "Đòn Vạn", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Vạn Sơn Khép Trời", cost: 60, hits: 2, target: 'aoe_enemy', multiplier: 2 })
});

export const VAN_TUONG_SON_NHAN_HERO = Object.freeze({
  id: 'hero_splus_van_tuong_son_nhan', key: 'van_tuong_son_nhan', number: null, catalogKind: 'authored-extra',
  name: "Vạn Tượng Sơn Nhân", fullName: "Vạn Tượng Sơn Nhân — Pháp sư (triệu hồi)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'van-tuong-son-nhan/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Vạn Tượng Sơn Nhân, tướng hệ Thổ giữ vai trò pháp sư (triệu hồi) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Vạn Tượng Sơn Nhân đã sẵn sàng.", ultimate: "Vạn Tượng Sơn Nhân tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/van-tuong-son-nhan/portrait-012593fe.webp' }),
  iconId: 'splus.van_tuong_son_nhan.ultimate', passiveName: "Thiên Phú Vạn",
  passive: Object.freeze({ id: 'van_tuong_son_nhan.passive', name: "Thiên Phú Vạn", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'van_tuong_son_nhan.basic', name: "Linh Sơn Giáng Thế", description: "Gọi một ngọn linh sơn rơi xuống đầu một địch; giảm giáp 10% cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'van_tuong_son_nhan.skill', name: "Đòn Vạn", description: "Alias hiển thị của đòn thường, Vạn Tượng Sơn Nhân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'van_tuong_son_nhan.ultimate', name: "Vạn Sơn Khép Trời", description: "Sơn nhân gọi núi trồi từ biển mây đội địch lên, núi ngược từ trời khép xuống rồi cả dãy núi vỡ tung; thêm sát thương 20% công lên toàn bộ địch, tạo khiên 8% máu tối đa cho đồng đội trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"damage","who":"enemies","pctAtk":0.2},{"do":"shield","who":"allies","pctMaxHp":0.08,"turns":2}], cost: 60, cooldown: 0 })
  })
});
