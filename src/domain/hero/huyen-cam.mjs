// Huyền Cầm Vô Mục - Một Dây Bảy Tiếng (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/huyen-cam/hero.json; rules live in splus-mechanics AUTHORED_HIT.huyen_cam.
export const HUYEN_CAM_KIT = Object.freeze({
  id: 'hero_splus_huyen_cam',
  key: 'huyen_cam',
  passive: Object.freeze({ name: "Nghe Phách Đếm Âm" }),
  basic: Object.freeze({ name: "Nhất Huyền Điểm Phách", cost: 0, hits: 2, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Thất Âm Tỏa Trận", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 2 })
});

export const HUYEN_CAM_HERO = Object.freeze({
  id: 'hero_splus_huyen_cam', key: 'huyen_cam', number: null, catalogKind: 'authored-extra',
  name: "Huyền Cầm Vô Mục", fullName: "Huyền Cầm Vô Mục - Một Dây Bảy Tiếng", rarity: 'S+', element: 'metal', elementName: 'Kim', role: 'support',
  recommendedSlots: [3,4,5], weapon: "Đàn bầu",
  profileVersion: 'huyen-cam/2026-12-26', gender: "Nam", age: "Trung niên",
  introduction: "Nhạc sư nhắm mắt đi giữa chiến trường với cây đàn bầu một dây. Anh không nhìn trận đấu, anh nghe nó: mỗi lần đồng đội ra tay là một nhịp, đủ nhịp thì dây tự ngân.",
  voice: Object.freeze({ lobby: "Ta không nhìn trận này… ta nghe nó. Và ngươi… vừa lỡ một nhịp.", ultimate: "Lắng." }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/huyen-cam/portrait-5815367d.webp' }),
  iconId: 'splus.huyen_cam.ultimate', passiveName: "Nghe Phách Đếm Âm",
  passive: Object.freeze({ id: 'huyen_cam.passive', name: "Nghe Phách Đếm Âm", target: 'Bản thân',
    description: "Đánh theo tiếng động nên không đòn nào bị trượt. Mỗi lần một người trong đội ra tay, kể cả chính mình, nhạc sư ghi 1 [Âm]. Đủ 7 [Âm], dây đàn tự ngân: gây 25% Công lên toàn bộ địch, người góp [Âm] thứ bảy hồi 15 nộ, rồi đếm lại từ đầu.",
    effects: ["Nghe Phách Đếm Âm"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'huyen_cam.basic', name: "Nhất Huyền Điểm Phách", description: "Gảy một tiếng, làn âm rạch qua địch đối diện, gây 80% Công. Tiếng vọng bật sang 1 địch đứng gần nhất, gây 30% Công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'huyen_cam.skill', name: "Nhất Huyền Điểm Phách", description: "Alias hiển thị của đòn thường, Huyền Cầm Vô Mục không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'huyen_cam.ultimate', name: "Thất Âm Tỏa Trận", description: "Kéo sợi dây duy nhất thành bảy dây giăng kín sân địch rồi chém ba nhịp trầm, bổng, dứt, gây tổng 100% Công lên toàn bộ địch. Sau chiêu để lại [Dây Căng] tới lượt kế của nhạc sư: mỗi lần một đồng đội ra tay, dây rung và chém toàn bộ địch thêm 20% Công, tối đa 5 lần.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
