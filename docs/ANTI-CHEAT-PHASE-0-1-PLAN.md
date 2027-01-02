# Kế hoạch thực thi chống gian lận: giai đoạn 0 và 1

Ngày viết: 15/12/2026. Viết trên main commit `4fd30919`.
Kế hoạch tổng (đọc trước để hiểu vì sao): Claude Doc "Luc-than: kế hoạch máy chủ kiểm tra trận và chống hack" mà chủ dự án đã có.

Tài liệu này dành cho agent nhận việc. Mỗi việc ghi: mục tiêu, file cần sửa, cách làm, test cần thêm, tiêu chí xong. Làm theo đúng thứ tự trong mục "Thứ tự làm". Số dòng là gợi ý tại commit trên, hãy tìm lại bằng tên hàm.

## Bối cảnh ngắn

- luc-than có PvP, bảng xếp hạng và sẽ có nạp tiền thật. Hiện bản lưu, chỉ số đội, lực chiến, mã quà, loa hệ thống đều do máy khách quyết.
- Giai đoạn 0: đo và chứng minh trận đấu có tất định không, đo chi phí chạy lại, liệt kê thao tác tay, và chặn trận QA ăn thưởng.
- Giai đoạn 1: vá các lỗ rẻ ở máy chủ: mã quà, loa hệ thống, bản lưu vô lý, bảng xếp hạng.
- Hai giai đoạn này KHÔNG làm máy chủ chạy lại trận, KHÔNG chuyển kinh tế về máy chủ, KHÔNG làm nạp tiền. Đó là giai đoạn 2 trở đi, chờ chủ dự án quyết.

## Quy tắc bắt buộc cho agent

1. Đọc `AGENTS.md` trước. Mỗi PR phải được chủ dự án duyệt trên GitHub mới được gộp. Không tự gộp, không tự bật auto-merge.
2. Mỗi việc (hoặc nhóm việc ghi trong "Thứ tự làm") là một nhánh và một PR riêng, tách từ main mới nhất. PR nhỏ, dễ duyệt.
3. Giữ nguyên tính năng đang có. Không xoá màn hình, không đổi giao diện ngoài phần nêu ở đây.
4. Chủ dự án hay thử QA trên bản chạy thật và trên iPhone bằng `?qaGod=1`, `?qaUlti=1`, `?qaBoss=1`, `?qa=unlock-all`. KHÔNG tắt các cờ này. Cách vá là "trận QA không ăn thưởng" (việc 0.4).
5. Không thêm gói npm mới nếu chưa hỏi chủ dự án. Dùng `node:test`, `node:crypto`, `node:vm` sẵn có.
6. Mọi văn bản người chơi thấy viết bằng tiếng Việt có dấu, giọng giống các thông báo sẵn có.
7. Không đổi định dạng bản lưu theo kiểu làm hỏng bản lưu cũ. Bản lưu cũ của người chơi thật phải tải được sau mọi thay đổi.
8. CI ở `.github/workflows/ci.yml` chạy `npm install`, `npm run build`, test `node --test --test-concurrency=1 tests/*.test.mjs` rồi QA trình duyệt. Nhiều test đọc `dist/`, nên chạy build trước khi chạy test ở máy. Bước "re-enter battle" trên main đã đỏ từ trước, không phải do việc của bạn; ghi chú điều đó trong PR nếu gặp.
9. `AGENTS.md` nói đẩy bằng `scripts/tools/verified-push.mjs` để Vercel tạo bản xem trước. Nếu môi trường của bạn không chạy được script đó (cần GraphQL), đẩy bằng `git push` thường và ghi trong PR rằng bản xem trước Vercel có thể chưa có.

## Giai đoạn 0: đo và chứng minh

### Việc 0.1: Kiểm tra tất định của trận thật

Mục tiêu: biết chắc cùng đội hình + cùng hạt giống thì `battle.html` cho ra cùng kết quả, và trận chơi bình thường cho ra cùng kết quả với trận bấm "bỏ qua". Đây là điều kiện để giai đoạn 2-3 làm máy chủ kiểm trận.

