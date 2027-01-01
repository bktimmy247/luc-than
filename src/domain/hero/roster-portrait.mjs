// Source-normalized eye centre and cheek width, reviewed on the actual artwork.
// These are landmarks, not independent per-hero display sizes.
export const ROSTER_PORTRAIT_STANDARD = Object.freeze({eyeX:50, eyeY:34, faceWidth:38});
export const ROSTER_PORTRAIT_LANDMARKS = Object.freeze({
  'assets/characters/bach-dien/card.webp':[55,17,13], // Authored mask; do not paint eyes onto it.
  'assets/characters/dinh-loi/owner-portrait.webp':[60,23,17], // Live roster source; measured 2026-12-13 against Tiểu Linh.
  'assets/characters/thay-mo/master-reference-v1.png':[48,37,20], // Live roster source; measured 2026-12-13 against Tiểu Linh.
  'assets/characters/bach-dien/portrait-*.webp':[54,28,13], // Live roster source (HV idle portrait); authored mask, do not paint eyes. Measured 2026-12-13.
  'assets/characters/linh-dong/card.webp':[60,29,22],
  'assets/characters/luc-anh/card.webp':[69,31,17],
  'assets/characters/ong-pho/card.png':[71,35,23],
  'assets/characters/ky-van/avatar.webp':[73,25,31],
  'assets/characters/tieu-phong/avatar.webp':[71,26,29],
  'assets/characters/hong-thuong/avatar.webp':[50,41,23],
  'assets/characters/be-an/avatar.webp':[54,45,10], // Re-measured 2026-10-24 on the current 1056x672 avatar with a 1% grid: eye centre (54,45), cheek-to-cheek ~9%. The previous 23 made the card show her whole body tiny (owner: "từ bé An trở đi ảnh đại diện không đúng khuôn khổ"). 2026-12-13: 10 matches Tiểu Linh's face size.
  'assets/characters/khaos/avatar.webp':[71,58,17], // Measured 2026-10-19 on 512px avatar: blindfold centre (364,298), cheek width ~86px. Authored blindfold; do not paint eyes.
  'assets/characters/co-nuong/avatar.webp':[58,33,17],
  'assets/characters/tich-dao/roster-open-eyes-*.webp':[62,34,16], // Re-measured 2026-11-28 on the Hồ Nương full-body idle (480x440 cell, figure spans 3-100% height): image top on the card top keeps the head and the whole upper body in frame. 2026-12-13: re-framed to Tiểu Linh's face size and eye line.
  'assets/heroes-concept/crops/duelist-00.png':[71,21,13],
  'assets/heroes-concept/crops/guardian-00.png':[58,23,13],
  'assets/heroes-concept/crops/healer-00.png':[59,19,12],
  'assets/heroes-concept/crops/mystic-00.png':[59,22,11],
  'assets/heroes-concept/crops/ranger-00.png':[60,24,12],
  'assets/heroes-concept/crops/striker-00.png':[62,22,14],
  // Pipeline portraits (idle frame 0, full body) measured 2026-10-24 on a 1% grid of the actual file. The hash in the
  // file name changes on every re-pack while the frame geometry does not, so they are keyed by portrait-*.webp.
  // Before re-using a value after a re-pack, check the silhouette bbox is unchanged (scripts/hero/portrait-grid.mjs).
  // 2026-12-13: every portrait-*.webp value below was re-measured after the 569x446 re-frame, as the face size and eye
  // position relative to Tiểu Linh (the owner's reference card), then checked visually card by card.
  'assets/characters/nyx/portrait-*.webp':[58,26,12], // Authored blindfold: centre of the band; do not paint eyes.
  'assets/characters/bach-y-van-phong/portrait-*.webp':[50,23,11], // Authored blindfold: centre of the band; do not paint eyes.
  'assets/characters/khaos/portrait-*.webp':[64,41,11], // Authored blindfold (same as avatar.webp rule).
  'assets/characters/nguyet-diep/portrait-*.webp':[59,24,10],
  'assets/characters/khiet-dan/portrait-*.webp':[52,38,11], // Face centre under the horned fur hat (measured on the packed portrait).
  'assets/characters/kinh-ho-yeu/portrait-*.webp':[52,25,11],
  'assets/characters/da-diep/portrait-*.webp':[54,26,9], // Measured 2026-12-02 on 1% grid: eyes centre, face ~9% wide.
  'assets/characters/bach-nhan-dong-nhan/portrait-*.webp':[50,19,12], // Authored gold face shield; centre of the shield.
  'assets/characters/dang-phat-yeu-co/portrait-*.webp':[50,33,14], // Eye centre of the vine-haired demon girl (profile, one eye visible).
  'assets/characters/nam-doc-tieu-vu/portrait-*.webp':[50,36,12], // Eye centre of the mushroom-hat witch girl.
  'assets/characters/ngu-cot-kiem-co/portrait-*.webp':[64,32,10], // Eye centre of the sword-maiden inside the water bubble.
  'assets/characters/trung-co-dong-tu/portrait-*.webp':[62,33,13], // Eye centre of the horned boy with the drum.
  'assets/characters/hoa-nghiet-nu/portrait-*.webp':[52,35,8], // Eye centre of the girl under the flower-mouth parasol.
  'assets/characters/thiet-hac-dao-nhan/portrait-*.webp':[52,42,7], // Eye centre of the small old daoist between the crane wings (crane head is the prop).
  'assets/characters/kim-o-chien-than/portrait-*.webp':[53,35,11], // Eye centre of the gold-armoured sun warrior (Opencv res10 face box x47.7-59.4 / y30.2-40.9).
  'assets/characters/thiet-thi-ma-quan/portrait-*.webp':[66,27,9], // Authored iron helmet: centre of the glowing red visor eye; do not paint a face.
  'assets/characters/thanh-de-xuan-than/portrait-*.webp':[56,25,8], // Eye centre of the spring goddess under the peach-blossom crown (OpenCV res10 face box x55-65 / y20-30, conf 1.00).
  'assets/characters/hau-tho-dia-mau/portrait-*.webp':[51,26,9], // Eye centre on 3/4-right face, 5% grid; exclude crown.
  'assets/characters/bach-ho-sat-than/portrait-*.webp':[58,22,8], // Eye centre from portrait grid (3/4 profile facing right; tiger-head helm above, ignore its eyes).
  'assets/characters/nghiep-hoa-tu-la/portrait-*.webp':[54,32,9], // Eye centre of the front (middle) face of the three-faced asura (OpenCV res10 face box x51-60 / y29-37, conf 0.99).
  'assets/characters/chu-tuoc-hoa-than/portrait-*.webp':[52,30,10], // Eye centre from portrait grid.
  'assets/characters/kho-lau-cham-nu/portrait-*.webp':[30,37,11], // Closed-eye line from portrait grid.
  'assets/characters/dinh-ba-hai-tac-cam/portrait-*.webp':[46,38,16], // Eye centre above the stitched mouth cloth.
  'assets/characters/dao-ngau-tuong-quan/portrait-*.webp':[56,31,10], // Eye centre from portrait grid.
  'assets/characters/chi-dien-hon-su/portrait-*.webp':[49,28,10], // Eye holes of the paper mask from portrait grid.
  'assets/characters/hai-nhan-dong-tu/portrait-*.webp':[50,30,14], // Centre of the whirlpool face; no eyes painted.
  'assets/characters/dang-lung-ngu-nu/portrait-*.webp':[54,31,14], // Eye centre from portrait grid.
  'assets/characters/thach-dien-phat-tu/portrait-*.webp':[51,32,17], // Closed-eye line of the stone Buddha face from portrait grid.
  'assets/characters/chuc-long-hoa-dong/portrait-*.webp':[58,26,13], // Eye centre (one eye winking) from portrait grid.
  'assets/characters/huong-hoa-vo-dau-tang/portrait-*.webp':[51,14,17], // Headless monk: centre of the smoke mask eye band above the censer.
  'assets/characters/sa-lau-lao-quy/portrait-*.webp':[60,22,12], // Eye centre of the old man (hourglass below is the prop).
  'assets/characters/truc-nhan-vo-cot/portrait-*.webp':[53,25,15], // Eye centre on the bamboo head.
  'assets/characters/ho-lo-thon-thien-dong/portrait-*.webp':[37,36,13], // Eye centre of the child beside the gourd (gourd is the prop, not the face).
  'assets/characters/xich-nhat-dao-dong/portrait-*.webp':[52,34,11], // Eye centre below the sun mark.
  'assets/characters/van-tuong-son-nhan/portrait-*.webp':[50,46,10], // Visible eye line from portrait grid.
  'assets/characters/trieu-cot-ba-bong/portrait-*.webp':[52,20,9], // Eye centre from portrait grid.
  'assets/characters/toan-ban-thuong-nhan/portrait-*.webp':[61,25,11], // Centre of authored smiling mask/eyes band.
  'assets/characters/tu-diep-tien/portrait-*.webp':[65,33,11], // Eye centre from the 5% portrait grid 2026-12-22; the wings are not the face.
  'assets/characters/mi-ma/portrait-*.webp':[53,35,11], // Eye centre from the portrait 2026-12-25; horns and wings are not the face.
  'assets/characters/ky-nuong/portrait-*.webp':[55,27,9], // Eye centre from the 5% portrait grid 2026-12-26; the dragon on her seat is not the face.
  'assets/characters/ne-phao/portrait-*.webp':[67,34,9], // Eye centre from the 5% portrait grid 2026-12-27; the cannon is not the face.
  'assets/characters/song-dong/portrait-*.webp':[54.5,29.5,11], // Eye centre from the 5% portrait grid 2026-12-27; the lanterns are not the face.
  'assets/characters/hong-tuyen/portrait-*.webp':[54,31,9], // Eye centre from the 5% portrait grid 2026-12-27; the needle is not the face.
  'assets/characters/anh-dang/portrait-*.webp':[56,30,9], // Eye centre from the 5% portrait grid 2027-01-01.
  'assets/characters/bach-tu/portrait-*.webp':[56,34,9], // Eye centre from the 5% portrait grid 2027-01-01.
  'assets/characters/dong-co/portrait-*.webp':[65,43,9], // Eye centre from the 5% portrait grid 2027-01-01.
  'assets/characters/xuyen-son/portrait-*.webp':[64,28,9], // Eye centre from the 5% portrait grid 2027-01-01.
  'assets/characters/luu-ly/portrait-*.webp':[51.7,24.5,8.5], // Eye centre from the 5% portrait grid 2026-12-30.
  'assets/characters/lim-nuong/portrait-*.webp':[57,23,8.5], // Eye centre from the 5% portrait grid 2026-12-30.
  'assets/characters/vong-trieu/portrait-*.webp':[40,29.5,9], // Eye centre from the 5% portrait grid 2026-12-30.
  'assets/characters/kim-tien/portrait-*.webp':[54,26,9], // Eye centre from the 5% portrait grid 2026-12-28; the scissors are not the face.
  'assets/characters/phu-dong/portrait-*.webp':[46.7,34.5,10], // Eye centre from the 5% portrait grid 2026-12-30.
  'assets/characters/tao-quan/portrait-*.webp':[49.4,35,10], // Eye centre from the 5% portrait grid 2026-12-30.
  'assets/characters/lao-cu/portrait-*.webp':[44.8,32,10], // Eye centre from the 5% portrait grid 2026-12-30.
  'assets/characters/quy-giap/portrait-*.webp':[50.1,34.7,10], // Eye centre from the 5% portrait grid 2026-12-30.
  'assets/characters/diem-nuong/portrait-*.webp':[70.3,28.3,10], // Eye centre from the 5% portrait grid 2026-12-31.
  'assets/characters/bu-nhin/portrait-*.webp':[52.7,39.9,10], // Eye centre from the 5% portrait grid 2026-12-31.
  'assets/characters/ong-dia/portrait-*.webp':[68.2,31.4,10], // Eye centre from the 5% portrait grid 2026-12-31.
  'assets/characters/lan-vu/portrait-*.webp':[52,30,9], // Eye centre from the 5% portrait grid 2026-12-28; the lion head is not the face.
  'assets/characters/phu-tram/portrait-*.webp':[55,41,9], // Eye centre from the 5% portrait grid 2026-12-28; the torch is not the face.
  'assets/characters/phong-dien/portrait-*.webp':[56,36,9], // Eye centre from the 5% portrait grid 2026-12-27; the kite is not the face.
  'assets/characters/thuy-luan/portrait-*.webp':[51,38,10], // Eye centre from the 5% portrait grid 2026-12-27; the water wheel is not the face.
  'assets/characters/lang-thach/portrait-*.webp':[62,33,9], // Eye centre from the 5% portrait grid 2026-12-27; the stone disc is not the face.
  'assets/characters/tan-nguyet/portrait-*.webp':[61,41,10], // Eye centre from the 5% portrait grid 2026-12-26; the moon blade is not the face.
  'assets/characters/bien-sac/portrait-*.webp':[64,42.5,11], // Eye centre from the 5% portrait grid 2026-12-27; his right eye is behind the hair.
  'assets/characters/hoi-khac/portrait-*.webp':[63.5,33.5,10], // Eye centre from the 5% portrait grid 2026-12-27; the clock on the winding key is not the face.
  'assets/characters/de-vuong/portrait-*.webp':[60,38,11], // Eye centre from the 5% portrait grid 2026-12-27; the claws reach far past the face.
  'assets/characters/bach-tuc/portrait-*.webp':[51,39,10], // Eye centre from the 5% portrait grid 2026-12-27; the centipede head is not the face.
  'assets/characters/cu-luc/portrait-*.webp':[57,34,10], // Eye centre from the 5% portrait grid 2026-12-26; the tiger gauntlets are not the face.
  'assets/characters/thanh-nguu/portrait-*.webp':[51,20,8], // Eye centre from the 5% portrait grid 2026-12-26; the boy, not the buffalo.
  'assets/characters/tuyet-vo-ngan/portrait-*.webp':[58,26,10], // Eye centre from the 5% portrait grid 2026-12-26.
  'assets/characters/huyen-cam/portrait-*.webp':[57,27,11], // Eye centre from the 5% portrait grid 2026-12-26 (his eyes are closed).
  'assets/characters/toa-lien-tu-nu/portrait-*.webp':[33,39,13], // Eye centre from portrait grid.
  'assets/characters/thiet-phien-ke-nu/portrait-*.webp':[66,41,15], // Eye centre from portrait grid.
  'assets/characters/thach-thai-mau/portrait-*.webp':[60,40,11], // Eye centre from portrait grid.
  'assets/characters/tam-ti-lao-mau/portrait-*.webp':[52,24,11], // Eye centre from portrait grid.
  'assets/characters/tam-lo-hong-nu/portrait-*.webp':[55,24,10], // Eye centre from portrait grid.
  'assets/characters/qua-nhan-khong-mat/portrait-*.webp':[49,27,17], // Centre of featureless face-mask band; no eyes painted.
  'assets/characters/mong-diep-lang/portrait-*.webp':[58,32,15], // Eye centre from portrait grid.
  'assets/characters/mo-bia-kiem-khach/portrait-*.webp':[44,40,9], // Visible eye centre from portrait grid.
  'assets/characters/khac-an-lao-tuong/portrait-*.webp':[39,43,16], // Eye centre/closed-eye line from portrait grid.
  'assets/characters/cot-luan-thiet-nu/portrait-*.webp':[46,30,13], // Eye centre from portrait grid.
  'assets/characters/bich-diep-thuyen-phu/portrait-*.webp':[56,30,9], // Eye centre from portrait grid.
  'assets/characters/can-hon-phan-quan/portrait-*.webp':[48,36,15], // Eye centre from portrait grid.
  'assets/characters/bich-diep-thuyen-phu/portrait-*.webp':[56,30,9], // Eye centre from authored portrait grid.
  'assets/characters/tinh-mac/portrait-*.webp':[58,31,11], // Authored blindfold, 3/4 profile.
  'assets/characters/lang-van/portrait-*.webp':[58,28,11],
  'assets/characters/lang-tieu/portrait-*.webp':[59,30,12],
  'assets/characters/lang-nguyet/portrait-*.webp':[58,31,13],
  'assets/characters/tieu-linh/portrait-*.webp':[60,31,10],
  'assets/characters/lang-chan/portrait-*.webp':[66,31,12],
  'assets/characters/hoa-co/portrait-*.webp':[48,31,11], // Mắt sau vành mũ giáp, đo trên ảnh 25/12/2026.
  'assets/characters/hoa-tinh-lan/portrait-*.webp':[50,28,15], // Eye centre from portrait grid.
  'assets/characters/tho-a/portrait-*.webp':[60,33,11], // Eye centre from YuNet on the 1% portrait grid (lang-chan-calibrated).
  'assets/characters/huyet-anh/portrait-*.webp':[55,23,9], // Eye centre above the mask, from the 1% portrait grid 2026-12-22.
  'assets/characters/long-ky-lenh-chu/portrait-*.webp':[54,31,10] // Eye centre from the 1% portrait grid 2026-12-21 (Long Kỳ Lệnh Chủ).
});

