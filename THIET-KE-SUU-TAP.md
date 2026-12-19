# Sổ sưu tập và Quà của con (người dùng duyệt 2026-12-19; đợt 1 đã làm và đẩy lên; đợt 2 mùa thi đua đã làm)

Mục tiêu: rương báu mỗi ngày có quà thật (một thẻ sưu tập), bé gom thẻ ở mọi môn học và mọi loại trò chơi,
và ba mẹ đặt **quà thật** (tên + ảnh) gắn với việc sưu tập. Chưa viết code.

## 1. Bé nhận thẻ từ đâu

| Nguồn | Khi nào | Bé nhận |
|---|---|---|
| 🧰 Rương ngày | Thắng 3 bài / màn **mới** trong ngày (như hiện nay, chơi lại bài cũ không tính) | 1 thẻ ngẫu nhiên từ các **bộ chủ đề** |
| 🗝️ Rương tuần | Mở rương ngày đủ 5 trong 7 ngày (được nghỉ 2 ngày, không mất gì) | 1 thẻ **hiếm** hoặc **quý** |
| 📚 Học xong chủ đề | Xong mọi bài của một chủ đề trong sách (Toán, Tiếng Việt, Tiếng Anh) | 1 thẻ của **bộ môn đó** |
| ⭐ Chủ đề 3 sao | Mọi bài của chủ đề đều 3 sao | thêm 1 thẻ hiếm của bộ môn đó |
| 🧰 Rương ôn tập | Mở rương ôn tập cuối chủ đề (đã có trên đường học) | 1 thẻ của bộ môn đó |
| 🏰 Bài thi | Được huy chương ở một đề; 10 điểm = thẻ quý | 1 thẻ bộ **Lâu đài** |
| 🚀 Năng khiếu | Qua một vùng lập trình / một nhóm tranh vẽ | 1 thẻ bộ **Robot** / **Hộp màu** |
| 🎮 Loại trò chơi | Lần đầu thắng một loại trò chơi (xếp thẻ, ghép hình, đồng hồ, cân, chính tả…) | thẻ của loại đó trong bộ **Nhà thám hiểm** |

- Không bao giờ ra thẻ trùng. Bộ nào đầy thì rương chọn bộ khác; tất cả đầy thì thẻ đã có được viền vàng lấp lánh.
- Độ hiếm khi rút ở rương ngày: thường 75 %, hiếm ⭐ 22 %, quý 💎 3 %.
- Thẻ của bộ môn chỉ đến từ việc học môn đó. Vì vậy, muốn đủ bộ Tiếng Việt thì phải học Tiếng Việt.
  Đây là chỗ ba mẹ đặt quà để đẩy môn con còn yếu.

## 2. Các bộ thẻ (khoảng 320 thẻ)

Mỗi thẻ có: hình, tên Việt / Anh, độ hiếm, **một câu thú vị** (máy đọc khi bé chạm 🔊). Ví dụ:
"Bạch tuộc có 3 quả tim và máu màu xanh." Nhờ vậy, xem thẻ cũng là đọc và nghe.

**Bộ môn học (lấy bằng cách học):**

| Bộ | Môn / nguồn | Số thẻ | Nội dung thẻ |
|---|---|---|---|
| 📐 Xưởng Toán | Toán | 24 | dụng cụ đo, hình khối, đồng hồ, tiền, các con số đặc biệt |
| 🏮 Quê hương em | Tiếng Việt | 24 | đồ vật, trò chơi dân gian, cảnh đẹp Việt Nam; câu giới thiệu là một câu văn mẫu |
| 🌍 Animals of the World | Tiếng Anh | 30 | con vật, tên tiếng Anh, máy đọc từ tiếng Anh |
| 🏰 Lâu đài | Bài thi | 16 | khiên, cờ, hiệp sĩ |
| 🤖 Robot & Vũ trụ | Lập trình | 16 | robot, tàu, hành tinh (mỗi vùng một thẻ) |
| 🎨 Hộp màu | Vẽ | 12 | màu, cọ, tranh |

**Bộ chủ đề (từ rương ngày / tuần):** 🐠 Biển (20), 🌳 Rừng (20), 🐄 Nông trại (16), 🦕 Khủng long (16),
🚒 Xe cộ (20), 🍜 Món ngon Việt Nam (16), 👩‍🚒 Nghề nghiệp (16), ⚽ Thể thao (12). Cộng 136 thẻ.

