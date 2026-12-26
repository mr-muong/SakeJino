# Nhập / xuất PowerPoint cho môn học của cô

Phác thảo duyệt 2026-12-25. Đợt 1 (xuất) đã làm; đợt 1b (trò chơi, kiểu trình bày theo file mẫu "Unit 9 – Eating Out", nền của trường) làm 2026-12-26;
đợt 2 (nhập) chờ 2–3 file PowerPoint thật của cô.

## Xuất một chủ đề ra PowerPoint
**Ở đâu:** trang tổng quan môn có hàng **PowerPoint → ⬇ Xuất PowerPoint**; mỗi chủ đề có nút **⬇ PowerPoint**. Trang riêng:
`<môn>.~ppt[.<chủ đề>]`. Bên trái: bài, trò chơi, mẫu, nền của trường, tùy chọn; bên phải xem trước (bấm một slide để xem đáp án); dưới cùng nút **⬇ Tải PowerPoint**.

**Tùy chọn:** đáp án (bấm chuột mới hiện ngay trên slide – mặc định / slide riêng sau câu hỏi / gom cuối file / không kèm), số câu trắc nghiệm và
xếp câu mỗi hoạt động (5 / 10 / tất cả), chữ hướng dẫn trên slide (English / Tiếng Việt, tự đoán theo môn), ghi đáp án vào ghi chú.

| Hoạt động | Slide | Khi bấm |
|---|---|---|
| Trắc nghiệm | câu hỏi, các ô A–D xếp dọc (thứ tự đã trộn) | ô đúng thành màu đậm, có ✔ |
| Bài đọc | một khung chữ; hội thoại có tên người nói thì hai cột, tên có màu; dài thì chia đều nhiều slide | – |
| Nối cặp | tối đa 6 hàng, cột phải đã trộn, có chữ cái | chữ cái đúng hiện giữa hai cột |
| Xếp câu | 5 câu mỗi slide, từ cách nhau dấu / | câu đúng bên phải |
| Xếp bước | các bước đã trộn | số thứ tự ở đầu hàng |
| Chia nhóm | các từ và các ô nhóm trống | từ hiện trong từng nhóm |
| Luyện nói | 5 câu mỗi slide | nghĩa bên phải |
| Trò có sẵn | không đưa vào được (máy tự ra đề); trang báo số trò bị bỏ | – |

### 6 trò chơi (theo file mẫu)
| Trò | Lấy từ | Cần ít nhất |
|---|---|---|
| Lật thẻ | cặp từ, câu luyện nói có hình hoặc nghĩa | 4 |
| Ai nói câu này? / Thuộc nhóm nào? | bài hội thoại (`Tên: câu nói`), không có thì bài chia nhóm | 4 |
| Tìm cặp | cặp từ ngắn, ưu tiên cặp chưa dùng ở Lật thẻ | 4 |
| Xếp câu nhanh | câu xếp từ, ưu tiên câu chưa có trên slide | 3 |
| Chọn đĩa, 30 giây | câu hỏi của bài hỏi đáp (`Q:` / `A:`), câu luyện nói, câu xếp từ là câu hỏi | 4 |
| Thử thách cả lớp | 2–3 cột (mỗi cột một bài) × 3 câu 100 / 200 / 300 | 2 bài, mỗi bài 3 câu |

- Trò thiếu dữ liệu thì mờ đi và ghi rõ thiếu gì. Mỗi trò nằm sau bài cuối cùng mà nó lấy câu; bảng điểm ở cuối, 9 slide câu hỏi được ẩn.
- Chạy bằng hiệu ứng có sẵn của PowerPoint (trigger), không dùng macro. Ghi chú mỗi trò có cách chơi, thời gian, đáp án.
- Chưa bấm thử bằng chuột thật: PowerPoint bỏ qua cú bấm do máy gửi. PowerPoint mở được file và đọc đủ số hiệu ứng.

### Mẫu và nền
7 mẫu của mình (mặc định **Cam và xanh lá** theo file mẫu; Trời xanh, Bảng lớp, Trang vở, Vườn lá, Đơn giản, Nền tối), phẳng. Không đưa mẫu trên mạng vào trang:
Slidesgo cấm cho tải bản sửa được; SlidesCarnival chỉ cho file đã điền nội dung và phải giữ ghi công; Microsoft và Canva chưa rõ.
**Nền của trường:** cô chọn một ảnh, hoặc một file .pptx của trường để lấy ảnh nền. Ảnh chỉ nằm trong trình duyệt khi trang đang mở, không gửi lên máy chủ;
có ô "Chừa góc trái trên cho logo". Màu chữ tự đổi theo ảnh nền sáng hay tối (`suit` trong `js/pptx-kit.js`).

**Kỹ thuật**
- `js/pptx.js`: ghi file .pptx, không dùng thư viện (chung bộ nén với `js/xlsx.js`): ô, hình tròn, viền, hiệu ứng, liên kết giữa các slide, slide ẩn, ảnh nền
  ở slide master. Màu là màu của theme nên cô đổi theme trong PowerPoint được.
- `js/pptx-kit.js`: mẫu, đo chữ, khung slide dùng chung. `js/course-pptx.js`: bài học → slide (khổ 960 × 540 điểm), mỗi hoạt động dựng một lần kèm đáp án,
  tùy chọn đáp án quyết định cách hiện. `js/pptx-games.js`: chọn câu và dựng 6 trò. Cách trộn cố định theo nội dung, nên bản xem trước giống hệt file.
- `js/course-ppt.js`: trang xuất; vẽ xem trước từ đúng các ô đó; lấy ảnh nền từ ảnh hoặc file .pptx.
- `tools/kiem-tra-chuong-trinh.mjs`: mọi chủ đề của khung mẫu × 4 cách để đáp án; đáp án, cặp thẻ, người nói, câu xếp và bảng điểm đối chiếu với bài gốc;
  mọi hiệu ứng và liên kết trỏ tới ô / slide có thật; XML hợp lệ.

## Đợt 2: nhập PowerPoint (chưa làm)
Ba bước: chọn file → duyệt từng slide (loại gợi ý, chọn đáp án đúng, bỏ slide thừa) → xem trước và lưu, hoặc tải ra Excel để sửa.
Đọc bằng bộ giải nén của `js/xlsx.js`; `extend-hq/office-kit` (WASM 12,5 MB) chỉ xét đến khi cần đọc `.ppt` cũ hoặc hiện slide y như bản gốc.

## Đợt 3 (ý tưởng): dùng mẫu của cô
Cô tự tải mẫu về, trang điền nội dung ngay trên máy cô, không lưu mẫu.
