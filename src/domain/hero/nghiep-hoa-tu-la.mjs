// Nghiệp Hỏa Tu La — Đấu sĩ (Thần Ma) (scaffold 2026-11-23, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/nghiep-hoa-tu-la/hero.json; rules live in splus-mechanics AUTHORED_HIT.nghiep_hoa_tu_la.
export const NGHIEP_HOA_TU_LA_KIT = Object.freeze({
  id: 'hero_splus_nghiep_hoa_tu_la',
  key: 'nghiep_hoa_tu_la',
  passive: Object.freeze({ name: "Thiên Phú Nghiệp" }),
  basic: Object.freeze({ name: "Đòn Nghiệp", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Nghiệp", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const NGHIEP_HOA_TU_LA_HERO = Object.freeze({
  id: 'hero_splus_nghiep_hoa_tu_la', key: 'nghiep_hoa_tu_la', number: null, catalogKind: 'authored-extra',
  name: "Nghiệp Hỏa Tu La", fullName: "Nghiệp Hỏa Tu La — Đấu sĩ (Thần Ma)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'nghiep-hoa-tu-la/2026-11-23-scaffold', gender: "", age: "",
  introduction: "Nghiệp Hỏa Tu La, tướng hệ Hỏa giữ vai trò đấu sĩ (thần ma) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Nghiệp Hỏa Tu La đã sẵn sàng.", ultimate: "Nghiệp Hỏa Tu La tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/nghiep-hoa-tu-la/portrait-c04d9833.webp' }),
  iconId: 'splus.nghiep_hoa_tu_la.ultimate', passiveName: "Thiên Phú Nghiệp",
  passive: Object.freeze({ id: 'nghiep_hoa_tu_la.passive', name: "Thiên Phú Nghiệp", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'nghiep_hoa_tu_la.basic', name: "Lục Đạo Khép Vòng", description: "Sáu ngọn lửa rời sáu tay, khóa địch vào vòng luân hồi rồi khép lại; chảy máu 15% công mỗi lượt cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'nghiep_hoa_tu_la.skill', name: "Đòn Nghiệp", description: "Alias hiển thị của đòn thường, Nghiệp Hỏa Tu La không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'nghiep_hoa_tu_la.ultimate', name: "Tuyệt Kỹ Nghiệp", description: "Tu la gầm lên, ba khuôn mặt đổi sắc giận dữ, sáu tay kết ấn; giảm giáp 20% cho mục tiêu trong 2 lượt.", target: '1 địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
