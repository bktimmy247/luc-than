// Thổ A — Hộ vệ (khiên) (scaffold 2026-11-29, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/tho-a/hero.json; rules live in splus-mechanics AUTHORED_HIT.tho_a.
export const THO_A_KIT = Object.freeze({
  id: 'hero_splus_tho_a',
  key: 'tho_a',
  passive: Object.freeze({ name: "Thạch Cốt Hộ Thân" }),
  basic: Object.freeze({ name: "Thương Phá Sa Trường", cost: 0, hits: 3, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Sa Trường Thiết Bích", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const THO_A_HERO = Object.freeze({
  id: 'hero_splus_tho_a', key: 'tho_a', number: null, catalogKind: 'authored-extra',
  name: "Thổ A", fullName: "Thổ A — Hộ vệ (khiên)", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'guardian',
  recommendedSlots: [1,2], weapon: "Trường thương và khiên tròn",
  profileVersion: 'tho-a/2026-11-29-scaffold', gender: "Nam", age: "",
  introduction: "Sa Trường Thiết Bích Thổ A, chiến binh du mục hệ Thổ đầu đội mũ lông, mình khoác giáp da đỏ viền vàng, tay trái khiên tròn tay phải trường thương bạc; hắn đứng chắn trước đội hình Lục Thần với vai hộ vệ (khiên).",
  voice: Object.freeze({ lobby: "Thổ A đã sẵn sàng.", ultimate: "Thổ A tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/tho-a/portrait-00000000.webp' }),
  iconId: 'splus.tho_a.ultimate', passiveName: "Thạch Cốt Hộ Thân",
  passive: Object.freeze({ id: 'tho_a.passive', name: "Thạch Cốt Hộ Thân", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'tho_a.basic', name: "Thương Phá Sa Trường", description: "Thổ A nhảy lên ném ba mũi trường thương bạc găm thẳng vào mục tiêu; tạo khiên 8% máu tối đa cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'tho_a.skill', name: "Thương Phá Sa Trường", description: "Alias hiển thị của đòn thường, Thổ A không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'tho_a.ultimate', name: "Sa Trường Thiết Bích", description: "Thổ A cắm thương xuống đất, cát vàng cuộn thành vòng quanh chân rồi khuỵu gối; khiên tròn bung sáng che hàng trước phe mình (khiên 12% máu tối đa, 2 lượt), rồi mưa giáo đâm chéo xuống toàn bộ hàng trước địch: sát thương chuẩn bằng 12% máu tối đa từng mục tiêu (bỏ qua giáp), địch càng nhiều máu thì càng đau.", target: 'Hàng trước địch',
      effects: [], cost: 60, cooldown: 0 })
  })
});
