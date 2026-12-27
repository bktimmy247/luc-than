# UI/UX — ngôn ngữ Giang Hồ Đồ

## Tiêu chuẩn thị giác
- Sơn mài đỏ trầm, gỗ tối, vàng kim ấm, nút phụ ngọc bích; khung/nút có chất liệu thật, không phải gradient nhựa hoặc nền kem tràn màn. Giữ art đã duyệt (tháp/hạc, Hắc Thị, Lễ Hội, Tụ Bảo Các…).
- Tựa đề tiếng Việt có dấu, thẳng đứng, kiểu đồng bộ Tụ Bảo Các. Text sống, font đủ glyph; không cho ảnh sinh AI viết chữ/số vào background. Kiểm dấu, chính tả, ngắt dòng 320px.
- Nút chính đỏ sơn mài viền vàng, nút phụ ngọc phù hợp ngữ cảnh, Back/X tròn đỏ-vàng rõ chức năng. Vùng chạm thực tế tối thiểu 44×44px khi có thể; đo bounding rect, center hit test, full bounds/không chồng lấn. Grid minmax(0,1fr) nếu tỷ lệ gây tràn; giữ tỷ lệ ảnh, không kéo méo.
- Hiệu ứng chạm ấn triện rõ, nhấn xuống/bật nhẹ khoảng 0,2s, viền hổ phách/đậm, không chớp trắng, hỗ trợ reduced motion. Sương, đèn, cánh hoa nhẹ ăn với tranh, không mờ chữ.
- Phần thưởng chính có khoảng thở; viền/ánh sáng theo độ hiếm, không làm mọi ô rực như nhau.

## Icon chuẩn — phân biệt tài nguyên
Đối chiếu tài nguyên hiện hành từ Bách Bảo Rương/Túi đồ và hợp đồng repo, không vẽ lại tùy concept:
| Tài nguyên | Asset hiện có làm chuẩn |
|---|---|
| Vàng | assets/items/materials/gold.png |
| Ngọc | assets/ui/festival/bbr/gems.png |
| Tinh Lực | assets/items/materials/tinh-luc.png |
| Hoạt Lực | assets/items/materials/hoat-luc.png |
| Sò | assets/ui/festival/bbr/so.png |
| Độ Tỉnh Táo | assets/ui/menu-v3233/icons/resource-energy-imagen.png (hoặc WebP lossless cùng hình) |
| Tinh Thông (mastery) | assets/result-v7/icons/icon-tinh-thong-d0d9461b.webp |

Tinh Lực P.tinh khác Tinh Thông; Hoạt Lực P.hoat khác Độ Tỉnh Táo P.stamina. Không tự đổi rarity chỉ vì tên nội bộ; dùng đúng SSR, Rương Chí Bảo. Khi gặp sh_ss và label S/SR/SS mâu thuẫn, xác minh luật và xin quyết định nếu chưa rõ.

## Từng màn phục vụ hành động
- Săn Boss: nơi kiếm đồ hiếm. Thắng → hiện món thật → xem độ hiếm → so chỉ số cũ/mới → trang bị có ý thức → Rèn Binh → lực chiến tăng. Không auto-equip, không thưởng ảo.
- Hắc Thị: chọn món thật đưa lên kệ, xem phí/tồn kho, mua có xác nhận. Nút nào cũng có thông tin/hành động.
- Rương/Bách Bảo Rương/Hoa Đăng: dữ liệu thật. Rương đóng → rung nhẹ → mở nắp → ánh đèn hắt vật thể → hiện chiến lợi phẩm. Ánh sáng đừng như glow đè lên ảnh; độ hiếm phân cấp. Không đổi tỷ lệ thưởng/pity chưa có duyệt.
- Chiêu Mộ: tài khoản mới chỉ Bé An, mở tướng theo progression; save cũ không mất tướng. Tỉ lệ/giá/pity rõ.
- Tháp, Hành Tẩu, Giáo Trường, Chinh Chiến: điều kiện mở khóa, chiến thuật, reward và về đúng hoạt động. Khóa/bảo trì nói thật; không modal rỗng.

## Quy trình concept
1. Chụp màn đang chạy và ghi vấn đề. Tìm owner runtime/folded, tái dùng kit assets/ui/kit/ghd/.
2. Đề xuất concept hợp mục đích và art; mockup chỉ tham chiếu. Duyệt style/asset/interaction trước khi làm.
3. Sinh background sạch chữ, tách icon và component tương tác, WebP có hash theo repo. Overlay số thật, không fake sample points.
4. Chụp thật 320,390, desktop nếu cần. Gửi before/after và thao tác cần thử. Test success, disabled, empty, locked, long text, receipt.