Tạo mới:
- `scripts/qa-battle-determinism.mjs`
- `.github/workflows/battle-determinism.yml` (chỉ chạy bằng `workflow_dispatch` và khi chính 2 file này đổi, KHÔNG chặn PR khác)

Dùng lại:
- `startBrowser()` trong `scripts/qa-battle-readiness-browser.mjs` (Chromium qua CDP, phục vụ `dist/`, biến `CHROME_PATH`).
- Cách nhúng `battle.html` trong iframe với `dataset.config` và nhận message kết quả như `scripts/qa-instant-skip.mjs`.
- Hạt giống: battle.html lấy `combatSeed` từ cấu hình nhúng (`__hvCombatSessionOptions3qAdapter`: `seed = EMBED_CONFIG.combatSeed ?? seed ?? battleId ?? state.battleId`).
- Bỏ qua trận: `__hvRequestBattleSkip` / nút `#embeddedSkipButton` (chế độ `state.instantSkip`: chỉ bỏ chờ hoạt ảnh, luật vẫn chạy).
- Nhật ký: `window.__HV_COMBAT_LAST_REPLAY` (gán từ `core.serializeReplay(session)`, khoảng dòng 15060 của battle.html).

Cách làm:
1. Lấy 12 tướng đầu tiên theo tên thư mục đã sắp xếp trong `assets/characters/*/hero.json`, dựng 2 đội 6v6 (chỉ số nhân hệ số như game, cấp 30, 3 sao, giống cách `poolHeroToBattle` trong index.html). Đội cố định để so được giữa các lần chạy.
2. Chạy 4 trận, mỗi trận một trang mới:
   - A1: hạt giống `det-seed-A`, bấm bỏ qua ngay khi vào trận.
   - A2: giống A1.
   - B: hạt giống `det-seed-B`, bỏ qua.
   - A3: hạt giống `det-seed-A`, KHÔNG bỏ qua, tốc độ x3, giới hạn 420 giây.
3. Trước khi trang chạy, cài bộ đếm `Math.random` bằng `Page.addScriptToEvaluateOnNewDocument`: đếm số lần gọi trong lúc đang đánh, gom theo vị trí gọi (dòng đầu của stack). Mục đích: tìm chỗ luật trận còn dùng `Math.random` thay vì RNG có hạt giống.
4. Mỗi trận ghi: người thắng, số hiệp, số hành động, HP từng tướng lúc kết thúc, `outcomeHash` (sha256 của các thứ trên), `replayHash` (sha256 của `__HV_COMBAT_LAST_REPLAY`), thời gian chạy (ms), thống kê `Math.random`.
5. Ghi `evidence/determinism/report.json` và in tóm tắt. Kết luận gồm: `sameSeedSameOutcome` (A1 = A2), `sameSeedSameReplay`, `otherSeedDiffers` (A1 khác B, chỉ để chắc hạt giống có tác dụng), `playedMatchesSkip` (A1 = A3), `skipMs`, `mathRandomDuringBattle`.
6. Script chỉ báo cáo, exit 0 kể cả khi không tất định (chỉ exit khác 0 khi script hỏng). Workflow tải `report.json` lên làm artifact `battle-determinism`.

Ghi chú: em (Claude) đã viết thử một bản đúng mô tả trên ở commit `273d6b06` (nhánh `claude/project-thread-56d5qw`, sau đó đã gỡ khỏi nhánh). Nếu còn truy cập được commit đó trên GitHub thì dùng làm điểm khởi đầu, nhưng phải tự chạy lại và sửa nếu sai.

Kết quả lần chạy thử đó (GitHub Actions run 49577473870, 15/12/2026, Chromium không giao diện trên máy chạy CI):

