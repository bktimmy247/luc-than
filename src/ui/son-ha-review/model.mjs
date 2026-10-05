export const ROUTES=['hub','campaign','heroes','formation','quests'];
export const HEROES=Object.freeze([
 {id:'hero_splus_linh_dong',name:'Linh Đồng',role:'Linh ấn',element:'Thủy',art:'assets/characters/linh-dong/card.webp',level:24,power:8420,tag:'S+',story:'Tiếng chuông gọi những linh hồn lạc lối trở về.',skill:'Linh âm',description:'Điều khiển linh ấn và hỗ trợ đồng đội bằng tiếng chuông.'},
 {id:'hero_splus_bach_dien',name:'Bạch Diện',role:'Linh ấn',element:'Âm',art:'assets/characters/bach-dien/card.webp',level:24,power:8160,tag:'S+',story:'Sau lớp mặt nạ, một lời hẹn vẫn chưa nguôi.',skill:'Bách diện',description:'Biến hóa qua những mặt nạ và giữ nhịp giao tranh.'},
 {id:'luc_anh',name:'Lục Ảnh',role:'Xạ thủ',element:'Mộc',art:'assets/characters/luc-anh/card.webp',level:22,power:7360,tag:'S',story:'Một mũi tên xuyên qua bóng rừng Mộng Giới.',skill:'Ảnh tiễn',description:'Tấn công từ xa, tạo khoảng trống cho đồng đội.'},
 {id:'ong_hang_pho',name:'Ông Phở',role:'Thủ hộ',element:'Thổ',art:'assets/characters/ong-pho/card.png',level:23,power:7840,tag:'S',story:'Giữ bếp lửa, giữ cả một miền ký ức.',skill:'Bếp lửa',description:'Đứng nơi tuyến đầu và che chở đội hình.'}
]);
export const TASKS=Object.freeze([
 {id:'daily-login',name:'Một ngày ở Mộng Giới',detail:'Ghé thăm Sơn Hà hôm nay',progress:1,total:1,coins:500,jade:10},
 {id:'prepare-team',name:'Sẵn sàng lên đường',detail:'Kiểm tra trận hình của bạn',progress:1,total:1,coins:300,jade:0},
 {id:'win-three',name:'Đi qua miền sương',detail:'Hoàn thành 3 trận Chinh chiến',progress:1,total:3,coins:800,jade:20}
]);
export function createReviewState(){return {route:'hub',hero:HEROES[0].id,coins:12000,jade:680,energy:80,claimed:[],squad:HEROES.map(h=>h.id),filter:'Tất cả'};}
export function navigate(s,route){if(!ROUTES.includes(route))throw Error('Màn hình không hợp lệ');s.route=route;return s;}
export function chooseHero(s,id){if(!HEROES.some(h=>h.id===id))throw Error('Tướng không tồn tại');s.hero=id;return s;}
export function toggleSquad(s,id){if(!HEROES.some(h=>h.id===id))return false;const index=s.squad.indexOf(id);if(index>=0)s.squad.splice(index,1);else if(s.squad.length<6)s.squad.push(id);else return false;return true;}
export function claimReward(s,id){const task=TASKS.find(t=>t.id===id);if(!task||task.progress<task.total)return {ok:false,reason:'Chưa hoàn thành việc này.'};if(s.claimed.includes(id))return {ok:false,reason:'Phần thưởng đã nhận.'};s.claimed.push(id);s.coins+=task.coins;s.jade+=task.jade;return {ok:true,coins:task.coins,jade:task.jade,name:task.name};}
