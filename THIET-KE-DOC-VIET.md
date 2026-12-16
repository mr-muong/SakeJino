# Đọc và Viết tiếng Anh (2026-12-16, người dùng đã đồng ý)

Hai trò chơi dùng chung cho mọi Unit (lớp 2, lớp 3), sau này gắn cả vào bài thi. Cùng với Nghe (`listen`) và Nói
(`speak`) là đủ 4 kỹ năng. Làm trò chơi trước, thử ở Unit 1 lớp 2, rồi mới soạn lại nội dung cả lớp 2.

## ✍️ Viết: `js/games/write.js` (kind `write`, `gen.mode`)
- `word`: nhìn hình, nghe từ, chạm các ô chữ để viết. `gen.hide`: số chữ bị che (mặc định: cả từ trừ chữ đầu).
  Ô chữ = các chữ còn thiếu + 2–3 chữ nhiễu.
- `sentence`: câu mẫu của Unit có một chỗ trống: bé viết từ còn thiếu bằng ô chữ (cả từ).
- `free`: câu hỏi + khung câu ("What can you see? → I can see a ___."): bé tự viết một từ bằng bàn phím chữ cái a–z.
  Từ nằm trong danh sách từ của trang (mọi Unit) thì đạt; từ lạ thì gợi ý thử từ khác (chưa lưu cho người lớn duyệt).
- Sai: tô đỏ đúng chữ sai, thử 3 lần, lần 3 sai thì hiện đáp án. Sao: 3 / 2 / 1 theo số lỗi.
- Tập tô chữ viết tay: để sau.

## 📖 Đọc: `js/games/read.js` (kind `read`, `gen.mode`)
- `word`: đọc chữ (không có tiếng) rồi chạm hình đúng.
- `sentence`: đọc câu rồi chạm tranh đúng, hoặc nhìn tranh + câu rồi chọn Đúng / Sai.
- `text`: đọc đoạn 3–5 câu (chạm một từ để nghe từ đó) rồi trả lời 2–3 câu hỏi.
- Đọc to: một phần riêng `{ kind: 'speak', read: true, pool: <unit> }`: trò Nói lấy các câu của đoạn đọc.

## Dữ liệu
- Từ: `UNITS` / `UNITS3` (js/words.js); câu mẫu: `UNIT_SENTENCES` (js/games/order.js).
- Đoạn đọc: `READ_TEXTS` (js/games/read-texts.js), tự viết theo từ và mẫu câu của Unit, không chép sách.
  Unit chưa có đoạn đọc thì dùng các câu mẫu của Unit ghép lại, câu hỏi Đúng / Sai.

## Thử ở Unit 1 lớp 2
Hai bài mới sau "Âm p": **Unit 1 · Đọc** (đọc từ, đọc câu, đọc đoạn, đọc to) và **Unit 1 · Viết** (viết từ, viết câu, tự viết).

## Sau đó
Soạn lại nội dung lớp 2 (mọi Unit, đoạn đọc riêng từng Unit), rồi mục Reading / Writing / Speaking trong bài thi.

## Tiến độ
- 2026-12-16: trò Đọc / Viết, thử ở Unit 1 (đã đẩy lên). Sau đó: đoạn đọc Unit 5–16, thêm 2 câu mẫu mỗi Unit, bài Đọc / Viết cho cả 16 Unit lớp 2, Fun time / Review thêm đọc từ và nói; đề tiếng Anh tự sinh có phần Reading (đoạn văn + 3 câu hỏi) và Writing (viết cả từ vào câu).
