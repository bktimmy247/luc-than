# Change brief — Hero gear + star upgrade mobile UI (2026-10-28)

## Mục tiêu
- Thu gọn các ô trang bị trong màn tướng để 6 ô mỗi bên vừa vặn trên màn mobile, giữ icon đồ 256×256 nhìn rõ và không bị cắt.
- Tăng cỡ chữ và các con số ở màn **Thăng sao** để bớt trống trải, dễ đọc trên điện thoại.
- Tạo bản QA có full đồ, full nguyên liệu Thăng sao và Cường hoá để owner test ngay.

## Phạm vi
- `src/ui/account-gear-board.css`
- `src/ui/account-gear-runtime.js` nếu cần chỉnh markup/QA hooks
- Không đổi stat/kind, art, save schema hoặc gameplay rules.
- Dev grant chỉ inject vào `dist/index.html` của bản QA, không commit vào source.

## Acceptance
- Màn đồ mobile hiển thị 6 slot mỗi hàng/bên, icon không bị crop và không tràn ngang ở 375/390px.
- Panel Thăng sao tăng cỡ tên, sao, mảnh, cost và nút; không che ảnh tướng hoặc nút.
- Fresh QA save có 12 ô đồ, đủ shards/gold/tinh/hoat và mở chức năng cần thiết.
- Build thành công, test gate không có fail mới, có screenshot mobile.

## Rollback
- Nhánh riêng `fix/hero-gear-star-mobile-20261028`; đóng PR/revert commit nếu owner không duyệt.
