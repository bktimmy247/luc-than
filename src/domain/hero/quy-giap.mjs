// Quy Giáp (tạo hình chủ dự án duyệt 29/12/2026). Presentation lives in
// assets/characters/quy-giap/hero.json; rules live in splus-mechanics AUTHORED_HIT.quy_giap.
export const QUY_GIAP_KIT = Object.freeze({
  id: 'hero_splus_quy_giap',
  key: 'quy_giap',
  passive: Object.freeze({ name: "Đòn Thấm Chậm" }),
  basic: Object.freeze({ name: "Mai Xoay", cost: 0, hits: 1, target: 'enemy', multiplier: 0.8 }),
  ultimate: Object.freeze({ name: "Hồ Gươm Dậy Sóng", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 1 })
});

export const QUY_GIAP_HERO = Object.freeze({
  id: 'hero_splus_quy_giap', key: 'quy_giap', number: null, catalogKind: 'authored-extra',
  name: "Quy Giáp", fullName: "Quy Giáp", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "Mai rùa thần",
  profileVersion: 'quy-giap/2026-12-30', gender: "Nam", age: "Già",
  introduction: "Lão tướng khoác mai rùa thần của hồ gươm. Đòn nào đánh vào mai cũng phải thấm từ từ.",
  voice: Object.freeze({ lobby: "Cứ việc đánh cho mỏi tay! Mai này của ta đã đỡ sóng gió cả ngàn năm rồi!", ultimate: "Hồ gươm dậy sóng!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/quy-giap/portrait-19555474.webp' }),
  iconId: 'splus.quy_giap.ultimate', passiveName: "Đòn Thấm Chậm",
  passive: Object.freeze({ id: 'quy_giap.passive', name: "Đòn Thấm Chậm", target: 'Bản thân',
    description: "Mỗi đòn đánh vào Quy Giáp chỉ gây ngay 40% sát thương. Trong 60% còn lại, mai giữ hẳn một phần tư, phần kia chia đều trừ dần vào cuối 3 hiệp. Hồi máu sẽ xóa phần đang chờ trước.",
    effects: ["Đòn Thấm Chậm"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'quy_giap.basic', name: "Mai Xoay", description: "Ôm mai lao tới xoay một vòng quật kẻ đối diện, gây 80% Công và giảm 15% Tốc của kẻ đó 1 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'quy_giap.skill', name: "Mai Xoay", description: "Alias hiển thị của đòn thường, Quy Giáp không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'quy_giap.ultimate', name: "Hồ Gươm Dậy Sóng", description: "Đấm xuống đất, rùa nước ngậm gươm nổi lên giữa sân địch, gươm nước giáng xuống rồi mặt hồ xoáy hút tất cả vào và vỡ tung. Tổng 100% Công lên mỗi địch, khiêu khích tất cả 1 lượt. Đồng đội được [Mai Che] 1 hiệp: một phần ba sát thương của mỗi đòn cũng thấm chậm như Quy Giáp.", target: 'Toàn bộ địch',
      effects: ["100% sát thương"], cost: 60, cooldown: 0 })
  })
});