// Sharp close-up for the card in the hero list: the same artwork and pose as the picture on the left, redrawn at the size
// a 3x phone shows it (scripts/hero/roster-avatar.py). Keyed by the picture it was made from, so a hero whose portrait
// is re-packed falls back to the new portrait until the script runs again, never to an outdated look.
export const ROSTER_AVATARS = Object.freeze({
  'assets/characters/anh-dang/portrait-ba006497.webp':'assets/characters/anh-dang/roster-avatar-c90c7770.webp',
  'assets/characters/bach-dien/portrait-564c49f1.webp':'assets/characters/bach-dien/roster-avatar-c67d98d2.webp',
  'assets/characters/bach-ho-sat-than/portrait-249e4786.webp':'assets/characters/bach-ho-sat-than/roster-avatar-02ca047e.webp',
  'assets/characters/bach-nhan-dong-nhan/portrait-4433178c.webp':'assets/characters/bach-nhan-dong-nhan/roster-avatar-ae010f21.webp',
  'assets/characters/bach-tu/portrait-5aa8c95e.webp':'assets/characters/bach-tu/roster-avatar-c553dd7d.webp',
  'assets/characters/bach-tuc/portrait-f868492f.webp':'assets/characters/bach-tuc/roster-avatar-aa06e020.webp',
  'assets/characters/bach-y-van-phong/portrait-52481e5e.webp':'assets/characters/bach-y-van-phong/roster-avatar-fd127825.webp',
  'assets/characters/be-an/avatar.webp':'assets/characters/be-an/roster-avatar-ba07cb9e.webp',
  'assets/characters/bich-diep-thuyen-phu/portrait-a2853cdf.webp':'assets/characters/bich-diep-thuyen-phu/roster-avatar-8a27ac3f.webp',
  'assets/characters/bien-sac/portrait-d59f8af8.webp':'assets/characters/bien-sac/roster-avatar-2d900803.webp',
  'assets/characters/bu-nhin/portrait-8155d184.webp':'assets/characters/bu-nhin/roster-avatar-85e7db7e.webp',
  'assets/characters/can-hon-phan-quan/portrait-36c64fdf.webp':'assets/characters/can-hon-phan-quan/roster-avatar-460f6b22.webp',
  'assets/characters/chi-dien-hon-su/portrait-f60ea187.webp':'assets/characters/chi-dien-hon-su/roster-avatar-9a94ee31.webp',
  'assets/characters/chu-tuoc-hoa-than/portrait-ce3db1b9.webp':'assets/characters/chu-tuoc-hoa-than/roster-avatar-c1bdf772.webp',
  'assets/characters/chuc-long-hoa-dong/portrait-6d4de95b.webp':'assets/characters/chuc-long-hoa-dong/roster-avatar-c0c062d6.webp',
  'assets/characters/co-nuong/avatar.webp':'assets/characters/co-nuong/roster-avatar-530d2908.webp',
  'assets/characters/cot-luan-thiet-nu/portrait-bc2445b2.webp':'assets/characters/cot-luan-thiet-nu/roster-avatar-b2c0faf9.webp',
  'assets/characters/cu-luc/portrait-dc8c4517.webp':'assets/characters/cu-luc/roster-avatar-0ae7136a.webp',
  'assets/characters/da-diep/portrait-f7726a7c.webp':'assets/characters/da-diep/roster-avatar-75098851.webp',
  'assets/characters/dang-lung-ngu-nu/portrait-efb6f1c6.webp':'assets/characters/dang-lung-ngu-nu/roster-avatar-aed48972.webp',
  'assets/characters/dang-phat-yeu-co/portrait-fc82817c.webp':'assets/characters/dang-phat-yeu-co/roster-avatar-b74cfd33.webp',
  'assets/characters/dao-ngau-tuong-quan/portrait-722177b7.webp':'assets/characters/dao-ngau-tuong-quan/roster-avatar-b7c741f5.webp',
  'assets/characters/de-vuong/portrait-e436e0c1.webp':'assets/characters/de-vuong/roster-avatar-ef58ec8a.webp',
  'assets/characters/diem-nuong/portrait-c0bbea75.webp':'assets/characters/diem-nuong/roster-avatar-f5a6116c.webp',
  'assets/characters/dinh-ba-hai-tac-cam/portrait-122c7931.webp':'assets/characters/dinh-ba-hai-tac-cam/roster-avatar-f2611faa.webp',
  'assets/characters/dinh-loi/owner-portrait.webp':'assets/characters/dinh-loi/roster-avatar-b94b7cbc.webp',
  'assets/characters/dong-co/portrait-a76adcc9.webp':'assets/characters/dong-co/roster-avatar-cb84384d.webp',
  'assets/characters/hai-nhan-dong-tu/portrait-87a63879.webp':'assets/characters/hai-nhan-dong-tu/roster-avatar-833c04f6.webp',
  'assets/characters/hau-tho-dia-mau/portrait-993bec3c.webp':'assets/characters/hau-tho-dia-mau/roster-avatar-95d94bc7.webp',
  'assets/characters/ho-lo-thon-thien-dong/portrait-f2fe12f0.webp':'assets/characters/ho-lo-thon-thien-dong/roster-avatar-a7bc1828.webp',
  'assets/characters/hoa-co/portrait-672096c4.webp':'assets/characters/hoa-co/roster-avatar-804d4834.webp',
  'assets/characters/hoa-nghiet-nu/portrait-83fcb0a2.webp':'assets/characters/hoa-nghiet-nu/roster-avatar-c7177177.webp',
  'assets/characters/hoa-tinh-lan/portrait-ffe2a10c.webp':'assets/characters/hoa-tinh-lan/roster-avatar-0a7b1d53.webp',
  'assets/characters/hoi-khac/portrait-4ba9fbf2.webp':'assets/characters/hoi-khac/roster-avatar-c299d217.webp',
  'assets/characters/hong-thuong/avatar.webp':'assets/characters/hong-thuong/roster-avatar-65f294a2.webp',
  'assets/characters/hong-tuyen/portrait-0fd16587.webp':'assets/characters/hong-tuyen/roster-avatar-c3082e10.webp',
  'assets/characters/huong-hoa-vo-dau-tang/portrait-89af16f6.webp':'assets/characters/huong-hoa-vo-dau-tang/roster-avatar-9da2e1e0.webp',
  'assets/characters/huyen-cam/portrait-5815367d.webp':'assets/characters/huyen-cam/roster-avatar-43f56867.webp',
  'assets/characters/huyet-anh/portrait-74aaf951.webp':'assets/characters/huyet-anh/roster-avatar-c9cfdcf1.webp',
  'assets/characters/khac-an-lao-tuong/portrait-35e193be.webp':'assets/characters/khac-an-lao-tuong/roster-avatar-412b48ad.webp',
  'assets/characters/khaos/portrait-100bf64d.webp':'assets/characters/khaos/roster-avatar-f50e791c.webp',
  'assets/characters/khiet-dan/portrait-1bb83387.webp':'assets/characters/khiet-dan/roster-avatar-7f5edbb7.webp',
  'assets/characters/kho-lau-cham-nu/portrait-0f9cbf32.webp':'assets/characters/kho-lau-cham-nu/roster-avatar-251a3ffc.webp',
  'assets/characters/kim-o-chien-than/portrait-a37b0bb9.webp':'assets/characters/kim-o-chien-than/roster-avatar-af1201e1.webp',
  'assets/characters/kim-tien/portrait-8a95139b.webp':'assets/characters/kim-tien/roster-avatar-41328230.webp',
  'assets/characters/kinh-ho-yeu/portrait-418b4d48.webp':'assets/characters/kinh-ho-yeu/roster-avatar-7c276a71.webp',
  'assets/characters/ky-nuong/portrait-9e9e975d.webp':'assets/characters/ky-nuong/roster-avatar-52e598ad.webp',
  'assets/characters/ky-van/avatar.webp':'assets/characters/ky-van/roster-avatar-1adad54e.webp',
  'assets/characters/lan-vu/portrait-96259cb2.webp':'assets/characters/lan-vu/roster-avatar-e0f973a7.webp',
  'assets/characters/lang-chan/portrait-60469c2f.webp':'assets/characters/lang-chan/roster-avatar-fa503318.webp',
  'assets/characters/lang-nguyet/portrait-b6f1bae4.webp':'assets/characters/lang-nguyet/roster-avatar-692ea0a9.webp',
  'assets/characters/lang-thach/portrait-4aa3f3a0.webp':'assets/characters/lang-thach/roster-avatar-cade48e6.webp',
  'assets/characters/lang-tieu/portrait-80990ac3.webp':'assets/characters/lang-tieu/roster-avatar-df929bd6.webp',
  'assets/characters/lang-van/portrait-55c7e56f.webp':'assets/characters/lang-van/roster-avatar-cfdefbf5.webp',
  'assets/characters/lao-cu/portrait-86335aa2.webp':'assets/characters/lao-cu/roster-avatar-c45210e8.webp',
  'assets/characters/lim-nuong/portrait-12ed788c.webp':'assets/characters/lim-nuong/roster-avatar-b36b5dee.webp',
  'assets/characters/linh-dong/card.webp':'assets/characters/linh-dong/roster-avatar-7d0b48c9.webp',
  'assets/characters/long-ky-lenh-chu/portrait-a7507c40.webp':'assets/characters/long-ky-lenh-chu/roster-avatar-2b151fc4.webp',
  'assets/characters/luc-anh/card.webp':'assets/characters/luc-anh/roster-avatar-6d48efb7.webp',
  'assets/characters/luu-ly/portrait-5d6047cc.webp':'assets/characters/luu-ly/roster-avatar-b9c07456.webp',
  'assets/characters/mi-ma/portrait-4ea94adc.webp':'assets/characters/mi-ma/roster-avatar-828f3499.webp',
  'assets/characters/mo-bia-kiem-khach/portrait-5ec3eed8.webp':'assets/characters/mo-bia-kiem-khach/roster-avatar-dc76b150.webp',
  'assets/characters/mong-diep-lang/portrait-94476228.webp':'assets/characters/mong-diep-lang/roster-avatar-03162f98.webp',
  'assets/characters/nam-doc-tieu-vu/portrait-a5833005.webp':'assets/characters/nam-doc-tieu-vu/roster-avatar-bc499ddb.webp',
  'assets/characters/ne-phao/portrait-3e62f1f2.webp':'assets/characters/ne-phao/roster-avatar-5ec9997c.webp',
  'assets/characters/nghiep-hoa-tu-la/portrait-c04d9833.webp':'assets/characters/nghiep-hoa-tu-la/roster-avatar-834fe3db.webp',
  'assets/characters/ngu-cot-kiem-co/portrait-d6115dee.webp':'assets/characters/ngu-cot-kiem-co/roster-avatar-407795ce.webp',
  'assets/characters/nguyet-diep/portrait-7173ac8b.webp':'assets/characters/nguyet-diep/roster-avatar-50feecb1.webp',
  'assets/characters/nyx/portrait-ff255a87.webp':'assets/characters/nyx/roster-avatar-beedfb4b.webp',
  'assets/characters/ong-dia/portrait-20528f0f.webp':'assets/characters/ong-dia/roster-avatar-57f0d3c6.webp',
  'assets/characters/ong-pho/card.png':'assets/characters/ong-pho/roster-avatar-23939159.webp',
  'assets/characters/phong-dien/portrait-1ccceda6.webp':'assets/characters/phong-dien/roster-avatar-64b81459.webp',
  'assets/characters/phu-dong/portrait-26459422.webp':'assets/characters/phu-dong/roster-avatar-63212fb8.webp',
  'assets/characters/phu-tram/portrait-7c478e61.webp':'assets/characters/phu-tram/roster-avatar-6b3a3894.webp',
  'assets/characters/qua-nhan-khong-mat/portrait-de819c0e.webp':'assets/characters/qua-nhan-khong-mat/roster-avatar-b4294932.webp',
  'assets/characters/quy-giap/portrait-19555474.webp':'assets/characters/quy-giap/roster-avatar-9317d879.webp',
  'assets/characters/sa-lau-lao-quy/portrait-72fb8a37.webp':'assets/characters/sa-lau-lao-quy/roster-avatar-44ec2b85.webp',
  'assets/characters/song-dong/portrait-7ea15d73.webp':'assets/characters/song-dong/roster-avatar-cc5a51e0.webp',
  'assets/characters/tam-lo-hong-nu/portrait-6f6c7fa6.webp':'assets/characters/tam-lo-hong-nu/roster-avatar-64b14f10.webp',
  'assets/characters/tam-ti-lao-mau/portrait-a3f68768.webp':'assets/characters/tam-ti-lao-mau/roster-avatar-8b67a2ea.webp',
  'assets/characters/tan-nguyet/portrait-453c4f74.webp':'assets/characters/tan-nguyet/roster-avatar-b0cc6085.webp',
  'assets/characters/tao-quan/portrait-7086aadb.webp':'assets/characters/tao-quan/roster-avatar-774c4f0a.webp',
  'assets/characters/thach-dien-phat-tu/portrait-a47db803.webp':'assets/characters/thach-dien-phat-tu/roster-avatar-31107c2e.webp',
  'assets/characters/thach-thai-mau/portrait-4bd8f3ac.webp':'assets/characters/thach-thai-mau/roster-avatar-3a6466bd.webp',
  'assets/characters/thanh-de-xuan-than/portrait-b7592b7c.webp':'assets/characters/thanh-de-xuan-than/roster-avatar-6809b242.webp',
  'assets/characters/thanh-nguu/portrait-f19d4c29.webp':'assets/characters/thanh-nguu/roster-avatar-24524c2f.webp',
  'assets/characters/thay-mo/master-reference-v1.png':'assets/characters/thay-mo/roster-avatar-5166251c.webp',
  'assets/characters/thiet-hac-dao-nhan/portrait-799f61c0.webp':'assets/characters/thiet-hac-dao-nhan/roster-avatar-23d5135b.webp',
  'assets/characters/thiet-phien-ke-nu/portrait-2cb5d5f7.webp':'assets/characters/thiet-phien-ke-nu/roster-avatar-c8055115.webp',
  'assets/characters/thiet-thi-ma-quan/portrait-cf57069a.webp':'assets/characters/thiet-thi-ma-quan/roster-avatar-6cd839f0.webp',
  'assets/characters/tho-a/portrait-241c6872.webp':'assets/characters/tho-a/roster-avatar-aca1b8ee.webp',
  'assets/characters/thuy-luan/portrait-5bced4b5.webp':'assets/characters/thuy-luan/roster-avatar-721a6552.webp',
  'assets/characters/tich-dao/roster-open-eyes-a8bbd7d1.webp':'assets/characters/tich-dao/roster-avatar-9d1796e9.webp',
  'assets/characters/tieu-linh/portrait-5e51851b.webp':'assets/characters/tieu-linh/roster-avatar-22242026.webp',
  'assets/characters/tieu-phong/avatar.webp':'assets/characters/tieu-phong/roster-avatar-3168b572.webp',
  'assets/characters/tinh-mac/portrait-f9047ad8.webp':'assets/characters/tinh-mac/roster-avatar-06b7511e.webp',
  'assets/characters/toa-lien-tu-nu/portrait-55bcad72.webp':'assets/characters/toa-lien-tu-nu/roster-avatar-29b09f82.webp',
  'assets/characters/toan-ban-thuong-nhan/portrait-923456fd.webp':'assets/characters/toan-ban-thuong-nhan/roster-avatar-5d8a65b5.webp',
  'assets/characters/trieu-cot-ba-bong/portrait-ac7939da.webp':'assets/characters/trieu-cot-ba-bong/roster-avatar-d03cdcf6.webp',
  'assets/characters/truc-nhan-vo-cot/portrait-a25254d8.webp':'assets/characters/truc-nhan-vo-cot/roster-avatar-6367fce0.webp',
  'assets/characters/trung-co-dong-tu/portrait-ff2cd138.webp':'assets/characters/trung-co-dong-tu/roster-avatar-46472baf.webp',
  'assets/characters/tu-diep-tien/portrait-6c1a0a11.webp':'assets/characters/tu-diep-tien/roster-avatar-d21b695a.webp',
  'assets/characters/tuyet-vo-ngan/portrait-e9056f8c.webp':'assets/characters/tuyet-vo-ngan/roster-avatar-3a2cfb4e.webp',
  'assets/characters/van-tuong-son-nhan/portrait-012593fe.webp':'assets/characters/van-tuong-son-nhan/roster-avatar-c90a885a.webp',
  'assets/characters/vong-trieu/portrait-6f62f1dc.webp':'assets/characters/vong-trieu/roster-avatar-55c87a76.webp',
  'assets/characters/xich-nhat-dao-dong/portrait-fbc21872.webp':'assets/characters/xich-nhat-dao-dong/roster-avatar-42314fb6.webp',
  'assets/characters/xuyen-son/portrait-ed2e4124.webp':'assets/characters/xuyen-son/roster-avatar-14b010f0.webp'
});
// Every roster-avatar file has one geometry: 408x552, eyes at (204,192), face 145.92 px wide.
export const ROSTER_AVATAR_LANDMARK = Object.freeze([50, 100*192/552, 100*145.92/408]);

