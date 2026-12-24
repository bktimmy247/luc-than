// Đinh Ba Hải Tặc Câm — Đấu sĩ (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/dinh-ba-hai-tac-cam/hero.json; rules live in splus-mechanics AUTHORED_HIT.dinh_ba_hai_tac_cam.
export const DINH_BA_HAI_TAC_CAM_KIT = Object.freeze({
  id: 'hero_splus_dinh_ba_hai_tac_cam',
  key: 'dinh_ba_hai_tac_cam',
  passive: Object.freeze({ name: "Thiên Phú Đinh" }),
  basic: Object.freeze({ name: "Đòn Đinh", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Thiết Neo Trấn Hải", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const DINH_BA_HAI_TAC_CAM_HERO = Object.freeze({
  id: 'hero_splus_dinh_ba_hai_tac_cam', key: 'dinh_ba_hai_tac_cam', number: null, catalogKind: 'authored-extra',
  name: "Đinh Ba Hải Tặc Câm", fullName: "Đinh Ba Hải Tặc Câm — Đấu sĩ", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'duelist',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'dinh-ba-hai-tac-cam/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Đinh Ba Hải Tặc Câm, tướng hệ Thủy giữ vai trò đấu sĩ trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Đinh Ba Hải Tặc Câm đã sẵn sàng.", ultimate: "Đinh Ba Hải Tặc Câm tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/dinh-ba-hai-tac-cam/portrait-122c7931.webp' }),
  iconId: 'splus.dinh_ba_hai_tac_cam.ultimate', passiveName: "Thiên Phú Đinh",
  passive: Object.freeze({ id: 'dinh_ba_hai_tac_cam.passive', name: "Thiên Phú Đinh", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'dinh_ba_hai_tac_cam.basic', name: "Xiên Bổng Quật Sấp", description: "Lao tới xiên một địch, nhấc bổng qua đầu rồi quật sấp xuống đất; chảy máu 15% công mỗi lượt cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'dinh_ba_hai_tac_cam.skill', name: "Đòn Đinh", description: "Alias hiển thị của đòn thường, Đinh Ba Hải Tặc Câm không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'dinh_ba_hai_tac_cam.ultimate', name: "Thiết Neo Trấn Hải", description: "Hải tặc quay mỏ neo xích ném ghim địch, giật cả neo lẫn địch lên trời rồi quật xuống giữa cột nước; giảm giáp 20% cho mục tiêu trong 2 lượt.", target: '1 địch',
      effects: [{"do":"status","who":"target","status":"armorDown","value":0.2,"turns":2}], cost: 60, cooldown: 0 })
  })
});
