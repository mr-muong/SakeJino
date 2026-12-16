# Nhập / xuất môn học bằng Excel (chương trình cô tự soạn)

Duyệt 2026-12-16. Thuộc phần giáo viên (THIET-KE-CHUONG-TRINH.md); người dùng yêu cầu làm tiếp phần này.

## Mục tiêu
Cô soạn trên web phải bấm nhiều và không biết cách dựng bài giống bài gốc của trang. Cô cần:
1. **Không bắt đầu từ trang trắng**: luôn có một file đã có nội dung để sửa (môn của cô, bài gốc của trang, file mẫu có ví dụ).
2. **Sửa trong Excel** (hoặc Google Sheets, WPS), chép / dán thoải mái; hoặc đưa file cho AI điền từ tài liệu Word / PowerPoint của cô.
3. **Trang kiểm tra form và báo lỗi theo dòng**; sai thì sửa ngay trong file.
4. **Nhập lại không mất gì**: học sinh giữ sao của bài cũ (mã bài giữ nguyên).

Trang chỉ làm hai việc: **xuất** môn ra Excel đúng form chuẩn, và **nhập** Excel: kiểm tra cú pháp, phản hồi lỗi, lưu khi không lỗi.

## 1. Nằm ở đâu (Góc Giáo viên → Chương trình của lớp)
| Chỗ | Nút |
|---|---|
| Danh sách môn | **⬆ Tạo môn từ Excel** · **📄 Tải file mẫu** (form trống có 1 bài ví dụ cho mỗi loại hoạt động) |
| Trang một môn | **⬇ Tải về Excel** · **⬆ Nhập Excel** · **📚 Lấy bài có sẵn** |

Dùng lại kiểu nút và hàng (`P.row`, `pbtn`) của trang Chương trình; không đặt nút kiểu riêng.

## 2. File Excel
Tên file: `<Tên môn>.xlsx`. Ba sheet:

### Sheet "Chương trình" (cô sửa sheet này)
Dòng 1 là tên sheet và lời nhắc ngắn. Trang đọc theo vị trí cột; dòng tiêu đề cột chỉ để cô đọc.
Dòng 2–4: thông tin môn.

| Dòng | A | B |
|---|---|---|
| 2 | Tên môn | Tiếng Anh A1 – Sinh viên |
| 3 | Biểu tượng | 🇬🇧 |
| 4 | Lớp | Sinh viên (1–12, Mầm non, Sinh viên) |

Dòng 6: tiêu đề cột. Từ dòng 7: bảng nội dung, mỗi dòng một mục.

| A Chủ đề | B Bài | C Hoạt động | D Nội dung | E Đúng / Vế phải | F Sai 1 | G Sai 2 | H Sai 3 | I Hình | J Tùy chọn |
|---|---|---|---|---|---|---|---|---|---|

- **A Chủ đề**: có chữ = bắt đầu chủ đề mới; trống = vẫn chủ đề ở trên. Biểu tượng chủ đề viết đầu tên: `👋 Unit 1 – Greetings`.
- **B Bài**: có chữ = bắt đầu bài mới (trong chủ đề hiện tại); trống = vẫn bài ở trên.
- **C Hoạt động**: ô chọn sẵn (data validation) 7 loại: Trắc nghiệm, Bài đọc, Xếp câu, Xếp bước, Nối cặp, Chia nhóm, Trò có sẵn.
  Có chữ = bắt đầu hoạt động mới (trong bài hiện tại); trống = vẫn hoạt động ở trên. Mỗi bài 1–5 hoạt động.
- Dòng trống hoàn toàn được bỏ qua (cô để cách cho dễ nhìn).

Mỗi loại dùng các cột theo quy tắc cố định:

| Loại | Mỗi dòng là | D | E | F–H | I | J (tùy chọn, dòng đầu của hoạt động) |
|---|---|---|---|---|---|---|
| Trắc nghiệm | 1 câu hỏi | câu hỏi | đáp án đúng | 1–3 đáp án sai | hình (emoji) | `5 câu/lượt` (số câu mỗi lần chơi) |
| Bài đọc | dòng đầu: đoạn văn; các dòng sau: câu hỏi | đoạn văn (xuống dòng bằng Alt+Enter) / câu hỏi | – / đáp án đúng | – / đáp án sai | hình của bài | `English` hoặc `Tiếng Việt` · `Tiêu đề: …` |
| Xếp câu | 1 câu (học sinh xếp các từ) | câu | | | | `English` / `Tiếng Việt` |
| Xếp bước | 1 bước, theo đúng thứ tự (2–8) | bước | | | | |
| Nối cặp | 1 cặp | vế trái | vế phải | | | `Tiêu đề: …` |
| Chia nhóm | 1 nhóm (2–3 nhóm) | tên nhóm | các từ, cách nhau dấu phẩy | | | |
| Trò có sẵn | 1 trò | tên trò (theo danh sách ở sheet Hướng dẫn) | | | | tùy chọn của trò: `Bảng: 3, 4 · Dạng: nhân, chia · Số lượt: 5` |

