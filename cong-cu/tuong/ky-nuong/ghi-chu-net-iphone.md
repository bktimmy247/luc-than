# Ghi chú từ việc Tuyết Vô Ngân (26/12): vì sao ulti mờ trên iPhone
- `src/runtime/ult-acting.js`, hàm loadHeat: máy iPhone/iPad (`lowMemory()`) giữ hình trong `acting.bytes` ở NỬA độ phân giải (`q=2`, bỏ xen kẽ điểm ảnh). Ảnh chụp bằng Chrome trên máy này không thấy lỗi đó; muốn thấy phải giả user agent iPhone.
- Bên Tuyết Vô Ngân thêm lựa chọn `acting.sharp:true` để giữ nguyên độ phân giải, và gộp mọi khung băng vào MỘT clip, một lớp `props`, để chỉ tốn một canvas.
- Đây là thông tin, chưa phải thay đổi đã gộp.
