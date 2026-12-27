// Dế Vương Thiết Cước - Vô Địch Sới Cỏ (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/de-vuong/hero.json; rules live in splus-mechanics AUTHORED_HIT.de_vuong.
export const DE_VUONG_KIT = Object.freeze({
  id: 'hero_splus_de_vuong',
  key: 'de_vuong',
  passive: Object.freeze({ name: "Gáy Thắng" }),
  basic: Object.freeze({ name: "Tung Càng Thách Đấu", cost: 0, hits: 2, target: 'enemy', multiplier: 1.1 }),
  ultimate: Object.freeze({ name: "Nhất Sới Định Vương", cost: 60, hits: 7, target: 'enemy', multiplier: 2.8 })
});

export const DE_VUONG_HERO = Object.freeze({
  id: 'hero_splus_de_vuong', key: 'de_vuong', number: null, catalogKind: 'authored-extra',
  name: "Dế Vương Thiết Cước", fullName: "Dế Vương Thiết Cước - Vô Địch Sới Cỏ", rarity: 'S+', element: 'wood', elementName: 'Mộc', role: 'striker',
  recommendedSlots: [0,1,2], weapon: "Đôi càng sắt",
  profileVersion: 'de-vuong/2026-12-26', gender: "Nam", age: "Thiếu niên",
  introduction: "Vô địch mọi sới chọi dế, chưa từng thua ai trong vòng cỏ của mình. Đã bị cậu thách thì trong sới chỉ còn hai người, và chỉ một người bước ra.",
  voice: Object.freeze({ lobby: "Sới này của ta! Ai dám bước vào… thì đừng hòng bước ra!", ultimate: "Vào sới!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/de-vuong/portrait-4ed5015c.webp' }),
  iconId: 'splus.de_vuong.ultimate', passiveName: "Gáy Thắng",
  passive: Object.freeze({ id: 'de_vuong.passive', name: "Gáy Thắng", target: 'Bản thân',
    description: "[Thách Đấu]: hai bên chỉ đánh được nhau, tuyệt kỹ đánh lan của kẻ đó cũng chỉ trúng Dế Vương, còn sát thương của những kẻ khác lên Dế Vương giảm 25%. Kẻ đang bị [Thách Đấu] gục thì Dế Vương hồi 25 nộ và tăng 10% Công tới hết trận, nhiều nhất 3 lần.",
    effects: ["Gáy Thắng"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'de_vuong.basic', name: "Tung Càng Thách Đấu", description: "Hất cằm thách rồi bật vào đá hai cú bằng càng lên địch hàng trước có Công cao nhất, mỗi cú 55% Công. Kẻ trúng cú thứ hai bị [Thách Đấu] trong 1 hiệp.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'de_vuong.skill', name: "Tung Càng Thách Đấu", description: "Alias hiển thị của đòn thường, Dế Vương Thiết Cước không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'de_vuong.ultimate', name: "Nhất Sới Định Vương", description: "Dậm chân, cỏ mọc vút thành vòng sới, kéo địch có Công cao nhất vào giữa. Đá liên hoàn sáu cú rồi lộn ngược tung cú quyết định, hất kẻ đó văng khỏi sới. Tổng 200% Công nhân số địch còn sống, thấp nhất 280% Công, hơn nửa dồn vào cú cuối, và đặt [Thách Đấu] 1 hiệp.", target: '1 địch',
      effects: ["280% sát thương"], cost: 60, cooldown: 0 })
  })
});