Giới hạn (như máy chủ đang có): 30 chủ đề, 40 bài mỗi chủ đề, 5 hoạt động mỗi bài, trắc nghiệm tối đa 3 đáp án sai,
đoạn văn tối đa 3000 ký tự, cả môn tối đa 800 KB; tối đa 20 môn mỗi lớp.

### Sheet "Hướng dẫn"
- Các bước dùng file; bảng quy tắc cột ở trên với ví dụ cho từng loại.
- **Danh sách trò có sẵn** và tên tùy chọn của từng trò, lập tự động từ danh mục trò (`js/school/course-kit.js` CATALOG):
  khi thêm trò mới, file mẫu tự có.
- **Lời dặn cho AI** (để cô chép): "Đọc tài liệu đính kèm và điền nội dung vào sheet Chương trình của file Excel này, đúng
  các cột và quy tắc ở sheet Hướng dẫn. Không đổi tên cột, không thêm cột, không đổi sheet Mã."

### Sheet "Mã" (ẩn, cô không cần sửa)
Mỗi chủ đề / bài có dòng tương ứng ở sheet Chương trình mang mã (`t3`, `b12`) để nhập lại giữ đúng bài cũ.
Cách gắn: cột K (ẩn) của sheet Chương trình ghi mã ở dòng bắt đầu chủ đề / bài; sheet Mã ghi mã môn và lúc xuất.
Bài mới (cô thêm, không có mã) được cấp mã mới khi nhập. Cô chép cả dòng để nhân bản một bài: mã trùng thì bài sau được cấp mã mới.

## 3. Nhập
1. Cô chọn file (bấm nút hoặc kéo thả). Trang đọc ngay trên máy (không gửi file lên máy chủ).
2. Kiểm tra từng dòng theo form; kết quả có hai trường hợp:
   - **Có lỗi**: danh sách lỗi theo dòng, ví dụ
     - "Dòng 42 · Trắc nghiệm: chưa có đáp án đúng (cột E)"
     - "Dòng 15 · cột C: 'Trac nghiem' không phải loại hoạt động (chọn trong ô có sẵn)"
     - "Bài 'Dialogue' (dòng 30): 6 hoạt động, tối đa 5"
     - "Dòng 51 · Trò có sẵn: 'Bảng: 13' không có (chọn 2–9)"
     Nút **⬇ Tải file đã đánh dấu lỗi**: chính file đó, ô lỗi tô đỏ, thêm cột L "Lỗi" ghi lý do ở từng dòng.
     Không lưu gì khi còn lỗi.
   - **Không lỗi**: xem trước dạng cây Chủ đề → Bài → Hoạt động (số mục mỗi hoạt động) và tóm tắt:
     "Thêm 3 bài, sửa 12 bài, bỏ 1 bài (học sinh đã học bài này sẽ không thấy nữa)". Cô bấm **Lưu vào môn** / **Tạo môn**.
3. Lưu qua API sẵn có (`POST /api/courses/mine`, `PUT /api/courses/mine/:id`); máy chủ vẫn kiểm tra như cũ.
   Đề kiểm tra gắn vào chủ đề giữ nguyên theo mã chủ đề (không có trong file).

## 4. Xuất
- **Tải về Excel**: môn hiện tại ra đúng form, có mã; ô chọn sẵn ở cột C; đoạn văn trong một ô, xuống dòng giữ nguyên.
- **Tải file mẫu**: form trống + một chủ đề ví dụ có một bài cho mỗi loại hoạt động.

## 5. Lấy bài có sẵn (giống bài gốc của trang)
Ở trang một môn: chọn lớp → môn → các chủ đề trong sách (ví dụ Tiếng Anh 2 · Unit 1–2) → **Chép vào môn này**.
- Mỗi bài gốc thành một bài của cô, giữ tên bài; mỗi phần của bài thành một hoạt động.
- Phần dùng trò có trong danh mục → "Trò có sẵn" với đúng tùy chọn. Phần có nội dung chữ (đoạn đọc tiếng Anh, câu mẫu)
  → Bài đọc / Xếp câu với chữ cô sửa được. Phần dùng trò chưa có trong danh mục → bỏ qua, báo "x phần chưa chép được".
- Sau đó cô **Tải về Excel** để sửa như mọi môn khác.

## 6. Kỹ thuật
- `js/xlsx.js` tự viết (không thêm thư viện): ghi xlsx (zip không nén, XML các sheet, kiểu chữ, ô tô đỏ, data validation,
  sheet ẩn) và đọc xlsx (giải nén `deflate-raw` bằng `DecompressionStream` của trình duyệt; đọc sharedStrings / inline
  strings; bỏ qua công thức, lấy giá trị đã tính). Trình duyệt: Chrome, Edge, Safari 16.4+ (máy tính của cô).
  Máy không có `DecompressionStream` → báo "Trình duyệt này chưa đọc được Excel, mở bằng Chrome / Edge".
