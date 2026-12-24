// Quả Nhân Không Mặt — Hồi máu (hút máu) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/qua-nhan-khong-mat/hero.json; rules live in splus-mechanics AUTHORED_HIT.qua_nhan_khong_mat.
export const QUA_NHAN_KHONG_MAT_KIT = Object.freeze({
  id: 'hero_splus_qua_nhan_khong_mat',
  key: 'qua_nhan_khong_mat',
  passive: Object.freeze({ name: "Thiên Phú Quả" }),
  basic: Object.freeze({ name: "Đòn Quả", cost: 0, hits: 1, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Quả", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const QUA_NHAN_KHONG_MAT_HERO = Object.freeze({
  id: 'hero_splus_qua_nhan_khong_mat', key: 'qua_nhan_khong_mat', number: null, catalogKind: 'authored-extra',
  name: "Quả Nhân Không Mặt", fullName: "Quả Nhân Không Mặt — Hồi máu (hút máu)", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'healer',
  recommendedSlots: [3,4,5], weapon: "",
  profileVersion: 'qua-nhan-khong-mat/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Quả Nhân Không Mặt, tướng hệ Mộc giữ vai trò hồi máu (hút máu) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Quả Nhân Không Mặt đã sẵn sàng.", ultimate: "Quả Nhân Không Mặt tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/qua-nhan-khong-mat/portrait-de819c0e.webp' }),
  iconId: 'splus.qua_nhan_khong_mat.ultimate', passiveName: "Thiên Phú Quả",
  passive: Object.freeze({ id: 'qua_nhan_khong_mat.passive', name: "Thiên Phú Quả", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'qua_nhan_khong_mat.basic', name: "Ngửa Cổ Húc Đầu", description: "Chạy tới ngửa hẳn người ra sau rồi lấy cái đầu quả húc một cú choáng váng; hồi máu bản thân bằng 30% công.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'qua_nhan_khong_mat.skill', name: "Đòn Quả", description: "Alias hiển thị của đòn thường, Quả Nhân Không Mặt không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'qua_nhan_khong_mat.ultimate', name: "Tuyệt Kỹ Quả", description: "Tướng dang tay, thân mình mọc cành lá vươn cao rồi rung mạnh; hồi máu đồng đội bằng 60% công, hút máu 15% cho đồng đội trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"heal","who":"allies","pctAtk":0.6},{"do":"status","who":"allies","status":"lifesteal","value":0.15,"turns":2}], cost: 60, cooldown: 0 })
  })
});
