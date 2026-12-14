# Thiết kế: Sổ điểm của lớp (2026-12-14)

Tham khảo: Moodle (cây nhóm điểm lồng nhau, trọng số trong nhóm cha), Canvas (chỉ một cấp: không đủ),
Gibbon (công thức phải hiện rõ, luôn xuất Excel được), Open edX / Blackbaud (quy % rồi nhân trọng số).

## Khái niệm
- **Sổ điểm** thuộc một lớp (thường là một học phần / môn của lớp). Một lớp có nhiều sổ.
- **Khung điểm**: cây gồm **nhóm** (có trọng số trong nhóm cha) và **cột điểm** (lá: có trọng số và thang, ví dụ /10, /25).
  Ví dụ: Học phần → Quá trình 30% → Bài test 1 → Nghe 30% · Nói 30% · Đọc 10% · Viết 20% · Từ vựng 10%.
- **Điểm**: mỗi học sinh × cột: số (0..thang), hoặc **vắng** (tính 0), **miễn** (không tính), kèm ghi chú.

## Cách tính (js/grade-calc.js, dùng chung cho trang và kiểm tra)
- Cột: % = điểm / thang. Miễn → bỏ qua. Vắng → 0.
- Nhóm: % = Σ(trọng số × %) / Σ(trọng số của các con được tính). Không có con nào → trống.
- Chưa chốt điểm: cột trống bỏ qua (xem tạm). **Đã chốt**: cột trống tính 0.
- Tổng hiện theo thang của sổ (mặc định 10), làm tròn 1 chữ số thập phân. Nhóm có tổng trọng số con ≠ 100 → cảnh báo
  (vẫn tính được vì chia cho tổng trọng số).

## Bước 1: khung điểm và bảng nhập điểm
- Trang lớp có mục **Sổ điểm**: danh sách sổ, tạo sổ (trống / theo khung mẫu: Tiếng Anh A1 theo sổ tay; học phần chung
  Quá trình 30 – Giữa kỳ 20 – Cuối kỳ 50).
- **Khung điểm**: sửa cây (tên, trọng số, thang), thêm nhóm / cột, lên / xuống, xoá, "＋ Bài test 4 kỹ năng".
- **Bảng điểm**: hàng = học sinh của lớp, cột = cột điểm theo cây (tiêu đề nhiều tầng), mỗi nhóm có cột Σ, cuối là Tổng.
  Gập / mở nhóm. Gõ điểm trong ô (v = vắng, m = miễn), Enter / ↑ ↓ di chuyển, dán cả khối từ Excel, tự lưu.
  Rê chuột vào ô Σ thấy công thức. Xuất Excel (CSV). Công tắc "Chốt điểm".

## Bước 2: điểm tự động và nhập Excel
- Cột có **nguồn**: một đề mà học sinh của lớp đã làm (GET /api/books/:id/exams); lấy lần tốt nhất / gần nhất / đầu tiên
  (trong 3 lần máy còn giữ), thang 10 quy về thang cột. Nút "Lấy điểm từ đề" điền ô trống (hỏi trước khi ghi đè).
  Bài thi hiện chỉ có **một điểm cho cả đề**, chưa chia theo kỹ năng: muốn điểm riêng Nghe / Đọc / Viết thì ra mỗi kỹ năng
  một đề và nối từng cột. (Để sau: gắn nhãn kỹ năng cho từng phần trong một đề.) Phần Nói cô nhập tay.
- **Nhập Excel**: dán bảng có dòng tiêu đề; cột đầu là họ tên / tên đăng nhập; tiêu đề khớp tên cột điểm.

## Bước 3: công bố, điểm chữ, khoá
- **Khoá** từng cột (không sửa được nữa) và khoá cả sổ khi chốt.
- **Công bố**: cô bật công bố cột / cả sổ; học sinh (tài khoản riêng) và ba mẹ thấy ở Góc phụ huynh → "Điểm của con"
  (#/ba-me/diem, GET /api/my-grades: chỉ điểm của con mình; công bố một cột thì chỉ thấy cột đó, cả sổ thì thấy cả tổng;
  sổ chưa chốt thì tổng ghi "tạm tính").
- Điểm chữ và thang 4 (quy đổi tín chỉ thông dụng: A 8,5–10 = 4; B+ 8,0 = 3,5; B 7,0 = 3; C+ 6,5 = 2,5; C 5,5 = 2;
  D+ 5,0 = 1,5; D 4,0 = 1; F < 4 = 0), bật / tắt theo sổ.

## Dữ liệu (bảng mới)
- `gradebooks(id, teacher_id, room_id, name, data, created, updated, removed)`: data = { scale, decimals, final, letters, items: cây }.
- `grades(book_id, item_id, kid_id, v, mark, note, updated)`, khoá chính (book_id, item_id, kid_id).