- `js/course-xlsx.js`: môn ↔ bảng dòng (xuất, nhập + kiểm tra + báo lỗi), dùng chung quy tắc `actReady` / `parseQs` của
  trình soạn để hai nơi cùng kiểm tra một cách.
- `tools/kiem-tra-chuong-trinh.mjs` thêm: xuất → nhập lại mọi khung mẫu ra đúng môn cũ; file có lỗi cố ý báo đúng dòng.

## 7. Thứ tự làm
1. `js/xlsx.js` đọc / ghi + thử với Excel và Google Sheets.
2. Xuất môn + file mẫu + sheet Hướng dẫn.
3. Nhập: kiểm tra, danh sách lỗi, file đánh dấu lỗi, xem trước, lưu.
4. Lấy bài có sẵn.

## Tiến độ (2026-12-16)
Đã làm cả 4 bước, chưa đẩy lên.
- `js/xlsx.js`: ghi (zip không nén, kiểu chữ, ô đỏ, ô chọn sẵn, sheet / cột ẩn) và đọc (`DecompressionStream`); đã thử mở / lưu bằng Excel thật.
- `js/course-xlsx.js`: môn ↔ file (`courseToXlsx`, `sampleXlsx`, `readCourse`, `diffCourse`, `markErrors`). Chi tiết đã chốt khi làm:
  - Cột J: mỗi tùy chọn một dòng trong ô hoặc cách nhau `|`; trò có sẵn chọn nhiều giá trị thì cách nhau `;` (nhãn của trò có dấu phẩy).
    Hai giá trị cùng nhãn (vd. vần lớp 2 và lớp 3) ghi kèm mã trong ngoặc vuông: `ch hay tr [chtr3]`.
  - Cột K (ẩn): `mã chủ đề/mã bài` ở dòng bắt đầu chủ đề / bài; mã trùng hoặc sai thì bài được mã mới.
  - Tìm dòng tiêu đề cột theo chữ (A "Chủ đề", C "Hoạt động"), tên môn / biểu tượng / lớp theo nhãn ở cột A phía trên: cô chèn thêm dòng vẫn đọc được.
  - Tên loại hoạt động không phân biệt hoa thường / dấu, nhận cả tên tiếng Anh.
- `js/course-excel.js`: các nút và hộp thoại (lỗi theo dòng + tải file đánh dấu lỗi; xem trước cây + so sánh thêm / sửa / giữ / bỏ; lấy bài có sẵn).
- `js/course-from-school.js`: bài gốc → bài của cô (bài đọc tiếng Việt, bài đọc / câu / từ tiếng Anh thành chữ sửa được; trò trong danh mục với tùy chọn gần nhất;
  bài không chép được phần nào thì bỏ). Cả 441 bài: 428 bài, 828 hoạt động, 64 phần chưa chép được.
- Bài đọc của cô cho phép câu hỏi 2 đáp án (Yes / No) cả ở phần kiểm tra (`own: true` trong `vread`).
- `tools/kiem-tra-chuong-trinh.mjs`: xuất → nhập lại mọi khung mẫu, mọi trò, mọi chủ đề chép từ bài gốc ra đúng như cũ; 12 file lỗi cố ý báo đúng dòng / cột.

## Đợt 2 (2026-12-16): theo chủ đề, nén file, 800 KB
Sau lần thử thật (thêm bài "7. Reading & Writing" cho 12 unit của môn A1 qua Excel):
- **Theo chủ đề**: mỗi chủ đề có nút **⬇ Excel** (tải riêng chủ đề) và **⬆ Excel** (file đúng 1 chủ đề thay nội dung chủ đề đó,
  giữ mã chủ đề và đề đã gắn; mã bài trùng với chủ đề khác thì cấp mã mới). Mục "Soạn bằng Excel" thêm **⬆ Thêm chủ đề từ Excel**
  (thêm vào cuối môn); **⬇ Tải về Excel** cho tick cả môn hoặc vài chủ đề. Cùng một form; sheet Mã ghi thêm dòng "Chủ đề" khi file chỉ có một phần môn.
  Lý do: AI của cô đọc cả môn ~70–80 nghìn token, một chủ đề ~5–8 nghìn.
- **Nén**: file tải về nén deflate bằng `CompressionStream` (`packXlsx`): cả môn A1 1,1 MB → 145 KB, một chủ đề 16 KB. Trình duyệt không có thì tải không nén.
- **Giới hạn mỗi môn 300 → 800 KB** (môn A1 sau khi thêm đã 317 KB); máy chủ nhận gói môn học tới 3 × 800 KB (`body(req, max)`), các API khác vẫn 256 KB.
- Xếp bước giữ ngôn ngữ (cột J "Ngôn ngữ") khi xuất / nhập.
