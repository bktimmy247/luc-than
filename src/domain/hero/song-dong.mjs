// Âm Dương Song Đồng - Một Thân Hai Ngọn Đèn (ý tưởng chủ dự án duyệt 26/12/2026). Presentation lives in
// assets/characters/song-dong/hero.json; rules live in splus-mechanics AUTHORED_HIT.song_dong.
export const SONG_DONG_KIT = Object.freeze({
  id: 'hero_splus_song_dong',
  key: 'song_dong',
  passive: Object.freeze({ name: "Một Thân, Hai Ngọn Đèn" }),
  basic: Object.freeze({ name: "Thay Phiên Cầm Đèn", cost: 0, hits: 1, target: 'enemy', multiplier: 1 }),
  ultimate: Object.freeze({ name: "Song Đăng Luân Chuyển", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 1 })
});

export const SONG_DONG_HERO = Object.freeze({
  id: 'hero_splus_song_dong', key: 'song_dong', number: null, catalogKind: 'authored-extra',
  name: "Âm Dương Song Đồng", fullName: "Âm Dương Song Đồng - Một Thân Hai Ngọn Đèn", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'support',
  recommendedSlots: [3,4,5], weapon: "Đôi đèn lồng xích",
  profileVersion: 'song-dong/2026-12-27', gender: "Nam", age: "Thiếu niên",
  introduction: "Hai anh em sinh đôi ở chung một thân, mỗi người giữ một ngọn đèn. Đèn than để đốt đường, đèn vàng để dẫn người nhà về.",
  voice: Object.freeze({ lobby: "Đèn đỏ thì đốt, đèn vàng thì cứu. Hôm nay… ngươi muốn gặp ngọn nào?", ultimate: "Hai ngọn đèn, một đường về!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/song-dong/portrait-7ea15d73.webp' }),
  iconId: 'splus.song_dong.ultimate', passiveName: "Một Thân, Hai Ngọn Đèn",
  passive: Object.freeze({ id: 'song_dong.passive', name: "Một Thân, Hai Ngọn Đèn", target: 'Bản thân',
    description: "Mỗi trận một lần, khi trúng đòn chí tử, đèn vàng đỡ thay rồi tắt: Song Đồng ở lại với 30% máu, tăng 30% Công và từ đó chỉ đánh, không hồi máu nữa.",
    effects: ["Một Thân, Hai Ngọn Đèn"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'song_dong.basic', name: "Thay Phiên Cầm Đèn", description: "Lượt lẻ, người áo đen bước ra quật đèn than vào địch đối diện, gây 100% Công và thiêu đốt 15% Công mỗi hiệp trong 2 hiệp. Lượt chẵn, người áo trắng bước ra soi đèn vàng cho hai đồng đội ít % máu nhất, hồi 45% và 30% Công. Nếu cả đội đang đầy máu, lượt chẵn đổ dầu sang đèn than và quật luôn, mạnh thêm 30%.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'song_dong.skill', name: "Thay Phiên Cầm Đèn", description: "Alias hiển thị của đòn thường, Âm Dương Song Đồng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'song_dong.ultimate', name: "Song Đăng Luân Chuyển", description: "Hai anh em bước ra từ hai nửa thân. Người áo đen quật lửa than 40% Công lên cả đội địch, người áo trắng soi đèn vàng hồi 60% Công cho cả đội mình, rồi hai ngọn đèn va nhau nổ thêm 60% Công. Khi chỉ còn đèn than, chiêu thành Cô Đăng Cuồng Hỏa: ba nhịp lửa tổng 200% Công lên cả đội địch, không hồi máu.", target: 'Toàn bộ địch',
      effects: ["100% sát thương"], cost: 60, cooldown: 0 })
  })
});
