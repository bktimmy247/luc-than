// Diêm Nương (tạo hình chủ dự án duyệt 29/12/2026). Presentation lives in
// assets/characters/diem-nuong/hero.json; rules live in splus-mechanics AUTHORED_HIT.diem_nuong.
export const DIEM_NUONG_KIT = Object.freeze({
  id: 'hero_splus_diem_nuong',
  key: 'diem_nuong',
  passive: Object.freeze({ name: "Xát Muối" }),
  basic: Object.freeze({ name: "Hất Cào Muối", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Nắng Rút Biển Cạn", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 2 })
});

export const DIEM_NUONG_HERO = Object.freeze({
  id: 'hero_splus_diem_nuong', key: 'diem_nuong', number: null, catalogKind: 'authored-extra',
  name: "Diêm Nương", fullName: "Diêm Nương", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'marksman',
  recommendedSlots: [3,4,5], weapon: "Cào muối",
  profileVersion: 'diem-nuong/2026-12-31', gender: "Nữ", age: "Trẻ",
  introduction: "Cô gái ruộng muối che nửa mặt, vác cây cào rộng bằng cánh cửa. Địch càng nhiều vết, muối càng xót.",
  voice: Object.freeze({ lobby: "Muối của ta mặn lắm đấy! Đã có vết thương thì đừng đứng gần ta!", ultimate: "Nắng rút biển cạn!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/diem-nuong/portrait-c0bbea75.webp' }),
  iconId: 'splus.diem_nuong.ultimate', passiveName: "Xát Muối",
  passive: Object.freeze({ id: 'diem_nuong.passive', name: "Xát Muối", target: 'Bản thân',
    description: "Mỗi hiệu ứng xấu trên người địch làm đòn của Diêm Nương đau thêm 8%, tính nhiều nhất 5 cái.",
    effects: ["Xát Muối"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'diem_nuong.basic', name: "Hất Cào Muối", description: "Đứng xa hất cào muối vào kẻ dính nhiều hiệu ứng xấu nhất, gây 100% Công và kéo dài mọi hiệu ứng rút máu, giảm chỉ số trên người kẻ đó thêm 1 hiệp. Chưa ai dính gì thì đánh địch đối diện.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'diem_nuong.skill', name: "Hất Cào Muối", description: "Alias hiển thị của đòn thường, Diêm Nương không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'diem_nuong.ultimate', name: "Nắng Rút Biển Cạn", description: "Triều hồng tràn sân, nắng rút cạn nước, muối kết thành khối vuông ôm lấy cả đội địch. Diêm Nương kéo cào một đường, tất cả vỡ cùng lúc rồi muối rơi xuống xèo thêm một nhịp. Tổng 200% Công lên mỗi địch.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