| Trận | Người thắng | Hiệp | Hành động | outcomeHash | replayHash | Thời gian |
|---|---|---|---|---|---|---|
| A1 bỏ qua, hạt giống A | enemy | 10 | 98 | 4dbe9dc8… | f9477e92… | 5,1 giây |
| A2 bỏ qua, hạt giống A | enemy | 10 | 98 | 4dbe9dc8… | f9477e92… | 5,2 giây |
| B bỏ qua, hạt giống B | enemy | 10 | 93 | c6cd0ca0… | 48666543… | 5,2 giây |
| A3 chơi x3, hạt giống A | enemy | 10 | 98 | 4dbe9dc8… | f9477e92… | 327 giây |

- Cùng hạt giống cho cùng kết quả và cùng replay, kể cả giữa bỏ qua và chơi thật. Hạt giống khác cho trận khác.
- `Math.random` trong trận chỉ được gọi ở `authoredPouncePuff` và `authoredPounceEmbers` (battle.html khoảng dòng 7038-7046, bản gốc ở `src/runtime/authored-hero.js`), là hạt bụi/tàn lửa hiển thị, không ảnh hưởng luật.
- 5,1 giây là cả thời gian nạp trang, chưa tách được thời gian chạy luật.

Việc còn phải làm ở 0.1 vì lần thử trên chưa đủ:
1. Mới thử MỘT cặp đội cố định (12 tướng đầu theo tên). Phải mở rộng để mọi tướng trong `assets/characters/` đều ra trận ít nhất một lần, cả hai phe (xoay vòng đội), và thêm vài hạt giống. Báo tướng nào làm lệch.
2. Trường `replayActions` và `ruleRng` trong báo cáo ra `null`, nghĩa là script đọc sai tên trường của `__HV_COMBAT_LAST_REPLAY`. Đọc `core.serializeReplay` để lấy đúng số hành động và số lần gọi RNG luật, và kiểm replay có nội dung thật chứ không phải object rỗng.
3. Thêm một ca có thao tác tay (chọn mục tiêu, tắt tự động) sau khi có danh sách ở việc 0.3, để biết thao tác tay có làm lệch không.

Tiêu chí xong:
- Workflow chạy xanh trên GitHub Actions, có artifact `report.json`.
- Mô tả PR dán bảng kết quả 4 trận và danh sách vị trí gọi `Math.random` trong trận (nếu có).
- Nếu `sameSeedSameOutcome` hoặc `playedMatchesSkip` sai: KHÔNG tự sửa luật trận trong PR này. Mở issue liệt kê từng nguồn lệch (vị trí `Math.random`, `Date.now`, `performance.now`, thứ tự phụ thuộc thời gian hoạt ảnh...) để chủ dự án quyết.

### Việc 0.2: Đo chi phí chạy lại trận

Mục tiêu: biết một trận đầy đủ mất bao lâu khi chạy không giao diện, để quyết giai đoạn 2 (tách lõi trận hay chạy battle.html không giao diện trên máy chủ).

Cách làm: mở rộng script 0.1 (không cần file mới):
- Chạy thêm trận bỏ qua với 3 cấu hình: 6v6 thường, 6v6 boss (dùng mục tiêu boss sẵn có của chế độ thử thách nếu có), và trận dài nhất có thể (hai đội cùng thủ, 15 hiệp).
- Mỗi cấu hình chạy 5 lần, ghi trung vị và lớn nhất của: thời gian nạp trang, thời gian từ lúc vào trận tới lúc có kết quả (tách riêng hai số này; lần thử ở 0.1 gộp chung thành khoảng 5 giây), số hành động, bộ nhớ heap JS (`Runtime.getHeapUsage` qua CDP).

Tiêu chí xong: bảng số trong `report.json` và trong mô tả PR. Không cần ngưỡng đạt/không đạt.

### Việc 0.3: Liệt kê thao tác tay trong trận

Mục tiêu: biết người chơi có thể tác động gì vào trận ngoài đội hình và hạt giống. Đây là danh sách "input" mà giai đoạn 3 phải ghi lại và kiểm.

