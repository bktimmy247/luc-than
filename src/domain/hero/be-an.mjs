// Owner's seal companion kit, 18 October 2026. Numbers remain explicit tuning.
// Owner 21/12/2026 ("phân chia hệ cho đều ... tank thì phải trâu máu"): Bé An moves to Thủy as its SSR tank
// (HP-heavy). The ultimate deals half (50% per drop, 20% per footprint), taunts every enemy for a turn and
// shields Bé An and the front row. Owner 22/12/2026 ("Làm cả phương án" cân bằng toàn bộ tướng): 25% per drop,
// 8% per footprint, 15% freeze chance, 8% shield, 100% counter, revive at 20% HP with no rage.
const basic={id:'be_an.basic',name:'Bắt Lấy Nè!',description:'Ném hải cẩu chạm hai lần, mỗi lần 70% Công. Hit cuối đặt một Dấu Chân Hải Cẩu, tối đa 3 tầng trong 2 lượt.',target:'Một địch',cost:0,cooldown:0,rules:{hits:2,multiplier:.7}};
export const BE_AN_HERO=Object.freeze({
 id:'hero_splus_be_an',key:'be_an',number:null,catalogKind:'authored-extra',name:'Bé An',fullName:'Bé An — Bạn Thân Hải Cẩu',rarity:'S+',element: 'water', elementName: 'Thủy',role:'guardian',recommendedSlots:[0,1,2],weapon:'Hải Cẩu Bông',profileVersion:'be-an/2026-10-18',gender:'Nữ',age:'Bé nhỏ',
 introduction:'Cô bé đeo kính cùng người bạn hải cẩu: hai cú ném tinh nghịch, ba lần triệu hồi và lời hứa luôn bảo vệ nhau.',
 art:{status:'authored-source24-review',portrait:'assets/characters/be-an/avatar.webp',card:'assets/characters/be-an/avatar.webp',hudIcon:'assets/characters/be-an/avatar.webp',atlas:'assets/characters/be-an/idle-0-35de8825.webp'},
 iconId:'splus.be_an.passive',passiveName:'Không Được Bắt Nạt Bé!',
 passive:{id:'be_an.passive',name:'Không Được Bắt Nạt Bé!',target:'Bản thân và kẻ vừa tấn công',description:'Mỗi hành động địch gây mất máu cho bé cộng một Dỗi. Đủ 3 tầng: phản kích 100% Công, đặt 1 dấu và tạo khiên 4% Máu tối đa (tối đa 1 lần mỗi hiệp). Bạn Thân Không Bỏ Cuộc: một lần mỗi trận, ngăn đòn chí tử, hồi 20% Máu, xóa bất lợi và miễn khống chế tới hết lượt tiếp theo.',cost:0,cooldown:0,rules:{maxStacks:3,counter:1,shield:.04,shieldPerRound:1,revive:.2}},
 actions:{basic,skill:{...basic,id:'be_an.skill',description:'Bắt Lấy Nè! là đòn thường; không có kỹ năng tiêu Nộ riêng.'},ultimate:{id:'be_an.ultimate',name:'Hải Cẩu Ơi, Xử Đi!',description:'Ba lần hải cẩu đáp xuống toàn đội địch, mỗi lần 25% Công và thêm 1 dấu. Lần cuối kích nổ mỗi dấu thêm 8% Công, xuyên 40% Giáp; đủ 3 dấu có 15% cơ hội đóng băng 1 lượt rồi tiêu thụ dấu. Hải cẩu khổng lồ khiêu khích toàn bộ địch 1 lượt và dựng khiên 8% Máu tối đa của bé cho bé và đồng minh hàng trước trong 2 lượt.',target:'Toàn địch; khiên: bé và hàng trước',cost:60,cooldown:0,rules:{hits:3,multiplier:.25,markMultiplier:.08,armorPierce:.4,freezeChance:.15,taunt:1,shield:.08,shieldTurns:2}}}
});
