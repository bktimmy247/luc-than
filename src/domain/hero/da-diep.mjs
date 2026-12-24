// Dạ Diệp - Lưỡi Hái Ma Nhãn (scaffold 2026-12-02, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/da-diep/hero.json; rules live in splus-mechanics AUTHORED_HIT.da_diep.
// Owner 21/12/2026 ("phân chia hệ cho đều ... tank thì phải trâu máu hoặc trâu giáp"): moved to Mộc as its SSR tank
// (armour-heavy). The ultimate deals half (82.5%), taunts every enemy hit for a turn and shields her for 18% max HP;
// attackers get a Ma Nhãn stack, as her passive always said.
export const DA_DIEP_KIT = Object.freeze({
  id: 'hero_splus_da_diep',
  key: 'da_diep',
  passive: Object.freeze({ name: "Ánh Nhìn Ác Mộng" }),
  basic: Object.freeze({ name: "Điệp Nhận Trảm Hồn", cost: 0, hits: 2, target: 'enemy', multiplier: 0.8 }),
  ultimate: Object.freeze({ name: "Vạn Nhãn Huyết Điệp", cost: 60, hits: 6, target: 'aoe_enemy', multiplier: 0.825, taunt: 1, shieldPctMaxHp: 0.18, turns: 2 })
});

export const DA_DIEP_HERO = Object.freeze({
  id: 'hero_splus_da_diep', key: 'da_diep', number: null, catalogKind: 'authored-extra',
  name: "Dạ Diệp", fullName: "Dạ Diệp - Lưỡi Hái Ma Nhãn", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "Lưỡi hái",
  profileVersion: 'da-diep/2026-12-02-scaffold', gender: "Nữ", age: "Thanh niên",
  introduction: "Lưỡi hái ma nhãn, mỗi nhát chém gieo một con mắt quỷ lên kẻ địch.",
  voice: Object.freeze({ lobby: "Ánh mắt ta, ngươi không thoát được.", ultimate: "Vạn nhãn, huyết điệp, hiện!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/da-diep/portrait-f7726a7c.webp' }),
  iconId: 'splus.da_diep.ultimate', passiveName: "Ánh Nhìn Ác Mộng",
  passive: Object.freeze({ id: 'da_diep.passive', name: "Ánh Nhìn Ác Mộng", target: 'Bản thân',
    description: "Kẻ địch tấn công Dạ Diệp bị gieo 1 tầng Ma Nhãn. Mỗi tầng giảm 3% Công và 3% Thủ của mục tiêu (tối đa 3 tầng). Khi mục tiêu mang Ma Nhãn bị hạ gục, Dạ Diệp nhận khiên 12% HP tối đa và +6% Công cộng dồn (tối đa 5 lần).",
    effects: [], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'da_diep.basic', name: "Móc Liềm Kéo Lê", description: "Dang cánh lướt tới móc liềm, kéo lê địch trên đất về rồi hất ngược lên không. Đánh 2 mục tiêu hàng trước, 80% Công. Gieo 1 tầng Ma Nhãn (tối đa 3 tầng); mục tiêu đã có Ma Nhãn thì hồi 25% sát thương đã gây.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'da_diep.skill', name: "Điệp Nhận Trảm Hồn", description: "Alias hiển thị của đòn thường, Dạ Diệp không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'da_diep.ultimate', name: "Vạn Nhãn Huyết Điệp", description: "82,5% Công lên toàn bộ địch. Gieo thêm 1 tầng Ma Nhãn lên mỗi địch và khiêu khích chúng 1 lượt. Địch đủ 3 tầng bị kích nổ: nhận 12% HP tối đa làm sát thương (giới hạn theo Công của Dạ Diệp), 40% cơ hội Mê Hoặc trong 1 lượt. Dạ Diệp nhận khiên 6% HP tối đa trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [], cost: 60, cooldown: 0 })
  })
});
