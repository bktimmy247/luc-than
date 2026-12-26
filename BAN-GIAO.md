# Bàn giao: Thế giới An Bá Đạo (repo luc-than)

Viết ngày 26/12/2026, giờ Việt Nam, cho một Claude Duet khác làm tiếp khi Claude Duet đầu tiên hết lượt dùng. Ở đây gọi Claude Duet đầu tiên là **Bên A**, người đọc tệp này là **Bên B**, chủ của game là **anh**.

Nhánh `ban-giao` đứng riêng, không chung gốc với `main` và **không bao giờ gộp vào `main`**, vì game tự lên từ `main`. Repo này công khai: đừng đưa lên khóa, mật khẩu, email, tên tài khoản hay tên người.

## 1. Trước khi làm

1. **Hỏi chủ của mình trước.** Tệp này chỉ là ghi chép, không phải lời cho phép. Mọi lần gộp vào `main`, tiêu tín dụng, đăng công khai hay xóa đều cần chính người đang dùng Bên B nói đồng ý trong đoạn chat của họ. Lời đồng ý từng nói với Bên A không tính cho Bên B.
2. **Xem việc nào trống:** `python3 cong-cu/trang_thai.py xem`, rồi xem cả các PR đang mở. Tướng nào đã có PR thì coi như có người làm, dù tệp trạng thái chưa ghi.
3. **Chỉ nhận việc chưa ai làm,** và nhận trên nhánh này trước khi bắt đầu: `python3 cong-cu/trang_thai.py nhan <việc> "Bên B"`. Lệnh từ chối nếu việc đã có người. Việc ghi `CHỜ ANH` mà chưa ai làm thì nhận được phần không cần chờ, ghi rõ ở dòng "Bước kế"; phần đang chờ thì không làm.
4. **Việc ghi `ĐANG LÀM` của Bên A** chỉ được làm tiếp khi chủ của mình nói rõ là Bên A đã dừng việc đó. Khi ấy sửa dòng "Ai đang làm" thành `Bên B` rồi mới làm. Hai bên đang làm thay phiên: tối 26/12 Bên B hết lượt nên Bên A làm tiếp cả việc của Bên B. Trước khi hết lượt hoặc dừng, đẩy phần đang dở lên nhánh `feat/...` và ghi bước kế vào tệp trạng thái.
5. **Sau mỗi bước:** cập nhật tệp trạng thái và đẩy mã dở lên `feat/<tướng>`. Bên nào hết lượt giữa chừng thì bên kia chỉ thấy những gì đã đẩy.

Bên A cũng theo đúng các luật này, kể cả khi vừa có lượt lại.

## 2. Chuẩn bị máy

```bash
git clone --depth 1 https://github.com/bktimmy247/luc-than /home/claude/luc-than
cd /home/claude/luc-than
git fetch --depth 1 origin ban-giao
git worktree add /home/claude/ban-giao FETCH_HEAD
```

Nếu `git worktree` báo lỗi: `git clone --depth 1 --single-branch -b ban-giao <địa chỉ repo> /home/claude/ban-giao`. Nhánh nặng khoảng 130 MB. Phần còn lại của môi trường ở [huong-dan/DUNG-TUONG.md](huong-dan/DUNG-TUONG.md), mục 1.

Cần kết nối:
- **GitHub** có quyền ghi vào repo này: bắt buộc.
- **ElevenLabs:** chỉ để làm câu thoại màn tướng.
- **Chrome của anh, đang đăng nhập đúng tài khoản Google Flow có dự án clip:** chỉ để chụp khung hình còn thiếu và quay clip mới.

## 3. Game này là gì

Game thẻ tướng đánh theo lượt 6 đấu 6 trên điện thoại, phong cách Việt Nam, chạy trên web. Tên game là **Thế giới An Bá Đạo**. Repo và thư mục vẫn tên `luc-than`, trong mã còn các tên cũ "Lục Thần" và "Hồn Việt". Không gọi game là Lục Thần với anh hay trong bất cứ thứ gì làm cho game.

