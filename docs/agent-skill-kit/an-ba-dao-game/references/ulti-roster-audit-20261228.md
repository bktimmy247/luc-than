# Rà roster ulti 28/12/2026 — chỉ đọc, không tự sửa game

Đọc snapshot main lúc 22:28 ICT: 78 khóa trong `src/runtime/vfx-timing.json`, 78/78 đọc được `assets/characters/<slug>/hero.json`; 37 có `acting.scene`, 41 không. Đọc provenance của cả 41 non-scene. Đây là audit **source-only**, chưa quay/chơi từng tướng; không kết luận màn hình xấu chỉ vì thiếu `scene` (nhiều tướng có renderer riêng). Các mốc là **source ms**, chưa nhân/co runtime clock. Roster legacy ngoài 78 này phải rà riêng theo `docs/VFX-HUONG-DAN-CHI-TIET.md` mục 18, không đoán hit.

Chú ý: các PR #711/#717 Tôm, #716 Lăng Nguyệt, #623 Long Kỳ, #624 Thiết Thi, #659 ATK, #679 Thanh Ngưu và #663 Ông Phở đang mở tại thời điểm kiểm. Không đụng PR người khác. Luật khóa theo owner-rules vẫn còn trừ chỉ thị mới cụ thể. Mọi clip phải native view, kiểm source hit/cadence/HP/sfx trước-sau, draft PR; không chuyển concept thành hit mới.

## Xếp hàng gợi ý (cần tự soi bản cũ)

1. Cân Hồn Phán Quan (đã phân công), Tâm Lô Hồng Nữ, Kính Hồ Yêu, Chỉ Diện Hồn Sư: ba–bốn motif khác nhau, 1 hit; hiện có native atlas 24 khung và `stageVariant` owner cũ nhưng chưa staged. Nâng khối, vật chính, target depth, cú kết riêng. Cân Hồn cân/lệnh bài tím hút hồn; Tâm Lô mưa bom tim và hồi đồng đội; Kính Hồ mặt hồ/reflection nứt; Chỉ Diện mặt nạ/tơ rối kéo căng. Kính Hồ hậu hit chỉ 509ms ở source; không tự kéo clock.
2. Đằng Phát Yêu Cơ (tóc rắn quất từng địch), Nấm Độc Tiểu Vu (mũ nấm/bào tử), Quả Nhân Không Mặt (cây khổng lồ và heal), Hoa Nghiệt Nữ (ô hoa cắn/rễ quét; heal), Hậu Thổ Địa Mẫu (hàm đá/phiến khiên). Mỗi tướng giữ chính motif đã chốt trong stageVariant; không dùng cùng kết nứt đất.
3. Thổ A có 4 đợt lao/5 source hits; approval metadata ghi no VFX nhưng provenance có 24-frame vfx-ultimate. Kit desc 7,2% HP true trong khi fx 12%, đối chiếu combat domain, **không tự cân lại**. Hương Hỏa (sét + khiên), Mộng Diệp (quạt/mộng), Khô Lâu (3 nhịp ru ngủ), Bách Nhãn (mắt/mí/lõm tối), Hải Nhãn (mắt biển), Đăng Lung (đèn rơi), Chúc Long (trụ rồng lửa) là hàng sau; backdrop riêng có sẵn thì không thay cái đẹp. Tàm Ti đã có ví dụ guide hoàn chỉnh: xem clip trước khi đề xuất. Toán Bàn/Tỏa Liên chưa chốt nâng, Khắc Ấn giữ đề xuất đã chọn. Khaos, Bạch Hổ, Lục Ảnh, Hồng Thương, NYX và tướng owner khóa không tùy tiện sửa.

## Bảng 78 authored

Cột mốc: release → hits → vfxEnd (ms), recovery riêng. Cột clock là config `vfx-timing` hiện có (ms hoặc original), **không đổi để chiều demo**. Status "staged" chỉ cấu trúc, không phải chứng nhận chất lượng.

