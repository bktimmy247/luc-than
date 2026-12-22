// Tử Điệp Tiên - Vạn Điệp Hóa Kén (thiết kế chủ dự án duyệt 22/12/2026). Presentation lives in
// assets/characters/tu-diep-tien/hero.json; rules live in splus-mechanics AUTHORED_HIT.tu_diep_tien.
export const TU_DIEP_TIEN_KIT = Object.freeze({
  id: 'hero_splus_tu_diep_tien',
  key: 'tu_diep_tien',
  passive: Object.freeze({ name: "Phấn Điệp" }),
  basic: Object.freeze({ name: "Điệp Vũ Truyền Sinh", cost: 0, hits: 3, target: 'ally', multiplier: 0.45 }),
  ultimate: Object.freeze({ name: "Vạn Điệp Hóa Kén", cost: 60, hits: 1, target: 'aoe_ally', multiplier: 0.8 })
});

export const TU_DIEP_TIEN_HERO = Object.freeze({
  id: 'hero_splus_tu_diep_tien', key: 'tu_diep_tien', number: null, catalogKind: 'authored-extra',
  name: "Tử Điệp Tiên", fullName: "Tử Điệp Tiên - Vạn Điệp Hóa Kén", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "Linh điệp",
  profileVersion: 'tu-diep-tien/2026-12-22', gender: "Nữ", age: "Thanh niên",
  introduction: "Tiên tử cánh bướm tím chưa từng ra đòn. Mỗi cánh bướm nàng thả đi mang theo một phần sinh khí, và ai gục xuống cũng có một chiếc kén đợi sẵn.",
  voice: Object.freeze({ lobby: "Bướm đậu vai ai, người ấy sẽ bình an.", ultimate: "Vạn Điệp Hóa Kén!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/tu-diep-tien/portrait-6c1a0a11.webp' }),
  iconId: 'splus.tu_diep_tien.ultimate', passiveName: "Phấn Điệp",
  passive: Object.freeze({ id: 'tu_diep_tien.passive', name: "Phấn Điệp", target: 'Đồng đội được hồi máu',
    description: "Máu nàng hồi dư không mất đi mà thành máu tối đa cộng thêm trong 2 hiệp, nhiều nhất bằng 15% máu tối đa của người được hồi.",
    effects: ["Phấn Điệp"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'tu_diep_tien.basic', name: "Điệp Vũ Truyền Sinh", description: "Thả một cánh bướm xanh bay tới đồng đội còn ít % máu nhất, rồi chuyền sang hai người kế tiếp: hồi máu bằng 45%, 30% và 20% Công. Bướm đậu lại trên vai 2 hiệp: khi người đó trúng đòn, bướm tan ra và hồi thêm 15% Công. Khi chỉ còn một mình, bướm bay sang tấn công địch bằng 100% Công.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'tu_diep_tien.skill', name: "Điệp Vũ Truyền Sinh", description: "Alias hiển thị của đòn thường, Tử Điệp Tiên không có Skill tiêu hao riêng.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'tu_diep_tien.ultimate', name: "Vạn Điệp Hóa Kén", description: "Khép cánh rồi bung ra, đàn bướm quấn từng đồng đội vào kén. Kén nở, cả đội hồi máu bằng 80% Công. Trong 2 hiệp, đồng đội đầu tiên gục ngã sẽ hóa kén và sống lại với 25% máu.", target: 'Toàn đội',
      effects: ["Hồi máu 80% Công cho cả đội","Hồi sinh 1 đồng đội"], cost: 60, cooldown: 0 })
  })
});
