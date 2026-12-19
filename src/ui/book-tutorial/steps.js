// Thiên Thư — nội dung 7 trang hướng dẫn đầu game (bản thử).
// Owner 18/12/2026: khởi đầu kiểu gacha với bé An. Bé An một mình chưa thắng nổi ải 1-1, nên hai trang Lời Tựa
// dẫn tới Chiêu Mộ và lượt ×10 quà tân thủ trước trận đầu; hai trang này chỉ hiện với tài khoản có quà
// (starterPull), save cũ bắt đầu thẳng từ Trang Một.
// Mỗi trang dạy một việc; sách gập lại, người chơi làm thật, xong việc thì mở trang kế.
(function (g) {
  'use strict';
  if (g.HonVietBookSteps) return;
  const STEPS = [
    {
      key: 'summon',
      left: { key: 'summon-l', kicker: 'Thiên Thư · Lời Tựa', title: 'Gọi Bạn Đồng Hành', plate: { img: 'hall', crop: [0.08, 0.42, 0.84, 0.46] }, pageNo: 'i' },
      right: {
        key: 'summon-r', pageNo: 'ii',
        lines: ['Người Giữ Ấn, một mình khó đóng nổi sáu ấn.', 'Trước khi lên đường, Thiên Thư tặng ngươi một lượt gọi mười linh hồn.'],
        task: 'Chạm Mở Chiêu Mộ để tới Vòng Chiêu Mộ.'
      },
      cta: 'Mở Chiêu Mộ',
      go: 'summon',
      hint: 'Chạm Chiêu Mộ',
      target: '#hubScreen [data-art-go="summon"]',
      starterPull: true
    },
    {
      key: 'pull',
      left: { key: 'pull-l', kicker: 'Thiên Thư · Lời Tựa', title: 'Mười Linh Hồn', plate: { img: 'hall', crop: [0.1, 0.04, 0.8, 0.4] }, pageNo: 'iii' },
      right: {
        key: 'pull-r', pageNo: 'iv',
        lines: ['Lư hương đã thắp. Lượt gọi này không tốn ngọc.', 'Mười lần gọi, chắc chắn có ba bạn đồng hành mới.'],
        task: 'Chạm x10 Miễn phí để gọi.'
      },
      cta: 'Thắp hương',
      hint: 'Chạm x10 miễn phí',
      target: '#hvSummonRoot .hva-x10',
      starterPull: true
    },
    {
      key: 'city',
      left: { key: 'city-l', kicker: 'Thiên Thư · Trang Một', title: 'Ấn Đã Nứt', plate: { img: 'city', crop: [0.05, 0.18, 0.9, 0.5] }, pageNo: 1 },
      right: {
        key: 'city-r', pageNo: 2,
        lines: ['Người Giữ Ấn, sáu ấn trấn giữ Lục Châu đã nứt.', 'Tàn Ảnh tràn khắp phố phường. Muốn đóng ấn, trước hết phải lên đường.'],
        task: 'Chạm Chinh Chiến ở Thành Chính để mở Giang Hồ Đồ.'
      },
      cta: 'Lên đường',
      hint: 'Chạm Chinh Chiến',
      target: '#hubScreen [data-art-go="campaign"]'
    },
    {
      key: 'map',
      left: { key: 'map-l', kicker: 'Thiên Thư · Trang Ba', title: 'Giang Hồ Đồ', plate: { img: 'map', crop: [0.08, 0.3, 0.84, 0.42] }, pageNo: 3 },
      right: {
        key: 'map-r', pageNo: 4,
        lines: ['Sáu dấu sáp trên cuộn là sáu ấn cần đóng.', 'Ấn Phố sáng nhất và gần nhất. Bắt đầu từ đó.'],
        task: 'Chạm Vào ải để xuống ải đầu.'
      },
      cta: 'Mở cuộn',
      hint: 'Chạm Vào ải',
      target: '#hvCampMap [data-cm-go]'
    },
    {
      key: 'challenge',
      left: { key: 'challenge-l', kicker: 'Thiên Thư · Trang Năm', title: 'Rút Kiếm', plate: { img: 'road', crop: [0.1, 0.2, 0.8, 0.6], overlay: 'sword' }, pageNo: 5 },
      right: {
        key: 'challenge-r', pageNo: 6,
        lines: ['Tướng của ngươi tự đánh quái quanh ải, gom vàng cả khi ngươi vắng mặt.', 'Muốn qua ải, phải hạ thủ lĩnh.'],
        task: 'Chạm Khiêu chiến để vào trận.'
      },
      cta: 'Rút kiếm',
      hint: 'Chạm Khiêu chiến',
      target: '#hvCampaignScene [data-hv-afk-challenge]'
    },
    {
      key: 'speed',
      left: { key: 'speed-l', kicker: 'Thiên Thư · Trang Bảy', title: 'Nhịp Trận', plate: { img: 'forest', crop: [0.1, 0.25, 0.8, 0.5] }, pageNo: 7 },
      right: {
        key: 'speed-r', pageNo: 8,
        lines: ['Hai đội đánh theo lượt. Tướng tự ra chiêu, đầy Nộ thì tung tuyệt kỹ.', 'Trận dài thì cứ thúc nhịp lên.'],
        task: 'Chạm ô tốc độ ×1 để xem nhanh gấp đôi.'
      },
      cta: 'Vào trận',
      hint: 'Chạm để đánh nhanh',
      target: '#embeddedSpeedBadge',
      inBattle: true
    },
    {
      key: 'final',
      left: { key: 'final-l', kicker: 'Thiên Thư · Trang Chín', title: 'Ấn Đầu Đã Khắc', plate: { img: 'city', crop: [0.1, 0.05, 0.8, 0.45] }, pageNo: 9 },
      right: {
        key: 'final-r', pageNo: 10,
        lines: ['Trận đầu đã xong.', 'Từ đây, Thiên Thư giao giang hồ lại cho ngươi. Năm ấn còn lại đang chờ.'],
        task: null
      },
      cta: 'Khép Thiên Thư',
      stamp: true,
      final: true
    }
  ];
  const IMAGES = {
    paper: 'assets/ui/kit/ghd/parchment.webp',
    tassel: 'assets/ui/kit/ghd/tassel.webp',
    seal: 'assets/ui/chapter-transition/red-seal-v3220.png',
    city: 'assets/hub/an-ba-dao/main-city-tower-cranes-v1.webp',
    map: 'assets/ui/campaign/giang-ho-do.webp',
    road: 'assets/ui/campaign/campaign-road-v2.webp',
    sword: 'assets/ui/campaign/challenge-sword-v2.webp',
    forest: 'assets/ui/campaign/forest-map-v1.webp',
    hall: 'assets/ui/summon/summon-hall.jpg',
    // Bìa Thiên Thư anh Cuong vẽ (18/12/2026): da đỏ, mặt trống đồng, chim hạc, ngọc bích.
    // Khóa cài tách riêng để vẫn bật ra khi mở sách. Thiếu ảnh thì vẽ bìa da xanh cũ bằng code.
    cover: 'assets/ui/thien-thu/bia-thien-thu-v1.webp',
    coverClasp: 'assets/ui/thien-thu/khoa-thien-thu-v1.webp'
  };
  // Giọng đọc Thiên Thư (ElevenLabs eleven_v4, 17/12/2026): giọng nam Vinh, anh chọn sau khi nghe
  // thử giọng nữ miền Nam. Trang thiếu file thì im lặng.
  const VOICES = {
    nam: {
      // Câu chào mừng nằm ở trang đầu (summon); trang Thành Chính đọc câu không có lời chào.
      // File Thành Chính đổi tên vì /assets được cache 1 năm: giữ tên cũ thì máy đã chơi vẫn nghe bản có lời chào.
      summon: 'assets/audio/thien-thu/nam/0-summon.mp3',
      pull: 'assets/audio/thien-thu/nam/0-pull.mp3',
      city: 'assets/audio/thien-thu/nam/1-city-khong-chao.mp3',
      map: 'assets/audio/thien-thu/nam/2-map.mp3',
      challenge: 'assets/audio/thien-thu/nam/3-challenge.mp3',
      speed: 'assets/audio/thien-thu/nam/4-speed.mp3',
      final: 'assets/audio/thien-thu/nam/5-final.mp3'
    }
  };
  g.HonVietBookSteps = Object.freeze({ STEPS, IMAGES, VOICES, VOICE_DEFAULT: 'nam' });
})(typeof globalThis !== 'undefined' ? globalThis : window);
