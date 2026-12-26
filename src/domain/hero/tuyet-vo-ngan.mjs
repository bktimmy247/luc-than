// Tuyết Vô Ngân - Kiếm Khách Không Dấu Chân (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/tuyet-vo-ngan/hero.json; rules live in splus-mechanics AUTHORED_HIT.tuyet_vo_ngan.
export const TUYET_VO_NGAN_KIT = Object.freeze({
  id: 'hero_splus_tuyet_vo_ngan',
  key: 'tuyet_vo_ngan',
  passive: Object.freeze({ name: "Vết Tuyết Ngủ" }),
  basic: Object.freeze({ name: "Nhất Bộ Vô Ngân", cost: 0, hits: 1, target: 'enemy', multiplier: 0.4 }),
  ultimate: Object.freeze({ name: "Nhất Thiểm Khai Tuyết", cost: 60, hits: 4, target: 'enemy', multiplier: 2.8 })
});

export const TUYET_VO_NGAN_HERO = Object.freeze({
  id: 'hero_splus_tuyet_vo_ngan', key: 'tuyet_vo_ngan', number: null, catalogKind: 'authored-extra',
  name: "Tuyết Vô Ngân", fullName: "Tuyết Vô Ngân - Kiếm Khách Không Dấu Chân", rarity: 'S+', element: 'water', elementName: 'Thủy', role: 'assassin',
  recommendedSlots: [3,4,5], weapon: "Trường kiếm",
  profileVersion: 'tuyet-vo-ngan/2026-12-26', gender: "Nam", age: "Thanh niên",
  introduction: "Kiếm khách đến từ vùng tuyết, đi qua không để lại dấu chân. Kẻ bị chém thường chưa biết mình đã trúng kiếm, cho tới khi bông tuyết đầu tiên chạm vai.",
  voice: Object.freeze({ lobby: "Tuyết rơi không tiếng… kiếm của ta cũng vậy.", ultimate: "Lặng." }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/tuyet-vo-ngan/portrait-e9056f8c.webp' }),
  iconId: 'splus.tuyet_vo_ngan.ultimate', passiveName: "Vết Tuyết Ngủ",
  passive: Object.freeze({ id: 'tuyet_vo_ngan.passive', name: "Vết Tuyết Ngủ", target: 'Bản thân',
    description: "Mỗi đòn đánh thường để lại 1 [Vết Tuyết] trong 2 hiệp, chồng tối đa 3 vết, có vết mới thì tính lại thời gian. Mọi vết mở ra cùng lúc khi địch dùng tuyệt kỹ, khi đủ 3 vết hoặc khi hết hiệp, mỗi vết gây 90% Công. Mở từ 2 vết trở lên thì mỗi vết mạnh thêm 15%.",
    effects: ["Vết Tuyết Ngủ"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'tuyet_vo_ngan.basic', name: "Nhất Bộ Vô Ngân", description: "Lướt qua 1 địch, ưu tiên kẻ đang mang [Vết Tuyết], rồi tới kẻ có Công cao nhất. Gây ngay 40% Công và để lại 1 [Vết Tuyết].", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'tuyet_vo_ngan.skill', name: "Nhất Bộ Vô Ngân", description: "Alias hiển thị của đòn thường, Tuyết Vô Ngân không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'tuyet_vo_ngan.ultimate', name: "Nhất Thiểm Khai Tuyết", description: "Hạ thấp người rồi hóa ba vệt lam xuyên qua kẻ mang nhiều [Vết Tuyết] nhất, không có thì kẻ ít % máu nhất. Một nhịp lặng, bông tuyết chạm vai, mọi vết chém nở thành cành băng rồi vỡ vụn. Tổng 200% Công nhân số địch còn sống (thấp nhất 280%), hơn nửa dồn vào cú cuối. Mọi [Vết Tuyết] trên kẻ đó mở theo cùng lúc.", target: '1 địch',
      effects: ["280% sát thương"], cost: 60, cooldown: 0 })
  })
});