Cách làm: đọc battle.html và ghi vào file mới `docs/BATTLE-MANUAL-INPUTS.md` một bảng: thao tác, hàm xử lý, ảnh hưởng tới luật hay chỉ hiển thị, đã được ghi vào replay chưa. Điểm bắt đầu:
- `selectTarget(unitId)` (khoảng dòng 11377), `toggleAuto()` (khoảng 15189), `state.auto`.
- Mọi `addEventListener('click' | 'pointerdown')` trong battle.html (khoảng 30 chỗ), lọc ra cái nào đổi luật trận.
- Chiêu cuối bấm tay, lệnh chiến thuật, tài nguyên chiến trường, tốc độ trận, bỏ qua.
- Message từ trang chủ (index.html) gửi vào iframe trận trong lúc đánh.

Tiêu chí xong: file markdown có bảng đầy đủ, mỗi dòng có tên hàm và số dòng. Không sửa code.

### Việc 0.4: Trận QA không ăn thưởng

Mục tiêu: `?qaGod=1` (tướng mình không chết) và `?qaUlti=1` vẫn dùng được để thử, nhưng trận có các cờ này không cộng thưởng, không tính tiến trình, không lưu.

Hiện trạng:
- battle.html đọc `QA_FLAGS` (khoảng dòng 11206) từ `location.search`, `sessionStorage` `hvQaQuery` / `hvQaFlags`, và query của trang cha. KHÔNG bị chặn trên bản chạy thật (khác với `allowQa` trong index.html, dòng 7078, chỉ bật ở localhost hoặc `window.__HV_QA__`).
- Lưu ý: chú thích trong code nói `qaGod` cần đi kèm `qaBoss`, nhưng thực tế `qaGod=1` một mình đã có tác dụng (`qaGodHold`).
- Kết quả trận gửi về trang chủ qua `publishBattleResult` (khoảng dòng 15126), trang chủ xử lý ở `finishIntegratedBattle(payload)` (index.html khoảng dòng 7357). Đường quay về trên iOS (`consumeBattleReturn`) cũng gọi `finishIntegratedBattle`.

Cách làm:
1. battle.html, trong `publishBattleResult`, thêm vào payload ngay sau `winner: state.result,`:
   ```js
   qa: (typeof QA_FLAGS === 'object' && QA_FLAGS && (QA_FLAGS.god || QA_FLAGS.ulti))
     ? { god: !!QA_FLAGS.god, ulti: !!QA_FLAGS.ulti, boss: !!QA_FLAGS.boss }
     : null,
   ```
   Phải có `typeof` vì `tests/result-settlement-regression.test.mjs` chạy `publishBattleResult` trong `vm` không có `QA_FLAGS`.
2. index.html, `finishIntegratedBattle(payload)`: ngay sau đoạn kiểm phiên trận, nếu `payload.qa && (payload.qa.god || payload.qa.ulti)` thì dọn trận như đường thoát bình thường (`activeBattle = null`, `S.onBattleEnd = null`, `S.phase = "over"`, `ST.mode = null`, `closeOverlay()`, `navTo("campaign")`), hiện `toast("Trận thử QA (qaGod/qaUlti): không tính thưởng và tiến trình.")` và `return true`. Không gọi `settle`, `onEnd`, `applyLegacyMetaWinHooks`, `persist`.
3. Trong trận, khi `QA_FLAGS.god || QA_FLAGS.ulti`, hiện một nhãn nhỏ "QA" ở góc màn hình để người thử biết trận này không tính. Vì cờ lưu trong `sessionStorage`, người thử có thể quên; nhãn giúp tránh "chơi thật mà không được thưởng".
4. Không đổi `qaBoss` một mình (không làm mạnh phe mình).

Test thêm: `tests/qa-cheat-no-reward.test.mjs`
- Dùng `node:vm` trích hàm `finishIntegratedBattle` từ index.html (cắt từ `  function finishIntegratedBattle(payload) {` tới `\n  function abortIntegratedBattle`), giả lập các biến nó dùng.
- 4 ca: payload `qa.god` → không settle, không onEnd, không persist, có toast; `qa.ulti` → như trên; payload không có `qa` → settle bình thường; `qa: null` → bình thường.
- Một ca kiểm `publishBattleResult` có trường `qa` khi `QA_FLAGS.god` và `null` khi không có cờ (có thể mở rộng `tests/result-settlement-regression.test.mjs`).