**Bộ 🎮 Nhà thám hiểm trò chơi:** mỗi loại trò chơi trong `js/games` là một thẻ (khoảng 60).
Thẻ lên cấp đồng → bạc → vàng khi bé thắng 1 / 5 / 15 bài khác nhau có loại đó. Ba mẹ nhìn bộ này là biết con
đã chơi những dạng nào và tránh dạng nào.

**Đủ một bộ** → huy hiệu bộ trên trang 🏆 và một câu chúc mừng.

**Hình thẻ, đợt 1:** biểu tượng emoji (chỉ chọn emoji có trên iPad cũ, Unicode ≤ 11) trên khung màu theo bộ và độ hiếm.
Cách này làm được 320 thẻ ngay. Thẻ quý về sau có thể vẽ SVG riêng như các nhân vật.

## 3. Quà của con (ba mẹ đặt)

Ở Góc Ba Mẹ, thêm mục **🎁 Quà của con**. Mỗi bé có tối đa 3 quà đang chờ.

Ba mẹ tạo quà:
1. **Tên quà**, ví dụ "Đi sở thú cuối tuần".
2. **Ảnh quà**: chụp hoặc chọn từ máy, máy tự thu nhỏ (như ảnh bài làm).
3. **Điều kiện**, chọn một:
   - gom **N thẻ mới** (bất kỳ);
   - gom **N thẻ của một bộ** (ví dụ 6 thẻ 🏮 Quê hương em = học Tiếng Việt);
   - **đủ một bộ**;
   - mở rương **N ngày**;
   - được huy chương ở **N bài thi**.
4. Hạn (không bắt buộc), ví dụ "trước Chủ nhật".

Chỉ tính những gì bé đạt **sau khi** quà được tạo.

Bé thấy:
- Ở trang chủ, ngay dưới nhiệm vụ hôm nay: ảnh quà, tên quà, thanh tiến độ "4 / 6 thẻ 🏮".
- Khi đạt: màn chúc mừng "Con đã đạt quà! Nhờ ba mẹ trao quà nhé". Quà chuyển sang **Chờ trao**.

Ba mẹ:
- Thấy danh sách Đang chờ / Chờ trao / Đã trao. Bấm **✔ Đã trao quà** khi đã thực hiện.
- Sửa hoặc xóa quà chưa đạt. Quà đã đạt không bị mất, kể cả khi ba mẹ sửa điều kiện.

Quà đã trao nằm trên **kệ Quà đã nhận** ở trang 🏆 (ảnh + ngày), như một album kỷ niệm.

## 4. Bố cục

**Trang chủ của bé:** Lời chào → Nhiệm vụ hôm nay (3 chấm, rương, 🔥 số ngày) → **dải Quà đang chờ** (1–3 ảnh nhỏ + thanh tiến độ)
→ các môn như cũ. Đủ 3 bài thì rương rung; bé chạm → khung mở rương: nắp bật, thẻ lật ra, 🔊 đọc tên, nút "📒 Cất vào sổ".

**Trang 🏆 Phần thưởng:**
1. Tổng sao
2. 🎁 Quà (đang chờ + kệ Quà đã nhận)
3. 📒 **Sổ sưu tập**: "86 / 320 thẻ", hàng bìa các bộ (mỗi bìa có thanh tiến độ)
4. Nhà của bạn đồng hành
5. Huy chương, huy hiệu vùng, bạn đồng hành (như cũ)

**Trang một bộ** `#/thuong/so/<bo>`: lưới thẻ. Thẻ chưa có là bóng xám, chạm vào thấy "Cách có thẻ: học xong một chủ đề Tiếng Việt".
Chạm thẻ đã có → thẻ to, câu thú vị, 🔊.

**Góc Ba Mẹ:** thêm thẻ **🎁 Quà của con** cạnh các thẻ hiện có (cùng kiểu thẻ). Nút "＋ Thêm quà" mở khung như các khung
khác (`ask` của js/dialog.js, không dùng hộp thoại của trình duyệt).

## 5. Dữ liệu (đi theo tiến độ của bé, đồng bộ như cũ)

