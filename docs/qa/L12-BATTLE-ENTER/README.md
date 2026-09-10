# L12 — vào trận sau Bày trận

Màn xanh “Đang dựng chiến trường…” không phải chỗ xếp tướng. Đó là lớp che khi `battle.html` đang tải. Xếp tướng xong ở Bày trận, bấm Xuất chiến là vào trận thật.

Sửa:

- Đổi copy thành “Đang vào trận… / Đội hình vừa bày sẽ ra sân ngay.”
- Tắt lớp che khi iframe `load`, kể cả khi không đọc được `contentDocument`.
- URL trận có `autostart=1`; trận nhúng tự bắt đầu dù Safari không đọc được config.
- Hiện **Rút lui** khi còn đang tải.

Chrome 390×844: Xuất chiến → trận 6v4, hiệp 1, tự động. Safari/device NOT_RUN.