Tiêu chí xong: test mới qua; toàn bộ test cũ qua; tự thử ở máy với `?qaGod=1` thấy nhãn QA, thắng trận không nhận vàng/kinh nghiệm, không qua màn; bỏ cờ thì nhận thưởng bình thường. Ghi rõ trong PR: đây chỉ là chặn ở máy khách, người sửa code vẫn vượt được; chặn thật cần giai đoạn 3.

## Giai đoạn 1: vá rẻ ở máy chủ

Nền chung: máy chủ ở `src/server/app.mjs` (`createApp`), kho dữ liệu `src/server/store.mjs` có 3 bản: `createMemoryStore`, `createFileStore` (bọc memory store và ghi ra file), `createPostgresStore` (Neon, tạo bảng bằng `CREATE TABLE IF NOT EXISTS`). Mọi thay đổi kho phải có ở cả 3 bản. Test máy chủ mẫu: `tests/gift-api.test.mjs`, `tests/save-contract.test.mjs`, `tests/auth-api.test.mjs` (dùng `createApp` với `createMemoryStore`, `SECRET`, `now`). Các test này không cần build.

### Việc 1.1: Mã quà ghi nhận trên máy chủ

Hiện trạng:
- `POST /api/gift` (app.mjs khoảng dòng 395) chỉ trả phần thưởng xem trước, chạy TRƯỚC `const user = await currentUser(ctx)`, không biết ai nhận. Máy khách tự cộng và tự ghi `P.codes`. Xoá `P.codes` là nhận lại được.
- Mã nằm sẵn ở máy khách: `GIFTCODES` (index.html dòng 2434) + `redeemCode` (dòng 2440), `EXTRA` trong `src/ui/profile-runtime.js`. Danh mục máy chủ: `src/domain/profile/gift-codes.mjs` (`EXTRA_GIFTCODES`, `loadGiftCatalog` gộp `gift-catalog.json`, `gift-codes.json` ở gốc repo và biến môi trường).
- Luồng máy khách `redeem()` trong `src/ui/profile-runtime.js` (khoảng dòng 153): kiểm `P.codes` → `redeemCode` của index.html → `EXTRA` → `fetch('/api/gift')` không kèm đăng nhập → `applyGift`.

Cách làm, máy chủ:
1. Thêm vào cả 3 store: `async claimGiftCode(userId, codeKey)` trả `true` nếu lần đầu, `false` nếu đã nhận. Memory/file: `Map<userId, Set<code>>`, file store phải lưu vào snapshot (thêm khoá `giftClaims` vào `snapshot()` và phần nạp lại, bản file cũ không có khoá này vẫn đọc được). Postgres:
   ```sql
   CREATE TABLE IF NOT EXISTS hv_gift_claims (
     user_id TEXT NOT NULL,
     code TEXT NOT NULL,
     claimed_at BIGINT NOT NULL,
     PRIMARY KEY (user_id, code)
   );
   INSERT INTO hv_gift_claims (user_id, code, claimed_at) VALUES ($1, $2, $3)
   ON CONFLICT DO NOTHING RETURNING code;
   ```
   Có dòng trả về là lần đầu. Thêm `async listGiftClaims(userId)` để máy khách đồng bộ.
2. `POST /api/gift`: kiểm mã như cũ. Sau đó đọc người dùng (chuyển đoạn này xuống sau `currentUser`, hoặc gọi `currentUser(ctx)` riêng trong nhánh này).
   - Có đăng nhập: gọi `claimGiftCode`. Đã nhận → `409 { code: 'GIFT_ALREADY_CLAIMED', error: 'Mã này đã nhận rồi.' }`. Lần đầu → trả phần thưởng như cũ thêm `recorded: true`.
   - Không đăng nhập (khách): giữ hành vi cũ, thêm `recorded: false`.
3. `GET /api/gift/claims` (cần đăng nhập): trả danh sách mã đã nhận.