- `state.cards = { '<thẻ>': { at, src } }` thẻ đã có, ngày và nguồn (rương ngày, chủ đề nào, đề thi nào…) để máy chủ kiểm khi tính Điểm mùa; `state.gameWins = { '<loại>': [id bài…] }` cho cấp đồng / bạc / vàng.
- `state.chests = ['2026-12-19', …]` các ngày đã mở rương (giữ 60 ngày), cho rương tuần và 🔥.
- `state.gifts = [{ id, name, photo, goal: { type, n, set }, from, until, status: 'open'|'reached'|'given', reachedAt, givenAt, at }]`.
  Ba mẹ và bé sửa cùng một danh sách: khi đồng bộ, mỗi quà lấy bản có `at` mới hơn (sửa `server/merge.mjs`).
- Danh mục thẻ: file mới `js/cards.js` (các bộ, thẻ, emoji, tên, câu, độ hiếm, nguồn). Kiểm tra bằng tool:
  không trùng id, emoji nằm trong danh sách an toàn, câu có đủ hai thứ tiếng.
- Ảnh quà: dùng lại kho ảnh hiện có (`js/school/photos.js`, `/api/photos`) với loại `gift`: không tự xóa sau 60 ngày,
  xóa khi xóa quà, vẫn tính vào 100 MB của tài khoản.
- Thẻ phát ở một chỗ (`js/cards.js: award(source)`), gọi từ: mở rương, `recordWin`, rương ôn tập, nộp bài thi, qua vùng.

## 6. Chia đợt

**Đợt 1 đã làm (2026-12-19):** `js/cards-data.js` (14 bộ, 258 thẻ), `js/cards.js` (bộ 🎮 64 thẻ, phát thẻ, rương ngày),
`js/collection.js` (sổ, trang bộ, mở rương, báo thẻ mới), `js/gifts.js` (Quà của con, `#/ba-me/qua`), máy chủ gộp `cards`,
`gameWins`, `chests`, `gifts`, `runs` của bài thi; ảnh quà (`exam = 'gift'`). Kiểm tra: `node tools/kiem-tra-the.mjs`.
Bé đã học trước khi có sổ nhận thẻ một lần cho những gì đã xong (thẻ đánh dấu `old`, không tính vào quà và mùa thi đua).


- **Đợt 1:** danh mục thẻ (cả 320), rương ngày có thẻ, thẻ từ học xong chủ đề / ôn tập / bài thi / năng khiếu,
  bộ Nhà thám hiểm, trang Sổ sưu tập, Quà của con (5 loại điều kiện, ảnh, Chờ trao / Đã trao).
- **Đợt 2:** rương tuần và 🔥, viền vàng khi đầy sổ, kệ quà đã nhận đẹp hơn.
- **Đợt 3:** thẻ quý vẽ SVG riêng; bé gửi "điều con ước" để ba mẹ biến thành quà.

## 7. Mùa thi đua và trao giải 3 bé (người dùng tổ chức)

> Đã làm (đợt 2): server/seasons.mjs (bảng `seasons`, ảnh giải ở data/seasons, GET /api/season, /api/admin/seasons...),
> js/admin-season.js (Quản trị › 🏆 Mùa thi đua: tạo / sửa / xóa mùa, ảnh 3 giải, bảng từng lớp, mở đề của bé top, "Bỏ đề này",
> Xem như bé, Công bố kết quả), js/season.js (dòng mùa ở trang chủ và Phần thưởng, trang #/thuong/mua, kệ "Danh hiệu của con",
> lời chúc mừng và cách nhận giải ở Góc Ba Mẹ trong 30 ngày). Mỗi lớp một bảng, 3 giải mỗi lớp (chưa hỏi lại người dùng).
> Chưa làm: rương tuần, chuỗi ngày 🔥.

Hiện tại bảng xếp hạng (`GET /api/board`) tính **từ trước tới nay**, lấy điểm **cao nhất** của mỗi đề, và cho làm lại không giới hạn.
Cứ làm lại mãi thì bé nào rồi cũng được huy chương vàng. Để trao giải thật, cần một **mùa** có ngày bắt đầu, ngày kết thúc
và luật tính điểm riêng. Bảng xếp hạng thường vẫn giữ như cũ.

