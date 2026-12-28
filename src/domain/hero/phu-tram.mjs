// Dạ Hỏa Phu Trạm (ý tưởng chủ dự án duyệt 27/12/2026). Presentation lives in
// assets/characters/phu-tram/hero.json; rules live in splus-mechanics AUTHORED_HIT.phu_tram.
export const PHU_TRAM_KIT = Object.freeze({
  id: 'hero_splus_phu_tram',
  key: 'phu_tram',
  passive: Object.freeze({ name: "Lửa Không Được Tắt" }),
  basic: Object.freeze({ name: "Tiếp Đuốc", cost: 0, hits: 1, target: 'enemy', multiplier: 0.7 }),
  ultimate: Object.freeze({ name: "Thiên Lý Truyền Hỏa", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 1 })
});

export const PHU_TRAM_HERO = Object.freeze({
  id: 'hero_splus_phu_tram', key: 'phu_tram', number: null, catalogKind: 'authored-extra',
  name: "Phu Trạm", fullName: "Dạ Hỏa Phu Trạm", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'support',
  recommendedSlots: [3,4,5], weapon: "Ngọn đuốc đêm",
  profileVersion: 'phu-tram/2026-12-27', gender: "Nam", age: "Thanh niên",
  introduction: "Người chạy thư đêm chưa từng để tắt đuốc. Đuốc trao vào tay ai, người đó phải chạy tiếp.",
  voice: Object.freeze({ lobby: "Đêm dài thì mặc đêm dài! Cầm lấy đuốc, chạy theo ta!", ultimate: "Lửa không được tắt!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/phu-tram/portrait-7c478e61.webp' }),
  iconId: 'splus.phu_tram.ultimate', passiveName: "Lửa Không Được Tắt",
  passive: Object.freeze({ id: 'phu_tram.passive', name: "Lửa Không Được Tắt", target: 'Bản thân',
    description: "Người cầm [Đuốc] gục thì [Đuốc] tự chuyển sang đồng đội có Công cao nhất còn sống. Có người cầm [Đuốc] thì Phu Trạm được +10% Tốc.",
    effects: ["Lửa Không Được Tắt"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'phu_tram.basic', name: "Tiếp Đuốc", description: "Lao tới vụt ngọn đuốc vào địch đối diện, gây 70% Công, rồi trao [Đuốc] cho đồng đội có Công cao nhất: +15% Công trong 2 hiệp. Cả đội chỉ có một ngọn [Đuốc].", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'phu_tram.skill', name: "Tiếp Đuốc", description: "Alias hiển thị của đòn thường, Phu Trạm không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'phu_tram.ultimate', name: "Thiên Lý Truyền Hỏa", description: "Ba đường lửa xuyên qua cả ba hàng, gây tổng 100% Công lên mỗi địch. Xong chiêu, người cầm [Đuốc] đánh thường thêm 1 lượt ngay; chưa ai cầm thì trao [Đuốc] trước. Mỗi hiệp tặng nhiều nhất 1 lượt.", target: 'Toàn bộ địch',
      effects: ["100% sát thương"], cost: 60, cooldown: 0 })
  })
});
