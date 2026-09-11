const huntFail = (code, message) => ({ ok: false, code, message });

export const HUNT_COST = 6;
export const HUNT_ATTEMPTS_PER_DAY = 2;
export const HUNT_TURN_LIMIT = 60;
export const HUNT_BOSS_HP_BASE = 45000;
export const HUNT_BOSS_HP_PER_CHAPTER = 0.35;
export const HUNT_ATK_PER_CHAPTER = 0.15;
export const HUNT_GOLD_PER_DMG = 40;
export const HUNT_SHARD_PER_DMG = 6000;
export const HUNT_KILL_GEMS = 40;
export const HUNT_KILL_MAIL_GOLD = 300;
export const HUNT_SO_PER_HUNT = 1;
export const HUNT_ADD_HP = 900;
export const HUNT_CORE_RATIO = 0.3;
export const HUNT_CORE_GOLD_BONUS = 0.25;
export const HUNT_CLEAN_EXTRA_SHARDS = 1;
export const HUNT_FINISHER_GEMS = 20;

export const HUNT_BOSSES = Object.freeze([
  Object.freeze({
    id: 'ca_voi_nuot_trang',
    name: 'Cá Voi Nuốt Trăng',
    col: '#5a7fd6',
    drop: 'hon_cay_bang',
    desc: 'Nó nuốt mất mặt trăng nên đêm không còn sáng. Trong bụng nó, thuỷ triều vẫn nhớ bờ.',
    mech: Object.freeze({ name: 'Thuỷ Triều Nuốt Trăng', fx: Object.freeze({ kind: 'shield', target: 'aoe_ally', power: 1.0 }) })
  }),
  Object.freeze({
    id: 'nhen_det_ac_mong',
    name: 'Nhện Dệt Ác Mộng',
    col: '#8a5fae',
    drop: 'ong_ke_that_nghiep',
    desc: 'Mỗi sợi tơ là một cơn mơ xấu ai đó chưa tỉnh. Cắt được tơ, người ngủ nhẹ bớt một phần.',
    mech: Object.freeze({ name: 'Tơ Độc Ác Mộng', fx: Object.freeze({ kind: 'fear', target: 'aoe_enemy', power: 1.0 }) })
  }),
  Object.freeze({
    id: 'dong_ho_cat_vo',
    name: 'Đồng Hồ Cát Vỡ',
    col: '#d6b45a',
    drop: 'ky_lan_ca_phe',
    desc: 'Cát chảy ngược qua vết nứt — thời gian của thành phố đang rò rỉ qua nó.',
    mech: Object.freeze({ name: 'Cát Chảy Ngược', fx: Object.freeze({ kind: 'haste', target: 'aoe_ally', power: 1.0 }) })
  })
]);