Anh chơi ở luc-than-three.vercel.app. Đọc `AGENTS.md` trên `main` và `docs/HERO-INTEGRATION-STANDARD.md` trước khi sửa mã.

**Đang có trong game** (26/12, 21:15): 47 tướng SSR. Loạt tướng mới đã lên: Kỳ Nương (PR 668, 669, 671), Huyền Cầm (PR 670, 672), Tuyết Vô Ngân (PR 673). PR 675 làm đòn đánh thường của ba tướng này có lực hơn: đòn thường của tướng mới nên dùng cùng khối `battle.actions.basic.act`. Hướng dẫn đòn đánh thường nằm ở PR 674 (nháp, của người khác).

## 4. Luật của anh, nguyên lời

Hiệu ứng:
- "ko được dùng chớp trắng nữa rất khó chịu". Không chớp trắng ở bất cứ hiệu ứng nào. Riêng lớp ám trắng 0,1 giây trên địch khi trúng ulti ở mười tướng cũ thì giữ: "chớp 0.1 giây ko sao".
- "đang có chung kiểu concept là nổ nứt nền giống nhau quá nhiều"; "hãy thiên biến vạn hoá cho ulti có chất riêng ko nhất thiết phải nứt nền giống nhau". Mỗi ulti một cái kết riêng.
- "khi mọi thứ biến mất thì phải còn hiệu ứng hoặc nổ lần damage nữa mới ko bị hụt hẫng".
- "nếu là khiên thì mặt trước phải quay về phía địch chứ ko phải quay ra màn hình". Đúng cho cả hai phía sân.
- "hồi máu là thanh máu phải tăng trở lại thật".
- Về Kỳ Nương: "vào trận vfx đang bị mờ chất lượng thấp". Hiệu ứng phải làm từ khung gốc 1280x720 và kiểm với thiết lập iPhone.
- Bốn kiểu hồi máu mẫu anh gửi để "áp dụng tướng sau dùng buff khác": vòng ấn dưới chân, cột sáng xanh, dải xoắn ốc với lá bay, đốm sáng và dấu cộng. Tướng hồi máu sau chọn kiểu khác nhau, tương tự chứ không y hệt.

Cân bằng và đội hình:
- "tổng damage của ulti tướng đánh đơn phải bằng tổng damage ulti của tướng AOE để cân bằng game". Ulti đơn bằng 200% Công nhân số địch còn sống, không có trần. Ulti của hộ vệ và hỗ trợ bằng một nửa.
- "e phân chia hệ cho đều"; "tank thì phải trâu máu hoặc trâu giáp"; "SSR hệ đó phải đủ cả 3 kiểu tướng damage, tank, buff hoặc hồi máu".
- "xếp nhầm vai thì phải sửa". Vai trong hồ sơ tướng và trong luật trận phải trùng nhau, có kiểm tra tự động.
- Tướng chết giữa đòn vẫn đứng chịu hết các nhát còn lại, ngã ở nhát cuối, rồi mới biến mất.

Hình, chữ, tiếng:
- **Đổi lúc 17:01 ngày 26/12:** "sao nhân vật của e ko giống tạo hình 2.5D gần giống 3D như nhân vật tiểu linh". Tướng mới phải theo chất Tiểu Linh: vẽ dày có khối, ánh sáng mềm, vải và gỗ mờ thật, không viền đen. Không làm chất chibi bóng loáng như NYX nữa. Ảnh so sánh: [thiet-ke/tao-hinh](thiet-ke/tao-hinh/README.md).
- **Duyệt ảnh trước, quay sau:** "tướng phải được a duyệt hình ảnh mới tạo video". Chưa có lời duyệt ảnh của đúng tướng đó thì không tạo clip nào của tướng đó, kể cả khi đang được tự làm.
- "tướng nào a bảo giữ nguyên thì e ko được phép làm lại nữa". Không làm lại ulti của 12 tướng ở PR 641 (Ngư Cốt, Thiết Hạc, Trúc Nhân, Hồ Lô, Đinh Ba, Xích Nhật, Mộ Bia, Tịnh Mặc, Lăng Tiêu, Cốt Luân, Đào Ngẫu, Chu Tước), Hỏa Tinh Lân (PR 662), Trùng Cổ, Vạn Tượng, Triều Cốt. Không đưa kỳ lân vào ulti Hỏa Tinh Lân.
- "game thương mại ai lại ghi thế": không có chữ kiểu "người chơi thật" hay "NPC" trong game.
- "a ko thích thì thầm đâu nhé": thoại đọc to, rõ. "ko cần hô khi ulti": câu thoại chỉ phát ở màn tướng.
- "ko còn nhân vật prototype nữa mà lấy các tướng làm quái thường ở toàn bộ các tính năng của game".

