# Nhập / xuất PowerPoint cho môn học của cô

Phác thảo duyệt 2026-12-25. Đợt 1 (xuất) đã làm; đợt 2 (nhập) chờ 2–3 file PowerPoint thật của cô.

## Đợt 1: xuất một chủ đề ra PowerPoint (đã làm)
**Ở đâu:** trang tổng quan môn có hàng **PowerPoint → ⬇ Xuất PowerPoint**; mỗi chủ đề có nút **⬇ PowerPoint**. Trang riêng:
`<môn>.~ppt[.<chủ đề>]`. Bên trái chọn chủ đề, bài, mẫu, tùy chọn; bên phải xem trước; dưới cùng nút **⬇ Tải PowerPoint**.

**Tùy chọn:** đáp án (slide riêng ngay sau câu hỏi / gom cuối file / không kèm), số câu trắc nghiệm mỗi hoạt động (5 / 10 / tất cả,
mặc định 5 vì một unit A1 đủ câu là 167 slide), ghi đáp án vào ghi chú của người dạy.

| Hoạt động | Slide câu hỏi | Slide đáp án |
|---|---|---|
| Trắc nghiệm | câu hỏi, hình, các ô A–D (thứ tự đã trộn) | ô đúng tô màu, có ✓ |
| Bài đọc | đoạn văn; dài thì chia nhiều slide (1/3)…; rồi tới câu hỏi | như trắc nghiệm |
| Nối cặp | bảng 1–6 và A–F, cột phải đã trộn; nhiều cặp thì chia nhiều bảng | bảng đúng cặp |
| Xếp câu | tối đa 4 câu mỗi slide, từ cách nhau dấu / | câu đúng |
| Xếp bước | các bước đã trộn, có chữ cái | đúng thứ tự |
| Chia nhóm | các từ và các ô nhóm trống | từ nằm trong nhóm |
| Luyện nói | bảng câu – nghĩa | – |
| Trò có sẵn | không đưa vào được (máy tự ra đề); trang báo số trò bị bỏ | – |

Đầu file có slide bìa, đầu mỗi bài có slide chỉ có tên bài (khi nhập lại ở đợt 2, slide này là "Tên bài mới").

**Mẫu:** 6 mẫu của mình (Trời xanh, Bảng lớp, Trang vở, Vườn lá, Đơn giản, Nền tối), phẳng, chữ Arial. Không đưa mẫu trên mạng vào trang:
Slidesgo cấm cho tải bản sửa được; SlidesCarnival chỉ cho file đã điền nội dung và phải giữ ghi công; Microsoft và Canva chưa rõ.

**Kỹ thuật**
- `js/pptx.js`: ghi file .pptx, không dùng thư viện (chung bộ nén với `js/xlsx.js`). Tiêu đề là ô tiêu đề thật, bảng là bảng thật, màu là màu của theme
  nên cô đổi theme trong PowerPoint được; nền và hình trang trí nằm ở slide master.
- `js/course-pptx.js`: chủ đề → slide, mỗi slide là các ô có vị trí và cỡ chữ (khổ 960 × 540 điểm). Cỡ chữ tính từ bề rộng chữ ước lượng.
  Cách trộn cố định theo nội dung, nên bản xem trước giống hệt file.
- `js/course-ppt.js`: trang xuất; vẽ xem trước từ đúng các ô đó.
- `tools/kiem-tra-chuong-trinh.mjs`: mọi chủ đề của khung mẫu × 3 cách để đáp án: ô không ra ngoài slide, đáp án đánh dấu đúng, XML hợp lệ, bài đọc dài không mất chữ.

## Đợt 2: nhập PowerPoint (chưa làm)
Ba bước: chọn file → duyệt từng slide (loại gợi ý, chọn đáp án đúng, bỏ slide thừa) → xem trước và lưu, hoặc tải ra Excel để sửa.
Đọc bằng bộ giải nén của `js/xlsx.js`; `extend-hq/office-kit` (WASM 12,5 MB) chỉ xét đến khi cần đọc `.ppt` cũ hoặc hiện slide y như bản gốc.

## Đợt 3 (ý tưởng): dùng mẫu của cô
Cô tự tải mẫu về, trang điền nội dung ngay trên máy cô, không lưu mẫu.
