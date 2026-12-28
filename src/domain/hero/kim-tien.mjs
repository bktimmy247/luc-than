// Kim Tiễn (tạo hình chủ dự án duyệt 28/12/2026). Presentation lives in
// assets/characters/kim-tien/hero.json; rules live in splus-mechanics AUTHORED_HIT.kim_tien.
export const KIM_TIEN_KIT = Object.freeze({
  id: 'hero_splus_kim_tien',
  key: 'kim_tien',
  passive: Object.freeze({ name: "Cắt Chỉ Mệnh" }),
  basic: Object.freeze({ name: "Một Nhát Gọn", cost: 0, hits: 1, target: 'enemy', multiplier: 1.2 }),
  ultimate: Object.freeze({ name: "Đoạn Mệnh Tuyến", cost: 60, hits: 3, target: 'enemy', multiplier: 2.8 })
});

export const KIM_TIEN_HERO = Object.freeze({
  id: 'hero_splus_kim_tien', key: 'kim_tien', number: null, catalogKind: 'authored-extra',
  name: "Kim Tiễn", fullName: "Kim Tiễn", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'assassin',
  recommendedSlots: [3,4,5], weapon: "Đại kéo",
  profileVersion: 'kim-tien/2026-12-28', gender: "Nam", age: "Trung niên",
  introduction: "Thợ cắt tóc dạo, tay kéo lành nghề. Tóc thì cắt cho gọn, còn chỉ mệnh thì cắt cho dứt.",
  voice: Object.freeze({ lobby: "Mời ngồi. Cắt tóc... hay cắt mệnh? Ngồi yên nhé, một nhát là xong.", ultimate: "Một nhát là xong!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/kim-tien/portrait-8a95139b.webp' }),
  iconId: 'splus.kim_tien.ultimate', passiveName: "Cắt Chỉ Mệnh",
  passive: Object.freeze({ id: 'kim_tien.passive', name: "Cắt Chỉ Mệnh", target: 'Bản thân',
    description: "Mỗi nhát kéo trúng cắt mất 4% máu tối đa gốc của mục tiêu tới hết trận, mỗi lần nhiều nhất bằng 100% Công, tối đa 5 nhát trên một người ([Đứt Chỉ]). Không giải được.",
    effects: ["Cắt Chỉ Mệnh"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'kim_tien.basic', name: "Một Nhát Gọn", description: "Kéo sập vào địch có % máu thấp nhất, gây 120% Công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'kim_tien.skill', name: "Một Nhát Gọn", description: "Alias hiển thị của đòn thường, Kim Tiễn không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'kim_tien.ultimate', name: "Đoạn Mệnh Tuyến", description: "Căng sợi chỉ mệnh của địch có % máu thấp nhất rồi cắt 3 nhát, tổng 200% Công × số địch còn sống, thấp nhất 280% Công. Nhát thứ ba cắt đứt sợi chỉ, bằng nửa tổng sát thương.", target: '1 địch',
      effects: ["280% sát thương"], cost: 60, cooldown: 0 })
  })
});
