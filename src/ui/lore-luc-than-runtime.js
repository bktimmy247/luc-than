(() => {
  if (typeof document === 'undefined' || !document.body) return;

  // ===== AN BÁ ĐẠO — cốt truyện v2 (owner duyệt 09/11) =====
  // AN, 8 tuổi, đi vào Cõi Mơ tìm Ba. Ba là Người Gác Mộng.
  // Câu kết do anh Cường Đức viết — KHÔNG sửa:
  const AN_ENDING_LINE = 'Không ai trên thế giới này yêu thương con gái bằng ba của cô ấy.';

  const CHAPTERS = [
    { name: 'Phố Không Ngủ', desc: 'Đêm Cá Voi Nuốt Trăng nuốt mất mặt trăng, Ba không về. AN cầm Sổ Săn Đêm của Ba, bước vào Cõi Mơ.' },
    { name: 'Rừng Deadline', desc: 'Giấc mơ công việc của Ba: email bay như lá, cột deadline mọc thành rừng. AN hiểu vì sao Ba hay mệt.' },
    { name: 'Biển Khô', desc: 'Một vùng biển bị quên mất. Ở đây AN tìm thấy ước mơ làm thuyền trưởng mà Ba đã bỏ dở.' },
    { name: 'Nhà Máy Giấc Ngủ', desc: 'Giấc ngủ bị đóng hộp, dán nhãn, đem bán. Có cả những giờ ngủ Ba đã bán đi.' },
    { name: 'Vùng Quên', desc: 'Nơi trôi dạt những lời hứa bị quên. Có một lời hứa đi biển với AN, đã hứa ba lần.' },
    { name: 'Người Gác Mộng', desc: 'Trên đỉnh Cõi Mơ, Người Gác Mộng đang chờ. AN không đến để đánh. AN đến để đưa Ba về nhà.' }
  ];

  const AN_NPC = { name: 'AN', col: '#ff8fb1', emblem: '' };

  // id -> text | [speaker, text]. Giữ nguyên next/branch/battle của kịch bản gốc.
  const SCENE = {
    ch01_intro_01: 'Đêm đó, Cá Voi Nuốt Trăng nuốt mất mặt trăng. Cả phố ngủ gục, và không ai mơ được nữa.',
    ch01_intro_02: ['an', 'Ba ơi? Ba chưa về hả Ba? Ba hứa tối nay kể chuyện cho con mà...'],
    ch01_intro_03: ['an', 'Trên bàn có cuốn Sổ Săn Đêm của Ba. Con mở ra một chút thôi... Ơ, nó sáng!'],
    ch01_intro_04: 'Trang đầu tiên viết nét chữ của Ba: "Nếu Ba không về, đừng sợ. Cứ đi theo ánh trăng."',
    ch01_intro_05: ['ong_hang_pho', 'Con bé nhà ai mà đứng giữa phố lúc nửa đêm vầy nè? Ủa, Sổ Săn Đêm... con là con của Gác Mộng hả?'],
    ch01_intro_06: ['an', 'Con là AN. AN Bá Đạo! Con đi tìm Ba con. Ông không cản con được đâu!'],
    ch01_intro_07: ['mob_sale', 'MUA MỘT TẶNG MỘT! MUA GIẤC MƠ, TẶNG CƠN MÊ! KHÔNG MUA KHÔNG VỀ!'],
    ch01_intro_08: ['ong_hang_pho', 'Ông không cản. Ông đi cùng. Nồi phở này giữ ấm được cả một đêm dài.'],
    ch01_mid_01: ['ong_chu_wifi', 'Cứu chú với! Chú kẹt trong cột sóng ba tiếng rồi! Ủa, con nít mà dám đi đêm hả?'],
    ch01_mid_02: ['an', 'Con không phải con nít thường đâu chú. Con là AN Bá Đạo. Chú xuống đây, đi với tụi con.'],
    ch01_mid_03: ['ong_chu_wifi', 'Bá đạo thiệt. Thôi được, có chú thì đi đâu cũng không mất sóng.'],
    ch01_preboss_01: 'Cuối phố, một toà chung cư đứng dậy. Cả nghìn ô cửa là nghìn con mắt mất ngủ.',
    ch01_preboss_02: ['boss_chungcu', 'Ồn... ào... quá... Mặt trăng đâu rồi... Ta không ngủ được... KHÔNG AI ĐƯỢC NGỦ!'],
    ch01_preboss_03: ['an', 'Chung cư ơi, con cũng nhớ mặt trăng. Nhưng la lên thì không ai ngủ được đâu!'],
    ch01_epi_01: ['boss_chungcu', 'Con bé đó... hát ru... giống hồi xưa có người hát cho ta nghe...'],
    ch01_epi_02: 'Trong Sổ Săn Đêm hiện ra trang nhật ký đầu tiên của Ba: "Hôm nay con nói câu đầu tiên: bố ơi. Ba vui cả tuần."',
    ch01_epi_03: ['an', 'Ba viết về con nè... Ba ơi, con tới đây! Con sẽ tìm ra Ba!'],
    ch01_epi_04: 'Phía chân trời mơ, những cột deadline mọc lên như rừng. Đó là giấc mơ của Ba. Chương sau: Rừng Deadline.',
    ch02_intro_01: 'Rừng này mọc từ giấc mơ của một người ngủ rồi mà đầu vẫn còn việc chưa xong. Người đó là Ba.',
    ch02_intro_02: 'Thân cây là cột deadline. Lá là email chưa đọc. Ở đây mùa thu là mùa lá rụng đầy hộp thư.',
    ch02_intro_03: ['an', 'Ba ở trong cái rừng ồn vầy mỗi ngày hả? Hèn gì về nhà Ba ngủ gục trên ghế.'],
    ch02_intro_04: ['ong_chu_wifi', 'Thông báo kêu tít tít suốt. Để chú tắt tiếng giùm... ủa, tắt không được.'],
    ch02_intro_05: ['ong_hang_pho', 'Ba con giỏi lắm mới đi qua rừng này mỗi ngày đó, AN.'],
    ch02_mid_01: 'Một con mèo lao ngang, ôm laptop, chín cái đuôi kéo lê chín tờ giấy cháy mép.',
    ch02_mid_02: ['meo_9_deadline', 'Tránh ra! Còn bốn phút! MEO!'],
    ch02_mid_03: ['an', 'Mèo ơi, bốn phút gì vậy?'],
    ch02_mid_04: ['meo_9_deadline', 'Hạn nộp! Trễ là chết. Tao làm chung với Ba mày đó. Ổng còn chạy nhanh hơn tao.'],
    ch02_mid_05: ['an', 'Ngồi xuống ăn phở với tụi con đi. Trễ năm phút không sao đâu, Ba con nói vậy mà.'],
    ch02_mid_06: ['meo_9_deadline', '...Ba mày nói vậy với mày, chứ ổng chưa từng cho mình trễ phút nào. Mà phở thơm thật.'],
    ch02_preboss_01: 'Giữa rừng có một khoảng trống. Không cây deadline nào dám mọc ở đó.',
    ch02_preboss_02: ['boss_sep_tong', 'HỌP. — BÁO CÁO ĐÂU. — CUỐI TUẦN CŨNG PHẢI LÀM.'],
    ch02_preboss_03: ['an', 'Cuối tuần là của con với Ba! Ông không được lấy!'],
    ch02_preboss_04: ['ong_hang_pho', 'Nghe chưa ông Sếp? Con bé nói đó. Tụi tui vô đây.'],
    ch02_epi_01: ['boss_sep_tong', 'Ta... cũng chỉ chạy chỉ tiêu của người ở trên thôi... Ta cũng có con gái ở nhà...'],
    ch02_epi_02: 'Trang nhật ký thứ hai của Ba: "Họp đến 10 giờ. Về tới nhà con ngủ mất rồi. Ba đứng nhìn con ngủ thật lâu."',
    ch02_epi_03: ['ky_lan_ca_phe', 'Ơ... im rồi hả? Ba năm nay tôi chưa nghe được sự im lặng nào.'],
    ch02_epi_04: ['ky_lan_ca_phe', 'Cho tôi đi cùng. Tôi giữ cho mọi người tỉnh táo. Ba con hay uống tôi lắm đó.'],
    ch02_epi_05: ['an', 'Ba đứng nhìn con ngủ thật lâu hả... Vậy mà con không biết.'],
    ch02_epi_06: 'Phía xa có mùi muối, nhưng không có tiếng sóng. Chương sau: Biển Khô.',
    ch03_intro_01: 'Đây từng là đáy biển. Giờ chỉ còn cát, vỏ sò và những con tàu nằm nghiêng.',
    ch03_intro_02: 'Nước không rút. Nước biến mất, vì người mơ đã quên mất biển trông thế nào.',
    ch03_intro_03: ['an', 'Biển mà cũng quên được hả? Ba hứa đưa con đi biển mà...'],
    ch03_intro_04: ['ong_hang_pho', 'Người lớn quên thì dễ con ơi. Nhớ mới là việc nặng.'],
    ch03_mid_01: ['nang_tien_ca_can', 'Ê! Mấy người! Đứng im đó, đừng giẫm lên vết bánh xe của tui!'],
    ch03_mid_02: 'Một nàng tiên cá ngồi xe lăn tự chế, đuôi khô nứt, tay cầm cần câu làm từ cán chổi.',
    ch03_mid_03: ['nang_tien_ca_can', 'Mười năm rồi tui đi tìm Giọt Nước Cuối. Có một cậu trai từng hứa làm thuyền trưởng chở tui đi.'],
    ch03_mid_04: ['an', 'Cậu trai đó... có mắt giống con không cô?'],
    ch03_mid_05: ['nang_tien_ca_can', 'Giống y chang. Cưng là con cậu ấy hả? Đi hông, tui biết đường.'],
    ch03_preboss_01: 'Cuối đáy biển cạn có một cái ngai bằng san hô rỉ sét. Trên ngai là kẻ duy nhất còn tin mình là vua.',
    ch03_preboss_02: ['boss_cua', 'BIỂN CỦA TA! Nước rút thì rút, ngai của ta vẫn ở đây, các ngươi vẫn phải quỳ!'],
    ch03_preboss_03: ['an', 'Con không quỳ. Con đi tìm Ba. Ông tránh ra giùm con!'],
    ch03_preboss_04: ['ong_hang_pho', 'Càng bám ngai càng khó đứng dậy. Để tụi ông kéo ổng xuống.'],
    ch03_epi_01: ['boss_cua', 'Nếu ta rời ngai... thì ta còn là gì nữa...'],
    ch03_epi_02: 'Trang nhật ký thứ ba của Ba: "Hồi nhỏ Ba muốn làm thuyền trưởng. Giờ Ba chỉ muốn chở con đi biển một lần."',
    ch03_epi_03: ['ca_tre_biet_buon', 'Hức... xin lỗi... tôi nghe hết rồi... tôi không nhịn được...'],
    ch03_epi_04: ['nang_tien_ca_can', 'Cưng khóc mà nước lên tới đầu gối tui rồi nè. Mười năm tui tìm cái này.'],
    ch03_epi_05: ['an', 'Ba ơi, mình đi biển thật nha Ba. Con không cần thuyền to đâu.'],
    ch03_epi_06: 'Nước chảy ngược về nguồn, dẫn tới một ống khói. Chương sau: Nhà Máy Giấc Ngủ.',
    ch04_intro_01: 'Nhà máy chạy suốt đêm. Trên băng chuyền là những giấc mơ đã đóng hộp, dán nhãn, xếp pallet.',
    ch04_intro_02: ['ong_chu_wifi', 'Đây rồi. Người ta không ngủ ngon được vì giấc ngủ của họ bị lấy đi bán.'],
    ch04_intro_03: ['an', 'Hộp này có dán tên Ba con nè! "Giờ ngủ thứ Bảy — đã bán."'],
    ch04_mid_01: 'Giữa dàn máy có một thứ không thuộc về đây: một luống cải xanh mọc trong thùng xốp.',
    ch04_mid_02: ['robot_trong_rau', 'Đứng lại. Khu này có rau. Đi vòng.'],
    ch04_mid_03: ['an', 'Cải đẹp quá! Ai dạy chú trồng vậy?'],
    ch04_mid_04: ['robot_trong_rau', 'Không ai. Tôi được lập trình để đóng gói. Tôi tự học phần còn lại.'],
    ch04_mid_05: ['robot_trong_rau', 'Có một người hay ghé đây bán giờ ngủ. Ông ấy nói bán để mua quà cho con gái.'],
    ch04_mid_06: ['robot_trong_rau', 'Các người định phá nhà máy? Tốt. Tôi biết đường dây chuyền. Tôi đi.'],
    ch04_preboss_01: ['boss_giam_doc', 'Xin chào. Quý vị đang phá hoại một chuỗi cung ứng phục vụ ba triệu người.'],
    ch04_preboss_02: ['boss_giam_doc', 'Người ta tự bán giờ ngủ cho tôi. Ba của em cũng vậy. Sai chỗ nào?'],
    ch04_preboss_03: ['an', 'Sai! Con không cần quà. Con cần Ba ngủ đủ, sáng ra chơi với con!'],
    ch04_epi_01: ['boss_giam_doc', 'Tôi cũng nhận đơn từ trên thôi... Có người đặt hàng cả thành phố này ngủ...'],
    ch04_epi_02: 'Trang nhật ký thứ tư của Ba: "Ba bán giờ ngủ để mua đồ chơi cho con. Ba sai rồi. Con chỉ cần Ba."',
    ch04_epi_03: ['chi_ve_chai_thien_ha', 'Ê ê ê! Đống này ai phá vậy? Trời ơi toàn hàng ngon! Chị lấy hết nghen!'],
    ch04_epi_04: ['an', 'Chị ơi, mấy hộp giờ ngủ đó trả lại cho người ta được không chị?'],
    ch04_epi_05: ['chi_ve_chai_thien_ha', 'Được chớ cưng. Đồ người ta bỏ đi chị vẫn thấy có giá. Giờ ngủ của Ba cưng, chị gói riêng.'],
    ch04_epi_06: 'Đơn đặt hàng dẫn về một vùng không có trên bản đồ. Chương sau: Vùng Quên.',
    ch05_intro_01: 'Ở đây trôi dạt những lời hứa bị quên. Một buổi đi biển. Một bữa sinh nhật. Một câu chuyện trước giờ ngủ.',
    ch05_intro_02: 'Không có quái vật ở Vùng Quên. Chỉ có những thứ đứng đợi quá lâu rồi hoá dữ.',
    ch05_intro_03: ['an', 'Ơ... cái vé đi biển này... Ba hứa với con. Lần thứ nhất, lần thứ hai, lần thứ ba...'],
    ch05_mid_01: 'Một bóng đen cao lêu nghêu ngồi bên đường, áo sơ mi nhét thùng, tập hồ sơ kẹp nách.',
    ch05_mid_02: ['ong_ke_that_nghiep', 'Uầy... uầyyy... Không ai giật mình hả? Thôi kệ. Quen rồi.'],
    ch05_mid_03: ['an', 'Con không sợ chú đâu. Con chỉ sợ tối mà không có Ba thôi.'],
    ch05_mid_04: ['ong_ke_that_nghiep', 'Ta doạ trẻ con ba trăm năm. Lần đầu có đứa nói thật với ta như vậy.'],
    ch05_mid_05: ['ong_ke_that_nghiep', 'Ở đây ai bị quên lâu quá là tan. Ba con đang ở trên kia, tay ổng cũng trong dần rồi.'],
    ch05_mid_06: ['an', 'Không được! Con nhớ Ba. Con nhớ hết. Ba không tan được đâu!'],
    ch05_preboss_01: 'Cuối Vùng Quên có sáu bóng người đứng đợi. Sáu bóng ấy quay lại. Là chính họ.',
    ch05_preboss_02: ['boss_ban_the', 'Mày đi tìm Ba. Còn Ba mày, có bao giờ nhớ đi tìm mày?'],
    ch05_preboss_03: ['an', 'Ba có! Ba viết về con trong từng trang sổ. Ba chỉ mệt quá thôi!'],
    ch05_epi_01: ['boss_ban_the', 'Vậy... nhớ nhau là đủ hả...'],
    ch05_epi_02: 'Trang nhật ký thứ năm của Ba: "Hứa cuối tuần đưa con đi biển. Lần thứ ba rồi. Lần này Ba sẽ giữ lời."',
    ch05_epi_03: ['hon_cay_bang', 'Ba mươi năm bác đứng ở cổng trường. Ba con hồi nhỏ cũng hay ngồi dưới gốc bác.'],
    ch05_epi_04: ['hon_cay_bang', 'Giờ con của nó tới rồi. Bác nhổ rễ đi cùng được không?'],
    ch05_epi_05: 'Trên cao, tầng mây Cõi Mơ nứt ra một khe sáng. Ba đang ở trên đó, đã thức rất lâu. Chương cuối: Người Gác Mộng.',
    ch06_intro_01: 'Muốn lên đỉnh Cõi Mơ, phải có người biết đường. Và phải có người biết bay.',
    ch06_intro_02: ['ong_dia_lac_duong', 'Hahaha! Đường lên đó hả? Ông thuộc! Ông chỉ không thuộc đường về nhà ông thôi!'],
    ch06_intro_03: ['thang_be_dieu_set', 'Chị AN! Em thả diều lên đó được! Gió trên đó mạnh lắm, diều em chịu được hết!'],
    ch06_intro_04: ['an', 'Đủ mười hai người rồi. Mình đi đưa Ba về nhà!'],
    ch06_mid_01: 'Trên đỉnh không có ngai, không có quái. Chỉ có một người ngồi trước bảng canh mộng khổng lồ, lưng quay lại.',
    ch06_mid_02: ['boss_nguoi_gac_mong', 'Có người lên tới đây rồi. Ta phải canh giấc mơ cho cả phố... không được rời đi...'],
    ch06_mid_03: ['an', 'Ba! Là con nè! AN nè Ba!'],
    ch06_mid_04: ['boss_nguoi_gac_mong', 'AN...? Ta không nhớ... Ta mệt lắm... Ác mộng nói ta đừng dừng lại...'],
    ch06_mid_05: ['ong_hang_pho', 'Ổng canh mơ cho cả phố lâu quá, ác mộng nuốt ổng rồi. AN, con biết phải làm gì mà.'],
    ch06_choice_01: ['boss_nguoi_gac_mong', 'Dừng lại! Nếu thắng ta, ngươi định làm gì?'],
    ch06_wake_01: ['an', 'Con không đánh Ba. Con đọc sổ cho Ba nghe. Trang một: "Hôm nay con nói câu đầu tiên: bố ơi..."'],
    ch06_choose_01: ['an', 'Con ở lại với Ba. Ba không cần canh một mình nữa. Con đọc sổ cho Ba nghe nha.'],
    ch06_mid_06: ['an', 'Trang hai: "Ba đứng nhìn con ngủ thật lâu." Trang ba: "Ba chỉ muốn chở con đi biển một lần..."'],
    ch06_epi_01: ['boss_nguoi_gac_mong', '...AN? Con gái của Ba... Con đi cả một đêm dài để tìm Ba hả con?'],
    ch06_epi_02: ['an', 'Ba mệt lắm phải không Ba? Giờ tới lượt con canh cho Ba ngủ.'],
    ch06_epi_03: ['boss_nguoi_gac_mong', 'Ba đi canh giấc mơ cho cả phố, mà quên mất giấc mơ của Ba chính là con.'],
    ch06_epi_04: ['boss_nguoi_gac_mong', AN_ENDING_LINE],
    ch06_end_wake_01: 'Mặt trăng trở lại. Cả phố tỉnh dậy trong ánh sáng dịu, như vừa ngủ một giấc thật ngon.',
    ch06_end_wake_02: 'Sáng hôm sau là cuối tuần. Ba không đi họp. Hai ba con ra biển, và lần này Ba giữ lời.',
    ch06_end_wake_03: 'KẾT THÚC — ' + AN_ENDING_LINE,
    ch06_end_choose_01: 'Mặt trăng trở lại. AN ngồi cạnh Ba trên đỉnh Cõi Mơ, đọc nốt trang sổ cuối cùng.',
    ch06_end_choose_02: 'Trang cuối do AN tự viết bằng nét chữ nguệch ngoạc: "Ba ơi, mai mình đi biển nha."',
    ch06_end_choose_03: 'KẾT THÚC — ' + AN_ENDING_LINE
  };

  function rewrite(s) {
    return String(s)
      .replace(/Hồn Việt:\s*Mộng Giới/g, 'AN Bá Đạo')
      .replace(/Lục Thần/g, 'AN Bá Đạo')
      .replace(/Hồn Việt/g, 'AN Bá Đạo')
      .replace(/Mộng Giới|Lục Châu|Mộng Châu/g, 'Cõi Mơ')
      .replace(/Kẻ Mất Ngủ|Người Giữ Ấn/g, 'AN')
      .replace(/Người Dẫn Mộng|Người Kể Ấn/g, 'Người Kể Chuyện')
      .replace(/Kẻ Trộm Ấn/g, 'Người Gác Mộng')
      .replace(/Hết Cõi Mơ|Đóng đủ sáu ấn/g, 'Thắp lại mặt trăng')
      .replace(/Chợ Đêm Mộng/g, 'Hắc Thị')
      .replace(/Chợ Đêm/g, 'Hắc Thị')
      .replace(/Shop điểm/gi, 'Tụ Bảo Các')
      .replace(/Chợ Mộng/g, 'Chợ Cõi Mơ')
      .replace(/Mảnh mộng hiếm/g, 'Mảnh S+')
      .replace(/thợ mộng/gi, 'thợ rèn')
      .replace(/Săn Ấn/g, 'Mảnh Trăng')
      .replace(/Bách Bảo Luân/g, 'Bách Bảo Rương')
      .replace(/Tam Nguyện Sông Mơ/g, 'Hoa Đăng Cõi Mơ');
  }

  function patchData() {
    if (typeof DATA === 'object' && Array.isArray(DATA.chapters)) {
      DATA.chapters.forEach((ch, i) => {
        if (!CHAPTERS[i]) return;
        ch.name = CHAPTERS[i].name;
        ch.desc = CHAPTERS[i].desc;
      });
    }
    if (typeof DATA === 'object' && DATA.daily && Array.isArray(DATA.daily.quests)) {
      DATA.daily.quests.forEach(q => { if (q && typeof q.text === 'string') q.text = rewrite(q.text); });
    }
    const bags = [];
    if (typeof DATA === 'object' && DATA.scenes) bags.push(DATA.scenes);
    if (typeof SCENES === 'object') bags.push(SCENES);
    bags.forEach(bag => {
      Object.keys(bag).forEach(id => {
        const sc = bag[id];
        if (sc && typeof sc.text === 'string') sc.text = rewrite(sc.text);
        if (sc && typeof sc.desc === 'string') sc.desc = rewrite(sc.desc);
        if (sc && typeof sc.title === 'string') sc.title = rewrite(sc.title);
      });
      // Lời thoại AN Bá Đạo ghi đè sau cùng (không qua rewrite).
      Object.keys(SCENE).forEach(id => {
        const sc = bag[id];
        if (!sc || typeof sc.text !== 'string') return;
        const v = SCENE[id];
        // 'an' dùng tướng Bé An (be_an) nếu có để hiện đúng chân dung.
        const anKey = (typeof DATA === 'object' && DATA.heroes && DATA.heroes.be_an) ? 'be_an' : 'an';
        if (Array.isArray(v)) { sc.sp = v[0] === 'an' ? anKey : v[0]; sc.text = v[1]; }
        else { sc.sp = 'narrator'; sc.text = v; }
      });
      const ch = bag.ch06_choice_02;
      if (ch && Array.isArray(ch.options)) {
        ch.prompt = 'AN trả lời Ba:';
        ch.options.forEach(o => {
          if (o.id === 'wake_all') o.text = 'Con đọc sổ cho Ba nghe, để Ba nhớ ra con.';
          if (o.id === 'let_dream') o.text = 'Con ở lại canh cùng Ba, Ba không phải một mình nữa.';
        });
      }
    });
    if (typeof NPC === 'object') {
      if (NPC.narrator) NPC.narrator.name = 'Người Kể Chuyện';
      if (NPC.boss_nguoi_gac_mong) NPC.boss_nguoi_gac_mong.name = 'Người Gác Mộng';
      NPC.an = { ...AN_NPC };
    }
    if (typeof DATA === 'object' && DATA.heroes && DATA.heroes.be_an) DATA.heroes.be_an.name = 'AN';
  }

  function paintBrand() {
    document.title = 'AN Bá Đạo';
    document.querySelectorAll('.hv-brandcopy strong, .v4-name, .rr-name, .v3-name').forEach(el => {
      el.textContent = 'AN Bá Đạo';
    });
    document.querySelectorAll('.hv-brandcopy small').forEach(el => {
      el.textContent = 'Võ các · Bộ sưu tập tướng';
    });
    document.querySelectorAll('.hv-seal').forEach(el => { el.textContent = 'ABĐ'; });
    document.querySelectorAll('#hubScreen .scnm, #hubScreen .hv-land b, #hubScreen [data-art-go]').forEach(el => {
      if (el && el.childNodes) {
        el.childNodes.forEach(n => {
          if (n.nodeType === 3) n.textContent = rewrite(n.textContent);
        });
      }
    });
  }

  const SEAL_STAGES = 18;

  function mul(n, m) {
    return Math.max(1, Math.round(Number(n || 0) * m));
  }

  function cloneWave(foes, ch, stage, tag) {
    const m = 1 + ch * 0.22 + stage * 0.05;
    return (foes || []).map((f, i) => ({
      ...f,
      id: tag + '_' + i,
      stats: {
        hp: mul(f.stats && f.stats.hp, m),
        atk: mul(f.stats && f.stats.atk, m),
        def: mul(f.stats && f.stats.def, m * 0.92),
        spd: (f.stats && f.stats.spd) || 90
      }
    }));
  }

  function stageLoot(ch, stage) {
    const last = stage === SEAL_STAGES - 1;
    return {
      gold: Math.round(80 * (1 + ch * 0.4 + stage * 0.08)),
      gems: ((stage + 1) % 5 === 0 && !last) ? (6 + ch * 2) : 0,
      shards: (!last && (stage + 1) % 4 === 0) ? (4 + ch) : 0
    };
  }

  function previewStageLoot(battleId, context) {
    const ch = context?.chapterIdx, stage = context?.campaignBattleIndex;
    if (context?.mode !== 'campaign' || !Number.isInteger(ch) || ch < 0 || ch >= CHAPTERS.length ||
        !Number.isInteger(stage) || stage < 0 || stage >= SEAL_STAGES ||
        battleId !== 'lt_seal_' + ch + '_' + stage) return {};
    return stageLoot(ch, stage);
  }

  // The result transaction owns awards for iframe and full-page battles.
  // Preview is read-only; retain the same shard draw while a save retries.
  let pendingLoot = null;
  window.HonVietSealLoot = Object.freeze({
    preview: previewStageLoot,
    prepare(battleId, context, commandId) {
      const reward = previewStageLoot(battleId, context);
      if (!reward.gold) return reward;
      if (pendingLoot?.commandId === commandId && commandId) return { ...pendingLoot.reward };
      if (reward.shards) {
        const pool = Object.keys(DATA.heroes || {});
        if (pool.length) reward.shardHero = pool[(Math.random() * pool.length) | 0];
        else reward.shards = 0;
      }
      if (commandId) pendingLoot = { commandId, reward: { ...reward } };
      return reward;
    }
  });

  function expandSeals() {
    if (typeof DATA !== 'object' || !DATA.encounters) return;
    if (typeof chapterBattleSequence !== 'function') return;
    const baseSeq = chapterBattleSequence;
    chapterBattleSequence = function lucThanSealSequence(idx) {
      const ch = Math.max(0, Math.min(5, Number(idx) || 0));
      const cachedIds = Array.from({length:SEAL_STAGES}, (_,s) => 'lt_seal_' + ch + '_' + s);
      if(cachedIds.every(id => Array.isArray(DATA.encounters[id])))return cachedIds;
      const authored = baseSeq(ch) || [];
      const templates = authored.map(id => {
        const encounter=DATA.encounters[id];
        return typeof encounter === 'function' ? encounter() : encounter;
      }).filter(Array.isArray);
      // The authored final encounter is the chapter boss. Keep it out of
      // regular-wave rotation; boss checkpoints remain 6, 12 and 18.
      const regularTemplates = templates.length > 1 ? templates.slice(0, -1) : templates;
      const fallback = DATA.encounters.luyen_tap || DATA.encounters.ch01_fight_street_mobs || [];
      const out = [];
      for (let s = 0; s < SEAL_STAGES; s++) {
        const id = 'lt_seal_' + ch + '_' + s;
        if (!DATA.encounters[id]) {
          const isBoss = s === SEAL_STAGES - 1 || (s + 1) % 6 === 0;
          const src = isBoss && templates.length
            ? templates[templates.length - 1]
            : (regularTemplates[s % Math.max(1, regularTemplates.length)] || fallback);
          DATA.encounters[id] = cloneWave(src, ch, s, id);
        }
        out.push(id);
      }
      return out;
    };
  }

  function pickShardHero() {
    const pool = (DATA && DATA.heroes) ? Object.keys(DATA.heroes) : [];
    return pool[(Math.random() * pool.length) | 0];
  }

  function boostCompete() {
    if (typeof runBattle === 'function') {
      const prev = runBattle;
      runBattle = function runBattleCompeteLoot(battleId, cb) {
        return prev(battleId, win => {
          if (win && typeof P === 'object' && typeof ST === 'object') {
            if (ST.mode === 'guildBoss') {
              P.gold = (P.gold || 0) + 850;
              P.gems = (P.gems || 0) + 40;
              const hid = pickShardHero();
              if (hid) { P.shards = P.shards || {}; P.shards[hid] = (P.shards[hid] || 0) + 8; }
              if (typeof persist === 'function') persist();
              if (typeof refreshResbar === 'function') refreshResbar();
              if (typeof toast === 'function') toast('Hổ Trấn · +🪙1200 +💎40 +🧩8');
            }
            if (ST.mode === 'guildWar') {
              P.gold = (P.gold || 0) + 580;
              P.gems = (P.gems || 0) + 20;
              const hid = pickShardHero();
              if (hid) { P.shards = P.shards || {}; P.shards[hid] = (P.shards[hid] || 0) + 4; }
              if (typeof persist === 'function') persist();
              if (typeof refreshResbar === 'function') refreshResbar();
              if (typeof toast === 'function') toast('Bang Chiến · +🪙800 +💎20 +🧩4');
            }
          }
          if (typeof cb === 'function') cb(win);
        });
      };
    }
    if (typeof prepareHuntSettle === 'function') {
      const baseHunt = prepareHuntSettle;
      prepareHuntSettle = function prepareHuntSettleValuable(player, opts) {
        const r = baseHunt(player, opts);
        if (!r || r.ok === false) return r;
        if (r.killed) {
          r.gems = (r.gems || 0) + 40;
          r.gold = (r.gold || 0) + 400;
          r.goldGain = (r.goldGain || 0) + 400;
        }
        return r;
      };
    }
    if (typeof prepareArenaSettle === 'function') {
      const baseAr = prepareArenaSettle;
      prepareArenaSettle = function prepareArenaSettleValuable(player, opts) {
        const r = baseAr(player, opts);
        if (!r || r.ok === false) return r;
        if (opts && opts.win) {
          r.gold = (r.gold || 0) + 180;
          r.gems = (r.gems || 0) + 8;
        }
        return r;
      };
    }
  }

  // Chân dung hội thoại: AN = Bé An, Ba = Người Gác Mộng (ảnh gpt_image 09/11).
  const PORTRAIT = {
    an: 'assets/characters/be-an/dialogue-bust-41cbe936.webp',
    be_an: 'assets/characters/be-an/dialogue-bust-41cbe936.webp',
    boss_nguoi_gac_mong: 'assets/characters/ba/dialogue-bust.webp',
    ba: 'assets/characters/ba/dialogue-bust.webp'
  };
  if (typeof characterAsset === 'function') {
    const baseAsset = characterAsset;
    characterAsset = function characterAssetWithAnBaDao(id, kind) {
      if (kind === 'dialogue' && PORTRAIT[id]) return PORTRAIT[id];
      return baseAsset(id, kind);
    };
  }

  patchData();
  expandSeals();
  boostCompete();
  paintBrand();

  const login = document.getElementById('hvLoginRoot');
  if (login && !login.querySelector('.hv-lore-title')) {
    const t = document.createElement('p');
    t.className = 'hv-lore-title';
    t.textContent = 'AN Bá Đạo';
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
