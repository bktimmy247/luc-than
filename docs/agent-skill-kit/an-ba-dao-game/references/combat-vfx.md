# Tướng, combat, VFX và SFX

> Cập nhật 27/12/2026. Hai chỗ dưới đây đã đổi theo luật mới của chủ game, xem [owner-rules.md](owner-rules.md):
> - "Chibi 2D cùng thế giới" → tướng mới theo chất 2.5D, khối dày, chất liệu lì, so với tướng mới đang có trong game.
> - "Video before/after", "xem video trận thật" → mặc định dùng ảnh tĩnh chụp trong trận; chỉ quay video khi chủ game bảo.
>
> Cách làm từng bước: [ulti-vfx.md](ulti-vfx.md), [new-hero.md](new-hero.md), [capture-review.md](capture-review.md).

## Đọc tài liệu repo hiện hành
- docs/HERO-INTEGRATION-STANDARD.md
- docs/GLM-HERO-VFX-SFX-GUIDE.md
- docs/ULTI-VFX-GUIDE.md, docs/VFX-HUONG-DAN-CHI-TIET.md
- docs/ROSTER-PORTRAIT-STANDARD.md, docs/COMBAT-HIT-FEEDBACK-STANDARD.md
Xem mẫu gốc và các PR thực tế. Quy cách repo là nguồn chính, không tự đổi thời lượng/skill đã duyệt.

## Art và kỹ thuật
- Chibi 2D cùng thế giới, silhouette đặc trưng, vũ khí đủ lưỡi/chuôi đúng hướng, pivot chân nhất quán; không bóp méo. Giữ asset authored đã duyệt; không copy nhận diện game khác.
- Dữ liệu tướng tại assets/characters/<slug>/hero.json theo chuẩn. Không vá registry riêng, không regex cắm tay, không tạo cache atlas riêng. Dùng cache/renderer game, ngân sách asset theo HERO standard, hash filename, hero doctor.
- Mỗi ulti có signature, bốn nhịp: gồng → phóng → cao trào → dư âm. Dùng 2D canvas và cinematic/feel đã có; phối lớp foreground/background đúng pha, vệt chém sắc, màu hệ, hitstop/camera có chủ đích. Không chớp trắng toàn màn, không spam particle.
- Một concept có thể là phân thân của chính tướng lao qua lại mục tiêu, nhiều nhát chém theo đợt, tàn ảnh, kết thúc X; chỉ đề xuất nếu hợp tướng/skill và được duyệt. Không thêm damage hay đổi timing chỉ vì hình ảnh.
- Damage đúng từng hit theo combat contract; không nhân đôi/gom sai. Bóng oval bám chân; ẩn khi tướng biến mất theo authored.
- SFX original hoặc asset đã được phép dùng, nhịp hit marker chuẩn: whoosh, hit, âm đặc trưng, đuôi. Nhạc nền/SFX không lấn nhau, mute/volume hoạt động; Safari/iOS autoplay hạn chế, không hứa nếu chưa kiểm.
- VFX chỉ báo đẹp khi xem video trận thật, không chỉ storyboard. Tập trung fidelity và nhịp phản hồi, không thay combat scheduler.

## Kiểm từng tướng
Player/enemy, idle/run/basic/skill/ultimate/hit/death và Victory Run→Idle/Defeat Fall; hướng sprite, hit marker, avatar, bóng chân, âm thanh, preload, fps/memory, camera, speed theo contract. Video before/after từ game đầy đủ. Nêu trạng thái chưa test. Tách PR art/timing/economy nếu độc lập. Không placeholder để báo hoàn tất.
