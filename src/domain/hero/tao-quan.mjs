// Táo Quân (tạo hình chủ dự án duyệt 29/12/2026). Presentation lives in
// assets/characters/tao-quan/hero.json; rules live in splus-mechanics AUTHORED_HIT.tao_quan.
export const TAO_QUAN_KIT = Object.freeze({
  id: 'hero_splus_tao_quan',
  key: 'tao_quan',
  passive: Object.freeze({ name: "Sổ Bếp Ghi Tội" }),
  basic: Object.freeze({ name: "Bút Than Gạch Sổ", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Dâng Sớ Chầu Trời", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 2 })
});

export const TAO_QUAN_HERO = Object.freeze({
  id: 'hero_splus_tao_quan', key: 'tao_quan', number: null, catalogKind: 'authored-extra',
  name: "Táo Quân", fullName: "Táo Quân", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'mystic',
  recommendedSlots: [3,4,5], weapon: "Bút than và sớ",
  profileVersion: 'tao-quan/2026-12-30', gender: "Nam", age: "Trung niên",
  introduction: "Ông quan giữ bếp nhà trời. Ai làm gì trong trận, ông đều chép vào sổ.",
  voice: Object.freeze({ lobby: "Tội của ai, ta đều chép trong sổ bếp này! Hôm nay dâng sớ lên trời, đừng hòng chối!", ultimate: "Dâng sớ chầu trời!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/tao-quan/portrait-7086aadb.webp' }),
  iconId: 'splus.tao_quan.ultimate', passiveName: "Sổ Bếp Ghi Tội",
  passive: Object.freeze({ id: 'tao_quan.passive', name: "Sổ Bếp Ghi Tội", target: 'Bản thân',
    description: "Mỗi lượt địch đánh trúng đội mình bị ghi 1 [Tội], lượt dùng tuyệt kỹ bị ghi 2, tối đa 5. Số [Tội] hiện trên đầu từng kẻ. Không giải được, chỉ mất khi Táo Quân ngã.",
    effects: ["Sổ Bếp Ghi Tội"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'tao_quan.basic', name: "Bút Than Gạch Sổ", description: "Vung bút lửa gạch một nét chéo lên kẻ mang nhiều [Tội] nhất, gây 100% Công, mỗi [Tội] trên người kẻ đó tăng thêm 8% sát thương. Sổ còn trắng thì đánh địch đối diện.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'tao_quan.skill', name: "Bút Than Gạch Sổ", description: "Alias hiển thị của đòn thường, Táo Quân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'tao_quan.ultimate', name: "Dâng Sớ Chầu Trời", description: "Tung dải sớ, nghìn nét chữ than quấn siết đội địch rồi bay lên trời, bện thành cá chép lửa khổng lồ lao xuống. Tổng sát thương bằng 200% Công nhân số địch còn sống: một nửa chia đều, một nửa chia theo [Tội], kẻ nhiều [Tội] chịu nặng hơn. Cuối chiêu dấu [Tội] nổ tung và sổ được xóa trắng.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
