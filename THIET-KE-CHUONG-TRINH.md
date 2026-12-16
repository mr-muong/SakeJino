# Chương trình học do cô giáo tự soạn (Đợt A)

Mục tiêu: tài khoản lớp tự tạo **môn học → chủ đề → bài học** và gắn **đề kiểm tra** vào chủ đề; học sinh trong lớp
và học sinh học ở nhà đã nối với lớp (đợt 3) học được ngay, có sao và tiến độ như bài thường.
Cô **không** tạo loại trò chơi mới: cô ghép các trò có sẵn và gõ nội dung của mình.

## Cô soạn ở đâu
Góc Giáo viên → **Chương trình của lớp** (`#/ba-me/chuong-trinh`).
- Danh sách môn của lớp: tên, biểu tượng, màu, lớp (1–12, Mầm non, Sinh viên). Thêm, sửa, ẩn môn.
- Một môn: các chủ đề (tên, biểu tượng), thêm / đổi tên / lên xuống / xóa; trong chủ đề có các bài và các đề kiểm tra.
- Một bài: tên bài và **1–5 hoạt động**, chơi lần lượt như các phần của bài sách. Nút **Chơi thử** để cô xem như học sinh.

## Các loại hoạt động
1. **Trò có sẵn**: chọn trong danh mục khoảng 25 trò (Toán, Tiếng Việt, Tiếng Anh) với vài lựa chọn dễ hiểu,
   ví dụ "Bảng nhân chia: bảng 3, 4; nhân, chia; 5 lượt". Mỗi lần chơi ra đề mới (máy tự sinh).
2. **Trắc nghiệm**: cô gõ câu hỏi, đáp án đúng và 1–3 đáp án sai, có thể thêm một hình (emoji). Mỗi lần chơi lấy
   ngẫu nhiên vài câu, xáo đáp án.
3. **Bài đọc**: một đoạn văn và các câu hỏi chọn đáp án (cùng màn hình "Đọc hiểu" đang có).
4. **Xếp thứ tự**: các câu (học sinh xếp các từ thành câu) hoặc các bước theo đúng thứ tự.
5. **Nối cặp**: các cặp (từ – nghĩa, phép tính – kết quả, câu hỏi – câu trả lời…).
6. **Chia nhóm**: 2–3 nhóm, mỗi nhóm một danh sách từ; học sinh kéo thẻ vào đúng giỏ.

## Đề kiểm tra
Cô chọn đề trong "Đề của lớp" (đề đã nhập / soạn ở trang đề) để gắn vào cuối chủ đề. Học sinh mở đề như ở Lâu đài thi.

## Học sinh thấy ở đâu
Trang chủ của bé có thẻ **"🏫 Lớp của cô"** khi lớp của bé có chương trình. Trong đó: các môn của cô → đường chủ đề
(giống môn trong sách) → bài → chơi. Sao lưu và đồng bộ như bài thường (`c<số môn>-<mã bài>`).
Ai thấy: học sinh của tài khoản lớp, và học sinh học ở nhà đã nối với lớp.

## Máy chủ
- Bảng `courses` (chỉ thêm): id, family_id (lớp), grade, name, icon, color, data (JSON chủ đề / bài / hoạt động),
  hidden, created, updated. Môn ẩn chứ không xóa (sao của học sinh vẫn trỏ vào).
- `GET /api/courses`: các môn học sinh của tài khoản thấy (của lớp mình, của lớp mà bé đã nối).
- `GET /api/courses/mine`, `POST`, `PUT /:id`, `PATCH /:id` (ẩn / hiện): chỉ tài khoản lớp (và Dev), cần mật khẩu.
- Giới hạn: 20 môn mỗi lớp, 30 chủ đề mỗi môn, 40 bài mỗi chủ đề, 5 hoạt động mỗi bài, mỗi môn tối đa 800 KB (nâng từ 300 KB ngày 2026-12-16: môn A1 cả học kỳ thêm bài đọc viết đã vượt).

## Để sau (Đợt B, C)
Bảng tiến độ cho cô, mở bài theo ngày, chép / chia sẻ chương trình, ảnh tải lên cho câu hỏi, đọc mẫu.

