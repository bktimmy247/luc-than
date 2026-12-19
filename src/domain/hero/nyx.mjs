// NYX - Lưỡi Đao Quá Tải (scaffold 2026-12-02, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/nyx/hero.json; rules live in splus-mechanics AUTHORED_HIT.nyx.
export const NYX_KIT = Object.freeze({
  id: 'hero_splus_nyx',
  key: 'nyx',
  passive: Object.freeze({ name: "Bình Chứa Quá Tải" }),
  basic: Object.freeze({ name: "Ma Trảo Xé Gió", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Tử Ảnh Xuyên Tâm", cost: 60, hits: 3, target: 'enemy', multiplier: 3.1 })
});

export const NYX_HERO = Object.freeze({
  id: 'hero_splus_nyx', key: 'nyx', number: null, catalogKind: 'authored-extra',
  name: "NYX", fullName: "NYX - Lưỡi Đao Quá Tải", rarity: 'S+', element: 'soul', elementName: 'Hỏa', role: 'assassin',
  recommendedSlots: [0,1,2], weapon: "Đao năng lượng cơ khí",
  profileVersion: 'nyx/2026-12-02-scaffold', gender: "Nữ", age: "Thanh niên",
  introduction: "Bình áp suất sau lưng sôi tím, mỗi nhát chém làm bình thêm nặng. Khi đầy, NYX quá tải và biến mất trong tàn ảnh.",
  voice: Object.freeze({ lobby: "Lưỡi đao đã khát máu.", ultimate: "Quá tải!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/nyx/portrait-ff255a87.webp' }),
  iconId: 'splus.nyx.ultimate', passiveName: "Bình Chứa Quá Tải",
  passive: Object.freeze({ id: 'nyx.passive', name: "Bình Chứa Quá Tải", target: 'Bản thân',
    description: "Áp Suất tối đa 5 tầng. Nhận 1 tầng khi đánh thường, khi chịu sát thương, hoặc khi có tướng trên sân gục. Mỗi tầng +8% Công, +5% Hút Máu. Ở 5 tầng: tự giải 1 khống chế, tăng mạnh Tốc Độ lượt kế tiếp, cường hóa ulti. Lần đầu nhận sát thương chí tử: giữ lại 1 HP và kích hoạt Quá Tải (1 lần/trận).",
    effects: [{"when":"hit","action":"basic","do":"stack","name":"apSuat","max":5},{"when":"always","do":"stat","stat":"attack","value":0.08,"perStack":"apSuat"},{"when":"always","do":"stat","stat":"lifesteal","value":0.05,"perStack":"apSuat"}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'nyx.basic', name: "Ma Trảo Xé Gió", description: "Gây 100% Công lên 1 mục tiêu, luôn chí mạng, và nhận 1 tầng Áp Suất. 50% tỉ lệ chém thêm 1 nhát 100% Công chí mạng. Hạ gục mục tiêu: truy kích, về vị trí rồi lao lên địch kế tiếp gây 200% Công chí mạng, và truy kích tiếp nếu lại hạ gục.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'nyx.skill', name: "Ma Trảo Xé Gió", description: "Alias hiển thị của đòn thường, NYX không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'nyx.ultimate', name: "Tử Ảnh Xuyên Tâm", description: "Dịch chuyển tới sát kẻ địch có % HP thấp nhất và chém 3 nhát: chém X, chém ngang, đâm xuyên kích nổ. Mọi nhát đều chí mạng, tổng 200% Công nhân số địch còn sống (thấp nhất 310%, tối đa 600%). Hạ gục: truy kích, về vị trí rồi lao lên địch kế tiếp gây 200% Công chí mạng, và truy kích tiếp nếu lại hạ gục.", target: '1 địch',
      effects: [], cost: 60, cooldown: 0 })
  })
});
