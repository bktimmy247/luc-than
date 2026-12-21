const A=(name,shortName,target,description,effects,rules={})=>({name,shortName:shortName||name,target,description,effects,rules});
export default [
{key:'khaos',gender:'Nam',age:'Vô định · thực thể không tuổi',introduction:'Hắc Mặc Đồng Tử bịt mắt, cầm Đại Bút lông. Mỗi nét mực găm phù lục trói buộc kẻ địch, rồi cuộn thành sóng Thủy Mặc nhấn chìm cả trận.',voice:{lobby:'Một nét mực, một đạo phù... Ngươi đã nằm trong bức tranh của ta rồi.',ultimate:'Vạn tượng quy mặc!'},skills:{
passive:A('Mặc Nhãn Phù Lục',null,'Mục tiêu trúng đòn','Mỗi đòn trúng găm 1 tầng Mặc Tích (3 lượt, tối đa 3). Mỗi tầng giảm 15% tốc độ và 10% phòng thủ. Đủ 3 tầng: Mặc Phược, choáng 1 lượt rồi tiêu thụ dấu.',['Mặc Tích','Giảm tốc và thủ','Choáng khi đủ 3 tầng'],{maxStacks:3,speedDown:.15,armorDown:.1,turns:3,stun:1}),
skill:A('Điểm Mặc Tiễn',null,'Một địch','Điểm Mặc Tiễn là đòn thường; Khaos không có kỹ năng tiêu Nộ riêng. Phóng một mũi mực gây 140% sát thương phép và cộng 1 tầng Mặc Tích.',['Đòn thường','140% sát thương phép','+1 Mặc Tích'],{multiplier:1.4}),
ultimate:A('Vạn Tượng Thủy Mặc',null,'Toàn bộ phe địch','Sóng mực nhấn chìm toàn bộ địch: 2 đợt, mỗi đợt 150% sát thương phép. Đợt cuối kích nổ mọi Mặc Tích (thêm 25% mỗi tầng) và giảm 30% phòng thủ phép trong 2 lượt.',['2 đợt sóng mực','Kích nổ Mặc Tích','Giảm phòng thủ phép'],{hits:2,multiplier:1.5,detonate:.25,magicArmorDown:.3,turns:2})}},
];
