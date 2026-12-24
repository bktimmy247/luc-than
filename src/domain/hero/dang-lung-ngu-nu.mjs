// Đăng Lung Ngư Nữ — Pháp sư (làm chậm) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/dang-lung-ngu-nu/hero.json; rules live in splus-mechanics AUTHORED_HIT.dang_lung_ngu_nu.
export const DANG_LUNG_NGU_NU_KIT = Object.freeze({
  id: 'hero_splus_dang_lung_ngu_nu',
  key: 'dang_lung_ngu_nu',
  passive: Object.freeze({ name: "Thiên Phú Đăng" }),
  basic: Object.freeze({ name: "Đòn Đăng", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Đăng", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const DANG_LUNG_NGU_NU_HERO = Object.freeze({
  id: 'hero_splus_dang_lung_ngu_nu', key: 'dang_lung_ngu_nu', number: null, catalogKind: 'authored-extra',
  name: "Đăng Lung Ngư Nữ", fullName: "Đăng Lung Ngư Nữ — Pháp sư (làm chậm)", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'dang-lung-ngu-nu/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Đăng Lung Ngư Nữ, tướng hệ Thủy giữ vai trò pháp sư (làm chậm) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Đăng Lung Ngư Nữ đã sẵn sàng.", ultimate: "Đăng Lung Ngư Nữ tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/dang-lung-ngu-nu/portrait-efb6f1c6.webp' }),
  iconId: 'splus.dang_lung_ngu_nu.ultimate', passiveName: "Thiên Phú Đăng",
  passive: Object.freeze({ id: 'dang_lung_ngu_nu.passive', name: "Thiên Phú Đăng", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'dang_lung_ngu_nu.basic', name: "Quay Đèn Lấy Đà", description: "Xoay người quay đèn cá vàng mỗi lúc một nhanh rồi nện một cú văng địch; giảm tốc 15% cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'dang_lung_ngu_nu.skill', name: "Đòn Đăng", description: "Alias hiển thị của đòn thường, Đăng Lung Ngư Nữ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'dang_lung_ngu_nu.ultimate', name: "Tuyệt Kỹ Đăng", description: "Thiếu nữ nhảy vọt lên uốn đuôi cá, giơ cao đèn lồng rồi buông tay thả; giảm tốc 25% cho mục tiêu trong 2 lượt, chậm nộ 30% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"status","who":"target","status":"speedDown","value":0.25,"turns":2},{"do":"status","who":"target","status":"rageSlow","value":0.3,"turns":2}], cost: 60, cooldown: 0 })
  })
});
