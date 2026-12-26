// Bích Diệp Thuyền Phu — Hồi máu (giải hiệu ứng) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/bich-diep-thuyen-phu/hero.json; rules live in splus-mechanics AUTHORED_HIT.bich_diep_thuyen_phu.
export const BICH_DIEP_THUYEN_PHU_KIT = Object.freeze({
  id: 'hero_splus_bich_diep_thuyen_phu',
  key: 'bich_diep_thuyen_phu',
  passive: Object.freeze({ name: "Thiên Phú Bích" }),
  basic: Object.freeze({ name: "Đòn Bích", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Bích", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const BICH_DIEP_THUYEN_PHU_HERO = Object.freeze({
  id: 'hero_splus_bich_diep_thuyen_phu', key: 'bich_diep_thuyen_phu', number: null, catalogKind: 'authored-extra',
  name: "Bích Diệp Thuyền Phu", fullName: "Bích Diệp Thuyền Phu — Hồi máu (giải hiệu ứng)", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'bich-diep-thuyen-phu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Bích Diệp Thuyền Phu, tướng hệ Thủy giữ vai trò hồi máu (giải hiệu ứng) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Bích Diệp Thuyền Phu đã sẵn sàng.", ultimate: "Bích Diệp Thuyền Phu tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bich-diep-thuyen-phu/portrait-a2853cdf.webp' }),
  iconId: 'splus.bich_diep_thuyen_phu.ultimate', passiveName: "Thiên Phú Bích",
  passive: Object.freeze({ id: 'bich_diep_thuyen_phu.passive', name: "Thiên Phú Bích", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bich_diep_thuyen_phu.basic', name: "Chèo Hất Tung", description: "Chèo tới gần, xoay mái chèo lấy đà rồi hất từ dưới lên, một địch lộn nhào trên không; hồi máu đồng đội ít máu nhất bằng 40% công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bich_diep_thuyen_phu.skill', name: "Đòn Bích", description: "Alias hiển thị của đòn thường, Bích Diệp Thuyền Phu không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bich_diep_thuyen_phu.ultimate', name: "Tuyệt Kỹ Bích", description: "Thuyền phu đứng trên mũi thuyền, cắm sào xuống rồi đẩy mạnh; hồi máu đồng đội bằng 60% công, giải 1 hiệu ứng xấu cho đồng đội.", target: 'Toàn bộ địch',
      effects: [{"do":"heal","who":"allies","pctAtk":0.6},{"do":"cleanse","who":"allies","count":1}], cost: 60, cooldown: 0 })
  })
});
