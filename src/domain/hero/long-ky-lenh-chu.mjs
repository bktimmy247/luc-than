// Long Kỳ Lệnh Chủ — Thương Lệnh Điểm Tướng (scaffold 2026-12-21, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/long-ky-lenh-chu/hero.json; rules live in splus-mechanics AUTHORED_HIT.long_ky_lenh_chu.
export const LONG_KY_LENH_CHU_KIT = Object.freeze({
  id: 'hero_splus_long_ky_lenh_chu',
  key: 'long_ky_lenh_chu',
  passive: Object.freeze({ name: "Kỳ Lệnh Tụ Thế" }),
  basic: Object.freeze({ name: "Thương Lệnh Điểm Tướng", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Thiên Kỳ Xuyên Vân Trận", cost: 60, hits: 14, target: 'aoe_enemy', multiplier: 2 })
});

export const LONG_KY_LENH_CHU_HERO = Object.freeze({
  id: 'hero_splus_long_ky_lenh_chu', key: 'long_ky_lenh_chu', number: null, catalogKind: 'authored-extra',
  name: "Long Kỳ Lệnh Chủ", fullName: "Long Kỳ Lệnh Chủ — Thương Lệnh Điểm Tướng", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "Giáo cờ",
  profileVersion: 'long-ky-lenh-chu/2026-12-21-scaffold', gender: "Nữ", age: "Thanh niên",
  introduction: "Nữ tướng tuồng cầm giáo cờ, dựng trận Thiên Kỳ Xuyên Vân, mười bốn cây giáo cờ lần lượt xuyên phá đội hình địch.",
  voice: Object.freeze({ lobby: "Lệnh cờ đã hạ — kẻ nào dám đứng trước trận?", ultimate: "Thiên Kỳ Xuyên Vân Trận!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/long-ky-lenh-chu/portrait-a7507c40.webp' }),
  iconId: 'splus.long_ky_lenh_chu.ultimate', passiveName: "Kỳ Lệnh Tụ Thế",
  passive: Object.freeze({ id: 'long_ky_lenh_chu.passive', name: "Kỳ Lệnh Tụ Thế", target: 'Bản thân',
    description: "Mỗi lần đồng đội đánh trúng địch đang có [Tiêu Điểm], tướng được +5% Tốc độ, cộng dồn tối đa 4 tầng (+20%).",
    effects: [{"when":"always","do":"stat","stat":"speed","value":0.05,"perStack":"kyLenh"}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'long_ky_lenh_chu.basic', name: "Thương Lệnh Điểm Tướng", description: "Đâm 1 mục tiêu, 100% Công. Gắn [Tiêu Điểm] 2 lượt: mục tiêu giảm nhẹ Phòng thủ (12%).", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'long_ky_lenh_chu.skill', name: "Thương Lệnh Điểm Tướng", description: "Alias hiển thị của đòn thường, Long Kỳ Lệnh Chủ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'long_ky_lenh_chu.ultimate', name: "Thiên Kỳ Xuyên Vân Trận", description: "14 giáo cờ xoay thành ống rồi lần lượt lao xuyên địch, mỗi cây nổ tại chỗ xuyên rồi bay ra khỏi màn hình. Tổng 200% Công × số địch còn sống, chia đều cho 14 cây. Phân giáo đều cho các địch còn sống, mục tiêu có [Tiêu Điểm] nhận giáo trước. Địch chết giữa chừng: giáo còn lại chuyển sang địch máu thấp nhất còn sống. Cây giáo cuối: chắc chắn Phá Giáp 2 lượt lên mục tiêu có [Tiêu Điểm] (nếu còn sống).", target: 'Toàn bộ địch',
      effects: [], cost: 60, cooldown: 0 })
  })
});