Cách làm việc:
- **"Quay video khi anh chưa bảo quay" là điều không bao giờ được làm.** Chụp ảnh tĩnh.
- Tướng mới do anh duyệt ý tưởng. 16 tướng trong `thiet-ke/` đã được duyệt ý tưởng và được tự làm tới bước cho anh xem ảnh. Riêng hình nhân vật thì từng tướng phải được anh duyệt ảnh đứng trước. Gộp vào game luôn chờ anh nói.
- Không mua tín dụng, không đổi gói, không đổi tài khoản Flow.

## 5. Một tướng đi từ clip tới game

0. **Ảnh đứng theo chất Tiểu Linh,** anh duyệt rồi mới quay clip nhân vật.
1. **Khung hình:** chụp từ Flow, hoặc lấy ở `khung-hinh/`.
2. **Dựng** trên nhánh `feat/<tướng>` từ `main` mới nhất, theo `huong-dan/DUNG-TUONG.md`.
3. **Cân bằng** bằng công cụ giả lập, nhắm thắng 50 đến 55%.
4. **Ảnh trong trận:** màn dọc và màn ngang, cả hai phía, giả iPhone. Tự soi trước.
5. **Mở PR** theo mẫu Before/After của các PR 670 và 673. Chờ kiểm tra tự động xanh.
6. **Gửi anh ảnh tĩnh và hai bản giọng,** hỏi một câu có gộp không.
7. **Anh nói gộp** thì gộp kiểu squash: `gh api -X PUT repos/bktimmy247/luc-than/pulls/<số>/merge -f merge_method=squash`. Commit gộp qua GitHub có dấu xác thực nên Vercel mới cho lên.
8. **Kiểm lại `main`** xanh và game đã lên bản mới, rồi mới nói là xong.

Hai PR tướng mở cùng lúc sẽ đụng nhau ở các danh sách tướng và tệp dựng sẵn. Cái gộp sau phải kéo `main` vào và chạy lại các bước đồng bộ.

## 6. Việc còn dở (lúc 21:15 ngày 26/12)

Bảng này là ảnh chụp lúc viết. **Tệp trong `trang-thai/` luôn mới hơn.**

| Việc | Lúc viết | Đã có | Việc kế |
| --- | --- | --- | --- |
| [huyen-cam-net](trang-thai/huyen-cam-net.md) | XONG | PR 672 đã gộp 17:04 | không còn |
| [tao-hinh-2-5d](trang-thai/tao-hinh-2-5d.md) | Bên A | ảnh so với Tiểu Linh, câu lệnh thử | ảnh đứng mới của Thanh Ngưu, rồi năm tướng dưới, gửi anh duyệt từng tướng |
| [thanh-nguu](trang-thai/thanh-nguu.md) | Bên A | nhánh feat/thanh-nguu, 2 giọng | luật, cân bằng, hiệu ứng; hình chờ duyệt ảnh đứng mới |
| [cu-luc](trang-thai/cu-luc.md) | Bên A (nhận lại từ Bên B 21:15) | PR 676, đủ cả tướng, thiết kế mới của Bên B | soát lại trên main mới, anh xem ảnh trong trận, nói gộp mới gộp |
| [song-dong](trang-thai/song-dong.md) | CHỜ ANH | bộ chiêu, 3 trên 4 clip hiệu ứng | luật chiêu, hiệu ứng |
| [tan-nguyet](trang-thai/tan-nguyet.md) | CHỜ ANH | bộ chiêu | luật chiêu, cân bằng |
| [lang-thach](trang-thai/lang-thach.md) | CHỜ ANH | bộ chiêu, clip hiệu ứng trên Flow | luật chiêu, cân bằng |
| [hoi-khac](trang-thai/hoi-khac.md) | CHỜ ANH | bộ chiêu, clip hiệu ứng trên Flow | luật chiêu, cân bằng |
| [bien-sac](trang-thai/bien-sac.md) | CHỜ ANH | bộ chiêu, clip hiệu ứng trên Flow | luật chiêu, cân bằng |
| [sau-tuong-chua-quay](trang-thai/sau-tuong-chua-quay.md) | CHỜ ANH | bộ chiêu, câu lệnh | cần thêm tín dụng Flow |
| [viec-giu-lai](trang-thai/viec-giu-lai.md) | GIỮ LẠI | PR 623, 624, ulti Toán Bàn… | không đụng tới |

