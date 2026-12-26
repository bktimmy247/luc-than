# Công cụ giả lập tỷ lệ thắng tướng Lục Thần

Chạy đúng luật trận của game (battle.html đã dựng) không cần trình duyệt. Cần Node 22+, Python 3 với numpy và openpyxl.
Các công cụ này không sửa gì trong repo game, chỉ tạo thư mục dist/ (git bỏ qua).

    export SIM_REPO=/đường/dẫn/luc-than
    bash dung.sh                                        # lấy bản game hiện tại
    BASE=300 bash go.sh truoc_ 9000 300                  # chạy 5 phút, 4 luồng, cấp 20, 3 sao
    SIM_PATCH=./de-xuat.mjs BASE=300 bash go.sh sau_ 9000 300   # như trên với phương án đề xuất
    python3 fit.py 'truoc=out/truoc_?.jsonl' 'sau=out/sau_?.jsonl'   # tỷ lệ thắng từng tướng, ± sai số

- go.sh <tên> <số trận mỗi luồng> <giây> [cấp] [sao]; BASE khác nhau thì bốc trận khác nhau.
- de-xuat.mjs + chi-so-de-xuat.json: toàn bộ số của phương án (nối tiếp p0, p1, p6).
- Khoảng 5 phút cho sai số cỡ ±2,5 điểm mỗi tướng. Muốn kỹ hơn thì chạy lâu hơn.
- tune.py gợi ý chỉ số mới từ kết quả, table.py xuất bảng Excel.
- Khi game đổi code chiến đấu, de-xuat.mjs có thể báo "patch anchor": số đó đã đổi trong game, cần sửa lại dòng tương ứng.
- `tao-bo-dung.py` chép sẵn thư mục này vào `<goc>/sim`; thử một tướng thì dùng `<goc>/t/can.sh`, nhanh hơn chạy cả đội hình.
- `out/roles.json` ghi vai của 70 tướng ngày 22/12; tướng thêm sau hiện là "(mới)".
