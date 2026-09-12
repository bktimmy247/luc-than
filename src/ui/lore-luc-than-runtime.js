(() => {
  if (typeof document === 'undefined' || !document.body) return;

  const CHAPTERS = [
    { name: 'Ấn Phố', desc: 'Ấn thứ nhất nứt giữa phố. Ông Phở gánh nồi — đỉnh giữ ấn — bước ra tìm Tàn Ảnh.' },
    { name: 'Ấn Rừng', desc: 'Ấn mộc nứt. Rừng thề chưa xong mọc từ lời hứa bỏ dở, nuốt người trễ hẹn.' },
    { name: 'Ấn Biển', desc: 'Ấn thủy rút. Biển khô một đêm. Ai đang uống nước mắt Lục Châu?' },
    { name: 'Ấn Lò', desc: 'Ấn lửa bị nhốt trong lò. Giấc ngủ đóng hộp, dán nhãn, bán đi.' },
    { name: 'Ấn Quên', desc: 'Ấn phong xoá tên. Mọi thứ bị lãng quên trôi về một miền không bản đồ.' },
    { name: 'Lục Thần', desc: 'Năm ấn đã khép. Kẻ Trộm Ấn tự xưng thần thứ bảy đang chờ ở tầng cuối.' }
  ];

  const SCENE = {
    ch01_intro_01: 'Đêm ấn thứ nhất nứt. Phố không ngủ — vì ấn giữ giấc đã vỡ.',
    ch01_intro_02: 'Chỉ Người Giữ Ấn còn đứng. Ông Phở gánh nồi: nồi ấy từng là đỉnh giữ ấn phố.',
    ch01_intro_06: 'Lục Châu hả? Kệ. Ở đâu có người đói, ở đó là địa bàn của ông.',
    ch01_epi_03: 'Ai đó bẻ ấn của cả phố này. Mình đi tìm cái đứa đó.',
    ch01_epi_04: 'Phía chân trời, rừng thề chưa xong mọc lên. Chương sau: Ấn Rừng.',
    ch02_intro_01: 'Ấn mộc nứt. Rừng này không mọc từ đất. Nó mọc từ lời thề người ta bỏ dở.',
    ch06_intro_01: 'Muốn lên tầng cuối của Lục Châu, phải mang năm ấn đã khép. Và phải biết kẻ tự xưng thần thứ bảy.'
  };

  function rewrite(s) {
    return String(s)
      .replace(/Hồn Việt:\s*Mộng Giới/g, 'Lục Thần')
      .replace(/Hồn Việt/g, 'Lục Thần')
      .replace(/Mộng Giới/g, 'Lục Châu')
      .replace(/Kẻ Mất Ngủ/g, 'Người Giữ Ấn')
      .replace(/Người Dẫn Mộng/g, 'Người Kể Ấn')
      .replace(/Người Gác Mộng/g, 'Kẻ Trộm Ấn')
      .replace(/Hết Mộng Châu/g, 'Đóng đủ sáu ấn')
      .replace(/Hết Lục Châu/g, 'Đóng đủ sáu ấn');
  }

  function patchData() {
    if (typeof DATA === 'object' && Array.isArray(DATA.chapters)) {
      DATA.chapters.forEach((ch, i) => {
        if (!CHAPTERS[i]) return;
        ch.name = CHAPTERS[i].name;
        ch.desc = CHAPTERS[i].desc;
      });
    }
    const bags = [];
    if (typeof DATA === 'object' && DATA.scenes) bags.push(DATA.scenes);
    if (typeof SCENES === 'object') bags.push(SCENES);
    bags.forEach(bag => {
      Object.keys(SCENE).forEach(id => {
        if (bag[id] && typeof bag[id].text === 'string') bag[id].text = SCENE[id];
      });
      Object.keys(bag).forEach(id => {
        const sc = bag[id];
        if (sc && typeof sc.text === 'string') sc.text = rewrite(sc.text);
        if (sc && typeof sc.desc === 'string') sc.desc = rewrite(sc.desc);
        if (sc && typeof sc.title === 'string') sc.title = rewrite(sc.title);
      });
    });
    if (typeof NPC === 'object') {
      if (NPC.narrator) NPC.narrator.name = 'Người Kể Ấn';
      if (NPC.boss_nguoi_gac_mong) NPC.boss_nguoi_gac_mong.name = 'Kẻ Trộm Ấn';
    }
  }

  function paintBrand() {
    document.title = 'Lục Thần';
    document.querySelectorAll('.hv-brandcopy strong, .v4-name, .rr-name, .v3-name').forEach(el => {
      el.textContent = 'Lục Thần';
    });
    document.querySelectorAll('.hv-brandcopy small').forEach(el => {
      el.textContent = 'Sáu ấn · Chinh chiến chính tuyến';
    });
    document.querySelectorAll('.hv-seal').forEach(el => { el.textContent = 'LT'; });
    document.querySelectorAll('#hubScreen .scnm').forEach(el => {
      if (/Mộng|Giới|Châu/.test(el.textContent) && /Hết|hết/.test(el.textContent)) {
        el.textContent = 'Đóng đủ sáu ấn';
      }
    });
  }

  patchData();
  paintBrand();

  const login = document.getElementById('hvLoginRoot');
  if (login && !login.querySelector('.hv-lore-title')) {
    const t = document.createElement('p');
    t.className = 'hv-lore-title';
    t.textContent = 'Lục Thần';
    login.querySelector('.hv-login-stage')?.prepend(t);
  }

  const baseShow = typeof showScreen === 'function' ? showScreen : null;
  if (baseShow) {
    showScreen = function showScreenWithLucThanLore(name) {
      baseShow(name);
      paintBrand();
    };
  }
  if (typeof renderHub === 'function') {
    const baseHub = renderHub;
    renderHub = function renderHubWithLucThan() {
      baseHub.apply(this, arguments);
      paintBrand();
    };
  }
  if (typeof renderCampaign === 'function') {
    const baseCamp = renderCampaign;
    renderCampaign = function renderCampaignWithLucThan() {
      baseCamp.apply(this, arguments);
      paintBrand();
    };
  }
  if (typeof renderHeroes === 'function') {
    const baseHeroes = renderHeroes;
    renderHeroes = function renderHeroesWithLucThan() {
      baseHeroes.apply(this, arguments);
      paintBrand();
    };
  }
})();