Cách làm, máy khách (`src/ui/profile-runtime.js` `redeem()`):
1. Khi `netOnline()` (index.html dòng 6583) đúng: gọi máy chủ TRƯỚC qua `api('/api/gift','POST',{code})` (hàm `api` dòng 6584 đã gắn token). 409 → báo "Mã này đã nhận rồi." và thêm mã vào `P.codes`. Lỗi mạng → báo "Không đổi mã được. Thử lại." và KHÔNG rơi về mã cục bộ (đóng an toàn).
2. Chỉ khi chưa đăng nhập mới dùng `redeemCode` / `EXTRA` cục bộ như cũ.
3. Sau khi đăng nhập và tải bản lưu, gọi `GET /api/gift/claims` và hợp nhất vào `P.codes`.
4. Mã chỉ có ở máy khách: chuyển hết mã trong `GIFTCODES` (index.html) và `EXTRA` (profile-runtime.js) vào danh mục máy chủ nếu chưa có (so với `EXTRA_GIFTCODES`). Không xoá khỏi máy khách trong PR này (khách chưa đăng nhập vẫn dùng); chỉ ghi chú TODO trong `docs/GIFT-CODES.md`.

Test thêm (mở rộng `tests/gift-api.test.mjs`):
- Đăng nhập, đổi mã lần 1 → 200 `recorded: true`; lần 2 → 409 `GIFT_ALREADY_CLAIMED`.
- Hai người dùng khác nhau cùng mã → cả hai 200.
- Khách không đăng nhập → 200 `recorded: false`, không ghi gì.
- Mã sai → 400 như cũ.
- `GET /api/gift/claims` trả đúng danh sách; không đăng nhập → 401.
- File store: ghi, tạo lại store từ cùng file, mã vẫn được ghi nhận.
- Test cho Postgres chỉ cần kiểm câu SQL tạo bảng có trong mã nguồn (giống cách các test hiện có làm với Postgres, nếu có), không cần cơ sở dữ liệu thật.

Tiêu chí xong: test qua; người đã đăng nhập không nhận lại được cùng mã kể cả khi xoá `P.codes` hay dùng máy khác; khách vẫn đổi mã được như cũ. Ghi trong PR: phần thưởng vẫn do máy khách cộng vào bản lưu, nên người sửa bản lưu vẫn tự cộng được (chặn thật ở giai đoạn 4).

### Việc 1.2: Loa hệ thống chỉ phát điều có thật

Hiện trạng: `POST /api/broadcast` (app.mjs khoảng dòng 509) dựng câu bằng `buildBroadcast` trong `src/domain/social/broadcast.mjs` từ `event` và `data` máy khách gửi. Sự kiện: `ssr` (danh sách tên tướng), `boss_drop` (vật phẩm, boss, độ hiếm), `bbr_jackpot` (giải), `enhance` (vật phẩm, cấp 10-30). Nơi gọi: `src/ui/folded/social-broadcast-v1-body.html` khoảng dòng 225 và `src/ui/broadcast-marquee-runtime.js` khoảng dòng 59. Người chơi gửi được "triệu hồi ra SSR" với tên bất kỳ.

Cách làm (bản rẻ, chưa cần kinh tế máy chủ):
1. Trong `broadcast.mjs`, kiểm `data` theo danh mục thật: tên tướng `ssr` phải là tướng có thật và có độ hiếm SSR (lấy từ danh mục tướng mà máy chủ đọc được, ví dụ `assets/characters/*/hero.json` hoặc module danh mục sẵn có trong `src/domain`); `boss_drop` vật phẩm và boss phải có trong danh mục; `bbr_jackpot` giải phải thuộc danh sách giải; `enhance` cấp phải là số nguyên 10-30 và vật phẩm có thật. Sai → `{ ok: false }` (máy chủ trả 400 như hiện tại).
2. Trong `app.mjs`, với `ssr`: đọc bản lưu đám mây của người gửi (`store.getSave(user.id)`), chỉ cho phát nếu bản lưu có tướng đó. Với `enhance`: chỉ phát nếu bản lưu có vật phẩm đó ở cấp đó trở lên. Không có bản lưu → 400. (Đây chỉ kiểm chéo, vì bản lưu vẫn do máy khách giữ, nhưng chặn được gửi tay qua API.)
3. Giữ nguyên thời gian hồi 30 giây và câu chữ.
4. Nếu danh mục máy chủ khó lấy cho một loại sự kiện, tạm thời tắt loại đó ở máy chủ thay vì để mở, và ghi trong PR.

