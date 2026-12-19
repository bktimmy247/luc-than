# Săn Boss — nguyên mẫu nhận trang bị

Nhánh đánh giá riêng, xuất phát từ main. Không merge/deploy trong phần việc này.

- **HUNT-GEAR-1:** khi hạ boss, bảng tỉ lệ, lượt săn, bảo hiểm, thưởng và số món không thay đổi. Vật phẩm, UID, đếm ngày và bảo hiểm được lưu trong cùng giao dịch Săn Boss. Chỉ lần xử lý mới thành công được phát thông báo; hai lượt có cùng sát thương vẫn là hai giao dịch riêng.
- **HUNT-GEAR-2:** kết quả hiện món đã lưu vào Túi Đồ, không tự trang bị. So sánh món mới với món đang mặc ở ô cùng loại, thấy chỉ số chính và thuộc tính riêng; khi xác nhận, gọi lệnh trang bị toàn đội đang dùng trong game. Đóng hộp không làm mất thưởng.
- **HUNT-GEAR-3:** màn hình màu hổ phách, không flash trắng, tắt chuyển động theo thiết lập hệ điều hành. SS dùng trích đoạn icon ngắn, SSR dùng trích đoạn âm quà dài hơn qua kênh SFX UI, tuân theo âm lượng hiện tại, không chạm cue combat.
- **Ngoài phạm vi:** luật boss, tỉ lệ rơi, đấu trường, bảng mùa, đồng hồ đổi ngày và luồng kết quả của PR khác.

Kiểm thử có trong `tests/hunt-gear-reveal.test.mjs`: đường SSR bằng bảo hiểm hiện tại, hai lượt cùng mức sát thương, phát lại biên nhận và lỗi ghi save. Kiểm browser bằng lưu khách riêng; không dùng tài khoản production.
