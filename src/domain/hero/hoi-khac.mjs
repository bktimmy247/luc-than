// Hồi Khắc Tiên Sinh - Người Vặn Ngược Kim Giờ (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/hoi-khac/hero.json; rules live in splus-mechanics AUTHORED_HIT.hoi_khac.
export const HOI_KHAC_KIT = Object.freeze({
  id: 'hero_splus_hoi_khac',
  key: 'hoi_khac',
  passive: Object.freeze({ name: "Nhớ Từng Khắc" }),
  basic: Object.freeze({ name: "Vặn Ngược Kim Giờ", cost: 0, hits: 1, target: 'ally', multiplier: 1.3 }),
  ultimate: Object.freeze({ name: "Vạn Khắc Quy Nguyên", cost: 60, hits: 2, target: 'aoe_ally', multiplier: 1.5 })
});

export const HOI_KHAC_HERO = Object.freeze({
  id: 'hero_splus_hoi_khac', key: 'hoi_khac', number: null, catalogKind: 'authored-extra',
  name: "Hồi Khắc Tiên Sinh", fullName: "Hồi Khắc Tiên Sinh - Người Vặn Ngược Kim Giờ", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "Chìa lên dây cót",
  profileVersion: 'hoi-khac/2026-12-27', gender: "Nam", age: "Lão niên",
  introduction: "Ông thợ đồng hồ già vác chiếc chìa lên dây cót dài hơn cả người. Vết thương nào ông cũng nhớ rõ giờ, nên vặn ngược lại được.",
  voice: Object.freeze({ lobby: "Vết thương nào mà chẳng có giờ của nó? Đưa đây… để lão vặn ngược lại cho!", ultimate: "Kim về mười hai giờ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/hoi-khac/portrait-4ba9fbf2.webp' }),
  iconId: 'splus.hoi_khac.ultimate', passiveName: "Nhớ Từng Khắc",
  passive: Object.freeze({ id: 'hoi_khac.passive', name: "Nhớ Từng Khắc", target: 'Bản thân',
    description: "Đầu mỗi hiệp, đồng đội nào không ít máu hơn đầu hiệp trước được tăng 10% Tốc trong hiệp đó.",
    effects: ["Nhớ Từng Khắc"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'hoi_khac.basic', name: "Vặn Ngược Kim Giờ", description: "Vặn kim đồng hồ chạy ngược cho đồng đội ít % máu nhất: trả lại 60% số máu người đó đã mất từ đầu hiệp trước, ít nhất 40% và nhiều nhất 130% Công.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'hoi_khac.skill', name: "Vặn Ngược Kim Giờ", description: "Alias hiển thị của đòn thường, Hồi Khắc Tiên Sinh không có Skill tiêu hao riêng.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'hoi_khac.ultimate', name: "Vạn Khắc Quy Nguyên", description: "Lên dây cót, mặt đồng hồ khổng lồ quay ngược dưới chân cả đội: mỗi người được trả lại 60% số máu đã mất từ đầu hiệp trước, ít nhất 50% và nhiều nhất 150% Công. Khi kim về đúng mười hai giờ, hiệu ứng xấu mới dính gần nhất của mỗi người bị xóa.", target: 'Toàn đội',
      effects: ["150% sát thương"], cost: 60, cooldown: 0 })
  })
});
