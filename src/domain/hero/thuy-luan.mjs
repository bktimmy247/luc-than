// Thủy Luân Sơn Nữ (ý tưởng chủ dự án duyệt 27/12/2026). Presentation lives in
// assets/characters/thuy-luan/hero.json; rules live in splus-mechanics AUTHORED_HIT.thuy_luan.
export const THUY_LUAN_KIT = Object.freeze({
  id: 'hero_splus_thuy_luan',
  key: 'thuy_luan',
  passive: Object.freeze({ name: "Nước Chảy Chỗ Trũng" }),
  basic: Object.freeze({ name: "Múc Đầy Đổ Vơi", cost: 0, hits: 1, target: 'ally', multiplier: 1.3 }),
  ultimate: Object.freeze({ name: "Bình Thủy Tương Phùng", cost: 60, hits: 2, target: 'aoe_ally', multiplier: 0.7 })
});

export const THUY_LUAN_HERO = Object.freeze({
  id: 'hero_splus_thuy_luan', key: 'thuy_luan', number: null, catalogKind: 'authored-extra',
  name: "Thủy Luân", fullName: "Thủy Luân Sơn Nữ", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "Gáo múc nước cán dài",
  profileVersion: 'thuy-luan/2026-12-27', gender: "Nữ", age: "Thanh niên",
  introduction: "Cô gái giữ guồng nước đầu bản. Theo cô, trong một đội không ai được khát khi người khác đang đầy.",
  voice: Object.freeze({ lobby: "Một người đầy, một người vơi à? Đưa gáo đây! Nước của bản ta, ai cũng phải có phần!", ultimate: "Nước lên! Chia đều!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/thuy-luan/portrait-5bced4b5.webp' }),
  iconId: 'splus.thuy_luan.ultimate', passiveName: "Nước Chảy Chỗ Trũng",
  passive: Object.freeze({ id: 'thuy_luan.passive', name: "Nước Chảy Chỗ Trũng", target: 'Bản thân',
    description: "Đầu mỗi hiệp, nếu người khỏe nhất và người yếu nhất trong đội chênh nhau hơn 30% máu thì người yếu nhất được hồi 50% Công.",
    effects: ["Nước Chảy Chỗ Trũng"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'thuy_luan.basic', name: "Múc Đầy Đổ Vơi", description: "Múc 8% máu tối đa của đồng đội khỏe nhất (còn trên 50% máu) rồi đổ gấp đôi lượng đó cho đồng đội ít % máu nhất, nhiều nhất 170% Công. Không múc được ai thì guồng tự hồi 100% Công. Máu bị múc không phải sát thương. Không đánh địch.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'thuy_luan.skill', name: "Múc Đầy Đổ Vơi", description: "Alias hiển thị của đòn thường, Thủy Luân không có Skill tiêu hao riêng.", target: 'Đồng đội ít máu', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'thuy_luan.ultimate', name: "Bình Thủy Tương Phùng", description: "Dựng guồng nước, đưa % máu của cả đội về mức trung bình, không ai mất quá 20% máu tối đa. Sau đó cả đội được hồi thêm 100% Công. Không gây sát thương.", target: 'Toàn đội',
      effects: ["70% sát thương"], cost: 60, cooldown: 0 })
  })
});