Test thêm (`tests/broadcast-api.test.mjs`, mới, theo mẫu `tests/chat-channels-api.test.mjs`):
- `ssr` với tướng không có thật → 400.
- `ssr` với tướng có thật nhưng không SSR → 400.
- `ssr` với tướng SSR có trong bản lưu → 200, câu chữ đúng.
- `ssr` với tướng SSR không có trong bản lưu → 400.
- `enhance` cấp 31 hoặc 9.5 → 400.
- Hồi 30 giây vẫn đúng.

Tiêu chí xong: test qua; hai nơi gọi trong giao diện vẫn phát được khi người chơi thật triệu hồi ra SSR (thử ở máy: đăng nhập, đồng bộ bản lưu, rồi phát).

### Việc 1.3: Chặn bản lưu vô lý

Hiện trạng: `PUT /api/save` (app.mjs khoảng dòng 422) nhận mọi object nhỏ hơn `SAVE_LIMIT`, chỉ kiểm `expectedVersion`.

Nguyên tắc: chỉ chặn điều KHÔNG THỂ xảy ra trong game. Không chặn số lớn nhưng có thể đạt được, vì chặn nhầm là làm mất tiến trình thật của người chơi.

Cách làm:
1. Tạo `src/domain/profile/save-sanity.mjs` xuất `checkSaveSanity(save, catalog)` trả `{ ok: true }` hoặc `{ ok: false, problems: [{ path, reason }] }`. Hàm thuần, không đụng store.
2. Đọc bản lưu thật để biết cấu trúc `P` (index.html: tìm nơi tạo `P` mặc định và `persist`, `netUploadSave`). Các luật tối thiểu:
   - Tiền tệ (`gold`, `gems`, `stamina` và các loại khác có trong `P`): phải là số nguyên hữu hạn, không âm.
   - Tướng sở hữu: id phải có trong danh mục tướng; cấp và sao là số nguyên trong khoảng tối đa của game (tìm hằng số cấp/sao tối đa trong code, không tự đặt).
   - `P.codes`: mảng chuỗi.
   - Tháp, chương: số nguyên không âm, không vượt số tầng/chương có thật.
   - Không có giá trị `NaN`, `Infinity`, hay kiểu sai ở các trường trên.
3. `PUT /api/save`: gọi `checkSaveSanity` trước `putSaveIfVersion`. Sai → `422 { code: 'SAVE_INSANE', problems }`, không ghi. Ghi log phía máy chủ (console) với user id và `problems` để chủ dự án xem.
4. Trước khi bật chặn: chạy `checkSaveSanity` trên các bản lưu thật hiện có nếu chủ dự án cho phép (script đọc từ Postgres, chỉ đọc, đặt trong `scripts/tools/`), báo trong PR bao nhiêu bản lưu sẽ bị chặn. Nếu có bản lưu thật bị chặn vì luật quá chặt, nới luật. Nếu không chạy được trên dữ liệu thật, bật ở chế độ chỉ ghi log (biến môi trường `SAVE_SANITY_MODE=log|enforce`, mặc định `log`) và ghi trong PR để chủ dự án bật `enforce` sau.
5. Máy khách: khi nhận 422 `SAVE_INSANE`, không thử lại liên tục; hiện thông báo "Bản lưu có số liệu không hợp lệ, không đồng bộ được." một lần.
6. `POST /api/profile` (app.mjs khoảng dòng 436): `power`, `towerBest`, `chapter` phải là số nguyên hữu hạn không âm, `towerBest` và `chapter` không vượt số có thật; `squad` tối đa 6 phần tử, id tướng có thật. Sai → 422.

