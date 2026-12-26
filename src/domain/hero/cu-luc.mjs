// Cự Lực Đô Vật - Ngàn Cân Giữa Sới (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/cu-luc/hero.json; rules live in splus-mechanics AUTHORED_HIT.cu_luc.
export const CU_LUC_KIT = Object.freeze({
  id: 'hero_splus_cu_luc',
  key: 'cu_luc',
  passive: Object.freeze({ name: "Trụ Đất Ngàn Cân" }),
  basic: Object.freeze({ name: "Quăng Người Như Quăng Bị", cost: 0, hits: 1, target: 'enemy', multiplier: 0.65 }),
  ultimate: Object.freeze({ name: "Cả Sới Cùng Bay", cost: 60, hits: 4, target: 'aoe_enemy', multiplier: 2 })
});

export const CU_LUC_HERO = Object.freeze({
  id: 'hero_splus_cu_luc', key: 'cu_luc', number: null, catalogKind: 'authored-extra',
  name: "Cự Lực Đô Vật", fullName: "Cự Lực Đô Vật - Ngàn Cân Giữa Sới", rarity: 'S+', element: 'earth', elementName: 'Thổ', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "Găng đầu hổ",
  profileVersion: 'cu-luc/2026-12-26', gender: "Nam", age: "Thanh niên",
  introduction: "Vô địch hội vật làng, đeo đôi găng đầu hổ to hơn cả đầu mình. Cậu chưa từng cầm vũ khí nào, vì vũ khí của cậu là kẻ đang đứng gần nhất.",
  voice: Object.freeze({ lobby: "Vào sới đi! Đá ngàn cân ta còn nhấc được, huống chi là ngươi.", ultimate: "Cả sới, cùng bay." }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/cu-luc/portrait-dc8c4517.webp' }),
  iconId: 'splus.cu_luc.ultimate', passiveName: "Trụ Đất Ngàn Cân",
  passive: Object.freeze({ id: 'cu_luc.passive', name: "Trụ Đất Ngàn Cân", target: 'Bản thân',
    description: "Kháng 30% khống chế và không bị dời khỏi ô. Kẻ vừa bị ném hoặc bị túm chân thì trúng [Lệch Thế]: chịu thêm 15% sát thương trong 1 hiệp.",
    effects: ["Trụ Đất Ngàn Cân"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'cu_luc.basic', name: "Quăng Người Như Quăng Bị", description: "Túm địch hàng trước đối diện, nhấc qua đầu rồi ném vào địch hàng sau đứng gần nhất. Mỗi kẻ nhận 65% Công. Kẻ bị đập nhận thêm 3% máu tối đa của kẻ bị ném, nhiều nhất 60% Công. Chỉ còn một địch thì quật tại chỗ, gây 130% Công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'cu_luc.skill', name: "Quăng Người Như Quăng Bị", description: "Alias hiển thị của đòn thường, Cự Lực Đô Vật không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'cu_luc.ultimate', name: "Cả Sới Cùng Bay", description: "Túm chân kẻ nhiều máu nhất, quay ba vòng như chong chóng, mỗi vòng quét cả đội địch 30% Công. Rồi tung tất cả lên trời cho rơi chồng thành một đống, kẻ nặng nhất rơi sau cùng, gây 110% Công. Tổng 200% Công lên mỗi địch, sau đó giảm 20% Giáp của mọi địch trong 2 hiệp.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
