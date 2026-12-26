# Trạng thái từng việc

Mỗi việc một tệp `<việc>.md`, để nhiều người ghi cùng lúc mà không đụng nhau. Năm dòng đầu phải giữ đúng tên, vì `cong-cu/trang_thai.py` đọc chúng:

```
# <Tên việc>
- Trạng thái: TRỐNG
- Ai đang làm: chưa ai
- Cập nhật: 2026-12-26 17:00
- Nhánh, PR: chưa có
- Bước kế: <một câu, việc đầu tiên người sau phải làm>

## Đã xong
## Đang dở
## Cần nhớ
```

- **Trạng thái** là một trong năm chữ: `TRỐNG` (ai cũng nhận được), `ĐANG LÀM`, `CHỜ ANH` (một phần chờ chủ dự án quyết; phần còn lại vẫn nhận được nếu "chưa ai", và trạng thái giữ nguyên `CHỜ ANH`), `GIỮ LẠI` (không đụng tới), `XONG`.
- **Ai đang làm:** `Bên A` là Claude Duet đầu tiên, `Bên B` là Claude Duet nhận bàn giao, hoặc `chưa ai`.
- Nếu `ghi` hoặc `nhan` bị chặn: sửa tệp trong bản tải nhánh, tự điền dòng Cập nhật, commit rồi `git pull --rebase origin ban-giao` và `git push origin HEAD:ban-giao`.
- Mở PR cho tướng nào thì ghi số PR vào tệp của tướng đó ngay.
- Giờ Việt Nam. `ghi` và `nhan` tự điền dòng Cập nhật.
- Repo này công khai: không ghi khóa, mật khẩu, email, tên tài khoản, tên người.
- Ghi sau mỗi bước, và đẩy mã dở lên nhánh `feat/<tướng>` của việc đó. Mã chỉ nằm trên máy mình thì bên kia không làm tiếp được.
