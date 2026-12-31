// Bù Nhìn (tạo hình chủ dự án duyệt 29/12/2026). Presentation lives in
// assets/characters/bu-nhin/hero.json; rules live in splus-mechanics AUTHORED_HIT.bu_nhin.
export const BU_NHIN_KIT = Object.freeze({
  id: 'hero_splus_bu_nhin',
  key: 'bu_nhin',
  passive: Object.freeze({ name: "Đứng Thay" }),
  basic: Object.freeze({ name: "Vung Sào Đuổi Quạ", cost: 0, hits: 1, target: 'enemy', multiplier: 0.8 }),
  ultimate: Object.freeze({ name: "Đồng Không Một Bóng", cost: 60, hits: 5, target: 'aoe_enemy', multiplier: 1 })
});

export const BU_NHIN_HERO = Object.freeze({
  id: 'hero_splus_bu_nhin', key: 'bu_nhin', number: null, catalogKind: 'authored-extra',
  name: "Bù Nhìn", fullName: "Bù Nhìn", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "Sào móng vuốt",
  profileVersion: 'bu-nhin/2026-12-31', gender: "Nam", age: "Không rõ",
  introduction: "Bù nhìn gác đồng thức dậy vì tiếng kêu của lũ trẻ chăn trâu. Con quạ trên vai là bạn, còn kẻ nào động tới bạn thì hắn đứng ra chịu thay.",
  voice: Object.freeze({ lobby: "Đồng này có ta đứng gác! Muốn đụng đến bạn ta, bước qua xác rơm này đã!", ultimate: "Đồng không một bóng!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/bu-nhin/portrait-8155d184.webp' }),
  iconId: 'splus.bu_nhin.ultimate', passiveName: "Đứng Thay",
  passive: Object.freeze({ id: 'bu_nhin.passive', name: "Đứng Thay", target: 'Bản thân',
    description: "Mỗi hiệp một lần, khi đồng đội còn dưới 50% máu sắp trúng đòn đơn, Bù Nhìn nhảy sang đứng thay và chỉ chịu 70% sát thương của đòn đó.",
    effects: ["Đứng Thay"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'bu_nhin.basic', name: "Vung Sào Đuổi Quạ", description: "Vung sào quật một địch, gây 80% Công và giảm 10% Công của kẻ đó trong 1 hiệp.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'bu_nhin.skill', name: "Vung Sào Đuổi Quạ", description: "Alias hiển thị của đòn thường, Bù Nhìn không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'bu_nhin.ultimate', name: "Đồng Không Một Bóng", description: "Đàn quạ rơm rỉa cả đội địch ba vòng rồi gom lại thành bù nhìn khổng lồ ôm sập xuống, khiêu khích 1 hiệp, tổng 100% Công lên mỗi địch. Rơm cháy hết thì mỗi đồng đội có một [Hình Rơm], đỡ hẳn đòn đơn kế tiếp trong 2 lượt.", target: 'Toàn bộ địch',
      effects: ["100% sát thương"], cost: 60, cooldown: 0 })
  })
});