## Khung mẫu (đã làm)
- Khung mẫu nằm ở `server/mau/<id>.json` (`{ id, name, note, course }`), chỉ tài khoản lớp và Dev thấy (GET `/api/courses/templates`); không tải thẳng được từ web.
- Trang "Chương trình của lớp" có mục "Bắt đầu từ khung mẫu": bấm "Dùng mẫu này" thì lớp có một bản riêng để sửa (POST `/api/courses/mine` với `{ template }`).
- Mẫu đầu tiên `ta-a1-sv`: Tiếng Anh A1 – Sinh viên, bám theo sổ tay học phần Tiếng Anh căn bản 1 của cô (tài liệu riêng, không bản quyền, người dùng cho phép dùng),
  18 chủ đề theo kế hoạch học tập: Course Overview, Unit 1–3, Review 1, Unit 4–6, Review 2, Mid-term Test, Unit 7–9, Review 3, Unit 10–12, Revision (99 bài).
  Mỗi unit 7 bài theo đúng các phần của sổ tay: 1. Vocabulary (2 bài: nối từ, chọn nghĩa, xếp câu ví dụ), 2. Grammar (bảng ngữ pháp của sổ tay để đọc,
  câu hỏi ngữ pháp, xếp câu), 3. Dialogue (đọc cả hội thoại, câu hỏi của mình, xếp lời thoại), 4. Topic-related questions (xếp câu hỏi),
  5. Paragraph writing (đề bài của sổ tay + đoạn văn mẫu của mình), 6. Practice test (15 câu của sổ tay, đáp án do mình xác định).
  Mid-term: câu hỏi nói Part 1, 2 đề nói Part 2 của đề cương nói (câu trả lời mẫu của mình), và 3 phần luyện theo dạng đề giữa kỳ (câu của mình, không chép đề).
  Dựng bằng script (parse + build) trong thư mục tạm của phiên; dữ liệu nằm hết trong `server/mau/ta-a1-sv.json`.
- Bài đọc có ngôn ngữ (Tiếng Việt / English): English thì nút 🔊 đọc bằng giọng tiếng Anh; xuống dòng được giữ.
- Tài khoản lớp: trang đầu sau khi đăng nhập là "Chào thầy cô!" với 3 nút (Chương trình, Đề, Lớp và học sinh), danh sách học sinh ở dưới;
  ngay sau khi đăng nhập không hỏi lại mật khẩu Góc Giáo viên.
- `tools/kiem-tra-chuong-trinh.mjs` chơi thử mọi bài của mọi khung mẫu.
- Trang đầu của tài khoản lớp theo kiểu Góc Ba Mẹ: lời chào, "Công việc của giáo viên" (chương trình, đề, lớp và học sinh, Góc Giáo viên), "Học sinh học trên máy này", đăng xuất.
- Thông tin người lớn (cột `families.display_name`, `families.gender`, PUT `/api/profile`): tên và xưng hô (cô / thầy cho lớp, mẹ / ba cho gia đình);
  lời chào "Chào cô Lan!", "Chào mẹ Hoa!"; chưa có tên thì "Chào thầy cô!" / "Chào ba mẹ!". Sửa ở Góc Ba Mẹ → Gia đình / Lớp học → "Thông tin của bạn".

## Trang tổng quan môn của giáo viên (2026-12-16)
Bấm vào một môn trong kho mở **trang tổng quan** (cùng cách hiển thị với trang xem khung của Quản trị, module chung `js/course-view.js`):
mọi chủ đề, bài và hoạt động (bấm để xem câu hỏi), đề gắn kèm. Trên cùng: 👁 Xem như học sinh, ✏️ Sửa cả giáo trình, hàng nút Excel.
Mỗi chủ đề: ✏️ Sửa (trang soạn chỉ chủ đề đó, `#/co/kho/mon/<môn>.@<chủ đề>`), ⬇ Excel, ⬆ Excel. Mỗi bài: ✏️ Sửa, ▶ Chơi thử.
Sửa cả giáo trình (`<môn>.~sua`) là trang soạn cũ (tên, biểu tượng, màu, lớp, mọi chủ đề, ẩn / xóa / nhân bản / đề xuất).

## Hoạt động Luyện nói (2026-12-16)
`{ t: 'speak', mode: 'say' | 'read', title, lines: [{ s, vi, pic }] }` (1–12 câu tiếng Anh, câu 300 / nghĩa 200 ký tự). Chơi bằng màn nói
có sẵn (js/games/speak.js): `say` nghe mẫu rồi nhấn giữ 🎤; `read` đọc to lần lượt, chạm 🎤 một lần, tự dừng khi im lặng. Bản ghi gửi như
trò nói lớp 2. Trình soạn: mỗi dòng "Câu | nghĩa | hình". Excel: C "Luyện nói", D câu, E nghĩa, I hình, J "Cách: Nói theo / Đọc to", "Tiêu đề: …".
