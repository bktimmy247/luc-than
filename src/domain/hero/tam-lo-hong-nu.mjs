// Tâm Lô Hồng Nữ — Hồi máu (đổi máu) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/tam-lo-hong-nu/hero.json; rules live in splus-mechanics AUTHORED_HIT.tam_lo_hong_nu.
export const TAM_LO_HONG_NU_KIT = Object.freeze({
  id: 'hero_splus_tam_lo_hong_nu',
  key: 'tam_lo_hong_nu',
  passive: Object.freeze({ name: "Thiên Phú Tâm" }),
  basic: Object.freeze({ name: "Đòn Tâm", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Tâm", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const TAM_LO_HONG_NU_HERO = Object.freeze({
  id: 'hero_splus_tam_lo_hong_nu', key: 'tam_lo_hong_nu', number: null, catalogKind: 'authored-extra',
  name: "Tâm Lô Hồng Nữ", fullName: "Tâm Lô Hồng Nữ — Hồi máu (đổi máu)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'tam-lo-hong-nu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Tâm Lô Hồng Nữ, tướng hệ Hỏa giữ vai trò hồi máu (đổi máu) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Tâm Lô Hồng Nữ đã sẵn sàng.", ultimate: "Tâm Lô Hồng Nữ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/tam-lo-hong-nu/portrait-6f6c7fa6.webp' }),
  iconId: 'splus.tam_lo_hong_nu.ultimate', passiveName: "Thiên Phú Tâm",
  passive: Object.freeze({ id: 'tam_lo_hong_nu.passive', name: "Thiên Phú Tâm", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'tam_lo_hong_nu.basic', name: "Đòn Tâm", description: "Thiếu nữ cầm quả bom lửa hình trái tim trên tay, rút ngòi bom rồi xoay người ném mạnh theo đường cầu vồng sang bên phải; hồi máu đồng đội ít máu nhất bằng 40% công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'tam_lo_hong_nu.skill', name: "Đòn Tâm", description: "Alias hiển thị của đòn thường, Tâm Lô Hồng Nữ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'tam_lo_hong_nu.ultimate', name: "Tuyệt Kỹ Tâm", description: "Thiếu nữ liên tục rút nhiều quả bom lửa hình trái tim, châm ngòi rồi ném thành từng loạt theo đường cầu vồng bao phủ phía bên phải; hồi máu đồng đội bằng 70% công, thiêu đốt 20% công mỗi lượt cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"heal","who":"allies","pctAtk":0.7},{"do":"status","who":"target","status":"burn","pctAtk":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
