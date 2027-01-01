// Group the existing detail panels without recreating their command handlers
// or touching the player save. The roster wrapper still owns idle preservation.
(() => {
  const tabs = [['attributes', 'Thuộc tính'], ['skills', 'Kỹ năng'],
    ['equipment', 'Trang bị'], ['breakthrough', 'Đột phá'], ['bonds', 'Duyên phận'], ['mastery', 'Tinh thông']];
  // Owner 2026-10-27: mọi tướng dùng CHUNG mẫu hồ sơ Bạch Diện (PR #382). Mỗi tướng chỉ khai
  // phần trình bày riêng: 3 icon kỹ năng. Tên, hệ, nghề, chỉ số luôn đọc từ dữ liệu thật.
  // skillIcons: 'reference-v3' = bộ crop gốc của Bạch Diện; object = đường dẫn từng slot.
  // job: nhãn nghề NGẮN cho khung Nghề (dữ liệu role gốc nhiều tướng là câu mô tả dài, tràn khung).
  // skillIcons null = chưa có icon -> ấn chữ tạm (chờ bộ icon AI owner duyệt).
  const VC_HERO_PROFILES = Object.freeze({
    bach_dien: { job: 'Sát thủ phép', skillIcons: 'reference-v3' },
    bach_ho_sat_than: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/bach-ho-sat-than-basic.webp', ultimate: 'assets/ui/skills/bach-ho-sat-than-ultimate.webp', passive: 'assets/ui/skills/bach-ho-sat-than-passive.webp' } },
    bach_nhan_dong_nhan: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/bach-nhan-dong-nhan-basic.webp', ultimate: 'assets/ui/skills/bach-nhan-dong-nhan-ultimate.webp', passive: 'assets/ui/skills/bach-nhan-dong-nhan-passive.webp' } },
    be_an: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/be-an-basic.webp', ultimate: 'assets/ui/skills/be-an-ultimate.webp', passive: 'assets/ui/skills/be-an-passive.webp' } },
    bich_diep_thuyen_phu: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/bich-diep-thuyen-phu-basic.webp', ultimate: 'assets/ui/skills/bich-diep-thuyen-phu-ultimate.webp', passive: 'assets/ui/skills/bich-diep-thuyen-phu-passive.webp' } },
    can_hon_phan_quan: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/can-hon-phan-quan-basic.webp', ultimate: 'assets/ui/skills/can-hon-phan-quan-ultimate.webp', passive: 'assets/ui/skills/can-hon-phan-quan-passive.webp' } },
    chi_dien_hon_su: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/chi-dien-hon-su-basic.webp', ultimate: 'assets/ui/skills/chi-dien-hon-su-ultimate.webp', passive: 'assets/ui/skills/chi-dien-hon-su-passive.webp' } },
    chu_tuoc_hoa_than: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/chu-tuoc-hoa-than-basic.webp', ultimate: 'assets/ui/skills/chu-tuoc-hoa-than-ultimate.webp', passive: 'assets/ui/skills/chu-tuoc-hoa-than-passive.webp' } },
    chuc_long_hoa_dong: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/chuc-long-hoa-dong-basic.webp', ultimate: 'assets/ui/skills/chuc-long-hoa-dong-ultimate.webp', passive: 'assets/ui/skills/chuc-long-hoa-dong-passive.webp' } },
    co_nuong: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/co-nuong-basic.webp', ultimate: 'assets/ui/skills/co-nuong-ultimate.webp', passive: 'assets/ui/skills/co-nuong-passive.webp' } },
    cot_luan_thiet_nu: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/cot-luan-thiet-nu-basic.webp', ultimate: 'assets/ui/skills/cot-luan-thiet-nu-ultimate.webp', passive: 'assets/ui/skills/cot-luan-thiet-nu-passive.webp' } },
    da_diep: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/da-diep-basic.webp', ultimate: 'assets/ui/skills/da-diep-ultimate.webp', passive: 'assets/ui/skills/da-diep-passive.webp' } },
    dang_lung_ngu_nu: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/dang-lung-ngu-nu-basic.webp', ultimate: 'assets/ui/skills/dang-lung-ngu-nu-ultimate.webp', passive: 'assets/ui/skills/dang-lung-ngu-nu-passive.webp' } },
    dang_phat_yeu_co: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/dang-phat-yeu-co-basic.webp', ultimate: 'assets/ui/skills/dang-phat-yeu-co-ultimate.webp', passive: 'assets/ui/skills/dang-phat-yeu-co-passive.webp' } },
    dao_ngau_tuong_quan: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/dao-ngau-tuong-quan-basic.webp', ultimate: 'assets/ui/skills/dao-ngau-tuong-quan-ultimate.webp', passive: 'assets/ui/skills/dao-ngau-tuong-quan-passive.webp' } },
    dinh_ba_hai_tac_cam: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/dinh-ba-hai-tac-cam-basic.webp', ultimate: 'assets/ui/skills/dinh-ba-hai-tac-cam-ultimate.webp', passive: 'assets/ui/skills/dinh-ba-hai-tac-cam-passive.webp' } },
    dinh_loi: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/dinh-loi-basic.webp', ultimate: 'assets/ui/skills/dinh-loi-ultimate.webp', passive: 'assets/ui/skills/dinh-loi-passive.webp' } },
    // Hậu Thổ Địa Mẫu: 3 ấn kỹ năng vẽ theo khuôn mẫu ấn đồng 1408 của 12 tướng đã duyệt
    // (master ở assets/ui/skill-seals/hau_tho_dia_mau/, export 256 RGBA cho khung chi tiết).
    hai_nhan_dong_tu: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/hai-nhan-dong-tu-basic.webp', ultimate: 'assets/ui/skills/hai-nhan-dong-tu-ultimate.webp', passive: 'assets/ui/skills/hai-nhan-dong-tu-passive.webp' } },
    hau_tho_dia_mau: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/hau-tho-dia-mau-basic.webp', ultimate: 'assets/ui/skills/hau-tho-dia-mau-ultimate.webp', passive: 'assets/ui/skills/hau-tho-dia-mau-passive.webp' } },
    ho_lo_thon_thien_dong: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/ho-lo-thon-thien-dong-basic.webp', ultimate: 'assets/ui/skills/ho-lo-thon-thien-dong-ultimate.webp', passive: 'assets/ui/skills/ho-lo-thon-thien-dong-passive.webp' } },
    hoa_nghiet_nu: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/hoa-nghiet-nu-basic.webp', ultimate: 'assets/ui/skills/hoa-nghiet-nu-ultimate.webp', passive: 'assets/ui/skills/hoa-nghiet-nu-passive.webp' } },
    hoa_co: { job: 'Pháo thủ', skillIcons: { basic: 'assets/ui/skills/hoa-co-basic.webp', ultimate: 'assets/ui/skills/hoa-co-ultimate.webp', passive: 'assets/ui/skills/hoa-co-passive.webp' } },
    hoa_tinh_lan: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/hoa-tinh-lan-basic.webp', ultimate: 'assets/ui/skills/hoa-tinh-lan-ultimate.webp', passive: 'assets/ui/skills/hoa-tinh-lan-passive.webp' } },
    hong_thuong: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/hong-thuong-basic.webp', ultimate: 'assets/ui/skills/hong-thuong-ultimate.webp', passive: 'assets/ui/skills/hong-thuong-passive.webp' } },
    huong_hoa_vo_dau_tang: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/huong-hoa-vo-dau-tang-basic.webp', ultimate: 'assets/ui/skills/huong-hoa-vo-dau-tang-ultimate.webp', passive: 'assets/ui/skills/huong-hoa-vo-dau-tang-passive.webp' } },
    huyet_anh: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/huyet-anh-basic.webp', ultimate: 'assets/ui/skills/huyet-anh-ultimate.webp', passive: 'assets/ui/skills/huyet-anh-passive.webp' } },
    khac_an_lao_tuong: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/khac-an-lao-tuong-basic.webp', ultimate: 'assets/ui/skills/khac-an-lao-tuong-ultimate.webp', passive: 'assets/ui/skills/khac-an-lao-tuong-passive.webp' } },
    khaos: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/khaos-basic.webp', ultimate: 'assets/ui/skills/khaos-ultimate.webp', passive: 'assets/ui/skills/khaos-passive.webp' } },
    khiet_dan: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/khiet-dan-basic.webp', ultimate: 'assets/ui/skills/khiet-dan-ultimate.webp', passive: 'assets/ui/skills/khiet-dan-passive.webp' } },
    kho_lau_cham_nu: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/kho-lau-cham-nu-basic.webp', ultimate: 'assets/ui/skills/kho-lau-cham-nu-ultimate.webp', passive: 'assets/ui/skills/kho-lau-cham-nu-passive.webp' } },
    kim_o_chien_than: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/kim-o-chien-than-basic.webp', ultimate: 'assets/ui/skills/kim-o-chien-than-ultimate.webp', passive: 'assets/ui/skills/kim-o-chien-than-passive.webp' } },
    kinh_ho_yeu: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/kinh-ho-yeu-basic.webp', ultimate: 'assets/ui/skills/kinh-ho-yeu-ultimate.webp', passive: 'assets/ui/skills/kinh-ho-yeu-passive.webp' } },
    ky_van: { job: 'Lôi Châm Sư', skillIcons: { basic: 'assets/ui/skills/ky-van-basic.webp', ultimate: 'assets/ui/skills/ky-van-ultimate.webp', passive: 'assets/ui/skills/ky-van-passive.webp' } },
    lang_chan: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/lang-chan-basic.webp', ultimate: 'assets/ui/skills/lang-chan-ultimate.webp', passive: 'assets/ui/skills/lang-chan-passive.webp' } },
    lang_nguyet: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/lang-nguyet-basic.webp', ultimate: 'assets/ui/skills/lang-nguyet-ultimate.webp', passive: 'assets/ui/skills/lang-nguyet-passive.webp' } },
    lang_tieu: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/lang-tieu-basic.webp', ultimate: 'assets/ui/skills/lang-tieu-ultimate.webp', passive: 'assets/ui/skills/lang-tieu-passive.webp' } },
    lang_van: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/lang-van-basic.webp', ultimate: 'assets/ui/skills/lang-van-ultimate.webp', passive: 'assets/ui/skills/lang-van-passive.webp' } },
    linh_dong: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/linh-dong-basic.webp', ultimate: 'assets/ui/skills/linh-dong-ultimate.webp', passive: 'assets/ui/skills/linh-dong-passive.webp' } },
    long_ky_lenh_chu: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/long-ky-lenh-chu-basic.webp', ultimate: 'assets/ui/skills/long-ky-lenh-chu-ultimate.webp', passive: 'assets/ui/skills/long-ky-lenh-chu-passive.webp' } },
    luc_anh: { job: 'Huyền thuật sư', skillIcons: { basic: 'assets/ui/skills/luc-anh-basic.webp', ultimate: 'assets/ui/skills/luc-anh-ultimate.webp', passive: 'assets/ui/skills/luc-anh-passive.webp' } },
    huyen_cam: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/huyen-cam-basic.webp', ultimate: 'assets/ui/skills/huyen-cam-ultimate.webp', passive: 'assets/ui/skills/huyen-cam-passive.webp' } },
    cu_luc: { job: 'Đột kích', skillIcons: { basic: 'assets/ui/skills/cu-luc-basic.webp', ultimate: 'assets/ui/skills/cu-luc-ultimate.webp', passive: 'assets/ui/skills/cu-luc-passive.webp' } },
    de_vuong: { job: 'Đột kích', skillIcons: { basic: 'assets/ui/skills/de-vuong-basic.webp', ultimate: 'assets/ui/skills/de-vuong-ultimate.webp', passive: 'assets/ui/skills/de-vuong-passive.webp' } },
    bach_tuc: { job: 'Dụng độc', skillIcons: { basic: 'assets/ui/skills/bach-tuc-basic.webp', ultimate: 'assets/ui/skills/bach-tuc-ultimate.webp', passive: 'assets/ui/skills/bach-tuc-passive.webp' } },
    hoi_khac: { job: 'Hồi máu', skillIcons: { basic: 'assets/ui/skills/hoi-khac-basic.webp', ultimate: 'assets/ui/skills/hoi-khac-ultimate.webp', passive: 'assets/ui/skills/hoi-khac-passive.webp' } },
    bien_sac: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/bien-sac-basic.webp', ultimate: 'assets/ui/skills/bien-sac-ultimate.webp', passive: 'assets/ui/skills/bien-sac-passive.webp' } },
    tan_nguyet: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/tan-nguyet-basic.webp', ultimate: 'assets/ui/skills/tan-nguyet-ultimate.webp', passive: 'assets/ui/skills/tan-nguyet-passive.webp' } },
    lang_thach: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/lang-thach-basic.webp', ultimate: 'assets/ui/skills/lang-thach-ultimate.webp', passive: 'assets/ui/skills/lang-thach-passive.webp' } },
    thuy_luan: { job: 'Hồi máu', skillIcons: { basic: 'assets/ui/skills/thuy-luan-basic.webp', ultimate: 'assets/ui/skills/thuy-luan-ultimate.webp', passive: 'assets/ui/skills/thuy-luan-passive.webp' } },
    phong_dien: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/phong-dien-basic.webp', ultimate: 'assets/ui/skills/phong-dien-ultimate.webp', passive: 'assets/ui/skills/phong-dien-passive.webp' } },
    phu_tram: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/phu-tram-basic.webp', ultimate: 'assets/ui/skills/phu-tram-ultimate.webp', passive: 'assets/ui/skills/phu-tram-passive.webp' } },
    lan_vu: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/lan-vu-basic.webp', ultimate: 'assets/ui/skills/lan-vu-ultimate.webp', passive: 'assets/ui/skills/lan-vu-passive.webp' } },
    ong_dia: { job: 'Hồi máu', skillIcons: { basic: 'assets/ui/skills/ong-dia-basic.webp', ultimate: 'assets/ui/skills/ong-dia-ultimate.webp', passive: 'assets/ui/skills/ong-dia-passive.webp' } },
    bu_nhin: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/bu-nhin-basic.webp', ultimate: 'assets/ui/skills/bu-nhin-ultimate.webp', passive: 'assets/ui/skills/bu-nhin-passive.webp' } },
    diem_nuong: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/diem-nuong-basic.webp', ultimate: 'assets/ui/skills/diem-nuong-ultimate.webp', passive: 'assets/ui/skills/diem-nuong-passive.webp' } },
    quy_giap: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/quy-giap-basic.webp', ultimate: 'assets/ui/skills/quy-giap-ultimate.webp', passive: 'assets/ui/skills/quy-giap-passive.webp' } },
    lao_cu: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/lao-cu-basic.webp', ultimate: 'assets/ui/skills/lao-cu-ultimate.webp', passive: 'assets/ui/skills/lao-cu-passive.webp' } },
    tao_quan: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/tao-quan-basic.webp', ultimate: 'assets/ui/skills/tao-quan-ultimate.webp', passive: 'assets/ui/skills/tao-quan-passive.webp' } },
    phu_dong: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/phu-dong-basic.webp', ultimate: 'assets/ui/skills/phu-dong-ultimate.webp', passive: 'assets/ui/skills/phu-dong-passive.webp' } },
    kim_tien: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/kim-tien-basic.webp', ultimate: 'assets/ui/skills/kim-tien-ultimate.webp', passive: 'assets/ui/skills/kim-tien-passive.webp' } },
    vong_trieu: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/vong-trieu-basic.webp', ultimate: 'assets/ui/skills/vong-trieu-ultimate.webp', passive: 'assets/ui/skills/vong-trieu-passive.webp' } },
    lim_nuong: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/lim-nuong-basic.webp', ultimate: 'assets/ui/skills/lim-nuong-ultimate.webp', passive: 'assets/ui/skills/lim-nuong-passive.webp' } },
    luu_ly: { job: 'Hồi máu', skillIcons: { basic: 'assets/ui/skills/luu-ly-basic.webp', ultimate: 'assets/ui/skills/luu-ly-ultimate.webp', passive: 'assets/ui/skills/luu-ly-passive.webp' } },
    xuyen_son: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/xuyen-son-basic.webp', ultimate: 'assets/ui/skills/xuyen-son-ultimate.webp', passive: 'assets/ui/skills/xuyen-son-passive.webp' } },
    dong_co: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/dong-co-basic.webp', ultimate: 'assets/ui/skills/dong-co-ultimate.webp', passive: 'assets/ui/skills/dong-co-passive.webp' } },
    bach_tu: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/bach-tu-basic.webp', ultimate: 'assets/ui/skills/bach-tu-ultimate.webp', passive: 'assets/ui/skills/bach-tu-passive.webp' } },
    anh_dang: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/anh-dang-basic.webp', ultimate: 'assets/ui/skills/anh-dang-ultimate.webp', passive: 'assets/ui/skills/anh-dang-passive.webp' } },
    hong_tuyen: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/hong-tuyen-basic.webp', ultimate: 'assets/ui/skills/hong-tuyen-ultimate.webp', passive: 'assets/ui/skills/hong-tuyen-passive.webp' } },
    song_dong: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/song-dong-basic.webp', ultimate: 'assets/ui/skills/song-dong-ultimate.webp', passive: 'assets/ui/skills/song-dong-passive.webp' } },
    ne_phao: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/ne-phao-basic.webp', ultimate: 'assets/ui/skills/ne-phao-ultimate.webp', passive: 'assets/ui/skills/ne-phao-passive.webp' } },
    tuyet_vo_ngan: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/tuyet-vo-ngan-basic.webp', ultimate: 'assets/ui/skills/tuyet-vo-ngan-ultimate.webp', passive: 'assets/ui/skills/tuyet-vo-ngan-passive.webp' } },
    thanh_nguu: { job: 'Hồi máu', skillIcons: { basic: 'assets/ui/skills/thanh-nguu-basic.webp', ultimate: 'assets/ui/skills/thanh-nguu-ultimate.webp', passive: 'assets/ui/skills/thanh-nguu-passive.webp' } },
    ky_nuong: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/ky-nuong-basic.webp', ultimate: 'assets/ui/skills/ky-nuong-ultimate.webp', passive: 'assets/ui/skills/ky-nuong-passive.webp' } },
    mi_ma: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/mi-ma-basic.webp', ultimate: 'assets/ui/skills/mi-ma-ultimate.webp', passive: 'assets/ui/skills/mi-ma-passive.webp' } },
    mo_bia_kiem_khach: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/mo-bia-kiem-khach-basic.webp', ultimate: 'assets/ui/skills/mo-bia-kiem-khach-ultimate.webp', passive: 'assets/ui/skills/mo-bia-kiem-khach-passive.webp' } },
    mong_diep_lang: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/mong-diep-lang-basic.webp', ultimate: 'assets/ui/skills/mong-diep-lang-ultimate.webp', passive: 'assets/ui/skills/mong-diep-lang-passive.webp' } },
    nam_doc_tieu_vu: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/nam-doc-tieu-vu-basic.webp', ultimate: 'assets/ui/skills/nam-doc-tieu-vu-ultimate.webp', passive: 'assets/ui/skills/nam-doc-tieu-vu-passive.webp' } },
    nghiep_hoa_tu_la: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/nghiep-hoa-tu-la-basic.webp', ultimate: 'assets/ui/skills/nghiep-hoa-tu-la-ultimate.webp', passive: 'assets/ui/skills/nghiep-hoa-tu-la-passive.webp' } },
    ngu_cot_kiem_co: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/ngu-cot-kiem-co-basic.webp', ultimate: 'assets/ui/skills/ngu-cot-kiem-co-ultimate.webp', passive: 'assets/ui/skills/ngu-cot-kiem-co-passive.webp' } },
    nguyet_diep: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/nguyet-diep-basic.webp', ultimate: 'assets/ui/skills/nguyet-diep-ultimate.webp', passive: 'assets/ui/skills/nguyet-diep-passive.webp' } },
    nyx: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/nyx-basic.webp', ultimate: 'assets/ui/skills/nyx-ultimate.webp', passive: 'assets/ui/skills/nyx-passive.webp' } },
    ong_hang_pho: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/ong-pho-basic.webp', ultimate: 'assets/ui/skills/ong-pho-ultimate.webp', passive: 'assets/ui/skills/ong-pho-passive.webp' } },
    qua_nhan_khong_mat: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/qua-nhan-khong-mat-basic.webp', ultimate: 'assets/ui/skills/qua-nhan-khong-mat-ultimate.webp', passive: 'assets/ui/skills/qua-nhan-khong-mat-passive.webp' } },
    sa_lau_lao_quy: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/sa-lau-lao-quy-basic.webp', ultimate: 'assets/ui/skills/sa-lau-lao-quy-ultimate.webp', passive: 'assets/ui/skills/sa-lau-lao-quy-passive.webp' } },
    tam_lo_hong_nu: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/tam-lo-hong-nu-basic.webp', ultimate: 'assets/ui/skills/tam-lo-hong-nu-ultimate.webp', passive: 'assets/ui/skills/tam-lo-hong-nu-passive.webp' } },
    tam_ti_lao_mau: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/tam-ti-lao-mau-basic.webp', ultimate: 'assets/ui/skills/tam-ti-lao-mau-ultimate.webp', passive: 'assets/ui/skills/tam-ti-lao-mau-passive.webp' } },
    thach_dien_phat_tu: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/thach-dien-phat-tu-basic.webp', ultimate: 'assets/ui/skills/thach-dien-phat-tu-ultimate.webp', passive: 'assets/ui/skills/thach-dien-phat-tu-passive.webp' } },
    thach_thai_mau: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/thach-thai-mau-basic.webp', ultimate: 'assets/ui/skills/thach-thai-mau-ultimate.webp', passive: 'assets/ui/skills/thach-thai-mau-passive.webp' } },
    thanh_de_xuan_than: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/thanh-de-xuan-than-basic.webp', ultimate: 'assets/ui/skills/thanh-de-xuan-than-ultimate.webp', passive: 'assets/ui/skills/thanh-de-xuan-than-passive.webp' } },
    thay_mo: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/thay-mo-basic.webp', ultimate: 'assets/ui/skills/thay-mo-ultimate.webp', passive: 'assets/ui/skills/thay-mo-passive.webp' } },
    thiet_hac_dao_nhan: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/thiet-hac-dao-nhan-basic.webp', ultimate: 'assets/ui/skills/thiet-hac-dao-nhan-ultimate.webp', passive: 'assets/ui/skills/thiet-hac-dao-nhan-passive.webp' } },
    thiet_phien_ke_nu: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/thiet-phien-ke-nu-basic.webp', ultimate: 'assets/ui/skills/thiet-phien-ke-nu-ultimate.webp', passive: 'assets/ui/skills/thiet-phien-ke-nu-passive.webp' } },
    thiet_thi_ma_quan: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/thiet-thi-ma-quan-basic.webp', ultimate: 'assets/ui/skills/thiet-thi-ma-quan-ultimate.webp', passive: 'assets/ui/skills/thiet-thi-ma-quan-passive.webp' } },
    tho_a: { job: 'Hộ vệ', skillIcons: { basic: 'assets/ui/skills/tho-a-basic.webp', ultimate: 'assets/ui/skills/tho-a-ultimate.webp', passive: 'assets/ui/skills/tho-a-passive.webp' } },
    tich_dao: { job: 'Sát thủ', skillIcons: { basic: 'assets/ui/skills/tich-dao-basic.webp', ultimate: 'assets/ui/skills/tich-dao-ultimate.webp', passive: 'assets/ui/skills/tich-dao-passive.webp' } },
    tieu_linh: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/tieu-linh-basic.webp', ultimate: 'assets/ui/skills/tieu-linh-ultimate.webp', passive: 'assets/ui/skills/tieu-linh-passive.webp' } },
    tieu_phong: { job: 'Ngự Phong', skillIcons: { basic: 'assets/ui/skills/tieu-phong-basic.webp', ultimate: 'assets/ui/skills/tieu-phong-ultimate.webp', passive: 'assets/ui/skills/tieu-phong-passive.webp' } },
    tinh_mac: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/tinh-mac-basic.webp', ultimate: 'assets/ui/skills/tinh-mac-ultimate.webp', passive: 'assets/ui/skills/tinh-mac-passive.webp' } },
    toa_lien_tu_nu: { job: 'Hỗ trợ', skillIcons: { basic: 'assets/ui/skills/toa-lien-tu-nu-basic.webp', ultimate: 'assets/ui/skills/toa-lien-tu-nu-ultimate.webp', passive: 'assets/ui/skills/toa-lien-tu-nu-passive.webp' } },
    toan_ban_thuong_nhan: { job: 'Xạ thủ', skillIcons: { basic: 'assets/ui/skills/toan-ban-thuong-nhan-basic.webp', ultimate: 'assets/ui/skills/toan-ban-thuong-nhan-ultimate.webp', passive: 'assets/ui/skills/toan-ban-thuong-nhan-passive.webp' } },
    trieu_cot_ba_bong: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/trieu-cot-ba-bong-basic.webp', ultimate: 'assets/ui/skills/trieu-cot-ba-bong-ultimate.webp', passive: 'assets/ui/skills/trieu-cot-ba-bong-passive.webp' } },
    truc_nhan_vo_cot: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/truc-nhan-vo-cot-basic.webp', ultimate: 'assets/ui/skills/truc-nhan-vo-cot-ultimate.webp', passive: 'assets/ui/skills/truc-nhan-vo-cot-passive.webp' } },
    trung_co_dong_tu: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/trung-co-dong-tu-basic.webp', ultimate: 'assets/ui/skills/trung-co-dong-tu-ultimate.webp', passive: 'assets/ui/skills/trung-co-dong-tu-passive.webp' } },
    tu_diep_tien: { job: 'Hồi máu', skillIcons: { basic: 'assets/ui/skills/tu-diep-tien-basic.webp', ultimate: 'assets/ui/skills/tu-diep-tien-ultimate.webp', passive: 'assets/ui/skills/tu-diep-tien-passive.webp' } },
    van_phong: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/van-phong-basic.webp', ultimate: 'assets/ui/skills/van-phong-ultimate.webp', passive: 'assets/ui/skills/van-phong-passive.webp' } },
    van_tuong_son_nhan: { job: 'Pháp sư', skillIcons: { basic: 'assets/ui/skills/van-tuong-son-nhan-basic.webp', ultimate: 'assets/ui/skills/van-tuong-son-nhan-ultimate.webp', passive: 'assets/ui/skills/van-tuong-son-nhan-passive.webp' } },
    xich_nhat_dao_dong: { job: 'Đấu sĩ', skillIcons: { basic: 'assets/ui/skills/xich-nhat-dao-dong-basic.webp', ultimate: 'assets/ui/skills/xich-nhat-dao-dong-ultimate.webp', passive: 'assets/ui/skills/xich-nhat-dao-dong-passive.webp' } },
  });
  // Co chữ cho vừa khung: giữ một dòng, giảm cỡ chữ tới tối đa 55% thay vì xuống dòng/cắt chữ.
  const vcFitText = el => {
    if (!el || !el.isConnected) return;
    el.style.fontSize = '';
    const base = parseFloat(getComputedStyle(el).fontSize) || 16;
    let size = base;
    for (let i = 0; i < 12 && el.scrollWidth > el.clientWidth + 1 && size > base * 0.55; i++) {
      size *= 0.94;
      el.style.setProperty('font-size', size.toFixed(2) + 'px', 'important');
    }
  };
  // 2026-11-28 (owner): CHỈ MỘT giao diện chi tiết cho toàn bộ roster. Bảng VC_HERO_PROFILES ở trên
  // chỉ còn là dữ liệu trình bày TUỲ CHỌN (nghề ngắn, 3 icon skill);
  // khung nhân vật do hero-detail-idle-fit.js đo từ atlas — không tướng nào có idleH riêng.
  const vcProfile = id => VC_HERO_PROFILES[id] || {};
  // Bộ icon skill cũ (assets/ui/skill-seals/<id>/<slot>.jpg) — 12 tướng đã có art riêng.
  const VC_SKILL_SEAL_HEROES = Object.freeze([
    'lac_yen', 'cung_thu_tre', 'co_dao_ganh_hoi', 'phong_tu', 'thuy_nuong_roi_nuoc',
    'hong_lien_dao_nuong', 'thach_quyen', 'dinh_loi', 'to_diep', 'ong_hang_pho', 'luc_anh', 'thay_mo'
  ]);
  const vcEnabled = id => !!id && !!(typeof DATA !== 'undefined' && DATA.heroes && DATA.heroes[id]);
  const VC_ELEMENT_KEY = Object.freeze({ 'Hỏa': 'hoa', 'Thủy': 'thuy', 'Thổ': 'tho', 'Kim': 'kim', 'Mộc': 'moc' });
  const vcElementKey = id => {
    const he = DATA.heroes[id]?.he;
    const nm = (typeof HE === 'object' && HE[he]) ? HE[he].nm : '';
    return VC_ELEMENT_KEY[nm] || '';
  };
  globalThis.HV_VC_HERO_PROFILES = VC_HERO_PROFILES;
  const body = document.getElementById('hdBody');
  let currentHero = null, selected = 'attributes', bachUpgradeCount = 1;
  const vcNode = (tag, cls, text) => {
    const node = document.createElement(tag); node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  function vcStatTable(stats, next = null) {
    const table = vcNode('div', 'vc-attribute-table');
    const rows = [['hp','♥','HP'],['atk','⚔','Công'],['def','◈','Thủ'],['spd','➟','Tốc độ']];
    if (!next) rows.push(['crit','✧','Bạo kích'],['evasion','◇','Né tránh']);
    for (const [key, icon, label] of rows) {
      const row = vcNode('div', 'vc-attribute-row');
      const shown = v => (key === 'hp' || key === 'atk' || key === 'def') ? Number(globalThis.hvShownStat?.(v) ?? v) : v;
      const value = shown(Number(stats[key]) || 0);
      const percent = key === 'crit' || key === 'evasion';
      row.append(vcNode('i', '', icon), vcNode('span', '', label),
        vcNode('b', '', value.toLocaleString('vi-VN') + (percent ? '%' : '')));
      if (next) {
        const after = shown(Number(next[key]) || 0), gain = after - value;
        row.append(vcNode('span', 'vc-stat-arrow', '→'),
          vcNode('b', 'vc-stat-after', after.toLocaleString('vi-VN')),
          vcNode('small', 'vc-stat-gain', (gain >= 0 ? '+' : '') + gain.toLocaleString('vi-VN')));
      }
      table.append(row);
    }
    return table;
  }
  // Mirror the canonical star-dependent base term; never modify P for a preview.
  function vcNextStarStats(id) {
    const base = DATA.heroes[id]?.stats;
    if (!base || typeof heroStats !== 'function') return null;
    const stars = heroStars(id), lm = 1 + .08 * (heroLevel(id) - 1);
    const sm = 1 + .12 * (stars - 1), nextSm = stars >= 6 ? sm : sm + .12;
    const sp = typeof setPcts === 'function' ? setPcts(id) : {pct:0};
    const fm = typeof forgeMoldBonus === 'function' ? forgeMoldBonus(id) : {};
    const guild = typeof guildPct === 'function' ? guildPct() : {};
    const gt = typeof guildTechCombat === 'function' ? guildTechCombat() : {};
    const rb = typeof relationshipStatBonus === 'function' ? relationshipStatBonus(id) : {};
    const mb = typeof masteryBonus === 'function' ? masteryBonus(id) : {};
    const dp = typeof breakthroughBonus === 'function' ? breakthroughBonus(P,id) : {};
    const am = 1 + .02 * (typeof awakeningRank === 'function' ? awakeningRank(id) : 0);
    const delta = {};
    for (const key of ['hp','atk','def']) {
      const clan = key === 'hp' && typeof clanPct === 'function' ? clanPct() :
        key === 'atk' && typeof clanAtkBonus === 'function' ? clanAtkBonus() : 0;
      const pct = (sp.pct || 0) + (fm[key] || 0) + (guild.stat === key ? guild.pct || 0 : 0) +
        clan + (gt[key] || 0) + (rb[key] || 0) + (mb[key] || 0) + (dp[key] || 0);
      const term = (Number(base[key]) || 0) * lm * (1 + pct) * am;
      delta[key] = Math.round(term * nextSm) - Math.round(term * sm);
    }
    const projected = window.HonVietAccountGear?.heroDetailGear?.previewBaseDelta?.(id, delta);
    return projected || null;
  }

  function equipmentPanel(id) {
    const panel = document.createElement('section');
    panel.className = 'section hv-detail-equipment';
    const el = (tag, cls, text) => {
      const node = document.createElement(tag); node.className = cls;
      if (text != null) node.textContent = text;
      return node;
    };
    const gearAPI = window.HonVietAccountGear?.heroDetailGear;
    const slots = gearAPI?.slots || window.HonVietAccountGear?.slots || [];
    let selectedSlot = slots[0]?.id;
    let mode = 'info';
    const layout = el('div', 'hv-equipment-layout');
    const left = el('div', 'hv-equipment-side is-left');
    const right = el('div', 'hv-equipment-side is-right');
    const center = el('div', 'hv-equipment-center');
    center.dataset.heroPreview = id;
    layout.append(left, center, right);
    const details = el('div', 'vc-item-details');
    const note = el('p', 'vc-screen-note', 'Trang bị toàn đội');
    panel.append(note, layout, details);
    const itemOf = uid => (P.inventory || []).find(item => item.uid === uid);
    const artFor = (slot, item) => {
      const names = { I:'non', II:'dai', III:'day-chuyen', IV:'nhan', VI:'quan', VIII:'gang', IX:'ho-uyen', X:'khan' };
      return names[slot] && item ? 'assets/items/equipment/slots/' + names[slot] + '-' + item.rar + '.webp'
        : globalThis.honVietEquipmentAssetFor?.(item) || 'assets/ui/menu-v3233/icons/forge.png';
    };
    const button = (text, action, disabled = false) => {
      const node = el('button', 'btn', text); node.type = 'button'; node.disabled = disabled;
      node.addEventListener('click', action); return node;
    };
    const change = (uid, action) => {
      const saved = gearAPI?.change(selectedSlot, uid, action);
      if (!saved) { toast('Trang bị chưa sẵn sàng.'); return; }
      if (!saved.ok) { toast(saved.message || 'Chưa lưu được trang bị.'); return; }
      panel.dataset.changed = 'true';
      mode = 'info'; refreshResbar(); render();
    };
    function render() {
      left.replaceChildren(); right.replaceChildren(); details.replaceChildren();
      slots.forEach((slot, index) => {
        const item = itemOf(P.gear?.[slot.id]);
        const cell = button('', () => { selectedSlot = slot.id; mode = item ? 'info' : 'pick'; render(); });
        const glow = item && typeof enhGlowTier === 'function' ? enhGlowTier(item.lvl, item.rar) : '';
        cell.className = 'hv-equipment-slot hv-gear-slot' + (glow ? ' hv-glow-' + glow : '') + (selectedSlot === slot.id ? ' is-selected' : '');
        if (glow) cell.dataset.glow = glow;
        cell.setAttribute('aria-label', slot.name + (item ? ' · ' + itemName(item) : ' · Chưa trang bị'));
        cell.setAttribute('aria-pressed', String(selectedSlot === slot.id));
        if (item) { const img = el('img', 'hv-equipment-slot-art'); img.src = gearAPI?.art(slot.id, item) || artFor(slot.id, item); img.alt = ''; cell.append(img); }
        else cell.append(el('span', 'vc-empty-slot', '+'));
        cell.append(el('span', 'hv-equipment-copy', slot.name));
        (index < 6 ? left : right).append(cell);
      });
      const slot = slots.find(value => value.id === selectedSlot);
      if (!slot) { details.append(el('p', '', 'Chưa có dữ liệu trang bị.')); return; }
      const item = itemOf(P.gear?.[selectedSlot]);
      try { window.HV_ENH_FX && window.HV_ENH_FX.attach(panel); } catch (_) {}
      details.append(el('h3', '', slot.name));
      if (mode === 'pick') {
        const list = gearAPI?.candidates(selectedSlot) || [];
        if (!list.length) details.append(el('p', '', 'Chưa có trang bị phù hợp trong kho.'));
        for (const candidate of list) {
          const choice = button(itemName(candidate) + ' +' + candidate.lvl, () => change(candidate.uid, 'equip'));
          const art = el('img', 'vc-choice-art'); art.src = gearAPI.art(selectedSlot, candidate); art.alt = '';
          choice.prepend(art); details.append(choice);
        }
        details.append(button('Quay lại', () => { mode = 'info'; render(); }));
        return;
      }
      if (!item) {
        details.append(el('p', '', 'Ô trống · chọn trang bị từ kho để mặc.'));
        details.append(button('Chọn trang bị', () => { mode = 'pick'; render(); }));
        return;
      }
      details.append(el('h4', '', itemName(item) + ' +' + item.lvl + ' · ' + item.rar.toUpperCase()));
      const selectedArt = el('img', 'vc-selected-item-art');
      selectedArt.src = gearAPI?.art(selectedSlot, item) || artFor(selectedSlot, item); selectedArt.alt = '';
      details.prepend(selectedArt);
      const stat = DATA.items.statName[item.slot] || '';
      details.append(el('p', '', stat + ' +' + (globalThis.hvShownItemStat?.(item) ?? itemStat(item))));
      if (mode === 'enhance') {
        const max = gearMaxLvl(item), cost = enhCost(item);
        const capped = item.lvl >= max;
        details.append(el('p', 'vc-next-stat', capped ? 'Đã đạt cấp tối đa' :
          stat + ' +' + (globalThis.hvShownItemStat?.(item) ?? itemStat(item)) + ' → +' + (globalThis.hvShownItemStat?.({...item, lvl:item.lvl + 1}) ?? itemStat({...item, lvl:item.lvl + 1}))));
        details.append(el('p', '', capped ? '' : 'Chi phí: ' + cost.gold + ' Vàng · ' + cost.hoat + ' Hoạt lực'));
        details.append(button('Cường hoá', () => {
          if (enhanceItem(item.uid)) { panel.dataset.changed = 'true'; refreshResbar(); render(); }
        }, capped || P.gold < cost.gold || (P.hoat || 0) < cost.hoat));
        details.append(button('Quay lại', () => { mode = 'info'; render(); }));
      } else {
        details.append(button('Cường hoá', () => { mode = 'enhance'; render(); }));
        details.append(button('Thay đồ', () => { mode = 'pick'; render(); }));
        details.append(button('Tháo', () => change(item.uid, 'unequip')));
      }
    }
    render();
    return panel;
  }

  // Owner 2026-10-26: cây Đột phá 4 mốc. Không tạo handler mới ngoài nút mở mốc.
  function breakthroughPanel(id) {
    const panel = document.createElement('section');
    panel.className = 'section hv-detail-breakthrough';
    const heading = document.createElement('h3');
    heading.textContent = 'Cây Đột phá';
    const opened = typeof breakthroughLevel === 'function' ? breakthroughLevel(P, id) : 0;
    const sub = document.createElement('p');
    sub.className = 'hv-dp-sub';
    sub.textContent = 'Đã mở ' + opened + '/4 mốc · mở bằng cấp, sao, vàng và Tinh.';
    panel.append(heading, sub);
    const list = document.createElement('div');
    list.className = 'hv-dp-list';
    const steps = typeof BREAKTHROUGH_STEPS !== 'undefined' ? BREAKTHROUGH_STEPS : [];
    const state = typeof canBreakthrough === 'function'
      ? canBreakthrough(P, id, { level: heroLevel(id), stars: heroStars(id), gold: P.gold, tinh: P.tinh || 0 })
      : { ok: false, code: 'UNAVAILABLE', message: '' };
    for (const step of steps) {
      const done = step.id <= opened;
      const isNext = !!state.step && state.step.id === step.id;
      const row = document.createElement('div');
      row.className = 'hv-dp-step' + (done ? ' is-done' : '') + (isNext && state.ok ? ' is-ready' : '');
      const dot = document.createElement('span'); dot.className = 'hv-dp-dot'; dot.textContent = done ? '✓' : String(step.id);
      const copy = document.createElement('div'); copy.className = 'hv-dp-copy';
      const name = document.createElement('b'); name.textContent = step.name;
      const note = document.createElement('small'); note.textContent = step.note;
      const req = document.createElement('small'); req.className = 'hv-dp-req';
      req.textContent = 'Cấp ' + step.level + ' · ' + step.stars + '★ · 🪙' + step.gold + ' · ✨' + step.tinh;
      copy.append(name, note, req);
      row.append(dot, copy);
      if (!done && isNext) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn gold sm';
        button.textContent = state.ok ? 'Đột phá' : 'Chưa đủ';
        button.disabled = !state.ok;
        if (!state.ok && state.message) button.title = state.message;
        button.addEventListener('click', () => {
          if (typeof heroBreakthrough !== 'function') return;
          // heroBreakthrough tự render lại chi tiết tướng, không mount lần hai.
          heroBreakthrough(id);
        });
        row.append(button);
      }
      list.append(row);
    }
    panel.append(list);
    if (!state.ok && state.message) {
      const hint = document.createElement('p');
      hint.className = 'hv-dp-hint';
      hint.textContent = state.message;
      panel.append(hint);
    }
    return panel;
  }

  function mount(id) {
    if (id !== currentHero) { currentHero = id; selected = 'attributes'; bachUpgradeCount = 1; }
    const vcRoot = document.getElementById('hvHeroDetailRoot');
    vcRoot?.toggleAttribute('data-vc-layout', vcEnabled(id));
    if (vcRoot) {
      const profile = vcProfile(id);
      if (vcEnabled(id)) {
        vcRoot.dataset.vcElement = vcElementKey(id);
        vcRoot.style.setProperty('--vc-idle-scale', String(profile.idleScale || 1));
        // Khung nhân vật (cao/rộng/chân) KHÔNG lấy từ bảng profile nữa: hero-detail-idle-fit.js
        // đo alpha của atlas (footline + chiều cao hình) rồi ghi --vc-idle-h/--vc-idle-shift-u,
        // nên mọi tướng dùng đúng khung của Tịch Dao, không tướng nào có số cứng riêng.
        vcRoot.style.removeProperty('--vc-idle-h');
        vcRoot.style.removeProperty('--vc-idle-shift-u');
        vcRoot.style.removeProperty('--vc-idle-shift-x-u');
        // Căn lại ngay khi màn vẽ xong, trước khi trình duyệt kịp hiện khung chưa căn.
        queueMicrotask(() => { globalThis.__hvIdleFit?.tick(); });
      } else { delete vcRoot.dataset.vcElement; vcRoot.style.removeProperty('--vc-idle-scale'); vcRoot.style.removeProperty('--vc-idle-h'); vcRoot.style.removeProperty('--vc-idle-shift-u'); vcRoot.style.removeProperty('--vc-idle-shift-x-u'); }
    }
    const children = Array.from(body.children), stage = body.querySelector('.hstage');
    const oldTabs = body.querySelector('.hero-art-tabs');
    // Tướng chưa có canvas chuyển động (art role tĩnh, tướng legacy): vẫn render trong CÙNG khung
    // 9:16 bằng canvas tĩnh vẽ ảnh master/role-art, để mọi tướng đi chung một đường render.
    if (vcEnabled(id) && stage && !stage.querySelector('canvas')) {
      const stillSrc = typeof portraitSrc === 'function' ? (portraitSrc(id, 'master') || portraitSrc(id, 'card') || '') : '';
      if (stillSrc) {
        const still = document.createElement('canvas');
        still.id = 'hvStaticDetailIdle';
        still.width = 480; still.height = 440;
        still.className = 'hv-static-idle';
        still.setAttribute('aria-label', (DATA.heroes[id]?.name || 'Tướng') + ' idle');
        const stillContext = still.getContext('2d');
        const stillArt = new Image();
        stillArt.decoding = 'async';
        stillArt.onload = () => {
          if (!still.isConnected || !stillArt.naturalWidth) return;
          const fit = Math.min(480 / stillArt.naturalWidth, 440 / stillArt.naturalHeight);
          const drawW = stillArt.naturalWidth * fit, drawH = stillArt.naturalHeight * fit;
          stillContext.clearRect(0, 0, 480, 440);
          stillContext.drawImage(stillArt, (480 - drawW) / 2, 440 - drawH, drawW, drawH);
        };
        stillArt.src = stillSrc;
        stage.append(still);
      }
    }
    const skills = children.filter(node => node.matches('.skillbox'));
    if (vcEnabled(id)) {
      // Player-facing wording; retain levels, costs, limits and counterplay.
      for (const skill of skills) {
        const heading = skill.querySelector('.sn');
        if (heading) heading.textContent = heading.textContent.replace('Basic —', 'Công thường —').replace('Ultimate —', 'Tuyệt kỹ —');
        const meta = skill.querySelector('.skill-meta');
        if (!meta) continue;
        const level = meta.textContent.match(/(?:Basic|Ultimate) Lv\.(\d+)/);
        if (level) meta.textContent = 'Cấp kỹ năng: ' + level[1];
        else meta.textContent = meta.textContent.replace('on_skill_or_dodge', 'khi tung chiêu hoặc né');
      }
    }
    const breakthrough = [breakthroughPanel(id)];
    const bonds = children.filter(node => node.matches('.lorebox,.relbox'));
    const mastery = [body.querySelector('#masteryPanel'), body.querySelector('#awBtn')?.closest('.section')].filter(Boolean);
    const medals = body.querySelector('.medalrow');
    const upgrades = body.querySelector('.upgrades');
    const assigned = new Set([stage, oldTabs, medals, upgrades, ...skills, ...bonds, ...mastery, ...breakthrough]);
    const attributes = children.filter(node => !assigned.has(node));
    const content = { attributes, skills, equipment: [equipmentPanel(id)], breakthrough, bonds, mastery };

    body.classList.add('hv-detail-tabs-layout');
    oldTabs?.remove();
    const workspace = document.createElement('div'); workspace.className = 'hv-detail-workspace';
    const strip = document.createElement('div');
    strip.className = 'hv-detail-tablist'; strip.setAttribute('role', 'tablist');
    strip.setAttribute('aria-label', 'Hồ sơ chiến binh');
    const buttons = new Map(), panels = new Map();
    workspace.append(strip);
    for (const [key, label] of tabs) {
      const button = document.createElement('button');
      button.type = 'button'; button.id = 'hero-tab-' + key;
      button.className = 'btn sm'; button.textContent = label; button.dataset.detailTab = key;
      button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', 'hero-panel-' + key);
      const panel = document.createElement('div');
      panel.id = 'hero-panel-' + key; panel.className = 'hv-detail-panel';
      panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', button.id);
      panel.append(...content[key]);
      strip.append(button); workspace.append(panel);
      buttons.set(key, button); panels.set(key, panel);
    }
    // Move live nodes, including their original command listeners; never clone
    // the idle canvas or rebuild progression actions in the presentation layer.
    const dock = document.createElement('div'); dock.className = 'hv-scene-dock';
    dock.append(medals, upgrades);
    const shortcuts = document.createElement('div'); shortcuts.className = 'hv-scene-skills';
    shortcuts.setAttribute('aria-label', 'Chiêu thức của tướng');
    let revealBachDetails;
    const labels = { basic: 'Công thường', ultimate: 'Tuyệt kỹ', passive: 'Nội tại' };
    for (const skill of skills) {
      const slot = skill.dataset.skillSlot;
      const button = document.createElement('button'); button.type = 'button';
      button.className = 'hv-scene-skill'; button.dataset.skillSlot = slot;
      const icon = document.createElement('span'); icon.className = 'hv-scene-skill-seal';
      icon.textContent = skill.dataset.skillIcon || '✦'; icon.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span'); label.textContent = labels[slot] || 'Kỹ năng';
      button.setAttribute('aria-label', skill.querySelector('.sn')?.textContent || label.textContent);
      button.setAttribute('aria-controls', vcEnabled(id) ? 'vc-detail-content' : 'hero-panel-skills');
      button.append(icon, label);
      button.addEventListener('click', () => {
        if (vcEnabled(id) && revealBachDetails) revealBachDetails('skills', skill, button);
        else activate('skills', true);
        skill.scrollIntoView({ block: 'nearest' });
      });
      shortcuts.append(button);
    }
    stage.append(shortcuts);
    const owned = OFFICIAL_ROSTER_12_IDS.filter(heroId => !isRetiredHero(heroId) && P.heroes[heroId]?.owned);
    if (owned.length > 1 && owned.includes(id)) {
      for (const [delta, label, glyph] of [[-1, 'Tướng trước', '‹'], [1, 'Tướng sau', '›']]) {
        const arrow = document.createElement('button'); arrow.type = 'button';
        arrow.className = 'hv-scene-arrow ' + (delta < 0 ? 'is-prev' : 'is-next');
        arrow.textContent = glyph; arrow.setAttribute('aria-label', label);
        arrow.addEventListener('click', () => {
          renderHeroDetail(owned[(owned.indexOf(id) + delta + owned.length) % owned.length]);
          body.querySelector(delta < 0 ? '.is-prev' : '.is-next')?.focus({ preventScroll: true });
        });
        stage.append(arrow);
      }
    }
    if (vcEnabled(id)) {
      // Compact approved profile. Move existing live command nodes into Chi tiết;
      // the main Upgrade command delegates to the original button, never mutations.
      const originalButtons = Array.from(upgrades.querySelectorAll('button'));
      const one = upgrades.querySelector('#lvBtn') || originalButtons.find(button =>
        /nâng cấp|lên cấp/i.test(button.textContent || ''));
      const five = upgrades.querySelector('#lv5Btn, #lv5, #lvFiveBtn, #lv5xBtn') ||
        originalButtons.find(button => button !== one &&
          /(?:[×x+]\s*5|5\s*(?:cấp|lần))/i.test(button.textContent || ''));
      const overview = document.createElement('div');
      overview.className = 'vc-overview';
      const selector = document.createElement('div');
      selector.className = 'vc-upgrade-mode';
      selector.setAttribute('role', 'group');
      selector.setAttribute('aria-label', 'Số cấp nâng');
      const price = document.createElement('div');
      price.className = 'vc-upgrade-price';
      price.setAttribute('aria-live', 'polite');
      const primary = document.createElement('button');
      primary.type = 'button'; primary.className = 'btn vc-primary-upgrade';
      primary.textContent = 'Nâng cấp';
      let count = bachUpgradeCount;
      const modeButtons = [];
      const updateUpgrade = () => {
        const source = count === 5 ? five : one;
        const offer = typeof heroLevelUpOffer === 'function' ? heroLevelUpOffer(id, count) : null;
        const available = !!source && !source.disabled && (!offer || offer.count > 0);
        price.classList.toggle('is-batch', count === 5);
        primary.disabled = !available;
        primary.textContent = count === 5 && offer?.count ? 'Nâng ' + offer.count + ' cấp' : 'Nâng cấp';
        const coin = document.createElement('i');
        coin.className = 'vc-coin'; coin.setAttribute('aria-hidden', 'true');
        const fmtGold = n => new Intl.NumberFormat('vi-VN').format(n) + ' Vàng';
        if (!source) price.textContent = 'Chưa có lệnh nâng cấp ' + count + ' cấp';
        else if (!offer) price.textContent = source.textContent.trim();
        else if (offer.count) price.replaceChildren(coin, fmtGold(offer.total));
        else if (offer.cap) price.textContent = 'Đã tối đa';
        else price.replaceChildren(coin, fmtGold(offer.nextCost));
        primary.title = offer && offer.count
          ? 'Nâng ' + offer.count + ' cấp · ' + fmtGold(offer.total)
          : (offer?.cap ? 'Đã đạt cấp tối đa' : 'Không đủ Vàng');
        for (const option of modeButtons) {
          const active = Number(option.dataset.count) === count;
          option.setAttribute('aria-pressed', String(active));
          option.classList.toggle('is-active', active);
        }
      };
      for (const amount of [1, 5]) {
        const option = document.createElement('button');
        option.type = 'button'; option.className = 'vc-mode-btn';
        option.dataset.count = String(amount); option.textContent = '×' + amount;
        option.disabled = amount === 5 && !five;
        option.addEventListener('click', () => { count = amount; bachUpgradeCount = amount; updateUpgrade(); });
        selector.append(option); modeButtons.push(option);
      }
      primary.addEventListener('click', () => {
        const source = count === 5 ? five : one;
        if (!source || source.disabled) return;
        // Existing level-up transaction/receipt handler remains the only owner.
        source.click();
      });
      // Hide only the original duplicated level buttons; other command handlers
      // (star-up, reset and related advancement) remain accessible below.
      if (one) one.classList.add('vc-proxy-source');
      if (five) five.classList.add('vc-proxy-source');
      overview.append(price, selector, primary);
      updateUpgrade();

      const features = document.createElement('nav');
      features.className = 'vc-feature-menu';
      features.setAttribute('aria-label', 'Chức năng của tướng');
      const ICONS = 'assets/ui/hero-detail/reference-v3/'; // Exact crops replace assets/ui/hero-detail/bach-dien-icons/
      const iconImg = name => {
        const img = document.createElement('img');
        img.src = ICONS + name + '.png'; img.alt = ''; img.decoding = 'async';
        img.draggable = false;
        return img;
      };
      // Header chips, power capsule, stat captions and skill seals (owner mock).
      const hero = DATA.heroes[id] || {};
      // Tên: chỉ tên chính, bỏ danh hiệu sau ' — ' (vd 'Đình Lôi — Vệ Binh Trống Đồng').
      const vcTitle = document.querySelector('#hvHeroDetailRoot [data-hd-title]');
      if (vcTitle) {
        vcTitle.textContent = String(hero.name || vcTitle.textContent || '').split(' — ')[0].trim();
        vcTitle.title = hero.name || '';
        setTimeout(() => vcFitText(vcTitle), 0);
      }
      const stars = stage.querySelector('.hsrar .stars');
      if (stars) {
        const n = Math.max(0, Math.min(6, heroStars(id)));
        stars.replaceChildren(); stars.setAttribute('aria-label', n + ' sao');
        for (let i = 0; i < 6; i++) {
          const star = document.createElement('i'); star.className = 'vc-star' + (i < n ? ' is-filled' : '');
          star.setAttribute('aria-hidden', 'true'); stars.append(star);
        }
      }
      const element = stage.querySelector('.hshe');
      if (element && typeof HE === 'object' && HE[hero.he]) {
        element.title = element.textContent.trim();
        element.textContent = 'Hệ ' + HE[hero.he].nm;
      }
      const power = stage.querySelector('.hspow');
      if (power) {
        const row = document.createElement('div'); row.className = 'vc-power-row';
        const role = document.createElement('span'); role.className = 'vc-role';
        role.textContent = vcProfile(id).job || hero.role || '';
        role.title = hero.role || '';
        setTimeout(() => vcFitText(role), 0);
        const value = document.createElement('span'); value.className = 'vc-power';
        const glyph = document.createElement('i'); glyph.textContent = '⚔'; glyph.setAttribute('aria-hidden', 'true');
        const amount = document.createElement('b');
        amount.textContent = (power.textContent || '').replace(/[^\d.,]/g, '');
        value.append(glyph, ' Lực chiến ', amount);
        row.append(role, value);
        power.replaceWith(row);
      }
      // Stat bar: colored icon left, value over caption right (owner mock).
      const STAT_SVG = [
        '<path fill="#e5393b" d="M12 21s-7.2-4.5-9.4-8.7C1 9 3.1 5 6.7 5c2 0 3.4 1.1 4.3 2.5C12 6.1 13.4 5 15.4 5 19 5 21 9 20.9 12.3 18.9 16.5 12 21 12 21z"/>',
        '<path d="M4.5 4.5l10 10M19.5 4.5l-10 10M6.5 17.5l-2.5 2.5M17.5 17.5l2.5 2.5M8.5 15.5l-3-3M15.5 15.5l3-3" stroke="#dfe3ea" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
        '<path fill="#3b7fd8" stroke="#bcd8ff" stroke-width="1.3" d="M12 2.5l8 3v6c0 5-3.4 8.7-8 10.5-4.6-1.8-8-5.5-8-10.5v-6z"/>',
        '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7" stroke="#5db9ff" stroke-width="2.3" fill="none" stroke-linecap="round"/>'
      ];
      ['HP', 'Công', 'Thủ', 'Tốc độ'].forEach((caption, index) => {
        const cell = medals?.querySelectorAll('.mstat')[index];
        if (!cell || cell.querySelector('.vc-stat-ico')) return;
        const value = cell.querySelector('b');
        const ico = document.createElement('span'); ico.className = 'vc-stat-ico';
        ico.setAttribute('aria-hidden', 'true'); ico.dataset.stat = String(index);
        ico.innerHTML = '<svg viewBox="0 0 24 24">' + STAT_SVG[index] + '</svg>';
        const copy = document.createElement('span'); copy.className = 'vc-stat-copy';
        const small = document.createElement('small'); small.textContent = caption;
        copy.append(value, small);
        cell.replaceChildren(ico, copy);
        cell.setAttribute('aria-label', caption + ' ' + (value?.textContent || ''));
      });
      const medal = medals?.querySelector('.medal');
      if (medal && !medal.querySelector('.vc-lv-cap')) {
        const level = medal.querySelector('b')?.textContent || '';
        const max = ((medal.querySelector('small')?.textContent || '').match(/\d+/) || ['30'])[0];
        const top = document.createElement('small'); top.className = 'vc-lv-cap'; top.textContent = 'Cấp';
        const val = document.createElement('b'); val.textContent = level;
        const cap = document.createElement('span'); cap.textContent = '/' + max;
        val.append(cap);
        medal.replaceChildren(top, val);
        medal.setAttribute('aria-label', 'Cấp ' + level + ' trên ' + max);
      }
      for (const seal of shortcuts.querySelectorAll('.hv-scene-skill-seal')) {
        const slot = seal.closest('.hv-scene-skill')?.dataset.skillSlot;
        if (!['basic', 'ultimate', 'passive'].includes(slot)) continue;
        const skillArt = vcProfile(id).skillIcons;
        if (skillArt === 'reference-v3') { seal.textContent = ''; seal.append(iconImg(slot)); seal.classList.add('has-art'); }
        // Mỗi tướng dùng icon riêng của mình, không bao giờ mượn icon Bạch Diện.
        else if (skillArt && skillArt[slot]) {
          const img = document.createElement('img');
          img.src = skillArt[slot];
          img.alt = '';
          img.decoding = 'async';
          seal.replaceChildren(img);
          seal.classList.remove('vc-native-skill');
          seal.classList.add('has-art');
        } else if (VC_SKILL_SEAL_HEROES.includes(id)) {
          // Bộ icon riêng đã ship cho 12 tướng (assets/ui/skill-seals) — dùng ảnh, không dùng ấn chữ.
          const img = document.createElement('img');
          img.src = 'assets/ui/skill-seals/' + id + '/' + slot + '.jpg';
          img.alt = '';
          img.decoding = 'async';
          seal.replaceChildren(img);
          seal.classList.remove('vc-letter-seal', 'vc-native-skill');
          seal.classList.add('has-art');
        } else {
          // Chưa có icon riêng: ấn chữ đầu tên kỹ năng (tạm thời, KHÔNG dùng emoji).
          const skillNode = skills.find(skill => skill.dataset.skillSlot === slot);
          const title = (skillNode?.querySelector('.sn')?.textContent || '').replace(/^[^—]*—\s*/, '').trim();
          seal.textContent = (title.match(/\p{L}/u) || [''])[0].toUpperCase();
          seal.classList.add('vc-native-skill', 'vc-letter-seal');
        }
      }
      const feature = (label, symbol, action) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'vc-feature';
        const art = document.createElement('span');
        art.className = 'vc-feature-symbol';
        art.append(iconImg(symbol));
        art.setAttribute('aria-hidden', 'true');
        const caption = document.createElement('span');
        caption.textContent = label;
        button.append(art, caption); button.addEventListener('click', action);
        return button;
      };
      const sheet = document.createElement('dialog');
      sheet.className = 'vc-detail-sheet';
      sheet.setAttribute('aria-labelledby', 'vc-sheet-heading');
      const sheetHeader = document.createElement('header'); sheetHeader.className = 'vc-sheet-header';
      const sheetIcon = document.createElement('span'); sheetIcon.className = 'vc-sheet-icon'; sheetIcon.setAttribute('aria-hidden', 'true');
      const sheetTitle = document.createElement('h2'); sheetTitle.id = 'vc-sheet-heading'; sheetTitle.textContent = 'Chi tiết tướng';
      const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Đóng'; close.className = 'vc-sheet-close';
      close.setAttribute('aria-label', 'Quay lại');
      sheetHeader.append(sheetIcon, sheetTitle, close);
      const brandBar = document.createElement('div'); brandBar.className = 'vc-brand-bar';
      const brandLogo = document.createElement('img'); brandLogo.src = 'assets/ui/an-ba-dao/logo-v1.webp'; brandLogo.alt = 'An Bá Đạo';
      const wallet = document.createElement('div'); wallet.className = 'vc-wallet';
      brandBar.append(brandLogo, wallet);
      const skillChoices = document.createElement('nav'); skillChoices.className = 'vc-popup-skills'; skillChoices.setAttribute('aria-label', 'Chọn kỹ năng');
      for (const original of stage.querySelectorAll('.hv-scene-skill')) {
        const choice = original.cloneNode(true); choice.removeAttribute('id');
        choice.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        choice.addEventListener('click', () => original.click()); skillChoices.append(choice);
      }
      const understood = document.createElement('button'); understood.type = 'button'; understood.className = 'btn vc-skill-understood'; understood.textContent = 'Đã hiểu'; understood.addEventListener('click', () => sheet.close());
      let sheetOpener = null;
      let skillPopupTarget = null;
      let skillPopupSummary = null;
      // Render a still of the current hero without moving or duplicating its live idle.
      const updatePreview = container => {
        if (!container) return;
        container.replaceChildren();
        const source = stage.querySelector('canvas');
        if (source?.width && source?.height) {
          const preview = document.createElement('canvas');
          let crop = {x:0,y:0,w:source.width,h:source.height};
          try {
            const pixels = source.getContext('2d').getImageData(0,0,source.width,source.height).data;
            let x0=source.width,y0=source.height,x1=0,y1=0;
            for (let y=0;y<source.height;y+=2) for (let x=0;x<source.width;x+=2) {
              if (pixels[(y*source.width+x)*4+3] < 24) continue;
              x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
            }
            if (x1>x0 && y1>y0) crop={x:x0,y:y0,w:Math.min(source.width-x0,x1-x0+3),h:Math.min(source.height-y0,y1-y0+3)};
          } catch (_) { /* cross-origin canvas: retain the original frame */ }
          preview.width = crop.w; preview.height = crop.h;
          preview.getContext('2d').drawImage(source,crop.x,crop.y,crop.w,crop.h,0,0,crop.w,crop.h);
          preview.setAttribute('aria-label', hero.name || 'Tướng');
          container.append(preview);
        } else if (typeof portraitSrc === 'function') {
          const image = document.createElement('img');
          image.src = portraitSrc(id, 'master') || portraitSrc(id, 'card');
          image.alt = hero.name || 'Tướng'; container.append(image);
        }
      };
      const restoreSkillPopup = () => {
        if (!skillPopupTarget) return;
        skillPopupSummary?.remove(); skillPopupSummary = null;
        for (const node of panels.get('skills')?.children || []) node.hidden = false;
        strip.hidden = false;
        workspace.classList.remove('is-skill-popup');
        skillPopupTarget = null;
      };
      const reveal = (key, target, opener) => {
        restoreSkillPopup();
        activate(key); sheetOpener = opener || detailTrigger;
        sheet.dataset.sheetView = target === upgrades ? 'star' : key;
        skillChoices.hidden = key !== 'skills'; understood.hidden = key !== 'skills';
        [...skillChoices.children].forEach((choice,index) => choice.setAttribute('aria-pressed', String(stage.querySelectorAll('.hv-scene-skill')[index] === opener)));
        wallet.replaceChildren();
        for (const [icon, amount, label] of [['◉', P.gold, 'Vàng'], ['◈', P.gems, 'Ngọc']]) {
          const chip = document.createElement('span'); chip.setAttribute('aria-label', label);
          chip.textContent = icon + ' ' + Number(amount || 0).toLocaleString('vi-VN'); wallet.append(chip);
        }
        strip.hidden = key === 'equipment' || target === upgrades || (key === 'skills' && !!target);
        const advancedSection = workspace.querySelector('.vc-advanced-actions');
        if (advancedSection) advancedSection.hidden = target !== upgrades;
        const summary = workspace.querySelector('.vc-profile-summary');
        if (summary) summary.hidden = target === upgrades || key === 'equipment' || key === 'skills';
        if (target === upgrades) {
          for (const panel of panels.values()) panel.hidden = true;
        }
        for (const [tabKey, tabButton] of buttons) {
          tabButton.hidden = !['attributes', 'breakthrough', 'bonds', 'mastery'].includes(tabKey);
        }
        if (key === 'equipment') {
          const equipment = panels.get('equipment');
          equipment.replaceChildren(equipmentPanel(id));
          updatePreview(equipment.querySelector('[data-hero-preview]'));
        }
        if (target === upgrades) updatePreview(starPreview);
        if (key === 'skills' && target) {
          skillPopupTarget = target;
          for (const node of panels.get('skills')?.children || []) node.hidden = node !== target;
          strip.hidden = true;
          workspace.classList.add('is-skill-popup');
          const name = target.querySelector('.sn, h3, h4, strong')?.textContent?.trim();
          // Display the existing skill cost, never a parallel skill definition.
          skillPopupSummary = document.createElement('div'); skillPopupSummary.className = 'vc-skill-summary';
          const kind = document.createElement('span'); kind.textContent = labels[target.dataset.skillSlot] || 'Kỹ năng';
          skillPopupSummary.append(kind);
          const cost = name?.match(/·\s*(\d+)\s*MP\s*$/)?.[1];
          if (cost != null) {
            const amount = document.createElement('strong'); amount.textContent = cost + ' Nộ';
            skillPopupSummary.append(amount);
          }
          target.prepend(skillPopupSummary);
          const sourceIcon = opener?.querySelector('.hv-scene-skill-seal');
          sheetIcon.replaceChildren();
          const sourceImage = sourceIcon?.querySelector('img');
          if (sourceImage) {
            const image = document.createElement('img'); image.src = sourceImage.src; image.alt = '';
            sheetIcon.append(image);
          } else sheetIcon.textContent = sourceIcon?.textContent || '✦';
          sheetIcon.style.backgroundImage = sourceIcon ? getComputedStyle(sourceIcon).backgroundImage : '';
          sheetIcon.dataset.skillSlot = target.dataset.skillSlot || '';
          sheetIcon.hidden = false;
          sheetTitle.textContent = name ? name.replace(/^.*?—\s*/, '').replace(/\s*·\s*\d+\s*MP$/, '') : 'Kỹ năng';
        } else {
          sheetIcon.hidden = true;
          sheetIcon.textContent = '';
          sheetIcon.style.backgroundImage = '';
          sheetIcon.dataset.skillSlot = '';
          sheetTitle.textContent = key === 'equipment' ? 'Trang bị' : target === upgrades ? 'Thăng sao' : 'Chi tiết';
        }
        if (!sheet.open) sheet.showModal();
        sheetOpener.setAttribute('aria-expanded', 'true');
        workspace.scrollTop = 0;
        // Small skill dialogs dismiss on the backdrop or the acknowledgement button.
        close.hidden = key === 'skills';
        if (key === 'skills') close.style.setProperty('display', 'none', 'important');
        else close.style.removeProperty('display');
        (key === 'skills' ? understood : close).focus({preventScroll:true});
      };
      revealBachDetails = reveal;
      close.addEventListener('click', () => sheet.close());
      sheet.addEventListener('close', () => {
        // A queued close event must not reset a newly reopened skill popup.
        if (sheet.open) return;
        restoreSkillPopup();
        sheet.dataset.sheetView = '';
        sheetIcon.hidden = true;
        sheetIcon.style.backgroundImage = '';
        sheetTitle.textContent = 'Chi tiết tướng';
        sheetOpener?.setAttribute('aria-expanded', 'false');
        if (sheetOpener?.isConnected) sheetOpener.focus({preventScroll:true});
        if (panels.get('equipment').querySelector('[data-changed="true"]')) {
          renderHeroDetail(id);
          body.querySelector('.vc-feature')?.focus({preventScroll:true});
        }
      });
      sheet.addEventListener('click', event => {
        if (event.target !== sheet) return;
        const rect = sheet.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) sheet.close();
      });
      const detailTrigger = feature('Chi tiết', 'details', () => reveal('attributes', null, detailTrigger));
      detailTrigger.setAttribute('aria-controls', 'vc-detail-content');
      detailTrigger.setAttribute('aria-expanded', 'false');
      detailTrigger.setAttribute('aria-haspopup', 'dialog');
      const gearTrigger = feature('Trang bị', 'equipment', () => reveal('equipment', null, gearTrigger));
      const starTrigger = feature('Thăng sao', 'star', () => reveal('attributes', upgrades, starTrigger));
      gearTrigger.setAttribute('aria-haspopup', 'dialog'); starTrigger.setAttribute('aria-haspopup', 'dialog');
      features.append(gearTrigger, starTrigger, detailTrigger);
      workspace.id = 'vc-detail-content';
      workspace.hidden = false;
      // Do not clone or replace .upgrades: listeners, ids, costs and guards survive.
      const advanced = document.createElement('section');
      advanced.className = 'vc-advanced-actions';
      const advancedTitle = document.createElement('h3');
      advancedTitle.textContent = '';
      advancedTitle.hidden = true;
      const starPreview = document.createElement('div'); starPreview.className = 'vc-star-preview';
      const starTrack = document.createElement('div'); starTrack.className = 'vc-star-track';
      const countStars = Math.max(0, heroStars(id));
      const starCommand = upgrades.querySelector('#stBtn');
      starTrack.textContent = '★'.repeat(countStars) + (countStars >= 6 ? ' · Tối đa' : ' → ' + '★'.repeat(countStars + 1));
      const shardCopy = document.createElement('p'); shardCopy.className = 'vc-shard-copy';
      const haveShards = Number(P.shards?.[id] || 0);
      const needShards = typeof starCost === 'function' ? starCost(id) :
        Number((starCommand?.textContent || '').match(/(\d+)\s*mảnh/)?.[1]) || 20 * countStars;
      if (starCommand) {
        starCommand.disabled = starCommand.disabled || countStars >= 6 || haveShards < needShards;
        starCommand.title = countStars >= 6 ? 'Đã đạt 6 sao' : 'Cần ' + needShards + ' mảnh hồn';
        starCommand.textContent = countStars >= 6 ? 'Đã tối đa' : haveShards < needShards ? 'Chưa đủ mảnh' : 'Thăng sao';
      }
      shardCopy.textContent = 'Mảnh ' + String(hero.name || '').split(' — ')[0] + ': ' + haveShards.toLocaleString('vi-VN') +
        (needShards == null ? '' : ' / ' + Number(needShards).toLocaleString('vi-VN'));
      const starHelp = document.createElement('p'); starHelp.className = 'vc-screen-note';
      starHelp.textContent = '';
      starHelp.hidden = true;
      const fragment = vcNode('div', 'vc-fragment-card');
      const fragmentArt = vcNode('img', '');
      if (typeof portraitSrc === 'function') fragmentArt.src = portraitSrc(id, 'card') || '';
      fragmentArt.alt = '';
      const fragmentInfo = vcNode('div', '');
      const progress = vcNode('progress', '');
      progress.max = needShards || 1; progress.value = Math.min(haveShards, needShards);
      progress.setAttribute('aria-label', 'Mảnh thăng sao');
      fragmentInfo.append(shardCopy, progress);
      fragment.append(fragmentArt, fragmentInfo);
      advanced.append(advancedTitle, starPreview, starTrack);
      if (typeof heroStats === 'function') {
        const stats = heroStats(id), next = vcNextStarStats(id);
        advanced.append(vcStatTable(stats, next || stats));
      }
      advanced.append(fragment);
      // Keep the original guarded command and its listener, isolate it from level/reset actions.
      if (starCommand) advanced.append(starCommand);
      else advanced.append(document.createTextNode('Chưa thể thăng sao.'));
      const sources = vcNode('button', 'btn vc-shard-source', 'Nguồn mảnh'); sources.type = 'button';
      const sourceList = vcNode('div', 'vc-shard-sources'); sourceList.hidden = true;
      sourceList.append(vcNode('p', '', 'Nhận mảnh hồn qua Chiêu mộ và phần thưởng Chinh chiến.'));
      for (const [route, text] of [['summon','Chiêu mộ'],['campaign','Chinh chiến']]) {
        const go = vcNode('button', 'btn', text); go.type = 'button';
        go.addEventListener('click', () => { sheet.close(); navTo(route); }); sourceList.append(go);
      }
      sources.addEventListener('click', () => {
        sourceList.hidden = !sourceList.hidden;
        sources.setAttribute('aria-expanded', String(!sourceList.hidden));
      });
      sources.setAttribute('aria-expanded', 'false');
      advanced.append(sources, sourceList);
      upgrades.classList.add('vc-secondary-progression');
      panels.get('mastery').append(upgrades);
      workspace.append(advanced);
      const profileCopy = document.createElement('section'); profileCopy.className = 'section';
      profileCopy.classList.add('vc-profile-summary');
      const profileArt = vcNode('img', 'vc-profile-portrait');
      if (typeof portraitSrc === 'function') profileArt.src = portraitSrc(id, 'card') || '';
      profileArt.alt = '';
      const profileText = vcNode('div', 'vc-profile-text');
      profileText.append(vcNode('h3', '', String(hero.name || '').split(' — ')[0]),
        vcNode('p', '', (vcProfile(id).job || hero.role || '') + ' · ' + (element?.textContent || '')),
        vcNode('p', 'vc-profile-stars', '★'.repeat(countStars)));
      profileCopy.append(profileArt, profileText);
      const quote = stage.querySelector('.hsepi');
      if (quote) profileText.append(quote);
      const affinityCopy = document.createElement('p'); affinityCopy.textContent = element?.title || element?.textContent || '';
      profileText.append(affinityCopy);
      if (typeof heroStats === 'function') {
        for (const node of panels.get('attributes').children) {
          if (!node.querySelector('button,input,select')) node.classList.add('vc-legacy-info');
        }
        panels.get('attributes').prepend(vcStatTable(heroStats(id)));
      }
      workspace.insertBefore(profileCopy, strip);
      sheet.append(brandBar, sheetHeader, skillChoices, workspace, understood);
      body.replaceChildren(stage, medals, overview, features, sheet);
    } else body.replaceChildren(stage, dock, workspace);

    function activate(key, focus = false) {
      if (!panels.has(key)) return;
      selected = key;
      for (const [name, button] of buttons) {
        const active = name === key;
        button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1;
        button.classList.toggle('gold', active); button.classList.toggle('ghost', !active);
        panels.get(name).hidden = !active;
      }
      if (focus) buttons.get(key).focus({ preventScroll: true });
    }
    strip.addEventListener('click', event => {
      const button = event.target.closest('[data-detail-tab]');
      if (button) activate(button.dataset.detailTab);
    });
    strip.addEventListener('keydown', event => {
      const button = event.target.closest('[data-detail-tab]');
      if (!button || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const visibleTabs = tabs.filter(([key]) => !buttons.get(key).hidden);
      const index = visibleTabs.findIndex(([key]) => key === button.dataset.detailTab);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? visibleTabs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : -1) + visibleTabs.length) % visibleTabs.length;
      activate(visibleTabs[next][0], true);
    });
    activate(selected);
  }

  const baseDetail = renderHeroDetail;
  renderHeroDetail = function renderTabbedHeroDetail(id) {
    if (isRetiredHero(id)) { navTo('heroes'); return; }
    baseDetail(id);
    mount(id);
  };
  if (ST.screen === 'heroDetail' && ST._heroDetailId) mount(ST._heroDetailId);
})();