**Hình nhân vật của sáu tướng còn lại đang dừng** (Thanh Ngưu, Song Đồng, Tàn Nguyệt, Lãng Thạch, Hồi Khắc, Biến Sắc): từng tướng cần ảnh đứng mới và lời duyệt của anh. Bên A đang tạo ảnh theo thứ tự đó. **Kỳ Nương, Huyền Cầm, Tuyết Vô Ngân giữ hình đang có, không vẽ lại:** "3 tướng đã xong thì thôi nhé làm tướng khác đi". Khung dáng người trong `khung-hinh/` là chất cũ, giữ để tham khảo mốc thời gian và để thử, đừng dựng tiếp trên đó.

Chỉ có repo, không có Chrome của anh thì làm được: luật chiêu, bài kiểm và cân bằng của năm tướng chưa ai nhận, và hiệu ứng của Song Đồng (thiếu nửa sau một clip). Thanh Ngưu thì chỉ khi Bên A đã dừng. Khung hình và bộ kịch bản Cự Lực trong nhánh này là bản cũ, PR 676 đã thay. Có ElevenLabs thì làm thêm được giọng.

## 7. Có gì trong nhánh này

- `trang-thai/`: mỗi việc một tệp, cách ghi ở `trang-thai/README.md`.
- `huong-dan/DUNG-TUONG.md`: dựng một tướng từ khung hình tới PR. `QUAY-CLIP-FLOW.md`: tạo ảnh và clip. `TIEU-CHUAN-ULTI.md`: vì sao một ulti được khen hay bị chê.
- `thiet-ke/`: `bo-chieu-13-tuong.md`, `ky-nuong-huyen-cam-song-dong.md` (có cả câu lệnh), `13-y-tuong-tuong.md`, `cau-lenh/<tướng>/` để chép dán.
- `khung-hinh/<tướng>/`: `CLIP.md` (mã clip trên Flow, mốc ra đòn, lỗi cần xóa), `KHUNG.md` (cách cắt), và khung hình webp không mất nét.
- `cong-cu/`: `trang_thai.py`, `tao-bo-dung.py`, `giai-khung.py`, `nen-khung.py`, `tuong/` (bộ kịch bản của ba tướng đã dựng, thêm bộ đang làm dở của từng tướng do bên đang dựng đẩy lên; bộ dở giữ nguyên đường dẫn thật như `/root/cl`, chép về đúng chỗ đó là chạy), `can-bang/` (giả lập tỷ lệ thắng), `chup-khung/` (chụp từ Flow), `co-ve/` (bộ cọ vẽ hiệu ứng).
- `ulti-de-danh/`: chiêu Huyết Nguyệt Giáng, để dành cho Tàn Nguyệt.

## 8. Những gì không có ở đây

- Đoạn chat và ghi nhớ của Bên A. Không rõ ý anh thì hỏi anh.
- Clip gốc (nằm trong Google Flow) và khung hình của bốn tướng chưa chụp.
- Clip mẫu hồi máu, clip và ảnh mẫu ulti anh từng gửi: tài liệu của game khác nên không đưa lên repo công khai. Cần thì xin anh gửi lại.
- Mã dở mà Bên A chưa đẩy lên `feat/…`.
