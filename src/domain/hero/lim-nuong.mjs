// Lim Nương (tạo hình chủ dự án duyệt 28/12/2026). Presentation lives in
// assets/characters/lim-nuong/hero.json; rules live in splus-mechanics AUTHORED_HIT.lim_nuong.
export const LIM_NUONG_KIT = Object.freeze({
  id: 'hero_splus_lim_nuong',
  key: 'lim_nuong',
  passive: Object.freeze({ name: "Đóng Mở Theo Canh" }),
  basic: Object.freeze({ name: "Thúc Cổng", cost: 0, hits: 1, target: 'enemy', multiplier: 0.8 }),
  ultimate: Object.freeze({ name: "Lũy Tre Khép Cổng", cost: 60, hits: 2, target: 'aoe', multiplier: 1 })
});

export const LIM_NUONG_HERO = Object.freeze({
  id: 'hero_splus_lim_nuong', key: 'lim_nuong', number: null, catalogKind: 'authored-extra',
  name: "Lim Nương", fullName: "Lim Nương", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "Hai cánh cổng gỗ lim",
  profileVersion: 'lim-nuong/2026-12-30', gender: "Nữ", age: "Thanh niên",
  introduction: "Người giữ cổng làng. Hai cánh cổng gỗ lim nàng mang theo chưa từng để lọt một ai.",
  voice: Object.freeze({ lobby: "Cổng làng đã đóng. Muốn qua thì bước qua ta trước!", ultimate: "Đóng cổng!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/lim-nuong/portrait-12ed788c.webp' }),
  iconId: 'splus.lim_nuong.ultimate', passiveName: "Đóng Mở Theo Canh",
  passive: Object.freeze({ id: 'lim_nuong.passive', name: "Đóng Mở Theo Canh", target: 'Bản thân',
    description: "Hiệp lẻ cổng đóng: đòn đơn nhắm đồng đội hàng sau dội sang nàng và giảm 30%. Hiệp chẵn cổng mở: kẻ đánh trúng nàng ăn lại 50% Công, mỗi hành động một lần.",
    effects: ["Đóng Mở Theo Canh"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'lim_nuong.basic', name: "Thúc Cổng", description: "Thúc cánh cổng gỗ lim vào địch đối diện, gây 80% Công.", target: "1 địch", cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'lim_nuong.skill', name: "Thúc Cổng", description: "Alias hiển thị của đòn thường, Lim Nương không có Skill tiêu hao riêng.", target: "1 địch", cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'lim_nuong.ultimate', name: "Lũy Tre Khép Cổng", description: "Mở cổng làng hút cả đội địch vào trong rồi đóng sầm lại, cửa bung ra hất tất cả về chỗ cũ, tổng 100% Công lên mỗi địch. Cổng của nàng đóng ngay và đóng suốt hiệp sau.", target: "Toàn bộ địch",
      effects: ["Đóng Mở Theo Canh"], cost: 60, cooldown: 0 })
  })
});