**Đã chốt (2026-12-19):** mùa dài 1 tháng; điểm thi lấy lần đầu trong mùa; tỉ trọng như dưới đây;
giải trao theo **bảng thi đua công khai** cho mọi bé thấy để cạnh tranh. Bảng thi đua chia theo lớp như bảng xếp hạng hiện nay
(bé lớp 2 đua với lớp 2), nên mỗi lớp tham gia có 3 giải.

**Điểm mùa = Điểm thi + Điểm sưu tập**, chỉ tính những gì làm **trong mùa**:
- **Điểm thi:** mỗi đề, lấy **lần làm đầu tiên trong mùa**, đổi ra điểm: điểm /10 × 10.
  Ví dụ 8,5 điểm = 85. Làm lại vẫn được, nhưng chỉ để học, không đổi điểm mùa.
- **Điểm sưu tập:** mỗi thẻ mới: thường 5, hiếm ⭐ 15, quý 💎 30. Đủ một bộ: +50. Thẻ trò chơi lên cấp: +5.
- Bằng điểm thì xếp theo số đề làm trong mùa, rồi theo ai đạt điểm đó trước.

**Công bằng và chống gian lận:**
- Máy chủ tự tính lại Điểm mùa từ dữ liệu của bé, không tin con số do máy bé gửi lên.
- Mỗi thẻ lưu **nguồn và ngày**. Máy chủ kiểm: rương ngày tối đa 1 thẻ mỗi ngày, thẻ môn không nhiều hơn số chủ đề đã xong,
  thẻ thi đi với một bài thi có thật. Thẻ không hợp lệ không được tính điểm.
- Câu tự luận do ba mẹ chấm vẫn được tính. Trước khi công bố, quản trị **xem bài của các bé lọt top**
  (bài làm, ảnh, ai chấm) và có thể loại một đề nếu thấy chấm không đúng.
- Bé có tài khoản thử của quản trị, và bé mà ba mẹ đã tắt "hiện trên bảng xếp hạng", không được tham gia.

**Quản trị (trang Dev):** thẻ **🏆 Mùa thi đua**
1. Tạo mùa: tên ("Mùa 1 – Tháng 1"), ngày bắt đầu và kết thúc, lớp tham gia, giải nhất / nhì / ba (tên giải + ảnh giải,
   dùng chung kho ảnh như ảnh quà).
2. Trong mùa: bảng xếp hạng đầy đủ, từng bé có chi tiết điểm thi và điểm sưu tập.
3. Hết mùa: bảng **đóng băng**. Quản trị xem bài các bé top, bấm **Công bố**.
4. Sau khi công bố:
   - bé đoạt giải nhận một **thẻ Vô địch riêng** ("🏆 Nhà vô địch Mùa 1"), chỉ có trong mùa đó;
   - Góc Ba Mẹ của gia đình đó hiện lời chúc mừng và cách nhận giải (quản trị viết);
   - không cần xin thêm thông tin cá nhân của gia đình.

**Bé thấy (trang 🏆, trên cùng khi có mùa):**
- Tên mùa, còn mấy ngày, ảnh 3 giải.
- Điểm mùa và hạng của bé, bảng 10 bé đầu (tên hồ sơ như bảng hiện nay).
- Một dòng "Làm đề mới và gom thẻ để lên hạng".
- Sau khi công bố: bục 3 bé đoạt giải.

**Dữ liệu:**
- Bảng `seasons` trên máy chủ (tên, ngày, lớp, giải, trạng thái nháp / đang chạy / đóng băng / đã công bố, kết quả đã công bố).
- Bé không lưu thêm gì: máy chủ đọc `exams.hist` và `cards` (có nguồn và ngày) để tính điểm.
  Cần giữ lần làm đầu tiên của mỗi đề trong mùa: thêm `first: { score, at }` vào mỗi đề khi bé nộp bài.

## 8. Câu hỏi còn mở

- Mỗi lớp 3 giải (như trên) hay một bảng chung cho mọi lớp?

- Bé lớn (THCS trở lên) có dùng cùng sổ thẻ không, hay chỉ học sinh tiểu học?
- Danh sách bộ chủ đề ở mục 2 có cần thêm hoặc bớt bộ nào?