| Slug | Tướng · ulti | Release / hits / end / recovery | Clock | Kiểu / hold |
|---|---|---|---|---|---|
| `hoa-tinh-lan` | Hoả Tinh Lân · Liệt Diễm Trấn Địa | 300 / 2160,3300 / 5260 / 5280 | original | staged (scene); owner giữ/đã chốt |
| `lang-chan` | Lăng Chân · Bát Quái Kiếm Trận — Vạn Kiếm Quy Tông | 2030 / 2430 / 4190 / 6000 | 1800 | khác (area/cinematic/additive); #659 ATK (tạm tránh cùng hero) |
| `tho-a` | Thổ A · Sa Trường Thiết Bích | 1300 / 1620,2120,2280,2780,3820 / 4900 / 5000 | original | khác (area/cinematic/additive) |
| `cot-luan-thiet-nu` | Cốt Luân Thiết Nữ · Thiên Luân Nghiền Cốt | 300 / 773,828,883,1233,1288,1343,1693,1748,1803,2480,2740 / 3590 / 3650 | original | staged (scene); owner giữ/đã chốt |
| `tinh-mac` | Tịnh Mặc · Phá Ấn: Hoàng Tuyền Đao Vực | 300 / 2360 / 3590 / 3650 | original | staged (scene); owner giữ/đã chốt |
| `bach-dien` | Bạch Diện · Ly Hồn Đoạt Phách | 1450 / 2389 / 2750 / 2750 | 1800 | khác (area/cinematic/additive); legacy/chủ tướng cần xem thực tế |
| `bach-ho-sat-than` | Bạch Hổ Sát Thần · Tuyệt Kỹ Bạch | 780 / 1860 / 3660 / 3660 | 2500 | khác (area/cinematic/additive) |
| `lang-nguyet` | Lăng Nguyệt · Bão Phong Vũ Tiễn | 4110 / 4510 / 6000 / 6000 | 2200 | khác (area/cinematic/additive); đang làm #716 |
| `nguyet-diep` | Nguyệt Diệp · Nhân Kiếm Hợp Nhất | 2620 / 2950,3120,3290,3460,3630,3800,3970,4140,4310,4480,4650,4820,4990,5160,5330,5500,5670,5840 / 6500 / 6500 | 3900 | khác (area/cinematic/additive); đang làm |
| `tu-diep-tien` | Tử Điệp Tiên · Vạn Điệp Hóa Kén | 990 / 2640 / 3440 / 3440 | original | khác (area/cinematic/additive) |
| `khiet-dan` | Khiết Đan · Khiết Đan Băng Toàn | 2700 / 3100,3600,4050,4500,4950,5400 / 5800 / 6000 | 2800 | khác (area/cinematic/additive); đang làm |
| `nyx` | NYX · Tử Ảnh Xuyên Tâm | 2300 / 2400,3720,4380 / 5080 / 6037 | original | khác (area/cinematic/additive) |
| `da-diep` | Dạ Diệp · Vạn Nhãn Huyết Điệp | 0 / 2750,3000,3333,3583,3792,4030 / 6000 / 6037 | original | khác (area/cinematic/additive) |
| `kim-o-chien-than` | Kim Ô Chiến Thần · Tuyệt Kỹ Kim | 467 / 2733 / 6133 / 6133 | original | khác (area/cinematic/additive) |
| `long-ky-lenh-chu` | Long Kỳ Lệnh Chủ · Thiên Kỳ Xuyên Vân Trận | 1570 / 4050,4135,4220,4305,4390,4475,4560,4645,4730,4815,4900,4985,5070,5155 / 5800 / 5800 | 4230 | khác (area/cinematic/additive); #623 |
| `huyet-anh` | Huyết Ảnh · Huyết Nguyệt Vô Ảnh | 400 / 950,1050,1150,1250,1740 / 3060 / 3100 | original | custom acting |
| `hoa-co` | Hoả Cơ · Thiên Hỏa Cạn Bình | 700 / 1960,2560,2920,3480 / 5150 / 5200 | original | staged (scene) |
| `mi-ma` | Mị Ma · Nhất Vẫn Đoạt Tâm | 620 / 2560,3160 / 4400 / 4460 | original | staged (scene) |
| `thanh-nguu` | Thanh Ngưu Mục Đồng · Mùa Vàng Trĩu Hạt | 300 / 2700,3220,3500 / 4640 / 4700 | original | staged (scene); #679 |
| `ky-nuong` | Thiên Cục Kỳ Nương · Thiên Cục Chiếu Tướng | 620 / 1640,2280,2985,3560 / 4850 / 4900 | original | staged (scene) |
| `tuyet-vo-ngan` | Tuyết Vô Ngân · Nhất Thiểm Khai Tuyết | 400 / 830,945,1060,2330 / 3760 / 3820 | original | staged (scene) |
| `hong-tuyen` | Hồng Tuyến · Vạn Tuyến Đồng Tâm | 280 / 830,1390,1800 / 2770 / 2830 | original | staged (scene) |
| `kim-tien` | Kim Tiễn · Đoạn Mệnh Tuyến | 1000 / 1060,1660,2860 / 3760 / 3780 | original | staged (scene) |
| `lan-vu` | Lân Vũ · Lân Xuất Sới | 740 / 780,1020,1260,1500,1740,1980,2740 / 3740 / 3760 | original | staged (scene) |
| `phu-tram` | Phu Trạm · Thiên Lý Truyền Hỏa | 1560 / 1730,1930,2190 / 3120 / 3160 | original | staged (scene) |
| `phong-dien` | Phong Diên · Già Thiên Diều Ảnh | 520 / 1210,1570,1930,2470 / 3480 / 3520 | original | staged (scene) |
| `thuy-luan` | Thủy Luân · Bình Thủy Tương Phùng | 300 / 1640,2700 / 3820 / 3880 | original | staged (scene) |
| `lang-thach` | Lãng Thạch · Nhất Thạch Thiên Ba | 300 / 620,960,1720 / 2700 / 2760 | original | staged (scene) |
| `hoi-khac` | Hồi Khắc Tiên Sinh · Vạn Khắc Quy Nguyên | 300 / 2900,3500 / 4910 / 4950 | original | staged (scene) |
| `song-dong` | Âm Dương Song Đồng · Song Đăng Luân Chuyển | 300 / 1180,1660,2370 / 3580 / 3600 | original | staged (scene) |
| `ne-phao` | Nê Pháo · Đại Địa Nhất Pháo | 760 / 1130,1760,2130 / 2800 / 2860 | original | staged (scene) |
| `bien-sac` | Biến Sắc Quái Khách · Thiên Sắc Quy Không | 340 / 800,930,1060,1190,1330,1970 / 3360 / 3380 | original | staged (scene) |
| `tan-nguyet` | Tàn Nguyệt · Tàn Nguyệt Đoạn Thiên | 330 / 760,900,1030,1160,1790 / 2700 / 2760 | original | staged (scene); Tôm #711 |
| `de-vuong` | Dế Vương Thiết Cước · Nhất Sới Định Vương | 300 / 1010,1130,1240,1340,1430,1510,1960 / 3960 / 3980 | original | staged (scene) |
| `bach-tuc` | Bách Túc Miêu Nương · Bách Túc Tỏa Hồn | 210 / 1300,2230 / 2880 / 2940 | original | staged (scene) |
| `cu-luc` | Cự Lực Đô Vật · Cả Sới Cùng Bay | 400 / 950,1500,1930,3560 / 4800 / 4860 | original | staged (scene) |
| `huyen-cam` | Huyền Cầm Vô Mục · Thất Âm Tỏa Trận | 620 / 1580,2260,3200 / 4660 / 4720 | original | staged (scene) |
| `ngu-cot-kiem-co` | Ngư Cốt Kiếm Cơ · Vạn Ngư Toái Cốt | 300 / 2420 / 3890 / 3950 | original | staged (scene); owner giữ/đã chốt |
| `ho-lo-thon-thien-dong` | Hồ Lô Thôn Thiên Đồng · Hồ Lô Thôn Thiên | 300 / 2660 / 3740 / 3800 | original | staged (scene); owner giữ/đã chốt |
| `dinh-ba-hai-tac-cam` | Đinh Ba Hải Tặc Câm · Thiết Neo Trấn Hải | 300 / 2240 / 3440 / 3500 | original | staged (scene); owner giữ/đã chốt |
| `xich-nhat-dao-dong` | Xích Nhật Đao Đồng · Nhật Thực Trảm | 300 / 2080 / 3440 / 3500 | original | staged (scene); đang làm (ủy quyền mới) |
| `mo-bia-kiem-khach` | Mộ Bia Kiếm Khách · Thiên Bia Trấn Mộ | 300 / 2230 / 3540 / 3600 | original | staged (scene); owner giữ/đã chốt |
| `thiet-hac-dao-nhan` | Thiết Hạc Đạo Nhân · Thiên Hạc Xuyên Vân | 300 / 1960 / 3320 / 3380 | original | staged (scene); owner giữ/đã chốt |
| `truc-nhan-vo-cot` | Trúc Nhân Vô Cốt · Trúc Ngục Xuyên Tâm | 300 / 2110 / 3340 / 3400 | original | staged (scene); owner giữ/đã chốt |
| `lang-tieu` | Lăng Tiêu · Vạn Kiếp Tử Lôi Trảm | 300 / 2260 / 3440 / 3500 | original | staged (scene); owner giữ/đã chốt |
| `dao-ngau-tuong-quan` | Đào Ngẫu Tướng Quân · Vạn Quân Đào Dũng | 300 / 2560 / 3690 / 3750 | original | staged (scene); owner giữ/đã chốt |
| `chu-tuoc-hoa-than` | Chu Tước Hỏa Thần · Phần Thiên Liệt Diễm | 300 / 2350 / 4240 / 4300 | original | staged (scene); owner giữ/đã chốt |
| `khaos` | Khaos · Vạn Tượng Thủy Mặc | 2000 / 2300,2800,3000,3200 / 3500 / 3958 | 1800 | backdrop riêng |
| `nghiep-hoa-tu-la` | Nghiệp Hỏa Tu La · Tuyệt Kỹ Nghiệp | 2480 / 2880,2990,3100,3210,3320,3430 / 4032 / 4032 | 1800 | khác (area/cinematic/additive) |
| `toan-ban-thuong-nhan` | Toán Bàn Thương Nhân · Tuyệt Kỹ Toán | 2120 / 2520 / 3029 / 3029 | 1800 | khác (area/cinematic/additive) |
| `trieu-cot-ba-bong` | Triều Cốt Bà Bóng · Tuyệt Kỹ Triều | 2010 / 2410 / 4032 / 4032 | 1800 | khác (area/cinematic/additive); owner giữ/đã chốt |
| `trung-co-dong-tu` | Trùng Cổ Đồng Tử · Vạn Cổ Kết Kén | 300 / 3920,4760 / 6340 / 6400 | original | staged (scene); owner giữ/đã chốt |
| `van-tuong-son-nhan` | Vạn Tượng Sơn Nhân · Vạn Sơn Khép Trời | 300 / 3250,4820 / 6240 / 6300 | original | staged (scene); owner giữ/đã chốt |
| `tieu-linh` | Tiểu Linh · Vạn Cổ Hồ Lô - Loạn Thế Hồi Xuân Trận | 2740 / 3140 / 4900 / 6000 | 1800 | khác (area/cinematic/additive); đang làm |
| `toa-lien-tu-nu` | Tỏa Liên Tù Nữ · Tuyệt Kỹ Tỏa | 1260 / 1660 / 3420 / 4032 | 1800 | khác (area/cinematic/additive) |
| `thiet-thi-ma-quan` | Thiết Thi Ma Quân · Tuyệt Kỹ Thiết | 1960 / 2360 / 4032 / 4032 | 1800 | khác (area/cinematic/additive); #624 liên quan khiên |
| `thiet-phien-ke-nu` | Thiết Phiến Kê Nữ · Tuyệt Kỹ Thiết | 300 / 1500,2250,2860,3580 / 4420 / 4440 | original | staged (scene); owner giữ/đã chốt |
| `khac-an-lao-tuong` | Khắc Ấn Lão Tượng · Tuyệt Kỹ Khắc | 2822 / 3222 / 4032 / 4032 | 1800 | khác (area/cinematic/additive); owner giữ/đã chốt |
| `tam-lo-hong-nu` | Tâm Lô Hồng Nữ · Tuyệt Kỹ Tâm | 1430 / 1830 / 3590 / 4032 | 1800 | khác (area/cinematic/additive) |
| `can-hon-phan-quan` | Cân Hồn Phán Quan · Tuyệt Kỹ Cân | 2440 / 2840 / 4032 / 4032 | 1800 | khác (area/cinematic/additive); đang phân công |
| `bach-nhan-dong-nhan` | Bách Nhãn Đồng Nhân · Tuyệt Kỹ Bách | 2290 / 2690 / 4032 / 4032 | 1800 | backdrop riêng |
| `huong-hoa-vo-dau-tang` | Hương Hỏa Vô Đầu Tăng · Tuyệt Kỹ Hương | 1880 / 2280 / 3029 / 3029 | 1800 | khác (area/cinematic/additive) |
| `bich-diep-thuyen-phu` | Bích Diệp Thuyền Phu · Tuyệt Kỹ Bích | 1210 / 1610 / 3370 / 4032 | 1800 | khác (area/cinematic/additive); Tôm #717 |
| `hai-nhan-dong-tu` | Hải Nhãn Đồng Tử · Tuyệt Kỹ Hải | 1814 / 2214 / 3974 / 4032 | 1800 | backdrop riêng |
| `dang-lung-ngu-nu` | Đăng Lung Ngư Nữ · Tuyệt Kỹ Đăng | 1814 / 2214 / 3974 / 4032 | 1800 | backdrop riêng |
| `kinh-ho-yeu` | Kính Hồ Yêu · Tuyệt Kỹ Kính | 2120 / 2520 / 3029 / 3029 | 1800 | khác (area/cinematic/additive) |
| `dang-phat-yeu-co` | Đằng Phát Yêu Cơ · Tuyệt Kỹ Đằng | 1490 / 1890 / 3650 / 4032 | 1800 | khác (area/cinematic/additive) |
| `hoa-nghiet-nu` | Hoa Nghiệt Nữ · Tuyệt Kỹ Hoa | 1930 / 2330 / 4032 / 4032 | 1800 | khác (area/cinematic/additive) |
| `nam-doc-tieu-vu` | Nấm Độc Tiểu Vu · Tuyệt Kỹ Nấm | 2280 / 2680 / 4032 / 4032 | 1800 | khác (area/cinematic/additive) |
| `qua-nhan-khong-mat` | Quả Nhân Không Mặt · Tuyệt Kỹ Quả | 1210 / 1610 / 3370 / 4032 | 1800 | khác (area/cinematic/additive) |
| `tam-ti-lao-mau` | Tàm Ti Lão Mẫu · Tuyệt Kỹ Tàm | 1814 / 2214 / 3974 / 4032 | 1800 | khác (area/cinematic/additive) |
| `thanh-de-xuan-than` | Thanh Đế Xuân Thần · Tuyệt Kỹ Thanh | 1450 / 1850 / 3610 / 4032 | 1800 | backdrop riêng |
| `bach-y-van-phong` | Bạch Y Vân Phong · Cửu Tiêu Vân Loạn | 2000 / 2500 / 3900 / 3967 | 1800 | khác (area/cinematic/additive) |
| `hau-tho-dia-mau` | Hậu Thổ Địa Mẫu · Tuyệt Kỹ Hậu | 2280 / 2680 / 4032 / 4032 | 1800 | khác (area/cinematic/additive) |
| `kho-lau-cham-nu` | Khô Lâu Chẩm Nữ · Tuyệt Kỹ Khô | 2120 / 2520 / 3029 / 3029 | 1800 | khác (area/cinematic/additive) |
| `mong-diep-lang` | Mộng Diệp Lang · Tuyệt Kỹ Mộng | 1210 / 1610 / 3370 / 4032 | 1800 | khác (area/cinematic/additive) |
| `chuc-long-hoa-dong` | Chúc Long Hỏa Đồng · Tuyệt Kỹ Chúc | 1130 / 1530 / 3029 / 3029 | 1800 | backdrop riêng |
| `chi-dien-hon-su` | Chỉ Diện Hồn Sư · Tuyệt Kỹ Chỉ | 1210 / 1610 / 3370 / 4032 | 1800 | khác (area/cinematic/additive) |