export function rosterAvatar(source) {
  return Object.hasOwn(ROSTER_AVATARS, source) ? ROSTER_AVATARS[source] : source;
}

// Exact path first, then the hash-agnostic portrait-*.webp key of the same hero folder.
export function rosterPortraitLandmark(source) {
  if (!source) return null;
  if (/\/roster-avatar-[0-9a-f]{8}\.webp$/.test(source)) return ROSTER_AVATAR_LANDMARK;
  return ROSTER_PORTRAIT_LANDMARKS[source] ||
    ROSTER_PORTRAIT_LANDMARKS[String(source).replace(/portrait-[0-9a-f]+\.webp$/, 'portrait-*.webp')] ||
    ROSTER_PORTRAIT_LANDMARKS[String(source).replace(/-[0-9a-f]{8}\.webp$/, '-*.webp')] || null;
}

export function rosterPortraitSource(id, source) {
  return id === 'tich_dao' ? '__TICH_DAO_ROSTER_PORTRAIT__' : source;
}

export function rosterPortraitStyle(source) {
  const point = rosterPortraitLandmark(source);
  // Keep unreviewed art visible without inventing a face position.
  if (!point) return '';
  const [x,y,width] = point;
  return `--portrait-width:${100*ROSTER_PORTRAIT_STANDARD.faceWidth/width}%;--portrait-x:${-x}%;--portrait-y:${-y}%;`;
}
