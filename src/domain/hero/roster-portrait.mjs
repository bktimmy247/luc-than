// Source-normalized eye centre and cheek width, reviewed on the actual artwork.
// These are landmarks, not independent per-hero display sizes.
export const ROSTER_PORTRAIT_STANDARD = Object.freeze({eyeX:50, eyeY:34, faceWidth:38});
export const ROSTER_PORTRAIT_LANDMARKS = Object.freeze({
  'assets/characters/bach-dien/card.webp':[55,17,13], // Authored mask; do not paint eyes onto it.
  'assets/characters/linh-dong/card.webp':[60,29,22],
  'assets/characters/luc-anh/card.webp':[69,31,17],
  'assets/characters/ong-pho/card.png':[71,35,23],
  'assets/characters/ky-van/avatar.webp':[73,25,31],
  'assets/characters/tieu-phong/avatar.webp':[71,26,29],
  'assets/characters/hong-thuong/avatar.webp':[50,41,23],
  'assets/characters/be-an/avatar.webp':[54,45,9], // Re-measured 2026-10-24 on the current 1056x672 avatar with a 1% grid: eye centre (54,45), cheek-to-cheek ~9%. The previous 23 made the card show her whole body tiny (owner: "từ bé An trở đi ảnh đại diện không đúng khuôn khổ").
  'assets/characters/khaos/avatar.webp':[71,58,17], // Measured 2026-10-19 on 512px avatar: blindfold centre (364,298), cheek width ~86px. Authored blindfold; do not paint eyes.
  'assets/characters/co-nuong/avatar.webp':[58,33,17],
  'assets/characters/tich-dao/roster-open-eyes-*.webp':[50,27,22], // Re-measured 2026-11-28 on the Hồ Nương full-body idle (480x440 cell, figure spans 3-100% height): image top on the card top keeps the head and the whole upper body in frame.
  'assets/heroes-concept/crops/duelist-00.png':[71,21,13],
  'assets/heroes-concept/crops/guardian-00.png':[58,23,13],
  'assets/heroes-concept/crops/healer-00.png':[59,19,12],
  'assets/heroes-concept/crops/mystic-00.png':[59,22,11],
  'assets/heroes-concept/crops/ranger-00.png':[60,24,12],
  'assets/heroes-concept/crops/striker-00.png':[62,22,14],
  // Pipeline portraits (idle frame 0, full body) measured 2026-10-24 on a 1% grid of the actual file. The hash in the
  // file name changes on every re-pack while the frame geometry does not, so they are keyed by portrait-*.webp.
  // Before re-using a value after a re-pack, check the silhouette bbox is unchanged (scripts/hero/portrait-grid.mjs).
  'assets/characters/nyx/portrait-*.webp':[64,27,16], // Authored blindfold: centre of the band; do not paint eyes.
  'assets/characters/bach-y-van-phong/portrait-*.webp':[50,22,9], // Authored blindfold: centre of the band; do not paint eyes.
  'assets/characters/khaos/portrait-*.webp':[62,41,11], // Authored blindfold (same as avatar.webp rule).
  'assets/characters/nguyet-diep/portrait-*.webp':[58,25,9],
  'assets/characters/khiet-dan/portrait-*.webp':[53,25,11], // Face centre under the horned fur hat (measured on the packed portrait).
  'assets/characters/kinh-ho-yeu/portrait-*.webp':[50,21,7],
  'assets/characters/da-diep/portrait-*.webp':[51,27,9], // Measured 2026-12-02 on 1% grid: eyes centre, face ~9% wide.
  'assets/characters/bach-nhan-dong-nhan/portrait-*.webp':[54,25,10], // Authored gold face shield; centre of the shield.
  'assets/characters/dang-phat-yeu-co/portrait-*.webp':[47,35,6], // Eye centre of the vine-haired demon girl (profile, one eye visible).
  'assets/characters/nam-doc-tieu-vu/portrait-*.webp':[46,33,8], // Eye centre of the mushroom-hat witch girl.
  'assets/characters/ngu-cot-kiem-co/portrait-*.webp':[60,27,11], // Eye centre of the sword-maiden inside the water bubble.
  'assets/characters/trung-co-dong-tu/portrait-*.webp':[49,30,12], // Eye centre of the horned boy with the drum.
  'assets/characters/hoa-nghiet-nu/portrait-*.webp':[48,32,9], // Eye centre of the girl under the flower-mouth parasol.
  'assets/characters/thiet-hac-dao-nhan/portrait-*.webp':[48,37,5], // Eye centre of the small old daoist between the crane wings (crane head is the prop).
  'assets/characters/kim-o-chien-than/portrait-*.webp':[53,36,8], // Eye centre of the gold-armoured sun warrior (Opencv res10 face box x47.7-59.4 / y30.2-40.9).
  'assets/characters/thiet-thi-ma-quan/portrait-*.webp':[66,27,9], // Authored iron helmet: centre of the glowing red visor eye; do not paint a face.
  'assets/characters/thanh-de-xuan-than/portrait-*.webp':[56,25,6], // Eye centre of the spring goddess under the peach-blossom crown (OpenCV res10 face box x55-65 / y20-30, conf 1.00).
  'assets/characters/hau-tho-dia-mau/portrait-*.webp':[53,25,10], // Eye centre on 3/4-right face, 5% grid; exclude crown.
  'assets/characters/bach-ho-sat-than/portrait-*.webp':[57,23,6], // Eye centre from portrait grid (3/4 profile facing right; tiger-head helm above, ignore its eyes).
  'assets/characters/nghiep-hoa-tu-la/portrait-*.webp':[53,33,6], // Eye centre of the front (middle) face of the three-faced asura (OpenCV res10 face box x51-60 / y29-37, conf 0.99).
  'assets/characters/chu-tuoc-hoa-than/portrait-*.webp':[48,31,10], // Eye centre from portrait grid.
  'assets/characters/kho-lau-cham-nu/portrait-*.webp':[28,37,16], // Closed-eye line from portrait grid.
  'assets/characters/dinh-ba-hai-tac-cam/portrait-*.webp':[46,38,15], // Eye centre above the stitched mouth cloth.
  'assets/characters/dao-ngau-tuong-quan/portrait-*.webp':[51,29,9], // Eye centre from portrait grid.
  'assets/characters/chi-dien-hon-su/portrait-*.webp':[48,28,10], // Eye holes of the paper mask from portrait grid.
  'assets/characters/hai-nhan-dong-tu/portrait-*.webp':[50,30,14], // Centre of the whirlpool face; no eyes painted.
  'assets/characters/dang-lung-ngu-nu/portrait-*.webp':[51,30,9], // Eye centre from portrait grid.
  'assets/characters/thach-dien-phat-tu/portrait-*.webp':[51,32,17], // Closed-eye line of the stone Buddha face from portrait grid.
  'assets/characters/chuc-long-hoa-dong/portrait-*.webp':[57,27,10], // Eye centre (one eye winking) from portrait grid.
  'assets/characters/huong-hoa-vo-dau-tang/portrait-*.webp':[51,14,17], // Headless monk: centre of the smoke mask eye band above the censer.
  'assets/characters/sa-lau-lao-quy/portrait-*.webp':[59,20,10], // Eye centre of the old man (hourglass below is the prop).
  'assets/characters/truc-nhan-vo-cot/portrait-*.webp':[49,23,11], // Eye centre on the bamboo head.
  'assets/characters/ho-lo-thon-thien-dong/portrait-*.webp':[34,33,14], // Eye centre of the child beside the gourd (gourd is the prop, not the face).
  'assets/characters/xich-nhat-dao-dong/portrait-*.webp':[50,34,12], // Eye centre below the sun mark.
  'assets/characters/van-tuong-son-nhan/portrait-*.webp':[49,47,12], // Visible eye line from portrait grid.
  'assets/characters/trieu-cot-ba-bong/portrait-*.webp':[52,19,10], // Eye centre from portrait grid.
  'assets/characters/toan-ban-thuong-nhan/portrait-*.webp':[61,29,13], // Centre of authored smiling mask/eyes band.
  'assets/characters/toa-lien-tu-nu/portrait-*.webp':[34,36,18], // Eye centre from portrait grid.
  'assets/characters/thiet-phien-ke-nu/portrait-*.webp':[71,42,13], // Eye centre from portrait grid.
  'assets/characters/thach-thai-mau/portrait-*.webp':[55,41,11], // Eye centre from portrait grid.
  'assets/characters/tam-ti-lao-mau/portrait-*.webp':[52,23,11], // Eye centre from portrait grid.
  'assets/characters/tam-lo-hong-nu/portrait-*.webp':[52,24,10], // Eye centre from portrait grid.
  'assets/characters/qua-nhan-khong-mat/portrait-*.webp':[49,27,23], // Centre of featureless face-mask band; no eyes painted.
  'assets/characters/mong-diep-lang/portrait-*.webp':[52,32,14], // Eye centre from portrait grid.
  'assets/characters/mo-bia-kiem-khach/portrait-*.webp':[40,42,10], // Visible eye centre from portrait grid.
  'assets/characters/khac-an-lao-tuong/portrait-*.webp':[45,42,19], // Eye centre/closed-eye line from portrait grid.
  'assets/characters/cot-luan-thiet-nu/portrait-*.webp':[47,29,16], // Eye centre from portrait grid.
  'assets/characters/bich-diep-thuyen-phu/portrait-*.webp':[66,27,15], // Eye centre from portrait grid.
  'assets/characters/can-hon-phan-quan/portrait-*.webp':[49,34,17], // Eye centre from portrait grid.
  'assets/characters/bich-diep-thuyen-phu/portrait-*.webp':[66,27,15], // Eye centre from authored portrait grid.
  'assets/characters/tinh-mac/portrait-*.webp':[53,30,9], // Authored blindfold, 3/4 profile.
  'assets/characters/lang-van/portrait-*.webp':[59,30,9],
  'assets/characters/lang-tieu/portrait-*.webp':[59,29,11],
  'assets/characters/lang-nguyet/portrait-*.webp':[57,31,10],
  'assets/characters/tieu-linh/portrait-*.webp':[60,31,10],
  'assets/characters/lang-chan/portrait-*.webp':[65,31,13],
  'assets/characters/hoa-tinh-lan/portrait-*.webp':[50,28,15], // Eye centre from portrait grid.
  'assets/characters/tho-a/portrait-*.webp':[60,33,10], // Eye centre from YuNet on the 1% portrait grid (lang-chan-calibrated).
  'assets/characters/bang-lang/portrait-*.webp':[48,25,9] // Same eye centre as the 332x385 trimmed frame, re-expressed on the 569x446 standard frame (body 343x403).
});

// Exact path first, then the hash-agnostic portrait-*.webp key of the same hero folder.
export function rosterPortraitLandmark(source) {
  if (!source) return null;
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
