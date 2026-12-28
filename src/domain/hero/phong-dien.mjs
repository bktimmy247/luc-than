// Phong Diên Lãng Tử (ý tưởng chủ dự án duyệt 27/12/2026). Presentation lives in
// assets/characters/phong-dien/hero.json; rules live in splus-mechanics AUTHORED_HIT.phong_dien.
export const PHONG_DIEN_KIT = Object.freeze({
  id: 'hero_splus_phong_dien',
  key: 'phong_dien',
  passive: Object.freeze({ name: "Diều No Gió" }),
  basic: Object.freeze({ name: "Giật Dây Cắt Gió", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Già Thiên Diều Ảnh", cost: 60, hits: 4, target: 'aoe_enemy', multiplier: 2 })
});

export const PHONG_DIEN_HERO = Object.freeze({
  id: 'hero_splus_phong_dien', key: 'phong_dien', number: null, catalogKind: 'authored-extra',
  name: "Phong Diên", fullName: "Phong Diên Lãng Tử", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'ranger',
  recommendedSlots: [3,4,5], weapon: "Diều cung",
  profileVersion: 'phong-dien/2026-12-27', gender: "Nam", age: "Thanh niên",
  introduction: "Chàng trai lang thang theo gió, vai mang cánh diều dơi. Diều còn trên trời thì chàng còn thắng.",
  voice: Object.freeze({ lobby: "Gió lên rồi đó! Cái bóng che kín đầu các ngươi, là diều của ta!", ultimate: "Che kín trời đi!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/phong-dien/portrait-1ccceda6.webp' }),
  iconId: 'splus.phong_dien.ultimate', passiveName: "Diều No Gió",
  passive: Object.freeze({ id: 'phong_dien.passive', name: "Diều No Gió", target: 'Bản thân',
    description: "Diều có 3 tầng cao, vào trận ở tầng 1. Bị địch đánh mất máu thì diều tụt 1 tầng, mỗi hiệp nhiều nhất 1 lần. Cuối mỗi hiệp, diều tự phóng gió vào địch ít % máu nhất, gây 35%, 60% hoặc 90% Công theo tầng.",
    effects: ["Diều No Gió"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'phong_dien.basic', name: "Giật Dây Cắt Gió", description: "Giật dây, con diều phóng một lưỡi gió chém chéo xuống địch đối diện, gây 100% Công. Sau đòn này diều bay lên 1 tầng.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'phong_dien.skill', name: "Giật Dây Cắt Gió", description: "Alias hiển thị của đòn thường, Phong Diên không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'phong_dien.ultimate', name: "Già Thiên Diều Ảnh", description: "Buông hết dây, bóng diều khổng lồ quét qua toàn bộ địch 3 lượt rồi dây đứt quất ngang. Tổng 200% Công lên mỗi địch. Xong chiêu, chàng thả con diều mới ở tầng 1.", target: 'Toàn bộ địch',
      effects: ["200% sát thương"], cost: 60, cooldown: 0 })
  })
});
