// Hoa Nghiệt Nữ — Pháp sư (hút máu) (scaffold 2026-11-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/hoa-nghiet-nu/hero.json; rules live in splus-mechanics AUTHORED_HIT.hoa_nghiet_nu.
export const HOA_NGHIET_NU_KIT = Object.freeze({
  id: 'hero_splus_hoa_nghiet_nu',
  key: 'hoa_nghiet_nu',
  passive: Object.freeze({ name: "Thiên Phú Hoa" }),
  basic: Object.freeze({ name: "Đòn Hoa", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Hoa", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const HOA_NGHIET_NU_HERO = Object.freeze({
  id: 'hero_splus_hoa_nghiet_nu', key: 'hoa_nghiet_nu', number: null, catalogKind: 'authored-extra',
  name: "Hoa Nghiệt Nữ", fullName: "Hoa Nghiệt Nữ — Pháp sư (hút máu)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'hoa-nghiet-nu/2026-11-21-scaffold', gender: "", age: "",
  introduction: "Hoa Nghiệt Nữ, tướng hệ Mộc giữ vai trò pháp sư (hút máu) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Hoa Nghiệt Nữ đã sẵn sàng.", ultimate: "Hoa Nghiệt Nữ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/hoa-nghiet-nu/portrait-375e9f40.webp' }),
  iconId: 'splus.hoa_nghiet_nu.ultimate', passiveName: "Thiên Phú Hoa",
  passive: Object.freeze({ id: 'hoa_nghiet_nu.passive', name: "Thiên Phú Hoa", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'hoa_nghiet_nu.basic', name: "Đòn Hoa", description: "Thiếu nữ hoa xoay chiếc ô hoa ăn thịt, miệng ô há rộng đớp mạnh về bên phải, rễ cây dưới chân trườn lên; hồi máu bản thân bằng 30% công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'hoa_nghiet_nu.skill', name: "Đòn Hoa", description: "Alias hiển thị của đòn thường, Hoa Nghiệt Nữ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'hoa_nghiet_nu.ultimate', name: "Tuyệt Kỹ Hoa", description: "Thiếu nữ hoa giơ cao chiếc ô, rễ cây và hoa nở rộ quanh người, ô hoa phình to há miệng hướng về phía trước; hồi máu đồng đội bằng 60% công, hút máu 15% cho đồng đội trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"heal","who":"allies","pctAtk":0.6},{"do":"status","who":"allies","status":"lifesteal","value":0.15,"turns":2}], cost: 60, cooldown: 0 })
  })
});