Test thêm:
- `tests/save-sanity.test.mjs`: bản lưu mặc định của game qua; gems âm, NaN, số thập phân, tướng không có thật, sao vượt tối đa đều bị bắt với `path` đúng; bản lưu rất giàu nhưng hợp lệ vẫn qua.
- Mở rộng `tests/save-contract.test.mjs`: chế độ `enforce` → 422 và không ghi; chế độ `log` → ghi bình thường.
- Test `POST /api/profile` với số âm và tướng lạ → 422.

Tiêu chí xong: test qua; bản lưu tạo từ game mới và bản lưu QA `?qa=unlock-all` (nếu nó có đồng bộ lên máy chủ) không bị chặn; PR ghi rõ chế độ mặc định.

### Việc 1.4: Bảng xếp hạng ghi rõ là chưa kiểm

Hiện trạng: `GET /api/leaderboard` (app.mjs khoảng dòng 640) xếp theo `power`, `towerBest`, `rank` do máy khách khai qua `/api/profile`.

Cách làm:
1. Phản hồi thêm `verified: false` ở cấp ngoài cùng.
2. Giao diện bảng xếp hạng (tìm nơi gọi `/api/leaderboard` trong index.html và `src/ui`): hiện dòng nhỏ "Số liệu do người chơi gửi, chưa được máy chủ kiểm." khi `verified === false`. Không đổi bố cục khác.
3. Tuỳ chọn, nếu việc 1.3 đã có: hồ sơ có lần gửi bị 422 thì đánh dấu `flagged` và loại khỏi bảng xếp hạng. Làm sau cùng, PR riêng, chỉ khi chủ dự án đồng ý.

Test thêm: mở rộng test leaderboard hiện có (hoặc `tests/leaderboard-api.test.mjs` mới): phản hồi có `verified: false`, thứ tự xếp không đổi.

Tiêu chí xong: test qua, giao diện hiện dòng ghi chú.

## Thứ tự làm

Mỗi dòng là một PR. Làm lần lượt; các dòng cùng số có thể làm song song.

1. Việc 0.4 (trận QA không ăn thưởng). Nhỏ, độc lập, giá trị ngay.
2. Việc 0.1 + 0.2 (một PR: script và workflow tất định, kèm số đo). Việc 0.3 (tài liệu thao tác tay) có thể làm song song.
3. Việc 1.1 (mã quà máy chủ).
4. Việc 1.2 (loa hệ thống). Có thể song song với 1.1 vì khác file, trừ `app.mjs`: nếu song song thì gộp cái nào trước, cái sau rebase.
5. Việc 1.3 (bản lưu vô lý), chế độ `log` mặc định.
6. Việc 1.4 (bảng xếp hạng).

## Mỗi PR cần có

- Tiêu đề và mô tả bằng tiếng Việt, theo mẫu PR của repo nếu có, mở bằng "Trước:" và "Sau:" nói người chơi/chủ dự án thấy gì khác.
- Danh sách test đã chạy và kết quả.
- Phần "Còn hở" nói thẳng điều PR chưa chặn được (vì dữ liệu vẫn ở máy khách).
- Không gộp. Chờ chủ dự án duyệt.

## Ngoài phạm vi (đừng làm)

- Chạy lại trận trên máy chủ, `/api/battle/start`, `/api/battle/finish`, mở lại `/api/arena/result`.
- Chuyển triệu hồi, rương, rèn, tiền tệ về máy chủ; sổ cái ngọc.
- Nạp tiền, cổng thanh toán, kiểm hoá đơn.
- Tách lõi trận khỏi battle.html.
- Tắt hay xoá các cờ QA.

Các việc này chờ chủ dự án trả lời các câu hỏi trong kế hoạch tổng (đấu trường tự động hay thao tác tay, mở PvP hay nạp tiền trước, tự phát hành hay qua nhà phát hành) và kết quả giai đoạn 0.
