// Cân Hồn Phán Quan — Đột kích (xử trảm) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/can-hon-phan-quan/hero.json; rules live in splus-mechanics AUTHORED_HIT.can_hon_phan_quan.
export const CAN_HON_PHAN_QUAN_KIT = Object.freeze({
  id: 'hero_splus_can_hon_phan_quan',
  key: 'can_hon_phan_quan',
  passive: Object.freeze({ name: "Thiên Phú Cân" }),
  basic: Object.freeze({ name: "Đòn Cân", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Cân", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const CAN_HON_PHAN_QUAN_HERO = Object.freeze({
  id: 'hero_splus_can_hon_phan_quan', key: 'can_hon_phan_quan', number: null, catalogKind: 'authored-extra',
  name: "Cân Hồn Phán Quan", fullName: "Cân Hồn Phán Quan — Đột kích (xử trảm)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'can-hon-phan-quan/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Cân Hồn Phán Quan, tướng hệ Hỏa giữ vai trò đột kích (xử trảm) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Cân Hồn Phán Quan đã sẵn sàng.", ultimate: "Cân Hồn Phán Quan tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/can-hon-phan-quan/portrait-36c64fdf.webp' }),
  iconId: 'splus.can_hon_phan_quan.ultimate', passiveName: "Thiên Phú Cân",
  passive: Object.freeze({ id: 'can_hon_phan_quan.passive', name: "Thiên Phú Cân", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'can_hon_phan_quan.basic', name: "Sổ Tử Gạch Tên", description: "Đứng xa chấm bút son, gạch hai nét vào không trung, vết mực đỏ rạch chéo lên người một địch; chảy máu 15% công mỗi lượt cho mục tiêu trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'can_hon_phan_quan.skill', name: "Đòn Cân", description: "Alias hiển thị của đòn thường, Cân Hồn Phán Quan không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'can_hon_phan_quan.ultimate', name: "Tuyệt Kỹ Cân", description: "Phán quan đứng nghiêm, giơ cao lệnh bài rồi vung mạnh xuống như tuyên án; kết liễu kẻ dưới 22% máu.", target: '1 địch',
      effects: [{"do":"execute","belowHp":0.22}], cost: 60, cooldown: 0 })
  })
});
