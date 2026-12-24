// Xích Nhật Đao Đồng — Đột kích (bạo kích) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/xich-nhat-dao-dong/hero.json; rules live in splus-mechanics AUTHORED_HIT.xich_nhat_dao_dong.
export const XICH_NHAT_DAO_DONG_KIT = Object.freeze({
  id: 'hero_splus_xich_nhat_dao_dong',
  key: 'xich_nhat_dao_dong',
  passive: Object.freeze({ name: "Thiên Phú Xích" }),
  basic: Object.freeze({ name: "Đòn Xích", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Nhật Thực Trảm", cost: 60, hits: 1, target: 'enemy', multiplier: 2.8 })
});

export const XICH_NHAT_DAO_DONG_HERO = Object.freeze({
  id: 'hero_splus_xich_nhat_dao_dong', key: 'xich_nhat_dao_dong', number: null, catalogKind: 'authored-extra',
  name: "Xích Nhật Đao Đồng", fullName: "Xích Nhật Đao Đồng — Đột kích (bạo kích)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'xich-nhat-dao-dong/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Xích Nhật Đao Đồng, tướng hệ Hỏa giữ vai trò đột kích (bạo kích) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Xích Nhật Đao Đồng đã sẵn sàng.", ultimate: "Xích Nhật Đao Đồng tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/xich-nhat-dao-dong/portrait-fbc21872.webp' }),
  iconId: 'splus.xich_nhat_dao_dong.ultimate', passiveName: "Thiên Phú Xích",
  passive: Object.freeze({ id: 'xich_nhat_dao_dong.passive', name: "Thiên Phú Xích", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'xich_nhat_dao_dong.basic', name: "Hất Đao Bổ Không", description: "Chạy tới hất đao cho một địch bay lên, nhảy theo rồi bổ xuống từ trên không; tăng bạo kích 10% cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'xich_nhat_dao_dong.skill', name: "Đòn Xích", description: "Alias hiển thị của đòn thường, Xích Nhật Đao Đồng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'xich_nhat_dao_dong.ultimate', name: "Nhật Thực Trảm", description: "Cậu bé gọi mặt trời đen mọc phủ trời, nhảy lên chém đôi nó rồi bổ đao thẳng xuống địch; tăng sát thương bạo kích 30% cho bản thân trong 2 lượt, kết liễu kẻ dưới 15% máu.", target: '1 địch',
      effects: [{"do":"status","who":"self","status":"critDamage","value":0.3,"turns":2},{"do":"execute","belowHp":0.15}], cost: 60, cooldown: 0 })
  })
});
