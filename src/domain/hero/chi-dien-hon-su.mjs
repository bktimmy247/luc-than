// Chỉ Diện Hồn Sư — Pháp sư (nguyền hồn) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/chi-dien-hon-su/hero.json; rules live in splus-mechanics AUTHORED_HIT.chi_dien_hon_su.
export const CHI_DIEN_HON_SU_KIT = Object.freeze({
  id: 'hero_splus_chi_dien_hon_su',
  key: 'chi_dien_hon_su',
  passive: Object.freeze({ name: "Thiên Phú Chỉ" }),
  basic: Object.freeze({ name: "Đòn Chỉ", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Chỉ", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const CHI_DIEN_HON_SU_HERO = Object.freeze({
  id: 'hero_splus_chi_dien_hon_su', key: 'chi_dien_hon_su', number: null, catalogKind: 'authored-extra',
  name: "Chỉ Diện Hồn Sư", fullName: "Chỉ Diện Hồn Sư — Pháp sư (nguyền hồn)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'chi-dien-hon-su/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Chỉ Diện Hồn Sư, tướng hệ Hỏa giữ vai trò pháp sư (nguyền hồn) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Chỉ Diện Hồn Sư đã sẵn sàng.", ultimate: "Chỉ Diện Hồn Sư tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/chi-dien-hon-su/portrait-f60ea187.webp' }),
  iconId: 'splus.chi_dien_hon_su.ultimate', passiveName: "Thiên Phú Chỉ",
  passive: Object.freeze({ id: 'chi_dien_hon_su.passive', name: "Thiên Phú Chỉ", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'chi_dien_hon_su.basic', name: "Gấp Người Như Giấy", description: "Đứng xa vẫy tay gấp dọc một địch như tờ giấy, chụp tay gấp ngang bẹp xuống đất rồi bung ra; giảm công 10% cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'chi_dien_hon_su.skill', name: "Đòn Chỉ", description: "Alias hiển thị của đòn thường, Chỉ Diện Hồn Sư không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'chi_dien_hon_su.ultimate', name: "Tuyệt Kỹ Chỉ", description: "Hồn sư gỡ mặt nạ của mình ném lên cao, dang hai tay ra như điều khiển rối; câm lặng cho mục tiêu trong 1 lượt (40% xác suất), giảm hồi máu 30% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"silence","turns":1,"chance":0.4},{"do":"status","who":"target","status":"healDown","value":0.3,"turns":2}], cost: 60, cooldown: 0 })
  })
});
