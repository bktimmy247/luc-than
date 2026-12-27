// Lãng Thạch Tiểu Tử (ý tưởng chủ dự án duyệt 27/12/2026). Presentation lives in
// assets/characters/lang-thach/hero.json; rules live in splus-mechanics AUTHORED_HIT.lang_thach.
export const LANG_THACH_KIT = Object.freeze({
  id: 'hero_splus_lang_thach',
  key: 'lang_thach',
  passive: Object.freeze({ name: "Ba Nhịp Lên Tay" }),
  basic: Object.freeze({ name: "Thia Lia Ba Nhịp", cost: 0, hits: 5, target: 'aoe_enemy', multiplier: 1.25 }),
  ultimate: Object.freeze({ name: "Nhất Thạch Thiên Ba", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 2 })
});

export const LANG_THACH_HERO = Object.freeze({
  id: 'hero_splus_lang_thach', key: 'lang_thach', number: null, catalogKind: 'authored-extra',
  name: "Lãng Thạch", fullName: "Lãng Thạch Tiểu Tử", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'marksman',
  recommendedSlots: [3,4,5], weapon: "Đĩa đá thia lia",
  profileVersion: 'lang-thach/2026-12-27', gender: "Nam", age: "Thiếu niên",
  introduction: "Thiếu niên làng chài ném thia lia chưa từng thua ai. Với cậu, chỗ nào cũng là mặt nước.",
  voice: Object.freeze({ lobby: "Thia lia hả? Cả làng chài này chưa ai thắng nổi ta đâu. Đứng yên đó mà đếm nhé!", ultimate: "Đếm sóng đi!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/lang-thach/portrait-4aa3f3a0.webp' }),
  iconId: 'splus.lang_thach.ultimate', passiveName: "Ba Nhịp Lên Tay",
  passive: Object.freeze({ id: 'lang_thach.passive', name: "Ba Nhịp Lên Tay", target: 'Bản thân',
    description: "Mỗi lần đánh thường tích một nhịp Lên Tay. Đủ 3 nhịp thì đòn đánh thường kế tiếp nảy thêm 2 cú. Kẻ trúng từ 2 cú trong cùng một lượt bị giảm 15% Tốc trong 1 hiệp.",
    effects: ["Ba Nhịp Lên Tay"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'lang_thach.basic', name: "Thia Lia Ba Nhịp", description: "Vung đĩa đá vào địch đối diện gây 30% Công, viên đá văng ra nảy tiếp sang hai địch gần nhất, 40% rồi 55% Công. Ít địch thì đá nảy lại người cũ. Khi đã đủ ba nhịp Lên Tay, đá nảy thêm 2 cú, mỗi cú 55% Công.", target: 'Toàn bộ địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'lang_thach.skill', name: "Thia Lia Ba Nhịp", description: "Alias hiển thị của đòn thường, Lãng Thạch không có Skill tiêu hao riêng.", target: 'Toàn bộ địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'lang_thach.ultimate', name: "Nhất Thạch Thiên Ba", description: "Đánh toàn bộ địch, tổng 200% Công mỗi người. Xoay đĩa đá lướt qua đội hình địch hai lượt, mỗi lượt 55% Công và để lại vòng sóng quanh từng kẻ, rồi bổ xuống cho mọi vòng sóng khép lại, gây 90% Công.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
